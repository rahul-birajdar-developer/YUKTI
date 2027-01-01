import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Editor from "@monaco-editor/react";
import API, { setAccessToken } from "../../api/api.js";
import { createRoomSocket } from "../../api/socket.js";
import { useAuth } from "../../Authontication/AuthProvider";
import styles from "../styles/CodingRoomWorkspace.module.css";

const LANGUAGE_LABELS = {
    javascript: "JavaScript",
    python: "Python",
    java: "Java",
    cpp: "C++",
};

const FILE_EXTENSIONS = {
    javascript: "js",
    python: "py",
    java: "java",
    cpp: "cpp",
};

const MAX_CHAT_LENGTH = 500;

const CodingRoomWorkspace = () => {
    const { roomId } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth();

    const [room, setRoom] = useState(null);
    const [participants, setParticipants] = useState([]);
    const [onlineUserIds, setOnlineUserIds] = useState([]);
    const [messages, setMessages] = useState([]);
    const [chatInput, setChatInput] = useState("");
    const [sendingChat, setSendingChat] = useState(false);

    const [code, setCode] = useState("");
    const [lastEditedBy, setLastEditedBy] = useState("");
    const [socketStatus, setSocketStatus] = useState("connecting");
    const [socketError, setSocketError] = useState("");
    const [activeSideTab, setActiveSideTab] = useState("chat");

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [copied, setCopied] = useState(false);
    const [notice, setNotice] = useState("");
    const [errorMessage, setErrorMessage] = useState("");

    const [isSettingsOpen, setIsSettingsOpen] = useState(false);
    const [savingSettings, setSavingSettings] = useState(false);
    const [settingsForm, setSettingsForm] = useState({
        roomName: "",
        description: "",
        privacy: "public",
        status: "active",
    });

    const socketRef = useRef(null);
    const codeEmitTimerRef = useRef(null);
    const remoteVersionRef = useRef(0);
    const chatEndRef = useRef(null);
    const ignoreNextChangeRef = useRef(false);

    const isMember = Boolean(room?.isMember);
    const isOwner = Boolean(room && user && room.host?._id === user._id);

    const showNotice = useCallback((text) => {
        setNotice(text);
        window.setTimeout(() => {
            setNotice((current) => (current === text ? "" : current));
        }, 3000);
    }, []);

    const fetchRoomData = useCallback(async () => {
        try {
            const response = await API.get(`/rooms/${roomId}`);
            const data = response.data?.data;
            setRoom(data);
            setParticipants(Array.isArray(data?.members) ? data.members : []);
            setCode(data?.code || "");
            setSettingsForm({
                roomName: data?.roomName || "",
                description: data?.description || "",
                privacy: data?.privacy || "public",
                status: data?.status === "inactive" ? "inactive" : "active",
            });
            setErrorMessage("");

            if (data?.isMember) {
                try {
                    const msgRes = await API.get(`/rooms/${roomId}/messages?limit=50`);
                    setMessages(
                        Array.isArray(msgRes.data?.data) ? msgRes.data.data : []
                    );
                } catch {
                    // Chat history failure shouldn't block loading the editor
                }
            }
        } catch (error) {
            setErrorMessage(
                error.response?.data?.message || "Failed to load coding room."
            );
        } finally {
            setLoading(false);
        }
    }, [roomId]);

    const refreshParticipants = useCallback(async () => {
        try {
            const response = await API.get(`/rooms/${roomId}/participants`);
            if (Array.isArray(response.data?.data)) {
                setParticipants(response.data.data);
            }
        } catch {
            // Silently ignore transient participant refresh errors
        }
    }, [roomId]);

    useEffect(() => {
        let active = true;
        if (active) {
            fetchRoomData();
        }
        return () => {
            active = false;
        };
    }, [fetchRoomData]);

    // Connect Socket.IO once the user is confirmed as an active room member
    useEffect(() => {
        if (!isMember || !roomId) return undefined;

        const socket = createRoomSocket();
        socketRef.current = socket;
        let attemptedRefresh = false;

        const joinChannel = () => {
            setSocketError("");
            socket.emit("room:join", { roomId }, (ack) => {
                if (ack?.ok) {
                    setSocketStatus("connected");
                    setSocketError("");
                    attemptedRefresh = false;
                    remoteVersionRef.current = ack.version || 0;
                    const ids = (ack.onlineUsers || []).map((u) => u._id);
                    setOnlineUserIds(ids);
                    refreshParticipants();
                } else {
                    const reason = ack?.message || "Unable to join live session.";
                    setSocketStatus("error");
                    setSocketError(reason);
                    setErrorMessage(reason);
                }
            });
        };

        socket.on("connect", joinChannel);
        socket.on("disconnect", (reason) => {
            if (reason === "io client disconnect") return;
            setSocketStatus("disconnected");
            setSocketError(`Disconnected (${reason}).`);
        });
        socket.on("connect_error", async (err) => {
            const baseReason = err?.message || "Unable to reach real-time server.";
            const statusCode =
                typeof err?.description === "number"
                    ? err.description
                    : err?.context?.status || 0;
            const reason =
                statusCode > 0 ? `${baseReason} (HTTP ${statusCode})` : baseReason;
            const isAuthError = /auth|token|expired/i.test(baseReason);

            // If access token expired or cookie wasn't sent on socket handshake,
            // refresh once to obtain an in-memory Bearer token and reconnect.
            if (isAuthError && !attemptedRefresh) {
                attemptedRefresh = true;
                try {
                    const refreshRes = await API.post("/users/refresh-token");
                    const newToken = refreshRes.data?.data?.accessToken || null;
                    if (newToken) {
                        setAccessToken(newToken);
                        socket.connect();
                        return;
                    }
                } catch {
                    // Fall through to show the connection error
                }
            }

            setSocketStatus("error");
            setSocketError(reason);
        });

        socket.on("presence:update", (payload) => {
            if (payload?.roomId !== roomId) return;
            const ids = (payload.onlineUsers || []).map((u) => u._id);
            setOnlineUserIds(ids);
        });

        socket.on("room:user-joined", (payload) => {
            if (payload?.roomId !== roomId) return;
            refreshParticipants();
        });

        socket.on("room:user-left", (payload) => {
            if (payload?.roomId !== roomId) return;
            refreshParticipants();
        });

        socket.on("code:update", (payload) => {
            if (payload?.roomId !== roomId) return;
            if (
                typeof payload.version === "number" &&
                payload.version < remoteVersionRef.current
            ) {
                return;
            }
            remoteVersionRef.current = payload.version || remoteVersionRef.current;
            ignoreNextChangeRef.current = true;
            setCode(payload.code ?? "");
            if (payload.updatedBy?.fullName) {
                setLastEditedBy(payload.updatedBy.fullName);
            }
        });

        socket.on("language:update", (payload) => {
            if (payload?.roomId !== roomId || !payload.language) return;
            setRoom((prev) =>
                prev ? { ...prev, language: payload.language } : prev
            );
            showNotice(
                `Language switched to ${LANGUAGE_LABELS[payload.language] || payload.language}.`
            );
        });

        socket.on("chat:new", (message) => {
            if (!message || String(message.roomId) !== String(roomId)) return;
            setMessages((prev) => {
                if (prev.some((item) => item._id === message._id)) return prev;
                return [...prev, message];
            });
        });

        return () => {
            if (codeEmitTimerRef.current) {
                window.clearTimeout(codeEmitTimerRef.current);
            }
            socket.emit("room:leave", { roomId });
            socket.disconnect();
            socketRef.current = null;
        };
    }, [isMember, roomId, refreshParticipants, showNotice]);

    useEffect(() => {
        if (activeSideTab === "chat") {
            chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
        }
    }, [messages, activeSideTab]);

    const onlineSet = useMemo(() => new Set(onlineUserIds), [onlineUserIds]);

    const handleEditorChange = (nextValue) => {
        const value = nextValue ?? "";
        if (ignoreNextChangeRef.current) {
            ignoreNextChangeRef.current = false;
            return;
        }

        setCode(value);

        if (!isMember || room?.status !== "active" || !socketRef.current?.connected) {
            return;
        }

        if (codeEmitTimerRef.current) {
            window.clearTimeout(codeEmitTimerRef.current);
        }

        codeEmitTimerRef.current = window.setTimeout(() => {
            socketRef.current?.emit(
                "code:change",
                { roomId, code: value },
                (ack) => {
                    if (ack?.ok && typeof ack.version === "number") {
                        remoteVersionRef.current = ack.version;
                    }
                }
            );
        }, 250);
    };

    const handleCopyCode = async () => {
        if (!room?.roomCode) return;
        try {
            await navigator.clipboard.writeText(room.roomCode);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 2000);
        } catch {
            showNotice(`Room invite code: ${room.roomCode}`);
        }
    };

    const handleSaveCode = async () => {
        setSaving(true);
        setErrorMessage("");
        try {
            await API.patch(`/rooms/${roomId}/code`, { code });
            showNotice("Code snapshot saved to MongoDB.");
        } catch (error) {
            setErrorMessage(
                error.response?.data?.message || "Failed to save code."
            );
        } finally {
            setSaving(false);
        }
    };

    const handleLanguageChange = async (event) => {
        const nextLanguage = event.target.value;
        setErrorMessage("");

        if (socketRef.current?.connected) {
            socketRef.current.emit(
                "language:change",
                { roomId, language: nextLanguage },
                (ack) => {
                    if (!ack?.ok) {
                        setErrorMessage(
                            ack?.message || "Failed to change language."
                        );
                    }
                }
            );
            return;
        }

        try {
            const response = await API.patch(`/rooms/${roomId}`, {
                language: nextLanguage,
            });
            setRoom((prev) => ({
                ...prev,
                language: response.data?.data?.language || nextLanguage,
            }));
            showNotice(`Language updated to ${LANGUAGE_LABELS[nextLanguage]}.`);
        } catch (error) {
            setErrorMessage(
                error.response?.data?.message || "Failed to update language."
            );
        }
    };

    const handleSendChat = (event) => {
        event.preventDefault();
        const content = chatInput.trim();
        if (!content || sendingChat) return;

        if (!socketRef.current?.connected) {
            setErrorMessage(
                socketError
                    ? `Live chat is disconnected: ${socketError}`
                    : "Live chat is disconnected. Click Reconnect or wait a moment."
            );
            return;
        }

        setSendingChat(true);
        setErrorMessage("");
        socketRef.current.emit("chat:message", { roomId, content }, (ack) => {
            setSendingChat(false);
            if (ack?.ok) {
                setChatInput("");
            } else {
                setErrorMessage(ack?.message || "Failed to send message.");
            }
        });
    };

    const handleSaveSettings = async (event) => {
        event.preventDefault();
        setSavingSettings(true);
        setErrorMessage("");
        try {
            const response = await API.patch(`/rooms/${roomId}`, {
                roomName: settingsForm.roomName.trim(),
                description: settingsForm.description.trim(),
                privacy: settingsForm.privacy,
                status: settingsForm.status,
            });
            const updated = response.data?.data;
            if (updated) {
                setRoom((prev) => ({ ...prev, ...updated }));
            }
            setIsSettingsOpen(false);
            showNotice("Room settings updated.");
        } catch (error) {
            setErrorMessage(
                error.response?.data?.message || "Failed to update room settings."
            );
        } finally {
            setSavingSettings(false);
        }
    };

    const handleJoin = async () => {
        setErrorMessage("");
        try {
            await API.post("/rooms/join", { roomId });
            await fetchRoomData();
            showNotice("You joined this room.");
        } catch (error) {
            setErrorMessage(
                error.response?.data?.message || "Failed to join room."
            );
        }
    };

    const handleLeave = async () => {
        setErrorMessage("");
        try {
            await API.post(`/rooms/${roomId}/leave`);
            navigate("/coding-rooms");
        } catch (error) {
            setErrorMessage(
                error.response?.data?.message || "Failed to leave room."
            );
        }
    };

    const handleDelete = async () => {
        if (!window.confirm("Delete this coding room and its chat history permanently?")) {
            return;
        }
        setErrorMessage("");
        try {
            await API.delete(`/rooms/${roomId}`);
            navigate("/coding-rooms");
        } catch (error) {
            setErrorMessage(
                error.response?.data?.message || "Failed to delete room."
            );
        }
    };

    if (loading) {
        return (
            <main className={styles.page}>
                <div className={styles.stateCard}>Loading room workspace…</div>
            </main>
        );
    }

    if (!room) {
        return (
            <main className={styles.page}>
                <div className={styles.stateCard}>
                    <h2>Room unavailable</h2>
                    <p>{errorMessage || "This coding room could not be found."}</p>
                    <Link to="/coding-rooms" className={styles.backLink}>
                        ← Back to coding rooms
                    </Link>
                </div>
            </main>
        );
    }

    const canEdit = isMember && room.status === "active";

    return (
        <main className={styles.page}>
            <header className={styles.header}>
                <div>
                    <Link to="/coding-rooms" className={styles.backLink}>
                        ← All coding rooms
                    </Link>
                    <div className={styles.titleRow}>
                        <h1>{room.roomName}</h1>
                        <span className={styles.badge}>
                            {LANGUAGE_LABELS[room.language] || room.language}
                        </span>
                        <span className={styles.badgeMuted}>{room.privacy}</span>
                        <span
                            className={
                                room.status === "active"
                                    ? styles.statusActive
                                    : styles.statusInactive
                            }
                        >
                            {room.status}
                        </span>
                    </div>
                    {room.description && (
                        <p className={styles.description}>{room.description}</p>
                    )}
                </div>

                <div className={styles.headerActions}>
                    <button
                        type="button"
                        className={styles.codeBadge}
                        onClick={handleCopyCode}
                        title="Click to copy invite code"
                    >
                        Code: <strong>{room.roomCode}</strong>
                        <span>{copied ? "Copied!" : "Copy"}</span>
                    </button>

                    {isOwner && (
                        <button
                            type="button"
                            className={styles.secondaryButton}
                            onClick={() => setIsSettingsOpen(true)}
                        >
                            Settings
                        </button>
                    )}

                    {!isMember ? (
                        <button
                            type="button"
                            className={styles.primaryButton}
                            onClick={handleJoin}
                        >
                            Join room
                        </button>
                    ) : isOwner ? (
                        <button
                            type="button"
                            className={styles.dangerButton}
                            onClick={handleDelete}
                        >
                            Delete room
                        </button>
                    ) : (
                        <button
                            type="button"
                            className={styles.secondaryButton}
                            onClick={handleLeave}
                        >
                            Leave room
                        </button>
                    )}
                </div>
            </header>

            {notice && (
                <div className={styles.notice} role="status">
                    {notice}
                </div>
            )}

            {errorMessage && (
                <div className={styles.errorBanner} role="alert">
                    {errorMessage}
                </div>
            )}

            <div className={styles.syncBanner}>
                <span
                    className={
                        socketStatus === "connected"
                            ? styles.dotOnline
                            : styles.dotOffline
                    }
                />
                <span>
                    {!isMember
                        ? "Join this room to enable live editing, presence, and chat."
                        : socketStatus === "connected"
                            ? "Live sync connected (basic last-write-wins sync; simultaneous edits may overwrite — click Save to persist snapshot)."
                            : socketStatus === "connecting"
                                ? "Connecting to real-time room server…"
                                : `Real-time connection unavailable${socketError ? ` (${socketError})` : ""}. Manual Save still works.`}
                </span>
                {isMember && (socketStatus === "error" || socketStatus === "disconnected") && (
                    <button
                        type="button"
                        className={styles.reconnectButton}
                        onClick={() => {
                            setSocketStatus("connecting");
                            setSocketError("");
                            socketRef.current?.connect();
                        }}
                    >
                        Reconnect
                    </button>
                )}
                {lastEditedBy && (
                    <em className={styles.lastEditor}>
                        Last edit: {lastEditedBy}
                    </em>
                )}
            </div>

            <div className={styles.grid}>
                <section className={styles.editorPanel}>
                    <div className={styles.editorToolbar}>
                        <div className={styles.toolbarLeft}>
                            <span className={styles.fileDot} />
                            <span>
                                workspace.{FILE_EXTENSIONS[room.language] || "js"}
                            </span>
                        </div>

                        <div className={styles.toolbarRight}>
                            {isOwner && (
                                <select
                                    value={room.language}
                                    onChange={handleLanguageChange}
                                    aria-label="Room language"
                                    className={styles.languageSelect}
                                >
                                    {Object.entries(LANGUAGE_LABELS).map(
                                        ([value, label]) => (
                                            <option key={value} value={value}>
                                                {label}
                                            </option>
                                        )
                                    )}
                                </select>
                            )}

                            <button
                                type="button"
                                className={styles.primaryButton}
                                onClick={handleSaveCode}
                                disabled={saving || !canEdit}
                            >
                                {saving ? "Saving..." : "Save code"}
                            </button>
                        </div>
                    </div>

                    <div className={styles.monacoContainer}>
                        <Editor
                            height="100%"
                            language={room.language}
                            theme="vs-dark"
                            value={code}
                            onChange={handleEditorChange}
                            loading={
                                <div className={styles.editorLoading}>
                                    Loading Monaco Editor…
                                </div>
                            }
                            options={{
                                readOnly: !canEdit,
                                minimap: { enabled: false },
                                fontSize: 14,
                                tabSize: 2,
                                wordWrap: "on",
                                automaticLayout: true,
                                scrollBeyondLastLine: false,
                                padding: { top: 14, bottom: 14 },
                            }}
                        />
                    </div>
                </section>

                <aside className={styles.sidebar}>
                    <div className={styles.sideTabs}>
                        <button
                            type="button"
                            className={
                                activeSideTab === "chat" ? styles.activeTab : ""
                            }
                            onClick={() => setActiveSideTab("chat")}
                        >
                            Chat ({messages.length})
                        </button>
                        <button
                            type="button"
                            className={
                                activeSideTab === "members" ? styles.activeTab : ""
                            }
                            onClick={() => setActiveSideTab("members")}
                        >
                            Members ({onlineUserIds.length}/{participants.length})
                        </button>
                    </div>

                    {activeSideTab === "chat" ? (
                        <section className={styles.chatPanel}>
                            <div className={styles.chatMessages}>
                                {!isMember ? (
                                    <p className={styles.emptyText}>
                                        Join the room to participate in chat.
                                    </p>
                                ) : messages.length === 0 ? (
                                    <p className={styles.emptyText}>
                                        No messages yet. Say hello to your team!
                                    </p>
                                ) : (
                                    messages.map((msg) => {
                                        const isSelf = msg.sender?._id === user?._id;
                                        return (
                                            <article
                                                key={msg._id}
                                                className={`${styles.chatBubble} ${isSelf ? styles.chatBubbleSelf : ""
                                                    }`}
                                            >
                                                <div className={styles.chatMeta}>
                                                    <strong>
                                                        {isSelf
                                                            ? "You"
                                                            : msg.sender?.fullName ||
                                                            "Member"}
                                                    </strong>
                                                    <span>
                                                        {new Date(
                                                            msg.createdAt
                                                        ).toLocaleTimeString([], {
                                                            hour: "2-digit",
                                                            minute: "2-digit",
                                                        })}
                                                    </span>
                                                </div>
                                                <p>{msg.content}</p>
                                            </article>
                                        );
                                    })
                                )}
                                <div ref={chatEndRef} />
                            </div>

                            <form
                                className={styles.chatForm}
                                onSubmit={handleSendChat}
                            >
                                <input
                                    type="text"
                                    value={chatInput}
                                    onChange={(e) => setChatInput(e.target.value)}
                                    placeholder={
                                        isMember
                                            ? "Type a message…"
                                            : "Join room to chat"
                                    }
                                    maxLength={MAX_CHAT_LENGTH}
                                    disabled={!isMember || sendingChat}
                                    aria-label="Room chat message"
                                />
                                <button
                                    type="submit"
                                    disabled={
                                        !isMember ||
                                        sendingChat ||
                                        !chatInput.trim()
                                    }
                                >
                                    Send
                                </button>
                            </form>
                            <div className={styles.chatCount}>
                                {chatInput.length}/{MAX_CHAT_LENGTH}
                            </div>
                        </section>
                    ) : (
                        <section className={styles.sideCard}>
                            <ul className={styles.memberList}>
                                {participants.map((member) => {
                                    const isOnline = onlineSet.has(member._id);
                                    return (
                                        <li
                                            key={member._id}
                                            className={styles.memberItem}
                                        >
                                            <span className={styles.memberAvatar}>
                                                {member.avatar?.url ? (
                                                    <img
                                                        src={member.avatar.url}
                                                        alt={member.fullName}
                                                    />
                                                ) : (
                                                    member.fullName?.[0]?.toUpperCase() ||
                                                    "Y"
                                                )}
                                                <i
                                                    className={
                                                        isOnline
                                                            ? styles.presenceOnline
                                                            : styles.presenceOffline
                                                    }
                                                    title={
                                                        isOnline ? "Online" : "Offline"
                                                    }
                                                />
                                            </span>
                                            <div className={styles.memberInfo}>
                                                <strong>{member.fullName}</strong>
                                                <span>
                                                    @{member.userName} ·{" "}
                                                    {isOnline ? "Online" : "Offline"}
                                                </span>
                                            </div>
                                            {member.role === "owner" && (
                                                <span className={styles.ownerBadge}>
                                                    Host
                                                </span>
                                            )}
                                        </li>
                                    );
                                })}
                            </ul>
                        </section>
                    )}
                </aside>
            </div>

            {isSettingsOpen && (
                <div
                    className={styles.modalOverlay}
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) {
                            setIsSettingsOpen(false);
                        }
                    }}
                >
                    <form
                        className={styles.modal}
                        onSubmit={handleSaveSettings}
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="room-settings-title"
                    >
                        <h2 id="room-settings-title">Room settings</h2>
                        <label className={styles.field}>
                            Room name
                            <input
                                type="text"
                                value={settingsForm.roomName}
                                onChange={(e) =>
                                    setSettingsForm((prev) => ({
                                        ...prev,
                                        roomName: e.target.value,
                                    }))
                                }
                                minLength={2}
                                maxLength={60}
                                required
                            />
                        </label>
                        <label className={styles.field}>
                            Description
                            <textarea
                                rows={3}
                                maxLength={180}
                                value={settingsForm.description}
                                onChange={(e) =>
                                    setSettingsForm((prev) => ({
                                        ...prev,
                                        description: e.target.value,
                                    }))
                                }
                            />
                        </label>
                        <label className={styles.field}>
                            Privacy
                            <select
                                value={settingsForm.privacy}
                                onChange={(e) =>
                                    setSettingsForm((prev) => ({
                                        ...prev,
                                        privacy: e.target.value,
                                    }))
                                }
                            >
                                <option value="public">Public</option>
                                <option value="private">Private</option>
                            </select>
                        </label>
                        <label className={styles.field}>
                            Status
                            <select
                                value={settingsForm.status}
                                onChange={(e) =>
                                    setSettingsForm((prev) => ({
                                        ...prev,
                                        status: e.target.value,
                                    }))
                                }
                            >
                                <option value="active">Active</option>
                                <option value="inactive">Inactive</option>
                            </select>
                        </label>
                        <div className={styles.modalActions}>
                            <button
                                type="button"
                                className={styles.secondaryButton}
                                onClick={() => setIsSettingsOpen(false)}
                                disabled={savingSettings}
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                className={styles.primaryButton}
                                disabled={savingSettings}
                            >
                                {savingSettings ? "Saving..." : "Save settings"}
                            </button>
                        </div>
                    </form>
                </div>
            )}
        </main>
    );
};

export default CodingRoomWorkspace;

import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import API from "../../api/api.js";
import { useAuth } from "../../Authontication/AuthProvider";
import styles from "../styles/CodingRoomWorkspace.module.css";

const LANGUAGE_LABELS = {
    javascript: "JavaScript",
    python: "Python",
    java: "Java",
    cpp: "C++",
};

const CodingRoomWorkspace = () => {
    const { roomId } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth();

    const [room, setRoom] = useState(null);
    const [code, setCode] = useState("");
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [copied, setCopied] = useState(false);
    const [notice, setNotice] = useState("");
    const [errorMessage, setErrorMessage] = useState("");

    const fetchRoom = useCallback(async () => {
        try {
            const response = await API.get(`/rooms/${roomId}`);
            const data = response.data?.data;
            setRoom(data);
            setCode(data?.code || "");
            setErrorMessage("");
        } catch (error) {
            setErrorMessage(
                error.response?.data?.message || "Failed to load coding room."
            );
        } finally {
            setLoading(false);
        }
    }, [roomId]);

    useEffect(() => {
        fetchRoom();
    }, [fetchRoom]);

    const isOwner = Boolean(
        room && user && room.host?._id === user._id
    );

    const handleCopyCode = async () => {
        if (!room?.roomCode) return;
        try {
            await navigator.clipboard.writeText(room.roomCode);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 2000);
        } catch {
            setNotice(`Room invite code: ${room.roomCode}`);
        }
    };

    const handleSaveCode = async () => {
        setSaving(true);
        setNotice("");
        setErrorMessage("");
        try {
            await API.patch(`/rooms/${roomId}/code`, { code });
            setNotice("Code snapshot saved to MongoDB.");
            window.setTimeout(() => setNotice(""), 2500);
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
        try {
            const response = await API.patch(`/rooms/${roomId}`, {
                language: nextLanguage,
            });
            setRoom((prev) => ({
                ...prev,
                language: response.data?.data?.language || nextLanguage,
            }));
            setNotice(`Language updated to ${LANGUAGE_LABELS[nextLanguage]}.`);
            window.setTimeout(() => setNotice(""), 2500);
        } catch (error) {
            setErrorMessage(
                error.response?.data?.message || "Failed to update language."
            );
        }
    };

    const handleJoin = async () => {
        setErrorMessage("");
        try {
            await API.post("/rooms/join", { roomId });
            await fetchRoom();
            setNotice("You joined this room.");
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
        if (!window.confirm("Delete this coding room permanently?")) return;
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

    const handleEditorKeyDown = (event) => {
        if (event.key === "Tab") {
            event.preventDefault();
            const target = event.target;
            const start = target.selectionStart;
            const end = target.selectionEnd;
            const updated = `${code.slice(0, start)}  ${code.slice(end)}`;
            setCode(updated);
            window.requestAnimationFrame(() => {
                target.selectionStart = target.selectionEnd = start + 2;
            });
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

                    {!room.isMember ? (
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
                <span>●</span>
                Live code snapshots save directly to MongoDB. Real-time Socket.IO
                sync and Monaco Editor can be enabled next once packages are approved.
            </div>

            <div className={styles.grid}>
                <section className={styles.editorPanel}>
                    <div className={styles.editorToolbar}>
                        <div className={styles.toolbarLeft}>
                            <span className={styles.fileDot} />
                            <span>
                                workspace.
                                {room.language === "python"
                                    ? "py"
                                    : room.language === "java"
                                        ? "java"
                                        : room.language === "cpp"
                                            ? "cpp"
                                            : "js"}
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
                                disabled={saving || !room.isMember}
                            >
                                {saving ? "Saving..." : "Save code"}
                            </button>
                        </div>
                    </div>

                    <textarea
                        className={styles.codeArea}
                        value={code}
                        onChange={(event) => setCode(event.target.value)}
                        onKeyDown={handleEditorKeyDown}
                        spellCheck={false}
                        readOnly={!room.isMember}
                        aria-label="Collaborative code editor"
                    />
                </section>

                <aside className={styles.sidebar}>
                    <div className={styles.sideCard}>
                        <h3>Members ({room.members?.length || 0})</h3>
                        <ul className={styles.memberList}>
                            {(room.members || []).map((member) => (
                                <li key={member._id} className={styles.memberItem}>
                                    <span className={styles.memberAvatar}>
                                        {member.avatar?.url ? (
                                            <img
                                                src={member.avatar.url}
                                                alt={member.fullName}
                                            />
                                        ) : (
                                            member.fullName?.[0]?.toUpperCase() || "Y"
                                        )}
                                    </span>
                                    <div className={styles.memberInfo}>
                                        <strong>{member.fullName}</strong>
                                        <span>@{member.userName}</span>
                                    </div>
                                    {member.role === "owner" && (
                                        <span className={styles.ownerBadge}>
                                            Host
                                        </span>
                                    )}
                                </li>
                            ))}
                        </ul>
                    </div>

                    <div className={styles.sideCard}>
                        <h3>Room info</h3>
                        <p className={styles.infoRow}>
                            <span>Status</span>
                            <strong>{room.status}</strong>
                        </p>
                        <p className={styles.infoRow}>
                            <span>Visibility</span>
                            <strong>{room.privacy}</strong>
                        </p>
                        <p className={styles.infoRow}>
                            <span>Language</span>
                            <strong>
                                {LANGUAGE_LABELS[room.language] || room.language}
                            </strong>
                        </p>
                    </div>
                </aside>
            </div>
        </main>
    );
};

export default CodingRoomWorkspace;

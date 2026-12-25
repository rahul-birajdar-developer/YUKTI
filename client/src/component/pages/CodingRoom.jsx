import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import API from "../../api/api.js";
import styles from "../styles/CodingRoom.module.css";

const LANGUAGE_OPTIONS = [
    { value: "javascript", label: "JavaScript", symbol: "JS" },
    { value: "python", label: "Python", symbol: "Py" },
    { value: "java", label: "Java", symbol: "Ja" },
    { value: "cpp", label: "C++", symbol: "C+" },
];

const getLanguageMeta = (value) =>
    LANGUAGE_OPTIONS.find((item) => item.value === value) || LANGUAGE_OPTIONS[0];

const formatStatus = (status) => {
    if (status === "active") return "Live";
    if (status === "inactive") return "Inactive";
    return "Closed";
};

const CodingRoom = () => {
    const navigate = useNavigate();

    const [rooms, setRooms] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [languageFilter, setLanguageFilter] = useState("all");
    const [joinCode, setJoinCode] = useState("");
    const [joiningCode, setJoiningCode] = useState(false);

    const [isCreateOpen, setIsCreateOpen] = useState(false);
    const [creating, setCreating] = useState(false);
    const [message, setMessage] = useState("");
    const [errorMessage, setErrorMessage] = useState("");

    const [roomName, setRoomName] = useState("");
    const [roomLanguage, setRoomLanguage] = useState("javascript");
    const [roomDescription, setRoomDescription] = useState("");
    const [roomVisibility, setRoomVisibility] = useState("public");

    const fetchRooms = useCallback(async () => {
        try {
            const response = await API.get("/rooms");
            setRooms(Array.isArray(response.data?.data) ? response.data.data : []);
            setErrorMessage("");
        } catch (error) {
            setErrorMessage(
                error.response?.data?.message ||
                    "Failed to load coding rooms. Please try again."
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchRooms();
    }, [fetchRooms]);

    const liveRooms = rooms.filter((room) => room.status === "active").length;

    const totalMembers = rooms.reduce(
        (total, room) => total + (room.memberCount || 0),
        0
    );

    const filteredRooms = useMemo(() => {
        const term = search.trim().toLowerCase();

        return rooms.filter((room) => {
            const langLabel = getLanguageMeta(room.language).label.toLowerCase();
            const matchesSearch =
                !term ||
                room.roomName.toLowerCase().includes(term) ||
                room.language.toLowerCase().includes(term) ||
                langLabel.includes(term) ||
                room.roomCode.toLowerCase().includes(term);

            const matchesLanguage =
                languageFilter === "all" || room.language === languageFilter;

            return matchesSearch && matchesLanguage;
        });
    }, [rooms, search, languageFilter]);

    const openCreateForm = () => {
        setIsCreateOpen(true);
        setMessage("");
        setErrorMessage("");
    };

    const closeCreateForm = () => {
        setIsCreateOpen(false);
        setRoomName("");
        setRoomLanguage("javascript");
        setRoomDescription("");
        setRoomVisibility("public");
    };

    const createRoom = async (event) => {
        event.preventDefault();
        const name = roomName.trim();
        if (!name) return;

        setCreating(true);
        setErrorMessage("");
        try {
            const response = await API.post("/rooms", {
                roomName: name,
                language: roomLanguage,
                description: roomDescription.trim(),
                privacy: roomVisibility,
            });
            const created = response.data?.data;
            closeCreateForm();
            if (created?._id) {
                navigate(`/coding-rooms/${created._id}`);
            } else {
                await fetchRooms();
                setMessage(`"${name}" has been created.`);
            }
        } catch (error) {
            setErrorMessage(
                error.response?.data?.message ||
                    "Failed to create coding room. Please try again."
            );
        } finally {
            setCreating(false);
        }
    };

    const joinRoom = async (room) => {
        setErrorMessage("");
        if (room.isMember) {
            navigate(`/coding-rooms/${room._id}`);
            return;
        }

        try {
            await API.post("/rooms/join", { roomId: room._id });
            navigate(`/coding-rooms/${room._id}`);
        } catch (error) {
            setErrorMessage(
                error.response?.data?.message || "Unable to join this room."
            );
        }
    };

    const handleJoinByCode = async (event) => {
        event.preventDefault();
        const code = joinCode.trim().toUpperCase();
        if (!code) return;

        setJoiningCode(true);
        setErrorMessage("");
        setMessage("");
        try {
            const response = await API.post("/rooms/join", { roomCode: code });
            const joined = response.data?.data;
            setJoinCode("");
            if (joined?._id) {
                navigate(`/coding-rooms/${joined._id}`);
            }
        } catch (error) {
            setErrorMessage(
                error.response?.data?.message ||
                    "Invalid room code or unable to join room."
            );
        } finally {
            setJoiningCode(false);
        }
    };

    return (
        <main className={styles.page}>
            <header className={styles.header}>
                <div>
                    <div className={styles.breadcrumb}>
                        <span>YUKTI</span>
                        <span>/</span>
                        <span>COLLABORATION</span>
                    </div>

                    <h1>Coding rooms<span>.</span></h1>

                    <p>
                        Think together, write code together, and learn from
                        each other.
                    </p>
                </div>

                <button
                    type="button"
                    className={styles.createButton}
                    onClick={openCreateForm}
                >
                    <span className={styles.createIcon}>＋</span>
                    Create room
                </button>
            </header>

            {message && (
                <div className={styles.notice} role="status">
                    <span>ⓘ</span>
                    <p>{message}</p>
                    <button
                        type="button"
                        onClick={() => setMessage("")}
                        aria-label="Dismiss message"
                    >
                        ×
                    </button>
                </div>
            )}

            {errorMessage && (
                <div className={styles.errorNotice} role="alert">
                    <span>!</span>
                    <p>{errorMessage}</p>
                    <button
                        type="button"
                        onClick={() => setErrorMessage("")}
                        aria-label="Dismiss error"
                    >
                        ×
                    </button>
                </div>
            )}

            <section className={styles.welcomeBanner}>
                <div className={styles.bannerContent}>
                    <span className={styles.bannerEyebrow}>
                        YOUR COLLABORATION SPACE
                    </span>
                    <h2>Better code starts with a team.</h2>
                    <p>
                        Find your coding partners, exchange ideas, and make
                        progress together.
                    </p>
                    <button
                        type="button"
                        className={styles.bannerButton}
                        onClick={openCreateForm}
                    >
                        Start a coding session <span>→</span>
                    </button>
                </div>

                <div className={styles.codeIllustration} aria-hidden="true">
                    <div className={styles.codeWindow}>
                        <div className={styles.windowBar}>
                            <i />
                            <i />
                            <i />
                            <span>collaborate.js</span>
                        </div>
                        <div className={styles.codeLines}>
                            <p><span>01</span> <b>const</b> team = [];</p>
                            <p><span>02</span> <b>function</b> build() {"{"}</p>
                            <p><span>03</span> &nbsp; learnTogether();</p>
                            <p><span>04</span> &nbsp; growTogether();</p>
                            <p><span>05</span> {"}"}</p>
                            <p><span>06</span> <em>team.run();</em></p>
                        </div>
                    </div>
                    <div className={styles.floatingBadge}>
                        <span />
                        Teamwork in progress
                    </div>
                </div>
            </section>

            <section className={styles.statsGrid}>
                <article className={styles.statCard}>
                    <div className={styles.statIcon}>⌘</div>
                    <div>
                        <span>Total rooms</span>
                        <strong>{rooms.length}</strong>
                        <small>Your coding spaces</small>
                    </div>
                </article>

                <article className={styles.statCard}>
                    <div className={`${styles.statIcon} ${styles.greenIcon}`}>
                        ●
                    </div>
                    <div>
                        <span>Live rooms</span>
                        <strong>{liveRooms}</strong>
                        <small>Ready to explore</small>
                    </div>
                </article>

                <article className={styles.statCard}>
                    <div className={`${styles.statIcon} ${styles.orangeIcon}`}>
                        ♧
                    </div>
                    <div>
                        <span>Room members</span>
                        <strong>{totalMembers}</strong>
                        <small>Across listed rooms</small>
                    </div>
                </article>
            </section>

            <section className={styles.roomsSection}>
                <div className={styles.sectionHeader}>
                    <div>
                        <span className={styles.sectionEyebrow}>
                            FIND YOUR TEAM
                        </span>
                        <h2>Explore coding rooms</h2>
                        <p>Choose a room or join a private room with its invite code.</p>
                    </div>

                    <span className={styles.resultCount}>
                        {filteredRooms.length}{" "}
                        {filteredRooms.length === 1 ? "room" : "rooms"}
                    </span>
                </div>

                <div className={styles.toolbar}>
                    <div className={styles.searchBox}>
                        <span aria-hidden="true">⌕</span>
                        <input
                            type="search"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Search rooms, languages or room code..."
                            aria-label="Search coding rooms"
                        />
                        {search && (
                            <button
                                type="button"
                                onClick={() => setSearch("")}
                                aria-label="Clear search"
                            >
                                ×
                            </button>
                        )}
                    </div>

                    <label className={styles.filterControl}>
                        <span>Language</span>
                        <select
                            value={languageFilter}
                            onChange={(event) =>
                                setLanguageFilter(event.target.value)
                            }
                            aria-label="Filter by language"
                        >
                            <option value="all">All languages</option>
                            {LANGUAGE_OPTIONS.map((language) => (
                                <option key={language.value} value={language.value}>
                                    {language.label}
                                </option>
                            ))}
                        </select>
                    </label>

                    <form
                        className={styles.joinCodeForm}
                        onSubmit={handleJoinByCode}
                    >
                        <input
                            type="text"
                            value={joinCode}
                            onChange={(event) =>
                                setJoinCode(event.target.value.toUpperCase())
                            }
                            placeholder="Invite code"
                            maxLength={8}
                            aria-label="Join room with invite code"
                        />
                        <button
                            type="submit"
                            className={styles.joinCodeButton}
                            disabled={joiningCode || !joinCode.trim()}
                        >
                            {joiningCode ? "Joining..." : "Join"}
                        </button>
                    </form>
                </div>

                {loading ? (
                    <div className={styles.emptyState}>
                        <div>⌘</div>
                        <h3>Loading coding rooms…</h3>
                        <p>Fetching active rooms from the server.</p>
                    </div>
                ) : filteredRooms.length > 0 ? (
                    <div className={styles.roomGrid}>
                        {filteredRooms.map((room) => {
                            const langMeta = getLanguageMeta(room.language);
                            const hostName = room.host?.fullName || "YUKTI Member";
                            const iconClass =
                                room.language === "python"
                                    ? styles.languagePython
                                    : room.language === "java"
                                        ? styles.languageJava
                                        : room.language === "cpp"
                                            ? styles.languageC
                                            : "";

                            return (
                                <article className={styles.roomCard} key={room._id}>
                                    <div className={styles.roomCardTop}>
                                        <div
                                            className={`${styles.languageIcon} ${iconClass}`}
                                        >
                                            {langMeta.symbol}
                                        </div>

                                        <span className={styles.liveBadge}>
                                            <span />
                                            {room.privacy === "private"
                                                ? "Private"
                                                : formatStatus(room.status)}
                                        </span>
                                    </div>

                                    <div className={styles.roomTitleRow}>
                                        <h3>{room.roomName}</h3>
                                        <span className={styles.roomId}>
                                            {room.roomCode}
                                        </span>
                                    </div>

                                    <p className={styles.roomDescription}>
                                        {room.description ||
                                            "Collaborate and solve coding problems together."}
                                    </p>

                                    <div className={styles.roomMeta}>
                                        <span className={styles.languageTag}>
                                            {langMeta.label}
                                        </span>
                                        <span className={styles.memberCount}>
                                            <span aria-hidden="true">♧</span>
                                            {room.memberCount || 0}{" "}
                                            {room.memberCount === 1
                                                ? "member"
                                                : "members"}
                                        </span>
                                    </div>

                                    <div className={styles.roomFooter}>
                                        <div className={styles.hostInfo}>
                                            <span className={styles.hostAvatar}>
                                                {hostName[0]?.toUpperCase() || "Y"}
                                            </span>
                                            <span>
                                                Hosted by <strong>{hostName}</strong>
                                            </span>
                                        </div>

                                        <button
                                            type="button"
                                            className={styles.joinButton}
                                            onClick={() => joinRoom(room)}
                                            aria-label={`${room.isMember ? "Open" : "Join"} ${room.roomName}`}
                                        >
                                            {room.isMember ? "Open room" : "Join room"}{" "}
                                            <span>→</span>
                                        </button>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                ) : (
                    <div className={styles.emptyState}>
                        <div>⌕</div>
                        <h3>No coding rooms found</h3>
                        <p>
                            Try another search or language, or create the first room.
                        </p>
                        <button
                            type="button"
                            className={styles.createButton}
                            onClick={openCreateForm}
                        >
                            ＋ Create room
                        </button>
                    </div>
                )}
            </section>

            {isCreateOpen && (
                <div
                    className={styles.modalOverlay}
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) {
                            closeCreateForm();
                        }
                    }}
                >
                    <section
                        className={styles.modal}
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="create-room-title"
                    >
                        <div className={styles.modalHeader}>
                            <div>
                                <span className={styles.sectionEyebrow}>
                                    BUILD TOGETHER
                                </span>
                                <h2 id="create-room-title">Create a coding room</h2>
                                <p>Set up a space for your next coding session.</p>
                            </div>

                            <button
                                type="button"
                                className={styles.closeButton}
                                onClick={closeCreateForm}
                                aria-label="Close form"
                            >
                                ×
                            </button>
                        </div>

                        <form className={styles.createForm} onSubmit={createRoom}>
                            <div className={styles.formField}>
                                <label htmlFor="roomName">Room name</label>
                                <input
                                    id="roomName"
                                    value={roomName}
                                    onChange={(event) =>
                                        setRoomName(event.target.value)
                                    }
                                    placeholder="e.g. Weekend DSA Practice"
                                    minLength={2}
                                    maxLength={60}
                                    required
                                    autoFocus
                                />
                            </div>

                            <div className={styles.formField}>
                                <label htmlFor="roomLanguage">Coding language</label>
                                <select
                                    id="roomLanguage"
                                    value={roomLanguage}
                                    onChange={(event) =>
                                        setRoomLanguage(event.target.value)
                                    }
                                >
                                    {LANGUAGE_OPTIONS.map((language) => (
                                        <option
                                            key={language.value}
                                            value={language.value}
                                        >
                                            {language.label}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className={styles.formField}>
                                <label htmlFor="roomDescription">
                                    Description <span>(optional)</span>
                                </label>
                                <textarea
                                    id="roomDescription"
                                    value={roomDescription}
                                    onChange={(event) =>
                                        setRoomDescription(event.target.value)
                                    }
                                    placeholder="What will your team work on?"
                                    rows={3}
                                    maxLength={180}
                                />
                            </div>

                            <div className={styles.formField}>
                                <label htmlFor="roomVisibility">Room visibility</label>
                                <select
                                    id="roomVisibility"
                                    value={roomVisibility}
                                    onChange={(event) =>
                                        setRoomVisibility(event.target.value)
                                    }
                                >
                                    <option value="public">
                                        Public — discoverable by everyone
                                    </option>
                                    <option value="private">
                                        Private — invite code required
                                    </option>
                                </select>
                            </div>

                            <div className={styles.modalActions}>
                                <button
                                    type="button"
                                    className={styles.cancelButton}
                                    onClick={closeCreateForm}
                                    disabled={creating}
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className={styles.createButton}
                                    disabled={creating}
                                >
                                    {creating ? "Creating..." : "Create room"}{" "}
                                    {!creating && <span>→</span>}
                                </button>
                            </div>
                        </form>
                    </section>
                </div>
            )}

            <footer className={styles.footer}>
                <span>YUKTI COLLABORATIVE SYSTEM</span>
                <span>Code together. Grow together.</span>
            </footer>
        </main>
    );
};

export default CodingRoom;

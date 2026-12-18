
import { useMemo, useState } from "react";
import styles from "../styles/CodingRoom.module.css";

const INITIAL_ROOMS = [
    {
        id: "YK101",
        name: "JavaScript Practice",
        language: "JavaScript",
        members: 3,
        status: "Live",
        description: "Practice JavaScript fundamentals and solve problems together.",
        host: "Rahul",
    },
    {
        id: "YK102",
        name: "Python DSA Practice",
        language: "Python",
        members: 2,
        status: "Live",
        description: "Learn data structures and algorithms through team practice.",
        host: "Ananya",
    },
    {
        id: "YK103",
        name: "React Study Group",
        language: "React",
        members: 4,
        status: "Live",
        description: "Build React components and discuss frontend development.",
        host: "Arjun",
    },
];

const LANGUAGE_OPTIONS = [
    "JavaScript",
    "Python",
    "React",
    "Java",
    "C++",
];

const CodingRoom = () => {
    const [rooms, setRooms] = useState(INITIAL_ROOMS);
    const [search, setSearch] = useState("");
    const [languageFilter, setLanguageFilter] = useState("All");
    const [isCreateOpen, setIsCreateOpen] = useState(false);
    const [selectedRoom, setSelectedRoom] = useState(null);
    const [message, setMessage] = useState("");
    const [roomName, setRoomName] = useState("");
    const [roomLanguage, setRoomLanguage] = useState("JavaScript");
    const [roomDescription, setRoomDescription] = useState("");
    const [roomVisibility, setRoomVisibility] = useState("Public");

    const liveRooms = rooms.filter((room) => room.status === "Live").length;

    const totalMembers = rooms.reduce(
        (total, room) => total + room.members,
        0
    );

    const filteredRooms = useMemo(() => {
        const term = search.trim().toLowerCase();

        return rooms.filter((room) => {
            const matchesSearch =
                room.name.toLowerCase().includes(term) ||
                room.language.toLowerCase().includes(term) ||
                room.id.toLowerCase().includes(term);

            const matchesLanguage =
                languageFilter === "All" ||
                room.language === languageFilter;

            return matchesSearch && matchesLanguage;
        });
    }, [rooms, search, languageFilter]);

    const openCreateForm = () => {
        setSelectedRoom(null);
        setIsCreateOpen(true);
        setMessage("");
    };

    const closeCreateForm = () => {
        setIsCreateOpen(false);
        setRoomName("");
        setRoomLanguage("JavaScript");
        setRoomDescription("");
        setRoomVisibility("Public");
    };

    const createRoom = (event) => {
        event.preventDefault();

        const name = roomName.trim();

        if (!name) return;

        const newRoom = {
            id: `YK${101 + rooms.length}`,
            name,
            language: roomLanguage,
            members: 1,
            status: "Live",
            description:
                roomDescription.trim() ||
                "A new collaborative coding room.",
            host: "You",
            visibility: roomVisibility,
        };

        setRooms((previous) => [...previous, newRoom]);
        setLanguageFilter("All");
        setSearch("");
        closeCreateForm();
        setMessage(`"${name}" has been created.`);
    };

    const joinRoom = (room) => {
        setSelectedRoom(room);
        setMessage(
            `Demo mode: You selected ${room.name}. Connect your room backend to join a real coding session.`
        );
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
                        <p>Choose a room that matches what you want to learn.</p>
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
                            placeholder="Search rooms, languages or room ID..."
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
                            <option value="All">All languages</option>
                            {LANGUAGE_OPTIONS.map((language) => (
                                <option key={language} value={language}>
                                    {language}
                                </option>
                            ))}
                        </select>
                    </label>
                </div>

                {filteredRooms.length > 0 ? (
                    <div className={styles.roomGrid}>
                        {filteredRooms.map((room, index) => (
                            <article className={styles.roomCard} key={room.id}>
                                <div className={styles.roomCardTop}>
                                    <div
                                        className={`${styles.languageIcon} ${styles[`language${room.language.replace(
                                            /[^a-zA-Z]/g,
                                            ""
                                        )}`] || ""
                                            }`}
                                    >
                                        {room.language === "JavaScript"
                                            ? "JS"
                                            : room.language === "Python"
                                                ? "Py"
                                                : room.language === "React"
                                                    ? "⚛"
                                                    : room.language.slice(0, 2)}
                                    </div>

                                    <span className={styles.liveBadge}>
                                        <span />
                                        {room.status}
                                    </span>
                                </div>

                                <div className={styles.roomTitleRow}>
                                    <h3>{room.name}</h3>
                                    <span className={styles.roomId}>
                                        {room.id}
                                    </span>
                                </div>

                                <p className={styles.roomDescription}>
                                    {room.description}
                                </p>

                                <div className={styles.roomMeta}>
                                    <span className={styles.languageTag}>
                                        {room.language}
                                    </span>
                                    <span className={styles.memberCount}>
                                        <span aria-hidden="true">♧</span>
                                        {room.members}{" "}
                                        {room.members === 1 ? "member" : "members"}
                                    </span>
                                </div>

                                <div className={styles.roomFooter}>
                                    <div className={styles.hostInfo}>
                                        <span className={styles.hostAvatar}>
                                            {room.host?.[0] || "Y"}
                                        </span>
                                        <span>
                                            Hosted by <strong>{room.host || "Yukti member"}</strong>
                                        </span>
                                    </div>

                                    <button
                                        type="button"
                                        className={styles.joinButton}
                                        onClick={() => joinRoom(room)}
                                        aria-label={`Select ${room.name}`}
                                    >
                                        Join room <span>→</span>
                                    </button>
                                </div>
                            </article>
                        ))}
                    </div>
                ) : (
                    <div className={styles.emptyState}>
                        <div>⌕</div>
                        <h3>No coding rooms found</h3>
                        <p>
                            Try another search or language, or create a new room.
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
                                        <option key={language} value={language}>
                                            {language}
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
                                    <option value="Public">
                                        Public — discoverable by everyone
                                    </option>
                                    <option value="Private">
                                        Private — invite-based (demo only)
                                    </option>
                                </select>
                                <small>
                                    Private rooms are not access-controlled until
                                    backend permissions are implemented.
                                </small>
                            </div>

                            <div className={styles.modalActions}>
                                <button
                                    type="button"
                                    className={styles.cancelButton}
                                    onClick={closeCreateForm}
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className={styles.createButton}
                                >
                                    Create room <span>→</span>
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

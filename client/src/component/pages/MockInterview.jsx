
import { useState } from "react";
import styles from "../styles/MockInterview.module.css";

const interviewTypes = [
    {
        id: 1,
        title: "Technical Interview",
        category: "Technical",
        description: "Practice coding questions, algorithms, and problem-solving.",
        icon: "</>",
        duration: "30 min",
        level: "Intermediate",
        color: "purple",
    },
    {
        id: 2,
        title: "HR Interview",
        category: "HR",
        description: "Prepare for introductions, behavioral questions, and teamwork.",
        icon: "✦",
        duration: "20 min",
        level: "Beginner",
        color: "green",
    },
    {
        id: 3,
        title: "System Design",
        category: "System Design",
        description: "Discuss architecture, scalability, and engineering decisions.",
        icon: "⌘",
        duration: "45 min",
        level: "Advanced",
        color: "orange",
    },
    {
        id: 4,
        title: "Frontend Interview",
        category: "Frontend",
        description: "Review React, JavaScript, UI concepts, and web fundamentals.",
        icon: "◈",
        duration: "30 min",
        level: "Intermediate",
        color: "blue",
    },
];

const MockInterview = () => {
    const [selectedType, setSelectedType] = useState(interviewTypes[0]);
    const [difficulty, setDifficulty] = useState("Intermediate");
    const [duration, setDuration] = useState("30 minutes");
    const [interviewer, setInterviewer] = useState("Peer interview");
    const [showSetup, setShowSetup] = useState(false);
    const [activeTab, setActiveTab] = useState("All");
    const [sessions, setSessions] = useState([]);
    const [notice, setNotice] = useState("");

    const tabs = ["All", "Technical", "HR", "System Design", "Frontend"];

    const filteredTypes =
        activeTab === "All"
            ? interviewTypes
            : interviewTypes.filter((item) => item.category === activeTab);

    const startSetup = (type) => {
        setSelectedType(type);
        setDifficulty(type.level);
        setDuration(type.duration.replace(" min", " minutes"));
        setNotice("");
        setShowSetup(true);
    };

    const createSession = (event) => {
        event.preventDefault();

        const newSession = {
            id: Date.now(),
            title: selectedType.title,
            difficulty,
            duration,
            interviewer,
        };

        setSessions((previous) => [newSession, ...previous]);
        setShowSetup(false);
        setNotice(
            `${selectedType.title} setup saved. Connect a backend to invite participants and run a live interview.`
        );
    };

    return (
        <>
            <section className={styles.interviewPage}>
                <header className={styles.pageHeader}>
                    <div>
                        <span className={styles.eyebrow}>YUKTI CAREER STUDIO</span>
                        <h1>Mock Interviews<span>.</span></h1>
                        <p>
                            Practice with purpose. Prepare with confidence.
                        </p>
                    </div>

                    <div className={styles.headerIcon} aria-hidden="true">
                        <span>◷</span>
                        <i />
                    </div>
                </header>

                <section className={styles.hero}>
                    <div className={styles.heroText}>
                        <span className={styles.heroTag}>
                            <span /> INTERVIEW PREPARATION
                        </span>
                        <h2>Your next opportunity starts here.</h2>
                        <p>
                            Build confidence through structured practice,
                            realistic questions, and collaborative sessions.
                        </p>
                        <button
                            type="button"
                            className={styles.heroButton}
                            onClick={() => startSetup(interviewTypes[0])}
                        >
                            Set up an interview <span>→</span>
                        </button>
                    </div>

                    <div className={styles.interviewIllustration} aria-hidden="true">
                        <div className={`${styles.person} ${styles.personOne}`}>
                            <span>👨‍💻</span>
                            <i />
                        </div>
                        <div className={styles.callWindow}>
                            <div className={styles.callTop}>
                                <span />
                                <span />
                                <span />
                                <small>Yukti Meet</small>
                            </div>
                            <div className={styles.callContent}>
                                <div className={styles.avatar}>Y</div>
                                <strong>Interview in progress</strong>
                                <span>Think · Communicate · Grow</span>
                                <div className={styles.callBars}>
                                    <i />
                                    <i />
                                    <i />
                                    <i />
                                    <i />
                                    <i />
                                    <i />
                                </div>
                            </div>
                            <div className={styles.callBottom}>
                                <i>●</i><i>●</i><i>●</i>
                            </div>
                        </div>
                        <div className={`${styles.person} ${styles.personTwo}`}>
                            <span>👩‍💻</span>
                            <i />
                        </div>
                        <div className={styles.floatingBadge}>✦ Ready to grow</div>
                    </div>
                </section>

                <div className={styles.statsGrid}>
                    <article className={styles.statCard}>
                        <span className={`${styles.statIcon} ${styles.iconPurple}`}>
                            ◈
                        </span>
                        <div>
                            <small>Interview formats</small>
                            <strong>{interviewTypes.length}</strong>
                            <span>Explore different roles</span>
                        </div>
                    </article>

                    <article className={styles.statCard}>
                        <span className={`${styles.statIcon} ${styles.iconGreen}`}>
                            ✓
                        </span>
                        <div>
                            <small>Setups created</small>
                            <strong>{sessions.length}</strong>
                            <span>Ready for your next step</span>
                        </div>
                    </article>

                    <article className={styles.statCard}>
                        <span className={`${styles.statIcon} ${styles.iconOrange}`}>
                            ↗
                        </span>
                        <div>
                            <small>Skill development</small>
                            <strong>100%</strong>
                            <span>Every practice counts</span>
                        </div>
                    </article>
                </div>

                <div className={styles.sectionHeading}>
                    <div>
                        <h2>Choose your interview</h2>
                        <p>Select a format that matches your career goals.</p>
                    </div>
                </div>

                <div className={styles.tabs}>
                    {tabs.map((tab) => (
                        <button
                            type="button"
                            key={tab}
                            className={`${styles.tab} ${activeTab === tab ? styles.activeTab : ""
                                }`}
                            onClick={() => setActiveTab(tab)}
                        >
                            {tab}
                        </button>
                    ))}
                </div>

                <div className={styles.interviewGrid}>
                    {filteredTypes.map((type) => (
                        <article className={styles.interviewCard} key={type.id}>
                            <div className={styles.cardTop}>
                                <div
                                    className={`${styles.typeIcon} ${styles[type.color]
                                        }`}
                                >
                                    {type.icon}
                                </div>
                                <span className={styles.formatBadge}>
                                    {type.category}
                                </span>
                            </div>

                            <h3>{type.title}</h3>
                            <p className={styles.cardDescription}>
                                {type.description}
                            </p>

                            <div className={styles.cardMeta}>
                                <span>◷ {type.duration}</span>
                                <span>◉ {type.level}</span>
                            </div>

                            <div className={styles.cardFooter}>
                                <span className={styles.practiceLabel}>
                                    Practice session
                                </span>
                                <button
                                    type="button"
                                    className={styles.startButton}
                                    onClick={() => startSetup(type)}
                                >
                                    Prepare <span>→</span>
                                </button>
                            </div>
                        </article>
                    ))}
                </div>

                {notice && (
                    <div className={styles.notice} role="status">
                        <span>✓</span>
                        <p>{notice}</p>
                        <button
                            type="button"
                            onClick={() => setNotice("")}
                            aria-label="Dismiss notification"
                        >
                            ×
                        </button>
                    </div>
                )}

                {sessions.length > 0 && (
                    <section className={styles.sessionsSection}>
                        <div className={styles.sectionHeading}>
                            <div>
                                <h2>Your interview setups</h2>
                                <p>Sessions you have configured in this visit.</p>
                            </div>
                            <span className={styles.sessionCount}>
                                {sessions.length} created
                            </span>
                        </div>

                        <div className={styles.sessionList}>
                            {sessions.map((session) => (
                                <article className={styles.sessionItem} key={session.id}>
                                    <div className={styles.sessionIcon}>◷</div>
                                    <div className={styles.sessionInfo}>
                                        <strong>{session.title}</strong>
                                        <span>
                                            {session.difficulty} · {session.duration} · {session.interviewer}
                                        </span>
                                    </div>
                                    <span className={styles.pendingBadge}>
                                        Setup saved
                                    </span>
                                </article>
                            ))}
                        </div>
                    </section>
                )}

                {showSetup && selectedType && (
                    <div
                        className={styles.modalOverlay}
                        onMouseDown={(event) => {
                            if (event.target === event.currentTarget) {
                                setShowSetup(false);
                            }
                        }}
                    >
                        <form className={styles.setupModal} onSubmit={createSession}>
                            <button
                                type="button"
                                className={styles.closeButton}
                                onClick={() => setShowSetup(false)}
                                aria-label="Close setup"
                            >
                                ×
                            </button>

                            <span className={styles.eyebrow}>PERSONALIZE YOUR SESSION</span>
                            <h2>Set up your interview</h2>
                            <p className={styles.modalDescription}>
                                Customize your {selectedType.title.toLowerCase()} practice.
                            </p>

                            <label className={styles.fieldLabel}>
                                Interview format
                                <input value={selectedType.title} readOnly />
                            </label>

                            <label className={styles.fieldLabel}>
                                Difficulty
                                <select
                                    value={difficulty}
                                    onChange={(event) => setDifficulty(event.target.value)}
                                >
                                    <option>Beginner</option>
                                    <option>Intermediate</option>
                                    <option>Advanced</option>
                                </select>
                            </label>

                            <label className={styles.fieldLabel}>
                                Session duration
                                <select
                                    value={duration}
                                    onChange={(event) => setDuration(event.target.value)}
                                >
                                    <option>15 minutes</option>
                                    <option>20 minutes</option>
                                    <option>30 minutes</option>
                                    <option>45 minutes</option>
                                    <option>60 minutes</option>
                                </select>
                            </label>

                            <label className={styles.fieldLabel}>
                                Interview style
                                <select
                                    value={interviewer}
                                    onChange={(event) => setInterviewer(event.target.value)}
                                >
                                    <option>Peer interview</option>
                                    <option>Solo practice</option>
                                    <option>Mentor interview</option>
                                </select>
                            </label>

                            <div className={styles.modalNote}>
                                This saves a local setup only. Live calls, invitations,
                                and interview questions require backend integration.
                            </div>

                            <div className={styles.modalActions}>
                                <button
                                    type="button"
                                    className={styles.cancelButton}
                                    onClick={() => setShowSetup(false)}
                                >
                                    Cancel
                                </button>
                                <button type="submit" className={styles.confirmButton}>
                                    Save setup <span>→</span>
                                </button>
                            </div>
                        </form>
                    </div>
                )}
            </section >
        </>
    );
};

export default MockInterview;

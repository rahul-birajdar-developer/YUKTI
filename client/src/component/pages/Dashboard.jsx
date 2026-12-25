
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../Authontication/AuthProvider";
import StatCard from "../dashboard/StartCard";
import styles from "../styles/Dashboard.module.css";

const activities = [
    {
        icon: "</>",
        title: "Coding Practice",
        description: "Solve problems and sharpen your logic.",
        label: "Practice now",
        color: "purple",
        action: "practice",
    },
    {
        icon: "⌘",
        title: "Coding Rooms",
        description: "Collaborate and write code with others.",
        label: "Explore rooms",
        color: "blue",
        action: "rooms",
    },
    {
        icon: "◷",
        title: "Mock Interviews",
        description: "Prepare for your next technical interview.",
        label: "Get prepared",
        color: "orange",
        action: "interviews",
    },
];

const roadmap = [
    { title: "Programming Fundamentals", detail: "Variables, loops, and functions", status: "Start here" },
    { title: "Data Structures", detail: "Arrays, strings, stacks, and queues", status: "Next up" },
    { title: "Algorithms", detail: "Searching, sorting, and recursion", status: "Coming up" },
];

const Dashboard = () => {
    const navigate = useNavigate();
    const { user } = useAuth();
    const firstName = user?.fullName?.trim().split(/\s+/)[0] || "Developer";
    const challengeCompleted = false;

    const handleNavigation = (action) => {
        const routes = {
            practice: "/practice",
            rooms: "/coding-rooms",
            interviews: "/interviews",
        };

        if (routes[action]) {
            navigate(routes[action]);
        }
    };

    return (
        <main className={styles.dashboard}>
            <section className={styles.welcome}>
                <div className={styles.welcomeText}>
                    <span className={styles.eyebrow}>YUKTI STUDENT WORKSPACE</span>
                    <h1>
                        Welcome back, {firstName}<span> 👋</span>
                    </h1>
                    <p>
                        Every great developer started somewhere.
                        Let's make today count.
                    </p>
                    <button
                        type="button"
                        className={styles.primaryButton}
                        onClick={() => handleNavigation("practice")}
                    >
                        Continue learning <span>→</span>
                    </button>
                </div>

                <div className={styles.welcomeArtwork} aria-hidden="true">
                    <div className={`${styles.orbit} ${styles.orbitOne}`} />
                    <div className={`${styles.orbit} ${styles.orbitTwo}`} />
                    <div className={styles.codeCard}>
                        <div className={styles.codeHeader}>
                            <i /><i /><i />
                            <span>your-progress.js</span>
                        </div>
                        <div className={styles.codeLines}>
                            <p><span>01</span> <b>const</b> future = <em>"developer"</em>;</p>
                            <p><span>02</span> <b>while</b> (learning) {"{"}</p>
                            <p><span>03</span> &nbsp; practice();</p>
                            <p><span>04</span> &nbsp; improve();</p>
                            <p><span>05</span> {"}"}</p>
                        </div>
                    </div>
                    <div className={styles.floatingStar}>✦</div>
                    <div className={styles.floatingCheck}>✓</div>
                </div>
            </section>

            <section className={styles.statsSection}>
                <div className={styles.sectionTitle}>
                    <div>
                        <h2>Your overview</h2>
                        <p>Your learning journey at a glance.</p>
                    </div>
                    <span className={styles.todayBadge}>YOUR PROGRESS</span>
                </div>

                <div className={styles.statsGrid}>
                    <StatCard
                        icon="⌘"
                        label="Problems Solved"
                        value={challengeCompleted ? "1" : "0"}
                        note="Your practice progress"
                        color="purple"
                    />
                    <StatCard
                        icon="◷"
                        label="Practice Hours"
                        value="0"
                        note="Keep learning"
                        color="blue"
                    />
                    <StatCard
                        icon="♨"
                        label="Day Streak"
                        value="0"
                        note="Stay consistent"
                        color="orange"
                    />
                    <StatCard
                        icon="▣"
                        label="Coding Rooms"
                        value="0"
                        note="Learn together"
                        color="green"
                    />
                </div>
            </section>

            <section className={styles.mainGrid}>
                <div className={styles.leftColumn}>
                    <div className={styles.sectionTitle}>
                        <div>
                            <h2>Pick up where you left off</h2>
                            <p>Choose what you want to work on today.</p>
                        </div>
                    </div>

                    <div className={styles.activityList}>
                        {activities.map((activity) => (
                            <article
                                className={styles.activityCard}
                                key={activity.action}
                            >
                                <div
                                    className={`${styles.activityIcon} ${styles[activity.color]
                                        }`}
                                >
                                    {activity.icon}
                                </div>

                                <div className={styles.activityInfo}>
                                    <h3>{activity.title}</h3>
                                    <p>{activity.description}</p>
                                </div>

                                <button
                                    type="button"
                                    className={styles.activityButton}
                                    onClick={() => handleNavigation(activity.action)}
                                    aria-label={`${activity.label}: ${activity.title}`}
                                >
                                    <span>{activity.label}</span>
                                    <b>→</b>
                                </button>
                            </article>
                        ))}
                    </div>

                    <section className={styles.challengeCard}>
                        <div className={styles.challengeTop}>
                            <span className={styles.challengeIcon}>✦</span>
                            <span className={styles.challengeBadge}>
                                DAILY CHALLENGE
                            </span>
                            <span className={styles.easyBadge}>Easy</span>
                        </div>

                        <h3>Two Sum</h3>
                        <p>
                            Given an array of integers, find two numbers that add
                            up to a target value.
                        </p>

                        <div className={styles.challengeFooter}>
                            <span>Arrays · Hash Map</span>
                            <button
                                type="button"
                                onClick={() => {
                                    if (!challengeCompleted) {
                                        handleNavigation("practice");
                                    }
                                }}
                                className={styles.challengeButton}
                            >
                                {challengeCompleted ? "Completed ✓" : "Solve challenge →"}
                            </button>
                        </div>
                    </section>
                </div>

                <aside className={styles.rightColumn}>
                    <div className={styles.sectionTitle}>
                        <div>
                            <h2>Your roadmap</h2>
                            <p>Small steps, stronger skills.</p>
                        </div>
                    </div>

                    <section className={styles.roadmapCard}>
                        <div className={styles.roadmapHeader}>
                            <div className={styles.roadmapHeaderIcon}>↗</div>
                            <div>
                                <h3>Developer journey</h3>
                                <p>Suggested learning path</p>
                            </div>
                        </div>

                        <div className={styles.roadmapList}>
                            {roadmap.map((item, index) => (
                                <div className={styles.roadmapItem} key={item.title}>
                                    <div className={styles.roadmapTrack}>
                                        <span
                                            className={
                                                index === 0
                                                    ? styles.currentStep
                                                    : styles.futureStep
                                            }
                                        >
                                            {index + 1}
                                        </span>
                                        {index !== roadmap.length - 1 && (
                                            <i className={styles.trackLine} />
                                        )}
                                    </div>
                                    <div className={styles.roadmapInfo}>
                                        <strong>{item.title}</strong>
                                        <p>{item.detail}</p>
                                        <span>{item.status}</span>
                                    </div>
                                </div>
                            ))}
                        </div>

                        <button
                            type="button"
                            className={styles.roadmapButton}
                            onClick={() => handleNavigation("practice")}
                        >
                            Explore coding practice <span>→</span>
                        </button>
                    </section>

                    <section className={styles.tipCard}>
                        <div className={styles.tipIcon}>✧</div>
                        <span className={styles.tipLabel}>YUKTI TIP</span>
                        <h3>Consistency beats intensity.</h3>
                        <p>
                            Even 20 minutes of focused practice each day can
                            help you build lasting coding habits.
                        </p>
                    </section>
                </aside>
            </section>

            <footer className={styles.dashboardFooter}>
                <span>YUKTI · Learn together. Build together.</span>
                <span>One problem at a time.</span>
            </footer>
        </main>
    );
};

export default Dashboard;

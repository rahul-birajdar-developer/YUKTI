
import { useMemo, useState } from "react";
import styles from "../styles/PracticeRoom.module.css";

const problems = [
    {
        id: 1,
        title: "Two Sum",
        category: "Arrays",
        level: "Easy",
        description: "Find two numbers that add up to a target.",
        time: "15 min",
        tags: ["Array", "Hash Map"],
    },
    {
        id: 2,
        title: "Reverse a String",
        category: "Strings",
        level: "Easy",
        description: "Reverse a string without using built-in reverse methods.",
        time: "10 min",
        tags: ["String", "Two Pointers"],
    },
    {
        id: 3,
        title: "Valid Parentheses",
        category: "Stack",
        level: "Medium",
        description: "Check whether brackets are correctly balanced.",
        time: "20 min",
        tags: ["Stack", "String"],
    },
    {
        id: 4,
        title: "Binary Search",
        category: "Searching",
        level: "Medium",
        description: "Find a target value in a sorted array efficiently.",
        time: "20 min",
        tags: ["Binary Search", "Array"],
    },
    {
        id: 5,
        title: "Merge Sort",
        category: "Sorting",
        level: "Hard",
        description: "Sort an array using the divide-and-conquer approach.",
        time: "30 min",
        tags: ["Sorting", "Recursion"],
    },
];

const categories = [
    "All Topics",
    "Arrays",
    "Strings",
    "Stack",
    "Searching",
    "Sorting",
];

const PracticeRoom = () => {
    const [search, setSearch] = useState("");
    const [category, setCategory] = useState("All Topics");
    const [difficulty, setDifficulty] = useState("All Levels");
    const [selectedProblem, setSelectedProblem] = useState(null);
    const [completed, setCompleted] = useState([]);

    const filteredProblems = useMemo(() => {
        return problems.filter((problem) => {
            const matchesSearch = [
                problem.title,
                problem.category,
                ...problem.tags,
            ].some((value) =>
                value.toLowerCase().includes(search.toLowerCase())
            );

            const matchesCategory =
                category === "All Topics" ||
                problem.category === category;

            const matchesDifficulty =
                difficulty === "All Levels" ||
                problem.level === difficulty;

            return matchesSearch && matchesCategory && matchesDifficulty;
        });
    }, [search, category, difficulty]);

    const markCompleted = (id) => {
        setCompleted((previous) =>
            previous.includes(id)
                ? previous
                : [...previous, id]
        );
        setSelectedProblem(null);
    };

    const easyCount = problems.filter((p) => p.level === "Easy").length;
    const mediumCount = problems.filter((p) => p.level === "Medium").length;
    const hardCount = problems.filter((p) => p.level === "Hard").length;

    return (
        <section className={styles.practicePage}>
            <header className={styles.pageHeading}>
                <div>
                    <span className={styles.eyebrow}>
                        YUKTI LEARNING SPACE
                    </span>
                    <h1>Practice makes progress<span>.</span></h1>
                    <p>
                        Build problem-solving skills, one challenge at a time.
                    </p>
                </div>

                <div className={styles.headingIcon} aria-hidden="true">
                    <span>&lt;/&gt;</span>
                </div>
            </header>

            <section className={styles.hero}>
                <div className={styles.heroContent}>
                    <span className={styles.heroLabel}>
                        <span className={styles.liveDot} />
                        YOUR NEXT CHALLENGE
                    </span>

                    <h2>Think it. Code it. Solve it.</h2>
                    <p>
                        Practice core programming concepts and keep building
                        your developer confidence.
                    </p>

                    <button
                        className={styles.heroButton}
                        onClick={() => {
                            const next = problems.find(
                                (problem) => !completed.includes(problem.id)
                            );
                            setSelectedProblem(next || problems[0]);
                        }}
                    >
                        Continue practicing <span>→</span>
                    </button>
                </div>

                <div className={styles.codeArt} aria-hidden="true">
                    <div className={styles.codeTopbar}>
                        <i />
                        <i />
                        <i />
                        <span>solution.js</span>
                    </div>
                    <div className={styles.codeBody}>
                        <p><span>01</span> <b>function</b> solve(input) {"{"}</p>
                        <p><span>02</span> &nbsp; <em>const</em> result = [];</p>
                        <p><span>03</span> &nbsp; <b>return</b> result;</p>
                        <p><span>04</span> {"}"}</p>
                        <p className={styles.codeComment}>// keep learning ✨</p>
                    </div>
                </div>
                <div className={styles.heroGlow} />
            </section>

            <div className={styles.statsGrid}>
                <article className={styles.statCard}>
                    <div className={`${styles.statIcon} ${styles.purpleIcon}`}>
                        <span>⌘</span>
                    </div>
                    <div>
                        <span className={styles.statLabel}>Total problems</span>
                        <strong>{problems.length}</strong>
                        <small>Available to practice</small>
                    </div>
                </article>

                <article className={styles.statCard}>
                    <div className={`${styles.statIcon} ${styles.greenIcon}`}>
                        <span>✓</span>
                    </div>
                    <div>
                        <span className={styles.statLabel}>Completed</span>
                        <strong>{completed.length}</strong>
                        <small>
                            {Math.round((completed.length / problems.length) * 100)}% of this set
                        </small>
                    </div>
                </article>

                <article className={styles.statCard}>
                    <div className={`${styles.statIcon} ${styles.orangeIcon}`}>
                        <span>↗</span>
                    </div>
                    <div>
                        <span className={styles.statLabel}>Still to solve</span>
                        <strong>{problems.length - completed.length}</strong>
                        <small>Keep your streak going</small>
                    </div>
                </article>
            </div>

            <div className={styles.sectionHeading}>
                <div>
                    <h2>Explore problems</h2>
                    <p>Find the right challenge for your skill level.</p>
                </div>
                <span className={styles.problemCount}>
                    {filteredProblems.length} problems
                </span>
            </div>

            <div className={styles.filters}>
                <label className={styles.searchBox}>
                    <span aria-hidden="true">⌕</span>
                    <input
                        type="search"
                        placeholder="Search problems or topics..."
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        aria-label="Search problems or topics"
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
                </label>

                <select
                    className={styles.filterSelect}
                    value={difficulty}
                    onChange={(event) => setDifficulty(event.target.value)}
                    aria-label="Filter by difficulty"
                >
                    <option>All Levels</option>
                    <option>Easy</option>
                    <option>Medium</option>
                    <option>Hard</option>
                </select>
            </div>

            <div className={styles.categoryList}>
                {categories.map((item) => (
                    <button
                        type="button"
                        key={item}
                        onClick={() => setCategory(item)}
                        className={`${styles.categoryButton} ${category === item ? styles.activeCategory : ""
                            }`}
                    >
                        {item}
                    </button>
                ))}
            </div>

            <div className={styles.problemList}>
                {filteredProblems.length > 0 ? (
                    filteredProblems.map((problem, index) => {
                        const isCompleted = completed.includes(problem.id);

                        return (
                            <article
                                className={`${styles.problemCard} ${isCompleted ? styles.completedCard : ""
                                    }`}
                                key={problem.id}
                            >
                                <div className={styles.problemNumber}>
                                    {isCompleted ? "✓" : String(index + 1).padStart(2, "0")}
                                </div>

                                <div className={styles.problemInfo}>
                                    <div className={styles.problemTitleRow}>
                                        <h3>{problem.title}</h3>
                                        {isCompleted && (
                                            <span className={styles.doneBadge}>
                                                Completed
                                            </span>
                                        )}
                                    </div>
                                    <p>{problem.description}</p>
                                    <div className={styles.problemMeta}>
                                        <span>{problem.category}</span>
                                        {problem.tags.map((tag) => (
                                            <span key={tag} className={styles.tag}>
                                                {tag}
                                            </span>
                                        ))}
                                        <span className={styles.time}>
                                            ◷ {problem.time}
                                        </span>
                                    </div>
                                </div>

                                <div className={styles.problemActions}>
                                    <span
                                        className={`${styles.difficulty} ${styles[problem.level.toLowerCase()]
                                            }`}
                                    >
                                        {problem.level}
                                    </span>
                                    <button
                                        type="button"
                                        className={styles.solveButton}
                                        onClick={() => setSelectedProblem(problem)}
                                    >
                                        {isCompleted ? "Review" : "Solve"} <span>→</span>
                                    </button>
                                </div>
                            </article>
                        );
                    })
                ) : (
                    <div className={styles.emptyState}>
                        <span>⌕</span>
                        <h3>No problems found</h3>
                        <p>Try another search or change your filters.</p>
                        <button
                            type="button"
                            onClick={() => {
                                setSearch("");
                                setCategory("All Topics");
                                setDifficulty("All Levels");
                            }}
                        >
                            Clear filters
                        </button>
                    </div>
                )}
            </div>

            <section className={styles.difficultyGuide}>
                <div>
                    <span className={`${styles.guideDot} ${styles.easyDot}`} />
                    <div><strong>{easyCount} Easy</strong><p>Build your foundations</p></div>
                </div>
                <div>
                    <span className={`${styles.guideDot} ${styles.mediumDot}`} />
                    <div><strong>{mediumCount} Medium</strong><p>Strengthen your logic</p></div>
                </div>
                <div>
                    <span className={`${styles.guideDot} ${styles.hardDot}`} />
                    <div><strong>{hardCount} Hard</strong><p>Challenge yourself</p></div>
                </div>
            </section>

            {selectedProblem && (
                <div
                    className={styles.modalOverlay}
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) {
                            setSelectedProblem(null);
                        }
                    }}
                >
                    <section
                        className={styles.problemModal}
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="problem-modal-title"
                    >
                        <button
                            type="button"
                            className={styles.closeButton}
                            onClick={() => setSelectedProblem(null)}
                            aria-label="Close problem details"
                        >
                            ×
                        </button>

                        <span className={styles.modalEyebrow}>
                            YUKTI CODING CHALLENGE
                        </span>
                        <h2 id="problem-modal-title">{selectedProblem.title}</h2>
                        <p>{selectedProblem.description}</p>

                        <div className={styles.modalMeta}>
                            <span>{selectedProblem.category}</span>
                            <span>{selectedProblem.level}</span>
                            <span>{selectedProblem.time}</span>
                        </div>

                        <div className={styles.modalNotice}>
                            <strong>Your coding workspace is next.</strong>
                            <p>
                                This demo opens problem details. Connect your code
                                editor and test runner to enable actual coding and
                                submission.
                            </p>
                        </div>

                        <div className={styles.modalActions}>
                            <button
                                type="button"
                                className={styles.cancelButton}
                                onClick={() => setSelectedProblem(null)}
                            >
                                Back to problems
                            </button>
                            {!completed.includes(selectedProblem.id) && (
                                <button
                                    type="button"
                                    className={styles.completeButton}
                                    onClick={() => markCompleted(selectedProblem.id)}
                                >
                                    Mark as completed ✓
                                </button>
                            )}
                        </div>
                    </section>
                </div>
            )}
        </section>
    );
};

export default PracticeRoom;

import { useRef, useState } from "react";
import API from "../../api/api.js";
import { useAuth } from "../../Authontication/AuthProvider";
import styles from "../styles/Profile.module.css";

const LANGUAGES = ["JavaScript", "Python", "Java", "C", "C++"];

const DEMO_PROJECTS = [
    {
        name: "Campus Connect",
        category: "Web Development",
        description: "A platform to connect students and share opportunities.",
        status: "In progress",
        initials: "CC",
    },
    {
        name: "Skill Exchange",
        category: "Collaborative Learning",
        description: "Helping students learn and grow through teamwork.",
        status: "Planning",
        initials: "SE",
    },
];

const INTERESTS = [
    "Web Development",
    "App Development",
    "UI/UX Design",
    "AI / ML",
    "Open Source",
    "Problem Solving",
];

const mapUserToProfile = (user) => ({
    username: user?.userName || "",
    name: user?.fullName || "",
    email: user?.email || "",
    college: user?.college || "",
    skillLevel: user?.skillLevel || "Beginner",
    preferredLanguages: Array.isArray(user?.preferredLanguages)
        ? user.preferredLanguages
        : [],
    bio: user?.bio || "",
    interests: Array.isArray(user?.interests) ? user.interests : [],
    availability: user?.availability || "Open to collaborate",
    avatarUrl: user?.avatar?.url || "",
});

function Profile() {
    const { user, setUser } = useAuth();
    const fileInputRef = useRef(null);

    const [draftProfile, setDraftProfile] = useState(null);
    const [isEditing, setIsEditing] = useState(false);
    const [saving, setSaving] = useState(false);
    const [uploadingAvatar, setUploadingAvatar] = useState(false);
    const [message, setMessage] = useState("");
    const [errorMessage, setErrorMessage] = useState("");

    const profile = isEditing && draftProfile ? draftProfile : mapUserToProfile(user);

    const initials =
        profile.name
            .trim()
            .split(/\s+/)
            .filter(Boolean)
            .map((word) => word[0])
            .join("")
            .slice(0, 2)
            .toUpperCase() || "YU";

    const updateField = (event) => {
        const { name, value } = event.target;

        setDraftProfile((previous) => ({
            ...(previous || mapUserToProfile(user)),
            [name]: value,
        }));
    };

    const toggleItem = (field, item) => {
        setDraftProfile((previous) => {
            const current = previous || mapUserToProfile(user);
            return {
                ...current,
                [field]: current[field].includes(item)
                    ? current[field].filter((value) => value !== item)
                    : [...current[field], item],
            };
        });
    };

    const startEditing = () => {
        const mapped = mapUserToProfile(user);
        setDraftProfile({
            ...mapped,
            preferredLanguages: [...mapped.preferredLanguages],
            interests: [...mapped.interests],
        });
        setIsEditing(true);
        setMessage("");
        setErrorMessage("");
    };

    const cancelEditing = () => {
        setDraftProfile(null);
        setIsEditing(false);
        setMessage("");
        setErrorMessage("");
    };

    const saveProfile = async (event) => {
        event.preventDefault();
        setSaving(true);
        setMessage("");
        setErrorMessage("");

        try {
            const response = await API.patch("/users/profile", {
                fullName: profile.name.trim(),
                userName: profile.username.trim(),
                college: profile.college.trim(),
                bio: profile.bio.trim(),
                skillLevel: profile.skillLevel,
                preferredLanguages: profile.preferredLanguages,
                interests: profile.interests,
                availability: profile.availability,
            });

            const updatedUser = response.data?.data;
            if (updatedUser) {
                setUser(updatedUser);
            }

            setDraftProfile(null);
            setIsEditing(false);
            setMessage("Your collaborator profile has been updated.");
            window.setTimeout(() => setMessage(""), 3500);
        } catch (error) {
            setErrorMessage(
                error.response?.data?.message ||
                    "Failed to update profile. Please try again."
            );
        } finally {
            setSaving(false);
        }
    };

    const handleAvatarChange = async (event) => {
        const file = event.target.files?.[0];
        if (!file) return;

        setUploadingAvatar(true);
        setMessage("");
        setErrorMessage("");

        const formData = new FormData();
        formData.append("avatar", file);

        try {
            const response = await API.patch("/users/avatar", formData, {
                headers: { "Content-Type": "multipart/form-data" },
            });

            const updatedUser = response.data?.data;
            if (updatedUser) {
                setUser(updatedUser);
                const avatarUrl = updatedUser.avatar?.url || "";
                setDraftProfile((prev) => (prev ? { ...prev, avatarUrl } : prev));
            }

            setMessage("Profile photo updated successfully.");
            window.setTimeout(() => setMessage(""), 3500);
        } catch (error) {
            setErrorMessage(
                error.response?.data?.message ||
                    "Failed to upload profile photo. Check file type (JPEG/PNG/WebP, max 2 MB)."
            );
        } finally {
            setUploadingAvatar(false);
            if (fileInputRef.current) {
                fileInputRef.current.value = "";
            }
        }
    };

    return (
        <main className={styles.page}>
            <header className={styles.header}>
                <div>
                    <div className={styles.breadcrumb}>
                        <span>YUKTI</span>
                        <span>/</span>
                        <span>MY WORKSPACE</span>
                    </div>

                    <h1>My profile</h1>
                    <p>
                        Show your strengths. Find your people. Build something
                        meaningful together.
                    </p>
                </div>

                {!isEditing && (
                    <button
                        type="button"
                        className={styles.primaryButton}
                        onClick={startEditing}
                    >
                        <span aria-hidden="true">✎</span>
                        Edit profile
                    </button>
                )}
            </header>

            {message && (
                <div className={styles.successMessage} role="status">
                    <span>✓</span>
                    {message}
                </div>
            )}

            {errorMessage && (
                <div className={styles.errorMessage} role="alert">
                    <span>!</span>
                    {errorMessage}
                </div>
            )}

            <form onSubmit={saveProfile}>
                <section className={styles.hero}>
                    <div className={styles.heroPattern} />

                    <div className={styles.heroIdentity}>
                        <div className={styles.avatar}>
                            {profile.avatarUrl ? (
                                <img
                                    src={profile.avatarUrl}
                                    alt={profile.name || "Profile avatar"}
                                    className={styles.avatarImage}
                                />
                            ) : (
                                initials
                            )}
                            <span className={styles.avatarCheck}>✓</span>
                        </div>

                        <div className={styles.heroText}>
                            <span className={styles.memberLabel}>
                                YUKTI COLLABORATOR
                            </span>
                            <h2>{profile.name || "Your name"}</h2>
                            <p>
                                @{profile.username || "username"}
                                <span className={styles.heroDot}>•</span>
                                {profile.college || "Add your institution"}
                            </p>

                            <div className={styles.heroTags}>
                                <span className={styles.levelTag}>
                                    {profile.skillLevel}
                                </span>
                                <span className={styles.availabilityTag}>
                                    <span />
                                    {profile.availability}
                                </span>
                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp"
                                    onChange={handleAvatarChange}
                                    style={{ display: "none" }}
                                />
                                <button
                                    type="button"
                                    className={styles.avatarUploadButton}
                                    disabled={uploadingAvatar}
                                    onClick={() => fileInputRef.current?.click()}
                                >
                                    {uploadingAvatar ? "Uploading..." : "Change photo"}
                                </button>
                            </div>
                        </div>
                    </div>

                    <div className={styles.heroMessage}>
                        <span className={styles.heroMessageIcon}>✳</span>
                        <div>
                            <strong>Great things happen together.</strong>
                            <p>
                                Let others know what you can contribute.
                            </p>
                        </div>
                    </div>
                </section>

                <div className={styles.workspace}>
                    <div className={styles.mainColumn}>
                        <section className={styles.panel}>
                            <div className={styles.panelHeader}>
                                <div className={styles.panelTitle}>
                                    <span className={styles.panelIcon}>01</span>
                                    <div>
                                        <h3>Personal information</h3>
                                        <p>Basic details about you.</p>
                                    </div>
                                </div>
                                <span className={styles.sectionLabel}>
                                    YOUR DETAILS
                                </span>
                            </div>

                            <div className={styles.fieldGrid}>
                                <div className={styles.field}>
                                    <label htmlFor="name">Full name</label>
                                    <input
                                        id="name"
                                        name="name"
                                        value={profile.name}
                                        onChange={updateField}
                                        disabled={!isEditing || saving}
                                        required
                                        maxLength={60}
                                        autoComplete="name"
                                    />
                                </div>

                                <div className={styles.field}>
                                    <label htmlFor="username">Username</label>
                                    <input
                                        id="username"
                                        name="username"
                                        value={profile.username}
                                        onChange={updateField}
                                        disabled={!isEditing || saving}
                                        required
                                        minLength={3}
                                        maxLength={20}
                                        autoComplete="username"
                                    />
                                </div>

                                <div className={styles.field}>
                                    <label htmlFor="email">
                                        Email address (read-only)
                                    </label>
                                    <input
                                        id="email"
                                        type="email"
                                        name="email"
                                        value={profile.email}
                                        disabled
                                        autoComplete="email"
                                    />
                                </div>

                                <div className={styles.field}>
                                    <label htmlFor="college">
                                        College / institution
                                    </label>
                                    <input
                                        id="college"
                                        name="college"
                                        value={profile.college}
                                        onChange={updateField}
                                        disabled={!isEditing || saving}
                                        maxLength={120}
                                        placeholder="Your college or institution"
                                    />
                                </div>
                            </div>

                            <div className={styles.bioField}>
                                <label htmlFor="bio">About me</label>
                                <textarea
                                    id="bio"
                                    name="bio"
                                    value={profile.bio}
                                    onChange={updateField}
                                    disabled={!isEditing || saving}
                                    maxLength={250}
                                    rows={3}
                                    placeholder="What are you passionate about?"
                                />
                                {isEditing && (
                                    <span className={styles.characterCount}>
                                        {profile.bio.length}/250
                                    </span>
                                )}
                            </div>
                        </section>

                        <section className={styles.panel}>
                            <div className={styles.panelHeader}>
                                <div className={styles.panelTitle}>
                                    <span className={styles.panelIcon}>02</span>
                                    <div>
                                        <h3>Skills & interests</h3>
                                        <p>
                                            Help teammates discover your strengths.
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <div className={styles.field}>
                                <label htmlFor="skillLevel">Experience level</label>
                                <select
                                    id="skillLevel"
                                    name="skillLevel"
                                    value={profile.skillLevel}
                                    onChange={updateField}
                                    disabled={!isEditing || saving}
                                >
                                    <option value="Beginner">Beginner</option>
                                    <option value="Intermediate">
                                        Intermediate
                                    </option>
                                    <option value="Advanced">Advanced</option>
                                </select>
                            </div>

                            <div className={styles.chipGroup}>
                                <div className={styles.chipHeading}>
                                    <label>Programming languages</label>
                                    <span>Select your skills</span>
                                </div>

                                <div className={styles.chips}>
                                    {LANGUAGES.map((language) => {
                                        const selected =
                                            profile.preferredLanguages.includes(
                                                language
                                            );

                                        return (
                                            <label
                                                key={language}
                                                className={`${styles.chip} ${selected ? styles.chipSelected : ""
                                                    } ${!isEditing ? styles.chipDisabled : ""}`}
                                            >
                                                <input
                                                    type="checkbox"
                                                    checked={selected}
                                                    disabled={!isEditing || saving}
                                                    onChange={() =>
                                                        toggleItem(
                                                            "preferredLanguages",
                                                            language
                                                        )
                                                    }
                                                />
                                                <span>
                                                    {selected ? "✓" : "+"}
                                                </span>
                                                {language}
                                            </label>
                                        );
                                    })}
                                </div>
                            </div>

                            <div className={styles.chipGroup}>
                                <div className={styles.chipHeading}>
                                    <label>Areas of interest</label>
                                    <span>What would you like to work on?</span>
                                </div>

                                <div className={styles.chips}>
                                    {INTERESTS.map((interest) => {
                                        const selected =
                                            profile.interests.includes(interest);

                                        return (
                                            <label
                                                key={interest}
                                                className={`${styles.chip} ${selected ? styles.chipSelected : ""
                                                    } ${!isEditing ? styles.chipDisabled : ""}`}
                                            >
                                                <input
                                                    type="checkbox"
                                                    checked={selected}
                                                    disabled={!isEditing || saving}
                                                    onChange={() =>
                                                        toggleItem(
                                                            "interests",
                                                            interest
                                                        )
                                                    }
                                                />
                                                <span>
                                                    {selected ? "✓" : "+"}
                                                </span>
                                                {interest}
                                            </label>
                                        );
                                    })}
                                </div>
                            </div>
                        </section>

                        <section className={styles.panel}>
                            <div className={styles.panelHeader}>
                                <div className={styles.panelTitle}>
                                    <span className={styles.panelIcon}>03</span>
                                    <div>
                                        <h3>Collaboration preferences</h3>
                                        <p>
                                            Let others know if you're open to teamwork.
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <div className={styles.field}>
                                <label htmlFor="availability">
                                    Collaboration status
                                </label>
                                <select
                                    id="availability"
                                    name="availability"
                                    value={profile.availability}
                                    onChange={updateField}
                                    disabled={!isEditing || saving}
                                >
                                    <option value="Open to collaborate">
                                        Open to collaborate
                                    </option>
                                    <option value="Looking for a team">
                                        Looking for a team
                                    </option>
                                    <option value="Available to mentor">
                                        Available to mentor
                                    </option>
                                    <option value="Currently busy">
                                        Currently busy
                                    </option>
                                </select>
                            </div>
                        </section>

                        {isEditing && (
                            <div className={styles.formActions}>
                                <button
                                    type="button"
                                    className={styles.secondaryButton}
                                    onClick={cancelEditing}
                                    disabled={saving}
                                >
                                    Discard changes
                                </button>

                                <button
                                    type="submit"
                                    className={styles.primaryButton}
                                    disabled={saving}
                                >
                                    {saving ? "Saving..." : "Save profile"}{" "}
                                    {!saving && <span>→</span>}
                                </button>
                            </div>
                        )}
                    </div>

                    <aside className={styles.rightColumn}>
                        <section className={styles.sidePanel}>
                            <div className={styles.sidePanelHeading}>
                                <div>
                                    <span className={styles.sideEyebrow}>
                                        YOUR CONTRIBUTIONS
                                    </span>
                                    <h3>Project space</h3>
                                </div>
                                <span className={styles.projectCount}>
                                    {DEMO_PROJECTS.length}
                                </span>
                            </div>

                            <p className={styles.sideDescription}>
                                A glimpse of the collaborative work happening
                                in your space.
                            </p>

                            <div className={styles.projectList}>
                                {DEMO_PROJECTS.map((project) => (
                                    <article
                                        key={project.name}
                                        className={styles.projectCard}
                                    >
                                        <div className={styles.projectTop}>
                                            <div className={styles.projectAvatar}>
                                                {project.initials}
                                            </div>
                                            <span
                                                className={`${styles.projectStatus} ${project.status === "In progress"
                                                        ? styles.inProgress
                                                        : styles.planning
                                                    }`}
                                            >
                                                {project.status}
                                            </span>
                                        </div>

                                        <h4>{project.name}</h4>
                                        <span className={styles.projectCategory}>
                                            {project.category}
                                        </span>
                                        <p>{project.description}</p>
                                    </article>
                                ))}
                            </div>

                            <p className={styles.demoNotice}>
                                Demo projects · Connect your projects API to
                                show real contributions.
                            </p>
                        </section>

                        <section className={styles.tipCard}>
                            <span className={styles.tipIcon}>✦</span>
                            <h3>Make your profile count</h3>
                            <p>
                                Clear skills and interests make it easier for
                                like-minded collaborators to find you.
                            </p>
                        </section>
                    </aside>
                </div>
            </form>

            <footer className={styles.footer}>
                <span>YUKTI COLLABORATIVE SYSTEM</span>
                <span>Learn · Connect · Create</span>
            </footer>
        </main>
    );
}

export default Profile;

// React hook used to store form values, error messages, and UI flags.
import { useState } from "react";
// React Router hooks to read the current URL (`/login` vs `/register`) and redirect after auth.
import { useLocation, useNavigate } from "react-router-dom";
// Scoped CSS Module styles so class names do not collide with other pages.
import styles from "./Auth.module.css";
// Custom hook that gives access to login() and register() from AuthProvider.
import { useAuth } from "./AuthProvider";

// Basic email validation pattern: text + "@" + domain + "." + extension (with no spaces).
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Combined Login and Sign Up page component.
 * Displays the YUKTI branding/illustration on the left and the authentication form on the right.
 * The active mode (Login vs Sign Up) is derived directly from the URL (`/login` or `/register`).
 */
function Auth() {
    // Provides the current URL path and optional `location.state.from` saved by ProtectedRoute.
    const location = useLocation();
    // Function used to navigate programmatically to another route.
    const navigate = useNavigate();
    // Auth actions that call the backend and update global user state.
    const { login, register } = useAuth();

    // Derive the active mode from the URL instead of duplicating it in separate state.
    // Visiting `/register` shows Sign Up; any other auth route shows Login.
    const isLogin = location.pathname !== "/register";

    // Controls whether the password input shows dots (`password`) or plain text (`text`).
    const [showPassword, setShowPassword] = useState(false);
    // Disables the submit button while an API request is running to prevent duplicate submissions.
    const [submitting, setSubmitting] = useState(false);
    // Stores validation or backend error text shown inside the red error banner.
    const [errorMessage, setErrorMessage] = useState("");
    // Single state object holding all controlled input values for both Login and Sign Up forms.
    const [formData, setFormData] = useState({
        fullName: "",
        username: "",
        email: "",
        password: "",
        confirmPassword: "",
    });

    /**
     * Switches between the Login and Sign Up tabs by updating the URL.
     *
     * @param {"login"|"signup"} tab - Tab selected by the user.
     */
    const switchTab = (tab) => {
        // Clear any previous error so stale messages do not carry over across tabs.
        setErrorMessage("");
        // Use `replace: true` so toggling tabs does not fill the browser Back button history.
        navigate(tab === "signup" ? "/register" : "/login", { replace: true });
    };

    /**
     * Validates form inputs and submits credentials to the backend via AuthProvider.
     * On success, redirects the user back to the page they originally tried to visit (or `/`).
     *
     * @param {React.FormEvent<HTMLFormElement>} e - Form submit event.
     */
    const handleSubmit = async (e) => {
        // Stop the browser's default full-page reload on form submit.
        e.preventDefault();
        setErrorMessage("");

        // Remove accidental leading or trailing whitespace before validating and sending.
        const trimmedEmail = formData.email.trim();
        const trimmedFullName = formData.fullName.trim();
        const trimmedUsername = formData.username.trim();

        // Client-side checks give instant feedback before making a network call.
        // The backend repeats all of these validations for security.
        if (!EMAIL_REGEX.test(trimmedEmail)) {
            setErrorMessage("Please enter a valid email address.");
            return;
        }
        if (!isLogin && !trimmedFullName) {
            setErrorMessage("Please enter your full name.");
            return;
        }
        if (!isLogin && !trimmedUsername) {
            setErrorMessage("Please enter a username.");
            return;
        }
        if (formData.password.length < 8) {
            setErrorMessage("Password must be at least 8 characters long.");
            return;
        }
        if (!isLogin && formData.password !== formData.confirmPassword) {
            setErrorMessage("Passwords do not match.");
            return;
        }

        // Lock the submit button while waiting for the backend response.
        setSubmitting(true);
        try {
            if (isLogin) {
                // Calls POST /api/users/login through AuthProvider.
                await login({
                    email: trimmedEmail,
                    password: formData.password,
                });
            } else {
                // Calls POST /api/users/register through AuthProvider.
                // Note: the backend expects the key `userName` (camelCase).
                await register({
                    fullName: trimmedFullName,
                    userName: trimmedUsername,
                    email: trimmedEmail,
                    password: formData.password,
                });
            }

            // If ProtectedRoute redirected the user here from a specific page (e.g. `/coding-rooms/123`),
            // send them back to that exact page; otherwise go to the Dashboard (`/`).
            const redirectTo = location.state?.from?.pathname || "/";
            navigate(redirectTo, { replace: true });
        } catch (error) {
            // Show the backend's error message when available, or a safe fallback message.
            setErrorMessage(
                error.response?.data?.message ||
                    "Something went wrong. Please try again."
            );
        } finally {
            // Always re-enable the submit button whether login/signup succeeded or failed.
            setSubmitting(false);
        }
    };

    return (
        <div className={styles.authPage}>
            {/* LEFT SIDE: Branding, CSS coding illustration, and platform feature highlights */}
            <section className={styles.leftPanel}>
                <div className={styles.brand}>
                    <span className={styles.brandIcon}>&lt;/&gt;</span>
                    <span>YUKTI <span className={styles.hindi}>(युक्ति)</span></span>
                </div>

                <p className={styles.tagline}>
                    Collaborative Coding &amp; Practice Platform
                    <br />
                    for College Students
                </p>

                {/* Decorative coding illustration built purely with HTML elements and CSS */}
                <div className={styles.illustration}>
                    <div className={styles.windowGlow}></div>

                    <div className={styles.codeWindow}>
                        <div className={styles.windowDots}>
                            <i></i><i></i><i></i>
                        </div>
                        <p className={styles.codePurple}>function solveProblem() {"{"}</p>
                        <p className={styles.codeBlue}> const ideas = "YUKTI";</p>
                        <p className={styles.codePink}> return success;</p>
                        <p className={styles.codePurple}>{"}"}</p>
                    </div>

                    <div className={styles.student}>
                        <div className={styles.headphones}>🎧</div>
                        <div className={styles.studentEmoji}>👨🏻‍💻</div>
                        <div className={styles.studentLabel}>YUKTI CODER</div>
                    </div>

                    <div className={styles.floatingCard}>
                        <span>👥</span>
                        <small>Collaborate</small>
                    </div>

                    <div className={styles.chartCard}>
                        <span>↗</span>
                        <div className={styles.chartBars}>
                            <i></i><i></i><i></i><i></i><i></i>
                        </div>
                    </div>

                    <div className={styles.laptop}>
                        <span>&lt;/&gt;</span>
                        <small>YUKTI Workspace</small>
                    </div>

                    <div className={styles.books}>
                        <span>DSA</span>
                        <span>WEB DEV</span>
                        <span>CODING</span>
                    </div>

                    <div className={styles.plant}>🪴</div>
                </div>

                {/* Summary cards highlighting the main YUKTI modules */}
                <div className={styles.features}>
                    <div className={styles.feature}>
                        <span>♧</span>
                        <strong>Coding Rooms</strong>
                        <small>Real-time Collaboration</small>
                    </div>

                    <div className={styles.feature}>
                        <span>&lt;/&gt;</span>
                        <strong>Practice</strong>
                        <small>Solve &amp; Submit</small>
                    </div>

                    <div className={styles.feature}>
                        <span>♙</span>
                        <strong>Mock Interviews</strong>
                        <small>Technical Prep</small>
                    </div>

                    <div className={styles.feature}>
                        <span>↗</span>
                        <strong>Progress Tracking</strong>
                        <small>Stats, Streak &amp; Analytics</small>
                    </div>
                </div>
            </section>

            {/* RIGHT SIDE: Tab switcher and Login / Sign Up form card */}
            <section className={styles.rightPanel}>
                <div className={styles.authCard}>
                    {/* Mode switcher buttons synced with `/register` and `/login` */}
                    <div className={styles.tabs}>

                        <button
                            type="button"
                            className={!isLogin ? styles.activeTab : ""}
                            onClick={() => switchTab("signup")}
                        >
                            Sign Up
                        </button>

                        <button
                            type="button"
                            className={isLogin ? styles.activeTab : ""}
                            onClick={() => switchTab("login")}
                        >
                            Login
                        </button>
                    </div>

                    <div className={styles.heading}>
                        <h1>
                            {isLogin ? "Welcome Back to YUKTI 👋" : "Join YUKTI Today 🚀"}
                        </h1>
                        <p>
                            {isLogin
                                ? "Continue your coding journey with your account"
                                : "Create your account and start your coding journey"}
                        </p>
                    </div>

                    {/* Authentication form: calls handleSubmit when the user clicks Submit or presses Enter */}
                    <form onSubmit={handleSubmit} className={styles.form}>
                        {/* Inline error banner displayed with role="alert" for screen-reader accessibility */}
                        {errorMessage && (
                            <div className={styles.errorBanner} role="alert">
                                {errorMessage}
                            </div>
                        )}

                        {/* Full Name and Username inputs are only needed when creating a new account */}
                        {!isLogin && (
                            <>
                                <label>Full Name</label>
                                <input
                                    type="text"
                                    placeholder="Enter your full name"
                                    autoComplete="name"
                                    value={formData.fullName}
                                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                                    required
                                />

                                <label>Username</label>
                                <input
                                    type="text"
                                    placeholder="Choose a username"
                                    autoComplete="username"
                                    value={formData.username}
                                    onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                                    required
                                />
                            </>
                        )}

                        <label>Email Address</label>
                        <input
                            type="email"
                            placeholder="Enter your email"
                            autoComplete="email"
                            value={formData.email}
                            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                            required
                        />

                        <label>Password</label>
                        <div className={styles.passwordField}>
                            <input
                                type={showPassword ? "text" : "password"}
                                placeholder="Enter your password"
                                autoComplete={isLogin ? "current-password" : "new-password"}
                                minLength={8}
                                value={formData.password}
                                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                required
                            />

                            {/* type="button" ensures clicking the eye icon does not submit the form */}
                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                aria-label={showPassword ? "Hide password" : "Show password"}
                            >
                                {showPassword ? "🙈" : "👁"}
                            </button>
                        </div>

                        {/* Confirm Password input only appears on the Sign Up form */}
                        {!isLogin && (
                            <>
                                <label>Confirm Password</label>
                                <input
                                    type="password"
                                    placeholder="Confirm your password"
                                    autoComplete="new-password"
                                    minLength={8}
                                    value={formData.confirmPassword}
                                    onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                                    required
                                />
                            </>
                        )}

                        {/* Login-only helper options (placeholders for future backend features) */}
                        {isLogin && (
                            <div className={styles.formOptions}>
                                <label className={styles.remember}>
                                    <input type="checkbox" />
                                    Remember me
                                </label>
                                <button type="button" className={styles.forgotButton}>
                                    Forgot password?
                                </button>
                            </div>
                        )}

                        <button
                            type="submit"
                            className={styles.submitButton}
                            disabled={submitting}
                        >
                            {/* Update button text while waiting for the API request */}
                            {submitting
                                ? isLogin
                                    ? "Logging in..."
                                    : "Creating account..."
                                : isLogin
                                    ? "Login"
                                    : "Create Account"}
                            {!submitting && <span>→</span>}
                        </button>
                    </form>

                    {/* Divider and social OAuth UI buttons (not connected to backend OAuth yet) */}
                    <div className={styles.divider}>
                        <span></span>
                        <p>or continue with</p>
                        <span></span>
                    </div>

                    <div className={styles.socialButtons}>
                        <button type="button">
                            <strong className={styles.googleIcon}>G</strong>
                            Continue with Google
                        </button>

                        <button type="button">
                            <strong className={styles.githubIcon}>●</strong>
                            Continue with GitHub
                        </button>
                    </div>

                    {/* Footer link toggling between Login and Sign Up */}
                    <p className={styles.switchText}>
                        {isLogin ? "Don't have an account?" : "Already have an account?"}
                        <button
                            type="button"
                            onClick={() => switchTab(isLogin ? "signup" : "login")}
                        >
                            {isLogin ? "Sign Up" : "Login"}
                        </button>
                    </p>
                </div>
            </section>
        </div>
    );
}

export default Auth;


import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import styles from "./Auth.module.css";
import { useAuth } from "./AuthProvider";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function Auth() {
    const location = useLocation();
    const navigate = useNavigate();
    const { login, register } = useAuth();

    const isLogin = location.pathname !== "/register";
    const [showPassword, setShowPassword] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");
    const [formData, setFormData] = useState({
        fullName: "",
        username: "",
        email: "",
        password: "",
        confirmPassword: "",
    });

    const switchTab = (tab) => {
        setErrorMessage("");
        navigate(tab === "signup" ? "/register" : "/login", { replace: true });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setErrorMessage("");

        const trimmedEmail = formData.email.trim();
        const trimmedFullName = formData.fullName.trim();
        const trimmedUsername = formData.username.trim();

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

        setSubmitting(true);
        try {
            if (isLogin) {
                await login({
                    email: trimmedEmail,
                    password: formData.password,
                });
            } else {
                await register({
                    fullName: trimmedFullName,
                    userName: trimmedUsername,
                    email: trimmedEmail,
                    password: formData.password,
                });
            }

            const redirectTo = location.state?.from?.pathname || "/";
            navigate(redirectTo, { replace: true });
        } catch (error) {
            setErrorMessage(
                error.response?.data?.message ||
                    "Something went wrong. Please try again."
            );
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className={styles.authPage}>
            {/* LEFT SIDE */}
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

                {/* Coding illustration built with CSS */}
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

                {/* Features */}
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

            {/* RIGHT SIDE */}
            <section className={styles.rightPanel}>
                <div className={styles.authCard}>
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

                    <form onSubmit={handleSubmit} className={styles.form}>
                        {errorMessage && (
                            <div className={styles.errorBanner} role="alert">
                                {errorMessage}
                            </div>
                        )}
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

                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                aria-label={showPassword ? "Hide password" : "Show password"}
                            >
                                {showPassword ? "🙈" : "👁"}
                            </button>
                        </div>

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

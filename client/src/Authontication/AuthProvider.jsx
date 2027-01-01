// React Context API and hooks used to share authentication state across the entire app
// without manually passing `user` as a prop through every component.
import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
} from "react";
// Shared Axios client plus helpers to manage the in-memory JWT access token
// and register a callback for unrecoverable auth failures.
import API, { setAccessToken, setAuthFailureHandler } from "../api/api.js";

// Create the Context object that holds `{ user, setUser, loading, login, register, logout, refreshUser }`.
const AuthContext = createContext(null);

// Module-level promise used to deduplicate simultaneous `/users/me` requests.
// In development, React StrictMode mounts effects twice — sharing one in-flight request
// prevents two overlapping token-refresh calls from revoking each other's rotated refresh token.
let inFlightUserRequest = null;

/**
 * Provides authentication state and helper functions to all child components.
 * Wrap the application root with `<AuthProvider>` inside `BrowserRouter`.
 *
 * @param {{ children: React.ReactNode }} props - Child routes and components.
 */
export function AuthProvider({ children }) {
    // Holds the currently logged-in user document (or null when logged out).
    const [user, setUser] = useState(null);
    // True until the initial `/api/users/me` session check finishes on page load.
    // ProtectedRoute waits for `loading` to become false before redirecting to `/login`.
    const [loading, setLoading] = useState(true);

    /**
     * Fetches the currently authenticated user from `GET /api/users/me`.
     * Relies on httpOnly cookies (or the in-memory Bearer token) sent by `API`.
     *
     * @returns {Promise<Object|null>} The user object if authenticated, otherwise null.
     */
    const refreshUser = useCallback(async () => {
        // Reuse an already-running request instead of firing duplicate `/users/me` calls.
        if (!inFlightUserRequest) {
            inFlightUserRequest = API.get("/users/me")
                .then((response) => response.data?.data || null)
                .finally(() => {
                    // Clear the shared reference once the request settles so future checks run fresh.
                    inFlightUserRequest = null;
                });
        }

        try {
            const fetchedUser = await inFlightUserRequest;
            setUser(fetchedUser);
            return fetchedUser;
        } catch (error) {
            // Only clear local auth state on HTTP 401 (Unauthorized).
            // Temporary network errors should not falsely mark the user as logged out.
            if (error.response?.status === 401) {
                setUser(null);
                setAccessToken(null);
            }
            return null;
        }
    }, []);

    // Run once when the app mounts to restore an existing cookie-based session after refresh.
    useEffect(() => {
        // Register a handler so the Axios interceptor can log the user out in React state
        // whenever refresh-token renewal fails.
        setAuthFailureHandler(() => {
            setUser(null);
        });

        // Track mount status so we never update `loading` after unmount.
        let active = true;
        refreshUser().finally(() => {
            if (active) setLoading(false);
        });

        // Cleanup runs when AuthProvider unmounts.
        return () => {
            active = false;
            setAuthFailureHandler(null);
        };
    }, [refreshUser]);

    /**
     * Logs in an existing user using `POST /api/users/login`.
     * The backend sets httpOnly auth cookies and returns `{ user, accessToken }`.
     *
     * @param {{ email: string, password: string }} credentials - Login credentials.
     * @returns {Promise<Object|null>} The authenticated user profile.
     */
    const login = useCallback(async ({ email, password }) => {
        const response = await API.post("/users/login", { email, password });
        const payload = response.data?.data;
        // Keep the short-lived access token in memory as a fallback for Socket.IO and headers.
        if (payload?.accessToken) {
            setAccessToken(payload.accessToken);
        }
        setUser(payload?.user || null);
        return payload?.user || null;
    }, []);

    /**
     * Registers a new student account using `POST /api/users/register`.
     * Automatically logs the new user in by saving the returned user and access token.
     *
     * @param {{ fullName: string, userName: string, email: string, password: string }} details
     * @returns {Promise<Object|null>} The newly created user profile.
     */
    const register = useCallback(
        async ({ fullName, userName, email, password }) => {
            const response = await API.post("/users/register", {
                fullName,
                userName,
                email,
                password,
            });
            const payload = response.data?.data;
            if (payload?.accessToken) {
                setAccessToken(payload.accessToken);
            }
            setUser(payload?.user || null);
            return payload?.user || null;
        },
        []
    );

    /**
     * Logs out the current user by calling `POST /api/users/logout` (which clears
     * the refresh token in MongoDB and removes cookies), then clearing local state.
     */
    const logout = useCallback(async () => {
        try {
            await API.post("/users/logout");
        } catch {
            // Even if the backend call fails (for example offline), still clear client state.
        } finally {
            setAccessToken(null);
            setUser(null);
        }
    }, []);

    // Memoize the context value object so consumers do not re-render unnecessarily
    // unless `user`, `loading`, or one of the auth callbacks changes.
    const value = useMemo(
        () => ({
            user,
            setUser,
            loading,
            login,
            register,
            logout,
            refreshUser,
        }),
        [user, loading, login, register, logout, refreshUser]
    );

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/**
 * Custom hook for reading auth state and actions inside any component.
 * Must be called inside a component wrapped by `<AuthProvider>`.
 *
 * @throws {Error} If called outside of AuthProvider.
 * @returns {{
 *   user: Object|null,
 *   setUser: Function,
 *   loading: boolean,
 *   login: Function,
 *   register: Function,
 *   logout: Function,
 *   refreshUser: Function
 * }} Auth context object.
 */
export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error("useAuth must be used within an AuthProvider.");
    }
    return context;
}

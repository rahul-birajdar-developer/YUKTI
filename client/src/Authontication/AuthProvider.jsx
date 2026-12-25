import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
} from "react";
import API, { setAccessToken, setAuthFailureHandler } from "../api/api.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    const refreshUser = useCallback(async () => {
        try {
            const response = await API.get("/users/me");
            const fetchedUser = response.data?.data || null;
            setUser(fetchedUser);
            return fetchedUser;
        } catch {
            setUser(null);
            setAccessToken(null);
            return null;
        }
    }, []);

    useEffect(() => {
        setAuthFailureHandler(() => {
            setUser(null);
        });

        let active = true;
        refreshUser().finally(() => {
            if (active) setLoading(false);
        });

        return () => {
            active = false;
            setAuthFailureHandler(null);
        };
    }, [refreshUser]);

    const login = useCallback(async ({ email, password }) => {
        const response = await API.post("/users/login", { email, password });
        const payload = response.data?.data;
        if (payload?.accessToken) {
            setAccessToken(payload.accessToken);
        }
        setUser(payload?.user || null);
        return payload?.user || null;
    }, []);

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

    const logout = useCallback(async () => {
        try {
            await API.post("/users/logout");
        } catch {
            // Even if server logout fails, clear client state
        } finally {
            setAccessToken(null);
            setUser(null);
        }
    }, []);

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

export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error("useAuth must be used within an AuthProvider.");
    }
    return context;
}

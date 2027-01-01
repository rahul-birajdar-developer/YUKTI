// Axios is an HTTP client library used to call our Node.js/Express backend APIs.
import axios from "axios";

// Read the backend origin from Vite's environment variable (defined in client/.env).
// `.trim()` removes accidental leading/trailing spaces.
// First `.replace(/\/+$/, "")` removes trailing slashes so URLs don't contain `//`.
// Second `.replace(/\/api$/i, "")` strips a trailing `/api` to prevent duplicate `/api/api` paths.
const rawApiOrigin = (import.meta.env.VITE_API_URL || "")
    .trim()
    .replace(/\/+$/, "")
    .replace(/\/api$/i, "");

// Warn developers immediately in the browser console if VITE_API_URL was forgotten.
if (!rawApiOrigin) {
    console.error(
        "VITE_API_URL is not configured. Set VITE_API_URL=http://localhost:5000 in client/.env"
    );
}

/**
 * Backend server origin without `/api` (for example: `http://localhost:5000`).
 * Used by Socket.IO so real-time connections hit `/socket.io/` on the right server.
 */
export const API_ORIGIN = rawApiOrigin;

/**
 * Base URL for all REST API requests (for example: `http://localhost:5000/api`).
 * Kept separate from API_ORIGIN so Axios and Socket.IO never build malformed URLs.
 */
export const API_BASE_URL = API_ORIGIN ? `${API_ORIGIN}/api` : "";

// Stores the short-lived JWT access token in JavaScript memory (NOT localStorage).
// Keeping it in memory avoids exposing it to persistent storage if an XSS bug ever occurs.
let inMemoryAccessToken = null;

// Optional callback registered by AuthProvider to clear React user state when token refresh fails.
let onAuthFailureCallback = null;

/**
 * Returns the current in-memory JWT access token (or null if none is stored).
 * Used by the Axios request interceptor and the Socket.IO handshake.
 *
 * @returns {string|null} The active access token, if available.
 */
export const getAccessToken = () => inMemoryAccessToken;

/**
 * Updates or clears the in-memory JWT access token.
 *
 * @param {string|null|undefined} token - New JWT access token, or empty value to clear it.
 */
export const setAccessToken = (token) => {
    inMemoryAccessToken = token || null;
};

/**
 * Registers a function that runs when the session can no longer be refreshed.
 * AuthProvider registers `() => setUser(null)` here so ProtectedRoute redirects to `/login`.
 *
 * @param {Function|null} handler - Callback invoked on unrecoverable authentication failure.
 */
export const setAuthFailureHandler = (handler) => {
    onAuthFailureCallback = handler;
};

// Create a pre-configured Axios instance shared across all frontend pages and components.
const API = axios.create({
    // Every request like `API.get("/rooms")` automatically becomes `${API_BASE_URL}/rooms`.
    baseURL: API_BASE_URL,
    // Always include httpOnly authentication cookies on cross-origin requests.
    withCredentials: true,
    // Default content type for JSON API requests.
    headers: {
        "Content-Type": "application/json",
    },
});

// Request interceptor: runs automatically before every API call leaves the browser.
API.interceptors.request.use((config) => {
    // Attach the in-memory Bearer token as a fallback alongside httpOnly cookies.
    // Do not overwrite an Authorization header if a specific request already set one.
    if (inMemoryAccessToken && !config.headers.Authorization) {
        config.headers.Authorization = `Bearer ${inMemoryAccessToken}`;
    }
    return config;
});

// Track whether a token refresh request is currently running.
// This ensures only ONE refresh call runs even if multiple API requests expire at the same moment.
let isRefreshing = false;

// Queue of requests that received HTTP 401 while a token refresh was already in progress.
let failedQueue = [];

/**
 * Resolves or rejects all queued requests waiting for a token refresh to complete.
 *
 * @param {Error|null} error - Refresh error to reject waiting requests with, or null on success.
 * @param {string|null} token - Fresh JWT access token to attach when retrying waiting requests.
 */
const processQueue = (error, token = null) => {
    failedQueue.forEach((promise) => {
        if (error) {
            promise.reject(error);
        } else {
            promise.resolve(token);
        }
    });
    // Empty the queue after notifying every waiting request.
    failedQueue = [];
};

// Endpoints that should never trigger an automatic token refresh when they return 401.
// For example, a wrong password on `/users/login` is an invalid login — not an expired session.
const AUTH_EXCLUDED_PATHS = [
    "/users/login",
    "/users/register",
    "/users/refresh-token",
];

// Response interceptor: runs whenever the backend replies (or fails) on an API call.
API.interceptors.response.use(
    // Pass successful responses straight through without changes.
    (response) => response,

    // Handle errors — specifically automatic JWT renewal on HTTP 401 (Unauthorized).
    async (error) => {
        const originalRequest = error.config;
        const status = error.response?.status;
        const requestUrl = originalRequest?.url || "";

        // Skip auto-refresh for login, registration, and the refresh endpoint itself.
        const isExcluded = AUTH_EXCLUDED_PATHS.some((path) =>
            requestUrl.includes(path)
        );

        // If the error is not 401, already retried once, or excluded, pass the error to the caller.
        if (status !== 401 || !originalRequest || originalRequest._retry || isExcluded) {
            return Promise.reject(error);
        }

        // If another request is already refreshing the token, wait in the queue instead of starting a second refresh.
        if (isRefreshing) {
            return new Promise((resolve, reject) => {
                failedQueue.push({ resolve, reject });
            })
                .then((token) => {
                    // Once refresh succeeds, attach the new token and retry the original request.
                    if (token) {
                        originalRequest.headers.Authorization = `Bearer ${token}`;
                    }
                    return API(originalRequest);
                })
                .catch((err) => Promise.reject(err));
        }

        // Mark this request so it cannot enter an infinite retry loop if it fails again.
        originalRequest._retry = true;
        isRefreshing = true;

        try {
            // Use plain `axios.post` (not `API.post`) so this call bypasses our interceptors.
            // Sends the httpOnly `refreshToken` cookie automatically via `withCredentials: true`.
            const refreshRes = await axios.post(
                `${API_BASE_URL}/users/refresh-token`,
                {},
                { withCredentials: true }
            );

            // Read the new short-lived access token returned by the backend.
            const newAccessToken = refreshRes.data?.data?.accessToken || null;
            setAccessToken(newAccessToken);

            // Wake up every other queued request so they can retry with the new token.
            processQueue(null, newAccessToken);

            // Retry the original request that originally failed with 401.
            if (newAccessToken) {
                originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
            }
            return API(originalRequest);
        } catch (refreshError) {
            // Refresh failed (expired or revoked refresh token): clear session and reject all waiting calls.
            setAccessToken(null);
            processQueue(refreshError, null);

            // Notify AuthProvider so the app redirects the user back to `/login`.
            if (onAuthFailureCallback) {
                onAuthFailureCallback();
            }
            return Promise.reject(refreshError);
        } finally {
            // Always unlock the refresh flag whether refresh succeeded or failed.
            isRefreshing = false;
        }
    }
);

// Export the configured Axios instance as the default export for API calls across the frontend.
export default API;

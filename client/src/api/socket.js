// Import the Socket.IO client library used for real-time communication
// (live code updates, participant online presence, and room chat).
import { io } from "socket.io-client";
// Import the backend server origin (without `/api`) and the in-memory JWT getter.
import { API_ORIGIN, getAccessToken } from "./api.js";

/**
 * Creates a new authenticated Socket.IO client connection to the YUKTI backend.
 *
 * Processing steps:
 * 1. Verifies that API_ORIGIN is configured from VITE_API_URL.
 * 2. Connects directly to the backend origin using Socket.IO's default `/socket.io/` path.
 * 3. Sends authentication credentials using both httpOnly cookies and the in-memory JWT.
 * 4. Enables automatic reconnection for temporary network drops.
 *
 * @throws {Error} If VITE_API_URL is missing or empty.
 * @returns {import("socket.io-client").Socket} Configured Socket.IO client instance.
 */
export const createRoomSocket = () => {
    // Fail loudly instead of silently connecting to Vite's frontend port (5173).
    if (!API_ORIGIN) {
        throw new Error("Backend API URL is not configured");
    }

    // Create and return the Socket.IO client targeting the backend origin directly.
    return io(API_ORIGIN, {
        // Must match the default Socket.IO path on the Express HTTP server.
        path: "/socket.io/",

        // Send httpOnly auth cookies on the Socket.IO handshake when allowed by the browser.
        withCredentials: true,

        // Try HTTP long-polling first so cookies are sent reliably before upgrading to WebSocket.
        transports: ["polling", "websocket"],

        // Function called before every connect/reconnect attempt so Socket.IO always sends
        // the latest in-memory access token (useful right after a silent JWT refresh).
        auth(cb) {
            cb({ token: getAccessToken() || undefined });
        },

        // Automatically try reconnecting if the connection drops temporarily.
        reconnection: true,
        // Stop retrying after 8 consecutive failed attempts.
        reconnectionAttempts: 8,
        // Wait 1 second between reconnection attempts.
        reconnectionDelay: 1000,
    });
};

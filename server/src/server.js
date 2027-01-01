import "dotenv/config";
import http from "node:http";
import dns from "node:dns";
import mongoose from "mongoose";
import app from "./app.js";
import connectDataBase from "./db/dbconnect.js";
import { initializeSocketServer } from "./sockets/room.socket.js";

// Local DNS workaround for MongoDB Atlas SRV lookup in development only.
// Automatically disabled in production or when USE_CUSTOM_DNS=false.
if (
    process.env.NODE_ENV !== "production" &&
    process.env.USE_CUSTOM_DNS !== "false"
) {
    dns.setServers(["1.1.1.1", "1.0.0.1"]);
}

const PORT = Number(process.env.PORT) || 8000;
const httpServer = http.createServer(app);
const io = initializeSocketServer(httpServer);

const shutdown = (signal) => {
    console.log(`${signal} received. Shutting down gracefully...`);
    io.close();
    httpServer.close(async () => {
        try {
            await mongoose.connection.close();
            console.log("HTTP server, Socket.IO, and MongoDB connection closed.");
            process.exit(0);
        } catch (error) {
            console.error("Error during shutdown:", error.message);
            process.exit(1);
        }
    });
};

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

connectDataBase()
    .then(() => {
        app.on("error", (error) => {
            console.error("Express application error:", error.message);
            process.exit(1);
        });

        httpServer.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
        });

        httpServer.on("error", (error) => {
            console.error("Server error:", error.message);
            process.exit(1);
        });
    })
    .catch((error) => {
        console.error("MongoDB connection failed:", error.message);
        process.exit(1);
    });

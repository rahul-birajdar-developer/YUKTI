import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { isOriginAllowed } from "../config/cors.js";
import { User } from "../models/user.model.js";
import { CodingRoom, ROOM_LANGUAGES } from "../models/codingRoom.model.js";
import { RoomMember } from "../models/roomMember.model.js";
import { RoomMessage } from "../models/roomMessage.model.js";

const MAX_CODE_LENGTH = 200000;
const MAX_CHAT_LENGTH = 500;
const MIN_CHAT_INTERVAL_MS = 300;

// In-memory presence: roomId -> Map<userId, { user, socketIds: Set<string> }>
const roomPresence = new Map();
// Monotonic version counter per room for basic last-write-wins ordering
const roomVersions = new Map();

const parseCookieHeader = (cookieHeader = "") => {
    const cookies = {};
    if (typeof cookieHeader !== "string" || !cookieHeader) return cookies;

    for (const part of cookieHeader.split(";")) {
        const index = part.indexOf("=");
        if (index === -1) continue;
        const key = part.slice(0, index).trim();
        const rawValue = part.slice(index + 1).trim();
        if (!key) continue;
        try {
            cookies[key] = decodeURIComponent(rawValue);
        } catch {
            cookies[key] = rawValue;
        }
    }
    return cookies;
};

const extractSocketToken = (socket) => {
    const authToken = socket.handshake.auth?.token;
    if (typeof authToken === "string" && authToken.trim()) {
        return authToken.trim();
    }

    const authHeader = socket.handshake.headers?.authorization;
    if (typeof authHeader === "string" && authHeader.startsWith("Bearer ")) {
        return authHeader.slice(7).trim();
    }

    const cookies = parseCookieHeader(socket.handshake.headers?.cookie || "");
    if (cookies.accessToken) {
        return cookies.accessToken;
    }

    return null;
};

export const sanitizeChatMessage = (rawContent) => {
    if (typeof rawContent !== "string") return "";
    // Remove ASCII control characters (except standard whitespace replaced with space)
    // eslint-disable-next-line no-control-regex
    const cleaned = rawContent
        .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "")
        .replace(/\r\n|\r/g, "\n")
        .trim();

    if (!cleaned || cleaned.length > MAX_CHAT_LENGTH) {
        return "";
    }
    return cleaned;
};

const getOnlineUsers = (roomId) => {
    const usersMap = roomPresence.get(roomId);
    if (!usersMap) return [];
    return Array.from(usersMap.values()).map((entry) => entry.user);
};

const addPresence = (roomId, socketId, userObj) => {
    if (!roomPresence.has(roomId)) {
        roomPresence.set(roomId, new Map());
    }
    const usersMap = roomPresence.get(roomId);
    const userId = userObj._id.toString();

    if (!usersMap.has(userId)) {
        usersMap.set(userId, { user: userObj, socketIds: new Set() });
    }
    usersMap.get(userId).socketIds.add(socketId);
};

const removePresence = (roomId, socketId, userId) => {
    const usersMap = roomPresence.get(roomId);
    if (!usersMap) return false;

    const entry = usersMap.get(userId);
    if (!entry) return false;

    entry.socketIds.delete(socketId);
    if (entry.socketIds.size === 0) {
        usersMap.delete(userId);
    }
    if (usersMap.size === 0) {
        roomPresence.delete(roomId);
        roomVersions.delete(roomId);
    }
    return true;
};

const verifyActiveRoomMember = async (roomId, userId) => {
    if (!mongoose.isValidObjectId(roomId)) {
        return { error: "Invalid room ID." };
    }

    const room = await CodingRoom.findById(roomId).select(
        "privacy status language createdBy"
    );
    if (!room) {
        return { error: "Coding room not found." };
    }

    const membership = await RoomMember.findOne({
        roomId: room._id,
        userId,
        leftAt: null,
    }).select("role");

    if (!membership) {
        return { error: "You must join this coding room first." };
    }

    return { room, membership };
};

const emitPresence = (io, roomId) => {
    io.to(`room:${roomId}`).emit("presence:update", {
        roomId,
        onlineUsers: getOnlineUsers(roomId),
    });
};

export const authenticateSocket = async (socket, next) => {
    try {
        const token = extractSocketToken(socket);
        if (!token) {
            return next(new Error("Authentication required."));
        }

        const decoded = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
        const user = await User.findById(decoded._id).select(
            "fullName userName avatar role skillLevel"
        );
        if (!user) {
            return next(new Error("User account not found."));
        }

        socket.user = {
            _id: user._id.toString(),
            fullName: user.fullName,
            userName: user.userName,
            avatar: user.avatar || { url: "" },
            role: user.role,
            skillLevel: user.skillLevel || "Beginner",
        };
        return next();
    } catch {
        return next(new Error("Invalid or expired authentication token."));
    }
};

export const initializeSocketServer = (httpServer) => {
    const io = new Server(httpServer, {
        cors: {
            origin(origin, callback) {
                if (isOriginAllowed(origin)) {
                    return callback(null, true);
                }
                return callback(new Error("Origin not allowed by CORS"));
            },
            credentials: true,
            methods: ["GET", "POST"],
        },
        maxHttpBufferSize: 1 * 1024 * 1024, // 1 MB max frame
    });

    io.use(authenticateSocket);

    io.on("connection", (socket) => {
        const joinedRooms = new Set();
        let lastChatAt = 0;

        socket.on("room:join", async (payload, ack) => {
            const reply = typeof ack === "function" ? ack : () => {};
            try {
                const roomId = typeof payload?.roomId === "string" ? payload.roomId.trim() : "";
                const check = await verifyActiveRoomMember(roomId, socket.user._id);
                if (check.error) {
                    return reply({ ok: false, message: check.error });
                }

                const channel = `room:${roomId}`;
                await socket.join(channel);
                joinedRooms.add(roomId);
                addPresence(roomId, socket.id, {
                    ...socket.user,
                    roomRole: check.membership.role,
                });

                const onlineUsers = getOnlineUsers(roomId);
                emitPresence(io, roomId);
                socket.to(channel).emit("room:user-joined", {
                    roomId,
                    user: socket.user,
                });

                return reply({
                    ok: true,
                    roomId,
                    version: roomVersions.get(roomId) || 0,
                    onlineUsers,
                });
            } catch {
                return reply({ ok: false, message: "Failed to join room channel." });
            }
        });

        socket.on("room:leave", (payload) => {
            const roomId = typeof payload?.roomId === "string" ? payload.roomId.trim() : "";
            if (!roomId || !joinedRooms.has(roomId)) return;

            const channel = `room:${roomId}`;
            socket.leave(channel);
            joinedRooms.delete(roomId);
            removePresence(roomId, socket.id, socket.user._id);
            emitPresence(io, roomId);
            socket.to(channel).emit("room:user-left", {
                roomId,
                user: socket.user,
            });
        });

        socket.on("code:change", async (payload, ack) => {
            const reply = typeof ack === "function" ? ack : () => {};
            try {
                const roomId = typeof payload?.roomId === "string" ? payload.roomId.trim() : "";
                const code = typeof payload?.code === "string" ? payload.code : null;

                if (!joinedRooms.has(roomId)) {
                    return reply({ ok: false, message: "Join the room channel first." });
                }

                if (code === null || code.length > MAX_CODE_LENGTH) {
                    return reply({ ok: false, message: "Invalid code payload." });
                }

                const check = await verifyActiveRoomMember(roomId, socket.user._id);
                if (check.error) {
                    return reply({ ok: false, message: check.error });
                }

                if (check.room.status !== "active") {
                    return reply({
                        ok: false,
                        message: "Editing is disabled because this room is not active.",
                    });
                }

                const nextVersion = (roomVersions.get(roomId) || 0) + 1;
                roomVersions.set(roomId, nextVersion);

                const update = {
                    roomId,
                    code,
                    version: nextVersion,
                    updatedBy: {
                        _id: socket.user._id,
                        fullName: socket.user.fullName,
                        userName: socket.user.userName,
                    },
                    updatedAt: new Date().toISOString(),
                };

                socket.to(`room:${roomId}`).emit("code:update", update);
                return reply({ ok: true, version: nextVersion });
            } catch {
                return reply({ ok: false, message: "Failed to broadcast code update." });
            }
        });

        socket.on("language:change", async (payload, ack) => {
            const reply = typeof ack === "function" ? ack : () => {};
            try {
                const roomId = typeof payload?.roomId === "string" ? payload.roomId.trim() : "";
                const language =
                    typeof payload?.language === "string"
                        ? payload.language.trim().toLowerCase()
                        : "";

                if (!joinedRooms.has(roomId)) {
                    return reply({ ok: false, message: "Join the room channel first." });
                }

                if (!ROOM_LANGUAGES.includes(language)) {
                    return reply({
                        ok: false,
                        message: `Unsupported language. Allowed: ${ROOM_LANGUAGES.join(", ")}.`,
                    });
                }

                const check = await verifyActiveRoomMember(roomId, socket.user._id);
                if (check.error) {
                    return reply({ ok: false, message: check.error });
                }

                if (check.membership.role !== "owner") {
                    return reply({
                        ok: false,
                        message: "Only the room host can change the room language.",
                    });
                }

                check.room.language = language;
                await check.room.save();

                io.to(`room:${roomId}`).emit("language:update", {
                    roomId,
                    language,
                    updatedBy: {
                        _id: socket.user._id,
                        fullName: socket.user.fullName,
                    },
                });
                return reply({ ok: true, language });
            } catch {
                return reply({ ok: false, message: "Failed to update language." });
            }
        });

        socket.on("chat:message", async (payload, ack) => {
            const reply = typeof ack === "function" ? ack : () => {};
            try {
                const roomId = typeof payload?.roomId === "string" ? payload.roomId.trim() : "";
                if (!joinedRooms.has(roomId)) {
                    return reply({ ok: false, message: "Join the room channel first." });
                }

                const now = Date.now();
                if (now - lastChatAt < MIN_CHAT_INTERVAL_MS) {
                    return reply({ ok: false, message: "You are sending messages too fast." });
                }

                const content = sanitizeChatMessage(payload?.content);
                if (!content) {
                    return reply({
                        ok: false,
                        message: `Message must be between 1 and ${MAX_CHAT_LENGTH} characters.`,
                    });
                }

                const check = await verifyActiveRoomMember(roomId, socket.user._id);
                if (check.error) {
                    return reply({ ok: false, message: check.error });
                }

                if (check.room.status === "closed") {
                    return reply({ ok: false, message: "This room is closed." });
                }

                lastChatAt = now;

                const saved = await RoomMessage.create({
                    roomId: check.room._id,
                    senderId: socket.user._id,
                    content,
                });

                const message = {
                    _id: saved._id,
                    roomId: saved.roomId,
                    content: saved.content,
                    sender: {
                        _id: socket.user._id,
                        fullName: socket.user.fullName,
                        userName: socket.user.userName,
                        avatar: socket.user.avatar,
                    },
                    createdAt: saved.createdAt,
                };

                io.to(`room:${roomId}`).emit("chat:new", message);
                return reply({ ok: true, message });
            } catch {
                return reply({ ok: false, message: "Failed to send chat message." });
            }
        });

        socket.on("disconnect", () => {
            for (const roomId of joinedRooms) {
                removePresence(roomId, socket.id, socket.user._id);
                emitPresence(io, roomId);
                socket.to(`room:${roomId}`).emit("room:user-left", {
                    roomId,
                    user: socket.user,
                });
            }
            joinedRooms.clear();
        });
    });

    return io;
};

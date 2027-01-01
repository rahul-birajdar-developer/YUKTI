import mongoose from "mongoose";
import asyncHandler from "../utils/asycnHandler.js";
import ApiError from "../utils/apiErrorHandling.js";
import ApiResponse from "../utils/apiResponceHandling.js";
import {
    CodingRoom,
    ROOM_LANGUAGES,
    generateRoomCode,
    getStarterCode,
} from "../models/codingRoom.model.js";
import { RoomMember } from "../models/roomMember.model.js";
import { RoomMessage } from "../models/roomMessage.model.js";

const ALLOWED_PRIVACY = ["public", "private"];
const ALLOWED_STATUS = ["active", "inactive", "closed"];

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const normalizeLanguage = (value) => {
    if (typeof value !== "string") return "";
    const cleaned = value.trim().toLowerCase();
    if (cleaned === "c++") return "cpp";
    return cleaned;
};

const normalizePrivacy = (value) => {
    if (typeof value !== "string") return "";
    return value.trim().toLowerCase();
};

const serializeRoom = (roomDoc, memberCount = 0, membership = null) => ({
    _id: roomDoc._id,
    roomName: roomDoc.roomName,
    description: roomDoc.description || "",
    language: roomDoc.language,
    roomCode: roomDoc.roomCode,
    privacy: roomDoc.privacy,
    status: roomDoc.status,
    host: roomDoc.createdBy
        ? {
              _id: roomDoc.createdBy._id || roomDoc.createdBy,
              fullName: roomDoc.createdBy.fullName || "YUKTI Member",
              userName: roomDoc.createdBy.userName || "",
              avatar: roomDoc.createdBy.avatar || { url: "" },
          }
        : null,
    memberCount,
    isMember: Boolean(membership),
    myRole: membership?.role || null,
    createdAt: roomDoc.createdAt,
    updatedAt: roomDoc.updatedAt,
});

const getActiveMembership = (roomId, userId) =>
    RoomMember.findOne({ roomId, userId, leftAt: null });

const createRoomWithUniqueCode = async (payload, maxAttempts = 5) => {
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
        try {
            return await CodingRoom.create({
                ...payload,
                roomCode: generateRoomCode(),
            });
        } catch (error) {
            if (error.code === 11000 && error.keyPattern?.roomCode && attempt < maxAttempts - 1) {
                continue;
            }
            throw error;
        }
    }
    throw new ApiError(500, "Failed to generate a unique room code. Please try again.");
};

// GET /api/rooms
const listRooms = asyncHandler(async (req, res) => {
    const userId = req.user._id;
    const rawSearch = typeof req.query?.search === "string" ? req.query.search.trim() : "";
    const rawLanguage = normalizeLanguage(req.query?.language || "");

    const myMemberships = await RoomMember.find({
        userId,
        leftAt: null,
    }).select("roomId role");

    const membershipMap = new Map(
        myMemberships.map((m) => [m.roomId.toString(), m])
    );
    const myRoomIds = myMemberships.map((m) => m.roomId);

    const filter = {
        $or: [
            { privacy: "public", status: { $ne: "closed" } },
            { _id: { $in: myRoomIds } },
            { createdBy: userId },
        ],
    };

    if (rawLanguage && rawLanguage !== "all") {
        if (!ROOM_LANGUAGES.includes(rawLanguage)) {
            throw new ApiError(
                400,
                `Unsupported language filter. Allowed: ${ROOM_LANGUAGES.join(", ")}`
            );
        }
        filter.language = rawLanguage;
    }

    if (rawSearch) {
        const regex = new RegExp(escapeRegex(rawSearch), "i");
        filter.$and = [
            {
                $or: [
                    { roomName: regex },
                    { roomCode: regex },
                    { description: regex },
                    { language: regex },
                ],
            },
        ];
    }

    const rooms = await CodingRoom.find(filter)
        .populate("createdBy", "fullName userName avatar")
        .sort({ updatedAt: -1 })
        .limit(100);

    const roomIds = rooms.map((room) => room._id);
    const countRows = await RoomMember.aggregate([
        { $match: { roomId: { $in: roomIds }, leftAt: null } },
        { $group: { _id: "$roomId", count: { $sum: 1 } } },
    ]);

    const countMap = new Map(
        countRows.map((row) => [row._id.toString(), row.count])
    );

    const payload = rooms.map((room) => {
        const key = room._id.toString();
        return serializeRoom(room, countMap.get(key) || 0, membershipMap.get(key) || null);
    });

    return res
        .status(200)
        .json(new ApiResponse(200, payload, "Coding rooms fetched successfully."));
});

// POST /api/rooms
const createRoom = asyncHandler(async (req, res) => {
    const roomName = typeof req.body?.roomName === "string" ? req.body.roomName.trim() : "";
    const description =
        typeof req.body?.description === "string" ? req.body.description.trim() : "";
    const language = normalizeLanguage(req.body?.language || "javascript");
    const privacy = normalizePrivacy(req.body?.privacy || "public");

    if (!roomName || roomName.length < 2 || roomName.length > 60) {
        throw new ApiError(400, "Room name must be between 2 and 60 characters.");
    }

    if (description.length > 180) {
        throw new ApiError(400, "Description must be at most 180 characters.");
    }

    if (!ROOM_LANGUAGES.includes(language)) {
        throw new ApiError(
            400,
            `Invalid language. Supported languages: ${ROOM_LANGUAGES.join(", ")}.`
        );
    }

    if (!ALLOWED_PRIVACY.includes(privacy)) {
        throw new ApiError(400, "Privacy must be either 'public' or 'private'.");
    }

    const room = await createRoomWithUniqueCode({
        roomName,
        description,
        language,
        code: getStarterCode(language),
        privacy,
        status: "active",
        createdBy: req.user._id,
    });

    const ownerMembership = await RoomMember.create({
        roomId: room._id,
        userId: req.user._id,
        role: "owner",
        joinedAt: new Date(),
        leftAt: null,
    });

    await room.populate("createdBy", "fullName userName avatar");

    return res
        .status(201)
        .json(
            new ApiResponse(
                201,
                serializeRoom(room, 1, ownerMembership),
                "Coding room created successfully."
            )
        );
});

// POST /api/rooms/join
const joinRoom = asyncHandler(async (req, res) => {
    const rawCode = typeof req.body?.roomCode === "string" ? req.body.roomCode.trim().toUpperCase() : "";
    const rawRoomId = typeof req.body?.roomId === "string" ? req.body.roomId.trim() : "";

    let room = null;
    if (rawCode) {
        room = await CodingRoom.findOne({ roomCode: rawCode });
    } else if (rawRoomId && mongoose.isValidObjectId(rawRoomId)) {
        room = await CodingRoom.findById(rawRoomId);
    } else {
        throw new ApiError(400, "Please provide a valid room code or room ID.");
    }

    if (!room) {
        throw new ApiError(404, "Coding room not found.");
    }

    if (room.status === "closed") {
        throw new ApiError(400, "This coding room is closed.");
    }

    const isCreator = room.createdBy.toString() === req.user._id.toString();

    if (room.status === "inactive" && !isCreator) {
        throw new ApiError(400, "This coding room is currently inactive.");
    }

    let membership = await RoomMember.findOne({
        roomId: room._id,
        userId: req.user._id,
    });

    // Require invite code to enter a private room for non-members/non-creators
    if (
        room.privacy === "private" &&
        !isCreator &&
        (!membership || membership.leftAt !== null) &&
        rawCode !== room.roomCode
    ) {
        throw new ApiError(403, "An invite room code is required to join this private room.");
    }

    if (membership) {
        if (membership.leftAt !== null) {
            membership.leftAt = null;
            membership.joinedAt = new Date();
            await membership.save();
        }
    } else {
        membership = await RoomMember.create({
            roomId: room._id,
            userId: req.user._id,
            role: isCreator ? "owner" : "member",
            joinedAt: new Date(),
            leftAt: null,
        });
    }

    await room.populate("createdBy", "fullName userName avatar");
    const memberCount = await RoomMember.countDocuments({
        roomId: room._id,
        leftAt: null,
    });

    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                serializeRoom(room, memberCount, membership),
                "Joined coding room successfully."
            )
        );
});

// GET /api/rooms/:roomId
const getRoomById = asyncHandler(async (req, res) => {
    const { roomId } = req.params;
    if (!mongoose.isValidObjectId(roomId)) {
        throw new ApiError(400, "Invalid room ID.");
    }

    const room = await CodingRoom.findById(roomId).populate(
        "createdBy",
        "fullName userName avatar"
    );

    if (!room) {
        throw new ApiError(404, "Coding room not found.");
    }

    const membership = await getActiveMembership(room._id, req.user._id);
    const isCreator = room.createdBy._id.toString() === req.user._id.toString();

    if (room.privacy === "private" && !membership && !isCreator) {
        throw new ApiError(403, "You do not have access to this private coding room.");
    }

    const memberDocs = await RoomMember.find({
        roomId: room._id,
        leftAt: null,
    })
        .populate("userId", "fullName userName avatar role skillLevel")
        .sort({ role: -1, joinedAt: 1 });

    const members = memberDocs
        .filter((doc) => doc.userId)
        .map((doc) => ({
            _id: doc.userId._id,
            fullName: doc.userId.fullName,
            userName: doc.userId.userName,
            avatar: doc.userId.avatar || { url: "" },
            skillLevel: doc.userId.skillLevel || "Beginner",
            role: doc.role,
            joinedAt: doc.joinedAt,
        }));

    return res.status(200).json(
        new ApiResponse(
            200,
            {
                ...serializeRoom(room, members.length, membership),
                code: room.code,
                members,
            },
            "Coding room details fetched successfully."
        )
    );
});

// PATCH /api/rooms/:roomId
const updateRoom = asyncHandler(async (req, res) => {
    const { roomId } = req.params;
    if (!mongoose.isValidObjectId(roomId)) {
        throw new ApiError(400, "Invalid room ID.");
    }

    const room = await CodingRoom.findById(roomId);
    if (!room) {
        throw new ApiError(404, "Coding room not found.");
    }

    if (room.createdBy.toString() !== req.user._id.toString()) {
        throw new ApiError(403, "Only the room owner can update room settings.");
    }

    if (typeof req.body?.roomName === "string") {
        const roomName = req.body.roomName.trim();
        if (roomName.length < 2 || roomName.length > 60) {
            throw new ApiError(400, "Room name must be between 2 and 60 characters.");
        }
        room.roomName = roomName;
    }

    if (typeof req.body?.description === "string") {
        const description = req.body.description.trim();
        if (description.length > 180) {
            throw new ApiError(400, "Description must be at most 180 characters.");
        }
        room.description = description;
    }

    if (typeof req.body?.language === "string") {
        const language = normalizeLanguage(req.body.language);
        if (!ROOM_LANGUAGES.includes(language)) {
            throw new ApiError(
                400,
                `Invalid language. Supported languages: ${ROOM_LANGUAGES.join(", ")}.`
            );
        }
        room.language = language;
    }

    if (typeof req.body?.privacy === "string") {
        const privacy = normalizePrivacy(req.body.privacy);
        if (!ALLOWED_PRIVACY.includes(privacy)) {
            throw new ApiError(400, "Privacy must be either 'public' or 'private'.");
        }
        room.privacy = privacy;
    }

    if (typeof req.body?.status === "string") {
        const status = req.body.status.trim().toLowerCase();
        if (!ALLOWED_STATUS.includes(status)) {
            throw new ApiError(400, "Invalid room status.");
        }
        room.status = status;
    }

    if (typeof req.body?.code === "string") {
        if (req.body.code.length > 200000) {
            throw new ApiError(400, "Code snapshot exceeds maximum size limit.");
        }
        room.code = req.body.code;
    }

    await room.save();
    await room.populate("createdBy", "fullName userName avatar");

    const [memberCount, membership] = await Promise.all([
        RoomMember.countDocuments({ roomId: room._id, leftAt: null }),
        getActiveMembership(room._id, req.user._id),
    ]);

    return res.status(200).json(
        new ApiResponse(
            200,
            { ...serializeRoom(room, memberCount, membership), code: room.code },
            "Coding room updated successfully."
        )
    );
});

// PATCH /api/rooms/:roomId/code
const saveRoomCode = asyncHandler(async (req, res) => {
    const { roomId } = req.params;
    if (!mongoose.isValidObjectId(roomId)) {
        throw new ApiError(400, "Invalid room ID.");
    }

    if (typeof req.body?.code !== "string") {
        throw new ApiError(400, "Code content must be a string.");
    }

    if (req.body.code.length > 200000) {
        throw new ApiError(400, "Code snapshot exceeds maximum size limit.");
    }

    const room = await CodingRoom.findById(roomId);
    if (!room) {
        throw new ApiError(404, "Coding room not found.");
    }

    const membership = await getActiveMembership(room._id, req.user._id);
    if (!membership) {
        throw new ApiError(403, "Join this room before saving code.");
    }

    if (room.status === "closed") {
        throw new ApiError(400, "Cannot edit a closed coding room.");
    }

    room.code = req.body.code;
    await room.save();

    return res.status(200).json(
        new ApiResponse(
            200,
            { roomId: room._id, updatedAt: room.updatedAt },
            "Code saved successfully."
        )
    );
});

// POST /api/rooms/:roomId/leave
const leaveRoom = asyncHandler(async (req, res) => {
    const { roomId } = req.params;
    if (!mongoose.isValidObjectId(roomId)) {
        throw new ApiError(400, "Invalid room ID.");
    }

    const membership = await getActiveMembership(roomId, req.user._id);
    if (!membership) {
        throw new ApiError(404, "You are not an active member of this room.");
    }

    if (membership.role === "owner") {
        throw new ApiError(
            400,
            "Room owners cannot leave their own room. Close or delete the room instead."
        );
    }

    membership.leftAt = new Date();
    await membership.save();

    return res
        .status(200)
        .json(new ApiResponse(200, {}, "You have left the coding room."));
});

// DELETE /api/rooms/:roomId
const deleteRoom = asyncHandler(async (req, res) => {
    const { roomId } = req.params;
    if (!mongoose.isValidObjectId(roomId)) {
        throw new ApiError(400, "Invalid room ID.");
    }

    const room = await CodingRoom.findById(roomId);
    if (!room) {
        throw new ApiError(404, "Coding room not found.");
    }

    if (room.createdBy.toString() !== req.user._id.toString()) {
        throw new ApiError(403, "Only the room owner can delete this room.");
    }

    await Promise.all([
        RoomMember.deleteMany({ roomId: room._id }),
        RoomMessage.deleteMany({ roomId: room._id }),
        CodingRoom.deleteOne({ _id: room._id }),
    ]);

    return res
        .status(200)
        .json(new ApiResponse(200, {}, "Coding room deleted successfully."));
});

// GET /api/rooms/:roomId/participants
const getRoomParticipants = asyncHandler(async (req, res) => {
    const { roomId } = req.params;
    if (!mongoose.isValidObjectId(roomId)) {
        throw new ApiError(400, "Invalid room ID.");
    }

    const room = await CodingRoom.findById(roomId).select("privacy createdBy status");
    if (!room) {
        throw new ApiError(404, "Coding room not found.");
    }

    const membership = await getActiveMembership(room._id, req.user._id);
    const isCreator = room.createdBy.toString() === req.user._id.toString();

    if (room.privacy === "private" && !membership && !isCreator) {
        throw new ApiError(403, "You do not have access to this private coding room.");
    }

    const memberDocs = await RoomMember.find({
        roomId: room._id,
        leftAt: null,
    })
        .populate("userId", "fullName userName avatar role skillLevel")
        .sort({ role: -1, joinedAt: 1 });

    const participants = memberDocs
        .filter((doc) => doc.userId)
        .map((doc) => ({
            _id: doc.userId._id,
            fullName: doc.userId.fullName,
            userName: doc.userId.userName,
            avatar: doc.userId.avatar || { url: "" },
            skillLevel: doc.userId.skillLevel || "Beginner",
            role: doc.role,
            joinedAt: doc.joinedAt,
        }));

    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                participants,
                "Room participants fetched successfully."
            )
        );
});

// GET /api/rooms/:roomId/messages
const getRoomMessages = asyncHandler(async (req, res) => {
    const { roomId } = req.params;
    if (!mongoose.isValidObjectId(roomId)) {
        throw new ApiError(400, "Invalid room ID.");
    }

    const room = await CodingRoom.findById(roomId).select("privacy createdBy");
    if (!room) {
        throw new ApiError(404, "Coding room not found.");
    }

    const membership = await getActiveMembership(room._id, req.user._id);
    if (!membership) {
        throw new ApiError(403, "Join this coding room to view chat messages.");
    }

    const rawLimit = Number.parseInt(req.query?.limit, 10);
    const limit = Number.isFinite(rawLimit)
        ? Math.min(Math.max(rawLimit, 1), 100)
        : 50;

    const messageDocs = await RoomMessage.find({ roomId: room._id })
        .populate("senderId", "fullName userName avatar")
        .sort({ createdAt: -1 })
        .limit(limit);

    const messages = messageDocs
        .reverse()
        .filter((doc) => doc.senderId)
        .map((doc) => ({
            _id: doc._id,
            roomId: doc.roomId,
            content: doc.content,
            sender: {
                _id: doc.senderId._id,
                fullName: doc.senderId.fullName,
                userName: doc.senderId.userName,
                avatar: doc.senderId.avatar || { url: "" },
            },
            createdAt: doc.createdAt,
        }));

    return res
        .status(200)
        .json(new ApiResponse(200, messages, "Room messages fetched successfully."));
});

export {
    listRooms,
    createRoom,
    joinRoom,
    getRoomById,
    getRoomParticipants,
    getRoomMessages,
    updateRoom,
    saveRoomCode,
    leaveRoom,
    deleteRoom,
};

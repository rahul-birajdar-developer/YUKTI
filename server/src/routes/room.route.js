import { Router } from "express";
import { verifyJWT } from "../middleware/auth.middleware.js";
import {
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
} from "../controllers/room.controller.js";

const router = Router();

// All coding room endpoints require authentication
router.use(verifyJWT);

router.route("/").get(listRooms).post(createRoom);
router.post("/join", joinRoom);
router.route("/:roomId").get(getRoomById).patch(updateRoom).delete(deleteRoom);
router.get("/:roomId/participants", getRoomParticipants);
router.get("/:roomId/messages", getRoomMessages);
router.patch("/:roomId/code", saveRoomCode);
router.post("/:roomId/leave", leaveRoom);

export default router;

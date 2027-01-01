import mongoose from "mongoose";

const roomMessageSchema = new mongoose.Schema(
    {
        roomId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "CodingRoom",
            required: true,
            index: true,
        },
        senderId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        content: {
            type: String,
            required: [true, "Message content is required"],
            trim: true,
            maxlength: [500, "Message must be at most 500 characters"],
        },
    },
    {
        timestamps: true,
    }
);

roomMessageSchema.index({ roomId: 1, createdAt: 1 });

export const RoomMessage = mongoose.model("RoomMessage", roomMessageSchema);

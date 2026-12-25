import mongoose from "mongoose";
import crypto from "node:crypto";

const STARTER_CODE = {
    javascript: "// Welcome to YUKTI Collaborative Room!\nfunction solve() {\n  console.log(\"Think. Code. Collaborate.\");\n}\n\nsolve();\n",
    python: "# Welcome to YUKTI Collaborative Room!\ndef solve():\n    print(\"Think. Code. Collaborate.\")\n\nsolve()\n",
    java: "// Welcome to YUKTI Collaborative Room!\npublic class Main {\n    public static void main(String[] args) {\n        System.out.println(\"Think. Code. Collaborate.\");\n    }\n}\n",
    cpp: "// Welcome to YUKTI Collaborative Room!\n#include <iostream>\nusing namespace std;\n\nint main() {\n    cout << \"Think. Code. Collaborate.\" << endl;\n    return 0;\n}\n",
};

// Generate a unique 6-character uppercase room invitation code.
export const generateRoomCode = () => {
    return crypto.randomBytes(4).toString("hex").slice(0, 6).toUpperCase();
};

export const ROOM_LANGUAGES = ["javascript", "python", "java", "cpp"];

export const getStarterCode = (language) =>
    STARTER_CODE[language] || STARTER_CODE.javascript;

const codingRoomSchema = new mongoose.Schema(
    {
        roomName: {
            type: String,
            required: [true, "Room name is required"],
            trim: true,
            minlength: [2, "Room name must be at least 2 characters"],
            maxlength: [60, "Room name must be at most 60 characters"],
        },
        description: {
            type: String,
            trim: true,
            maxlength: [180, "Description must be at most 180 characters"],
            default: "",
        },
        language: {
            type: String,
            enum: ROOM_LANGUAGES,
            default: "javascript",
            required: true,
        },
        code: {
            type: String,
            default() {
                return getStarterCode(this.language);
            },
        },
        roomCode: {
            type: String,
            required: true,
            unique: true,
            uppercase: true,
            trim: true,
            default: generateRoomCode,
        },
        privacy: {
            type: String,
            enum: ["public", "private"],
            default: "public",
        },
        status: {
            type: String,
            enum: ["active", "inactive", "closed"],
            default: "active",
        },
        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
    },
    {
        timestamps: true,
    }
);

codingRoomSchema.index({ status: 1, privacy: 1 });
codingRoomSchema.index({ createdBy: 1 });

export const CodingRoom = mongoose.model("CodingRoom", codingRoomSchema);

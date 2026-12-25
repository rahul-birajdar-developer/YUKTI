import { Router } from "express";
import rateLimit from "express-rate-limit";
import upload from "../middleware/multer.middleware.js";
import { verifyJWT } from "../middleware/auth.middleware.js";
import {
    registerUser,
    loginUser,
    logoutUser,
    refreshAccessToken,
    getCurrentUser,
    updateProfile,
    updateAvatar,
    changePassword,
} from "../controllers/user.controller.js";

const router = Router();

const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        statusCode: 429,
        message: "Too many authentication attempts. Please try again in a few minutes.",
        data: null,
        errors: [],
    },
});

// Public auth routes
router.post("/register", authLimiter, registerUser);
router.post("/login", authLimiter, loginUser);
router.post("/refresh-token", refreshAccessToken);

// Protected user routes
router.post("/logout", verifyJWT, logoutUser);
router.get("/me", verifyJWT, getCurrentUser);
router.patch("/profile", verifyJWT, updateProfile);
router.patch("/avatar", verifyJWT, upload.single("avatar"), updateAvatar);
router.patch("/password", verifyJWT, changePassword);

export default router;

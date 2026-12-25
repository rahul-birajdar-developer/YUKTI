import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import multer from "multer";
import ApiError from "./utils/apiErrorHandling.js";
import userRoute from "./routes/user.route.js";
import roomRoute from "./routes/room.route.js";

const app = express();

// Trust first proxy in production (Render/Railway/Vercel reverse proxies)
if (process.env.NODE_ENV === "production") {
    app.set("trust proxy", 1);
}

// Security headers
app.use(
    helmet({
        crossOriginResourcePolicy: { policy: "cross-origin" },
    })
);

// Build allowed CORS origins from environment + local dev defaults
const envOrigins = (process.env.CLIENT_URL || "")
    .split(",")
    .map((origin) => origin.trim().replace(/\/+$/, ""))
    .filter(Boolean);

const defaultOrigins = [
    "http://localhost:5173",
    "https://yukti-o5d6-lh8fi94xs-rahul143775s-projects.vercel.app",
];

const allowedOrigins = [...new Set([...defaultOrigins, ...envOrigins])];

app.use(
    cors({
        origin(origin, callback) {
            if (!origin) {
                return callback(null, true);
            }

            if (allowedOrigins.includes(origin)) {
                return callback(null, true);
            }

            return callback(new ApiError(403, "Origin not allowed by CORS"));
        },
        credentials: true,
        methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allowedHeaders: ["Content-Type", "Authorization"],
    })
);

// Body parsers & cookies (tightened limits; file uploads go through Multer)
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));
app.use(cookieParser());

// General API rate limiting
const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 300,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        statusCode: 429,
        message: "Too many requests. Please try again later.",
        data: null,
        errors: [],
    },
});
app.use("/api", apiLimiter);

// Health check endpoint
app.get("/api/health", (req, res) => {
    res.status(200).json({
        success: true,
        status: "ok",
        timestamp: new Date().toISOString(),
    });
});

// Routes
app.use("/api/users", userRoute);
app.use("/api/rooms", roomRoute);

// 404 handler for unknown routes
app.use((req, res, next) => {
    next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
});

// Global JSON error handler
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
    let statusCode = err.statusCode || 500;
    let message = err.message || "Internal server error";
    let errors = Array.isArray(err.errors) ? err.errors : [];

    // Multer upload errors
    if (err instanceof multer.MulterError) {
        statusCode = 400;
        if (err.code === "LIMIT_FILE_SIZE") {
            message = "Uploaded file is too large. Maximum allowed size is 2 MB.";
        }
    } else if (err.code === 11000) {
        // MongoDB duplicate key error
        statusCode = 409;
        const duplicateField = Object.keys(err.keyPattern || {})[0] || "field";
        message = `A record with this ${duplicateField} already exists.`;
    } else if (err.name === "ValidationError") {
        // Mongoose schema validation error
        statusCode = 400;
        errors = Object.values(err.errors || {}).map((item) => item.message);
        message = errors[0] || "Validation failed.";
    } else if (err.name === "CastError") {
        statusCode = 400;
        message = `Invalid ${err.path}: ${err.value}`;
    } else if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
        statusCode = 401;
        message = "Invalid or expired authentication token.";
    }

    const payload = {
        success: false,
        statusCode,
        message,
        data: null,
        errors,
    };

    if (process.env.NODE_ENV !== "production" && err.stack) {
        payload.stack = err.stack;
    }

    return res.status(statusCode).json(payload);
});

export default app;


import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";

// Create an Express application
const app = express();

/*
 * CORS (Cross-Origin Resource Sharing)
 * Allows your frontend to communicate with your backend
 * from a different origin.
 *
 * credentials: true allows cookies to be included
 * in cross-origin requests.
 */
const allowedOrigins = [
    "http://localhost:5173",
    "https://yukti-o5d6-lh8fi94xs-rahul143775s-projects.vercel.app",
];

app.use(
    cors({
        origin(origin, callback) {
            console.log("Origin:", origin);

            if (!origin) {
                return callback(null, true);
            }

            if (allowedOrigins.includes(origin)) {
                return callback(null, true);
            }

            console.error("Blocked Origin:", origin);
            return callback(new Error("Not allowed by CORS"));
        },

        credentials: true,

        methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],

        allowedHeaders: ["Content-Type", "Authorization"],
    })
);
/*
 * Parse incoming JSON request bodies.
 * Example: req.body.fullName
 *
 * The 10mb limit controls the maximum JSON payload size.
 */
app.use(express.json({ limit: "10mb" }));

/*
 * Parse incoming form data.
 * extended: true allows nested objects in URL-encoded data.
 */
app.use(
    express.urlencoded({
        extended: true,
        limit: "10mb",
    })
);

/*
 * Serve static files from the public directory.
 * Example: http://localhost:PORT/image.png
 */
app.use(express.static("public"));

/*
 * Parse cookies from incoming HTTP requests.
 * You can access them using req.cookies.
 */
app.use(cookieParser());

// Import Routes 

import userRoute from "./routes/user.route.js";

app.use("/api/users", userRoute);

// Export the app so server.js can configure and start it.
export default app;

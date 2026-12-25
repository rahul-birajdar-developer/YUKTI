import multer from "multer";
import path from "node:path";
import fs from "node:fs";
import crypto from "node:crypto";
import ApiError from "../utils/apiErrorHandling.js";

const TEMP_UPLOAD_DIR = path.resolve("./public/temp");

const ensureTempDir = () => {
    if (!fs.existsSync(TEMP_UPLOAD_DIR)) {
        fs.mkdirSync(TEMP_UPLOAD_DIR, { recursive: true });
    }
};

const ALLOWED_MIME_TYPES = new Set([
    "image/jpeg",
    "image/png",
    "image/webp",
]);

const ALLOWED_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp"]);

const storage = multer.diskStorage({
    destination(req, file, cb) {
        ensureTempDir();
        cb(null, TEMP_UPLOAD_DIR);
    },
    filename(req, file, cb) {
        const uniqueName = crypto.randomBytes(16).toString("hex");
        const ext = path.extname(file.originalname || "").toLowerCase();
        const safeExt = ALLOWED_EXTENSIONS.has(ext) ? ext : ".bin";
        cb(null, `${uniqueName}${safeExt}`);
    },
});

const fileFilter = (req, file, cb) => {
    const ext = path.extname(file.originalname || "").toLowerCase();
    if (
        ALLOWED_MIME_TYPES.has(file.mimetype) &&
        ALLOWED_EXTENSIONS.has(ext)
    ) {
        return cb(null, true);
    }

    return cb(
        new ApiError(
            400,
            "Invalid file type. Only JPEG, PNG, and WebP images are allowed."
        ),
        false
    );
};

const upload = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: 2 * 1024 * 1024, // 2 MB max
    },
});

export default upload;

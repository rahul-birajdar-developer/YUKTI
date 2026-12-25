import { v2 as cloudinary } from "cloudinary";
import fs from "node:fs";

let isConfigured = false;

const configureCloudinary = () => {
    if (isConfigured) return true;

    const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } =
        process.env;

    if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
        return false;
    }

    cloudinary.config({
        cloud_name: CLOUDINARY_CLOUD_NAME,
        api_key: CLOUDINARY_API_KEY,
        api_secret: CLOUDINARY_API_SECRET,
    });

    isConfigured = true;
    return true;
};

const removeLocalFile = (filePath) => {
    try {
        if (filePath && fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
        }
    } catch {
        // Ignore cleanup errors for missing temp files
    }
};

const uploadFile = async (filePath, folder = "yukti/avatars") => {
    if (!filePath) return null;

    try {
        if (!configureCloudinary()) {
            throw new Error("Cloudinary environment variables are not configured.");
        }

        const res = await cloudinary.uploader.upload(filePath, {
            folder,
            resource_type: "image",
        });

        return res;
    } catch (error) {
        console.error("Cloudinary upload failed:", error.message);
        return null;
    } finally {
        removeLocalFile(filePath);
    }
};

export const deleteFile = async (publicId) => {
    if (!publicId || !configureCloudinary()) return null;

    try {
        return await cloudinary.uploader.destroy(publicId, {
            resource_type: "image",
        });
    } catch (error) {
        console.error("Cloudinary delete failed:", error.message);
        return null;
    }
};

export default uploadFile;

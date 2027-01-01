import jwt from "jsonwebtoken";
import asyncHandler from "../utils/asycnHandler.js";
import ApiError from "../utils/apiErrorHandling.js";
import ApiResponse from "../utils/apiResponceHandling.js";
import { User } from "../models/user.model.js";
import uploadFile, { deleteFile } from "../config/fileUpload.js";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_REGEX = /^[a-zA-Z0-9_.-]{3,20}$/;
const MIN_PASSWORD_LENGTH = 8;

const ALLOWED_SKILL_LEVELS = ["Beginner", "Intermediate", "Advanced"];
const ALLOWED_AVAILABILITIES = [
    "Open to collaborate",
    "Looking for a team",
    "Available to mentor",
    "Currently busy",
];

const getCookieOptions = (req) => {
    const forwardedProto = String(req?.headers?.["x-forwarded-proto"] || "")
        .split(",")[0]
        .trim()
        .toLowerCase();
    const isHttps = Boolean(req?.secure || forwardedProto === "https");
    const isProduction = process.env.NODE_ENV === "production";
    const useCrossSiteCookie = isHttps || (isProduction && !req?.hostname?.match(/^(localhost|127\.0\.0\.1)$/));

    return {
        httpOnly: true,
        secure: useCrossSiteCookie,
        sameSite: useCrossSiteCookie ? "none" : "lax",
        path: "/",
    };
};

const generateAccessAndRefreshTokens = async (userId) => {
    const user = await User.findById(userId).select("+refreshToken");
    if (!user) {
        throw new ApiError(404, "User not found.");
    }

    const accessToken = user.generateAccessToken();
    const refreshToken = user.generateRefreshToken();

    user.refreshToken = refreshToken;
    await user.save({ validateBeforeSave: false });

    return { accessToken, refreshToken };
};

const sanitizeStringArray = (value, maxItems = 15, maxLength = 40) => {
    if (!Array.isArray(value)) return [];
    const seen = new Set();
    const result = [];

    for (const item of value) {
        if (typeof item !== "string") continue;
        const cleaned = item.trim();
        if (!cleaned || cleaned.length > maxLength) continue;
        const key = cleaned.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        result.push(cleaned);
        if (result.length >= maxItems) break;
    }

    return result;
};

const registerUser = asyncHandler(async (req, res) => {
    const rawFullName = typeof req.body?.fullName === "string" ? req.body.fullName.trim() : "";
    const rawUserName = typeof req.body?.userName === "string" ? req.body.userName.trim() : "";
    const rawEmail = typeof req.body?.email === "string" ? req.body.email.trim() : "";
    const password = typeof req.body?.password === "string" ? req.body.password : "";

    if (!rawFullName || !rawUserName || !rawEmail || !password) {
        throw new ApiError(400, "All fields are required.");
    }

    if (rawFullName.length < 2 || rawFullName.length > 60) {
        throw new ApiError(400, "Full name must be between 2 and 60 characters.");
    }

    const normalizedUsername = rawUserName.toLowerCase();
    if (!USERNAME_REGEX.test(normalizedUsername)) {
        throw new ApiError(
            400,
            "Username must be 3-20 characters and contain only letters, numbers, underscores, dots, or hyphens."
        );
    }

    const normalizedEmail = rawEmail.toLowerCase();
    if (!EMAIL_REGEX.test(normalizedEmail)) {
        throw new ApiError(400, "Please enter a valid email address.");
    }

    if (password.length < MIN_PASSWORD_LENGTH) {
        throw new ApiError(
            400,
            `Password must be at least ${MIN_PASSWORD_LENGTH} characters long.`
        );
    }

    const userExist = await User.findOne({
        $or: [{ email: normalizedEmail }, { userName: normalizedUsername }],
    });

    if (userExist) {
        throw new ApiError(409, "An account with this email or username already exists.");
    }

    const user = await User.create({
        fullName: rawFullName,
        userName: normalizedUsername,
        email: normalizedEmail,
        password,
    });

    const { accessToken, refreshToken } = await generateAccessAndRefreshTokens(user._id);

    const createdUser = await User.findById(user._id).select("-password -refreshToken");
    if (!createdUser) {
        throw new ApiError(500, "Failed to create account.");
    }

    const cookieOptions = getCookieOptions(req);

    return res
        .status(201)
        .cookie("accessToken", accessToken, {
            ...cookieOptions,
            maxAge: 15 * 60 * 1000,
        })
        .cookie("refreshToken", refreshToken, {
            ...cookieOptions,
            maxAge: 7 * 24 * 60 * 60 * 1000,
        })
        .json(
            new ApiResponse(
                201,
                { user: createdUser, accessToken },
                "Account created successfully!"
            )
        );
});

const loginUser = asyncHandler(async (req, res) => {
    const rawEmail = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const password = typeof req.body?.password === "string" ? req.body.password : "";

    if (!rawEmail || !password) {
        throw new ApiError(400, "Email and password are required.");
    }

    const user = await User.findOne({ email: rawEmail }).select("+password +refreshToken");

    if (!user) {
        throw new ApiError(401, "Invalid email or password.");
    }

    const isPasswordValid = await user.isPasswordCorrect(password);
    if (!isPasswordValid) {
        throw new ApiError(401, "Invalid email or password.");
    }

    const { accessToken, refreshToken } = await generateAccessAndRefreshTokens(user._id);

    const loggedInUser = await User.findById(user._id).select("-password -refreshToken");
    const cookieOptions = getCookieOptions(req);

    return res
        .status(200)
        .cookie("accessToken", accessToken, {
            ...cookieOptions,
            maxAge: 15 * 60 * 1000,
        })
        .cookie("refreshToken", refreshToken, {
            ...cookieOptions,
            maxAge: 7 * 24 * 60 * 60 * 1000,
        })
        .json(
            new ApiResponse(
                200,
                { user: loggedInUser, accessToken },
                "Logged in successfully!"
            )
        );
});

const logoutUser = asyncHandler(async (req, res) => {
    await User.findByIdAndUpdate(
        req.user._id,
        { $unset: { refreshToken: 1 } },
        { new: true }
    );

    const cookieOptions = getCookieOptions(req);

    return res
        .status(200)
        .clearCookie("accessToken", cookieOptions)
        .clearCookie("refreshToken", cookieOptions)
        .json(new ApiResponse(200, {}, "Logged out successfully."));
});

const refreshAccessToken = asyncHandler(async (req, res) => {
    const incomingRefreshToken =
        req.cookies?.refreshToken || req.body?.refreshToken;

    if (!incomingRefreshToken) {
        throw new ApiError(401, "Refresh token is missing.");
    }

    let decoded;
    try {
        decoded = jwt.verify(
            incomingRefreshToken,
            process.env.REFRESH_TOKEN_SECRET
        );
    } catch {
        throw new ApiError(401, "Invalid or expired refresh token.");
    }

    const user = await User.findById(decoded._id).select("+refreshToken");
    if (!user || !user.refreshToken || user.refreshToken !== incomingRefreshToken) {
        throw new ApiError(401, "Refresh token is invalid or has been revoked.");
    }

    const { accessToken, refreshToken } = await generateAccessAndRefreshTokens(user._id);
    const cookieOptions = getCookieOptions(req);

    return res
        .status(200)
        .cookie("accessToken", accessToken, {
            ...cookieOptions,
            maxAge: 15 * 60 * 1000,
        })
        .cookie("refreshToken", refreshToken, {
            ...cookieOptions,
            maxAge: 7 * 24 * 60 * 60 * 1000,
        })
        .json(
            new ApiResponse(
                200,
                { accessToken },
                "Access token refreshed successfully."
            )
        );
});

const getCurrentUser = asyncHandler(async (req, res) => {
    return res
        .status(200)
        .json(new ApiResponse(200, req.user, "Current user fetched successfully."));
});

const updateProfile = asyncHandler(async (req, res) => {
    const updates = {};

    if (typeof req.body?.fullName === "string") {
        const fullName = req.body.fullName.trim();
        if (fullName.length < 2 || fullName.length > 60) {
            throw new ApiError(400, "Full name must be between 2 and 60 characters.");
        }
        updates.fullName = fullName;
    }

    if (typeof req.body?.userName === "string") {
        const userName = req.body.userName.trim().toLowerCase();
        if (!USERNAME_REGEX.test(userName)) {
            throw new ApiError(
                400,
                "Username must be 3-20 characters and contain only letters, numbers, underscores, dots, or hyphens."
            );
        }
        if (userName !== req.user.userName) {
            const existing = await User.findOne({
                userName,
                _id: { $ne: req.user._id },
            });
            if (existing) {
                throw new ApiError(409, "This username is already taken.");
            }
        }
        updates.userName = userName;
    }

    if (typeof req.body?.college === "string") {
        const college = req.body.college.trim();
        if (college.length > 120) {
            throw new ApiError(400, "College name must be at most 120 characters.");
        }
        updates.college = college;
    }

    if (typeof req.body?.bio === "string") {
        const bio = req.body.bio.trim();
        if (bio.length > 250) {
            throw new ApiError(400, "Bio must be at most 250 characters.");
        }
        updates.bio = bio;
    }

    if (typeof req.body?.skillLevel === "string") {
        if (!ALLOWED_SKILL_LEVELS.includes(req.body.skillLevel)) {
            throw new ApiError(400, "Invalid skill level.");
        }
        updates.skillLevel = req.body.skillLevel;
    }

    if (Array.isArray(req.body?.preferredLanguages)) {
        updates.preferredLanguages = sanitizeStringArray(req.body.preferredLanguages);
    }

    if (Array.isArray(req.body?.interests)) {
        updates.interests = sanitizeStringArray(req.body.interests);
    }

    if (typeof req.body?.availability === "string") {
        if (!ALLOWED_AVAILABILITIES.includes(req.body.availability)) {
            throw new ApiError(400, "Invalid collaboration availability option.");
        }
        updates.availability = req.body.availability;
    }

    if (Object.keys(updates).length === 0) {
        throw new ApiError(400, "No valid profile fields provided to update.");
    }

    const updatedUser = await User.findByIdAndUpdate(
        req.user._id,
        { $set: updates },
        { new: true, runValidators: true }
    ).select("-password -refreshToken");

    return res
        .status(200)
        .json(new ApiResponse(200, updatedUser, "Profile updated successfully."));
});

const updateAvatar = asyncHandler(async (req, res) => {
    if (!req.file?.path) {
        throw new ApiError(400, "Please select an image file to upload.");
    }

    const uploaded = await uploadFile(req.file.path, "yukti/avatars");
    if (!uploaded?.secure_url) {
        throw new ApiError(
            500,
            "Failed to upload avatar image. Check Cloudinary configuration."
        );
    }

    const previousPublicId = req.user.avatar?.publicId;

    const updatedUser = await User.findByIdAndUpdate(
        req.user._id,
        {
            $set: {
                avatar: {
                    url: uploaded.secure_url,
                    publicId: uploaded.public_id,
                },
            },
        },
        { new: true }
    ).select("-password -refreshToken");

    if (previousPublicId) {
        await deleteFile(previousPublicId);
    }

    return res
        .status(200)
        .json(new ApiResponse(200, updatedUser, "Avatar updated successfully."));
});

const changePassword = asyncHandler(async (req, res) => {
    const currentPassword =
        typeof req.body?.currentPassword === "string" ? req.body.currentPassword : "";
    const newPassword =
        typeof req.body?.newPassword === "string" ? req.body.newPassword : "";

    if (!currentPassword || !newPassword) {
        throw new ApiError(400, "Current password and new password are required.");
    }

    if (newPassword.length < MIN_PASSWORD_LENGTH) {
        throw new ApiError(
            400,
            `New password must be at least ${MIN_PASSWORD_LENGTH} characters long.`
        );
    }

    const user = await User.findById(req.user._id).select("+password +refreshToken");
    if (!user) {
        throw new ApiError(404, "User not found.");
    }

    const isMatch = await user.isPasswordCorrect(currentPassword);
    if (!isMatch) {
        throw new ApiError(401, "Current password is incorrect.");
    }

    user.password = newPassword;
    const accessToken = user.generateAccessToken();
    const refreshToken = user.generateRefreshToken();
    user.refreshToken = refreshToken;
    await user.save();

    const cookieOptions = getCookieOptions(req);

    return res
        .status(200)
        .cookie("accessToken", accessToken, {
            ...cookieOptions,
            maxAge: 15 * 60 * 1000,
        })
        .cookie("refreshToken", refreshToken, {
            ...cookieOptions,
            maxAge: 7 * 24 * 60 * 60 * 1000,
        })
        .json(
            new ApiResponse(200, { accessToken }, "Password changed successfully.")
        );
});

export {
    registerUser,
    loginUser,
    logoutUser,
    refreshAccessToken,
    getCurrentUser,
    updateProfile,
    updateAvatar,
    changePassword,
};

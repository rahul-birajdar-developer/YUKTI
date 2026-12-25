import jwt from "jsonwebtoken";
import asyncHandler from "../utils/asycnHandler.js";
import ApiError from "../utils/apiErrorHandling.js";
import { User } from "../models/user.model.js";

const extractAccessToken = (req) => {
    const cookieToken = req.cookies?.accessToken;
    if (cookieToken) return cookieToken;

    const authHeader = req.header("Authorization");
    if (authHeader && authHeader.startsWith("Bearer ")) {
        return authHeader.slice(7).trim();
    }

    return null;
};

export const verifyJWT = asyncHandler(async (req, res, next) => {
    const token = extractAccessToken(req);

    if (!token) {
        throw new ApiError(401, "Authentication required. Please log in.");
    }

    let decoded;
    try {
        decoded = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
    } catch {
        throw new ApiError(401, "Invalid or expired access token.");
    }

    const user = await User.findById(decoded._id).select("-password -refreshToken");

    if (!user) {
        throw new ApiError(401, "Account no longer exists. Please log in again.");
    }

    req.user = user;
    next();
});

export const authorizeRoles = (...allowedRoles) => {
    return (req, res, next) => {
        if (!req.user) {
            return next(new ApiError(401, "Authentication required."));
        }

        if (!allowedRoles.includes(req.user.role)) {
            return next(
                new ApiError(403, "You do not have permission to perform this action.")
            );
        }

        return next();
    };
};

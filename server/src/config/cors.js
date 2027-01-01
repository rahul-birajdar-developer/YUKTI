const rawEnvOrigins = [
    process.env.CLIENT_URL || "",
    process.env.CORS_ORIGIN || "",
]
    .join(",")
    .split(",")
    .map((origin) => origin.trim().replace(/\/+$/, ""))
    .filter(Boolean);

const defaultOrigins = ["http://localhost:5173"];

export const allowedOrigins = [...new Set([...defaultOrigins, ...rawEnvOrigins])];

const LOCAL_DEV_ORIGIN_REGEX = /^http:\/\/(localhost|127\.0\.0\.1):\d+$/;

export const isOriginAllowed = (origin) => {
    if (!origin) return true;
    if (allowedOrigins.includes(origin)) return true;
    if (
        process.env.NODE_ENV !== "production" &&
        LOCAL_DEV_ORIGIN_REGEX.test(origin)
    ) {
        return true;
    }
    return false;
};

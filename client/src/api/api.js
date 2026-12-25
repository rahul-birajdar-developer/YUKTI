import axios from "axios";

const API_URL = (import.meta.env.VITE_API_URL || "http://localhost:8000").replace(
    /\/+$/,
    ""
);

let inMemoryAccessToken = null;
let onAuthFailureCallback = null;

export const setAccessToken = (token) => {
    inMemoryAccessToken = token || null;
};

export const setAuthFailureHandler = (handler) => {
    onAuthFailureCallback = handler;
};

const API = axios.create({
    baseURL: `${API_URL}/api`,
    withCredentials: true,
    headers: {
        "Content-Type": "application/json",
    },
});

// Attach in-memory access token if present (httpOnly cookies remain primary)
API.interceptors.request.use((config) => {
    if (inMemoryAccessToken && !config.headers.Authorization) {
        config.headers.Authorization = `Bearer ${inMemoryAccessToken}`;
    }
    return config;
});

// Single-flight refresh logic for expired access tokens
let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
    failedQueue.forEach((promise) => {
        if (error) {
            promise.reject(error);
        } else {
            promise.resolve(token);
        }
    });
    failedQueue = [];
};

const AUTH_EXCLUDED_PATHS = [
    "/users/login",
    "/users/register",
    "/users/refresh-token",
];

API.interceptors.response.use(
    (response) => response,
    async (error) => {
        const originalRequest = error.config;
        const status = error.response?.status;
        const requestUrl = originalRequest?.url || "";

        const isExcluded = AUTH_EXCLUDED_PATHS.some((path) =>
            requestUrl.includes(path)
        );

        if (status !== 401 || !originalRequest || originalRequest._retry || isExcluded) {
            return Promise.reject(error);
        }

        if (isRefreshing) {
            return new Promise((resolve, reject) => {
                failedQueue.push({ resolve, reject });
            })
                .then((token) => {
                    if (token) {
                        originalRequest.headers.Authorization = `Bearer ${token}`;
                    }
                    return API(originalRequest);
                })
                .catch((err) => Promise.reject(err));
        }

        originalRequest._retry = true;
        isRefreshing = true;

        try {
            const refreshRes = await axios.post(
                `${API_URL}/api/users/refresh-token`,
                {},
                { withCredentials: true }
            );
            const newAccessToken = refreshRes.data?.data?.accessToken || null;
            setAccessToken(newAccessToken);
            processQueue(null, newAccessToken);

            if (newAccessToken) {
                originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
            }
            return API(originalRequest);
        } catch (refreshError) {
            setAccessToken(null);
            processQueue(refreshError, null);
            if (onAuthFailureCallback) {
                onAuthFailureCallback();
            }
            return Promise.reject(refreshError);
        } finally {
            isRefreshing = false;
        }
    }
);

export default API;

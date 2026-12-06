import api from "@/lib/api";
import { getRefreshToken } from "@/lib/auth-utils";

/**
 * Auth Service - Handles all authentication API calls
 * 
 * Responsibilities:
 * - Login, Register, Logout
 * - Password management
 * - Social login
 * - User profile
 * - Guest resource management
 */
export const authService = {
    /**
     * Register a new user
     */
    register: async (payload) => {
        const response = await api.post("/auth/register", payload);
        return response.data;
    },

    /**
     * Login user
     */
    login: async (payload) => {
        const response = await api.post("/auth/login", payload);
        return response.data;
    },

    /**
     * Logout user - sends refresh token for server-side revocation
     */
    logout: async () => {
        try {
            const refreshToken = getRefreshToken();
            const response = await api.post(
                "/auth/logout",
                {},
                {
                    headers: refreshToken
                        ? { "x-refresh-token": refreshToken }
                        : {},
                }
            );
            return response.data;
        } catch (error) {
            // Silently fail logout API call
            console.warn("Logout API call failed:", error.message);
            return { success: true };
        }
    },

    /**
     * Logout from all devices - revokes all refresh tokens
     */
    logoutAll: async () => {
        try {
            const response = await api.post("/auth/logout-all");
            return response.data;
        } catch (error) {
            console.warn("Logout all API call failed:", error.message);
            return { success: true };
        }
    },

    /**
     * Refresh access token
     */
    refreshToken: async () => {
        const response = await api.post("/auth/refresh-token");
        return response.data;
    },

    /**
     * Get current user
     */
    getCurrentUser: async () => {
        const response = await api.get("/auth/me");
        return response.data;
    },

    /**
     * Forgot password
     */
    forgotPassword: async (payload) => {
        const response = await api.post("/auth/forgot-password", payload);
        return response.data;
    },

    /**
     * Reset password
     */
    resetPassword: async (payload) => {
        const response = await api.post("/auth/reset-password", payload);
        return response.data;
    },

    /**
     * Change password
     */
    changePassword: async (payload) => {
        const response = await api.post("/auth/change-password", payload);
        return response.data;
    },

    /**
     * Update profile
     */
    updateProfile: async (payload) => {
        const response = await api.patch("/auth/update-profile", payload);
        return response.data;
    },

    /**
     * Upload avatar
     */
    uploadAvatar: async (formData) => {
        const response = await api.post("/auth/upload-avatar", formData, {
            headers: {
                "Content-Type": "multipart/form-data",
            },
        });
        return response.data;
    },

    /**
     * Check guest resources
     */
    checkGuestResources: async () => {
        const response = await api.get("/auth/guest-resources");
        return response.data;
    },

    /**
     * Claim guest resources
     */
    claimGuestResources: async () => {
        const response = await api.post("/auth/claim-guest-resources");
        return response.data;
    },

    /**
     * Verify email with 6-digit OTP
     */
    verifyEmail: async (payload) => {
        const response = await api.post("/auth/verify-email", payload);
        return response.data;
    },

    /**
     * Resend 6-digit email verification OTP
     */
    resendVerification: async (payload = {}) => {
        const response = await api.post("/auth/resend-verification", payload);
        return response.data;
    },

    /**
     * Google OAuth - Redirect to backend (preserving redirect and tagCode)
     */
    googleLogin: (redirect = null, tagCode = null) => {
        const params = new URLSearchParams();
        if (redirect) params.set("redirect", redirect);
        if (tagCode) params.set("tagCode", tagCode);
        const query = params.toString();
        const targetUrl = query ? `/api/auth/google?${query}` : "/api/auth/google";
        window.location.href = targetUrl;
    },
};

export default authService;
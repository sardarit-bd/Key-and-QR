"use client";

import { useEffect, useRef } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import api from "@/lib/api";
import { setTokens, setUser } from "@/lib/auth-utils";
import { useAuthStore } from "@/store/authStore";

export default function CallbackContent() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const { setUser: setStoreUser, setIsInitialized } = useAuthStore();
    const processedCodeRef = useRef(null);

    useEffect(() => {
        const code = searchParams.get("code");
        const error = searchParams.get("error");
        const redirect = searchParams.get("redirect");

        if (error) {
            console.error("Auth error:", error);
            const errRedirect = redirect ? `&redirect=${encodeURIComponent(redirect)}` : "";
            router.push(`/login?error=${encodeURIComponent(error)}${errRedirect}`);
            return;
        }

        if (!code) {
            console.error("Invalid callback data");
            const errRedirect = redirect ? `&redirect=${encodeURIComponent(redirect)}` : "";
            router.push(`/login?error=invalid_callback${errRedirect}`);
            return;
        }

        // Prevent double exchange in React Strict Mode
        if (processedCodeRef.current === code) {
            return;
        }
        processedCodeRef.current = code;

        const completeSocialLogin = async () => {
            try {
                const response = await api.post("/auth/social/exchange", { code });
                const payload = response?.data?.data;
                const accessToken = payload?.accessToken;
                const refreshToken = payload?.refreshToken;
                const user = payload?.user;

                if (!accessToken || !refreshToken || !user) {
                    throw new Error("Incomplete authentication payload");
                }

                // Save tokens using centralized auth-utils
                setTokens(accessToken, refreshToken);

                // Save user using centralized auth-utils
                setUser(user);

                // Update store
                setStoreUser(user);
                setIsInitialized(true);

                // Set cookies for middleware
                document.cookie = `accessToken=${accessToken}; path=/; max-age=900; SameSite=Lax`;
                document.cookie = `refreshToken=${refreshToken}; path=/; max-age=604800; SameSite=Lax`;

                // Redirect based on target redirect parameter or user role
                // Scan redirects (/t/:tagCode or /tag/:tagCode) route to /dashboard/user so the preserved First Quote is shown
                setTimeout(() => {
                    if (user.role === "admin") {
                        router.push("/dashboard/admin");
                    } else if (redirect && redirect.startsWith("/")) {
                        const isScanRedirect = redirect.startsWith("/t/") || redirect.startsWith("/tag/");
                        if (redirect.startsWith("/dashboard/admin") || redirect.startsWith("/admin") || isScanRedirect) {
                            router.push("/dashboard/user");
                        } else {
                            router.push(redirect);
                        }
                    } else {
                        router.push("/dashboard/user");
                    }
                }, 100);
            } catch (err) {
                console.error("Callback processing error:", err);
                const errRedirect = redirect ? `&redirect=${encodeURIComponent(redirect)}` : "";
                router.push(`/login?error=callback_processing_failed${errRedirect}`);
            }
        };

        completeSocialLogin();
    }, [searchParams, router, setStoreUser, setIsInitialized]);

    return (
        <div className="min-h-screen flex items-center justify-center">
            <div className="text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
                <p className="mt-4 text-gray-600">Processing login...</p>
            </div>
        </div>
    );
}
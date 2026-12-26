/**
 * Centralized API & Backend URL configuration.
 *
 * Single source of truth for:
 * - Axios client (src/lib/api.js)
 * - Socket.IO client (src/lib/socketClient.js)
 * - Server Components & Next.js Route Handlers (OAuth, public quote SSR)
 */

const LOCAL_BACKEND_ORIGIN = "http://localhost:5001";
const PRODUCTION_BACKEND_ORIGIN = "https://api.myinspiretag.sardarit.cloud";
let hasWarnedMissingEnv = false;

const stripTrailingSlashes = (url) => String(url || "").trim().replace(/\/+$/, "");
const stripApiSuffix = (url) =>
  stripTrailingSlashes(url).replace(/\/api\/v1$/i, "");

const isLocalBrowser = () =>
  typeof window !== "undefined" &&
  (window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1");

/**
 * Resolves the backend origin without `/api/v1` (e.g. https://api.myinspiretag.sardarit.cloud).
 */
export function getBackendOrigin() {
  const configuredApiUrl = process.env.NEXT_PUBLIC_API_URL;
  const configuredBackendUrl =
    process.env.NEXT_PUBLIC_BACKEND_URL || process.env.BACKEND_URL;

  if (isLocalBrowser()) {
    if (configuredApiUrl) return stripApiSuffix(configuredApiUrl);
    if (configuredBackendUrl) return stripApiSuffix(configuredBackendUrl);
    return LOCAL_BACKEND_ORIGIN;
  }

  if (configuredApiUrl) return stripApiSuffix(configuredApiUrl);
  if (configuredBackendUrl) return stripApiSuffix(configuredBackendUrl);

  if (process.env.NODE_ENV === "production") {
    if (!hasWarnedMissingEnv) {
      hasWarnedMissingEnv = true;
      console.warn(
        "[api.config] NEXT_PUBLIC_API_URL is not set in production; falling back to",
        `${PRODUCTION_BACKEND_ORIGIN}/api/v1`
      );
    }
    return PRODUCTION_BACKEND_ORIGIN;
  }

  return LOCAL_BACKEND_ORIGIN;
}

/**
 * Resolves the full API v1 base URL (e.g. https://api.myinspiretag.sardarit.cloud/api/v1).
 */
export function getApiBaseUrl() {
  return `${getBackendOrigin()}/api/v1`;
}

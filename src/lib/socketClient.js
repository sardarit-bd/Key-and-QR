"use client";

import { io } from "socket.io-client";
import { getAccessToken } from "@/lib/auth-utils";

export const SOCKET_EVENTS = {
  NOTIFICATION_NEW: "notification:new",
  NOTIFICATION_READ: "notification:read",
  NOTIFICATION_READ_ALL: "notification:read-all",
};

let socketInstance = null;

const resolveSocketUrl = () => {
  if (typeof window !== "undefined") {
    const hostname = window.location.hostname;
    if (hostname === "localhost" || hostname === "127.0.0.1") {
      return "http://localhost:5001";
    }
  }

  const rawApiUrl =
    process.env.NEXT_PUBLIC_API_URL ||
    process.env.NEXT_PUBLIC_BACKEND_URL ||
    "";

  if (rawApiUrl) {
    return rawApiUrl.replace(/\/api\/v1\/?$/i, "").replace(/\/+$/, "");
  }

  if (typeof window !== "undefined") {
    return window.location.origin;
  }

  return "http://localhost:5001";
};

/**
 * Returns the shared singleton Socket.IO client for the current browser tab.
 * Always reads the latest access token on connect/reconnect.
 */
export const getNotificationSocket = () => {
  if (typeof window === "undefined") return null;

  const token = getAccessToken();
  if (!token) return null;

  if (!socketInstance) {
    socketInstance = io(resolveSocketUrl(), {
      path: "/socket.io",
      transports: ["websocket", "polling"],
      withCredentials: true,
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1500,
      reconnectionDelayMax: 15000,
      auth: (cb) => {
        cb({ token: getAccessToken() || "" });
      },
    });
  } else if (socketInstance.disconnected) {
    socketInstance.connect();
  }

  return socketInstance;
};

export const disconnectNotificationSocket = () => {
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }
};

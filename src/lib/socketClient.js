"use client";

import { io } from "socket.io-client";
import { getAccessToken } from "@/lib/auth-utils";
import { getBackendOrigin } from "@/lib/config/api.config";

export const SOCKET_EVENTS = {
  NOTIFICATION_NEW: "notification:new",
  NOTIFICATION_READ: "notification:read",
  NOTIFICATION_READ_ALL: "notification:read-all",
};

let socketInstance = null;

const resolveSocketUrl = () => getBackendOrigin();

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
      transports: ["polling", "websocket"],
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

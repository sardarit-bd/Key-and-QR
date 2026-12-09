"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import notificationService from "@/services/notification.service";
import {
  getNotificationSocket,
  SOCKET_EVENTS,
} from "@/lib/socketClient";

const PAGE_LIMIT = 15;

/**
 * Deduplicate notifications by _id (primary) and eventKey (secondary),
 * sorted newest-first by createdAt.
 */
const mergeAndDedupeNotifications = (existingList, incomingList) => {
  const byId = new Map();
  const seenEventKeys = new Set();

  const combined = [...incomingList, ...existingList];
  for (const item of combined) {
    if (!item?._id) continue;
    if (byId.has(item._id)) {
      // Keep the most up-to-date read state
      const prev = byId.get(item._id);
      byId.set(item._id, {
        ...prev,
        ...item,
        isRead: Boolean(prev.isRead || item.isRead),
      });
      continue;
    }
    if (item.eventKey && seenEventKeys.has(item.eventKey)) {
      continue;
    }
    byId.set(item._id, item);
    if (item.eventKey) {
      seenEventKeys.add(item.eventKey);
    }
  }

  return Array.from(byId.values()).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
};

/**
 * Real-time notification hook (ZERO database polling).
 * - Fetches initial page + unread count once on mount.
 * - Receives instant updates over the shared singleton Socket.IO connection.
 * - On reconnect, performs a single cursor-based `/notifications/sync?since=...` call.
 */
export function useNotifications(enabled = true) {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState(null);
  const [connectionState, setConnectionState] = useState("idle");

  const hasConnectedOnceRef = useRef(false);
  const lastSyncTimestampRef = useRef(null);

  const updateCursorFromItems = useCallback((items) => {
    if (items?.length > 0 && items[0]?.createdAt) {
      lastSyncTimestampRef.current = items[0].createdAt;
    } else if (!lastSyncTimestampRef.current) {
      lastSyncTimestampRef.current = new Date().toISOString();
    }
  }, []);

  const fetchInitial = useCallback(async () => {
    if (!enabled) return;
    setIsLoading(true);
    setError(null);
    try {
      const data = await notificationService.getNotifications({
        page: 1,
        limit: PAGE_LIMIT,
      });
      setNotifications(data.items || []);
      setUnreadCount(data.unreadCount ?? 0);
      setPage(1);
      setHasMore(Boolean(data.hasMore));
      updateCursorFromItems(data.items || []);
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to load notifications");
    } finally {
      setIsLoading(false);
    }
  }, [enabled, updateCursorFromItems]);

  const loadMore = useCallback(async () => {
    if (!enabled || isLoadingMore || !hasMore) return;
    setIsLoadingMore(true);
    try {
      const nextPage = page + 1;
      const data = await notificationService.getNotifications({
        page: nextPage,
        limit: PAGE_LIMIT,
      });
      setNotifications((prev) =>
        mergeAndDedupeNotifications(prev, data.items || [])
      );
      setUnreadCount(data.unreadCount ?? 0);
      setPage(nextPage);
      setHasMore(Boolean(data.hasMore));
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to load more notifications");
    } finally {
      setIsLoadingMore(false);
    }
  }, [enabled, hasMore, isLoadingMore, page]);

  const syncMissed = useCallback(async () => {
    if (!enabled) return;
    try {
      const data = await notificationService.syncNotifications(
        lastSyncTimestampRef.current
      );
      if (data?.items?.length) {
        setNotifications((prev) => mergeAndDedupeNotifications(prev, data.items));
        updateCursorFromItems(data.items);
      }
      if (typeof data?.unreadCount === "number") {
        setUnreadCount(data.unreadCount);
      }
    } catch {
      // Non-fatal: user can still manually refresh
    }
  }, [enabled, updateCursorFromItems]);

  const markAsRead = useCallback(async (notificationId) => {
    if (!notificationId) return;

    // Optimistic update
    setNotifications((prev) =>
      prev.map((item) =>
        item._id === notificationId && !item.isRead
          ? { ...item, isRead: true, readAt: new Date().toISOString() }
          : item
      )
    );
    setUnreadCount((prev) => Math.max(0, prev - 1));

    try {
      const result = await notificationService.markAsRead(notificationId);
      if (typeof result?.unreadCount === "number") {
        setUnreadCount(result.unreadCount);
      }
    } catch {
      // Re-sync accurate state on failure
      fetchInitial();
    }
  }, [fetchInitial]);

  const markAllAsRead = useCallback(async () => {
    setNotifications((prev) =>
      prev.map((item) =>
        item.isRead
          ? item
          : { ...item, isRead: true, readAt: new Date().toISOString() }
      )
    );
    setUnreadCount(0);

    try {
      await notificationService.markAllAsRead();
    } catch {
      fetchInitial();
    }
  }, [fetchInitial]);

  useEffect(() => {
    if (!enabled) return;
    fetchInitial();
  }, [enabled, fetchInitial]);

  useEffect(() => {
    if (!enabled) return;

    const socket = getNotificationSocket();
    if (!socket) {
      setConnectionState("disconnected");
      return;
    }

    const handleConnect = () => {
      setConnectionState("connected");
      if (hasConnectedOnceRef.current) {
        // Recover any notifications missed while disconnected (single sync call)
        syncMissed();
      } else {
        hasConnectedOnceRef.current = true;
      }
    };

    const handleDisconnect = () => {
      setConnectionState("disconnected");
    };

    const handleConnectError = () => {
      setConnectionState("error");
    };

    const handleNotificationNew = (payload) => {
      const incoming = payload?.notification;
      if (!incoming?._id) return;

      setNotifications((prev) => mergeAndDedupeNotifications(prev, [incoming]));
      if (incoming.createdAt) {
        lastSyncTimestampRef.current = incoming.createdAt;
      }

      if (typeof payload?.unreadCount === "number") {
        setUnreadCount(payload.unreadCount);
      } else {
        setUnreadCount((prev) => prev + 1);
      }
    };

    const handleNotificationRead = (payload) => {
      const targetId = payload?.notificationId;
      if (targetId) {
        setNotifications((prev) =>
          prev.map((item) =>
            item._id === targetId
              ? { ...item, isRead: true, readAt: item.readAt || new Date().toISOString() }
              : item
          )
        );
      }
      if (typeof payload?.unreadCount === "number") {
        setUnreadCount(payload.unreadCount);
      }
    };

    const handleNotificationReadAll = () => {
      setNotifications((prev) =>
        prev.map((item) =>
          item.isRead
            ? item
            : { ...item, isRead: true, readAt: new Date().toISOString() }
        )
      );
      setUnreadCount(0);
    };

    if (socket.connected) {
      setConnectionState("connected");
      hasConnectedOnceRef.current = true;
    }

    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);
    socket.on("connect_error", handleConnectError);
    socket.on(SOCKET_EVENTS.NOTIFICATION_NEW, handleNotificationNew);
    socket.on(SOCKET_EVENTS.NOTIFICATION_READ, handleNotificationRead);
    socket.on(SOCKET_EVENTS.NOTIFICATION_READ_ALL, handleNotificationReadAll);

    return () => {
      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      socket.off("connect_error", handleConnectError);
      socket.off(SOCKET_EVENTS.NOTIFICATION_NEW, handleNotificationNew);
      socket.off(SOCKET_EVENTS.NOTIFICATION_READ, handleNotificationRead);
      socket.off(SOCKET_EVENTS.NOTIFICATION_READ_ALL, handleNotificationReadAll);
    };
  }, [enabled, syncMissed]);

  return {
    notifications,
    unreadCount,
    isLoading,
    isLoadingMore,
    hasMore,
    error,
    connectionState,
    loadMore,
    markAsRead,
    markAllAsRead,
    refresh: fetchInitial,
  };
}

export default useNotifications;

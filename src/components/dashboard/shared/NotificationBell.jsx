"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";
import {
  Bell,
  CheckCircle,
  Clock,
  CreditCard,
  Gift,
  Package,
  QrCode,
  Quote,
  XCircle,
} from "@/components/icons/dashboardIcons";
import { useNotifications } from "@/hooks/useNotifications";

const formatRelativeTime = (isoString) => {
  if (!isoString) return "";
  const diffMs = Date.now() - new Date(isoString).getTime();
  if (Number.isNaN(diffMs) || diffMs < 0) return "Just now";
  const seconds = Math.floor(diffMs / 1000);
  if (seconds < 60) return "Just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(isoString).toLocaleDateString();
};

const getNotificationIcon = (notification) => {
  const type = notification?.type || "";
  const entityType = notification?.entityType || "";

  if (type.includes("failed") || type.includes("rejected") || type.includes("canceled")) {
    return { Icon: XCircle, tone: "text-destructive bg-destructive/10" };
  }
  if (entityType === "gift" || type.includes("gift")) {
    return { Icon: Gift, tone: "text-pink-600 dark:text-pink-400 bg-pink-500/10" };
  }
  if (entityType === "tag" || type.includes("tag")) {
    return { Icon: QrCode, tone: "text-primary bg-primary/10" };
  }
  if (entityType === "quote" || type.includes("quote")) {
    return { Icon: Quote, tone: "text-violet-600 dark:text-violet-400 bg-violet-500/10" };
  }
  if (entityType === "subscription" || type.includes("subscription")) {
    return { Icon: CreditCard, tone: "text-amber-600 dark:text-amber-400 bg-amber-500/10" };
  }
  if (entityType === "order" || entityType === "payment" || type.includes("order") || type.includes("payment")) {
    return { Icon: Package, tone: "text-emerald-600 dark:text-emerald-400 bg-emerald-500/10" };
  }
  return { Icon: Bell, tone: "text-primary bg-primary/10" };
};

/**
 * Unified Real-Time Notification Bell for BOTH Admin & User Dashboards.
 * Backed by Socket.IO real-time events + MongoDB persistence (zero polling).
 */
export function NotificationBell({ isAdmin = false }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  const {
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
    refresh,
  } = useNotifications(true);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const handleItemClick = async (notification) => {
    if (!notification.isRead) {
      markAsRead(notification._id);
    }
    setOpen(false);
    if (notification.actionUrl) {
      router.push(notification.actionUrl);
    }
  };

  const badgeText = unreadCount > 99 ? "99+" : String(unreadCount);

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={
          unreadCount > 0
            ? `Notifications (${unreadCount} unread)`
            : "Notifications"
        }
        aria-expanded={open}
        aria-haspopup="menu"
        title={isAdmin ? "Admin Notifications" : "Notifications"}
        className="relative p-2 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/70 transition-colors cursor-pointer"
      >
        <Bell size={19} />
        {unreadCount > 0 && (
          <span
            aria-hidden="true"
            className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold flex items-center justify-center leading-none shadow-xs"
          >
            {badgeText}
          </span>
        )}
      </button>

      {open && (
        <div
          role="menu"
          className="fixed left-3 right-3 top-[68px] w-auto max-h-[calc(100dvh-84px)] sm:absolute sm:left-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-96 rounded-xl border border-border bg-popover text-popover-foreground shadow-xl z-50 overflow-hidden flex flex-col"
        >
          {/* Header */}
          <div className="px-4 py-3 border-b border-border flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <p className="text-sm font-semibold text-foreground truncate">
                Notifications
              </p>
              {unreadCount > 0 && (
                <span className="px-1.5 py-0.5 text-[11px] font-semibold rounded-full bg-primary/15 text-primary">
                  {unreadCount} new
                </span>
              )}
              <span
                title={
                  connectionState === "connected"
                    ? "Real-time connected"
                    : "Reconnecting..."
                }
                className={`h-2 w-2 rounded-full shrink-0 ${
                  connectionState === "connected"
                    ? "bg-emerald-500"
                    : "bg-amber-500"
                }`}
              />
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllAsRead}
                  className="text-xs font-medium text-primary hover:underline cursor-pointer px-1.5 py-1 rounded-md"
                >
                  Mark all read
                </button>
              )}
              <button
                type="button"
                onClick={refresh}
                aria-label="Refresh notifications"
                title="Refresh"
                className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/70 transition-colors cursor-pointer"
              >
                <RefreshCw size={14} className={isLoading ? "animate-spin" : ""} />
              </button>
            </div>
          </div>

          {/* Body */}
          <div className="flex-1 min-h-0 max-h-96 overflow-y-auto divide-y divide-border/60">
            {isLoading && notifications.length === 0 ? (
              <div className="px-4 py-8 text-center text-xs text-muted-foreground">
                Loading notifications...
              </div>
            ) : error && notifications.length === 0 ? (
              <div className="px-4 py-8 text-center space-y-2">
                <p className="text-xs text-destructive">{error}</p>
                <button
                  type="button"
                  onClick={refresh}
                  className="text-xs font-medium text-primary hover:underline cursor-pointer"
                >
                  Try again
                </button>
              </div>
            ) : notifications.length === 0 ? (
              <div className="px-4 py-8 text-center space-y-1.5">
                <div className="mx-auto w-9 h-9 rounded-full bg-muted flex items-center justify-center text-muted-foreground">
                  <CheckCircle size={18} />
                </div>
                <p className="text-sm font-medium text-foreground">
                  You&apos;re all caught up
                </p>
                <p className="text-xs text-muted-foreground">
                  New {isAdmin ? "order, gift, and system" : "order, gift, and quote"} updates will appear here in real time.
                </p>
              </div>
            ) : (
              notifications.map((item) => {
                const { Icon, tone } = getNotificationIcon(item);
                return (
                  <button
                    key={item._id}
                    type="button"
                    onClick={() => handleItemClick(item)}
                    className={`w-full text-left px-4 py-3 flex items-start gap-3 hover:bg-muted/60 transition-colors cursor-pointer ${
                      !item.isRead ? "bg-primary/[0.04]" : ""
                    }`}
                  >
                    <div
                      className={`mt-0.5 h-8 w-8 rounded-md flex items-center justify-center shrink-0 ${tone}`}
                    >
                      <Icon size={16} />
                    </div>
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-start justify-between gap-2">
                        <p
                          className={`text-xs leading-snug truncate ${
                            !item.isRead
                              ? "font-semibold text-foreground"
                              : "font-medium text-foreground/85"
                          }`}
                        >
                          {item.title}
                        </p>
                        {!item.isRead && (
                          <span
                            aria-label="Unread"
                            className="mt-1 h-2 w-2 rounded-full bg-primary shrink-0"
                          />
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                        {item.message}
                      </p>
                      <p className="text-[11px] text-muted-foreground/80 flex items-center gap-1 pt-0.5">
                        <Clock size={11} />
                        <span>{formatRelativeTime(item.createdAt)}</span>
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Footer / Load More */}
          {hasMore && (
            <div className="px-4 py-2.5 border-t border-border bg-muted/20 text-center">
              <button
                type="button"
                onClick={loadMore}
                disabled={isLoadingMore}
                className="text-xs font-medium text-primary hover:underline disabled:opacity-50 cursor-pointer"
              >
                {isLoadingMore ? "Loading..." : "Load more notifications"}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default NotificationBell;

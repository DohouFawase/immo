"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import {
  fetchNotifications,
  fetchUnreadNotificationCount,
  markAllNotificationsAsRead,
  markNotificationAsRead,
  type AppNotification,
} from "@/actions/notifications/notificationActions";
import { getEcho } from "@/lib/echo";
import { readCurrentUser } from "@/data/currentUser";
import type { AuthUser } from "@/actions/auth";

type NotificationContextValue = {
  notifications: AppNotification[];
  unreadCount: number;
  loading: boolean;
  error: string;
  markRead: (notification: AppNotification) => Promise<void>;
  markAllRead: () => Promise<void>;
};

const NotificationContext = createContext<NotificationContextValue | null>(null);

export function useNotifications(): NotificationContextValue {
  const context = useContext(NotificationContext);
  if (!context) throw new Error("useNotifications doit être utilisé dans NotificationProvider.");
  return context;
}

export default function NotificationProvider({ children }: { children: ReactNode }) {
  const userRef = useRef<AuthUser | null>(null);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const [items, unread] = await Promise.all([
        fetchNotifications(),
        fetchUnreadNotificationCount(),
      ]);
      setNotifications(items);
      setUnreadCount(unread);
      setError("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Les notifications n’ont pas pu être chargées.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const currentUser = readCurrentUser();
    userRef.current = currentUser;
    if (!currentUser) {
      return;
    }
    const initialRefresh = window.setTimeout(() => void refresh(), 0);
    const echo = getEcho();
    if (echo) {
      const channel = echo.channel(`notifications.${currentUser.id}`);
      channel.listen(".notification.created", (incoming: AppNotification) => {
        let wasAdded = false;
        setNotifications((current) => {
          if (current.some((item) => item.id === incoming.id)) return current;
          wasAdded = true;
          return [incoming, ...current];
        });
        if (wasAdded && !incoming.read_at) setUnreadCount((current) => current + 1);
      });
    }
    const interval = window.setInterval(() => void refresh(), 60_000);
    return () => {
      if (echo) echo.leave(`notifications.${currentUser.id}`);
      window.clearTimeout(initialRefresh);
      window.clearInterval(interval);
    };
  }, [refresh]);

  const markRead = useCallback(async (notification: AppNotification) => {
    const user = userRef.current;
    if (!user || notification.read_at) return;
    try {
      await markNotificationAsRead(notification.id);
      setUnreadCount((current) => Math.max(0, current - 1));
      setNotifications((current) => current.map((item) => item.id === notification.id
        ? { ...item, read_at: new Date().toISOString() }
        : item));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "La notification n’a pas pu être marquée comme lue.");
    }
  }, []);

  const markAllRead = useCallback(async () => {
    const user = userRef.current;
    if (!user) return;
    try {
      await markAllNotificationsAsRead();
      setUnreadCount(0);
      setNotifications((current) => current.map((item) => ({ ...item, read_at: item.read_at || new Date().toISOString() })));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Les notifications n’ont pas pu être marquées comme lues.");
    }
  }, []);

  const value = useMemo(() => ({
    notifications,
    unreadCount,
    loading,
    error,
    markRead,
    markAllRead,
  }), [notifications, unreadCount, loading, error, markRead, markAllRead]);

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
}

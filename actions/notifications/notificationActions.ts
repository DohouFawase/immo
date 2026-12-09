import apiClient from "@/lib/axios";
import { getApiErrorMessage } from "@/actions/apiErrors";

export type AppNotification = {
  id: string;
  type: string;
  data: { title: string; message: string; url?: string; category?: string };
  read_at: string | null;
  created_at: string;
};

export async function fetchNotifications(): Promise<AppNotification[]> {
  try {
    const response = await apiClient.get("/notifications");
    return (response.data?.data ?? []) as AppNotification[];
  } catch (error) {
    throw new Error(getApiErrorMessage(error));
  }
}

export async function fetchUnreadNotificationCount(): Promise<number> {
  try {
    const response = await apiClient.get("/notifications/unread-count");
    return Number(response.data?.count ?? 0);
  } catch (error) {
    throw new Error(getApiErrorMessage(error));
  }
}

export async function markNotificationAsRead(id: string): Promise<void> {
  try {
    await apiClient.post(`/notifications/${id}/read`);
  } catch (error) {
    throw new Error(getApiErrorMessage(error));
  }
}

export async function markAllNotificationsAsRead(): Promise<void> {
  try {
    await apiClient.post("/notifications/read-all");
  } catch (error) {
    throw new Error(getApiErrorMessage(error));
  }
}

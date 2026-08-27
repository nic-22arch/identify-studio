import type { Notification } from "../types/notification";
import { apiRequest } from "./client";

export async function listMyNotifications(token: string): Promise<Notification[]> {
  return apiRequest<Notification[]>("/notifications", { token });
}

export async function markRead(notificationId: string, token: string): Promise<Notification> {
  return apiRequest<Notification>(`/notifications/${notificationId}/read`, {
    method: "PATCH",
    token,
  });
}

export async function markAllRead(token: string): Promise<{ marked: number }> {
  return apiRequest<{ marked: number }>("/notifications/read-all", { method: "POST", token });
}

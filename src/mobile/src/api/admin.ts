import type { AdminDashboardSummary, AdminUserResponse } from "../types/admin";
import type { UserRole } from "../types/user";
import { apiRequest } from "./client";

export async function listUsers(token: string, role?: UserRole): Promise<AdminUserResponse[]> {
  const query = role ? `?role=${role}` : "";
  return apiRequest<AdminUserResponse[]>(`/admin/users${query}`, { token });
}

export async function createUser(
  body: { email: string; password: string; full_name: string; role: UserRole },
  token: string,
): Promise<AdminUserResponse> {
  return apiRequest<AdminUserResponse>("/admin/users", { method: "POST", body, token });
}

export async function updateUser(
  userId: string,
  body: { full_name?: string; role?: UserRole },
  token: string,
): Promise<AdminUserResponse> {
  return apiRequest<AdminUserResponse>(`/admin/users/${userId}`, { method: "PATCH", body, token });
}

export async function deactivateUser(userId: string, token: string): Promise<void> {
  await apiRequest<void>(`/admin/users/${userId}/deactivate`, { method: "POST", token });
}

export async function getAdminDashboard(token: string): Promise<AdminDashboardSummary> {
  return apiRequest<AdminDashboardSummary>("/admin/dashboard", { token });
}

export async function createParentLink(
  parentId: string,
  studentId: string,
  token: string,
): Promise<void> {
  await apiRequest<void>("/admin/parent-links", {
    method: "POST",
    body: { parent_id: parentId, student_id: studentId },
    token,
  });
}

export async function createMentorLink(
  mentorId: string,
  studentId: string,
  token: string,
): Promise<void> {
  await apiRequest<void>("/admin/mentor-links", {
    method: "POST",
    body: { mentor_id: mentorId, student_id: studentId },
    token,
  });
}

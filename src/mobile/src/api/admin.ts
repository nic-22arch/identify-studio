import type { AdminDashboardSummary, AdminUserResponse, MentorLink, ParentLink } from "../types/admin";
import type { DashboardResponse } from "../types/dashboard";
import type { SessionNote } from "../types/mentor";
import type { AssessmentResult, Pathway } from "../types/pathway";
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

export async function listParentLinks(token: string): Promise<ParentLink[]> {
  return apiRequest<ParentLink[]>("/admin/parent-links", { token });
}

export async function updateParentLink(
  linkId: string,
  studentId: string,
  token: string,
): Promise<ParentLink> {
  return apiRequest<ParentLink>(`/admin/parent-links/${linkId}`, {
    method: "PATCH",
    body: { student_id: studentId },
    token,
  });
}

export async function deleteParentLink(linkId: string, token: string): Promise<void> {
  await apiRequest<void>(`/admin/parent-links/${linkId}`, { method: "DELETE", token });
}

export async function listMentorLinks(token: string): Promise<MentorLink[]> {
  return apiRequest<MentorLink[]>("/admin/mentor-links", { token });
}

export async function updateMentorLink(
  linkId: string,
  studentId: string,
  token: string,
): Promise<MentorLink> {
  return apiRequest<MentorLink>(`/admin/mentor-links/${linkId}`, {
    method: "PATCH",
    body: { student_id: studentId },
    token,
  });
}

export async function deleteMentorLink(linkId: string, token: string): Promise<void> {
  await apiRequest<void>(`/admin/mentor-links/${linkId}`, { method: "DELETE", token });
}

export async function broadcastNotification(
  body: { message: string; user_id?: string; role?: UserRole },
  token: string,
): Promise<{ recipients_notified: number }> {
  return apiRequest<{ recipients_notified: number }>("/admin/notifications/broadcast", {
    method: "POST",
    body,
    token,
  });
}

export async function listSessionNotesAdmin(
  sessionId: string,
  token: string,
): Promise<SessionNote[]> {
  return apiRequest<SessionNote[]>(`/admin/sessions/${sessionId}/notes`, { token });
}

export async function getStudentDashboard(
  studentId: string,
  token: string,
): Promise<DashboardResponse> {
  return apiRequest<DashboardResponse>(`/admin/students/${studentId}/dashboard`, { token });
}

export async function overrideAssessmentResult(
  attemptId: string,
  body: {
    scores?: Partial<Record<Pathway, number>>;
    primary_pathway?: Pathway;
    secondary_strengths?: Pathway[];
  },
  token: string,
): Promise<AssessmentResult> {
  return apiRequest<AssessmentResult>(`/admin/assessment-results/${attemptId}`, {
    method: "PATCH",
    body,
    token,
  });
}

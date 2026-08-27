import type { DashboardResponse } from "../types/dashboard";
import type {
  ManagedStudent,
  MentorDashboardSummary,
  MentorSession,
  SessionNote,
} from "../types/mentor";
import type { QuizSubmission } from "../types/quiz";
import { apiRequest } from "./client";

export async function listMyStudents(token: string): Promise<ManagedStudent[]> {
  return apiRequest<ManagedStudent[]>("/mentor/students", { token });
}

export async function getStudentDashboard(
  studentId: string,
  token: string,
): Promise<DashboardResponse> {
  return apiRequest<DashboardResponse>(`/mentor/students/${studentId}/dashboard`, { token });
}

export async function getMentorDashboard(token: string): Promise<MentorDashboardSummary> {
  return apiRequest<MentorDashboardSummary>("/mentor/dashboard", { token });
}

export async function listSessions(token: string): Promise<MentorSession[]> {
  return apiRequest<MentorSession[]>("/mentor/sessions", { token });
}

export async function completeSession(sessionId: string, token: string): Promise<MentorSession> {
  return apiRequest<MentorSession>(`/mentor/sessions/${sessionId}/complete`, {
    method: "POST",
    token,
  });
}

export async function addSessionNote(
  sessionId: string,
  noteText: string,
  token: string,
): Promise<SessionNote> {
  return apiRequest<SessionNote>(`/mentor/sessions/${sessionId}/notes`, {
    method: "POST",
    body: { note_text: noteText },
    token,
  });
}

export async function listSessionNotes(sessionId: string, token: string): Promise<SessionNote[]> {
  return apiRequest<SessionNote[]>(`/mentor/sessions/${sessionId}/notes`, { token });
}

export async function listGradingQueue(
  token: string,
  status?: "submitted" | "graded",
): Promise<QuizSubmission[]> {
  const query = status ? `?status=${status}` : "";
  return apiRequest<QuizSubmission[]>(`/mentor/submissions${query}`, { token });
}

export async function gradeSubmission(
  submissionId: string,
  body: { score: number; feedback?: string },
  token: string,
): Promise<QuizSubmission> {
  return apiRequest<QuizSubmission>(`/mentor/submissions/${submissionId}/grade`, {
    method: "POST",
    body,
    token,
  });
}

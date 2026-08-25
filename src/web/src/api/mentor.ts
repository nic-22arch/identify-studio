import type {
  ManagedStudent,
  MentorDashboardSummary,
  MentorSession,
  QuizSubmission,
  SessionNote,
  StudentDashboard,
} from "../types/mentor";
import { apiRequest } from "./client";

export async function getMentorDashboard(token: string): Promise<MentorDashboardSummary> {
  return apiRequest<MentorDashboardSummary>("/mentor/dashboard", { token });
}

export async function listMyStudents(token: string): Promise<ManagedStudent[]> {
  return apiRequest<ManagedStudent[]>("/mentor/students", { token });
}

export async function getStudentDashboard(
  token: string,
  studentId: string,
): Promise<StudentDashboard> {
  return apiRequest<StudentDashboard>(`/mentor/students/${studentId}/dashboard`, { token });
}

export async function listMySessions(token: string): Promise<MentorSession[]> {
  return apiRequest<MentorSession[]>("/mentor/sessions", { token });
}

export async function completeSession(token: string, sessionId: string): Promise<MentorSession> {
  return apiRequest<MentorSession>(`/mentor/sessions/${sessionId}/complete`, {
    method: "POST",
    token,
  });
}

export async function addSessionNote(
  token: string,
  sessionId: string,
  noteText: string,
): Promise<SessionNote> {
  return apiRequest<SessionNote>(`/mentor/sessions/${sessionId}/notes`, {
    method: "POST",
    token,
    body: { note_text: noteText },
  });
}

export async function listGradingQueue(
  token: string,
  status?: string,
): Promise<QuizSubmission[]> {
  const query = status ? `?status=${encodeURIComponent(status)}` : "";
  return apiRequest<QuizSubmission[]>(`/mentor/submissions${query}`, { token });
}

export async function gradeSubmission(
  token: string,
  submissionId: string,
  body: { score: number; feedback?: string },
): Promise<QuizSubmission> {
  return apiRequest<QuizSubmission>(`/mentor/submissions/${submissionId}/grade`, {
    method: "POST",
    token,
    body,
  });
}

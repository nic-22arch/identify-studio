import type { DashboardResponse } from "../types/dashboard";
import type { QuizSubmission } from "../types/quiz";
import { apiRequest } from "./client";

export interface LinkedStudent {
  student_id: string;
  linked_at: string;
}

export async function listMyStudents(token: string): Promise<LinkedStudent[]> {
  return apiRequest<LinkedStudent[]>("/parent/students", { token });
}

export async function getStudentDashboard(
  studentId: string,
  token: string,
): Promise<DashboardResponse> {
  return apiRequest<DashboardResponse>(`/parent/students/${studentId}/dashboard`, { token });
}

export async function getStudentQuizGrades(
  studentId: string,
  token: string,
): Promise<QuizSubmission[]> {
  return apiRequest<QuizSubmission[]>(`/parent/students/${studentId}/quizzes`, { token });
}

export interface AssignedMentor {
  id: string;
  full_name: string | null;
  email: string | null;
}

export async function getAssignedMentor(
  studentId: string,
  token: string,
): Promise<AssignedMentor> {
  return apiRequest<AssignedMentor>(`/parent/students/${studentId}/mentor`, { token });
}

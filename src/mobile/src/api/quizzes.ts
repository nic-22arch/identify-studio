import type { Quiz, QuizSubmission } from "../types/quiz";
import { apiRequest } from "./client";

export async function listQuizzesForLesson(lessonId: string, token: string): Promise<Quiz[]> {
  return apiRequest<Quiz[]>(`/quizzes/lesson/${lessonId}`, { token });
}

export async function startAttempt(quizId: string, token: string): Promise<QuizSubmission> {
  return apiRequest<QuizSubmission>(`/quizzes/${quizId}/attempts`, { method: "POST", token });
}

export async function submitAttempt(
  submissionId: string,
  answers: Record<string, string>,
  token: string,
): Promise<QuizSubmission> {
  return apiRequest<QuizSubmission>(`/quizzes/attempts/${submissionId}/submit`, {
    method: "PATCH",
    body: { answers },
    token,
  });
}

export async function listMySubmissions(token: string): Promise<QuizSubmission[]> {
  return apiRequest<QuizSubmission[]>("/quizzes/submissions/me", { token });
}

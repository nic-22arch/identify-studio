import type { Quiz, QuizSubmission } from "../types/quiz";
import { apiRequest } from "./client";

export async function listQuizzesForLesson(lessonId: string, token: string): Promise<Quiz[]> {
  return apiRequest<Quiz[]>(`/quizzes/lesson/${lessonId}`, { token });
}

export async function submitQuiz(
  quizId: string,
  answers: Record<string, string>,
  token: string,
): Promise<QuizSubmission> {
  return apiRequest<QuizSubmission>(`/quizzes/${quizId}/submissions`, {
    method: "POST",
    body: { answers },
    token,
  });
}

export async function listMySubmissions(token: string): Promise<QuizSubmission[]> {
  return apiRequest<QuizSubmission[]>("/quizzes/submissions/me", { token });
}

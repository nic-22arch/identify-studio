import type { AssessmentResult } from "../types/pathway";
import type { AnswerSubmission, CurrentAttempt, Question } from "../types/assessment";
import { ApiError, apiRequest } from "./client";

export async function getMyLatestResult(token: string): Promise<AssessmentResult | null> {
  return apiRequest<AssessmentResult | null>("/assessments/latest-result", { token });
}

export async function getQuestions(): Promise<Question[]> {
  return apiRequest<Question[]>("/assessments/questions");
}

export async function startAttempt(token: string): Promise<{ id: string }> {
  return apiRequest<{ id: string }>("/assessments", { method: "POST", token });
}

export async function getCurrentAttempt(token: string): Promise<CurrentAttempt | null> {
  try {
    return await apiRequest<CurrentAttempt>("/assessments/current", { token });
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return null;
    }
    throw error;
  }
}

export async function submitAnswers(
  attemptId: string,
  answers: AnswerSubmission[],
  token: string,
): Promise<void> {
  await apiRequest<void>(`/assessments/${attemptId}/answers`, {
    method: "POST",
    body: { answers },
    token,
  });
}

export async function finalizeAttempt(attemptId: string, token: string): Promise<AssessmentResult> {
  return apiRequest<AssessmentResult>(`/assessments/${attemptId}/submit`, {
    method: "POST",
    token,
  });
}

export async function getResult(attemptId: string, token: string): Promise<AssessmentResult> {
  return apiRequest<AssessmentResult>(`/assessments/${attemptId}/result`, { token });
}

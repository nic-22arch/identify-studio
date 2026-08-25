import { ApiError, apiRequest } from "./client";
import type {
  SHSAnswerSubmission,
  SHSAssessmentResult,
  SHSCurrentAttempt,
  SHSQuestion,
} from "../types/shsAssessment";

export async function getQuestions(): Promise<SHSQuestion[]> {
  return apiRequest<SHSQuestion[]>("/shs-assessment/questions");
}

export async function startAttempt(token: string): Promise<{ id: string }> {
  return apiRequest<{ id: string }>("/shs-assessment", { method: "POST", token });
}

export async function getCurrentAttempt(token: string): Promise<SHSCurrentAttempt | null> {
  try {
    return await apiRequest<SHSCurrentAttempt>("/shs-assessment/current", { token });
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return null;
    }
    throw error;
  }
}

export async function getMyLatestResult(token: string): Promise<SHSAssessmentResult | null> {
  return apiRequest<SHSAssessmentResult | null>("/shs-assessment/latest-result", { token });
}

export async function submitAnswers(
  attemptId: string,
  answers: SHSAnswerSubmission[],
  token: string,
): Promise<void> {
  await apiRequest<void>(`/shs-assessment/${attemptId}/answers`, {
    method: "POST",
    body: { answers },
    token,
  });
}

export async function finalizeAttempt(
  attemptId: string,
  token: string,
): Promise<SHSAssessmentResult> {
  return apiRequest<SHSAssessmentResult>(`/shs-assessment/${attemptId}/submit`, {
    method: "POST",
    token,
  });
}

export async function getResult(attemptId: string, token: string): Promise<SHSAssessmentResult> {
  return apiRequest<SHSAssessmentResult>(`/shs-assessment/${attemptId}/result`, { token });
}

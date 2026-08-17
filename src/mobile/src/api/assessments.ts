import type { AssessmentResult } from "../types/pathway";
import type { AnswerSubmission, CurrentAttempt, Question } from "../types/assessment";
import { ApiError, apiRequest } from "./client";

/**
 * MOCK — backend gap: there is no "get my latest assessment attempt" endpoint,
 * only GET /assessments/{attempt_id}/result, which needs an attempt id. The Home/
 * Progress screens use this until the backend exposes a "latest result" lookup;
 * the real question-by-question flow below (getQuestions/startAttempt/etc.) is
 * unrelated and already calls the real API.
 */
const HAS_COMPLETED_ASSESSMENT = true;

const MOCK_RESULT: AssessmentResult = {
  attempt_id: "mock-attempt-1",
  primary_pathway: "academia",
  secondary_strengths: ["smet"],
  scores: [
    { pathway: "academia", percentage: 82 },
    { pathway: "smet", percentage: 68 },
    { pathway: "creative_art", percentage: 41 },
    { pathway: "music_and_movement", percentage: 35 },
  ],
};

export async function getMyLatestResult(): Promise<AssessmentResult | null> {
  await new Promise((resolve) => setTimeout(resolve, 300));
  return HAS_COMPLETED_ASSESSMENT ? MOCK_RESULT : null;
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

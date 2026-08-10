import type { AssessmentResult } from "../types/pathway";

/**
 * MOCK — backend gap: there is no "get my latest assessment attempt" endpoint,
 * only GET /assessments/{attempt_id}/result, which needs an attempt id the app
 * has no way to obtain without an assessment-taking flow (out of scope for this
 * build pass). Flip HAS_COMPLETED_ASSESSMENT to see the Home screen's empty
 * state. Swap this function for a real call once the backend exposes a
 * "current attempt" lookup.
 */
const HAS_COMPLETED_ASSESSMENT = true;

const MOCK_RESULT: AssessmentResult = {
  attempt_id: "mock-attempt-1",
  primary_pathway: "academic_excellence",
  secondary_strengths: ["smet"],
  scores: [
    { pathway: "academic_excellence", percentage: 82 },
    { pathway: "smet", percentage: 68 },
    { pathway: "music_creative_arts", percentage: 41 },
    { pathway: "movement", percentage: 35 },
  ],
};

export async function getMyLatestResult(): Promise<AssessmentResult | null> {
  await new Promise((resolve) => setTimeout(resolve, 300));
  return HAS_COMPLETED_ASSESSMENT ? MOCK_RESULT : null;
}

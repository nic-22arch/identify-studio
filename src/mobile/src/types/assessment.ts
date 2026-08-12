import type { Pathway } from "./pathway";

/** Mirrors app.models.assessment.QuestionType (src/backend). */
export type QuestionType = "likert" | "multiple_choice";

/** Mirrors app.models.assessment.QuestionOption (src/backend). */
export interface QuestionOption {
  id: string;
  label: string;
  pathway_weights: Partial<Record<Pathway, number>>;
}

/** Mirrors app.models.assessment.Question (src/backend). */
export interface Question {
  id: string;
  text: string;
  question_type: QuestionType;
  pathway_weights: Partial<Record<Pathway, number>>;
  options: QuestionOption[] | null;
}

/** Mirrors app.models.assessment.AnswerSubmission (src/backend). */
export interface AnswerSubmission {
  question_id: string;
  response_value?: number | null;
  selected_option_id?: string | null;
}

/** Mirrors app.models.assessment.SavedAnswer (src/backend). */
export interface SavedAnswer {
  question_id: string;
  response_value: number | null;
  selected_option_id: string | null;
}

/** Mirrors app.models.assessment.CurrentAttempt (src/backend). */
export interface CurrentAttempt {
  attempt_id: string;
  started_at: string;
  answers: SavedAnswer[];
}

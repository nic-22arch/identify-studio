/** Mirrors app.models.quiz.QuizQuestionOption (src/backend). */
export interface QuizQuestionOption {
  id: string;
  label: string;
}

/** Mirrors app.models.quiz.QuizQuestion (src/backend). */
export interface QuizQuestion {
  id: string;
  prompt: string;
  question_type: "short_answer" | "multiple_choice";
  options: QuizQuestionOption[] | null;
}

/** Mirrors app.models.quiz.Quiz (src/backend). */
export interface Quiz {
  id: string;
  lesson_id: string;
  title: string;
  instructions: string | null;
  questions: QuizQuestion[];
  max_attempts: number | null;
  time_limit_minutes: number | null;
  created_at: string;
}

/** Mirrors app.models.quiz.SubmissionStatus (src/backend). */
export type SubmissionStatus = "in_progress" | "submitted" | "graded" | "expired";

/** Mirrors app.models.quiz.QuizSubmission (src/backend). */
export interface QuizSubmission {
  id: string;
  quiz_id: string;
  student_id: string;
  attempt_number: number;
  answers: Record<string, string>;
  status: SubmissionStatus;
  score: number | null;
  feedback: string | null;
  graded_by: string | null;
  started_at: string | null;
  deadline_at: string | null;
  submitted_at: string;
  graded_at: string | null;
}

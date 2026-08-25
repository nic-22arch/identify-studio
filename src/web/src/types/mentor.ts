export interface AuthUser {
  id: string;
  email?: string;
  user_metadata?: {
    full_name?: string;
    role?: string;
  };
  [key: string]: unknown;
}

export interface ManagedStudent {
  student_id: string;
  linked_at: string;
}

export type SessionStatus = "scheduled" | "completed" | "cancelled";

export interface MentorSession {
  id: string;
  mentor_id: string;
  student_id: string;
  scheduled_at: string;
  venue: string | null;
  duration_minutes: number;
  status: SessionStatus;
}

export interface SessionNote {
  id: string;
  session_id: string;
  mentor_id: string;
  note_text: string;
  created_at: string;
}

export interface MentorDashboardSummary {
  managed_student_count: number;
  pending_grading_count: number;
  upcoming_session_count: number;
}

export type SubmissionStatus = "submitted" | "graded";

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
  submitted_at: string;
  graded_at: string | null;
}

export interface PathwayScore {
  pathway: string;
  percentage: number;
}

export interface AssessmentResult {
  attempt_id: string;
  scores: PathwayScore[];
  primary_pathway: string;
  secondary_strengths: string[];
}

export type ModuleStatus = "not_started" | "in_progress" | "completed";

export interface EnrollmentLesson {
  id: string;
  enrollment_module_id: string;
  lesson_id: string;
  title: string;
  status: ModuleStatus;
}

export interface EnrollmentModule {
  id: string;
  module_name: string;
  module_type: "pathway" | "mandatory";
  status: ModuleStatus;
  lessons: EnrollmentLesson[];
}

export interface Enrollment {
  id: string;
  primary_pathway: string;
  enrolled_at: string;
  modules: EnrollmentModule[];
}

export interface StudentDashboard {
  result: AssessmentResult;
  enrollment: Enrollment;
  progress_percentage: number;
}

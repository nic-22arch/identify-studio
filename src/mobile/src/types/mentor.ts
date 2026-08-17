/** Mirrors app.models.mentor.SessionStatus (src/backend). */
export type SessionStatus = "scheduled" | "completed" | "cancelled";

/** Mirrors app.models.mentor.MentorSession (src/backend). */
export interface MentorSession {
  id: string;
  mentor_id: string;
  student_id: string;
  scheduled_at: string;
  venue: string | null;
  status: SessionStatus;
}

/** Mirrors app.models.mentor.SessionNote (src/backend). */
export interface SessionNote {
  id: string;
  session_id: string;
  mentor_id: string;
  note_text: string;
  created_at: string;
}

/** Mirrors app.models.mentor.ManagedStudent (src/backend). */
export interface ManagedStudent {
  student_id: string;
  linked_at: string;
}

/** Mirrors app.models.mentor.MentorDashboardSummary (src/backend). */
export interface MentorDashboardSummary {
  managed_student_count: number;
  pending_grading_count: number;
  upcoming_session_count: number;
}

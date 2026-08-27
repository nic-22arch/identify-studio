import type { UserRole } from "./user";

/** Mirrors app.models.admin.AdminUserResponse (src/backend). */
export interface AdminUserResponse {
  id: string;
  email: string;
  full_name: string | null;
  role: UserRole | null;
}

/** Mirrors app.models.admin.AdminDashboardSummary (src/backend). */
export interface AdminDashboardSummary {
  user_counts_by_role: Record<string, number>;
  total_sessions: number;
  upcoming_sessions: number;
  pending_quiz_grading: number;
  recent_signups: AdminUserResponse[];
}

/** Mirrors app.models.parent.ParentLink (src/backend). */
export interface ParentLink {
  id: string;
  parent_id: string;
  student_id: string;
  created_at: string;
}

/** Mirrors app.models.mentor.MentorLink (src/backend). */
export interface MentorLink {
  id: string;
  mentor_id: string;
  student_id: string;
  created_at: string;
}

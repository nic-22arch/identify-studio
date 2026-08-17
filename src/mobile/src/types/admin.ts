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

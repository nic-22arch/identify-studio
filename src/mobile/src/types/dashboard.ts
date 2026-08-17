import type { AssessmentResult } from "./pathway";

/** Mirrors app.models.dashboard.ModuleStatus (src/backend). */
export type ModuleStatus = "not_started" | "in_progress" | "completed";

/** Mirrors app.models.dashboard.ModuleType (src/backend). */
export type ModuleType = "pathway" | "mandatory";

/** Mirrors app.models.dashboard.EnrollmentLesson (src/backend). */
export interface EnrollmentLesson {
  id: string;
  enrollment_module_id: string;
  lesson_id: string;
  title: string;
  status: ModuleStatus;
}

/** Mirrors app.models.dashboard.EnrollmentModule (src/backend). */
export interface EnrollmentModule {
  id: string;
  module_name: string;
  module_type: ModuleType;
  status: ModuleStatus;
  lessons: EnrollmentLesson[];
}

/** Mirrors app.models.dashboard.Enrollment (src/backend). */
export interface Enrollment {
  id: string;
  primary_pathway: string;
  enrolled_at: string;
  modules: EnrollmentModule[];
}

/** Mirrors app.models.dashboard.DashboardResponse (src/backend). */
export interface DashboardResponse {
  result: AssessmentResult;
  enrollment: Enrollment;
  progress_percentage: number;
}

import type { Pathway } from "./pathway";

/** Mirrors app.models.dashboard.ModuleType (src/backend). */
export type ModuleTypeValue = "pathway" | "mandatory";

/** Mirrors app.models.program_module.ProgramModule (src/backend). */
export interface ProgramModule {
  id: string;
  pathway: Pathway | null;
  module_name: string;
  module_type: ModuleTypeValue;
}

/** Mirrors app.models.program_module.Lesson (src/backend). */
export interface Lesson {
  id: string;
  module_id: string;
  title: string;
  content_url: string | null;
  order_index: number;
}

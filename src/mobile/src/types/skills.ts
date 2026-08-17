import type { Pathway } from "./pathway";

/** Mirrors app.models.skill.SkillType (src/backend) — string values must match exactly. */
export type SkillType = "hard" | "soft";

/** Mirrors app.models.skill.Skill (src/backend). */
export interface Skill {
  id: string;
  pathway: Pathway | null;
  skill_type: SkillType | null;
  skill_name: string;
  order_index: number;
}

/** Mirrors app.models.skill.SkillsDevelopmentResponse (src/backend). */
export interface SkillsDevelopmentResponse {
  core_skills: Skill[];
  hard_skills: Skill[];
  soft_skills: Skill[];
}

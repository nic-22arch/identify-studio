import type { Pathway } from "../types/pathway";
import type { SkillsDevelopmentResponse } from "../types/skills";
import { apiRequest } from "./client";

export async function getSkillsForPathway(pathway: Pathway): Promise<SkillsDevelopmentResponse> {
  return apiRequest<SkillsDevelopmentResponse>(`/skills/${pathway}`);
}

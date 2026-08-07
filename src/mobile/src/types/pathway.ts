import { pathwayColors } from "../theme/tokens";

/** Mirrors app.models.assessment.Pathway (src/backend) — string values must match exactly. */
export type Pathway =
  | "smet"
  | "music_creative_arts"
  | "movement"
  | "academic_excellence";

export const PATHWAYS: Pathway[] = [
  "smet",
  "music_creative_arts",
  "movement",
  "academic_excellence",
];

export const PATHWAY_META: Record<Pathway, { label: string; color: string }> = {
  smet: { label: "SMET", color: pathwayColors.smet },
  music_creative_arts: {
    label: "Music & Creative Arts",
    color: pathwayColors.music_creative_arts,
  },
  movement: { label: "Movement", color: pathwayColors.movement },
  academic_excellence: {
    label: "Academic Excellence",
    color: pathwayColors.academic_excellence,
  },
};

export interface PathwayScore {
  pathway: Pathway;
  percentage: number;
}

/** Mirrors app.models.assessment.AssessmentResult (src/backend). */
export interface AssessmentResult {
  attempt_id: string;
  scores: PathwayScore[];
  primary_pathway: Pathway;
  secondary_strengths: Pathway[];
}

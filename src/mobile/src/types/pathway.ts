import { pathwayColors } from "../theme/tokens";

/** Mirrors app.models.assessment.Pathway (src/backend) — string values must match exactly. */
export type Pathway = "smet" | "music_and_movement" | "academia" | "creative_art";

export const PATHWAYS: Pathway[] = ["smet", "music_and_movement", "academia", "creative_art"];

export const PATHWAY_META: Record<Pathway, { label: string; color: string }> = {
  smet: { label: "SMET", color: pathwayColors.smet },
  music_and_movement: {
    label: "Music and Movement",
    color: pathwayColors.music_and_movement,
  },
  academia: { label: "Academia", color: pathwayColors.academia },
  creative_art: {
    label: "Creative Art",
    color: pathwayColors.creative_art,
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

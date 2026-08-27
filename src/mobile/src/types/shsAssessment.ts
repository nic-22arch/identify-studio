import { shsTrackColors } from "../theme/tokens";

/** Mirrors app.models.shs_assessment.SHSTrack (src/backend). */
export type SHSTrack =
  | "investigator"
  | "thinker"
  | "entrepreneur"
  | "builder"
  | "practical_creator"
  | "artist";

export const SHS_TRACKS: SHSTrack[] = [
  "investigator",
  "thinker",
  "entrepreneur",
  "builder",
  "practical_creator",
  "artist",
];

export const SHS_TRACK_META: Record<SHSTrack, { label: string; description: string; color: string }> = {
  investigator: {
    label: "The Investigator",
    description: "Investigate a scientific question, collect data and present your findings.",
    color: shsTrackColors.investigator,
  },
  thinker: {
    label: "The Thinker",
    description: "Research a social issue, debate different viewpoints and write a detailed report.",
    color: shsTrackColors.thinker,
  },
  entrepreneur: {
    label: "The Entrepreneur",
    description: "Create a product, develop a business plan, manage money and try to make a profit.",
    color: shsTrackColors.entrepreneur,
  },
  builder: {
    label: "The Builder",
    description: "Design, build, repair or improve a useful physical object.",
    color: shsTrackColors.builder,
  },
  practical_creator: {
    label: "The Practical Creator",
    description:
      "Plan meals, explore nutrition, create clothing/textile products and solve practical household problems.",
    color: shsTrackColors.practical_creator,
  },
  artist: {
    label: "The Artist",
    description: "Develop an original visual concept and turn it into artwork, design or a creative project.",
    color: shsTrackColors.artist,
  },
};

/** Mirrors app.models.shs_assessment.SHSQuestionType (src/backend). */
export type SHSQuestionType = "likert" | "multiple_choice";

/** Mirrors app.models.shs_assessment.SHSQuestionOption (src/backend). */
export interface SHSQuestionOption {
  id: string;
  label: string;
  track_weights: Partial<Record<SHSTrack, number>>;
}

/** Mirrors app.models.shs_assessment.SHSQuestion (src/backend). */
export interface SHSQuestion {
  id: string;
  text: string;
  question_type: SHSQuestionType;
  track_weights: Partial<Record<SHSTrack, number>>;
  options: SHSQuestionOption[] | null;
}

/** Mirrors app.models.shs_assessment.SHSAnswerSubmission (src/backend). */
export interface SHSAnswerSubmission {
  question_id: string;
  response_value?: number | null;
  selected_option_id?: string | null;
}

/** Mirrors app.models.shs_assessment.SHSSavedAnswer (src/backend). */
export interface SHSSavedAnswer {
  question_id: string;
  response_value: number | null;
  selected_option_id: string | null;
}

/** Mirrors app.models.shs_assessment.SHSCurrentAttempt (src/backend). */
export interface SHSCurrentAttempt {
  attempt_id: string;
  started_at: string;
  answers: SHSSavedAnswer[];
}

export interface SHSTrackScore {
  track: SHSTrack;
  percentage: number;
}

/** Mirrors app.models.shs_assessment.SHSAssessmentResult (src/backend). */
export interface SHSAssessmentResult {
  attempt_id: string;
  scores: SHSTrackScore[];
  primary_track: SHSTrack;
  secondary_strengths: SHSTrack[];
}

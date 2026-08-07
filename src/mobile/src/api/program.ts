import type { Ionicons } from "@expo/vector-icons";

import { colors } from "../theme/tokens";

export type ProgramItemType = "digital_lesson" | "live_coaching" | "physical_class";

/** Chronological session status — drives the Progress timeline's status dot. */
export type ProgramItemStatus = "completed" | "upcoming" | "missed";

export interface ProgramItem {
  id: string;
  title: string;
  type: ProgramItemType;
  nextDate: string;
  /** MOCK — no session-status field on the backend yet; defaults to "upcoming" when absent. */
  status?: ProgramItemStatus;
  /** MOCK — gated-content flag; no enrollment/entitlement check on the backend yet. */
  locked?: boolean;
}

export const PROGRAM_TYPE_LABEL: Record<ProgramItemType, string> = {
  digital_lesson: "Digital Lesson",
  live_coaching: "Live Coaching",
  physical_class: "Physical Class",
};

export const PROGRAM_ICON: Record<ProgramItemType, keyof typeof Ionicons.glyphMap> = {
  digital_lesson: "laptop-outline",
  live_coaching: "people-outline",
  physical_class: "basketball-outline",
};

export const PROGRAM_ACCENT: Record<ProgramItemType, string> = {
  digital_lesson: colors.navy,
  live_coaching: colors.gold,
  physical_class: colors.mint,
};

/** Session status → color, matching the Progress timeline's dot colors so status means the same thing everywhere it appears. */
export const PROGRAM_STATUS_COLOR: Record<ProgramItemStatus, string> = {
  completed: colors.mint,
  upcoming: colors.navy,
  missed: colors.textMuted,
};

/**
 * MOCK — enrollment/program endpoints don't exist on the backend yet. Typed
 * so the swap to a real GET /enrollments (or similar) endpoint is a one-line
 * change once it ships.
 */
const MOCK_PROGRAM: ProgramItem[] = [
  {
    id: "prog-1",
    title: "Foundations of Algebraic Thinking",
    type: "digital_lesson",
    nextDate: "Mon, 3 Aug",
    status: "completed",
  },
  {
    id: "prog-2",
    title: "1:1 Mentor Check-in — Ms. Adjei",
    type: "live_coaching",
    nextDate: "Wed, 5 Aug",
    status: "completed",
  },
  {
    id: "prog-3",
    title: "Weekend STEM Lab",
    type: "physical_class",
    nextDate: "Sat, 8 Aug",
    status: "missed",
  },
  {
    id: "prog-4",
    title: "1:1 Mentor Check-in — Ms. Adjei",
    type: "live_coaching",
    nextDate: "Wed, 12 Aug",
    status: "upcoming",
  },
  {
    id: "prog-5",
    title: "Weekend STEM Lab",
    type: "physical_class",
    nextDate: "Sat, 15 Aug",
    status: "upcoming",
    locked: true,
  },
];

export async function getMyProgram(): Promise<ProgramItem[]> {
  await new Promise((resolve) => setTimeout(resolve, 300));
  return MOCK_PROGRAM;
}

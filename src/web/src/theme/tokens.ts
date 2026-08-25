/**
 * Brand tokens for the Identify Studio Engine mentor web dashboard.
 * Mirrors src/mobile/src/theme/tokens.ts so the web and mobile clients
 * share one visual identity (navy/gold/mint, flat light-first palette).
 */

export const colors = {
  background: "#f4f6fb",
  surface: "#ffffff",

  navy: "#0b1550",
  navyDeep: "#070d38",

  gold: "#bf9002",
  mint: "#34d399",
  mintSoft: "#d9f7e8",
  goldSoft: "#faf1dc",
  coral: "#e2574c",
  coralSoft: "#fbe4e2",
  navySoft: "#e6e9f7",

  textPrimary: "#0f1222",
  textSecondary: "#64748b",
  textMuted: "#94a3b8",
  textInverse: "#ffffff",

  border: "#e2e6f0",
} as const;

export const statusColors = {
  submitted: colors.gold,
  graded: colors.mint,
  scheduled: colors.gold,
  completed: colors.mint,
  cancelled: colors.coral,
} as const;

export const pathwayLabels: Record<string, string> = {
  smet: "SMET",
  music_and_movement: "Music and Movement",
  academia: "Academia",
  creative_art: "Creative Art",
};

export const pathwayColors: Record<string, string> = {
  smet: "#3d7fff",
  music_and_movement: "#34d399",
  academia: "#d9a441",
  creative_art: "#ec4899",
};

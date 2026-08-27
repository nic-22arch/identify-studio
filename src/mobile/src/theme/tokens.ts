/**
 * Brand tokens for the Identify Studio Engine mobile app.
 * Flat, light-first palette (no gradients) matching the approved product
 * mockups: white surfaces, solid navy for primary actions and stat cards,
 * gold for links, mint for success/secondary accents.
 */

export const colors = {
  background: "#ffffff",
  backgroundAlt: "#f4f6fb",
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
  inputFill: "#ffffff",
  trackFill: "#e7eaf3",
  chipFill: "#eef0f7",

  danger: "#e2574c",
} as const;

export const radii = {
  sm: 12,
  md: 16,
  lg: 22,
  pill: 999,
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
} as const;

export const pathwayColors = {
  smet: "#3d7fff",
  music_and_movement: "#34d399",
  academia: "#d9a441",
  creative_art: "#ec4899",
} as const;

// SHS Course Pathway assessment (#75) — a separate diagnostic with its own six
// tracks, so its own color set rather than overloading pathwayColors above.
export const shsTrackColors = {
  investigator: "#3d7fff",
  thinker: "#d9a441",
  entrepreneur: "#f97316",
  builder: "#64748b",
  practical_creator: "#14b8a6",
  artist: "#ec4899",
} as const;

// One color per status, reused for quiz-grading state (student grade history,
// mentor grading queue) and session status — same "one color per category"
// pattern as pathwayColors above.
export const statusColors = {
  submitted: colors.gold,
  graded: colors.mint,
  scheduled: colors.gold,
  completed: colors.mint,
  cancelled: colors.coral,
  in_progress: colors.gold,
  expired: colors.coral,
} as const;

export const shadows = {
  card: {
    shadowColor: "#0b1550",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 4,
  },
  button: {
    shadowColor: "#0b1550",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.22,
    shadowRadius: 14,
    elevation: 6,
  },
  // Reserved for the single most important element per screen (pathway-reveal
  // card, splash mark) — stronger than `card`/`button`, would look heavy if
  // used everywhere.
  hero: {
    shadowColor: "#0b1550",
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.28,
    shadowRadius: 28,
    elevation: 10,
  },
} as const;

// Sparingly used — only on hero moments (splash, pathway-reveal, success
// screens), never on ordinary cards.
export const gradients = {
  navyDepth: [colors.navy, colors.navyDeep] as const,
  goldShine: ["#f0c675", colors.gold] as const,
} as const;

// Headline font family names, keyed to the weights loaded via
// @expo-google-fonts/manrope in app/_layout.tsx. Body copy stays on the
// system font (see design.md §8) so these are only referenced by `typography`
// below, never used directly for body/input text.
export const fonts = {
  headlineBold: "Manrope_700Bold",
  headlineExtraBold: "Manrope_800ExtraBold",
} as const;

export const typography = {
  display: {
    fontFamily: fonts.headlineExtraBold,
    fontSize: 40,
    fontWeight: "800",
  },
  h1: {
    fontFamily: fonts.headlineBold,
    fontSize: 28,
    fontWeight: "700",
  },
  h2: {
    fontFamily: fonts.headlineBold,
    fontSize: 20,
    fontWeight: "700",
  },
  body: {
    fontSize: 15,
    fontWeight: "400",
  },
  caption: {
    fontSize: 12,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  small: {
    fontSize: 12,
    fontWeight: "500",
  },
} as const;

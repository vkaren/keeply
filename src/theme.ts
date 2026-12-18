export const colors = {
  canvas: "#F8F3E7",
  surface: "#FFFDF8",
  ink: "#17352D",
  muted: "#617066",
  line: "#C9D0C5",
  accent: "#F36A1D",
  accentStrong: "#B7430A",
  accentSoft: "#FFE5A5",
  greenSoft: "#B9E4D0",
  blueSoft: "#B7CBE8",
  yellowSoft: "#FFE59A",
  danger: "#A43D36",
  white: "#FFFFFF",
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const radii = {
  sm: 8,
  md: 12,
  lg: 18,
  pill: 999,
} as const;

export const typography = {
  display: {
    fontSize: 32,
    fontWeight: "800" as const,
    lineHeight: 38,
  },
  heading: {
    fontSize: 22,
    fontWeight: "800" as const,
    lineHeight: 28,
  },
  body: {
    fontSize: 16,
    fontWeight: "400" as const,
    lineHeight: 24,
  },
  label: {
    fontSize: 14,
    fontWeight: "700" as const,
    letterSpacing: 0.7,
    lineHeight: 18,
  },
  caption: {
    fontSize: 13,
    fontWeight: "500" as const,
    lineHeight: 18,
  },
} as const;

export const shadows = {
  card: {
    shadowColor: colors.ink,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 2,
  },
} as const;

export const layout = {
  maxContentWidth: 600,
} as const;

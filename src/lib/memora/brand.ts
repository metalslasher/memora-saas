/**
 * Brand values for places CSS variables cannot reach: generated images (icons,
 * link preview), the web app manifest, the viewport colour. They must equal the
 * tokens in app/globals.css — brand.test.ts checks it.
 */
export const brand = {
  ink: "#06080c",
  text: "#edf2f9",
  text2: "#b9c4d2",
  accent: "#3ee0bf",
  amber: "#f6b54f",
  violet: "#a99cff",
  coral: "#ff8a78",
} as const;

/** The logo: a mint tile with an ink "M" under a dot, drawn on a 32×32 grid. */
export const logo = {
  tile: brand.accent,
  glyph: brand.ink,
  /** Tile corner radius as a share of its side (the PWA icon uses the same). */
  radius: 0.22,
  path: "M9 22.5V11.9c0-.9 1.1-1.4 1.8-.7L16 16.7l5.2-5.5c.7-.7 1.8-.2 1.8.7v10.6",
  strokeWidth: 2.7,
  dot: { cx: 16, cy: 8.3, r: 1.8 },
} as const;

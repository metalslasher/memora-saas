import { ImageResponse } from "next/og";
import { logo } from "./brand";

/**
 * The app icon as a PNG at any size. "maskable" fills the whole square and keeps
 * the glyph inside the central safe zone (Android crops it to its own shape);
 * the regular icon is a rounded square on transparency.
 */
export function appIconResponse(size: number, variant: "any" | "maskable" | "apple") {
  const glyph = Math.round(size * (variant === "maskable" ? 0.5 : 0.66));
  const radius = variant === "any" ? Math.round(size * logo.radius) : 0;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: radius,
          background: logo.tile,
        }}
      >
        <svg width={glyph} height={glyph} viewBox="0 0 32 32">
          <path
            d={logo.path}
            fill="none"
            stroke={logo.glyph}
            strokeWidth={logo.strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx={logo.dot.cx} cy={logo.dot.cy} r={logo.dot.r} fill={logo.glyph} />
        </svg>
      </div>
    ),
    { width: size, height: size },
  );
}

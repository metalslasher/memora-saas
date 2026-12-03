import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { brand, logo } from "@/lib/memora/brand";

// Link preview for the landing (Telegram, Facebook, etc.). Rendered once at build,
// with fonts from the repo (assets/fonts) so the build never depends on the network.
export const alt = "Memora — слова, які ти скажеш, а не лише впізнаєш";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const title = "Слова, які ти скажеш, а не лише впізнаєш";
const subtitle = "Тренажер англійських слів на десять хвилин на день";
const back = [brand.amber, brand.violet];

function font(file: string) {
  return readFile(path.join(process.cwd(), "assets/fonts", file));
}

export default async function OpenGraphImage() {
  const [display, semibold, regular] = await Promise.all([
    font("Unbounded-SemiBold.ttf"),
    font("Geist-SemiBold.ttf"),
    font("Geist-Regular.ttf"),
  ]);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          gap: 56,
          padding: "0 72px",
          fontFamily: "Geist",
          color: brand.text,
          background: brand.ink,
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div
              style={{
                width: 56,
                height: 56,
                borderRadius: Math.round(56 * logo.radius),
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                background: logo.tile,
              }}
            >
              <svg width={38} height={38} viewBox="0 0 32 32">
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
            <span style={{ fontFamily: "Unbounded", fontSize: 32 }}>Memora</span>
          </div>
          <div
            style={{
              display: "flex",
              marginTop: 56,
              fontFamily: "Unbounded",
              fontSize: 56,
              lineHeight: 1.12,
              letterSpacing: -1,
            }}
          >
            {title}
          </div>
          <div style={{ display: "flex", marginTop: 24, fontSize: 26, fontWeight: 400, color: brand.text2, maxWidth: 440 }}>{subtitle}</div>
        </div>

        <div style={{ display: "flex", position: "relative", width: 380, height: 440 }}>
          {back.map((color, index) => (
            <div
              key={color}
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                width: 380,
                height: 440,
                borderRadius: 36,
                background: color,
                transform: `translateY(${-18 * (2 - index)}px) scale(${1 - 0.05 * (2 - index)}) rotate(${index === 0 ? -3 : 3}deg)`,
              }}
            />
          ))}
          <div
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              width: 380,
              height: 440,
              display: "flex",
              flexDirection: "column",
              borderRadius: 36,
              background: brand.accent,
              color: brand.ink,
              padding: 32,
            }}
          >
            <span style={{ fontFamily: "Unbounded", fontSize: 20 }}>Пропуск</span>
            <span style={{ marginTop: 28, fontSize: 28, fontWeight: 600, lineHeight: 1.15 }}>I finally figured it out.</span>
            <span style={{ marginTop: 10, fontSize: 21, fontWeight: 400, color: "rgba(6,8,12,0.65)" }}>
              Я нарешті в цьому розібрався.
            </span>
            <span style={{ marginTop: "auto", fontFamily: "Unbounded", fontSize: 38 }}>figure out</span>
            <div style={{ display: "flex", gap: 6, marginTop: 8, fontSize: 21, fontWeight: 400 }}>
              <span style={{ fontWeight: 600 }}>Є описка.</span>
              <span>Повтор трохи раніше.</span>
            </div>
          </div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Unbounded", data: display, weight: 600, style: "normal" },
        { name: "Geist", data: semibold, weight: 600, style: "normal" },
        { name: "Geist", data: regular, weight: 400, style: "normal" },
      ],
    },
  );
}

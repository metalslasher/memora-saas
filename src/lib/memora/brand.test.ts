import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { brand, logo } from "./brand";

const root = process.cwd();
const css = readFileSync(path.join(root, "src/app/globals.css"), "utf8");

function token(name: string) {
  return css.match(new RegExp(`--${name}:\\s*([^;]+);`))?.[1].trim();
}

describe("brand values outside CSS", () => {
  it("equal the CSS tokens", () => {
    expect(token("ink")).toBe(brand.ink);
    expect(token("text")).toBe(brand.text);
    expect(token("text-2")).toBe(brand.text2);
    expect(token("accent")).toBe(brand.accent);
    expect(token("amber")).toBe(brand.amber);
    expect(token("violet")).toBe(brand.violet);
    expect(token("coral")).toBe(brand.coral);
  });

  it("match the static favicon", () => {
    const svg = readFileSync(path.join(root, "src/app/icon.svg"), "utf8");
    expect(svg).toContain(`fill="${logo.tile}"`);
    expect(svg).toContain(`d="${logo.path}"`);
    expect(svg).toContain(`stroke="${logo.glyph}"`);
  });
});

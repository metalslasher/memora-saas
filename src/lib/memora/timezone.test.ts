import { describe, expect, it } from "vitest";
import { timezoneLabel, timezoneOptions, utcOffsetLabel } from "./timezone";

const winter = new Date("2026-01-15T12:00:00Z");

describe("timezone labels", () => {
  it("shows the offset at that moment", () => {
    expect(utcOffsetLabel("Europe/Kyiv", winter)).toBe("UTC+2");
    expect(utcOffsetLabel("America/Lima", winter)).toBe("UTC−5");
    expect(utcOffsetLabel("Asia/Kolkata", winter)).toBe("UTC+5:30");
    expect(utcOffsetLabel("UTC", winter)).toBe("UTC");
  });

  it("names the city", () => {
    expect(timezoneLabel("America/Los_Angeles", winter)).toBe("Los Angeles, UTC−8");
    expect(timezoneLabel("Europe/Kiev", winter)).toBe("Kyiv, UTC+2");
  });

  it("lists zones by offset and keeps the current one", () => {
    const options = timezoneOptions("Europe/Kyiv", winter);
    expect(options.some((option) => option.zone === "Europe/Kyiv")).toBe(true);
    const offsets = options.map((option) => option.offset);
    expect(offsets).toEqual([...offsets].sort((a, b) => a - b));
  });
});

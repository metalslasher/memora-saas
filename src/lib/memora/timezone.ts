/** "UTC+2", "UTC−5", "UTC+5:30", "UTC" — the zone's offset at this moment. */
export function utcOffsetLabel(timeZone: string, now = new Date()) {
  const name =
    new Intl.DateTimeFormat("en-US", { timeZone, timeZoneName: "longOffset" })
      .formatToParts(now)
      .find((part) => part.type === "timeZoneName")?.value ?? "GMT";
  const match = name.match(/GMT([+-])(\d{2}):(\d{2})/);
  if (!match) return "UTC";
  const [, sign, hours, minutes] = match;
  if (hours === "00" && minutes === "00") return "UTC";
  return `UTC${sign === "-" ? "−" : "+"}${Number(hours)}${minutes === "00" ? "" : `:${minutes}`}`;
}

/** "Europe/Kyiv" → "Kyiv, UTC+2" (city as IANA names it, region dropped). */
export function timezoneLabel(timeZone: string, now = new Date()) {
  // Browsers still list Kyiv by its old IANA spelling.
  const city = (timeZone.split("/").pop() ?? timeZone).replaceAll("_", " ").replace(/^Kiev$/, "Kyiv");
  return `${city}, ${utcOffsetLabel(timeZone, now)}`;
}

/** Every zone the browser knows, the current one included, by offset then name. */
export function timezoneOptions(current: string, now = new Date()) {
  const known = typeof Intl.supportedValuesOf === "function" ? Intl.supportedValuesOf("timeZone") : [];
  const zones = known.includes(current) ? known : [...known, current];
  const minutes = (zone: string) => {
    const match = utcOffsetLabel(zone, now).match(/UTC([+−])(\d+)(?::(\d+))?/);
    return match ? (match[1] === "−" ? -1 : 1) * (Number(match[2]) * 60 + Number(match[3] ?? 0)) : 0;
  };
  return zones
    .map((zone) => ({ zone, offset: minutes(zone), label: timezoneLabel(zone, now) }))
    .sort((a, b) => a.offset - b.offset || a.label.localeCompare(b.label));
}

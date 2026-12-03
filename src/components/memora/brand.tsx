import { logo } from "@/lib/memora/brand";

/** The logo glyph alone (ink "M" under a dot), for tiles drawn elsewhere. */
export function LogoGlyph({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" className={className} viewBox="0 0 32 32">
      <path
        d={logo.path}
        fill="none"
        stroke={logo.glyph}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={logo.strokeWidth}
      />
      <circle {...logo.dot} fill={logo.glyph} />
    </svg>
  );
}

export function LogoMark({
  className = "size-8",
  title,
}: {
  className?: string;
  title?: string;
}) {
  return (
    <svg
      aria-hidden={title ? undefined : true}
      className={`shrink-0 ${className}`}
      role={title ? "img" : undefined}
      viewBox="0 0 32 32"
    >
      {title ? <title>{title}</title> : null}
      <rect width="32" height="32" rx={32 * logo.radius} fill={logo.tile} />
      <path
        d={logo.path}
        fill="none"
        stroke={logo.glyph}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={logo.strokeWidth}
      />
      <circle {...logo.dot} fill={logo.glyph} />
    </svg>
  );
}

export function Wordmark({
  className = "",
  markClassName = "size-8",
}: {
  className?: string;
  markClassName?: string;
}) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <LogoMark className={markClassName} />
      <span className="font-display text-[15px] font-semibold tracking-[-0.01em] text-text">Memora</span>
    </span>
  );
}

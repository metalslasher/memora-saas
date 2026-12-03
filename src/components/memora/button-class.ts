// Plain module (no "use client"): server components style links as buttons too.
export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "soft" | "bare";
export type ButtonSize = "sm" | "md" | "lg" | "icon" | "bare";

const buttonVariants: Record<ButtonVariant, string> = {
  primary:
    "bg-accent text-accent-ink hover:bg-accent-strong disabled:bg-surface-4 disabled:text-faint",
  secondary:
    "border border-line-strong bg-surface-3/60 text-text-2 hover:border-accent/60 hover:text-text disabled:opacity-50",
  ghost: "text-text-2 hover:bg-surface-3 hover:text-text disabled:opacity-50",
  danger:
    "border border-danger/30 bg-danger-soft text-danger hover:border-danger/70 hover:text-white disabled:opacity-50",
  soft: "bg-accent-soft text-accent hover:bg-accent/20 disabled:opacity-50",
  // Colours come from the caller (pages with their own palette).
  bare: "disabled:opacity-50",
};

const buttonSizes: Record<ButtonSize, string> = {
  sm: "h-10 gap-1.5 rounded-full px-4 text-sm",
  md: "h-11 gap-2 rounded-full px-5 text-sm",
  lg: "h-13 gap-2 rounded-full px-6 text-[15px]",
  icon: "size-10 rounded-full",
  // Height, padding and radius come from the caller.
  bare: "gap-2",
};

export function buttonClass(
  variant: ButtonVariant = "secondary",
  size: ButtonSize = "md",
  className = "",
) {
  return `inline-flex shrink-0 items-center justify-center font-semibold transition duration-150 active:scale-[0.98] disabled:cursor-not-allowed disabled:active:scale-100 ${buttonVariants[variant]} ${buttonSizes[size]} ${className}`;
}

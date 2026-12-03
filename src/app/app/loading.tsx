import { LogoMark } from "@/components/memora/brand";

/** In-app page change: nothing for quick loads, then a still mark (no motion). */
export default function Loading() {
  return (
    <div
      aria-label="Завантаження"
      className="grid min-h-[50svh] place-items-center"
      data-page-loading=""
      role="status"
    >
      <LogoMark className="page-loading-mark size-10" />
      <span className="sr-only">Завантаження</span>
    </div>
  );
}

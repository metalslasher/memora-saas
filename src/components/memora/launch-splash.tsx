"use client";

import { useEffect, useRef, useState } from "react";
import { LogoGlyph } from "./brand";

/**
 * Continues Android's PWA launch screen without a seam: the manifest icon at
 * the size and place Chrome draws it (128 px, centred) on the same background,
 * perfectly still. Rendered right after the page in the shell: CSS shows it
 * only while the page's loading screen is its sibling, so it disappears the
 * moment the page streams in, before any JS runs (globals.css). Then it
 * unmounts, so in-app loading screens never bring it back.
 */
export function LaunchSplash() {
  const ref = useRef<HTMLDivElement>(null);
  const [isDone, setIsDone] = useState(false);

  useEffect(() => {
    let frame = 0;
    const check = () => {
      const element = ref.current;
      if (!element || getComputedStyle(element).display === "none") setIsDone(true);
      else frame = requestAnimationFrame(check);
    };
    check();
    return () => cancelAnimationFrame(frame);
  }, []);

  if (isDone) return null;

  return (
    <div ref={ref} aria-hidden="true" className="launch-splash" data-launch-splash="">
      <div className="launch-splash-icon">
        <LogoGlyph />
      </div>
    </div>
  );
}

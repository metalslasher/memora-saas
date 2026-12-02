"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Continues Android's PWA launch screen: the manifest icon at the size and
 * place Chrome draws it (128 px, centred) on the same background. Rendered
 * right after the page in the shell: CSS shows it only while the page's
 * loading screen is its sibling and fades it out when the page streams in,
 * before any JS runs (globals.css). Then it unmounts, so in-app loading
 * screens never bring it back.
 */
export function LaunchSplash() {
  const ref = useRef<HTMLDivElement>(null);
  const [isDone, setIsDone] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    if (getComputedStyle(element).visibility === "hidden") {
      setIsDone(true);
      return;
    }
    function handleEnd(event: TransitionEvent) {
      if (event.target === element && event.propertyName === "visibility") setIsDone(true);
    }
    element.addEventListener("transitionend", handleEnd);
    return () => element.removeEventListener("transitionend", handleEnd);
  }, []);

  if (isDone) return null;

  return (
    <div ref={ref} aria-hidden="true" className="launch-splash" data-launch-splash="">
      <div className="launch-splash-lift">
        <div className="launch-splash-icon">
          <svg viewBox="0 0 32 32">
            <path
              d="M9 22.5V11.9c0-.9 1.1-1.4 1.8-.7L16 16.7l5.2-5.5c.7-.7 1.8-.2 1.8.7v10.6"
              fill="none"
              stroke="#03120f"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2.7"
            />
            <circle cx="16" cy="8.3" r="1.8" fill="#03120f" />
          </svg>
        </div>
      </div>
    </div>
  );
}

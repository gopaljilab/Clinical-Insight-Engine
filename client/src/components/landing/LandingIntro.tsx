import { useEffect, useState } from "react";
import "./landing-intro.css";

// Keep client-side navigation back to the homepage instant.
let played = false;

export default function LandingIntro() {
  const [visible, setVisible] = useState(() =>
    !played && !window.location.hash && window.scrollY === 0 &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );

  useEffect(() => {
    if (!visible) return;
    played = true;
    const skip = () => setVisible(false);
    const events = ["keydown", "focusin", "scroll", "wheel", "pagehide"] as const;
    events.forEach(event => window.addEventListener(event, skip, { passive: true }));
    // Release the overlay even if the browser cancels the CSS animation.
    const timer = window.setTimeout(skip, 2000);
    return () => {
      window.clearTimeout(timer);
      events.forEach(event => window.removeEventListener(event, skip));
    };
  }, [visible]);

  if (!visible) return null;

  return (
    <div
      className="clinical-intro"
      aria-hidden="true"
      onClick={() => setVisible(false)}
      onAnimationEnd={event => {
        if (event.target === event.currentTarget) setVisible(false);
      }}
    >
      <div className="clinical-intro-mark">
        <svg viewBox="0 0 640 144" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
          <path className="intro-signal" pathLength="1" strokeWidth="2.5"
            d="M2 72 H119 Q125 72 130 65 T141 72 H158 L167 83 179 38 192 103 202 63 210 72 H280" />
          <g transform="translate(272 24) scale(2)">
            <circle className="intro-orbit" cx="24" cy="24" r="22" pathLength="1"
              strokeWidth="1.5" fill="currentColor" fillOpacity=".08" transform="rotate(180 24 24)" />
            <path className="intro-beat" pathLength="1" strokeWidth="2.5"
              d="M4 24 H10 L13 12 17 36 21 16 24 28 27 18 31 24 H38 L40 19 42 29 44 24" />
            <g stroke="none" className="intro-bars">
              <rect x="33" y="19" width="3.5" height="10" rx="1" fill="#06b6d4" />
              <rect x="37.5" y="15" width="3.5" height="14" rx="1" fill="currentColor" />
              <rect x="42" y="21" width="3.5" height="8" rx="1" fill="#10b981" />
            </g>
          </g>
          <path className="intro-signal intro-outgoing" pathLength="1" strokeWidth="2.5"
            d="M364 72 H416 Q422 72 427 65 T438 72 H451 L459 80 471 41 483 99 493 65 501 72 H638" />
        </svg>
      </div>
      <div className="clinical-intro-name">Clinical Insight <strong>Engine</strong></div>
    </div>
  );
}

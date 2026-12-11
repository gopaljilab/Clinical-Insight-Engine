import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import {
  AnimatePresence,
  animate,
  motion,
  useInView,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
} from "framer-motion";
import { ChartNoAxesCombined, ChevronDown, ClipboardList, Layers3, SlidersHorizontal } from "lucide-react";
import { clinicalInputs, sampleMarkers, sampleScore } from "./content";

function useDesktopViewport() {
  const [desktop, setDesktop] = useState(() => typeof window !== "undefined" && window.matchMedia("(min-width: 1024px)").matches);
  useEffect(() => {
    const media = window.matchMedia("(min-width: 1024px)");
    const update = () => setDesktop(media.matches);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  return desktop;
}

/** Formats a risk score honestly, returning "N/A" for missing or NaN values. */
export function formatRiskScore(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "N/A";
  }
  return String(Math.round(value));
}

/** Thin reading-progress bar pinned to the top of the viewport. */
export function ScrollProgress() {
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 30,
    mass: 0.3,
  });

  if (reduce) {
    return null;
  }

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX }}
      className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[3px] origin-left bg-[#2563EB]"
    />
  );
}

/** Scroll-triggered fade-up reveal wrapper respecting prefers-reduced-motion. */
export function Reveal({
  children,
  className = "",
  delay = 0,
  y = 20,
  enabled = true,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
  enabled?: boolean;
}) {
  const reduce = Boolean(useReducedMotion());

  if (reduce || !enabled) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.05 }}
      transition={{ duration: 0.55, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/** Coordinates staggered reveal animations across sibling cards once in view. */
export function StaggerGroup({
  children,
  className = "",
  staggerDelay = 0.08,
}: {
  children: ReactNode;
  className?: string;
  staggerDelay?: number;
}) {
  const reduce = Boolean(useReducedMotion());

  if (reduce) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.05 }}
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: staggerDelay,
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/** Direct child card/item inside a StaggerGroup. */
export function StaggerItem({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  const reduce = Boolean(useReducedMotion());

  if (reduce) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 20 },
        visible: {
          opacity: 1,
          y: 0,
          transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/** Counts up once when scrolled into view, honoring reduced motion. */
export function CountUp({
  to,
  decimals = 0,
  prefix = "",
  suffix = "",
  className = "",
}: {
  to: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const reduce = useReducedMotion();
  const [value, setValue] = useState(reduce ? to : 0);

  useEffect(() => {
    if (!Number.isFinite(to)) return;
    if (reduce) {
      setValue(to);
      return;
    }
    if (!inView) return;
    const controls = animate(0, to, {
      duration: 1.2,
      ease: "easeOut",
      onUpdate: setValue,
    });
    return () => controls.stop();
  }, [inView, reduce, to]);

  if (!Number.isFinite(to)) {
    return (
      <span ref={ref} className={`tabular-nums ${className}`}>
        N/A
      </span>
    );
  }

  const formatted =
    decimals === 0 && to >= 1000
      ? Math.round(value).toLocaleString("en-US")
      : value.toFixed(decimals);

  return (
    <span ref={ref} className={`tabular-nums ${className}`}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}

const workflowSteps = [
  {
    icon: ClipboardList,
    title: "Clinical Inputs",
    body: "Capture eight routine demographic, history, and lab inputs in a structured assessment.",
    tags: clinicalInputs,
  },
  {
    icon: SlidersHorizontal,
    title: "Data Processing",
    body: "Encode categorical fields and apply the fitted StandardScaler to put numeric values on a comparable scale.",
    tags: ["Input validation", "Feature encoding", "StandardScaler"],
  },
  {
    icon: Layers3,
    title: "Machine Learning",
    body: "Score the prepared features with scikit-learn logistic regression using balanced class weights.",
    tags: ["LogisticRegression", "Balanced class weights"],
  },
  {
    icon: ChartNoAxesCombined,
    title: "Explainable Risk Output",
    body: "Review the research score on a 0–100 scale, its category, and the feature contributions behind it.",
    tags: [],
  },
];

export function ScrollRiskStory() {
  const target = useRef<HTMLOListElement>(null);
  const reduce = useReducedMotion();
  const desktop = useDesktopViewport();
  const animated = desktop && !reduce;
  const { scrollYProgress } = useScroll({ target, offset: ["start 65%", "end 55%"] });
  const [current, setCurrent] = useState(0);

  useMotionValueEvent(scrollYProgress, "change", (progress) => {
    if (animated) setCurrent(Math.min(workflowSteps.length - 1, Math.floor(progress * workflowSteps.length)));
  });

  return (
    <section id="workflow" className="landing-section workflow-section" aria-labelledby="risk-story-heading">
      <div className="landing-shell workflow-grid">
        <div className="workflow-copy">
          <Reveal enabled={animated}>
            <p className="landing-kicker">How it works</p>
            <h2 id="risk-story-heading" className="landing-heading">From clinical inputs to an explainable score.</h2>
            <p className="landing-intro">Follow one synthetic example through the four stages of the assessment.</p>
            <div className="workflow-example" role="group" aria-label="Illustrative example inputs">
              {sampleMarkers.map(({ label, value, unit }) => (
                <div key={label}><span>{label}</span><strong>{value} <small>{unit}</small></strong></div>
              ))}
            </div>
          </Reveal>
        </div>
        <div className="workflow-track">
          {animated && <motion.span className="workflow-line-progress" style={{ scaleY: scrollYProgress }} aria-hidden="true" />}
          <ol ref={target} className="workflow-steps">
            {workflowSteps.map(({ icon: Icon, title, body, tags }, index) => (
              <li key={title} className="workflow-step" data-current={animated && current === index ? "true" : undefined}>
                <span className="workflow-node"><Icon aria-hidden="true" /></span>
                <Reveal className="workflow-card" y={12} enabled={animated}>
                  <div className="workflow-card-heading">
                    <span>0{index + 1}</span>
                    <h3>{title}</h3>
                  </div>
                  <p>{body}</p>
                  {tags.length ? (
                    <ul className="workflow-tags">{tags.map((tag) => <li key={tag}>{tag}</li>)}</ul>
                  ) : (
                    <div className="workflow-output">
                      <strong>{formatRiskScore(sampleScore)}</strong><span>/100</span>
                      <span className="console-risk-badge"><span /> Moderate</span>
                      <small>Illustrative example</small>
                    </div>
                  )}
                </Reveal>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

/** Accessible FAQ disclosure item with reduced-motion fallback. */
export function FaqItem({
  question,
  children,
}: {
  question: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const reduce = Boolean(useReducedMotion());
  const baseId = useId();
  const buttonId = `${baseId}-btn`;
  const panelId = `${baseId}-panel`;

  return (
    <div className="landing-faq-item">
      <button
        id={buttonId}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((o) => !o)}
      >
        <span>{question}</span>
        <ChevronDown aria-hidden="true" />
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={panelId}
            role="region"
            aria-labelledby={buttonId}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: reduce ? 0 : 0.22, ease: "easeOut" }}
            className="overflow-hidden"
          >
            <div className="landing-faq-answer">
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

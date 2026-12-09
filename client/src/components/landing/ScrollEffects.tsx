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
  useTransform,
  type MotionValue,
} from "framer-motion";
import { ChevronDown } from "lucide-react";

/** Formats a risk score honestly, returning "N/A" for missing or NaN values. */
export function formatRiskScore(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "N/A";
  }
  return String(Math.round(value));
}

function clampLerp(
  value: number,
  inMin: number,
  inMax: number,
  outMin: number,
  outMax: number
): number {
  const t = Math.max(0, Math.min(1, (value - inMin) / (inMax - inMin)));
  return outMin + t * (outMax - outMin);
}

function useIsDesktop(): boolean {
  const [isDesktop, setIsDesktop] = useState<boolean>(() => {
    if (typeof window === "undefined") return true;
    return window.matchMedia("(min-width: 1024px)").matches;
  });

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(min-width: 1024px)");
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  return isDesktop;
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
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
}) {
  const reduce = Boolean(useReducedMotion());

  if (reduce) {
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

const STEPS = [
  {
    title: "Enter the markers",
    body: "Core clinical inputs—age, gender, BMI, HbA1c, blood glucose, smoking history, hypertension, and heart disease—go into one structured form.",
  },
  {
    title: "See what moves the score",
    body: "A standardized logistic regression pipeline evaluates each feature and reports per-marker impact drivers.",
  },
  {
    title: "Read the result",
    body: "Review a 0–100 risk score and Low, Moderate, or High category alongside Dual-View context for clinicians and patients.",
  },
];

// Rows use real model biomarkers; values are an illustrative example only.
const ROWS = [
  { label: "HbA1c", value: "6.1 %", at: 0.06 },
  { label: "BMI", value: "29.4 kg/m²", at: 0.16 },
  { label: "Blood glucose", value: "128 mg/dL", at: 0.26 },
];

const EXAMPLE_TARGET_SCORE = 42;

function ConsoleRow({
  p,
  at,
  label,
  value,
  still,
}: {
  p: MotionValue<number>;
  at: number;
  label: string;
  value: string;
  still: boolean;
}) {
  // Function-based transforms avoid Framer Motion's ViewTimeline WAAPI offset
  // clamping issues on partial scroll ranges so rows stay visible once revealed.
  const opacity = useTransform(p, (v) => clampLerp(v, at, at + 0.08, 0, 1));
  const x = useTransform(p, (v) => clampLerp(v, at, at + 0.08, 16, 0));

  if (still) {
    return (
      <div className="flex items-center justify-between border-b border-white/10 py-3 text-sm">
        <span className="text-slate-300">{label}</span>
        <span className="font-semibold tabular-nums text-white">{value}</span>
      </div>
    );
  }

  return (
    <motion.div
      key="motion-row"
      style={{ opacity, x }}
      className="flex items-center justify-between border-b border-white/10 py-3 text-sm"
    >
      <span className="text-slate-300">{label}</span>
      <span className="font-semibold tabular-nums text-white">{value}</span>
    </motion.div>
  );
}

/**
 * The single scroll-driven signature section on the landing page: a pinned risk
 * console on desktop (lg+) that populates step-by-step on scroll. Unpins and
 * shows a complete static state below lg and under prefers-reduced-motion.
 */
export function ScrollRiskStory() {
  const ref = useRef<HTMLElement>(null);
  const reduce = Boolean(useReducedMotion());
  const isDesktop = useIsDesktop();
  const still = reduce || !isDesktop;

  const { scrollYProgress: p } = useScroll({
    target: ref,
    offset: ["start start", "end end"],
  });
  const [step, setStep] = useState(0);

  useMotionValueEvent(p, "change", (v) => {
    setStep(v < 0.33 ? 0 : v < 0.66 ? 1 : 2);
  });

  const score = useTransform(p, (v) =>
    clampLerp(v, 0.3, 0.85, 0, EXAMPLE_TARGET_SCORE)
  );
  const scoreText = useTransform(score, (v) => formatRiskScore(v));
  const barScaleX = useTransform(score, (v) =>
    Number.isFinite(v) ? Math.max(0, Math.min(1, v / 100)) : 0
  );
  const badgeOpacity = useTransform(p, (v) => clampLerp(v, 0.72, 0.85, 0, 1));

  return (
    <section
      id="workflow"
      ref={ref}
      aria-labelledby="risk-story-heading"
      className={`scroll-mt-20 relative border-b border-slate-100 dark:border-slate-800 ${
        still ? "py-20" : "lg:h-[300vh]"
      }`}
    >
      <div
        className={
          still
            ? ""
            : "lg:sticky lg:top-0 lg:flex lg:min-h-screen lg:items-center lg:pt-16"
        }
      >
        <div className="mx-auto grid w-full max-w-6xl items-center gap-10 px-5 py-12 sm:px-6 lg:grid-cols-2 lg:px-8">
          <div>
            <div className="flex items-center gap-3">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#2563EB]">
                How It Works
              </p>
              {!still && (
                <span className="rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200/70 dark:border-blue-800/60 px-2.5 py-0.5 text-[11px] font-semibold text-[#1D4ED8] dark:text-blue-300 tabular-nums">
                  Step {step + 1} / {STEPS.length}
                </span>
              )}
            </div>
            <h2
              id="risk-story-heading"
              className="mt-3 text-3xl font-bold tracking-tight text-[#0F172A] dark:text-slate-100 sm:text-4xl"
            >
              From routine markers to an explainable score
            </h2>
            <ol className="mt-8 space-y-5">
              {STEPS.map((s, i) => {
                const active = still || i === step;
                return (
                  <li
                    key={s.title}
                    aria-current={!still && i === step ? "step" : undefined}
                    className={`border-l-2 pl-5 transition-colors duration-200 ${
                      active
                        ? "border-[#2563EB]"
                        : "border-slate-200 dark:border-slate-800"
                    }`}
                  >
                    <h3
                      className={`text-base font-bold transition-colors ${
                        active
                          ? "text-[#0F172A] dark:text-slate-100"
                          : "text-slate-600 dark:text-slate-400"
                      }`}
                    >
                      {i + 1}. {s.title}
                    </h3>
                    <p
                      className={`mt-1 text-sm leading-6 transition-colors ${
                        active
                          ? "text-slate-600 dark:text-slate-300"
                          : "text-slate-500 dark:text-slate-400"
                      }`}
                    >
                      {s.body}
                    </p>
                  </li>
                );
              })}
            </ol>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6 text-white shadow-lg">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-blue-300">
                Sample Risk Console
              </p>
              <span className="rounded-full bg-slate-800 px-2.5 py-1 text-[11px] font-medium text-slate-300">
                Illustrative example, not real data
              </span>
            </div>

            <div className="mt-2">
              {ROWS.map((r) => (
                <ConsoleRow key={r.label} p={p} still={still} {...r} />
              ))}
            </div>

            <p className="mt-3 text-xs text-slate-400">
              Full model inputs also include age, gender, hypertension (yes/no),
              heart disease (yes/no), and smoking history.
            </p>

            <div className="mt-6 flex items-end justify-between">
              <p className="text-5xl font-black tabular-nums">
                {still ? (
                  formatRiskScore(EXAMPLE_TARGET_SCORE)
                ) : (
                  <motion.span>{scoreText}</motion.span>
                )}
                <span className="ml-1 text-lg text-slate-400">/100</span>
              </p>
              {still ? (
                <span className="rounded-full bg-amber-100 dark:bg-amber-900/50 px-3 py-1 text-xs font-semibold text-amber-900 dark:text-amber-300">
                  Moderate
                </span>
              ) : (
                <motion.span
                  key="motion-badge"
                  style={{ opacity: badgeOpacity }}
                  className="rounded-full bg-amber-100 dark:bg-amber-900/50 px-3 py-1 text-xs font-semibold text-amber-900 dark:text-amber-300"
                >
                  Moderate
                </motion.span>
              )}
            </div>

            <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10">
              {still ? (
                <div
                  style={{
                    width: `${
                      Number.isFinite(EXAMPLE_TARGET_SCORE)
                        ? EXAMPLE_TARGET_SCORE
                        : 0
                    }%`,
                  }}
                  className="h-full rounded-full bg-[#2563EB]"
                />
              ) : (
                <motion.div
                  key="motion-bar"
                  style={{ scaleX: barScaleX }}
                  className="h-full w-full origin-left rounded-full bg-[#2563EB]"
                />
              )}
            </div>
          </div>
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
    <div className="rounded-xl border border-slate-800 bg-slate-900 text-white shadow-sm">
      <button
        id={buttonId}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between gap-4 rounded-xl px-5 py-4 text-left text-base font-semibold text-white transition-colors hover:text-blue-300 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-400/70"
      >
        <span>{question}</span>
        <ChevronDown
          aria-hidden="true"
          className={`h-4 w-4 shrink-0 text-blue-400 transition-transform duration-200 ${
            open ? "rotate-180" : ""
          }`}
        />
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
            <div className="border-t border-slate-800/70 px-5 pb-4 pt-3 text-sm leading-6 text-slate-300">
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

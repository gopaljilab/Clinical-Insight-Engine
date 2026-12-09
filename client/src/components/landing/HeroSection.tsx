import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowDown, ArrowRight, BarChart3 } from "lucide-react";
import { formatRiskScore } from "@/components/landing/ScrollEffects";

const SAMPLE_SCORE = 42;

const SAMPLE_DRIVERS = [
  { label: "HbA1c (6.1%)", weight: 0.72, tag: "Elevated" },
  { label: "BMI (29.4 kg/m²)", weight: 0.56, tag: "Above baseline" },
  { label: "Blood glucose (128 mg/dL)", weight: 0.48, tag: "Borderline" },
  { label: "Hypertension (Yes)", weight: 0.34, tag: "Flagged" },
];

export function DashboardPreview({
  score = SAMPLE_SCORE,
}: {
  score?: number | null;
}) {
  const formattedScore = formatRiskScore(score);
  const hasValidScore = formattedScore !== "N/A";
  const barWidthPercent = hasValidScore
    ? Math.max(0, Math.min(100, Math.round(score as number)))
    : 0;

  return (
    <div className="relative mx-auto max-w-xl">
      <div className="rounded-[2rem] bg-white/85 dark:bg-slate-900/85 p-3 shadow-xl shadow-blue-950/10 ring-1 ring-slate-200/80 dark:ring-slate-800 backdrop-blur-md">
        <div className="overflow-hidden rounded-[1.5rem] bg-slate-950 text-white">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-5 py-4">
            <div>
              <p className="text-sm font-semibold text-white">
                Patient Risk Console
              </p>
              <p className="text-xs text-slate-400">
                Illustrative example, not real data
              </p>
            </div>
            <div className="rounded-full bg-blue-500/15 px-3 py-1 text-xs font-bold text-blue-300">
              Sample Output
            </div>
          </div>

          <div className="grid gap-4 p-5 md:grid-cols-[0.95fr_1.05fr]">
            <div className="rounded-2xl bg-white dark:bg-slate-900 p-4 text-slate-900 dark:text-slate-100">
              <div className="mb-4 flex items-center justify-between">
                <span className="text-sm font-bold text-slate-700 dark:text-slate-300">
                  Risk Score
                </span>
                <span className="rounded-full bg-amber-100 dark:bg-amber-900/50 px-2.5 py-1 text-xs font-bold text-amber-800 dark:text-amber-300">
                  {hasValidScore ? "Moderate" : "Unavailable"}
                </span>
              </div>

              <div className="flex items-end gap-2">
                <span className="text-5xl font-black tracking-tight tabular-nums text-[#1E293B] dark:text-slate-100">
                  {formattedScore}
                </span>
                {hasValidScore && (
                  <span className="pb-2 text-sm font-bold text-slate-500 dark:text-slate-400">
                    /100
                  </span>
                )}
              </div>

              <div className="mt-5 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  style={{ width: `${barWidthPercent}%` }}
                  className="h-full rounded-full bg-[#2563EB]"
                />
              </div>

              <div className="mt-5 space-y-2.5">
                {[
                  ["HbA1c level", "6.1 %"],
                  ["BMI", "29.4 kg/m²"],
                  ["Blood glucose", "128 mg/dL"],
                ].map(([factor, val]) => (
                  <div
                    key={factor}
                    className="flex items-center justify-between text-sm"
                  >
                    <span className="font-medium text-slate-600 dark:text-slate-400">
                      {factor}
                    </span>
                    <span className="font-bold tabular-nums text-[#2563EB] dark:text-blue-400">
                      {val}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/5 p-4 flex flex-col justify-between">
              <div>
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-bold text-white">
                      Illustrative Feature Profile
                    </p>
                    <p className="text-xs text-slate-400">
                      Logistic regression drivers (example)
                    </p>
                  </div>
                  <BarChart3
                    className="h-5 w-5 text-blue-300"
                    aria-hidden="true"
                  />
                </div>

                <div className="space-y-3">
                  {SAMPLE_DRIVERS.map((driver) => (
                    <div key={driver.label}>
                      <div className="mb-1 flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-200">
                          {driver.label}
                        </span>
                        <span className="text-slate-400">{driver.tag}</span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                        <div
                          style={{ width: `${Math.round(driver.weight * 100)}%` }}
                          className="h-full rounded-full bg-blue-500"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-5 rounded-xl border border-white/10 bg-white/5 p-3 text-xs leading-5 text-slate-300">
                Dual-View outputs summarize score drivers for clinicians and
                Low/Moderate/High tiers for patients.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

interface HeroSectionProps {
  onLogin?: () => void;
  dashboardPreview?: React.ReactNode;
}

export default function HeroSection({
  onLogin,
  dashboardPreview,
}: HeroSectionProps) {
  const reduce = Boolean(useReducedMotion());

  const fadeUp = (delay = 0) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 16 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] as const },
        };

  const fadeRight = reduce
    ? {}
    : {
        initial: { opacity: 0, x: 24, scale: 0.98 },
        animate: { opacity: 1, x: 0, scale: 1 },
        transition: { duration: 0.6, delay: 0.16, ease: [0.22, 1, 0.36, 1] as const },
      };

  return (
    <section className="relative overflow-x-clip px-5 py-14 sm:px-6 lg:px-8 lg:py-20">
      <div className="relative mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-[1.04fr_0.96fr]">
        <div>
          <motion.div {...fadeUp(0)} className="mb-5">
            <span className="inline-flex items-center rounded-full bg-white/90 dark:bg-slate-900/90 px-4 py-1.5 text-xs font-bold uppercase tracking-[0.14em] text-[#2563EB] shadow-xs ring-1 ring-blue-100 dark:ring-blue-950/60">
              Open-Source Clinical Decision Support
            </span>
          </motion.div>

          <motion.h1
            {...fadeUp(0.06)}
            className="max-w-4xl text-4xl font-bold leading-[1.12] tracking-tight text-[#0F172A] dark:text-slate-100 sm:text-5xl lg:text-[3.5rem]"
          >
            Interpretable Diabetes Risk Assessment
          </motion.h1>

          <motion.p
            {...fadeUp(0.12)}
            className="mt-5 max-w-2xl text-base leading-7 text-[#64748B] dark:text-slate-300 sm:text-lg sm:leading-8"
          >
            Explore how a scikit-learn logistic regression pipeline evaluates
            routine demographic and metabolic markers with transparent factor
            contributions and Dual-View summaries.
          </motion.p>

          <motion.p
            {...fadeUp(0.18)}
            className="mt-4 inline-block rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/40 px-3.5 py-2 text-xs sm:text-sm font-semibold text-amber-900 dark:text-amber-200"
          >
            Research prototype for education. Not a medical device.
          </motion.p>

          <motion.div {...fadeUp(0.24)} className="mt-7 flex flex-col gap-3.5 sm:flex-row">
            <a
              href="https://github.com/gopaljilab/Clinical-Insight-Engine/issues"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-6 py-3.5 text-sm sm:text-base font-bold text-white shadow-sm transition-colors hover:bg-[#1D4ED8] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-300"
            >
              Request a Demo
              <ArrowRight className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
            </a>
            <a
              href="#features"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/95 dark:bg-slate-900/90 px-6 py-3.5 text-sm sm:text-base font-bold text-[#0F172A] dark:text-slate-200 shadow-xs transition-colors hover:border-[#2563EB] hover:text-[#2563EB] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-300"
            >
              See Features
            </a>
          </motion.div>

          {onLogin && (
            <motion.div {...fadeUp(0.28)}>
              <button
                type="button"
                onClick={onLogin}
                className="mt-5 inline-flex rounded-lg px-1 py-0.5 text-sm font-bold text-[#2563EB] dark:text-blue-400 transition-colors hover:text-[#1D4ED8] dark:hover:text-blue-300 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-300"
              >
                Already have access? Login to your workspace
              </button>
            </motion.div>
          )}

          <motion.div
            {...fadeUp(0.32)}
            className="mt-9 grid max-w-xl grid-cols-1 gap-3.5 sm:grid-cols-3"
          >
            {[
              ["8 Core Inputs", "+ 2 optional lab fields"],
              ["Dual Views", "Clinician & patient modes"],
              ["6 Languages", "EN · ES · FR · HI · AR · ZH"],
            ].map(([value, label]) => (
              <div
                key={value}
                className="rounded-xl bg-white/90 dark:bg-slate-900/80 p-4 shadow-xs border border-slate-200/80 dark:border-slate-800"
              >
                <p className="text-lg font-bold text-[#0F172A] dark:text-slate-100">
                  {value}
                </p>
                <p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#64748B] dark:text-slate-400">
                  {label}
                </p>
              </div>
            ))}
          </motion.div>
        </div>

        <motion.div
          {...fadeRight}
          animate={
            reduce
              ? undefined
              : {
                  opacity: 1,
                  x: 0,
                  scale: 1,
                }
          }
          whileHover={reduce ? undefined : { y: -4 }}
          transition={{ duration: 0.3, ease: "easeOut" }}
          className="relative"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-4 -z-10 rounded-[2.5rem] bg-gradient-to-tr from-blue-500/10 via-sky-400/5 to-transparent blur-2xl dark:from-blue-500/15"
          />
          {dashboardPreview ?? <DashboardPreview />}
        </motion.div>
      </div>

      <div className="flex justify-center pt-12">
        <a
          href="#workflow"
          className="inline-flex flex-col items-center gap-1.5 rounded-xl px-3 py-1.5 text-slate-500 dark:text-slate-400 transition-colors hover:text-[#2563EB] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-300"
        >
          <span className="text-xs font-semibold uppercase tracking-[0.16em]">
            Scroll to Workflow
          </span>
          <ArrowDown className="h-4 w-4" aria-hidden="true" />
        </a>
      </div>
    </section>
  );
}

import React from "react";
import { ArrowDown, ArrowRight, BarChart3 } from "lucide-react";

function formatRiskScore(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "N/A";
  }
  return String(Math.round(value));
}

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
  return (
    <section className="relative px-5 py-16 sm:px-6 lg:px-8 lg:py-24">
      <div className="relative mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-[1.04fr_0.96fr]">
        <div>
          <div className="mb-6">
            <span className="inline-flex items-center rounded-full bg-white/90 dark:bg-slate-900/90 px-4 py-2 text-xs font-bold uppercase tracking-[0.14em] text-[#2563EB] shadow-sm ring-1 ring-blue-100 dark:ring-blue-950/60">
              Open-Source Clinical Decision Support
            </span>
          </div>

          <h1 className="max-w-4xl text-4xl font-black leading-[1.12] tracking-tight text-[#1E293B] dark:text-slate-100 sm:text-5xl lg:text-6xl">
            Interpretable Diabetes Risk Assessment
          </h1>

          <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-600 dark:text-slate-300 sm:text-xl">
            Explore how a scikit-learn logistic regression pipeline evaluates
            routine demographic and metabolic markers with transparent factor
            contributions and Dual-View summaries.
          </p>

          <p className="mt-4 inline-block rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/40 px-3.5 py-2 text-sm font-semibold text-amber-900 dark:text-amber-200">
            Research prototype for education. Not a medical device.
          </p>

          <div className="mt-8 flex flex-col gap-4 sm:flex-row">
            <a
              href="https://github.com/gopaljilab/Clinical-Insight-Engine/issues"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#2563EB] px-7 py-4 text-base font-black text-white shadow-md shadow-blue-600/20 transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-300"
            >
              Request a Demo
              <ArrowRight className="h-5 w-5" aria-hidden="true" />
            </a>
            <a
              href="#features"
              className="inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-300 dark:border-slate-700 bg-white/90 dark:bg-slate-900/90 px-7 py-4 text-base font-black text-[#1E293B] dark:text-slate-200 shadow-sm transition-colors hover:border-[#2563EB] hover:text-[#2563EB] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-300"
            >
              See Features
            </a>
          </div>

          {onLogin && (
            <button
              type="button"
              onClick={onLogin}
              className="mt-5 inline-flex rounded-lg px-1 py-0.5 text-sm font-black text-[#2563EB] dark:text-blue-400 transition-colors hover:text-blue-700 dark:hover:text-blue-300 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-300"
            >
              Already have access? Login to your workspace
            </button>
          )}

          <div className="mt-10 grid max-w-xl grid-cols-1 gap-4 sm:grid-cols-3">
            {[
              ["8 Core Inputs", "+ 2 optional lab fields"],
              ["Dual Views", "Clinician & patient modes"],
              ["6 Languages", "EN · ES · FR · HI · AR · ZH"],
            ].map(([value, label]) => (
              <div
                key={value}
                className="rounded-2xl bg-white/85 dark:bg-slate-900/80 p-4 shadow-sm ring-1 ring-slate-200/80 dark:ring-slate-800"
              >
                <p className="text-xl font-black text-[#1E293B] dark:text-slate-100">
                  {value}
                </p>
                <p className="mt-1 text-xs font-semibold uppercase tracking-[0.12em] text-slate-600 dark:text-slate-400">
                  {label}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div>{dashboardPreview ?? <DashboardPreview />}</div>
      </div>

      <div className="flex justify-center pt-14">
        <a
          href="#workflow"
          className="inline-flex flex-col items-center gap-2 rounded-xl px-3 py-1.5 text-slate-500 dark:text-slate-400 transition-colors hover:text-[#2563EB] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-300"
        >
          <span className="text-xs font-semibold uppercase tracking-[0.18em]">
            Scroll to Workflow
          </span>
          <ArrowDown className="h-4 w-4" aria-hidden="true" />
        </a>
      </div>
    </section>
  );
}

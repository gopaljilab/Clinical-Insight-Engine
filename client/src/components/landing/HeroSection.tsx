import React from "react";
import { motion } from "framer-motion";
import { ArrowRight, ChevronDown, LineChart } from "lucide-react";
import {
  AnimasterAmbientGlow,
  AnimasterBlurReveal,
  VengeanceRadialGlowButton,
} from "@/components/premium";

const fadeUp = {
  hidden: { opacity: 0, y: 18 },
  visible: { opacity: 1, y: 0 },
};

function DashboardPreview() {
  return (
    <div className="relative mx-auto max-w-xl">
      <div className="rounded-[2rem] bg-white/80 dark:bg-slate-900/80 p-3 shadow-[0_20px_50px_rgba(0,0,0,0.3)] shadow-blue-950/10 ring-1 ring-white/80 dark:ring-slate-800 backdrop-blur-md">
        <div className="overflow-hidden rounded-[1.5rem] bg-slate-950 text-white">
          <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
            <div>
              <p className="text-sm font-semibold text-white">
                Patient Risk Console
              </p>
              <p className="text-xs text-slate-400">
                Preventive cardiometabolic assessment
              </p>
            </div>
            <div className="rounded-full bg-emerald-400/15 px-3 py-1 text-xs font-bold text-emerald-300">
              Live
            </div>
          </div>

          <div className="grid gap-4 p-5 md:grid-cols-[0.9fr_1.1fr]">
            <div className="rounded-2xl bg-white dark:bg-slate-950 p-4 text-slate-900 dark:text-slate-100">
              <div className="mb-4 flex items-center justify-between">
                <span className="text-sm font-bold text-slate-700 dark:text-slate-300">
                  Risk Score
                </span>
                <span className="rounded-full bg-amber-100 dark:bg-amber-900/40 px-2.5 py-1 text-xs font-bold text-amber-700 dark:text-amber-300">
                  Moderate
                </span>
              </div>
              <div className="flex items-end gap-2">
                <span className="text-5xl font-black tracking-tight text-[#1E293B] dark:text-slate-100">
                  42
                </span>
                <span className="pb-2 text-sm font-bold text-slate-500 dark:text-slate-400">
                  /100
                </span>
              </div>
              <div className="mt-5 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div className="h-full w-[42%] rounded-full bg-[#2563EB]" />
              </div>
              <div className="mt-5 space-y-3">
                {["HbA1c elevation", "BMI trend", "Blood pressure"].map(
                  (factor, index) => (
                    <div
                      key={factor}
                      className="flex items-center justify-between text-sm"
                    >
                      <span className="font-medium text-slate-600 dark:text-slate-400">
                        {factor}
                      </span>
                      <span className="font-bold text-[#2563EB] dark:text-blue-400">
                        +{index + 7}%
                      </span>
                    </div>
                  )
                )}
              </div>
            </div>

            <div className="rounded-2xl bg-white/10 dark:bg-slate-950/50 border border-transparent dark:border-slate-850/50 p-4">
              <div className="mb-5 flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold text-white">6 Month Trend</p>
                  <p className="text-xs text-slate-400">
                    Dynamic patient history
                  </p>
                </div>
                <LineChart
                  className="h-5 w-5 text-blue-300"
                  aria-hidden="true"
                />
              </div>
              <div className="h-36 w-full">
                <svg
                  className="h-full w-full"
                  viewBox="0 0 240 120"
                  preserveAspectRatio="none"
                >
                  <defs>
                    <linearGradient
                      id="trendGradient"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="0%"
                        stopColor="#14b8a6"
                        stopOpacity="0.35"
                      />
                      <stop
                        offset="100%"
                        stopColor="#14b8a6"
                        stopOpacity="0.0"
                      />
                    </linearGradient>
                    <filter id="trendGlow">
                      <feGaussianBlur stdDeviation="2" result="blur" />
                      <feMerge>
                        <feMergeNode in="blur" />
                        <feMergeNode in="SourceGraphic" />
                      </feMerge>
                    </filter>
                  </defs>
                  <path
                    d="M 0 90 C 30 95, 50 70, 80 60 C 110 50, 130 40, 160 38 C 190 36, 210 30, 240 25"
                    stroke="#14b8a6"
                    strokeWidth="2.5"
                    fill="none"
                    strokeLinecap="round"
                    filter="url(#trendGlow)"
                  />
                  <path
                    d="M 0 90 C 30 95, 50 70, 80 60 C 110 50, 130 40, 160 38 C 190 36, 210 30, 240 25 L 240 120 L 0 120 Z"
                    fill="url(#trendGradient)"
                  />
                </svg>
              </div>
              <div className="mt-5 rounded-2xl bg-emerald-400/10 p-3 text-sm text-emerald-200">
                Earlier intervention window detected for metabolic markers.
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
    <section className="relative isolate overflow-hidden px-5 py-20 sm:px-6 lg:px-8 lg:py-24">
      <AnimasterAmbientGlow variant="medical-blue" />
      <div
        className="absolute left-1/2 top-12 h-72 w-72 -translate-x-1/2 rounded-full bg-blue-300/20 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="absolute right-8 top-44 h-56 w-56 rounded-full bg-cyan-300/20 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative mx-auto grid max-w-7xl items-center gap-14 lg:grid-cols-[1.04fr_0.96fr]">
        <motion.div
          variants={fadeUp}
          initial="hidden"
          animate="visible"
          transition={{ duration: 0.45, ease: "easeOut" }}
        >
          <div className="mb-7">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/80 dark:bg-slate-900/80 px-4 py-2 text-xs font-black uppercase tracking-[0.16em] text-[#2563EB] shadow-sm ring-1 ring-blue-100 dark:ring-blue-950/50">
              <span className="flex h-2 w-2 rounded-full bg-[#2563EB] animate-pulse" />
              New: Real-Time Early Risk Detection Analytics
            </span>
          </div>

          <AnimasterBlurReveal
            text="AI-Driven Preventive Diabetes Risk Assessment"
            as="h1"
            className="max-w-4xl text-4xl font-black leading-[1.15] tracking-tight text-[#1E293B] dark:text-slate-100 sm:text-5xl lg:text-6xl"
          />
          <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-600 dark:text-slate-400 sm:text-xl">
            Empower your clinic with instant, data-backed patient risk
            models to detect diabetes before symptoms appear.
          </p>

          <div className="mt-9 flex flex-col gap-4 sm:flex-row">
            <VengeanceRadialGlowButton
              type="button"
              onClick={() => {
                window.location.href = "mailto:support@clinicalinsight.org";
              }}
              size="lg"
              className="rounded-2xl px-7 py-4 text-base font-black text-white bg-[#2563EB]"
            >
              Request a Demo
              <ArrowRight className="h-5 w-5" aria-hidden="true" />
            </VengeanceRadialGlowButton>
            <a
              href="#features"
              className="inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-300 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 px-7 py-4 text-base font-black text-[#1E293B] dark:text-slate-200 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-[#2563EB] hover:text-[#2563EB] hover:shadow-lg focus:outline-none focus:ring-4 focus:ring-blue-100"
            >
              See Features
            </a>
          </div>

          {onLogin && (
            <button
              type="button"
              onClick={onLogin}
              className="mt-5 text-sm font-black text-[#2563EB] transition-all duration-200 hover:text-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-100"
            >
              Already have access? Login to your clinical dashboard
            </button>
          )}

          <div className="mt-10 grid max-w-xl grid-cols-3 gap-4">
            {[
              ["2 min", "clinical workflow"],
              ["24/7", "risk insights"],
              ["99.9%", "uptime target"],
            ].map(([value, label]) => (
              <div
                key={value}
                className="rounded-2xl bg-white/75 dark:bg-slate-900/75 p-4 shadow-sm ring-1 ring-slate-200/70 dark:ring-slate-800 backdrop-blur"
              >
                <p className="text-2xl font-black text-[#1E293B] dark:text-slate-100">
                  {value}
                </p>
                <p className="mt-1 text-xs font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
                  {label}
                </p>
              </div>
            ))}
          </div>
        </motion.div>

        <motion.div
          variants={fadeUp}
          initial="hidden"
          animate="visible"
          transition={{ duration: 0.5, delay: 0.1, ease: "easeOut" }}
        >
          {dashboardPreview ?? <DashboardPreview />}
        </motion.div>
      </div>

      <div className="flex justify-center pt-16">
        <div className="flex flex-col items-center gap-2 text-slate-400 dark:text-slate-500">
          <span className="text-xs font-semibold uppercase tracking-[0.18em]">
            Scroll
          </span>
          <div className="flex flex-col items-center gap-1">
            <div className="h-8 w-[1px] bg-gradient-to-b from-[#2563EB] to-transparent" />
            <ChevronDown className="h-4 w-4 animate-bounce" />
          </div>
        </div>
      </div>
    </section>
  );
}

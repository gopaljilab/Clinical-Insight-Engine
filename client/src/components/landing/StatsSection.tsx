import React from "react";
import { Database, Gauge, Layers, SlidersHorizontal } from "lucide-react";
import { CountUp } from "@/components/landing/ScrollEffects";

const stats = [
  {
    icon: Database,
    renderValue: () => <CountUp to={1000} />,
    label: "Bundled sample records",
    sublabel: "Rows in diabetes_dataset.csv",
  },
  {
    icon: Gauge,
    renderValue: () => <CountUp to={100} prefix="0–" />,
    label: "Risk score scale",
    sublabel: "Logistic regression output",
  },
  {
    icon: SlidersHorizontal,
    renderValue: () => <span>8</span>,
    label: "Required clinical inputs",
    sublabel: "+ 2 optional lab markers",
  },
  {
    icon: Layers,
    renderValue: () => <span>3</span>,
    label: "Risk tiers",
    sublabel: "Low, Moderate, and High",
  },
];

export default function StatsSection() {
  return (
    <section className="px-5 py-20 sm:px-6 lg:px-8 border-b border-slate-100 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-900/20">
      <div className="mx-auto max-w-7xl">
        <div className="mx-auto max-w-3xl text-center">
          <p className="text-sm font-black uppercase tracking-[0.18em] text-[#2563EB]">
            System Specifications
          </p>
          <h2 className="mt-4 text-3xl font-black tracking-tight text-[#1E293B] dark:text-slate-100 sm:text-4xl">
            Verified model inputs and output ranges
          </h2>
        </div>

        <div className="mt-14 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((stat) => {
            const Icon = stat.icon;
            return (
              <div
                key={stat.label}
                className="rounded-2xl bg-white dark:bg-slate-900/60 p-8 text-center shadow-sm ring-1 ring-slate-200/80 dark:ring-slate-800"
              >
                <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 dark:bg-blue-950/50 text-[#2563EB] dark:text-blue-400">
                  <Icon className="h-6 w-6" aria-hidden="true" />
                </div>
                <p className="text-3xl font-black text-[#1E293B] dark:text-slate-100">
                  {stat.renderValue()}
                </p>
                <p className="mt-1 font-bold text-slate-700 dark:text-slate-200">
                  {stat.label}
                </p>
                <p className="mt-1 text-xs font-semibold uppercase tracking-[0.1em] text-slate-500 dark:text-slate-400">
                  {stat.sublabel}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

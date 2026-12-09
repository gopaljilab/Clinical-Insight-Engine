import React from "react";
import { Database, Gauge, Layers, SlidersHorizontal } from "lucide-react";
import { CountUp, Reveal, StaggerGroup, StaggerItem } from "@/components/landing/ScrollEffects";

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
    <section className="px-5 py-20 sm:px-6 lg:px-8 border-b border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/20">
      <div className="mx-auto max-w-7xl">
        <Reveal className="mx-auto max-w-3xl text-center">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#2563EB]">
            System Specifications
          </p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#0F172A] dark:text-slate-100 sm:text-4xl">
            Verified model inputs and output ranges
          </h2>
        </Reveal>

        <StaggerGroup className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((stat) => {
            const Icon = stat.icon;
            return (
              <StaggerItem key={stat.label} className="h-full">
                <div className="h-full rounded-2xl bg-white dark:bg-slate-900/60 p-6 sm:p-7 text-center shadow-xs border border-slate-200 dark:border-slate-800 transition-colors hover:border-blue-300/70 dark:hover:border-blue-800">
                  <div className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950/60 text-[#2563EB] dark:text-blue-400 border border-blue-100 dark:border-blue-900/50">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <p className="text-3xl sm:text-4xl font-bold tracking-tight text-[#0F172A] dark:text-slate-100 tabular-nums">
                    {stat.renderValue()}
                  </p>
                  <p className="mt-2 text-sm font-bold text-[#0F172A] dark:text-slate-200">
                    {stat.label}
                  </p>
                  <p className="mt-1 text-xs font-medium uppercase tracking-[0.08em] text-[#64748B] dark:text-slate-400">
                    {stat.sublabel}
                  </p>
                </div>
              </StaggerItem>
            );
          })}
        </StaggerGroup>
      </div>
    </section>
  );
}

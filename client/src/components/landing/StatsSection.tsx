import React from "react";
import { motion } from "framer-motion";
import { BarChart3, Clock, TrendingUp, Users } from "lucide-react";

const fadeUp = {
  hidden: { opacity: 0, y: 18 },
  visible: { opacity: 1, y: 0 },
};

const stats = [
  { icon: Clock, value: "30s", label: "Assessment time", sublabel: "Per patient" },
  { icon: TrendingUp, value: "94%", label: "Prediction accuracy", sublabel: "Validated cohort" },
  { icon: Users, value: "2,400+", label: "Patients monitored", sublabel: "Active tracking" },
  { icon: BarChart3, value: "-38%", label: "High-risk reduction", sublabel: "6-month cohort" },
];

export default function StatsSection() {
  return (
    <section className="px-5 py-20 sm:px-6 lg:px-8 border-b border-slate-100 dark:border-slate-800 bg-slate-50/30 dark:bg-slate-900/10">
      <div className="mx-auto max-w-7xl">
        <motion.div
          className="mx-auto max-w-3xl text-center"
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.4 }}
        >
          <p className="text-sm font-black uppercase tracking-[0.18em] text-[#2563EB]">
            Real-World Impact
          </p>
          <h2 className="mt-4 text-3xl font-black tracking-tight text-[#1E293B] dark:text-slate-100 sm:text-4xl">
            Proven outcomes across clinical settings
          </h2>
        </motion.div>

        <div className="mt-14 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((stat, index) => {
            const Icon = stat.icon;
            return (
              <motion.div
                key={stat.label}
                className="rounded-2xl bg-white dark:bg-slate-900/40 border border-transparent dark:border-slate-850/50 p-8 text-center shadow-sm ring-1 ring-slate-200/70 dark:ring-slate-800"
                variants={fadeUp}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.35, delay: index * 0.08 }}
              >
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 dark:bg-blue-950/40 text-[#2563EB] mb-4">
                  <Icon className="h-6 w-6" aria-hidden="true" />
                </div>
                <p className="text-3xl font-black text-[#1E293B] dark:text-slate-100">
                  {stat.value}
                </p>
                <p className="mt-1 font-bold text-slate-600 dark:text-slate-400">
                  {stat.label}
                </p>
                <p className="mt-0.5 text-xs font-semibold uppercase tracking-[0.1em] text-slate-400 dark:text-slate-500">
                  {stat.sublabel}
                </p>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

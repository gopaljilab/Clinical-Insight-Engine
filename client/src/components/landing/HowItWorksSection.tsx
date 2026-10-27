import React from "react";
import { motion } from "framer-motion";
import { ArrowRight, ClipboardList, Sparkles, Target } from "lucide-react";

const fadeUp = {
  hidden: { opacity: 0, y: 18 },
  visible: { opacity: 1, y: 0 },
};

const steps = [
  {
    step: "01",
    title: "Swift Intake",
    icon: ClipboardList,
    description:
      "Input patient vitals—BMI, HbA1c, and blood pressure—directly into the intake module in less than 30 seconds.",
  },
  {
    step: "02",
    title: "AI Risk Generation",
    icon: Sparkles,
    description:
      "The engine instantly processes biochemical and physiological markers to generate a precise cardiometabolic risk projection.",
  },
  {
    step: "03",
    title: "Co-Created Smart Goals",
    icon: Target,
    description:
      "Generate and review collaborative target plans with the patient during the consult to improve long-term engagement and outcomes.",
  },
];

export default function HowItWorksSection() {
  return (
    <section
      id="workflow"
      className="px-5 py-20 sm:px-6 lg:px-8 border-b border-slate-100 dark:border-slate-800 bg-slate-50/30 dark:bg-slate-900/10"
    >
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
            Clinical Protocol
          </p>
          <h2 className="mt-4 text-3xl font-black tracking-tight text-[#1E293B] dark:text-slate-100 sm:text-4xl">
            How It Integrates Workflow
          </h2>
          <p className="mt-5 text-lg leading-8 text-slate-600 dark:text-slate-400">
            A seamless, three-step clinical protocol designed to fit into a
            standard 2-minute patient consultation.
          </p>
        </motion.div>

        <div className="mt-14 grid gap-6 md:grid-cols-3 relative">
          {steps.map((item, index) => {
            const Icon = item.icon;
            return (
              <motion.article
                key={item.title}
                className="relative group rounded-2xl bg-slate-900/90 dark:bg-slate-900/40 border border-slate-800 p-6 shadow-xl backdrop-blur-sm transition-all duration-200 hover:-translate-y-1 overflow-hidden"
                variants={fadeUp}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.35, delay: index * 0.08 }}
              >
                {/* Background decoration */}
                <div className="absolute -bottom-6 -right-2 text-7xl font-black text-slate-800/10 dark:text-slate-800/25 select-none transition-transform duration-300 group-hover:scale-110">
                  {item.step}
                </div>

                <div className="flex items-center justify-between mb-6">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-500/10 text-[#2563EB] dark:text-blue-400 border border-blue-500/20 transition-all duration-200 group-hover:scale-105 group-hover:bg-[#2563EB] group-hover:text-white">
                    <Icon className="h-6 w-6" aria-hidden="true" />
                  </div>

                  {index < 2 && (
                    <div className="hidden md:flex items-center gap-1 text-xs font-bold text-slate-500 uppercase tracking-widest">
                      <span>Next</span>
                      <ArrowRight className="h-3 w-3" />
                    </div>
                  )}
                </div>

                <h3 className="text-lg font-black text-white">
                  {item.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-slate-300">
                  {item.description}
                </p>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

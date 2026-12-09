import React from "react";
import { motion } from "framer-motion";
import { Activity, LineChart, Workflow } from "lucide-react";
import { VengeanceSpotlightCard } from "@/components/premium";

const fadeUp = {
  hidden: { opacity: 0, y: 18 },
  visible: { opacity: 1, y: 0 },
};

const featureCards = [
  {
    icon: Activity,
    title: "Instant Risk Modeling",
    description:
      "Process BMI, HbA1c, blood pressure, and vitals in seconds using AI-powered predictive analytics.",
  },
  {
    icon: LineChart,
    title: "Longitudinal Patient History",
    description:
      "Track patient risk progression over time with dynamic visual trend analysis and historical insights.",
  },
  {
    icon: Workflow,
    title: "Frictionless Clinical Workflow",
    description:
      "Designed alongside cardiologists to integrate seamlessly into a 2-minute consultation workflow.",
  },
];

export default function FeaturesSection() {
  return (
    <section
      id="features"
      className="px-5 py-20 sm:px-6 lg:px-8 border-b border-slate-100 dark:border-slate-800"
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
            Built for preventive care teams
          </p>
          <h2 className="mt-4 text-3xl font-black tracking-tight text-[#1E293B] dark:text-slate-100 sm:text-4xl">
            Risk assessment that fits the pace of modern clinics
          </h2>
          <p className="mt-5 text-lg leading-8 text-slate-600 dark:text-slate-400">
            Clinical Insight turns routine patient inputs into clear,
            explainable guidance for clinicians and patient-facing
            conversations.
          </p>
        </motion.div>

        <div className="mt-14 grid gap-6 md:grid-cols-3">
          {featureCards.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <motion.div
                key={feature.title}
                variants={fadeUp}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.35, delay: index * 0.08 }}
              >
                <VengeanceSpotlightCard className="group h-full rounded-2xl bg-white dark:bg-slate-900/40 border border-transparent dark:border-slate-850/50 p-8 shadow-sm shadow-slate-900/5 transition-all duration-200 hover:-translate-y-1 hover:shadow-2xl hover:shadow-blue-950/10">
                  <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 dark:bg-blue-950/40 text-[#2563EB] transition-all duration-200 group-hover:scale-105 group-hover:bg-[#2563EB] group-hover:text-white">
                    <Icon className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <h3 className="text-xl font-black text-[#1E293B] dark:text-slate-100">
                    {feature.title}
                  </h3>
                  <p className="mt-4 leading-7 text-slate-600 dark:text-slate-400">
                    {feature.description}
                  </p>
                </VengeanceSpotlightCard>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

import React from "react";
import { ArrowRight, ClipboardList, Sparkles, Target } from "lucide-react";

const steps = [
  {
    step: "01",
    title: "Enter the markers",
    icon: ClipboardList,
    description:
      "Provide the 8 required demographic and biomarker inputs (age, gender, hypertension, heart disease, smoking history, BMI, HbA1c, and blood glucose) plus optional insulin and skin thickness.",
  },
  {
    step: "02",
    title: "Inspect feature drivers",
    icon: Sparkles,
    description:
      "The standardized scikit-learn LogisticRegression model evaluates each marker and surfaces per-feature impact scores.",
  },
  {
    step: "03",
    title: "Review Dual-View output",
    icon: Target,
    description:
      "Compare the 0–100 probability score for clinicians with plain-language Low, Moderate, or High tiers for patients.",
  },
];

export default function HowItWorksSection() {
  return (
    <section
      id="workflow"
      className="px-5 py-20 sm:px-6 lg:px-8 border-b border-slate-100 dark:border-slate-800 bg-slate-50/30 dark:bg-slate-900/10"
    >
      <div className="mx-auto max-w-7xl">
        <div className="mx-auto max-w-3xl text-center">
          <p className="text-sm font-black uppercase tracking-[0.18em] text-[#2563EB]">
            How It Works
          </p>
          <h2 className="mt-4 text-3xl font-black tracking-tight text-[#1E293B] dark:text-slate-100 sm:text-4xl">
            From routine markers to an explainable score
          </h2>
          <p className="mt-5 text-lg leading-8 text-slate-600 dark:text-slate-300">
            A three-step educational pipeline connecting form or FHIR R4 inputs
            with explainable risk categories.
          </p>
        </div>

        <div className="mt-14 grid gap-6 md:grid-cols-3 relative">
          {steps.map((item, index) => {
            const Icon = item.icon;
            return (
              <article
                key={item.title}
                className="relative rounded-2xl bg-slate-900 border border-slate-800 p-6 shadow-xl overflow-hidden"
              >
                <div className="flex items-center justify-between mb-6">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-500/10 text-blue-400 border border-blue-500/20">
                    <Icon className="h-6 w-6" aria-hidden="true" />
                  </div>

                  {index < 2 && (
                    <div className="hidden md:flex items-center gap-1 text-xs font-bold text-slate-400 uppercase tracking-widest">
                      <span>Next</span>
                      <ArrowRight className="h-3 w-3" aria-hidden="true" />
                    </div>
                  )}
                </div>

                <h3 className="text-lg font-black text-white">
                  {item.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-slate-300">
                  {item.description}
                </p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

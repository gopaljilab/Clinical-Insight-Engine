import React from "react";
import { Activity, FileCode2, LineChart } from "lucide-react";

const featureCards = [
  {
    icon: Activity,
    title: "Interpretable Risk Modeling",
    description:
      "Evaluates age, gender, BMI, HbA1c, blood glucose, smoking history, hypertension (yes/no), and heart disease—plus optional insulin and skin thickness—using logistic regression.",
  },
  {
    icon: LineChart,
    title: "Dual-View & Counterfactuals",
    description:
      "Separates quantitative factor contributions for clinicians from Low/Moderate/High guidance for patients, paired with timestamped assessment history and counterfactual what-if exploration.",
  },
  {
    icon: FileCode2,
    title: "FHIR R4 & Batch Workflows",
    description:
      "Ingests FHIR R4 JSON Bundles (Patient, Observation, DocumentReference) with highlighted source snippets, plus CSV import/export and client-side PDF reports.",
  },
];

export default function FeaturesSection() {
  return (
    <section
      id="features"
      className="px-5 py-20 sm:px-6 lg:px-8 border-b border-slate-100 dark:border-slate-800"
    >
      <div className="mx-auto max-w-7xl">
        <div className="mx-auto max-w-3xl text-center">
          <p className="text-sm font-black uppercase tracking-[0.18em] text-[#2563EB]">
            Implemented Capabilities
          </p>
          <h2 className="mt-4 text-3xl font-black tracking-tight text-[#1E293B] dark:text-slate-100 sm:text-4xl">
            Built for transparent metabolic risk exploration
          </h2>
          <p className="mt-5 text-lg leading-8 text-slate-600 dark:text-slate-300">
            Clinical Insight connects a React assessment workspace, Express API,
            and Python ML pipeline into one inspectable research flow.
          </p>
        </div>

        <div className="mt-14 grid gap-6 md:grid-cols-3">
          {featureCards.map((feature) => {
            const Icon = feature.icon;
            return (
              <div
                key={feature.title}
                className="h-full rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-8 shadow-sm"
              >
                <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 dark:bg-blue-950/50 text-[#2563EB] dark:text-blue-400">
                  <Icon className="h-6 w-6" aria-hidden="true" />
                </div>
                <h3 className="text-xl font-black text-[#1E293B] dark:text-slate-100">
                  {feature.title}
                </h3>
                <p className="mt-4 leading-7 text-slate-600 dark:text-slate-300">
                  {feature.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

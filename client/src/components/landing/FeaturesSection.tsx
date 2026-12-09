import React from "react";
import { Activity, FileCode2, LineChart } from "lucide-react";
import { Reveal, StaggerGroup, StaggerItem } from "@/components/landing/ScrollEffects";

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
      className="scroll-mt-20 px-5 py-20 sm:px-6 lg:px-8 border-b border-slate-100 dark:border-slate-800"
    >
      <div className="mx-auto max-w-7xl">
        <Reveal className="mx-auto max-w-3xl text-center">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#2563EB]">
            Implemented Capabilities
          </p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#0F172A] dark:text-slate-100 sm:text-4xl">
            Built for transparent metabolic risk exploration
          </h2>
          <p className="mt-4 text-base sm:text-lg leading-7 text-[#64748B] dark:text-slate-300">
            Clinical Insight connects a React assessment workspace, Express API,
            and Python ML pipeline into one inspectable research flow.
          </p>
        </Reveal>

        <StaggerGroup className="mt-12 grid gap-6 md:grid-cols-3">
          {featureCards.map((feature) => {
            const Icon = feature.icon;
            return (
              <StaggerItem key={feature.title} className="h-full">
                <div className="h-full flex flex-col rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-6 sm:p-7 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-300/80 dark:hover:border-blue-800 hover:shadow-md">
                  <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950/60 text-[#2563EB] dark:text-blue-400 border border-blue-100 dark:border-blue-900/50">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="text-lg font-bold text-[#0F172A] dark:text-slate-100">
                    {feature.title}
                  </h3>
                  <p className="mt-3 text-sm sm:text-base leading-6 text-[#64748B] dark:text-slate-300">
                    {feature.description}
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

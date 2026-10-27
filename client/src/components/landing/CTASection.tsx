import React from "react";
import { BookOpen, Mail, MessageSquare, Stethoscope } from "lucide-react";

const options = [
  {
    icon: Mail,
    title: "Request a Demo",
    desc: "See Clinical Insight in action with a personalized walkthrough for your clinical team.",
    href: "mailto:support@clinicalinsight.org",
    label: "support@clinicalinsight.org",
  },
  {
    icon: BookOpen,
    title: "Read the Docs",
    desc: "Explore our comprehensive API documentation, integration guides, and clinical validation data.",
    href: "#",
    label: "View Documentation",
  },
  {
    icon: MessageSquare,
    title: "Have Questions?",
    desc: "Our clinical support team is standing by to answer any questions about deployment and workflows.",
    href: "mailto:support@clinicalinsight.org",
    label: "Ask a Question",
  },
];

export default function CTASection() {
  return (
    <section id="pricing" className="px-5 pb-20 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="grid items-center gap-8 rounded-[2rem] bg-[#1E293B] p-8 text-white shadow-2xl shadow-slate-900/15 md:grid-cols-[1fr_auto] md:p-10">
          <div>
            <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-bold text-blue-100">
              <Stethoscope className="h-4 w-4" aria-hidden="true" />
              Clinic-ready rollout
            </div>
            <h2 className="text-3xl font-black tracking-tight text-white sm:text-4xl">
              Bring preventive risk intelligence into every consultation.
            </h2>
            <p className="mt-4 max-w-2xl text-base leading-7 text-slate-300">
              Flexible demo plans for clinics, hospitals, and digital health
              teams evaluating AI-assisted cardiometabolic screening.
            </p>
          </div>
          <a
            href="mailto:support@clinicalinsight.org"
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-white px-6 py-4 text-base font-black text-[#1E293B] shadow-lg transition-all duration-200 hover:-translate-y-0.5 hover:scale-[1.02] hover:bg-blue-50 focus:outline-none focus:ring-4 focus:ring-white/30"
          >
            Contact Sales
            <Mail className="h-5 w-5 text-[#2563EB]" aria-hidden="true" />
          </a>
        </div>

        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {options.map((option) => {
            const Icon = option.icon;
            return (
              <a
                key={option.title}
                href={option.href}
                className="group rounded-2xl bg-white dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800 p-6 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:border-[#2563EB]/30"
              >
                <div className="flex items-center gap-3 mb-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950/40 text-[#2563EB] group-hover:bg-[#2563EB] group-hover:text-white transition-all duration-200">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <p className="text-sm font-black text-[#1E293B] dark:text-slate-100">
                    {option.title}
                  </p>
                </div>
                <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">
                  {option.desc}
                </p>
                <p className="mt-3 text-xs font-bold text-[#2563EB] group-hover:text-blue-700 transition-colors">
                  {option.label} &rarr;
                </p>
              </a>
            );
          })}
        </div>
      </div>
    </section>
  );
}

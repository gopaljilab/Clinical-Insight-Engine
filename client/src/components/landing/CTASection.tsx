import React from "react";
import { ArrowUpRight, BookOpen, Code2, MessageSquare } from "lucide-react";
import { Reveal, StaggerGroup, StaggerItem } from "@/components/landing/ScrollEffects";

const options = [
  {
    icon: ArrowUpRight,
    title: "Request a Demo",
    desc: "Open a thread on GitHub Issues to ask for a walkthrough of the assessment workspace and Dual-View reports.",
    href: "https://github.com/gopaljilab/Clinical-Insight-Engine/issues",
    label: "Open GitHub Issues",
    external: true,
  },
  {
    icon: BookOpen,
    title: "Read the Docs",
    desc: "Review the repository README for API endpoints, FHIR R4 bundle ingestion examples, and Python setup.",
    href: "https://github.com/gopaljilab/Clinical-Insight-Engine#readme",
    label: "View Repository README",
    external: true,
  },
  {
    icon: MessageSquare,
    title: "Have Questions?",
    desc: "Questions about the dataset, model configuration, or FHIR parser? Ask on the repository's Issues page.",
    href: "https://github.com/gopaljilab/Clinical-Insight-Engine/issues",
    label: "Ask a Question",
    external: true,
  },
];

export default function CTASection() {
  return (
    <section id="contact" className="scroll-mt-20 px-5 py-20 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <Reveal>
          <div className="grid items-center gap-8 rounded-2xl sm:rounded-3xl bg-[#0F172A] p-7 text-white shadow-xl md:grid-cols-[1fr_auto] md:p-10">
            <div>
              <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-bold text-blue-100">
                <Code2 className="h-4 w-4" aria-hidden="true" />
                Educational &amp; Research Prototype
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
                Explore interpretable risk scoring in your own environment.
              </h2>
              <p className="mt-3 max-w-2xl text-sm sm:text-base leading-7 text-slate-300">
                Inspect the scikit-learn pipeline, test FHIR R4 bundle ingestion,
                and compare Clinician vs. Patient risk views. Research prototype
                for education. Not a medical device.
              </p>
            </div>
            <a
              href="https://github.com/gopaljilab/Clinical-Insight-Engine/issues"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm sm:text-base font-bold text-[#0F172A] shadow-sm transition-colors hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-300"
            >
              Request a Demo
              <ArrowUpRight className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
            </a>
          </div>
        </Reveal>

        <StaggerGroup className="mt-6 grid gap-4 md:grid-cols-3">
          {options.map((option) => {
            const Icon = option.icon;
            return (
              <StaggerItem key={option.title} className="h-full">
                <a
                  href={option.href}
                  target={option.external ? "_blank" : undefined}
                  rel={option.external ? "noreferrer" : undefined}
                  className="group flex flex-col justify-between h-full rounded-2xl bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 p-6 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[#2563EB]/60 hover:shadow-md focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-300"
                >
                  <div>
                    <div className="flex items-center gap-3 mb-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950/60 text-[#2563EB] dark:text-blue-400">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <p className="text-sm font-bold text-[#0F172A] dark:text-slate-100">
                        {option.title}
                      </p>
                    </div>
                    <p className="text-xs sm:text-sm leading-6 text-[#64748B] dark:text-slate-300">
                      {option.desc}
                    </p>
                  </div>
                  <p className="mt-4 text-xs font-bold text-[#2563EB] dark:text-blue-400">
                    {option.label} &rarr;
                  </p>
                </a>
              </StaggerItem>
            );
          })}
        </StaggerGroup>
      </div>
    </section>
  );
}

import React, { useState } from "react";
import { useLocation } from "wouter";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  FileCode2,
  Github,
  HeartPulse,
  Linkedin,
  Menu,
  MessageSquare,
  ShieldCheck,
  X,
} from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";
import HeroSection from "@/components/landing/HeroSection";
import FeaturesSection from "@/components/landing/FeaturesSection";
import StatsSection from "@/components/landing/StatsSection";
import CTASection from "@/components/landing/CTASection";
import {
  FaqItem,
  Reveal,
  ScrollProgress,
  ScrollRiskStory,
  StaggerGroup,
  StaggerItem,
} from "@/components/landing/ScrollEffects";

const navLinks = [
  { href: "#features", label: "Features" },
  { href: "#workflow", label: "Workflow" },
  { href: "#architecture", label: "Model & Privacy" },
  { href: "#faq", label: "FAQ" },
];

const capabilityBadges = [
  { icon: ShieldCheck, label: "Optional PHI Redaction" },
  { icon: FileCode2, label: "FHIR R4 Bundle Support" },
  { icon: CheckCircle2, label: "Balanced Logistic Regression" },
];

const footerLinks = [
  { href: "/privacy-policy", label: "Privacy Policy", external: false },
  { href: "/terms", label: "Terms", external: false },
  {
    href: "https://github.com/gopaljilab/Clinical-Insight-Engine/issues",
    label: "Contact",
    external: true,
  },
];

const socialLinks = [
  {
    href: "https://www.linkedin.com/in/guptagopal001/",
    icon: Linkedin,
    label: "LinkedIn",
  },
  {
    href: "https://github.com/gopaljilab/Clinical-Insight-Engine",
    icon: Github,
    label: "GitHub",
  },
  {
    href: "https://github.com/gopaljilab/Clinical-Insight-Engine/issues",
    icon: MessageSquare,
    label: "GitHub Issues",
  },
];

const faqs = [
  {
    q: "How is sensitive patient data handled?",
    a: "The Python ML pipeline supports optional privacy-preserving PHI redaction (enabled by default via ENABLE_PHI_REDACTION) and sanitizes text streams before processing. Because this project is an educational and research prototype, it is not HIPAA, GDPR, or SOC 2 certified and should not be used with real identifiable patient data.",
  },
  {
    q: "Can I export reports as PDFs or CSV?",
    a: "Yes. Assessment results support client-side PDF export for individual patient/clinician views, and assessment history records can be exported or batch-imported via CSV.",
  },
  {
    q: "How does the model compute risk?",
    a: "analyze.py trains and runs a scikit-learn LogisticRegression classifier with balanced class weights and StandardScaler normalization across 8 required clinical parameters (age, gender, BMI, HbA1c, blood glucose, smoking history, hypertension, and heart disease) plus optional insulin and skin thickness, returning a 0–100 score and per-feature impact drivers.",
  },
  {
    q: "What data formats and integrations are supported?",
    a: "The backend accepts standard FHIR R4 JSON Bundles containing Patient, Observation, and DocumentReference resources via POST /api/ingest/fhir, alongside JSON REST endpoints and CSV batch import. Native Epic or Cerner EHR connectors are not included.",
  },
  {
    q: "What languages and clinical views are included?",
    a: "The web UI includes 6 localization bundles (English, Spanish, French, Hindi, Arabic, and Chinese), separate Clinician and Patient result views, and counterfactual what-if exploration. No dedicated native iOS or Android mobile app is shipped.",
  },
];

function BrandMark() {
  return (
    <div className="flex items-center gap-2.5 sm:gap-3">
      <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#2563EB] text-white shadow-lg shadow-blue-600/20 sm:h-11 sm:w-11">
        <ShieldCheck className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden="true" />
        <HeartPulse
          className="absolute -right-1 -top-1 h-4 w-4 sm:h-5 sm:w-5 rounded-full bg-white dark:bg-slate-950 p-0.5 text-[#2563EB]"
          aria-hidden="true"
        />
      </div>
      <div className="leading-tight">
        <p className="whitespace-nowrap text-base sm:text-lg font-black tracking-tight text-[#1E293B] dark:text-slate-100">
          Clinical Insight
        </p>
        <p className="whitespace-nowrap text-[10px] sm:text-xs font-semibold uppercase tracking-[0.12em] sm:tracking-[0.18em] text-slate-500 dark:text-slate-400">
          Decision Support
        </p>
      </div>
    </div>
  );
}

export default function Landing() {
  const [, setLocation] = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#F8FAFC] via-blue-50/40 to-white text-slate-600 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 dark:text-slate-300 transition-colors duration-200">
      <ScrollProgress />

      <header className="sticky top-0 z-50 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/90 dark:bg-slate-950/90 backdrop-blur-xl transition-colors duration-200">
        <nav
          aria-label="Primary navigation"
          className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8"
        >
          <a
            href="#"
            aria-label="Clinical Insight home"
            className="rounded-xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-300"
          >
            <BrandMark />
          </a>

          <div className="hidden items-center gap-6 lg:flex xl:gap-7">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="whitespace-nowrap rounded-lg px-2 py-1 text-sm font-semibold text-slate-600 dark:text-slate-300 transition-colors hover:text-[#2563EB] dark:hover:text-blue-400 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-300"
              >
                {link.label}
              </a>
            ))}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <ThemeToggle />

            <button
              type="button"
              onClick={() => setLocation("/login")}
              className="hidden rounded-xl px-4 py-2.5 text-sm font-semibold text-[#0F172A] dark:text-slate-200 transition-colors hover:bg-slate-100 dark:hover:bg-slate-900 hover:text-[#2563EB] dark:hover:text-blue-400 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-300 lg:inline-flex"
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => setLocation("/login")}
              className="hidden sm:inline-flex shrink-0 whitespace-nowrap items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2.5 text-sm font-bold text-white shadow-xs transition-colors hover:bg-[#1D4ED8] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-300"
            >
              Get Started
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((open) => !open)}
              aria-expanded={mobileMenuOpen}
              aria-controls="landing-mobile-nav"
              aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-300 lg:hidden"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </nav>

        {mobileMenuOpen && (
          <div
            id="landing-mobile-nav"
            className="border-t border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-950 px-4 py-3 space-y-1 lg:hidden"
          >
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-10 items-center rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900 hover:text-[#2563EB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                {link.label}
              </a>
            ))}
            <div className="pt-2 mt-2 border-t border-slate-100 dark:border-slate-800 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setLocation("/login");
                }}
                className="flex w-full min-h-10 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm font-semibold text-[#0F172A] dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-900"
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setLocation("/login");
                }}
                className="flex sm:hidden w-full min-h-10 items-center justify-center gap-2 rounded-lg bg-[#2563EB] px-3 py-2 text-sm font-bold text-white hover:bg-[#1D4ED8]"
              >
                Get Started
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </header>

      <main>
        <HeroSection onLogin={() => setLocation("/login")} />

        {/* Problem / Solution Narrative */}
        <section className="px-5 py-20 sm:px-6 lg:px-8 border-b border-slate-100 dark:border-slate-800">
          <div className="mx-auto max-w-7xl">
            <Reveal className="mx-auto max-w-3xl text-center">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#2563EB]">
                Design Motivation
              </p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#0F172A] dark:text-slate-100 sm:text-4xl">
                Why interpretable risk exploration matters
              </h2>
            </Reveal>

            <StaggerGroup className="mt-12 grid gap-6 md:grid-cols-2">
              <StaggerItem className="h-full">
                <div className="h-full rounded-2xl bg-white dark:bg-slate-900/60 border border-red-200/80 dark:border-red-900/40 p-7 shadow-xs">
                  <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 dark:bg-red-950/40 text-[#DC2626] dark:text-red-400">
                    <AlertTriangle className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="text-lg font-bold text-[#0F172A] dark:text-slate-100">
                    Common Gaps in Risk Tools
                  </h3>
                  <ul className="mt-5 space-y-3.5">
                    {[
                      "Opaque risk models often surface a percentage without showing which biomarkers contributed",
                      "Patient demographics, vitals, and lab notes are frequently split across forms, CSVs, and FHIR bundles",
                      "Single-view outputs rarely separate quantitative details for clinicians from plain-language context for patients",
                    ].map((item) => (
                      <li key={item} className="flex gap-3">
                        <span className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/40 text-[#DC2626] dark:text-red-400">
                          <X className="h-3 w-3" aria-hidden="true" />
                        </span>
                        <span className="text-sm leading-6 text-[#64748B] dark:text-slate-300">
                          {item}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </StaggerItem>

              <StaggerItem className="h-full">
                <div className="h-full rounded-2xl bg-white dark:bg-slate-900/60 border border-emerald-200/80 dark:border-emerald-900/40 p-7 shadow-xs">
                  <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-[#16A34A] dark:text-emerald-400">
                    <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="text-lg font-bold text-[#0F172A] dark:text-slate-100">
                    How Clinical Insight Approaches It
                  </h3>
                  <ul className="mt-5 space-y-3.5">
                    {[
                      "Linear logistic regression weights quantify each input's impact alongside a 0–100 score",
                      "Unified assessment form, bulk CSV importer, and FHIR R4 parser consolidate routine markers",
                      "Dual-View results toggle between factor-level metrics and plain-language risk tiers",
                    ].map((item) => (
                      <li key={item} className="flex gap-3">
                        <span className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-900/40 text-[#16A34A] dark:text-emerald-400">
                          <Check className="h-3 w-3" aria-hidden="true" />
                        </span>
                        <span className="text-sm leading-6 text-[#64748B] dark:text-slate-300">
                          {item}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </StaggerItem>
            </StaggerGroup>
          </div>
        </section>

        {/* Technical Capabilities Bar */}
        <section
          id="safeguards"
          className="scroll-mt-20 bg-slate-100/80 dark:bg-slate-900/30 px-5 py-8 sm:px-6 lg:px-8"
        >
          <Reveal className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-5 rounded-2xl bg-white/95 dark:bg-slate-900/90 px-5 py-5 shadow-xs border border-slate-200/80 dark:border-slate-800 backdrop-blur lg:flex-row">
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              {capabilityBadges.map((badge) => {
                const Icon = badge.icon;
                return (
                  <div
                    key={badge.label}
                    className="flex items-center gap-2 rounded-full bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 px-3.5 py-1.5 text-xs sm:text-sm font-semibold text-[#0F172A] dark:text-slate-200"
                  >
                    <Icon
                      className="h-4 w-4 text-[#2563EB]"
                      aria-hidden="true"
                    />
                    {badge.label}
                  </div>
                );
              })}
            </div>
            <p className="text-center text-xs sm:text-sm font-semibold text-[#64748B] dark:text-slate-300 lg:text-right">
              Research prototype for education. Not a medical device.
            </p>
          </Reveal>
        </section>

        <FeaturesSection />

        <StatsSection />

        {/* The ONE signature scroll-driven moment */}
        <ScrollRiskStory />

        {/* Model Transparency & Privacy */}
        <section
          id="architecture"
          className="scroll-mt-20 px-5 py-20 sm:px-6 lg:px-8 border-b border-slate-100 dark:border-slate-800"
        >
          <div className="mx-auto max-w-7xl">
            <div className="grid gap-12 lg:grid-cols-2 items-center">
              <Reveal>
                <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6 text-white shadow-lg">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4 mb-5">
                  <div>
                    <h3 className="text-base font-black text-white">
                      ML Pipeline Summary
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Verified configuration from analyze.py &amp; schema
                    </p>
                  </div>
                  <span className="inline-flex items-center rounded-full bg-blue-500/15 px-3 py-1 text-xs font-bold text-blue-300 border border-blue-500/20">
                    diabetes-logreg-v1
                  </span>
                </div>

                <dl className="space-y-4 text-sm">
                  <div className="flex flex-col gap-1 border-b border-slate-800 pb-3 sm:flex-row sm:justify-between">
                    <dt className="text-slate-400">Estimator</dt>
                    <dd className="font-semibold text-white">
                      LogisticRegression (balanced class weights)
                    </dd>
                  </div>
                  <div className="flex flex-col gap-1 border-b border-slate-800 pb-3 sm:flex-row sm:justify-between">
                    <dt className="text-slate-400">Feature Scaling</dt>
                    <dd className="font-semibold text-white">
                      StandardScaler across numeric labs
                    </dd>
                  </div>
                  <div className="flex flex-col gap-1 border-b border-slate-800 pb-3 sm:flex-row sm:justify-between">
                    <dt className="text-slate-400">Required Inputs (8)</dt>
                    <dd className="font-semibold text-white sm:text-right">
                      Age, gender, hypertension, heart disease, smoking history,
                      BMI, HbA1c, blood glucose
                    </dd>
                  </div>
                  <div className="flex flex-col gap-1 border-b border-slate-800 pb-3 sm:flex-row sm:justify-between">
                    <dt className="text-slate-400">Optional Inputs (2)</dt>
                    <dd className="font-semibold text-white">
                      Insulin, skin thickness
                    </dd>
                  </div>
                  <div className="flex flex-col gap-1 sm:flex-row sm:justify-between">
                    <dt className="text-slate-400">Risk Tiers</dt>
                    <dd className="font-semibold text-white">
                      Low (&lt;30) · Moderate (30–59) · High (≥60)
                    </dd>
                  </div>
                </dl>

                <p className="mt-5 rounded-xl border border-slate-800 bg-slate-950/70 p-3 text-xs leading-5 text-slate-300">
                  Trained on the bundled sample dataset (diabetes_dataset.csv)
                  for research demos; no prospective clinical validation or
                  regulatory clearance is claimed.
                </p>
              </div>
              </Reveal>

              <Reveal delay={0.08}>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#2563EB]">
                  Model &amp; Privacy
                </p>
                <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#0F172A] dark:text-slate-100 sm:text-4xl">
                  Inspectable logic, clear boundaries
                </h2>

                <p className="mt-5 text-base leading-7 text-[#64748B] dark:text-slate-300">
                  Every prediction exposes how each encoded input pushed the
                  logistic regression score upward or downward, avoiding
                  black-box percentages.
                </p>

                <div className="mt-8 space-y-4">
                  {[
                    {
                      title: "Per-Feature Attribution",
                      desc: "See how HbA1c, BMI, blood glucose, age, hypertension (yes/no), heart disease, and smoking history shape each score.",
                    },
                    {
                      title: "Counterfactual Exploration",
                      desc: "Test how adjustments to modifiable numeric markers affect modeled risk inside the Counterfactual Analysis view.",
                    },
                    {
                      title: "FHIR R4 Source Citations",
                      desc: "When DocumentReference clinical notes are ingested via /api/ingest/fhir, matched phrases are highlighted in context.",
                    },
                    {
                      title: "Optional PHI Redaction & Sanitization",
                      desc: "ENABLE_PHI_REDACTION redacts sensitive note patterns and strips control characters before Python model inference.",
                    },
                  ].map((bullet) => (
                    <div key={bullet.title} className="flex gap-4">
                      <div className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-500/10 text-[#2563EB] dark:text-blue-400 border border-blue-500/20">
                        <Check className="h-3 w-3" aria-hidden="true" />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-[#0F172A] dark:text-slate-100">
                          {bullet.title}
                        </h3>
                        <p className="text-sm text-[#64748B] dark:text-slate-400 mt-0.5">
                          {bullet.desc}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </Reveal>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section
          id="faq"
          className="scroll-mt-20 px-5 py-20 sm:px-6 lg:px-8 border-b border-slate-100 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-900/20"
        >
          <div className="mx-auto max-w-4xl">
            <Reveal className="text-center mb-12">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#2563EB]">
                FAQ
              </p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#0F172A] dark:text-slate-100 sm:text-4xl">
                Frequently Asked Questions
              </h2>
              <p className="mt-3 text-base text-[#64748B] dark:text-slate-300">
                Answers verified directly against the repository documentation
                and implementation.
              </p>
            </Reveal>

            <Reveal delay={0.08} className="space-y-4">
              {faqs.map((faq) => (
                <FaqItem key={faq.q} question={faq.q}>
                  {faq.a}
                </FaqItem>
              ))}
            </Reveal>
          </div>
        </section>

        <CTASection />
      </main>

      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-5 py-10 sm:px-6 lg:px-8 transition-colors duration-200">
        <Reveal className="mx-auto flex max-w-7xl flex-col gap-8 md:flex-row md:items-center md:justify-between">
          <div>
            <BrandMark />
            <p className="mt-4 max-w-md text-sm leading-6 text-slate-600 dark:text-slate-400">
              Copyright 2026 Clinical Insight Engine. Research prototype for
              education. Not a medical device.
            </p>
          </div>

          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            {footerLinks.map((link) => (
              <a
                key={link.label}
                href={link.href}
                target={link.external ? "_blank" : undefined}
                rel={link.external ? "noreferrer" : undefined}
                className="rounded-lg px-2 py-1 text-sm font-bold text-slate-600 dark:text-slate-400 transition-colors hover:text-[#2563EB] dark:hover:text-blue-400 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-300"
              >
                {link.label}
              </a>
            ))}
            <div className="flex items-center gap-3">
              {socialLinks.map((social) => {
                const Icon = social.icon;
                return (
                  <a
                    key={social.label}
                    href={social.href}
                    aria-label={social.label}
                    target={
                      social.href.startsWith("https://") ? "_blank" : undefined
                    }
                    rel={
                      social.href.startsWith("https://")
                        ? "noreferrer"
                        : undefined
                    }
                    className="flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-400 transition-colors hover:bg-[#2563EB] dark:hover:bg-blue-600 hover:text-white dark:hover:text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-300"
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </a>
                );
              })}
            </div>
          </div>
        </Reveal>
      </footer>
    </div>
  );
}

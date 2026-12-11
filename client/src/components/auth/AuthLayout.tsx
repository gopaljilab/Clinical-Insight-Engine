import React from 'react';
import { ReactNode } from "react";
import { Logo } from "@/components/ui/Logo";
import { Brain, TrendingUp, Users, Zap } from "lucide-react";

interface AuthLayoutProps {
  children: ReactNode;
}

const FEATURES = [
  {
    icon: Brain,
    title: "AI-Powered Risk Assessment",
    description: "Predict patient diabetes risk with explainable ML models trained on clinical data.",
  },
  {
    icon: TrendingUp,
    title: "Longitudinal Patient Monitoring",
    description: "Track patient health trends over time with interactive dashboards and alerts.",
  },
  {
    icon: Users,
    title: "Preventive Care Analytics",
    description: "Identify at-risk populations early and prioritise preventive interventions.",
  },
  {
    icon: Zap,
    title: "Explainable Clinical Insights",
    description: "Every prediction comes with transparent factor analysis clinicians can trust.",
  },
];

export function AuthLayout({ children }: AuthLayoutProps) {
  return (
    <main className="flex min-h-dvh">
      {/* ── Left panel — product storytelling ── */}
      <div className="hidden lg:flex lg:w-1/2 flex-col justify-center gap-12 bg-gradient-to-br from-slate-950 via-blue-950 to-blue-800 px-12 py-12 text-white">
        {/* Logo */}
        <div>
          <Logo variant="full" size="lg" className="brightness-0 invert" />
        </div>

        {/* Headline */}
        <div className="space-y-10">
          <div>
            <p className="text-4xl font-bold leading-tight tracking-tight">
              Clinical Intelligence<br />for Modern Healthcare
            </p>
            <p className="mt-4 text-lg text-blue-100 leading-relaxed max-w-md">
              AI-assisted risk assessment and preventive care analytics — built for clinicians who demand transparency and precision.
            </p>
          </div>

          {/* Feature highlights */}
          <div className="space-y-5">
            {FEATURES.map(({ icon: Icon, title, description }) => (
              <div key={title} className="flex items-start gap-4">
                <div className="flex-shrink-0 mt-0.5 flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 backdrop-blur-sm">
                  <Icon className="h-4.5 w-4.5 text-white" size={18} />
                </div>
                <div>
                  <p className="font-semibold text-white text-sm">{title}</p>
                  <p className="text-blue-100 text-sm leading-relaxed">{description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <p className="max-w-md text-sm text-blue-100">
          Research and educational prototype for use with synthetic data.
        </p>
      </div>

      {/* ── Right panel — auth form ── */}
      <div className="flex w-full lg:w-1/2 flex-col items-center justify-center bg-slate-50 px-4 py-12 dark:bg-slate-950 sm:px-8">
        <div className="w-full max-w-[480px]">
          {/* Mobile logo — hidden on desktop where left panel shows it */}
          <div className="mb-8 flex justify-center lg:hidden">
            <Logo variant="full" size="lg" />
          </div>

          {/* Form content */}
          {children}

        </div>
      </div>
    </main>
  );
}


import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

export type RiskSeverity = "LOW" | "MODERATE" | "HIGH";

export interface SkiperSeverityCardProps extends React.HTMLAttributes<HTMLDivElement> {
  severity?: RiskSeverity | null;
  children: React.ReactNode;
  className?: string;
  showShimmer?: boolean;
}

const severityConfig: Record<
  RiskSeverity,
  {
    borderGradient: string;
    glowColor: string;
    badgeBg: string;
    badgeText: string;
  }
> = {
  LOW: {
    borderGradient: "from-emerald-500/40 via-emerald-400/20 to-transparent",
    glowColor: "rgba(16, 185, 129, 0.12)",
    badgeBg: "bg-emerald-500/10 dark:bg-emerald-500/20",
    badgeText: "text-emerald-700 dark:text-emerald-300",
  },
  MODERATE: {
    borderGradient: "from-amber-500/50 via-amber-400/25 to-transparent",
    glowColor: "rgba(245, 158, 11, 0.14)",
    badgeBg: "bg-amber-500/10 dark:bg-amber-500/20",
    badgeText: "text-amber-700 dark:text-amber-300",
  },
  HIGH: {
    borderGradient: "from-rose-500/50 via-rose-400/30 to-transparent",
    glowColor: "rgba(239, 68, 68, 0.16)",
    badgeBg: "bg-rose-500/10 dark:bg-rose-500/20",
    badgeText: "text-rose-700 dark:text-rose-300",
  },
};

/**
 * SkiperSeverityCard
 * From: Skiper UI (https://skiper-ui.com/)
 * Creative risk container featuring dynamic color-calibrated ambient border
 * and severity glows (Low, Moderate, High), falling back to neutral card
 * styling when severity is absent or invalid.
 */
export function SkiperSeverityCard({
  severity,
  children,
  className,
  showShimmer = true,
  ...props
}: SkiperSeverityCardProps) {
  const shouldReduceMotion = useReducedMotion();
  const config = severity ? severityConfig[severity] ?? null : null;

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl border border-border/70 bg-card/90 p-6 backdrop-blur-md transition-all duration-300",
        className
      )}
      style={
        config
          ? { boxShadow: `0 10px 30px -10px ${config.glowColor}` }
          : undefined
      }
      {...props}
    >
      {/* Top accent gradient border */}
      {config && (
        <div
          className={cn(
            "pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r",
            config.borderGradient
          )}
        />
      )}

      {/* Shimmer pulse effect */}
      {config && showShimmer && !shouldReduceMotion && (
        <motion.div
          className="pointer-events-none absolute -inset-full opacity-20"
          animate={{
            x: ["-100%", "100%"],
          }}
          transition={{
            repeat: Infinity,
            repeatDelay: 4,
            duration: 2.5,
            ease: "easeInOut",
          }}
          style={{
            background: `linear-gradient(90deg, transparent 0%, ${config.glowColor} 50%, transparent 100%)`,
          }}
        />
      )}

      {children}
    </div>
  );
}

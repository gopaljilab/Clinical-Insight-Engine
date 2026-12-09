import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

export interface AnimasterAmbientGlowProps {
  className?: string;
  variant?: "medical-blue" | "emerald" | "subtle";
}

/**
 * AnimasterAmbientGlow
 * From: Animaster Lib (https://animmasterlib.dev/)
 * Atmospheric, hardware-accelerated ambient backdrop with organic,
 * non-intrusive breathing motion designed for clinical applications.
 */
export function AnimasterAmbientGlow({
  className,
  variant = "medical-blue",
}: AnimasterAmbientGlowProps) {
  const shouldReduceMotion = useReducedMotion();

  const glowStyles = {
    "medical-blue": {
      orb1: "bg-gradient-to-tr from-blue-600/20 to-cyan-500/15",
      orb2: "bg-gradient-to-bl from-indigo-500/15 to-sky-400/10",
    },
    emerald: {
      orb1: "bg-gradient-to-tr from-emerald-600/15 to-teal-500/10",
      orb2: "bg-gradient-to-bl from-cyan-500/10 to-emerald-400/10",
    },
    subtle: {
      orb1: "bg-gradient-to-tr from-blue-500/10 to-slate-400/5",
      orb2: "bg-gradient-to-bl from-slate-400/5 to-indigo-500/10",
    },
  }[variant];

  if (shouldReduceMotion) {
    return (
      <div className={cn("pointer-events-none absolute inset-0 overflow-hidden -z-10", className)}>
        <div className={cn("absolute -top-32 -left-32 h-96 w-96 rounded-full blur-3xl opacity-50", glowStyles.orb1)} />
        <div className={cn("absolute -bottom-32 -right-32 h-96 w-96 rounded-full blur-3xl opacity-50", glowStyles.orb2)} />
      </div>
    );
  }

  return (
    <div className={cn("pointer-events-none absolute inset-0 overflow-hidden -z-10", className)}>
      {/* Orb 1 */}
      <motion.div
        animate={{
          x: [0, 25, -20, 0],
          y: [0, -30, 15, 0],
          scale: [1, 1.08, 0.95, 1],
        }}
        transition={{
          duration: 12,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        className={cn(
          "absolute -top-20 -left-20 h-[28rem] w-[28rem] rounded-full blur-[100px] opacity-60 dark:opacity-40 will-change-transform",
          glowStyles.orb1
        )}
      />

      {/* Orb 2 */}
      <motion.div
        animate={{
          x: [0, -20, 30, 0],
          y: [0, 25, -20, 0],
          scale: [1, 0.94, 1.06, 1],
        }}
        transition={{
          duration: 15,
          repeat: Infinity,
          ease: "easeInOut",
          delay: 1,
        }}
        className={cn(
          "absolute top-1/3 -right-20 h-[30rem] w-[30rem] rounded-full blur-[110px] opacity-50 dark:opacity-30 will-change-transform",
          glowStyles.orb2
        )}
      />
    </div>
  );
}

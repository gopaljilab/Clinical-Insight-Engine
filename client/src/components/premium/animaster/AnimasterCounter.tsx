import React, { useEffect } from "react";
import { motion, useMotionValue, useTransform, animate, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

export interface AnimasterCounterProps {
  value: number;
  duration?: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  className?: string;
}

/**
 * AnimasterCounter
 * From: Animaster Lib (https://animmasterlib.dev/)
 * Precision numerical animator with spring damping for risk probabilities,
 * biomarkers, and population statistics.
 */
export function AnimasterCounter({
  value,
  duration = 1.2,
  decimals = 1,
  prefix = "",
  suffix = "",
  className,
}: AnimasterCounterProps) {
  const shouldReduceMotion = useReducedMotion();
  const motionVal = useMotionValue(0);

  const display = useTransform(motionVal, (current) => {
    return `${prefix}${current.toFixed(decimals)}${suffix}`;
  });

  useEffect(() => {
    if (shouldReduceMotion) {
      motionVal.set(value);
      return;
    }

    const controls = animate(motionVal, value, {
      duration,
      ease: [0.16, 1, 0.3, 1], // easeOutExpo
    });

    return () => controls.stop();
  }, [value, duration, shouldReduceMotion, motionVal]);

  if (shouldReduceMotion) {
    return (
      <span className={cn("tabular-nums font-semibold", className)}>
        {prefix}{value.toFixed(decimals)}{suffix}
      </span>
    );
  }

  return (
    <motion.span className={cn("tabular-nums font-semibold", className)}>
      {display}
    </motion.span>
  );
}

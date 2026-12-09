import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

export interface AnimasterBlurRevealProps {
  text: string;
  className?: string;
  as?: "h1" | "h2" | "h3" | "h4" | "p" | "span";
  delay?: number;
  duration?: number;
  staggerChildren?: number;
}

/**
 * AnimasterBlurReveal
 * From: Animaster Lib (https://animmasterlib.dev/)
 * Kinetic typography component that smoothly reveals words using progressive
 * blur reduction (blur-10 -> blur-0), opacity, and upward drift.
 */
export function AnimasterBlurReveal({
  text,
  className,
  as: Component = "h1",
  delay = 0.1,
  duration = 0.6,
  staggerChildren = 0.08,
}: AnimasterBlurRevealProps) {
  const shouldReduceMotion = useReducedMotion();
  const words = text.split(" ");

  if (shouldReduceMotion) {
    return <Component className={className}>{text}</Component>;
  }

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        delayChildren: delay,
        staggerChildren: staggerChildren,
      },
    },
  };

  const wordVariants = {
    hidden: {
      opacity: 0,
      y: 14,
      filter: "blur(10px)",
    },
    visible: {
      opacity: 1,
      y: 0,
      filter: "blur(0px)",
      transition: {
        duration: duration,
        ease: [0.2, 0.65, 0.3, 0.9] as const,
      },
    },
  };

  const MotionTag = motion[Component] as any;

  return (
    <MotionTag
      className={cn("inline-block flex-wrap", className)}
      variants={containerVariants}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: "-40px" }}
    >
      {words.map((word, idx) => (
        <motion.span
          key={`${word}-${idx}`}
          variants={wordVariants}
          className="inline-block mr-[0.28em] last:mr-0 will-change-[transform,filter,opacity]"
        >
          {word}
        </motion.span>
      ))}
    </MotionTag>
  );
}

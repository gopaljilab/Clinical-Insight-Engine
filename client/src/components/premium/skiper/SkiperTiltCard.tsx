import React, { useRef, useState } from "react";
import { motion, useMotionValue, useSpring, useTransform, useMotionTemplate, useReducedMotion } from "framer-motion";
import type { HTMLMotionProps } from "framer-motion";
import { cn } from "@/lib/utils";

export interface SkiperTiltCardProps
  extends Omit<HTMLMotionProps<"div">, "children" | "className"> {
  children: React.ReactNode;
  className?: string;
  maxTilt?: number;
  glareEffect?: boolean;
}

/**
 * SkiperTiltCard
 * From: Skiper UI (https://skiper-ui.com/)
 * Interactive 3D perspective card with physics-based mouse tilt, depth layers,
 * and glare highlight. Strictly complies with React Rules of Hooks.
 */
export function SkiperTiltCard({
  children,
  className,
  maxTilt = 10,
  glareEffect = true,
  ...props
}: SkiperTiltCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const shouldReduceMotion = useReducedMotion();
  const [isHovered, setIsHovered] = useState(false);

  // Motion coordinates
  const x = useMotionValue(0.5);
  const y = useMotionValue(0.5);

  const springConfig = { damping: 20, stiffness: 200, mass: 0.5 };
  const smoothX = useSpring(x, springConfig);
  const smoothY = useSpring(y, springConfig);

  // Top-level unconditional transforms
  const rotateXTransform = useTransform(smoothY, [0, 1], [maxTilt, -maxTilt]);
  const rotateYTransform = useTransform(smoothX, [0, 1], [-maxTilt, maxTilt]);

  const glareX = useTransform(smoothX, [0, 1], [0, 100]);
  const glareY = useTransform(smoothY, [0, 1], [0, 100]);
  const glareBackground = useMotionTemplate`radial-gradient(circle at ${glareX}% ${glareY}%, rgba(255,255,255,0.3) 0%, transparent 60%)`;

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (shouldReduceMotion || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const relativeX = (e.clientX - rect.left) / rect.width;
    const relativeY = (e.clientY - rect.top) / rect.height;
    x.set(relativeX);
    y.set(relativeY);
  };

  const handleMouseEnter = () => {
    setIsHovered(true);
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    x.set(0.5);
    y.set(0.5);
  };

  return (
    <motion.div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      style={{
        transformStyle: "preserve-3d",
        rotateX: shouldReduceMotion ? 0 : rotateXTransform,
        rotateY: shouldReduceMotion ? 0 : rotateYTransform,
      }}
      animate={{
        scale: isHovered && !shouldReduceMotion ? 1.015 : 1,
      }}
      transition={{ duration: 0.2 }}
      className={cn(
        "relative rounded-2xl border border-border/80 bg-card/90 backdrop-blur-md transition-shadow duration-300",
        isHovered && !shouldReduceMotion ? "shadow-2xl shadow-blue-500/10 border-blue-500/30" : "shadow-md",
        className
      )}
      {...props}
    >
      {/* Glare effect */}
      {glareEffect && !shouldReduceMotion && (
        <motion.div
          className={cn(
            "pointer-events-none absolute inset-0 rounded-2xl mix-blend-overlay transition-opacity duration-300",
            isHovered ? "opacity-40" : "opacity-0"
          )}
          style={{
            background: glareBackground,
          }}
        />
      )}
      <div style={{ transform: shouldReduceMotion ? undefined : "translateZ(10px)" }}>{children}</div>
    </motion.div>
  );
}

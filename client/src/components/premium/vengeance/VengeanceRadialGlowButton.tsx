import React, { useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import type { HTMLMotionProps } from "framer-motion";
import { cn } from "@/lib/utils";

export interface VengeanceRadialGlowButtonProps
  extends Omit<HTMLMotionProps<"button">, "children" | "className"> {
  children: React.ReactNode;
  className?: string;
  glowColor?: string;
  variant?: "primary" | "secondary" | "danger" | "outline";
  size?: "sm" | "md" | "lg";
}

/**
 * VengeanceRadialGlowButton
 * From: Vengeance UI (https://www.vengenceui.com/)
 * Dynamic interactive CTA button equipped with mouse-following radial glow,
 * micro-elevation physics, and responsive hover highlights.
 */
export function VengeanceRadialGlowButton({
  children,
  className,
  glowColor,
  variant = "primary",
  size = "md",
  disabled,
  onClick,
  ...props
}: VengeanceRadialGlowButtonProps) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [mousePos, setMousePos] = useState({ x: -100, y: -100 });
  const [isHovered, setIsHovered] = useState(false);
  const shouldReduceMotion = useReducedMotion();

  const handleMouseMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (disabled || shouldReduceMotion || !buttonRef.current) return;
    const rect = buttonRef.current.getBoundingClientRect();
    setMousePos({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
  };

  const variantStyles = {
    primary:
      "bg-primary text-primary-foreground border-primary/40 hover:border-primary shadow-blue-500/20",
    secondary:
      "bg-secondary text-secondary-foreground border-secondary/40 hover:border-secondary shadow-slate-500/20",
    danger:
      "bg-destructive text-destructive-foreground border-destructive/40 hover:border-destructive shadow-rose-500/20",
    outline:
      "bg-card/70 text-foreground border-border hover:border-primary/60 shadow-black/10",
  }[variant];

  const sizeStyles = {
    sm: "px-3 py-1.5 text-xs font-medium rounded-lg",
    md: "px-5 py-2.5 text-sm font-semibold rounded-xl",
    lg: "px-6 py-3.5 text-base font-semibold rounded-xl",
  }[size];

  const effectiveGlow =
    glowColor ||
    (variant === "danger"
      ? "rgba(239, 68, 68, 0.45)"
      : variant === "outline"
      ? "rgba(59, 130, 246, 0.3)"
      : "rgba(96, 165, 250, 0.5)");

  return (
    <motion.button
      ref={buttonRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => {
        setIsHovered(false);
        setMousePos({ x: -100, y: -100 });
      }}
      whileTap={shouldReduceMotion || disabled ? undefined : { scale: 0.97 }}
      whileHover={shouldReduceMotion || disabled ? undefined : { scale: 1.015 }}
      transition={{ type: "spring", stiffness: 400, damping: 25 }}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "relative group isolate overflow-hidden border font-sans cursor-pointer transition-all duration-200 inline-flex items-center justify-center gap-2 shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
        variantStyles,
        sizeStyles,
        disabled && "opacity-50 cursor-not-allowed pointer-events-none",
        className
      )}
      {...props}
    >
      {/* Radial spotlight on hover */}
      {!shouldReduceMotion && isHovered && (
        <span
          className="pointer-events-none absolute -inset-px transition-opacity duration-300 opacity-100"
          style={{
            background: `radial-gradient(120px circle at ${mousePos.x}px ${mousePos.y}px, ${effectiveGlow}, transparent 70%)`,
          }}
        />
      )}

      {/* Button content */}
      <span className="relative z-10 flex items-center gap-2">{children}</span>
    </motion.button>
  );
}

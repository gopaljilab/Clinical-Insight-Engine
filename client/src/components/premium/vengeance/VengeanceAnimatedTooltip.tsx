import React, { useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

export interface VengeanceAnimatedTooltipProps {
  content: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  side?: "top" | "bottom" | "left" | "right";
}

/**
 * VengeanceAnimatedTooltip
 * From: Vengeance UI (https://www.vengenceui.com/)
 * Micro-animated tooltip equipped with spring entrance, slight rotational pop,
 * and high-contrast clinical readability.
 */
export function VengeanceAnimatedTooltip({
  content,
  children,
  className,
  side = "top",
}: VengeanceAnimatedTooltipProps) {
  const [isOpen, setIsOpen] = useState(false);
  const shouldReduceMotion = useReducedMotion();

  const positionStyles = {
    top: "bottom-full left-1/2 -translate-x-1/2 mb-2",
    bottom: "top-full left-1/2 -translate-x-1/2 mt-2",
    left: "right-full top-1/2 -translate-y-1/2 mr-2",
    right: "left-full top-1/2 -translate-y-1/2 ml-2",
  }[side];

  const initialOffset = {
    top: { y: 6, opacity: 0, scale: 0.95 },
    bottom: { y: -6, opacity: 0, scale: 0.95 },
    left: { x: 6, opacity: 0, scale: 0.95 },
    right: { x: -6, opacity: 0, scale: 0.95 },
  }[side];

  return (
    <div
      className="relative inline-flex items-center"
      onMouseEnter={() => setIsOpen(true)}
      onMouseLeave={() => setIsOpen(false)}
      onFocus={() => setIsOpen(true)}
      onBlur={() => setIsOpen(false)}
    >
      {children}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={shouldReduceMotion ? { opacity: 0 } : initialOffset}
            animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
            exit={shouldReduceMotion ? { opacity: 0 } : initialOffset}
            transition={{ type: "spring", stiffness: 450, damping: 25 }}
            className={cn(
              "pointer-events-none absolute z-50 whitespace-nowrap rounded-lg border border-border/80 bg-popover/95 px-3 py-1.5 text-xs font-medium text-popover-foreground shadow-xl backdrop-blur-md",
              positionStyles,
              className
            )}
          >
            {content}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

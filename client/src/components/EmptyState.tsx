import React from "react";
import { LucideIcon } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
  actionOnClick?: () => void;
  secondaryActionLabel?: string;
  secondaryActionHref?: string;
  secondaryActionOnClick?: () => void;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  actionHref,
  actionOnClick,
  secondaryActionLabel,
  secondaryActionHref,
  secondaryActionOnClick,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-border bg-card px-5 py-8 text-center md:p-12">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-muted">
        <Icon className="h-7 w-7 text-muted-foreground" aria-hidden="true" />
      </div>
      <h2 className="text-lg font-bold text-foreground">{title}</h2>
      <p className="mt-2 max-w-md text-sm text-muted-foreground">{description}</p>
      {(actionLabel || secondaryActionLabel) && (
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          {actionLabel && (actionHref ? (
            <Button asChild className="min-h-11"><Link href={actionHref}>{actionLabel}</Link></Button>
          ) : actionOnClick && (
            <Button type="button" className="min-h-11" onClick={actionOnClick}>{actionLabel}</Button>
          ))}
          {secondaryActionLabel && (secondaryActionHref ? (
            <Button asChild variant="outline" className="min-h-11"><Link href={secondaryActionHref}>{secondaryActionLabel}</Link></Button>
          ) : secondaryActionOnClick && (
            <Button type="button" variant="outline" className="min-h-11" onClick={secondaryActionOnClick}>{secondaryActionLabel}</Button>
          ))}
        </div>
      )}
    </div>
  );
}

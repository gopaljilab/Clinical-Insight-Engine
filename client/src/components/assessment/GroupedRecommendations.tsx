import React, { useMemo, useState } from "react";
import {
  CalendarClock,
  ChevronDown,
  FlaskConical,
  HeartHandshake,
  Sparkles,
  Stethoscope,
} from "lucide-react";
import { cn } from "@/lib/utils";

export interface RawRecommendationItem {
  id?: string | number;
  title?: string;
  description?: string;
  urgency?: string;
  priority?: string;
  category?: string;
  audience?: string;
  rationale?: string;
}

interface GroupedRecommendationsProps {
  recommendations?: RawRecommendationItem[] | null;
  clinicianActions?: string[];
  audience?: "patient" | "clinician" | "both";
}

type GroupKey = "testing" | "lifestyle" | "followup" | "prevention";

interface NormalizedRec {
  key: string;
  title: string;
  description: string;
  priority: "high" | "moderate" | "routine";
  supportingInfo?: string;
  sourceLabel: "Model-Suggested" | "Guidance Summary";
}

function normalizePriority(urgency?: string): "high" | "moderate" | "routine" {
  const normalized = (urgency ?? "").toLowerCase();
  if (normalized === "high" || normalized === "urgent") return "high";
  if (normalized === "medium" || normalized === "moderate") return "moderate";
  return "routine";
}

function PriorityBadge({ priority }: { priority: "high" | "moderate" | "routine" }) {
  const styles =
    priority === "high"
      ? "border-red-200 bg-red-50 text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
      : priority === "moderate"
      ? "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300"
      : "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300";

  const label =
    priority === "high"
      ? "High Priority"
      : priority === "moderate"
      ? "Moderate Priority"
      : "Routine";

  return (
    <span className={cn("inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold", styles)}>
      {label}
    </span>
  );
}

function classifyGroup(rec: RawRecommendationItem): GroupKey {
  const haystack = `${rec.category ?? ""} ${rec.title ?? ""} ${rec.description ?? ""}`.toLowerCase();
  if (/(test|lab|hba1c|glucose|fasting|panel|screen|diagnostic|a1c|lipid|assay)/.test(haystack)) {
    return "testing";
  }
  if (/(follow|recheck|appointment|visit|schedule|monitor|review|interval)/.test(haystack)) {
    return "followup";
  }
  if (/(diet|nutrition|exercise|activity|bmi|weight|smok|sleep|lifestyle|walking|carb|fiber)/.test(haystack)) {
    return "lifestyle";
  }
  return "prevention";
}

const GROUP_META: {
  key: GroupKey;
  title: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    key: "testing",
    title: "Diagnostic Testing",
    subtitle: "Laboratory checks and confirmation markers suggested from current risk inputs",
    icon: FlaskConical,
  },
  {
    key: "lifestyle",
    title: "Lifestyle",
    subtitle: "Modifiable metabolic and daily habit factors surfaced by the risk profile",
    icon: HeartHandshake,
  },
  {
    key: "followup",
    title: "Follow-up",
    subtitle: "Monitoring intervals and clinical check-in cadence",
    icon: CalendarClock,
  },
  {
    key: "prevention",
    title: "Personalized Prevention Plan",
    subtitle: "Integrated preventive summary and structured action considerations",
    icon: Sparkles,
  },
];

export function GroupedRecommendations({
  recommendations,
  clinicianActions = [],
  audience = "clinician",
}: GroupedRecommendationsProps) {
  const [expandedGroups, setExpandedGroups] = useState<Record<GroupKey, boolean>>({
    testing: true,
    lifestyle: true,
    followup: true,
    prevention: true,
  });

  const grouped = useMemo(() => {
    const map: Record<GroupKey, NormalizedRec[]> = {
      testing: [],
      lifestyle: [],
      followup: [],
      prevention: [],
    };

    const filtered = (recommendations ?? []).filter(
      (r) => !r.audience || r.audience === "both" || r.audience === audience,
    );

    filtered.forEach((rec, index) => {
      const groupKey = classifyGroup(rec);
      map[groupKey].push({
        key: `${groupKey}-${rec.id ?? rec.title ?? index}`,
        title: rec.title || "Clinical Consideration",
        description: rec.description || "",
        priority: normalizePriority(rec.urgency ?? rec.priority),
        supportingInfo: rec.rationale,
        sourceLabel: "Model-Suggested",
      });
    });

    clinicianActions.forEach((action, idx) => {
      if (!action || !action.trim()) return;
      map.prevention.push({
        key: `plan-action-${idx}`,
        title: `Preventive Focus ${idx + 1}`,
        description: action,
        priority: idx === 0 ? "moderate" : "routine",
        sourceLabel: "Guidance Summary",
      });
    });

    return map;
  }, [recommendations, clinicianActions, audience]);

  const totalCount =
    grouped.testing.length +
    grouped.lifestyle.length +
    grouped.followup.length +
    grouped.prevention.length;

  const toggleGroup = (key: GroupKey) => {
    setExpandedGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200/80 dark:border-amber-900/50 bg-amber-50/70 dark:bg-amber-950/20 px-4 py-2.5 text-xs text-amber-900 dark:text-amber-200">
        <div className="flex items-center gap-2 font-medium">
          <Stethoscope className="h-4 w-4 shrink-0 text-amber-700 dark:text-amber-300" aria-hidden="true" />
          <span>
            AI / Model-Generated Suggestions only — requires clinician review and is not automatically approved or completed.
          </span>
        </div>
        <span className="font-semibold tabular-nums">{totalCount} items</span>
      </div>

      {totalCount === 0 ? (
        <div className="rounded-xl border border-border bg-card p-6 text-center text-sm text-muted-foreground">
          No model-generated recommendations were attached to this assessment.
        </div>
      ) : (
        <div className="space-y-3">
          {GROUP_META.map(({ key, title, subtitle, icon: Icon }) => {
            const items = grouped[key];
            if (items.length === 0) return null;
            const isOpen = expandedGroups[key];

            return (
              <div
                key={key}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-card shadow-xs overflow-hidden"
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => toggleGroup(key)}
                  className="flex w-full items-center justify-between gap-4 px-4 sm:px-5 py-3.5 text-left hover:bg-slate-50/80 dark:hover:bg-slate-900/50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 dark:bg-blue-950/60 text-[#2563EB] dark:text-blue-400">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm sm:text-base font-bold text-[#0F172A] dark:text-slate-100">
                          {title}
                        </span>
                        <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
                          {items.length}
                        </span>
                      </div>
                      <p className="text-xs text-[#64748B] dark:text-slate-400 truncate sm:whitespace-normal">
                        {subtitle}
                      </p>
                    </div>
                  </div>
                  <ChevronDown
                    aria-hidden="true"
                    className={cn(
                      "h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200",
                      isOpen ? "rotate-180" : "",
                    )}
                  />
                </button>

                {isOpen && (
                  <div className="border-t border-slate-200/80 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800/70">
                    {items.map((item) => (
                      <div key={item.key} className="px-4 sm:px-5 py-3.5 flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-semibold text-[#0F172A] dark:text-slate-100">
                              {item.title}
                            </p>
                            <span className="rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2 py-0.5 text-[10px] font-medium text-slate-500 dark:text-slate-400">
                              {item.sourceLabel} (Unreviewed)
                            </span>
                          </div>
                          {item.description && (
                            <p className="text-xs sm:text-sm leading-relaxed text-[#64748B] dark:text-slate-300">
                              {item.description}
                            </p>
                          )}
                          {item.supportingInfo && (
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              Supporting context: {item.supportingInfo}
                            </p>
                          )}
                        </div>
                        <div className="shrink-0 sm:pt-0.5">
                          <PriorityBadge priority={item.priority} />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

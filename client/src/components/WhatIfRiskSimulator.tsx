import React from 'react';
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowUp, BarChart3, CheckCircle2, Loader2, TrendingDown, TrendingUp } from "lucide-react";
import { type AssessmentResponse, type AssessmentWhatIfResponse, type AssessmentWhatIfBatchResponse } from "@shared/routes";
import { useWhatIfAssessment, useWhatIfBatch } from "@/hooks/use-assessments";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";

const formatPercent = (value: number) =>
  Number.isFinite(value) ? `${value.toFixed(1)}%` : "N/A";

const getRiskBadgeClasses = (category?: string | null) => {
  switch ((category ?? "").toUpperCase()) {
    case "LOW":
      return "text-green-700 bg-green-50 border-green-200";
    case "MODERATE":
      return "text-amber-800 bg-amber-50 border-amber-200";
    case "HIGH":
      return "text-red-700 bg-red-50 border-red-200";
    default:
      return "text-slate-700 bg-slate-50 border-slate-200";
  }
};

const getDeltaStyles = (delta: number) => {
  if (delta < 0) {
    return "bg-green-50 text-green-700 border-green-200";
  }
  if (delta > 0) {
    return "bg-red-50 text-red-700 border-red-200";
  }
  return "bg-slate-50 text-slate-700 border-slate-200";
};

interface WhatIfRiskSimulatorProps {
  assessment: AssessmentResponse;
  onComparisonFactors?: (factors: { name: string; impact: string; description: string; logOdds?: number }[] | null) => void;
}

export function WhatIfRiskSimulator({ assessment, onComparisonFactors }: WhatIfRiskSimulatorProps) {
  const { t } = useTranslation();
  const { toast } = useToast();

  const smokingStatusOptions = [
    { label: t("simulator.neverSmoked"), value: "never" },
    { label: t("simulator.formerSmoker"), value: "former" },
    { label: t("simulator.currentSmoker"), value: "current" },
    { label: t("simulator.noInfo"), value: "No Info" },
  ];
  const whatIfMutation = useWhatIfAssessment();
  const whatIfBatchMutation = useWhatIfBatch();

  const [values, setValues] = useState({
    bmi: assessment.bmi ?? 0,
    hba1cLevel: assessment.hba1cLevel ?? 0,
    bloodGlucoseLevel: assessment.bloodGlucoseLevel ?? 0,
    smokingHistory: assessment.smokingHistory ?? "No Info",
  });

  const [simulationResult, setSimulationResult] = useState<AssessmentWhatIfResponse | null>(null);
  const [batchResult, setBatchResult] = useState<AssessmentWhatIfBatchResponse | null>(null);
  const [showComparison, setShowComparison] = useState(false);

  const debounceRef = useRef<ReturnType<typeof setTimeout>>();

  const rawScoreInput: unknown = assessment.riskScore;
  const rawCurrentRisk =
    rawScoreInput === null ||
    rawScoreInput === undefined ||
    (typeof rawScoreInput === "string" && rawScoreInput.trim() === "")
      ? Number.NaN
      : Number(rawScoreInput);
  const hasCurrentRisk = Number.isFinite(rawCurrentRisk);
  const currentRisk = hasCurrentRisk ? rawCurrentRisk : Number.NaN;
  const simulatedRisk = simulationResult?.simulatedRisk ?? 0;
  const riskDifference =
    simulationResult && hasCurrentRisk
      ? Number((simulatedRisk - currentRisk).toFixed(1))
      : 0;

  const differenceLabel = useMemo(() => {
    if (!simulationResult) {
      return t("simulator.adjustValues");
    }
    if (riskDifference < 0) {
      return t("simulator.riskReduction", { percent: Math.abs(riskDifference).toFixed(1) });
    }
    if (riskDifference > 0) {
      return t("simulator.riskIncrease", { percent: riskDifference.toFixed(1) });
    }
    return t("simulator.riskUnchanged");
  }, [riskDifference, simulationResult, t]);

  const buildInput = (overrides: Partial<typeof values>) => ({
    patientName: assessment.patientName,
    gender: assessment.gender as "Male" | "Female",
    age: assessment.age,
    hypertension: assessment.hypertension,
    heartDisease: assessment.heartDisease,
    smokingHistory: (overrides.smokingHistory ?? values.smokingHistory) as "current" | "never" | "No Info" | "former",
    bmi: Number(overrides.bmi ?? values.bmi),
    hba1cLevel: Number(overrides.hba1cLevel ?? values.hba1cLevel),
    bloodGlucoseLevel: Number(overrides.bloodGlucoseLevel ?? values.bloodGlucoseLevel),
  });

  const runSimulation = async (currentValues: typeof values) => {
    try {
      const response = await whatIfMutation.mutateAsync(buildInput(currentValues));
      setSimulationResult(response);
      if (onComparisonFactors) {
        onComparisonFactors((response.factors as any) ?? null);
      }
    } catch {
      // silent — individual field changes may fail gracefully
    }
  };

  const handleFieldChange = (field: keyof typeof values, value: string) => {
    const newValues = {
      ...values,
      [field]: field === "smokingHistory" ? value : Number(value),
    };
    setValues(newValues);

    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => runSimulation(newValues), 600);
  };

  const handleRunSimulation = async () => {
    try {
      const response = await whatIfMutation.mutateAsync({
        patientName: assessment.patientName,
        gender: assessment.gender as "Male" | "Female",
        age: assessment.age,
        hypertension: assessment.hypertension,
        heartDisease: assessment.heartDisease,
        smokingHistory: values.smokingHistory as "current" | "never" | "No Info" | "former",
        bmi: values.bmi,
        hba1cLevel: values.hba1cLevel,
        bloodGlucoseLevel: values.bloodGlucoseLevel,
      });
      setSimulationResult(response);
      if (onComparisonFactors) {
        onComparisonFactors((response.factors as any) ?? null);
      }
      toast({
        title: t("simulator.simulationComplete"),
        description: t("simulator.simulationReady"),
      });
    } catch (error: unknown) {
      toast({
        title: "Simulation failed",
        description: (error as Error).message ?? "Unable to calculate the simulated risk.",
        variant: "destructive",
      });
    }
  };

  useEffect(() => {
    const perturbations: Record<string, string | number | boolean>[] = [
      { bmi: 25 },
      { hba1cLevel: 5.7 },
      { hba1cLevel: 6.5 },
      { bloodGlucoseLevel: 100 },
      { bloodGlucoseLevel: 140 },
      { smokingHistory: "never" },
      { bmi: 22, hba1cLevel: 5.5 },
    ];

    whatIfBatchMutation.mutate(
      { original: buildInput(values), perturbations },
      {
        onSuccess: (data) => setBatchResult(data),
        onError: () => {},
      }
    );
  }, []);

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  const toggleComparison = () => {
    const next = !showComparison;
    setShowComparison(next);
    if (onComparisonFactors) {
      onComparisonFactors(next ? (((simulationResult?.factors as any) ?? null)) : null);
    }
  };

  return (
    <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-card p-5 sm:p-6 shadow-xs">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#2563EB]">
            {t("simulator.title")}
          </p>
          <h3 className="mt-1.5 text-lg sm:text-xl font-bold text-foreground">{t("simulator.heading")}</h3>
          <p className="mt-1.5 text-sm leading-6 text-muted-foreground">
            {t("simulator.description")}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={toggleComparison}
            disabled={!simulationResult}
            className={cn(
              "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-40",
              showComparison
                ? "bg-[#2563EB] text-white border-[#2563EB]"
                : "bg-card text-foreground border-border hover:bg-secondary/50"
            )}
          >
            <BarChart3 className="h-4 w-4" aria-hidden="true" />
            {showComparison ? t("simulator.showingWhatIf") : t("simulator.compareCharts")}
          </button>
          <button
            type="button"
            disabled={whatIfMutation.isPending}
            onClick={handleRunSimulation}
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#1D4ED8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {whatIfMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <TrendingUp className="h-4 w-4" aria-hidden="true" />
            )}
            {t("simulator.runSimulation")}
          </button>
        </div>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1.35fr_1fr]">
        <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 p-4 sm:p-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="space-y-2">
              <span className="text-sm font-semibold text-foreground">{t("simulator.bmi")}</span>
              <input
                type="number"
                value={values.bmi}
                min={10}
                max={60}
                step={0.1}
                onChange={(event) => handleFieldChange("bmi", event.target.value)}
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
              />
            </label>
            <label className="space-y-2">
              <span className="text-sm font-semibold text-foreground">{t("simulator.hba1c")}</span>
              <input
                type="number"
                value={values.hba1cLevel}
                min={3}
                max={15}
                step={0.1}
                onChange={(event) => handleFieldChange("hba1cLevel", event.target.value)}
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
              />
            </label>
            <label className="space-y-2">
              <span className="text-sm font-semibold text-foreground">{t("simulator.bloodGlucose")}</span>
              <input
                type="number"
                value={values.bloodGlucoseLevel}
                min={50}
                max={400}
                step={1}
                onChange={(event) => handleFieldChange("bloodGlucoseLevel", event.target.value)}
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
              />
            </label>
            <label className="space-y-2">
              <span className="text-sm font-semibold text-foreground">{t("simulator.smokingStatus")}</span>
              <select
                value={values.smokingHistory}
                onChange={(event) => handleFieldChange("smokingHistory", event.target.value)}
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
              >
                {smokingStatusOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        <div className="grid gap-3.5">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-background p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{t("simulator.currentRisk")}</p>
                <p className="mt-1.5 text-2xl sm:text-3xl font-bold text-foreground tabular-nums">{formatPercent(currentRisk)}</p>
              </div>
              <span className={cn("inline-flex rounded-full border px-3 py-1 text-xs font-semibold", getRiskBadgeClasses(hasCurrentRisk ? assessment.riskCategory : null))}>
                {hasCurrentRisk ? assessment.riskCategory : "N/A"}
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-background p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{t("simulator.simulatedRisk")}</p>
                <p className="mt-1.5 text-2xl sm:text-3xl font-bold text-foreground tabular-nums">
                  {simulationResult ? formatPercent(simulatedRisk) : "--"}
                </p>
              </div>
              <span className={cn("inline-flex rounded-full border px-3 py-1 text-xs font-semibold", simulationResult ? getRiskBadgeClasses(simulationResult.riskCategory) : "text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700")}>
                {simulationResult?.riskCategory ?? t("simulator.pending")}
              </span>
            </div>
          </div>

          <div className={cn("rounded-xl border p-4", getDeltaStyles(riskDifference))}>
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-lg bg-current/10 grid place-items-center text-current shrink-0">
                {riskDifference < 0 ? <TrendingDown className="h-4 w-4" aria-hidden="true" /> : <TrendingUp className="h-4 w-4" aria-hidden="true" />}
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-foreground">{t("simulator.riskDifference")}</p>
                <p className="mt-0.5 text-lg font-bold tabular-nums">{simulationResult ? `${riskDifference > 0 ? "+" : ""}${riskDifference.toFixed(1)}%` : "--"}</p>
              </div>
            </div>
            <p className="mt-2.5 text-xs sm:text-sm text-muted-foreground">{differenceLabel}</p>
          </div>
        </div>
      </div>

      {batchResult?.ranked && batchResult.ranked.length > 0 ? (
        <div className="mt-5 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 p-4 sm:p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-foreground mb-3">
            <CheckCircle2 className="h-4 w-4 text-[#16A34A]" aria-hidden="true" />
            {t("simulator.biggestImpact")}
          </div>
          <div className="grid gap-2.5">
            {batchResult.ranked.slice(0, 5).map((item: any, i: number) => {
              const isReduction = item.riskReduction > 0;
              return (
                <div key={item.delta} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-card px-4 py-3 text-sm">
                  <div className="flex items-center gap-3">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                      {i + 1}
                    </span>
                    <div>
                      <p className="font-semibold text-foreground">{item.delta}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {t("simulator.newRisk", { score: item.riskScore.toFixed(1), category: item.riskCategory })}
                      </p>
                    </div>
                  </div>
                  <div className={cn("flex items-center gap-1 font-bold", isReduction ? "text-green-600" : "text-red-500")}>
                    {isReduction ? <ArrowDown className="h-4 w-4" /> : <ArrowUp className="h-4 w-4" />}
                    {Math.abs(item.riskReduction).toFixed(1)}%
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}
    </section>
  );
}

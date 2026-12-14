import React, { useMemo, useState } from "react";
import { type AssessmentResponse } from "@shared/routes";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine, Cell, LineChart, Line, CartesianGrid, Legend, RadialBarChart, RadialBar, PolarAngleAxis } from "recharts";
import { AlertCircle, FileText, CheckCircle2, Info, HeartPulse, Activity, UserCircle, Stethoscope, Loader2, Printer, Download, MonitorPlay, Pencil, X, Save, Calendar } from "lucide-react";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { CopySummaryButton } from "@/components/CopySummaryButton";
import { useWhatIfAuto, useUpdateClinicalNote, usePatientAssessments } from "@/hooks/use-assessments";
import { downloadClinicalAssessmentPdf, downloadPatientHandoutPdf } from "@/utils/clinicalPdfReport";
import { PatientPresentationMode } from "./PatientPresentationMode";
import { WhatIfRiskSimulator } from "./WhatIfRiskSimulator";
import { PredictionExplanation } from "./PredictionExplanation";
import { DataQualityAlerts } from "./DataQualityAlerts";
import { BiomarkerAlerts } from "./BiomarkerAlerts";
import { ClinicalAttentionNavigator } from "./ClinicalAttentionNavigator";
import { ClinicalCopilot } from "./ClinicalCopilot";
import { ClinicalNoteViewer } from "./ClinicalNoteViewer";
import { ExplainabilityPanel } from "./assessment/ExplainabilityPanel";
import { AssessmentSectionNav } from "./assessment/AssessmentSectionNav";
import { GroupedRecommendations } from "./assessment/GroupedRecommendations";
import { PathToImprovement } from "./assessment/PathToImprovement";
import { Textarea } from "@/components/ui/textarea";
import { useTranslation } from "react-i18next";
import i18next from "i18next";
import { translatePatientAdvice } from "@/utils/adviceTranslator";
import {
  SkiperSeverityCard,
  AnimasterCounter,
  VengeanceRadialGlowButton,
  type RiskSeverity,
} from "@/components/premium";

interface AssessmentResultProps {
  assessment: AssessmentResponse;
  onClearResult?: () => void;
  onNoteUpdated?: (note: string | null) => void;
}

interface RiskFactor {
  name: string;
  impact: "positive" | "negative" | string;
  description: string;
  logOdds?: number;
}

export interface FactorBreakdown extends RiskFactor {
  strength: number;
  plainReason: string;
}

const factorReasoning: Record<string, string> = {
  age: "factorReasoning.age",
  bmi: "factorReasoning.bmi",
  "hba1c level": "factorReasoning.hba1c",
  "hba1c": "factorReasoning.hba1c",
  "blood glucose": "factorReasoning.glucose",
  "blood glucose level": "factorReasoning.glucose",
  hypertension: "factorReasoning.hypertension",
  "heart disease": "factorReasoning.heartDisease",
  "smoking history": "factorReasoning.smoking",
  gender: "factorReasoning.gender",
};

const normalizeFactors = (rawFactors: AssessmentResponse["factors"]): RiskFactor[] => {
  if (typeof rawFactors === "string") {
    try {
      const parsed = JSON.parse(rawFactors);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  return Array.isArray(rawFactors) ? rawFactors as RiskFactor[] : [];
};

const getFactorReason = (factor: RiskFactor, t: (key: string) => string) => {
  const key = factor?.name?.trim()?.toLowerCase() || "";
  const translatedKey = factorReasoning[key];
  return translatedKey ? t(translatedKey) : factor.description;
};

export function AssessmentResult({ assessment, onClearResult, onNoteUpdated }: AssessmentResultProps) {
  const { t, i18n } = useTranslation();
  const shouldReduceMotion = useReducedMotion();
  const [view, setView] = useState<"patient" | "clinician">("clinician");
  const [isPresenting, setIsPresenting] = useState(false);
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  const [isGeneratingPatientPDF, setIsGeneratingPatientPDF] = useState(false);
  const [pdfError, setPdfError] = useState<string>("");
  const [whatIfFactors, setWhatIfFactors] = useState<{ name: string; impact: string; description: string; logOdds?: number }[] | null>(null);
  const [isEditingNote, setIsEditingNote] = useState(false);
  const [editNoteText, setEditNoteText] = useState("");
  const updateNoteMutation = useUpdateClinicalNote();

  const generatePDF = async () => {
    setPdfError("");
    setIsGeneratingPDF(true);
    try {
      await downloadClinicalAssessmentPdf(assessment);
    } catch (error) {
      console.error("PDF export failed", error);
      setPdfError(t("patientResult.pdfError"));
    } finally {
      setIsGeneratingPDF(false);
    }
  };

  const generatePatientPDF = async (factorBreakdown: any[], patientGuidance: string[]) => {
    setPdfError("");
    setIsGeneratingPatientPDF(true);
    try {
      const targetT = i18next.getFixedT(i18n.language || "en");
      const localizedGuidance = translatePatientAdvice(patientGuidance, targetT);
      await downloadPatientHandoutPdf(assessment, factorBreakdown, localizedGuidance, targetT);
    } catch (error) {
      console.error("Patient PDF export failed", error);
      setPdfError(t("patientResult.pdfError"));
    } finally {
      setIsGeneratingPatientPDF(false);
    }
  };

  const exportToJson = () => {
    const blob = new Blob([JSON.stringify(assessment, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `diabetes-risk-assessment-${assessment.id ?? "report"}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const parseValidScore = (value: unknown): number | null => {
    if (value === null || value === undefined) return null;
    if (typeof value === "string" && value.trim() === "") return null;
    const numeric = Number(value);
    return Number.isFinite(numeric) ? numeric : null;
  };

  const getRiskColor = (category?: string | null, scoreValid = true) => {
    if (!scoreValid || !category) return "text-muted-foreground bg-muted border-border";
    switch (category.toUpperCase()) {
      case "LOW": return "text-emerald-800 bg-emerald-50 border-emerald-200 dark:text-emerald-300 dark:bg-emerald-950/50 dark:border-emerald-900";
      case "MODERATE": return "text-amber-800 bg-amber-50 border-amber-200 dark:text-amber-300 dark:bg-amber-950/50 dark:border-amber-900";
      case "HIGH": return "text-red-800 bg-red-50 border-red-200 dark:text-red-300 dark:bg-red-950/50 dark:border-red-900";
      default: return "text-muted-foreground bg-muted border-border";
    }
  };

  const getGaugeTone = (category?: string | null, scoreValid = true) => {
    if (!scoreValid || !category) {
      return {
        textClass: "text-muted-foreground",
        fill: "hsl(var(--muted-foreground))",
      };
    }
    switch (category.toUpperCase()) {
      case "HIGH":
        return { textClass: "text-red-700 dark:text-red-300", fill: "#ef4444" };
      case "MODERATE":
        return { textClass: "text-amber-800 dark:text-amber-300", fill: "#f59e0b" };
      case "LOW":
        return { textClass: "text-emerald-800 dark:text-emerald-300", fill: "#22c55e" };
      default:
        return {
          textClass: "text-muted-foreground",
          fill: "hsl(var(--muted-foreground))",
        };
    }
  };

  const getRiskColorHex = (category: string) => {
    switch (category.toUpperCase()) {
      case "LOW": return "#16a34a";
      case "MODERATE": return "#d97706";
      case "HIGH": return "#dc2626";
      default: return "#2563eb";
    }
  };

  const { data: patientAssessmentsResponse } = usePatientAssessments(assessment.patientName);
  const patientHistory = useMemo(() => {
    const history = patientAssessmentsResponse?.pages.flatMap(page => page.data) ?? [];
    return history.sort((a, b) => new Date(a.createdAt!).getTime() - new Date(b.createdAt!).getTime());
  }, [patientAssessmentsResponse]);

  const timelineData = useMemo(() => {
    return patientHistory.map(a => {
      // Extract interventions from clinicianAdvice or patientAdvice if it's the current one, else standard
      const interventions = (a as any).prediction?.clinicianAdvice ?? [];
      const hasIntervention = interventions.length > 0;
      const itemScore = parseValidScore(a.riskScore);
      return {
        date: new Date(a.createdAt!).toLocaleDateString(),
        riskScore: itemScore !== null ? itemScore.toFixed(1) : "N/A",
        hba1cLevel: (a as any).hba1cLevel ?? 0,
        interventions,
        hasIntervention,
        riskCategory: a.riskCategory
      };
    });
  }, [patientHistory]);

  const factors = normalizeFactors(assessment.factors);
  const maxAbsLogOdds = Math.max(...factors.map((factor) => Math.abs(factor.logOdds ?? 0)), 1e-6);
  const factorBreakdown: FactorBreakdown[] = factors.map((factor) => ({
    ...factor,
    strength: factor.logOdds == null
      ? 0
      : Math.round((Math.abs(factor.logOdds) / maxAbsLogOdds) * 100),
    plainReason: getFactorReason(factor, t),
  }));
  const increasedRiskFactors = factorBreakdown.filter((factor) => factor.impact === "positive");
  const reducedRiskFactors = factorBreakdown.filter((factor) => factor.impact === "negative");
  const patientFactors = factorBreakdown.filter((factor) => factor.name.toLowerCase() !== "smoking");
  const patientExplanation = assessment.explanation ? {
    ...assessment.explanation,
    patientSummary: t("predictionExplanation.patientSummary"),
    topContributors: assessment.explanation.topContributors.filter((factor) => factor.name.toLowerCase() !== "smoking"),
    strongestPositive: assessment.explanation.strongestPositive.filter((factor) => factor.name.toLowerCase() !== "smoking"),
    strongestNegative: assessment.explanation.strongestNegative.filter((factor) => factor.name.toLowerCase() !== "smoking"),
  } : undefined;

  const chartData = factorBreakdown.map((f) => ({
    name: f.name,
    value: f.impact === 'positive' ? f.strength : -f.strength,
    impact: f.impact,
    description: f.description,
    plainReason: f.plainReason,
    strength: f.strength,
  }));

  const whatIfChartData = useMemo(() => {
    if (!whatIfFactors) return null;
    const maxAbsLogOdds = Math.max(...whatIfFactors.map((factor) => Math.abs(factor.logOdds ?? 0)), 1e-6);
    return whatIfFactors.map((f) => {
      const strength = f.logOdds == null ? 0 : Math.round((Math.abs(f.logOdds) / maxAbsLogOdds) * 100);
      return ({
      name: f.name,
      value: f.impact === 'positive' ? strength : -strength,
      impact: f.impact,
      description: f.description,
      isWhatIf: true,
      });
    });
  }, [whatIfFactors]);

  const numericRiskScore = parseValidScore(assessment?.riskScore);
  const hasValidRiskScore = numericRiskScore !== null;
  const isRuleBased = assessment.predictionMethod === "rule_based" || assessment.fallbackUsed;
  const riskScore = hasValidRiskScore ? numericRiskScore.toFixed(1) : "N/A";
  const normalizedCategory = assessment?.riskCategory?.toUpperCase();
  const gaugeTone = getGaugeTone(normalizedCategory, hasValidRiskScore);
  const cardSeverity: RiskSeverity | null =
    !hasValidRiskScore
      ? null
      : normalizedCategory === "HIGH" || normalizedCategory === "MODERATE" || normalizedCategory === "LOW"
      ? normalizedCategory
      : null;
  const positiveFactors = factors.filter((f: any) => f.impact === "positive");
  const protectiveFactors = factors.filter((f: any) => f.impact !== "positive");
  const patientGuidance = assessment.prediction?.patientAdvice ?? [
    t("patientResult.guidance1"),
    t("patientResult.guidance2"),
    t("patientResult.guidance3"),
  ];
  const clinicianActions = assessment.prediction?.clinicianAdvice ?? [
    t("patientResult.clinicianAction1"),
    t("patientResult.clinicianAction2"),
    t("patientResult.clinicianAction3"),
  ];

  const clinicianSections = useMemo(
    () => [
      { id: "section-overview", label: "Overview" },
      { id: "section-factors", label: "Risk Factors" },
      { id: "section-simulator", label: "Risk Simulator" },
      { id: "section-trends", label: "Trends" },
      { id: "section-recommendations", label: "Recommendations" },
      { id: "section-notes", label: "Notes" },
    ],
    [],
  );

  const formattedDate = assessment?.createdAt
    ? new Date(assessment.createdAt).toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    : "Current session";

  const clampedGaugePercent = hasValidRiskScore
    ? Math.max(0, Math.min(100, numericRiskScore))
    : 0;

  return (
    <motion.div
      id="assessment-result-wrapper"
      initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: shouldReduceMotion ? 0 : 0.25, ease: "easeOut" }}
      className="box-border w-full min-w-0 max-w-full bg-card rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 flex flex-col"
    >
      <div className="flex min-w-0 flex-col gap-3 border-b border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/40 p-4 sm:p-5 rounded-t-2xl">
        <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 space-y-0.5">
            <h2 className="min-w-0 text-lg sm:text-xl font-bold text-[#0F172A] dark:text-slate-100">
              {t("patientResult.assessmentComplete")}
            </h2>
            <p className="text-xs sm:text-sm text-[#64748B] dark:text-slate-400">
              {assessment.patientName || "Patient Record"} · {formattedDate}
            </p>
          </div>
          {onClearResult && (
            <button
              type="button"
              onClick={onClearResult}
              className="print:hidden inline-flex min-h-10 max-w-full shrink-0 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-background px-3.5 py-2 text-sm font-semibold text-[#2563EB] dark:text-blue-400 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
            >
              {t("patientResult.clearResult")}
            </button>
          )}
        </div>

        <div className="flex min-w-0 flex-col gap-3">
          <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
            <div
              role="group"
              aria-label={t("patientResult.resultView")}
              className="grid w-full min-w-0 grid-cols-2 gap-1 rounded-xl bg-muted/65 p-1 sm:w-auto sm:min-w-[17rem]"
            >
              <button
                type="button"
                aria-pressed={view === "patient"}
                onClick={() => setView("patient")}
                className={cn(
                  "inline-flex min-h-10 min-w-0 items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                  view === "patient"
                    ? "bg-background text-blue-800 dark:text-blue-200 shadow-sm"
                    : "text-slate-700 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white"
                )}
              >
                <UserCircle aria-hidden="true" className="h-4 w-4 shrink-0" />
                <span className="min-w-0 break-words">{t("patientResult.patientView")}</span>
              </button>
              <button
                type="button"
                aria-pressed={view === "clinician"}
                onClick={() => setView("clinician")}
                className={cn(
                  "inline-flex min-h-10 min-w-0 items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                  view === "clinician"
                    ? "bg-background text-blue-800 dark:text-blue-200 shadow-sm"
                    : "text-slate-700 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white"
                )}
              >
                <Stethoscope aria-hidden="true" className="h-4 w-4 shrink-0" />
                <span className="min-w-0 break-words">{t("patientResult.clinicianView")}</span>
              </button>
            </div>
            <button
              type="button"
              onClick={() => setIsPresenting(true)}
              aria-expanded={isPresenting}
              aria-controls="patient-presentation-dialog"
              className="pdf-hide-buttons inline-flex min-h-10 w-full max-w-full items-center justify-center gap-2 rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-sm font-semibold text-white transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 active:scale-[0.98] sm:w-auto print:hidden"
            >
              <MonitorPlay aria-hidden="true" className="h-4 w-4 shrink-0" />
              <span>{t("patientResult.present")}</span>
            </button>
          </div>

          <div className="pdf-hide-buttons flex min-w-0 flex-wrap items-center gap-2 print:hidden">
            <VengeanceRadialGlowButton
              type="button"
              onClick={view === "clinician" ? generatePDF : () => generatePatientPDF(patientFactors, patientGuidance)}
              disabled={isGeneratingPDF || isGeneratingPatientPDF}
              aria-label={view === "clinician" ? t("patientResult.exportOfficial") : t("patientResult.exportPatientHandout")}
              size="sm"
              glowColor="rgba(5, 46, 22, 0.35)"
              className="border-emerald-700 bg-emerald-700 text-white hover:bg-emerald-800"
            >
              {(isGeneratingPDF || isGeneratingPatientPDF) ? <Loader2 aria-hidden="true" className="h-4 w-4 shrink-0 animate-spin" /> : <FileText aria-hidden="true" className="h-4 w-4 shrink-0" />}
              <span className="min-w-0 break-words text-left">{(isGeneratingPDF || isGeneratingPatientPDF) ? t("patientResult.generating") : view === "clinician" ? t("patientResult.exportOfficial") : t("patientResult.exportPatientHandout")}</span>
            </VengeanceRadialGlowButton>
            <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2 rounded-xl border border-border/70 bg-muted/30 p-1.5" role="group" aria-label={t("patientResult.reportActions")}>
              <CopySummaryButton
                assessment={assessment}
                label={t("patientResult.copy")}
                copyingLabel={t("patientResult.copying")}
                copiedLabel={t("patientResult.copied")}
                ariaLabel={t("patientResult.copySummary")}
              />
              <button
                type="button"
                onClick={exportToJson}
                className="inline-flex min-h-10 max-w-full items-center justify-center gap-2 rounded-lg border border-border bg-background px-3 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                aria-label={t("patientResult.exportJson")}
              >
                <Download aria-hidden="true" className="h-4 w-4 shrink-0" />
                <span>{t("patientResult.download")}</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex min-h-10 max-w-full items-center justify-center gap-2 rounded-lg border border-border bg-background px-3 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                aria-label={t("patientResult.printReport")}
              >
                <Printer aria-hidden="true" className="h-4 w-4 shrink-0" />
                <span>{t("patientResult.print")}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
      {pdfError ? (
        <p role="alert" className="px-4 pt-3 text-sm text-red-600 sm:px-6" aria-live="assertive">
          {pdfError}
        </p>
      ) : null}

      {(isRuleBased) && (
        <p role="status" className="mx-4 mt-3 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm font-semibold text-red-800 sm:mx-6 print:hidden">
          {t("patientResult.ruleBasedDisclaimer")}
        </p>
      )}

      <AnimatePresence>
        {isPresenting && (
          <PatientPresentationMode 
            assessment={assessment} 
            onClose={() => setIsPresenting(false)} 
          />
        )}
      </AnimatePresence>

      <div className="box-border w-full min-w-0 max-w-full p-4 sm:p-6 lg:p-8">
        <AnimatePresence mode="wait">
          {view === "patient" ? (
            <motion.div
              key="patient"
              initial={shouldReduceMotion ? false : { opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={shouldReduceMotion ? undefined : { opacity: 0, x: 8 }}
              transition={{ duration: shouldReduceMotion ? 0 : 0.18, ease: "easeInOut" }}
              id="assessment-patient-view"
              className="min-w-0 space-y-8"
            >
              {/* Patient Hero */}
              <div className="text-center space-y-4 max-w-2xl mx-auto">
                <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-4 py-2 text-xs font-bold uppercase tracking-wide text-primary">
                  <UserCircle className="h-4 w-4" aria-hidden="true" />
                  {t("patientResult.plainLanguage")}
                </div>
                <h2 className="text-xl sm:text-2xl font-bold text-foreground">{t("patientResult.yourHealthAssessment")}</h2>
                <div className="flex flex-col items-center gap-2">
                  <div className="relative w-44 h-44 sm:w-56 sm:h-56 flex items-center justify-center">
                    <div aria-hidden="true" className="h-full w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <RadialBarChart
                          innerRadius="70%"
                          outerRadius="93%"
                          data={[{ value: hasValidRiskScore ? numericRiskScore : 0 }]}
                          startAngle={210}
                          endAngle={-30}
                        >
                          <PolarAngleAxis type="number" domain={[0, 100]} angleAxisId={0} tick={false} />
                          <RadialBar
                            dataKey="value"
                            cornerRadius={8}
                            background={{ fill: "hsl(var(--muted))" }}
                            fill={gaugeTone.fill}
                            angleAxisId={0}
                            isAnimationActive={!shouldReduceMotion}
                          />
                        </RadialBarChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                      <span className="text-xs font-bold uppercase tracking-widest text-muted-foreground">{t("patientResult.riskLevel")}</span>
                      <span className={cn("text-3xl sm:text-4xl font-black tabular-nums", gaugeTone.textClass)}>
                        {hasValidRiskScore ? `${riskScore}%` : "N/A"}
                      </span>
                      <span className={cn("text-sm font-bold uppercase tracking-wide", gaugeTone.textClass)}>
                        {hasValidRiskScore ? (assessment?.riskCategory ?? "Unknown") : "N/A"}
                      </span>
                    </div>
                  </div>
                </div>
                <p className="text-muted-foreground text-base sm:text-lg">
                  {t("patientResult.basedOnInfo")}<strong>{assessment?.riskCategory?.toLowerCase() ?? "unknown"}</strong>.
                </p>
                <p className="text-xs text-muted-foreground">
                  {isRuleBased
                    ? t("patientResult.ruleBasedDisclaimer")
                    : `Model-estimated risk (${assessment.modelVersion || "version not recorded"}) for educational use — not a medical diagnosis.`}
                </p>
              </div>

              <DataQualityAlerts alerts={assessment.qualityAlerts} />

              <div className="grid gap-4 md:grid-cols-3">
                {patientGuidance.map((item, index) => (
                  <div key={item} className="rounded-xl border border-border bg-card p-4 shadow-xs">
                    <div className="mb-3 flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary">
                      {index + 1}
                    </div>
                    <p className="text-sm leading-6 text-muted-foreground">{item}</p>
                  </div>
                ))}
              </div>

              <PathToImprovement assessment={assessment} />
              <PredictionExplanation explanation={patientExplanation} view="patient" />

              <BiomarkerAlerts alerts={(assessment as any).biomarkerAlerts ?? (assessment as any).alerts ?? undefined} />

              <ClinicalCopilot assessment={assessment} />
            </motion.div>
          ) : (
            <motion.div
              key="clinician"
              initial={shouldReduceMotion ? false : { opacity: 0, x: 8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={shouldReduceMotion ? undefined : { opacity: 0, x: -8 }}
              transition={{ duration: shouldReduceMotion ? 0 : 0.18, ease: "easeInOut" }}
              id="assessment-clinician-view"
              className="min-w-0 space-y-8"
            >
              <AssessmentSectionNav sections={clinicianSections} />

              {/* 1. OVERVIEW */}
              <section id="section-overview" aria-labelledby="heading-overview" className="scroll-mt-28 md:scroll-mt-16 space-y-5">
                <SkiperSeverityCard
                  severity={cardSeverity}
                  className="p-5 sm:p-6"
                >
                  <div className="grid gap-6 lg:grid-cols-[1.25fr_0.95fr] lg:items-center">
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                        <span className="font-bold uppercase tracking-[0.14em] text-[#2563EB] dark:text-blue-400">
                          {t("patientResult.clinicianDecision")}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{assessment.patientName || "Patient Record"}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formattedDate}</span>
                      </div>
                      <h2 id="heading-overview" className="text-2xl font-bold text-foreground">
                        {t("patientResult.detailedInterpretation")}
                      </h2>
                      <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
                        {t("patientResult.clinicianViewDesc")}
                      </p>
                      <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-muted/40 px-3.5 py-2.5 text-xs text-muted-foreground">
                        This score is for educational and research use. The ML model was trained on synthetic data.
                      </div>
                    </div>

                    <div className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-background/95 p-5 shadow-xs space-y-3">
                      <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#64748B] dark:text-slate-400">
                        RESEARCH SCORE
                      </p>
                      <div className="flex flex-wrap items-baseline justify-between gap-3">
                        <p className={cn("text-4xl sm:text-5xl font-black font-display tracking-tight tabular-nums", gaugeTone.textClass)}>
                          {hasValidRiskScore ? (
                            <AnimasterCounter value={numericRiskScore} decimals={1} suffix="%" />
                          ) : (
                            <span>N/A</span>
                          )}
                        </p>
                        <div className={cn("inline-flex w-fit rounded-full border px-3 py-1 text-xs sm:text-sm font-bold uppercase tracking-wide", getRiskColor(assessment.riskCategory, hasValidRiskScore))}>
                          {hasValidRiskScore ? `${assessment.riskCategory} ${t("patientResult.riskLabel")}` : "N/A"}
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800" aria-hidden="true">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{
                              width: `${clampedGaugePercent}%`,
                              backgroundColor: gaugeTone.fill,
                            }}
                          />
                        </div>
                        {(isRuleBased || assessment.predictionMethod === "ml_model") && (
                          <div className="flex justify-between text-[10px] font-medium text-[#64748B] dark:text-slate-400 tabular-nums">
                            <span>Low (&lt;{isRuleBased ? 30 : 20})</span>
                            <span>Moderate ({isRuleBased ? 30 : 20} to &lt;{isRuleBased ? 60 : 50})</span>
                            <span>High (≥{isRuleBased ? 60 : 50})</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </SkiperSeverityCard>

                {/* Clinical Snapshot & Model Metadata */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="bg-card border border-slate-200 dark:border-slate-800 p-4 sm:p-5 rounded-xl shadow-xs">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">{t("patientResult.predictedRisk")}</p>
                    <p className="text-2xl font-bold font-display tabular-nums">
                      {hasValidRiskScore ? `${riskScore}%` : "N/A"}
                    </p>
                    <p className="text-xs text-muted-foreground mt-2">
                      {isRuleBased
                        ? "Clinical rule-based estimate — not an ML prediction"
                        : assessment.predictionMethod === "ml_model"
                          ? "Logistic regression score trained on synthetic data"
                          : "Prediction method not recorded"}
                    </p>
                  </div>
                  <div className="bg-card border border-slate-200 dark:border-slate-800 p-4 sm:p-5 rounded-xl shadow-xs">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">{t("assessment.riskCategory")}</p>
                    <div className={cn("inline-flex px-3 py-1 rounded-full border text-sm font-bold mt-1", getRiskColor(assessment.riskCategory, hasValidRiskScore))}>
                      {hasValidRiskScore ? assessment.riskCategory : "N/A"}
                    </div>
                    <p className="text-xs text-muted-foreground mt-2">Model version: {assessment.modelVersion || "unknown"}</p>
                  </div>
                  <div className="bg-card border border-slate-200 dark:border-slate-800 p-4 sm:p-5 rounded-xl shadow-xs">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">{t("patientResult.vitalsSummary")}</p>
                    <div className="grid grid-cols-3 gap-3 text-sm">
                      <div>
                        <p className="text-[11px] text-muted-foreground">BMI</p>
                        <p className="font-semibold tabular-nums">{assessment?.bmi ?? "--"}</p>
                      </div>
                      <div>
                        <p className="text-[11px] text-muted-foreground">HbA1c</p>
                        <p className="font-semibold tabular-nums">{assessment?.hba1cLevel ? `${assessment.hba1cLevel}%` : "--"}</p>
                      </div>
                      <div>
                        <p className="text-[11px] text-muted-foreground">Glucose</p>
                        <p className="font-semibold tabular-nums">{assessment?.bloodGlucoseLevel ?? "--"}</p>
                      </div>
                    </div>
                  </div>
                </div>

                <DataQualityAlerts alerts={assessment.qualityAlerts} />
                <ClinicalAttentionNavigator navigator={assessment.attentionNavigator} />
                <BiomarkerAlerts alerts={(assessment as any).biomarkerAlerts ?? (assessment as any).alerts ?? undefined} />
              </section>

              {/* 2. RISK FACTORS */}
              <section id="section-factors" aria-labelledby="heading-factors" className="scroll-mt-28 md:scroll-mt-16 space-y-5">
                <div>
                  <h3 id="heading-factors" className="text-lg sm:text-xl font-bold text-[#0F172A] dark:text-slate-100">
                    Risk Factor Breakdown &amp; Contributions
                  </h3>
                  <p className="text-sm text-[#64748B] dark:text-slate-400">
                    Actual model-derived biomarkers pushing estimated risk higher or acting protectively.
                  </p>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="rounded-xl border border-red-200/70 dark:border-red-900/40 bg-card p-5 shadow-xs">
                    <h4 className="mb-3 flex items-center gap-2 font-bold text-[#0F172A] dark:text-slate-100">
                      <AlertCircle className="h-4 w-4 text-[#DC2626]" aria-hidden="true" />
                      {t("patientResult.riskDrivingFactors")}
                    </h4>
                    <div className="space-y-2.5">
                      {positiveFactors.length > 0 ? positiveFactors.map((factor: any) => (
                        <div key={factor.name} className="rounded-lg border border-red-200/70 dark:border-red-900/50 bg-red-50/70 dark:bg-red-950/30 p-3 text-sm">
                          <p className="font-semibold text-[#0F172A] dark:text-red-200">{factor.name}</p>
                          <p className="mt-1 text-xs leading-relaxed text-red-900/80 dark:text-red-300/90">{factor.description}</p>
                        </div>
                      )) : (
                        <p className="text-sm text-muted-foreground">{t("patientResult.noRiskDriving")}</p>
                      )}
                    </div>
                  </div>

                  <div className="rounded-xl border border-emerald-200/70 dark:border-emerald-900/40 bg-card p-5 shadow-xs">
                    <h4 className="mb-3 flex items-center gap-2 font-bold text-[#0F172A] dark:text-slate-100">
                      <CheckCircle2 className="h-4 w-4 text-[#16A34A]" aria-hidden="true" />
                      {t("patientResult.protectiveSignals")}
                    </h4>
                    <div className="space-y-2.5">
                      {protectiveFactors.length > 0 ? protectiveFactors.map((factor: any) => (
                        <div key={factor.name} className="rounded-lg border border-emerald-200/70 dark:border-emerald-900/50 bg-emerald-50/70 dark:bg-emerald-950/30 p-3 text-sm">
                          <p className="font-semibold text-[#0F172A] dark:text-emerald-200">{factor.name}</p>
                          <p className="mt-1 text-xs leading-relaxed text-emerald-900/80 dark:text-emerald-300/90">{factor.description}</p>
                        </div>
                      )) : (
                        <p className="text-sm text-muted-foreground">{t("patientResult.noProtectiveSignals")}</p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Factor Coefficient Chart */}
                <div className="bg-card border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-6 shadow-xs overflow-hidden">
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                    <div>
                      <h4 className="font-bold text-base flex items-center gap-2">
                        <Activity className="w-4 h-4 text-[#2563EB]" aria-hidden="true" /> {t("patientResult.factorCoefficient")}
                      </h4>
                      <div className="mt-1.5 flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-2.5 w-2.5 rounded-xs bg-[#ef4444]" aria-hidden="true" />
                          {t("patientResult.increasesRisk")}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-2.5 w-2.5 rounded-xs bg-[#22c55e]" aria-hidden="true" />
                          {t("patientResult.reducesRisk")}
                        </span>
                      </div>
                    </div>
                    {whatIfChartData && (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 dark:bg-blue-950/50 text-[#1D4ED8] dark:text-blue-300 border border-blue-200 dark:border-blue-800 px-3 py-1 text-xs font-semibold">
                        {t("patientResult.whatIfActive")}
                      </span>
                    )}
                  </div>
                  <div className="h-56 sm:h-64 w-full overflow-x-auto">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={whatIfChartData ?? chartData} layout="vertical" margin={{ top: 8, right: 24, left: 12, bottom: 8 }}>
                        <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="hsl(var(--border))" />
                        <ReferenceLine x={0} stroke="hsl(var(--muted-foreground))" strokeOpacity={0.5} />
                        <XAxis type="number" tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }} />
                        <YAxis dataKey="name" type="category" width={125} tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} />
                        <Tooltip
                          content={({ active, payload }) => {
                            if (active && payload && payload.length) {
                              const data = payload[0].payload;
                              return (
                                <div className="bg-popover text-popover-foreground border border-border p-3 rounded-lg shadow-xl text-sm max-w-xs">
                                  <p className="font-bold mb-1">{data.name}</p>
                                  <p className="text-muted-foreground">{data.description}</p>
                                  {!data.isWhatIf && <p className="text-muted-foreground mt-2">{data.plainReason}</p>}
                                  <p className={cn("mt-2 font-semibold", data.impact === 'positive' ? 'text-red-500' : 'text-green-500')}>
                                    {t("patientResult.impactLabel")}: {data.impact === 'positive' ? t("patientResult.increasesRisk") : t("patientResult.reducesRisk")}
                                  </p>
                                </div>
                              );
                            }
                            return null;
                          }}
                        />
                        <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                          {(whatIfChartData ?? chartData).map((entry: any, index: number) => (
                            <Cell key={`cell-${index}`} fill={entry.impact === 'positive' ? '#ef4444' : '#22c55e'} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <ExplainabilityPanel
                  factors={factorBreakdown}
                  increasedRiskFactors={increasedRiskFactors}
                  reducedRiskFactors={reducedRiskFactors}
                />
              </section>

              {/* 3. RISK SIMULATOR */}
              <section id="section-simulator" aria-label="What-If Risk Simulator" className="scroll-mt-28 md:scroll-mt-16">
                <WhatIfRiskSimulator assessment={assessment} onComparisonFactors={setWhatIfFactors} />
              </section>

              {/* 4. TRENDS */}
              <section id="section-trends" aria-labelledby="heading-trends" className="scroll-mt-28 md:scroll-mt-16">
                <div className="bg-card border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 shadow-xs overflow-hidden">
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                    <div>
                      <h3 id="heading-trends" className="font-bold text-lg flex items-center gap-2 text-[#0F172A] dark:text-slate-100">
                        <Calendar className="w-5 h-5 text-[#2563EB]" aria-hidden="true" /> Longitudinal Patient Risk Tracking
                      </h3>
                      <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
                        Tracks recorded risk scores and HbA1c across timestamped assessments for this patient.
                      </p>
                    </div>
                    <span className="rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-1 text-xs font-semibold text-[#64748B] dark:text-slate-300 tabular-nums">
                      {timelineData.length} {timelineData.length === 1 ? "record" : "records"}
                    </span>
                  </div>

                  {timelineData.length < 2 ? (
                    <div
                      role="status"
                      className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/30 p-6 text-center space-y-3"
                    >
                      {timelineData.length === 1 && (
                        <div className="inline-flex flex-wrap items-center justify-center gap-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-card px-4 py-2 text-xs font-medium text-foreground">
                          <span>Recorded point: <strong>{timelineData[0].date}</strong></span>
                          <span>Risk: <strong>{timelineData[0].riskScore !== "N/A" ? `${timelineData[0].riskScore}%` : "N/A"}</strong></span>
                          <span>HbA1c: <strong>{timelineData[0].hba1cLevel}%</strong></span>
                        </div>
                      )}
                      <p className="text-sm font-medium text-[#64748B] dark:text-slate-300">
                        Additional assessments are needed to display meaningful risk trends.
                      </p>
                    </div>
                  ) : (
                    <div className="h-64 sm:h-80 w-full overflow-x-auto">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={timelineData} margin={{ top: 16, right: 24, left: 12, bottom: 8 }}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                          <XAxis dataKey="date" tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} dy={8} />
                          <YAxis
                            yAxisId="left"
                            domain={[0, 100]}
                            tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                            label={{ value: 'Risk Score (%)', angle: -90, position: 'insideLeft', style: { fill: 'hsl(var(--muted-foreground))', fontSize: 11 } }}
                          />
                          <YAxis
                            yAxisId="right"
                            orientation="right"
                            tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                            label={{ value: 'HbA1c (%)', angle: 90, position: 'insideRight', style: { fill: 'hsl(var(--muted-foreground))', fontSize: 11 } }}
                          />
                          <Tooltip
                            content={({ active, payload, label }) => {
                              if (active && payload && payload.length) {
                                const data = payload[0].payload;
                                return (
                                  <div className="bg-popover text-popover-foreground border border-border p-3 rounded-lg shadow-xl text-sm max-w-xs z-50">
                                    <p className="font-bold mb-2 text-primary">{label}</p>
                                    <p className="font-semibold flex justify-between gap-4">
                                      <span>Risk Score:</span>
                                      <span className={getRiskColor(data.riskCategory, data.riskScore !== "N/A")}>
                                        {data.riskScore !== "N/A" ? `${data.riskScore}%` : "N/A"}
                                      </span>
                                    </p>
                                    <p className="font-semibold flex justify-between gap-4 mt-1">
                                      <span>HbA1c Level:</span>
                                      <span>{data.hba1cLevel}%</span>
                                    </p>
                                    {data.hasIntervention && (
                                      <div className="mt-3 pt-3 border-t border-border">
                                        <p className="font-bold text-xs uppercase tracking-wider text-muted-foreground mb-1">Interventions / Recommendations</p>
                                        <ul className="list-disc pl-4 space-y-1 text-xs">
                                          {data.interventions.map((intervention: string, i: number) => (
                                            <li key={i}>{intervention}</li>
                                          ))}
                                        </ul>
                                      </div>
                                    )}
                                  </div>
                                );
                              }
                              return null;
                            }}
                          />
                          <Legend wrapperStyle={{ paddingTop: "16px" }} formatter={(value) => <span className="text-muted-foreground">{value}</span>} />
                          <Line
                            yAxisId="left"
                            type="monotone"
                            dataKey="riskScore"
                            name="Risk Score (%)"
                            stroke="#2563EB"
                            strokeWidth={2.5}
                            activeDot={{ r: 7 }}
                            dot={(props: any) => {
                              const { cx, cy, payload } = props;
                              if (payload.hasIntervention) {
                                return (
                                  <svg x={cx - 6} y={cy - 6} width={12} height={12} fill="#ef4444" viewBox="0 0 24 24">
                                    <circle cx="12" cy="12" r="10" />
                                  </svg>
                                );
                              }
                              return <circle cx={cx} cy={cy} r={4} fill="#2563EB" />;
                            }}
                          />
                          <Line
                            yAxisId="right"
                            type="monotone"
                            dataKey="hba1cLevel"
                            name="HbA1c (%)"
                            stroke="#D97706"
                            strokeDasharray="5 5"
                            strokeWidth={2}
                            dot={{ r: 3, fill: '#D97706' }}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>
              </section>

              {/* 5. RECOMMENDATIONS */}
              <section id="section-recommendations" aria-labelledby="heading-recommendations" className="scroll-mt-28 md:scroll-mt-16 space-y-4">
                <div>
                  <h3 id="heading-recommendations" className="text-lg sm:text-xl font-bold text-[#0F172A] dark:text-slate-100">
                    {t("patientResult.suggestedFollowUp")}
                  </h3>
                  <p className="text-sm text-[#64748B] dark:text-slate-400">
                    Grouped considerations for diagnostic testing, lifestyle adjustments, follow-up cadence, and prevention planning.
                  </p>
                </div>

                <GroupedRecommendations
                  recommendations={assessment.recommendations}
                  clinicianActions={clinicianActions}
                  audience="clinician"
                />

                <ClinicalCopilot assessment={assessment} />
              </section>

              {/* 6. NOTES */}
              <section id="section-notes" aria-labelledby="heading-notes" className="scroll-mt-28 md:scroll-mt-16 space-y-5">
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-card p-5 shadow-xs">
                  <div className="flex items-center justify-between gap-3 mb-4 border-b border-slate-200/80 dark:border-slate-800 pb-3">
                    <h3 id="heading-notes" className="font-bold text-base flex items-center gap-2 text-[#0F172A] dark:text-slate-100">
                      <FileText className="w-4 h-4 text-[#2563EB]" aria-hidden="true" />
                      Clinical Assessment Note
                    </h3>
                    {!isEditingNote && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditNoteText(assessment.clinicalNote ?? "");
                          setIsEditingNote(true);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-background px-3 py-1.5 text-xs font-semibold text-[#2563EB] dark:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                      >
                        <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                        {assessment.clinicalNote ? t("patientResult.editNote") || "Edit" : t("patientResult.addNote") || "Add Note"}
                      </button>
                    )}
                  </div>

                  {isEditingNote ? (
                    <div className="space-y-3">
                      <label htmlFor="clinical-assessment-note" className="sr-only">
                        Clinical note
                      </label>
                      <Textarea
                        id="clinical-assessment-note"
                        value={editNoteText}
                        onChange={(e) => setEditNoteText(e.target.value)}
                        placeholder="Enter clinical observations, follow-up plans, or context..."
                        className="min-h-[140px] text-sm"
                      />
                      <div className="flex gap-2 justify-end">
                        <button
                          type="button"
                          onClick={() => {
                            setIsEditingNote(false);
                            setEditNoteText("");
                          }}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-border hover:bg-muted transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                        >
                          <X className="w-3.5 h-3.5" aria-hidden="true" />
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            updateNoteMutation.mutate(
                              { id: assessment.id!, clinicalNote: editNoteText },
                              {
                                onSuccess: ({ clinicalNote }) => {
                                  onNoteUpdated?.(clinicalNote);
                                  setIsEditingNote(false);
                                },
                              },
                            );
                          }}
                          disabled={updateNoteMutation.isPending}
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[#2563EB] text-white hover:bg-[#1D4ED8] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:opacity-50"
                        >
                          {updateNoteMutation.isPending ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                          ) : (
                            <Save className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                          Save Note
                        </button>
                      </div>
                    </div>
                  ) : assessment.clinicalNote && assessment.explainableInsights ? (
                    <ClinicalNoteViewer
                      noteText={assessment.clinicalNote}
                      insights={assessment.explainableInsights as any}
                    />
                  ) : assessment.clinicalNote ? (
                    <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-muted/30 p-4">
                      <p className="whitespace-pre-wrap leading-relaxed text-sm">{assessment.clinicalNote}</p>
                    </div>
                  ) : (
                    <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 p-6 text-center space-y-3">
                      <p className="text-sm text-muted-foreground">
                        {t("patientResult.noClinicalNotes") || "No clinical notes recorded for this assessment."}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setEditNoteText("");
                          setIsEditingNote(true);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                      >
                        <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                        {t("patientResult.addNote") || "Add Note"}
                      </button>
                    </div>
                  )}
                </div>
              </section>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}


import React from 'react';
import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AppLayout } from "@/components/layout/AppLayout";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { EmptyState } from "@/components/EmptyState";
import { AssessmentResult } from "@/components/AssessmentResult";
import { BMIClassificationHelper } from "@/components/BMIClassificationHelper";
import { useCreateAssessment, useAssessments } from "@/hooks/use-assessments";
import { Activity, AlertCircle, ArrowLeft, CheckCircle2, HeartPulse, Pencil, Plus, SlidersHorizontal, TrendingUp, UploadCloud, UserCircle, Info, X } from "lucide-react";
import { api, type AssessmentPreviewResponse, type AssessmentResponse } from "@shared/routes";
import { insertAssessmentSchema } from "@shared/schema";
import { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from "@/components/ui/tooltip";
import { SmartFhirConnect } from "@/components/SmartFhirConnect";
import { MedicalLoader } from "@/components/ui/medical-loader";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "react-i18next";
import { ApiClient } from "@/lib/apiClient";
import {
  saveAssessmentDraft,
  loadAssessmentDraft,
  clearAssessmentDraft,
} from "@/utils/assessmentDrafts";
import {
  VengeanceRadialGlowButton,
  VengeanceSpotlightCard,
} from "@/components/premium";
const formSchema = insertAssessmentSchema.pick({
  patientName: true,
  gender: true,
  hypertension: true,
  heartDisease: true,
  smokingHistory: true,
  bloodGlucoseLevel: true,
  insulin: true,
  skinThickness: true,
}).extend({
  // Transform empty inputs to undefined and validate range parameters
  age: z.preprocess((val) => (val === "" || val === undefined ? undefined : Number(val)), 
    z.number({ error: "Age must be a number" })
     .min(0, "Age cannot be negative")
     .max(125, "Please enter a valid age between 0 and 125")),
  
  bmi: z.preprocess((val) => (val === "" || val === undefined ? undefined : Number(val)), 
    z.number({ error: "BMI must be a number" })
     .min(10, "BMI is too low (minimum 10)")
     .max(70, "BMI is too high (maximum 70)")),
     
  hba1cLevel: z.preprocess((val) => (val === "" || val === undefined ? undefined : Number(val)), 
    z.number({ error: "HbA1c must be a number" })
     .min(2, "HbA1c level is too low (minimum 2%)")
     .max(20, "HbA1c level is too high (maximum 20%)")),
});

type AssessmentFormData = z.infer<typeof formSchema>;

const inputClass =
  "w-full h-11 rounded-xl border border-slate-200 dark:border-slate-700 bg-background px-3.5 py-2.5 text-sm text-foreground placeholder-slate-400 dark:placeholder-slate-500 shadow-xs outline-none transition-all duration-150 focus:border-[#2563EB] dark:focus:border-blue-500 focus:ring-4 focus:ring-blue-600/15 dark:focus:ring-blue-500/20";

const getInputClass = (hasError: boolean) =>
  `${inputClass} ${hasError ? "border-red-500 focus:border-red-500 focus:ring-red-100 dark:focus:ring-red-950/50 ring-2 ring-red-500/20" : ""}`;

const labelClass = "text-sm font-semibold text-[#0F172A] dark:text-slate-200";

const sectionHeadingClass =
  "flex items-center gap-2 border-b border-slate-200/80 dark:border-slate-800 pb-3 text-xs font-bold uppercase tracking-[0.14em] text-[#64748B] dark:text-slate-400";

// dashboardStats removed and calculated dynamically inside the component

function getRiskBadgeClass(category?: string) {
  switch ((category ?? "").toUpperCase()) {
    case "LOW":
      return "border-green-200 bg-green-50 text-green-700 dark:border-green-900 dark:bg-green-950/30 dark:text-green-400";
    case "MODERATE":
      return "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-400";
    case "HIGH":
      return "border-red-200 bg-red-50 text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-400";
    default:
      return "border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-gray-800 dark:text-slate-400";
  }
}

export default function Dashboard() {
  useEffect(() => {
    document.title = "Clinical Insight Engine - Dashboard";
  }, []);

  const [result, setResult] = useState<AssessmentResponse | null>(null);
  const [isEditingInputs, setIsEditingInputs] = useState(false);
  const [preview, setPreview] = useState<AssessmentPreviewResponse | null>(null);
  const [previewPending, setPreviewPending] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [draftRestored, setDraftRestored] = useState(false);
  const [previewRetry, setPreviewRetry] = useState(0);
  const { mutate: createAssessment, isPending, error } = useCreateAssessment();
  const { toast } = useToast();
  const { t } = useTranslation();

  const { data: assessmentsData } = useAssessments({ limit: 50 });
  const assessments = assessmentsData?.data ?? [];

  const dashboardStats = useMemo(() => {
    const validScores = assessments
      .map((a) => Number(a.riskScore))
      .filter((s) => Number.isFinite(s));
    const avgScore = validScores.length
      ? (validScores.reduce((sum, score) => sum + score, 0) / validScores.length).toFixed(1)
      : "—";
    return {
      total: assessments.length,
      highRisk: assessments.filter((a) => (a.riskCategory || "").toUpperCase() === "HIGH").length,
      avgScore,
    };
  }, [assessments]);

  const stats = useMemo(() => {
    const total = dashboardStats.total;
    const highRiskPct = total > 0 ? ((dashboardStats.highRisk / total) * 100).toFixed(0) : "0";

    return [
      { label: "Total Assessments", value: String(total), icon: Activity },
      {
        label: "Average Risk Score",
        value: dashboardStats.avgScore === "—" ? "N/A" : `${dashboardStats.avgScore}%`,
        icon: TrendingUp,
      },
      { label: "High Risk Cases", value: `${highRiskPct}%`, icon: AlertCircle },
    ];
  }, [dashboardStats]);

  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
    setValue,
    reset,
  } = useForm<AssessmentFormData>({
    resolver: zodResolver(formSchema) as any,
    shouldUnregister: false,
    defaultValues: {
      patientName: "",
      hypertension: false,
      heartDisease: false,
      smokingHistory: "never",
      gender: "Female",
      age: undefined,
      bmi: undefined,
      hba1cLevel: undefined,
      bloodGlucoseLevel: undefined,
      insulin: undefined,
      skinThickness: undefined,
    },
  });

  const handleStartNewAssessment = () => {
    setResult(null);
    setIsEditingInputs(false);
    reset();
    clearAssessmentDraft();
    setDraftRestored(false);
  };

  const onSubmit = (data: AssessmentFormData) => {
    createAssessment(data, {
      onSuccess: (created) => {
        setResult(created);
        setIsEditingInputs(false);
        clearAssessmentDraft();
        setDraftRestored(false);
        window.scrollTo({ top: 0, behavior: "smooth" });
      },
    });
  };

  const watchedValues = watch() as AssessmentFormData;
  const isHypertension = watch("hypertension");
  const isHeartDisease = watch("heartDisease");

  const parsedForPreview = useMemo(() => formSchema.safeParse(watchedValues), [watchedValues]);

  const requiredCompletion = useMemo(() => {
    const checks = [
      Boolean(watchedValues.patientName && watchedValues.patientName.trim().length > 0),
      watchedValues.age !== undefined && watchedValues.age !== null && `${watchedValues.age}`.trim() !== "",
      Boolean(watchedValues.gender),
      Boolean(watchedValues.smokingHistory),
      watchedValues.bmi !== undefined && watchedValues.bmi !== null && `${watchedValues.bmi}`.trim() !== "",
      watchedValues.hba1cLevel !== undefined && watchedValues.hba1cLevel !== null && `${watchedValues.hba1cLevel}`.trim() !== "",
      watchedValues.bloodGlucoseLevel !== undefined && watchedValues.bloodGlucoseLevel !== null && `${watchedValues.bloodGlucoseLevel}`.trim() !== "",
    ];
    const completed = checks.filter(Boolean).length;
    const total = checks.length;
    return {
      completed,
      total,
      percent: Math.round((completed / total) * 100),
    };
  }, [watchedValues]);

  const showFullWidthResult = Boolean(result && !isEditingInputs && !isPending);

  const bmiIndicator = useMemo(() => {
    const val = Number(watchedValues.bmi);
    if (!watchedValues.bmi || isNaN(val)) return null;
    if (val < 18.5) return { label: "Underweight", bg: "bg-blue-50 text-blue-700 border border-blue-100 dark:bg-blue-950/20 dark:text-blue-300 dark:border-blue-900/30" };
    if (val < 25) return { label: "Normal", bg: "bg-emerald-50 text-emerald-700 border border-emerald-100 dark:bg-emerald-950/20 dark:text-emerald-300 dark:border-emerald-900/30" };
    if (val < 30) return { label: "Overweight", bg: "bg-amber-50 text-amber-700 border border-amber-100 dark:bg-amber-950/20 dark:text-amber-300 dark:border-amber-900/30" };
    return { label: "Obese", bg: "bg-rose-50 text-rose-700 border border-rose-100 dark:bg-rose-950/20 dark:text-rose-300 dark:border-rose-900/30" };
  }, [watchedValues.bmi]);

  const hba1cIndicator = useMemo(() => {
    const val = Number(watchedValues.hba1cLevel);
    if (!watchedValues.hba1cLevel || isNaN(val)) return null;
    if (val < 5.7) return { label: "Normal", bg: "bg-emerald-50 text-emerald-700 border border-emerald-100 dark:bg-emerald-950/20 dark:text-emerald-300 dark:border-emerald-900/30" };
    if (val < 6.5) return { label: "Pre-diabetic", bg: "bg-amber-50 text-amber-700 border border-amber-100 dark:bg-amber-950/20 dark:text-amber-300 dark:border-amber-900/30" };
    return { label: "High Risk", bg: "bg-rose-50 text-rose-700 border border-rose-100 dark:bg-rose-950/20 dark:text-rose-300 dark:border-rose-900/30" };
  }, [watchedValues.hba1cLevel]);

  // Load draft from localStorage on mount and populate form with reset(draft)
  useEffect(() => {
    try {
      const record = loadAssessmentDraft();
      if (record?.data) {
        reset(record.data as any);
        setDraftRestored(true);
      }
    } catch {
      toast({
        title: "Draft restore failed",
        description: "Could not restore your previous draft. The data may be corrupted.",
        variant: "destructive",
      });
    }
  }, [reset, toast]);

  const previewPayloadKey = useMemo(
    () => (parsedForPreview.success ? JSON.stringify(parsedForPreview.data) : null),
    [parsedForPreview],
  );

  useEffect(() => {
    if (!previewPayloadKey || showFullWidthResult) {
      setPreview(null);
      setPreviewError(null);
      setPreviewPending(false);
      return;
    }

    const previewPayload = JSON.parse(previewPayloadKey);
    const controller = new AbortController();
    setPreviewPending(true);
    setPreviewError(null);

    const timeout = setTimeout(async () => {
      try {
        const data = await ApiClient.post(api.assessments.preview.path, previewPayload, { signal: controller.signal });

        const parsed = api.assessments.preview.responses[200].parse(data);
        setPreview(parsed);
      } catch (previewErr: unknown) {
        if ((previewErr as Error).name === "AbortError") {
          return;
        }
        setPreview(null);
        setPreviewError((previewErr as Error).message ?? "Failed to generate preview");
      } finally {
        setPreviewPending(false);
      }
    }, 800);

    return () => {
      controller.abort();
      clearTimeout(timeout);
    };
  }, [previewPayloadKey, showFullWidthResult, previewRetry]);

  // Autosave draft on form changes (debounced every 5 seconds)
  const formData = watch();
  useEffect(() => {
    if (result && !isEditingInputs) return;
    if (
      formData &&
      (formData.patientName ||
        formData.age !== undefined ||
        formData.bmi !== undefined ||
        formData.hba1cLevel !== undefined ||
        formData.bloodGlucoseLevel !== undefined ||
        formData.hypertension ||
        formData.heartDisease)
    ) {
      const timer = setTimeout(() => {
        saveAssessmentDraft(formData as any);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [formData, result]);

  return (
    <ErrorBoundary>
      <AppLayout>
      <TooltipProvider delayDuration={300}>
        <div className="space-y-6 lg:space-y-8">
        <div className="grid gap-5 lg:grid-cols-[1fr_auto] lg:items-end">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-blue-200/70 dark:border-blue-800/60 bg-blue-50 dark:bg-blue-950/50 px-3.5 py-1.5 text-xs font-semibold text-[#1D4ED8] dark:text-blue-300">
              <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
              Clinical AI workspace
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold font-display text-[#0F172A] dark:text-slate-100 tracking-tight">
              {showFullWidthResult ? "Assessment Workspace" : "New Assessment"}
            </h1>
            <p className="text-[#64748B] dark:text-slate-400 mt-1.5 text-sm sm:text-base max-w-2xl leading-relaxed">
              Diabetes-risk screening workspace (educational and research prototype).
            </p>
            {!showFullWidthResult && (
              <div className="mt-4">
                <SmartFhirConnect onDataLoaded={(data) => {
                  const allowedKeys = [
                    "patientName", "gender", "age", "hypertension", "heartDisease",
                    "smokingHistory", "bmi", "hba1cLevel", "bloodGlucoseLevel",
                  ];
                  Object.entries(data).forEach(([k, v]) => {
                    if (allowedKeys.includes(k) && v !== undefined && v !== null) {
                      setValue(k as any, v as any, { shouldDirty: true, shouldValidate: true });
                    }
                  });
                }} />
              </div>
            )}
          </div>

<div className="grid grid-cols-1 gap-3 sm:grid-cols-4 lg:min-w-115">
            {assessments.length === 0 ? (
              <div className="sm:col-span-4">
                <EmptyState
                  icon={Activity}
                  title={t('dashboard.emptyState.title')}
                  description={t('dashboard.emptyState.description')}
                  actionLabel={t('dashboard.emptyState.actionLabel')}
                  actionOnClick={() =>
                    document
                      .getElementById("assessment-form")
                      ?.scrollIntoView({ behavior: "smooth", block: "start" })
                  }
                />
              </div>
            ) : (
              <>
                {stats.map((stat) => {
                  const Icon = stat.icon;
                  return (
                    <VengeanceSpotlightCard
                      key={stat.label}
                      className="rounded-2xl border border-border bg-card p-4 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md hover:shadow-blue-500"
                    >
                      <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400">
                        <Icon className="h-5 w-5" />
                      </div>
                      <p className="text-lg font-black text-foreground">{stat.value}</p>
                      <p className="mt-1 text-xs font-bold uppercase tracking-[0.12em] text-slate-400 dark:text-slate-500">{stat.label}</p>
                    </VengeanceSpotlightCard>
                  );
                })}
                <a
                  href="/import"
                  className="group rounded-2xl border-2 border-dashed border-blue-200 dark:border-blue-900 bg-blue-50/50 dark:bg-blue-950/20 p-4 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md hover:border-blue-400 dark:hover:border-blue-700 hover:bg-blue-50 dark:hover:bg-blue-950/40 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
                >
                  <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl bg-blue-100 dark:bg-blue-900 text-blue-600 dark:text-blue-400 group-hover:bg-blue-200 dark:group-hover:bg-blue-800 transition-colors">
                    <UploadCloud className="h-5 w-5" />
                  </div>
                  <p className="text-lg font-black text-blue-700 dark:text-blue-400">Batch Import</p>
                  <p className="mt-1 text-xs font-bold uppercase tracking-[0.12em] text-blue-500 dark:text-blue-400">CSV / Excel &rarr;</p>
                </a>
              </>
            )}
          </div>
        </div>

        {isPending ? (
          <section
            aria-label={t("patientResult.assessmentComplete")}
            aria-live="polite"
            className="w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-card p-6 sm:p-10 shadow-sm flex flex-col items-center justify-center min-h-[420px]"
          >
            <MedicalLoader type="heartbeat" size="xl" className="mb-5 text-[#2563EB]" aria-hidden="true" />
            <h2 className="text-xl sm:text-2xl font-bold text-[#0F172A] dark:text-slate-100 mb-2">Analyzing Patient Data...</h2>
            <p className="text-[#64748B] dark:text-slate-400 text-center max-w-md mb-8 text-sm sm:text-base">
              Processing clinical indicators, computing vital correlations, and generating risk prediction.
            </p>
            <div className="w-full max-w-4xl space-y-5 opacity-70">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-28 bg-slate-100 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800 rounded-xl animate-pulse" />
                ))}
              </div>
              <div className="h-56 bg-slate-100 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800 rounded-xl animate-pulse w-full" />
            </div>
          </section>
        ) : showFullWidthResult && result ? (
          <section aria-label={t("patientResult.assessmentComplete")} className="w-full space-y-5">
            {/* Compact Patient Summary & Quick Workspace Actions */}
            <div className="print:hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-card p-4 sm:p-5 shadow-xs flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 min-w-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950/60 text-[#2563EB] dark:text-blue-400">
                    <UserCircle className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[#64748B] dark:text-slate-400">Completed Assessment</p>
                    <p className="text-base font-bold text-[#0F172A] dark:text-slate-100 truncate">
                      {result.patientName || "Patient Record"}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
                  <span className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-1">
                    {result.gender ?? "—"} · {result.age ?? "—"} yrs
                  </span>
                  <span className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-1">
                    HbA1c: <strong className="text-[#0F172A] dark:text-slate-100">{result.hba1cLevel ?? "--"}%</strong>
                  </span>
                  <span className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-1">
                    BMI: <strong className="text-[#0F172A] dark:text-slate-100">{result.bmi ?? "--"}</strong>
                  </span>
                  <span className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-1">
                    Glucose: <strong className="text-[#0F172A] dark:text-slate-100">{result.bloodGlucoseLevel ?? "--"} mg/dL</strong>
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsEditingInputs(true)}
                  className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-background px-4 py-2 text-sm font-semibold text-[#0F172A] dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                >
                  <Pencil className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
                  Edit Inputs
                </button>
                <button
                  type="button"
                  onClick={handleStartNewAssessment}
                  className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1D4ED8] transition-colors shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  New Assessment
                </button>
              </div>
            </div>

            <AssessmentResult assessment={result} onClearResult={handleStartNewAssessment} />
          </section>
        ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,45fr)_minmax(0,55fr)] lg:items-start">
          <div className="print:hidden min-w-0">
            <form
              id="assessment-form"
              onSubmit={handleSubmit(onSubmit)}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-card p-5 sm:p-6 shadow-xs transition-all duration-200"
            >
                <div className="mb-6 pb-4 border-b border-slate-200/80 dark:border-slate-800 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-lg font-bold text-[#0F172A] dark:text-slate-100">
                        Clinical Input Form
                      </h2>
                      <p className="text-xs text-[#64748B] dark:text-slate-400">
                        Complete core patient demographics, vitals, and history markers.
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-1 text-xs font-semibold text-[#0F172A] dark:text-slate-200 tabular-nums">
                      <CheckCircle2 className={requiredCompletion.completed === requiredCompletion.total ? "h-3.5 w-3.5 text-[#16A34A]" : "h-3.5 w-3.5 text-slate-400"} aria-hidden="true" />
                      {requiredCompletion.completed}/{requiredCompletion.total} core fields
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800" aria-hidden="true">
                    <div
                      className="h-full rounded-full bg-[#2563EB] transition-all duration-300"
                      style={{ width: `${requiredCompletion.percent}%` }}
                    />
                  </div>
                </div>

                {result && isEditingInputs && (
                  <div className="mb-5 p-3.5 bg-blue-50/80 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-xl flex flex-wrap items-center justify-between gap-3 text-sm">
                    <span className="font-medium text-[#1D4ED8] dark:text-blue-300">
                      Editing inputs with your existing values preserved.
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsEditingInputs(false)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-white dark:bg-slate-900 border border-blue-200 dark:border-blue-800 px-3 py-1.5 text-xs font-semibold text-[#1D4ED8] dark:text-blue-300 hover:bg-blue-50 dark:hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                      Back to Result
                    </button>
                  </div>
                )}

                {draftRestored && (
                  <div className="mb-5 p-3.5 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-xl flex items-center justify-between text-blue-700 dark:text-blue-300">
                    <div className="flex items-center gap-2 text-sm font-medium">
                      <Info className="w-4 h-4 shrink-0" />
                      <span>Draft restored from your last session</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDraftRestored(false)}
                      className="p-1 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900/50 text-blue-500 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                      aria-label="Dismiss banner"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {!!error && (
                  <div role="alert" className="mb-5 p-4 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-xl flex items-start gap-3 text-red-700 dark:text-red-400">
                    <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-sm">Assessment Failed</p>
                      <p className="text-sm opacity-90">{(error as Error).message}</p>
                    </div>
                  </div>
                )}

                <div className="space-y-5">
                  {/* 1. Patient Information */}
                  <section className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 p-4 sm:p-5">
                    <h3 className={sectionHeadingClass}>
                      <UserCircle className="w-4 h-4 text-[#2563EB]" aria-hidden="true" /> 1. Patient Information
                    </h3>
                    <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
                      <div className="space-y-1.5 sm:col-span-2">
                        <label htmlFor="patientName" className={labelClass}>Patient Name</label>
                        <input
                          id="patientName"
                          type="text"
                          {...register("patientName")}
                          aria-invalid={!!errors.patientName}
                          className={getInputClass(!!errors.patientName)}
                          placeholder="e.g., John Doe"
                          aria-label="Patient full name"
                          aria-describedby="patientName-guidance"
                        />
                        <p id="patientName-guidance" className="text-xs text-[#64748B] dark:text-slate-400">Enter the full name used in the clinical record.</p>
                        {errors.patientName && <p role="alert" className="text-xs font-semibold text-[#DC2626] mt-1">{errors.patientName.message}</p>}
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex items-center gap-1.5">
                          <label htmlFor="age" className={labelClass}>Age (yrs)</label>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <button type="button" aria-label="Age clinical info" className="text-slate-400 hover:text-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded">
                                <Info className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                            </TooltipTrigger>
                            <TooltipContent>
                              <p className="text-xs max-w-50">Model is optimized for adults aged 18-80. Risk typically increases with age.</p>
                            </TooltipContent>
                          </Tooltip>
                        </div>
                        <input
                          id="age"
                          type="number"
                          {...register("age")}
                          aria-invalid={!!errors.age}
                          className={getInputClass(!!errors.age)}
                          placeholder="e.g. 45 years"
                          aria-label="Patient age in years"
                          aria-describedby="age-guidance"
                        />
                        {errors.age ? (
                          <p role="alert" className="text-xs font-semibold text-[#DC2626] mt-1">{errors.age.message}</p>
                        ) : (
                          <p id="age-guidance" className="text-xs text-[#64748B] dark:text-slate-400">Use whole years; intended for adult patients.</p>
                        )}
                      </div>

                      <div className="space-y-1.5 sm:col-span-3">
                        <span id="gender-label" className={labelClass}>Gender</span>
                        <div
                          role="group"
                          aria-labelledby="gender-label"
                          className={`grid grid-cols-2 gap-1 rounded-xl bg-slate-200/70 dark:bg-slate-800 p-1 transition-all duration-150 ${errors.gender ? "ring-2 ring-red-500 bg-red-50/40 dark:bg-red-950/20" : ""}`}
                        >
                          {["Male", "Female"].map((g) => (
                            <label key={g} className="flex-1 cursor-pointer">
                              <input type="radio" value={g} {...register("gender")} className="peer sr-only" />
                              <div className="text-center px-3 py-2.5 rounded-lg transition-all duration-150 font-semibold text-sm text-slate-600 dark:text-slate-400 hover:text-[#2563EB] dark:hover:text-blue-400 peer-checked:bg-card peer-checked:text-[#1D4ED8] dark:peer-checked:text-blue-300 peer-checked:shadow-xs peer-focus-visible:ring-2 peer-focus-visible:ring-blue-500">
                                {g}
                              </div>
                            </label>
                          ))}
                        </div>
                        {errors.gender && <p role="alert" className="text-xs font-semibold text-[#DC2626] mt-1">{errors.gender.message}</p>}
                      </div>

                      <div className="space-y-1.5 sm:col-span-3">
                        <span id="smoking-label" className={labelClass}>Smoking History</span>
                        <div
                          role="group"
                          aria-labelledby="smoking-label"
                          className={`grid grid-cols-2 gap-1 rounded-xl bg-slate-200/70 dark:bg-slate-800 p-1 transition-all duration-150 sm:grid-cols-4 ${errors.smokingHistory ? "ring-2 ring-red-500 bg-red-50/40 dark:bg-red-950/20" : ""}`}
                        >
                          {[{ value: "never", label: "Never" }, { value: "former", label: "Former" }, { value: "current", label: "Current" }, { value: "No Info", label: "Not recorded" }].map(({ value, label }) => (
                            <label key={value} className="flex-1 cursor-pointer">
                              <input type="radio" value={value} {...register("smokingHistory")} className="peer sr-only" />
                              <div className="text-center px-2.5 py-2.5 rounded-lg transition-all duration-150 font-semibold text-xs sm:text-sm text-slate-600 dark:text-slate-400 hover:text-[#2563EB] dark:hover:text-blue-400 peer-checked:bg-card peer-checked:text-[#1D4ED8] dark:peer-checked:text-blue-300 peer-checked:shadow-xs peer-focus-visible:ring-2 peer-focus-visible:ring-blue-500">
                                {label}
                              </div>
                            </label>
                          ))}
                        </div>
                        {errors.smokingHistory && <p role="alert" className="text-xs font-semibold text-[#DC2626] mt-1">{errors.smokingHistory.message}</p>}
                      </div>
                    </div>
                  </section>

                  {/* 2. Clinical Vitals */}
                  <section className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 p-4 sm:p-5">
                    <h3 className={sectionHeadingClass}>
                      <HeartPulse className="w-4 h-4 text-[#2563EB]" aria-hidden="true" /> 2. Clinical Vitals
                    </h3>
                    <div className="mt-4 grid gap-4 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between w-full">
                          <div className="flex items-center gap-1.5">
                            <label htmlFor="bmi" className={labelClass}>BMI (kg/m²)</label>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <button type="button" aria-label="BMI ranges info" className="text-slate-400 hover:text-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded">
                                  <Info className="w-3.5 h-3.5" aria-hidden="true" />
                                </button>
                              </TooltipTrigger>
                              <TooltipContent>
                                <div className="text-xs max-w-50 space-y-1">
                                  <p className="font-bold">Body Mass Index:</p>
                                  <p>• Normal: 18.5 - 24.9</p>
                                  <p>• Overweight: 25.0 - 29.9</p>
                                  <p>• Obese: ≥ 30.0</p>
                                </div>
                              </TooltipContent>
                            </Tooltip>
                          </div>
                          {bmiIndicator && (
                            <span className={`text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full font-bold border ${bmiIndicator.bg}`}>
                              {bmiIndicator.label}
                            </span>
                          )}
                        </div>
                        <div className="relative">
                          <input
                            id="bmi"
                            type="number"
                            step="0.1"
                            {...register("bmi")}
                            aria-invalid={!!errors.bmi}
                            className={getInputClass(!!errors.bmi)}
                            placeholder="e.g. 24.5 kg/m²"
                            aria-label="Body mass index in kilograms per square meter"
                            aria-describedby="bmi-guidance"
                          />
                          {watchedValues.bmi && (
                            <button type="button" aria-label="Clear BMI" onClick={() => setValue("bmi", undefined as any, { shouldValidate: true, shouldDirty: true })} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors bg-background rounded p-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
                              <X className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                        {errors.bmi ? (
                          <p role="alert" className="text-xs font-semibold text-[#DC2626] mt-1">{errors.bmi.message}</p>
                        ) : (
                          <p id="bmi-guidance" className="text-xs text-[#64748B] dark:text-slate-400">Enter BMI in kg/m², typically 18.5–30+.</p>
                        )}
                        <BMIClassificationHelper bmi={watchedValues.bmi} />
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between w-full">
                          <div className="flex items-center gap-1.5">
                            <label htmlFor="hba1cLevel" className={labelClass}>HbA1c Level (%)</label>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <button type="button" aria-label="HbA1c ranges info" className="text-slate-400 hover:text-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded">
                                  <Info className="w-3.5 h-3.5" aria-hidden="true" />
                                </button>
                              </TooltipTrigger>
                              <TooltipContent>
                                <div className="text-xs max-w-50 space-y-1">
                                  <p className="font-bold">Glycated Hemoglobin:</p>
                                  <p>• Normal: &lt; 5.7%</p>
                                  <p>• Prediabetes: 5.7% - 6.4%</p>
                                  <p>• Diabetes: ≥ 6.5%</p>
                                </div>
                              </TooltipContent>
                            </Tooltip>
                          </div>
                          {hba1cIndicator && (
                            <span className={`text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full font-bold border ${hba1cIndicator.bg}`}>
                              {hba1cIndicator.label}
                            </span>
                          )}
                        </div>
                        <div className="relative">
                          <input
                            id="hba1cLevel"
                            type="number"
                            step="0.1"
                            {...register("hba1cLevel")}
                            aria-invalid={!!errors.hba1cLevel}
                            className={getInputClass(!!errors.hba1cLevel)}
                            placeholder="e.g. 5.7%"
                            aria-label="HbA1c level percentage"
                            aria-describedby="hba1cLevel-guidance"
                          />
                          {watchedValues.hba1cLevel && (
                            <button type="button" aria-label="Clear HbA1c" onClick={() => setValue("hba1cLevel", undefined as any, { shouldValidate: true, shouldDirty: true })} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors bg-background rounded p-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
                              <X className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                        {errors.hba1cLevel ? (
                          <p role="alert" className="text-xs font-semibold text-[#DC2626] mt-1">{errors.hba1cLevel.message}</p>
                        ) : (
                          <p id="hba1cLevel-guidance" className="text-xs text-[#64748B] dark:text-slate-400">Most recent HbA1c lab percentage.</p>
                        )}
                      </div>

                      <div className="space-y-1.5 sm:col-span-2">
                        <div className="flex items-center gap-1.5">
                          <label htmlFor="bloodGlucoseLevel" className={labelClass}>Blood Glucose Level (mg/dL)</label>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <button type="button" aria-label="Blood glucose ranges info" className="text-slate-400 hover:text-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded">
                                <Info className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                            </TooltipTrigger>
                            <TooltipContent>
                              <div className="text-xs max-w-50 space-y-1">
                                <p className="font-bold">Fasting Blood Sugar:</p>
                                <p>• Normal: &lt; 100 mg/dL</p>
                                <p>• Prediabetes: 100 - 125 mg/dL</p>
                                <p>• Diabetes: ≥ 126 mg/dL</p>
                              </div>
                            </TooltipContent>
                          </Tooltip>
                        </div>
                        <div className="relative">
                          <input
                            id="bloodGlucoseLevel"
                            type="number"
                            {...register("bloodGlucoseLevel")}
                            aria-invalid={!!errors.bloodGlucoseLevel}
                            className={getInputClass(!!errors.bloodGlucoseLevel)}
                            placeholder="e.g. 140 mg/dL"
                            aria-label="Blood glucose level in milligrams per deciliter"
                            aria-describedby="bloodGlucoseLevel-guidance"
                          />
                          {watchedValues.bloodGlucoseLevel && (
                            <button type="button" aria-label="Clear blood glucose" onClick={() => setValue("bloodGlucoseLevel", undefined as any, { shouldValidate: true, shouldDirty: true })} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors bg-background rounded p-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
                              <X className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                        <p id="bloodGlucoseLevel-guidance" className="text-xs text-[#64748B] dark:text-slate-400">Most recent fasting or clinical glucose reading (mg/dL).</p>
                        {errors.bloodGlucoseLevel && <p role="alert" className="text-xs font-semibold text-[#DC2626] mt-1">{errors.bloodGlucoseLevel.message}</p>}
                      </div>
                    </div>
                  </section>

                  {/* 3. Medical History */}
                  <section className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 p-4 sm:p-5">
                    <h3 className={sectionHeadingClass}>
                      <Activity className="w-4 h-4 text-[#2563EB]" aria-hidden="true" /> 3. Medical History
                    </h3>
                    <div className="mt-4 grid gap-3 sm:grid-cols-2">
                      <label className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-card cursor-pointer transition-colors hover:border-blue-300 dark:hover:border-blue-700">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#0F172A] dark:text-slate-100">Hypertension</p>
                          <p className="text-xs text-[#64748B] dark:text-slate-400">Diagnosed high BP</p>
                        </div>
                        <span className="relative inline-flex shrink-0 items-center">
                          <input type="checkbox" {...register("hypertension")} className="peer sr-only" />
                          <span className={`relative h-6 w-11 rounded-full transition-colors duration-150 peer-focus-visible:ring-2 peer-focus-visible:ring-blue-500 peer-focus-visible:ring-offset-2 ${isHypertension ? "bg-[#2563EB]" : "bg-slate-300 dark:bg-slate-600"}`}>
                            <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-xs transition-transform duration-150 ${isHypertension ? "translate-x-5.5" : "translate-x-0.5"}`} />
                          </span>
                        </span>
                      </label>

                      <label className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-card cursor-pointer transition-colors hover:border-blue-300 dark:hover:border-blue-700">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#0F172A] dark:text-slate-100">Heart Disease</p>
                          <p className="text-xs text-[#64748B] dark:text-slate-400">Prior CV conditions</p>
                        </div>
                        <span className="relative inline-flex shrink-0 items-center">
                          <input type="checkbox" {...register("heartDisease")} className="peer sr-only" />
                          <span className={`relative h-6 w-11 rounded-full transition-colors duration-150 peer-focus-visible:ring-2 peer-focus-visible:ring-blue-500 peer-focus-visible:ring-offset-2 ${isHeartDisease ? "bg-[#2563EB]" : "bg-slate-300 dark:bg-slate-600"}`}>
                            <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-xs transition-transform duration-150 ${isHeartDisease ? "translate-x-5.5" : "translate-x-0.5"}`} />
                          </span>
                        </span>
                      </label>
                    </div>
                  </section>

                  {/* 4. Optional Clinical Parameters */}
                  <section className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/30 dark:bg-slate-900/20 p-4 sm:p-5">
                    <div className="flex items-center justify-between gap-2 border-b border-slate-200/80 dark:border-slate-800 pb-3">
                      <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[#64748B] dark:text-slate-400">
                        <SlidersHorizontal className="w-4 h-4 text-[#2563EB]" aria-hidden="true" /> 4. Optional Clinical Parameters
                      </h3>
                      <span className="rounded-full bg-slate-200/70 dark:bg-slate-800 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 dark:text-slate-400">
                        Optional
                      </span>
                    </div>
                    <div className="mt-4 grid gap-4 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <label htmlFor="insulin" className={labelClass}>Insulin (mu U/ml)</label>
                          <span className="text-[11px] font-medium text-[#64748B]">Optional</span>
                        </div>
                        <div className="relative">
                          <input
                            id="insulin"
                            type="number"
                            {...register("insulin")}
                            aria-invalid={!!errors.insulin}
                            className={getInputClass(!!errors.insulin)}
                            placeholder="e.g. 80"
                            aria-label="Insulin level"
                          />
                          {watchedValues.insulin && (
                            <button type="button" aria-label="Clear insulin" onClick={() => setValue("insulin", undefined as any, { shouldValidate: true, shouldDirty: true })} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors bg-background rounded p-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
                              <X className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                        {errors.insulin && <p role="alert" className="text-xs font-semibold text-[#DC2626] mt-1">{errors.insulin.message}</p>}
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <label htmlFor="skinThickness" className={labelClass}>Skin Thickness (mm)</label>
                          <span className="text-[11px] font-medium text-[#64748B]">Optional</span>
                        </div>
                        <div className="relative">
                          <input
                            id="skinThickness"
                            type="number"
                            {...register("skinThickness")}
                            aria-invalid={!!errors.skinThickness}
                            className={getInputClass(!!errors.skinThickness)}
                            placeholder="e.g. 20"
                            aria-label="Skin thickness"
                          />
                          {watchedValues.skinThickness && (
                            <button type="button" aria-label="Clear skin thickness" onClick={() => setValue("skinThickness", undefined as any, { shouldValidate: true, shouldDirty: true })} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors bg-background rounded p-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
                              <X className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                        {errors.skinThickness && <p role="alert" className="text-xs font-semibold text-[#DC2626] mt-1">{errors.skinThickness.message}</p>}
                      </div>
                    </div>
                  </section>
                </div>

                <div className="mt-6 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-3.5">
                  <p className="text-center text-xs text-[#64748B] dark:text-slate-400">
                    Research &amp; educational prototype for decision support only — not a medical diagnosis.
                  </p>
                </div>

                <div className="mt-6 border-t border-slate-200/80 dark:border-slate-800 pt-5 flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={handleStartNewAssessment}
                    className="w-full sm:w-auto min-h-11 px-4 py-2 rounded-xl font-semibold text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                  >
                    Reset Form
                  </button>
                  <VengeanceRadialGlowButton
                    type="submit"
                    disabled={isPending || Object.keys(errors).length > 0}
                    size="lg"
                    className="w-full sm:w-auto min-h-12 px-7 py-3 rounded-xl font-bold text-base border border-[#1D4ED8] text-white bg-[#2563EB] shadow-sm hover:bg-[#1D4ED8] disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
                  >
                    {isPending ? (
                      <>
                        <MedicalLoader type="dna" size="sm" className="w-5 h-5" />
                        Analyzing Data...
                      </>
                    ) : (
                      <>
                        <Activity className="w-5 h-5" />
                        {isEditingInputs ? "Re-run Risk Assessment" : "Run Risk Assessment"}
                      </>
                    )}
                  </VengeanceRadialGlowButton>
                </div>
              </form>
            </div>

            <section aria-label={t("dashboard.liveRiskPanel")} className="min-w-0 lg:sticky lg:top-6">
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-card p-5 sm:p-6 shadow-xs space-y-5">
                <div className="flex items-center justify-between gap-3 border-b border-slate-200/80 dark:border-slate-800 pb-4">
                  <div>
                    <h2 className="text-base font-bold text-[#0F172A] dark:text-slate-100">Real-Time Risk Panel</h2>
                    <p className="text-xs text-[#64748B] dark:text-slate-400">Instant preview as core fields are completed</p>
                  </div>
                  <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#64748B] dark:text-slate-400">
                    Auto updating
                  </span>
                </div>

                {!parsedForPreview.success && (
                  <div className="space-y-5">
                    <div className="flex flex-col items-center justify-center p-6 bg-slate-50/70 dark:bg-slate-900/40 rounded-xl border border-slate-200/70 dark:border-slate-800/70 relative overflow-hidden">
                      <div className="relative w-32 h-32 flex items-center justify-center">
                        <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
                          <circle
                            cx="50"
                            cy="50"
                            r="42"
                            className="stroke-slate-200 dark:stroke-slate-800 fill-none"
                            strokeWidth="8"
                          />
                          <circle
                            cx="50"
                            cy="50"
                            r="42"
                            className="stroke-blue-500/25 fill-none"
                            strokeWidth="8"
                            strokeDasharray="264"
                            strokeDashoffset="180"
                            strokeLinecap="round"
                          />
                        </svg>
                        <div className="absolute flex flex-col items-center justify-center text-center">
                          <span className="text-lg font-bold text-slate-400 dark:text-slate-500 tabular-nums">—%</span>
                          <span className="text-[10px] font-medium uppercase tracking-wider text-slate-400">Pending</span>
                        </div>
                      </div>
                      <p className="mt-3 text-xs text-center text-[#64748B] dark:text-slate-400 max-w-xs">
                        Enter Name, Age, BMI, HbA1c, and Blood Glucose to preview modeled risk drivers.
                      </p>
                    </div>

                    <div className="grid grid-cols-3 gap-2.5 text-center">
                      <div className="rounded-xl border border-slate-200/70 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/30 p-3">
                        <p className="text-[11px] font-medium text-[#64748B]">BMI</p>
                        <p className="mt-1 text-sm font-bold text-[#0F172A] dark:text-slate-100 tabular-nums">
                          {watchedValues.bmi ? `${watchedValues.bmi}` : "—"}
                        </p>
                      </div>
                      <div className="rounded-xl border border-slate-200/70 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/30 p-3">
                        <p className="text-[11px] font-medium text-[#64748B]">HbA1c</p>
                        <p className="mt-1 text-sm font-bold text-[#0F172A] dark:text-slate-100 tabular-nums">
                          {watchedValues.hba1cLevel ? `${watchedValues.hba1cLevel}%` : "—"}
                        </p>
                      </div>
                      <div className="rounded-xl border border-slate-200/70 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/30 p-3">
                        <p className="text-[11px] font-medium text-[#64748B]">Glucose</p>
                        <p className="mt-1 text-sm font-bold text-[#0F172A] dark:text-slate-100 tabular-nums">
                          {watchedValues.bloodGlucoseLevel ? `${watchedValues.bloodGlucoseLevel}` : "—"}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {previewPending && (
                  <div className="flex items-center gap-2 text-sm text-[#64748B] dark:text-slate-400">
                    <MedicalLoader type="cross" size="sm" className="h-4 w-4" />
                    Updating risk preview...
                  </div>
                )}

                {previewError && (
                  <div role="alert" className="flex items-center justify-between gap-3 rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/30 px-4 py-3 text-sm text-red-700 dark:text-red-400">
                    <p>{previewError}</p>
                    <button type="button" className="font-semibold underline shrink-0" onClick={() => setPreviewRetry((n) => n + 1)}>
                      Retry
                    </button>
                  </div>
                )}

                {preview && (
                  <>
                    {preview.isFallback && (
                      <div className="flex items-start gap-2 rounded-xl border border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/30 px-3 py-2 text-xs text-amber-800 dark:text-amber-300">
                        <span className="mt-0.5 shrink-0" aria-hidden="true">⚠️</span>
                        <span>
                          <strong>Rule-based estimate</strong> — ML model unavailable. Results are from a simplified heuristic and may be less accurate.
                        </span>
                      </div>
                    )}

                    <p className="text-xs text-[#64748B] dark:text-slate-400">
                      Prediction method: <strong>{preview.prediction_method === "rule_based" ? "Clinical rule-based estimate — not an ML prediction" : preview.prediction_method === "ml_model" ? "ML model" : "Method unavailable"}</strong>
                      {preview.model_version ? ` · Model ${preview.model_version}` : " · Model version unavailable"}
                    </p>

                    <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/40 p-6 text-center">
                      <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#64748B] dark:text-slate-400">
                        {preview.prediction_method === "ml_model" ? "Model probability (not calibrated clinical certainty)" : preview.prediction_method === "rule_based" ? "Rule-based estimate" : "Risk score (method unavailable)"}
                      </p>
                      <p className="mt-2 text-5xl font-black text-[#0F172A] dark:text-slate-100 tabular-nums">
                        {Number.isFinite(preview.riskScore) ? `${preview.riskScore.toFixed(1)}%` : "N/A"}
                      </p>
                      <span className={`mt-3 inline-flex rounded-full border px-3 py-1 text-sm font-bold ${getRiskBadgeClass(preview.riskCategory)}`}>
                        {preview.riskCategory} Risk
                      </span>
                    </div>

                    <p className="text-xs leading-5 text-[#64748B] dark:text-slate-400">
                      Research/prototype decision-support tool only. This estimate is not a diagnosis and does not replace professional medical assessment. Optional insulin and skin thickness default to cohort baselines when left blank.
                    </p>

                    <div>
                      <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#64748B] dark:text-slate-400 mb-2.5">Key Drivers</p>
                      <div className="space-y-2">
                        {preview.factors.length > 0 ? (
                          preview.factors.slice(0, 3).map((factor) => (
                            <div key={`${factor.name}-${factor.impact}`} className="rounded-xl border border-slate-200/80 dark:border-slate-800 p-3 bg-background">
                              <div className="flex items-center justify-between gap-2">
                                <p className="font-semibold text-sm text-[#0F172A] dark:text-slate-100">{factor.name}</p>
                                <span className={`text-xs font-bold ${factor.impact === "positive" ? "text-[#DC2626] dark:text-red-400" : "text-[#16A34A] dark:text-green-400"}`}>
                                  {factor.impact === "positive" ? "Increases risk" : "Protective"}
                                </span>
                              </div>
                              <p className="text-xs text-[#64748B] dark:text-slate-400 mt-1">{factor.description}</p>
                            </div>
                          ))
                        ) : (
                          <p className="text-sm text-[#64748B] dark:text-slate-400">No significant factors highlighted yet.</p>
                        )}
                      </div>
                    </div>
                  </>
                )}
              </div>
            </section>
          </div>
        )}
        </div>
      </TooltipProvider>
    </AppLayout>
    </ErrorBoundary>
  );
}


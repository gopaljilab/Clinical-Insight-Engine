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
import { Activity, AlertCircle, Clock3, HeartPulse, ShieldCheck, TrendingUp, UploadCloud, UserCircle, Info, X } from "lucide-react";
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
  "w-full rounded-xl border border-border bg-background px-4 py-3 text-foreground placeholder-slate-400 dark:placeholder-slate-500 shadow-sm outline-none transition-all duration-200 focus:border-blue-600 dark:focus:border-blue-500 focus:ring-4 focus:ring-blue-600/20 dark:focus:ring-blue-500/20";

const getInputClass = (hasError: boolean) =>
  `${inputClass} ${hasError ? "border-red-500 focus:border-red-500 focus:ring-red-100 ring-2 ring-red-500/20" : ""}`;

const labelClass = "text-sm font-bold text-foreground";

const sectionHeadingClass =
  "flex items-center gap-2 border-b border-border pb-3 text-sm font-black uppercase tracking-[0.14em] text-muted-foreground";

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

  const dashboardStats = useMemo(() => ({
    total: assessments.length,
    highRisk: assessments.filter(a => (a.riskCategory || "").toUpperCase() === "HIGH").length,
    avgScore: assessments.length ? (assessments.reduce((s, a) => s + Number(a.riskScore), 0) / assessments.length).toFixed(1) : "0",
  }), [assessments]);

  const stats = useMemo(() => {
    const total = dashboardStats.total;
    const highRiskPct = total > 0 ? ((dashboardStats.highRisk / total) * 100).toFixed(0) : "0";

    return [
      { label: "Total Assessments", value: String(total), icon: Activity },
      { label: "Average Risk Score", value: `${dashboardStats.avgScore}%`, icon: TrendingUp },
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
    },
  });

  const onSubmit = (data: AssessmentFormData) => {
    createAssessment(data, {
      onSuccess: (data) => {
        setResult(data);
        clearAssessmentDraft();
        setDraftRestored(false);
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    });
  };

  const watchedValues = watch() as AssessmentFormData;
  const isHypertension = watch("hypertension");
  const isHeartDisease = watch("heartDisease");

  const parsedForPreview = useMemo(() => formSchema.safeParse(watchedValues), [watchedValues]);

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
    if (!previewPayloadKey || result) {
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
  }, [previewPayloadKey, result, previewRetry]);

  // Autosave draft on form changes (debounced every 5 seconds)
  const formData = watch();
  useEffect(() => {
    if (result) return;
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
        <div className="space-y-8">
        <div className="grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end">
          <div>
            <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-blue-50 dark:bg-blue-950/50 px-4 py-2 text-sm font-black text-blue-700 dark:text-blue-400">
              <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_0_4px_rgba(52,211,153,0.18)]" />
              Clinical AI workspace
            </div>
            <h1 className="text-3xl md:text-5xl font-black font-display text-foreground tracking-tight">New Assessment</h1>
            <p className="text-slate-500 dark:text-slate-400 mt-3 text-lg max-w-2xl leading-8">
              Diabetes-risk screening (research prototype).
            </p>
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

        <div className={`transition-all duration-500 grid grid-cols-1 gap-8 lg:items-start ${(result || isPending) ? "xl:grid-cols-12" : "lg:grid-cols-5"}`}>
          <div className={`print:hidden transition-all duration-500 min-w-0 ${(result || isPending) ? "xl:col-span-4" : "lg:col-span-3"}`}>
            <form
              id="assessment-form"
              onSubmit={handleSubmit(onSubmit)}
              className={`rounded-2xl border border-border bg-card p-6 shadow-[0_4px_20px_-2px_rgba(0,0,0,0.03)] dark:shadow-[0_4px_20px_-2px_rgba(0,0,0,0.3)] transition-all duration-200 md:p-8 ${result ? "opacity-75 pointer-events-none" : ""}`}
            >
                {draftRestored && (
                  <div className="mb-6 p-4 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-xl flex items-center justify-between text-blue-700 dark:text-blue-300">
                    <div className="flex items-center gap-2 text-sm font-medium">
                      <Info className="w-5 h-5 shrink-0" />
                      <span>Draft restored from your last session</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDraftRestored(false)}
                      className="p-1 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900/50 text-blue-500 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-200 transition-colors"
                      aria-label="Dismiss banner"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {!!error && (
                  <div className="mb-6 p-4 bg-red-50 dark:bg-red-950/30 border border-red-100 dark:border-red-900 rounded-xl flex items-start gap-3 text-red-600 dark:text-red-400">
                    <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold">Assessment Failed</p>
                      <p className="text-sm opacity-90">{(error as Error).message}</p>
                    </div>
                  </div>
                )}

                <div className="space-y-6">
                  <section className="rounded-2xl border border-slate-200 dark:border-gray-700 bg-slate-50/40 dark:bg-gray-800/40 p-5">
                    <h3 className={sectionHeadingClass}>
                      <UserCircle className="w-5 h-5 text-blue-600" /> Demographics
                    </h3>
                    <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
                      <div className="space-y-2 md:col-span-2">
                        <label htmlFor="patientName" className={labelClass}>Patient Name</label>
                        <input
                          id="patientName"
                          type="text"
                          {...register("patientName")}
                          className={getInputClass(!!errors.patientName)}
                          placeholder="e.g., John Doe"
                          aria-label="Patient full name"
                          aria-describedby="patientName-guidance"
                        />
                        <p id="patientName-guidance" className="text-xs text-slate-500 dark:text-slate-400">Enter the full name used in the clinical record.</p>
                        {errors.patientName && <p className="text-sm text-red-600 mt-1">{errors.patientName.message}</p>}
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center gap-1.5">
                          <label htmlFor="age" className={labelClass}>Age</label>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <span className="cursor-pointer text-slate-400 hover:text-slate-600 transition-colors">
                                <Info className="w-3.5 h-3.5" />
                              </span>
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
                          className={getInputClass(!!errors.age)}
                          placeholder="e.g. 45 years"
                          aria-label="Patient age in years"
                          aria-describedby="age-guidance"
                        />
                        {errors.age ? (
                          <p className="text-sm font-semibold text-red-500 mt-1 flex items-center gap-1">⚠️ {errors.age.message}</p>
                        ) : (
                          <p id="age-guidance" className="text-xs text-slate-500 dark:text-slate-400">Use whole years; the model is intended for adult patients.</p>
                        )}
                      </div>

                      <div className="space-y-2 md:col-span-3">
                        <span id="gender-label" className={labelClass}>Gender</span>
                        <div
                          role="group"
                          aria-labelledby="gender-label"
                          className={`grid grid-cols-2 gap-1 rounded-2xl bg-slate-100 dark:bg-gray-800 p-1 transition-all duration-200 ${errors.gender ? "ring-2 ring-red-500 bg-red-50/30 dark:bg-red-950/20" : ""}`}
                        >
                          {["Male", "Female"].map((g) => (
                            <label key={g} className="flex-1 cursor-pointer">
                              <input type="radio" value={g} {...register("gender")} className="peer sr-only" />
                              <div className="text-center px-3 py-3 rounded-xl transition-all duration-200 font-bold text-sm text-slate-500 dark:text-slate-400 hover:text-blue-700 dark:hover:text-blue-400 peer-checked:bg-card peer-checked:text-blue-700 dark:peer-checked:text-blue-400 peer-checked:shadow-sm">
                                {g}
                              </div>
                            </label>
                          ))}
                        </div>
                        {errors.gender && <p className="text-sm text-red-600 dark:text-red-400 mt-1">{errors.gender.message}</p>}
                      </div>

                      <div className="space-y-2 md:col-span-3">
                        <span id="smoking-label" className={labelClass}>Smoking History</span>
                        <div
                          role="group"
                          aria-labelledby="smoking-label"
                          className={`grid grid-cols-2 gap-1 rounded-2xl bg-slate-100 dark:bg-gray-800 p-1 transition-all duration-200 sm:grid-cols-4 ${errors.smokingHistory ? "ring-2 ring-red-500 bg-red-50/30 dark:bg-red-950/20" : ""}`}
                        >
                          {[{ value: "never", label: "Never" }, { value: "former", label: "Former" }, { value: "current", label: "Current" }, { value: "No Info", label: "Not recorded" }].map(({ value, label }) => (
                            <label key={value} className="flex-1 cursor-pointer">
                              <input type="radio" value={value} {...register("smokingHistory")} className="peer sr-only" />
                              <div className="text-center px-3 py-3 rounded-xl transition-all duration-200 font-bold text-sm text-slate-500 dark:text-slate-400 hover:text-blue-700 dark:hover:text-blue-400 peer-checked:bg-card peer-checked:text-blue-700 dark:peer-checked:text-blue-400 peer-checked:shadow-sm">
                                {label}
                              </div>
                            </label>
                          ))}
                        </div>
                        {errors.smokingHistory && <p className="text-sm text-red-600 mt-1">{errors.smokingHistory.message}</p>}
                      </div>
                    </div>
                  </section>

                  <section className="rounded-2xl border border-slate-200 dark:border-gray-700 bg-slate-50/40 dark:bg-gray-800/40 p-5">
                    <h3 className={sectionHeadingClass}>
                      <HeartPulse className="w-5 h-5 text-blue-600" /> Vitals
                    </h3>
                    <div className="mt-4 grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(min(100%,14rem),1fr))]">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between w-full">
                          <div className="flex items-center gap-1.5">
                            <label htmlFor="bmi" className={labelClass}>BMI (kg/m²)</label>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <span className="cursor-pointer text-slate-400 hover:text-slate-600 transition-colors">
                                  <Info className="w-3.5 h-3.5" />
                                </span>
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
                            <span className={`text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full font-bold border transition-all duration-300 ${bmiIndicator.bg}`}>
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
                            className={getInputClass(!!errors.bmi)}
                            placeholder="e.g. 24.5 kg/m²"
                            aria-label="Body mass index in kilograms per square meter"
                            aria-describedby="bmi-guidance"
                          />
                          {watchedValues.bmi && (
                            <button type="button" onClick={() => setValue("bmi", undefined as any, { shouldValidate: true, shouldDirty: true })} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors bg-background">
                              <X className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                        {errors.bmi ? (
                          <p className="text-sm font-semibold text-red-500 mt-1 flex items-center gap-1">⚠️ {errors.bmi.message}</p>
                        ) : (
                          <p id="bmi-guidance" className="text-xs text-slate-500 dark:text-slate-400">Enter BMI in kg/m², typically between 18.5 and 30+.</p>
                        )}
                        <BMIClassificationHelper bmi={watchedValues.bmi} />
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center justify-between w-full">
                          <div className="flex items-center gap-1.5">
                            <label htmlFor="hba1cLevel" className={labelClass}>HbA1c Level (%)</label>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <span className="cursor-pointer text-slate-400 hover:text-slate-600 transition-colors">
                                  <Info className="w-3.5 h-3.5" />
                                </span>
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
                            <span className={`text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full font-bold border transition-all duration-300 ${hba1cIndicator.bg}`}>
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
                            className={getInputClass(!!errors.hba1cLevel)}
                            placeholder="e.g. 5.7%"
                            aria-label="HbA1c level percentage"
                            aria-describedby="hba1cLevel-guidance"
                          />
                          {watchedValues.hba1cLevel && (
                            <button type="button" onClick={() => setValue("hba1cLevel", undefined as any, { shouldValidate: true, shouldDirty: true })} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors bg-background">
                              <X className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                        {errors.hba1cLevel ? (
                          <p className="text-sm font-semibold text-red-500 mt-1 flex items-center gap-1">⚠️ {errors.hba1cLevel.message}</p>
                        ) : (
                          <p id="hba1cLevel-guidance" className="text-xs text-slate-500 dark:text-slate-400">Enter the HbA1c percentage from the most recent lab result.</p>
                        )}
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center gap-1.5">
                          <label htmlFor="bloodGlucoseLevel" className={labelClass}>Blood Glucose Level (mg/dL)</label>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <span className="cursor-pointer text-slate-400 hover:text-slate-600 transition-colors">
                                <Info className="w-3.5 h-3.5" />
                              </span>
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
                            className={getInputClass(!!errors.bloodGlucoseLevel)}
                            placeholder="e.g. 140 mg/dL"
                            aria-label="Blood glucose level in milligrams per deciliter"
                            aria-describedby="bloodGlucoseLevel-guidance"
                          />
                          {watchedValues.bloodGlucoseLevel && (
                            <button type="button" onClick={() => setValue("bloodGlucoseLevel", undefined as any, { shouldValidate: true, shouldDirty: true })} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors bg-background">
                              <X className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                        <p id="bloodGlucoseLevel-guidance" className="text-xs text-slate-500 dark:text-slate-400">Use mg/dL from the most recent fasting or clinical glucose reading.</p>
                        {errors.bloodGlucoseLevel && <p className="text-sm text-red-600 mt-1">{errors.bloodGlucoseLevel.message}</p>}
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center gap-1.5">
                          <label htmlFor="insulin" className={labelClass}>Insulin (mu U/ml)</label>
                          <span className="text-xs text-slate-400 font-normal ml-1">(Optional)</span>
                        </div>
                        <div className="relative">
                          <input
                            id="insulin"
                            type="number"
                            {...register("insulin")}
                            className={getInputClass(!!errors.insulin)}
                            placeholder="e.g. 80"
                            aria-label="Insulin level"
                          />
                          {watchedValues.insulin && (
                            <button type="button" onClick={() => setValue("insulin", undefined as any, { shouldValidate: true, shouldDirty: true })} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors bg-background">
                              <X className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                        {errors.insulin && <p className="text-sm text-red-600 mt-1">{errors.insulin.message}</p>}
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center gap-1.5">
                          <label htmlFor="skinThickness" className={labelClass}>Skin Thickness (mm)</label>
                          <span className="text-xs text-slate-400 font-normal ml-1">(Optional)</span>
                        </div>
                        <div className="relative">
                          <input
                            id="skinThickness"
                            type="number"
                            {...register("skinThickness")}
                            className={getInputClass(!!errors.skinThickness)}
                            placeholder="e.g. 20"
                            aria-label="Skin thickness"
                          />
                          {watchedValues.skinThickness && (
                            <button type="button" onClick={() => setValue("skinThickness", undefined as any, { shouldValidate: true, shouldDirty: true })} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors bg-background">
                              <X className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                        {errors.skinThickness && <p className="text-sm text-red-600 mt-1">{errors.skinThickness.message}</p>}
                      </div>
                    </div>
                  </section>

                  <section className="rounded-2xl border border-slate-200 dark:border-gray-700 bg-slate-50/40 dark:bg-gray-800/40 p-5">
                    <h3 className={sectionHeadingClass}>
                      <Activity className="w-5 h-5 text-blue-600" /> Medical History
                    </h3>
                    <div className="mt-4 space-y-4">
                      <label className="flex items-center justify-between gap-4 p-4 rounded-2xl border border-border bg-card cursor-pointer transition-all duration-200 hover:border-blue-200 dark:hover:border-blue-800 hover:shadow-sm">
                        <div>
                          <p className="font-bold text-foreground">Hypertension</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">Diagnosed high blood pressure</p>
                        </div>
                        <div className={`relative h-7 w-14 shrink-0 rounded-full transition-all duration-200 ${isHypertension ? "bg-blue-600 shadow-md shadow-blue-500/20" : "bg-slate-300 dark:bg-slate-600"}`}>
                          <input type="checkbox" {...register("hypertension")} className="sr-only" />
                          <div className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${isHypertension ? "translate-x-8" : "translate-x-1"}`} />
                        </div>
                      </label>

                      <label className="flex items-center justify-between gap-4 p-4 rounded-2xl border border-border bg-card cursor-pointer transition-all duration-200 hover:border-blue-200 dark:hover:border-blue-800 hover:shadow-sm">
                        <div>
                          <p className="font-bold text-foreground">Heart Disease</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">Prior cardiovascular conditions</p>
                        </div>
                        <div className={`relative h-7 w-14 shrink-0 rounded-full transition-all duration-200 ${isHeartDisease ? "bg-blue-600 shadow-md shadow-blue-500/20" : "bg-slate-300 dark:bg-slate-600"}`}>
                          <input type="checkbox" {...register("heartDisease")} className="sr-only" />
                          <div className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${isHeartDisease ? "translate-x-8" : "translate-x-1"}`} />
                        </div>
                      </label>
                    </div>
                  </section>
                </div>

                <div className="mt-8 rounded-xl border border-slate-100 dark:border-gray-800 bg-slate-50 dark:bg-gray-800/50 p-4">
                  <p className="text-center text-xs italic text-slate-400 dark:text-slate-500">
                    This tool is a prototype for decision support only. It does not provide a medical diagnosis. Always consult a healthcare professional.
                  </p>
                </div>

                <div className="mt-8 border-t border-slate-100 dark:border-gray-800 pt-6 flex flex-col md:flex-row justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      reset();
                      clearAssessmentDraft();
                      setDraftRestored(false);
                    }}
                    className="w-full md:w-auto px-4 py-2 rounded-xl font-semibold text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-gray-800 transition-all duration-200"
                  >
                    Reset Form
                  </button>
                  <VengeanceRadialGlowButton
                    type="submit"
                    disabled={isPending || result !== null || Object.keys(errors).length > 0}
                    size="lg"
                    className="w-full md:w-auto px-8 py-4 rounded-xl font-bold text-lg border border-blue-800 text-white bg-blue-700 shadow-sm hover:bg-blue-800 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2"
                  >
                    {isPending ? (
                      <>
                        <MedicalLoader type="dna" size="sm" className="w-5 h-5" />
                        Analyzing Data...
                      </>
                    ) : (
                      <>
                        <Activity className="w-5 h-5" />
                        Run Risk Assessment
                      </>
                    )}
                  </VengeanceRadialGlowButton>
                </div>
              </form>
            </div>

            <section aria-label={result ? t("patientResult.assessmentComplete") : t("dashboard.liveRiskPanel")} className={`min-w-0 transition-all duration-500 ${(result || isPending) ? "xl:col-span-8" : "lg:col-span-2 lg:sticky lg:top-8"}`}>
              {isPending ? (
                <div className="rounded-2xl border border-border bg-card p-8 shadow-sm flex flex-col items-center justify-center min-h-[500px]" aria-live="polite">
                  <MedicalLoader type="heartbeat" size="xl" className="mb-6 text-blue-500" aria-hidden="true" />
                  <h2 className="text-2xl font-black text-foreground mb-3">Analyzing Patient Data...</h2>
                  <p className="text-slate-500 text-center max-w-md mb-10 text-lg">
                    Processing clinical indicators, computing vital correlations, and generating risk prediction.
                  </p>
                  
                  <div className="w-full max-w-3xl space-y-6 opacity-60">
                    {/* Header Skeleton */}
                    <div className="flex items-center gap-4">
                      <div className="h-16 w-16 bg-slate-100 rounded-full animate-pulse"></div>
                      <div className="space-y-2 flex-1">
                        <div className="h-6 w-1/3 bg-slate-100 rounded-lg animate-pulse"></div>
                        <div className="h-4 w-1/4 bg-slate-50 rounded-lg animate-pulse"></div>
                      </div>
                    </div>
                    {/* Metrics Cards Skeleton */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {[1, 2, 3].map((i) => (
                        <div key={i} className="h-32 bg-slate-50 border border-slate-100 rounded-2xl animate-pulse"></div>
                      ))}
                    </div>
                    {/* Main Content Skeleton */}
                    <div className="h-64 bg-slate-50 border border-slate-100 rounded-2xl animate-pulse w-full"></div>
                  </div>
                </div>
              ) : result ? (
                <AssessmentResult assessment={result} onClearResult={() => {
                  setResult(null);
                  reset();
                  clearAssessmentDraft();
                  setDraftRestored(false);
                }} />
              ) : (
                <div className="rounded-2xl border border-border bg-card p-6 shadow-sm space-y-5">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="text-lg font-black text-foreground">Real-Time Risk Panel</h3>
                    <span className="text-xs font-bold uppercase tracking-[0.12em] text-slate-500">Auto updating</span>
                  </div>

                  {!parsedForPreview.success && (
                    <div className="space-y-6">
                      {/* Radial risk gauge skeleton */}
                      <div className="flex flex-col items-center justify-center p-6 bg-slate-50/50 dark:bg-slate-900/20 rounded-2xl border border-slate-100 dark:border-slate-800/50 relative overflow-hidden group">
                        {/* Shimmer overlay effect */}
                        <div className="absolute inset-0 -translate-x-full animate-[shimmer_2s_infinite] bg-gradient-to-r from-transparent via-white/10 to-transparent dark:via-white/5" />
                        
                        <div className="relative w-36 h-36 flex items-center justify-center">
                          {/* Outer track */}
                          <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                            <circle
                              cx="50"
                              cy="50"
                              r="42"
                              className="stroke-slate-200 dark:stroke-slate-800/80 fill-none"
                              strokeWidth="8"
                            />
                            <circle
                              cx="50"
                              cy="50"
                              r="42"
                              className="stroke-blue-500/20 dark:stroke-blue-500/10 fill-none animate-[dash_3s_ease-in-out_infinite]"
                              strokeWidth="8"
                              strokeDasharray="264"
                              strokeDashoffset="180"
                              strokeLinecap="round"
                            />
                          </svg>
                          
                          {/* Center info */}
                          <div className="absolute flex flex-col items-center justify-center">
                            <div className="h-5 w-14 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
                            <div className="h-3 w-8 bg-slate-100 dark:bg-slate-900 rounded mt-1.5 animate-pulse" />
                          </div>
                        </div>
                        
                        <div className="mt-4 h-5 w-24 bg-slate-200 dark:bg-slate-800 rounded-full animate-pulse" />
                      </div>

                      {/* Comparative metrics skeleton */}
                      <div className="space-y-4 p-4 bg-slate-50/30 dark:bg-slate-900/10 rounded-2xl border border-slate-100/50 dark:border-slate-800/30">
                        <div className="h-4 w-32 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
                        
                        <div className="space-y-3.5">
                          {[65, 40, 55].map((width, idx) => (
                            <div key={idx} className="space-y-1.5">
                              <div className="flex justify-between items-center">
                                <div className="h-3 w-20 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
                                <div className="h-3 w-8 bg-slate-100 dark:bg-slate-900 rounded animate-pulse" />
                              </div>
                              <div className="h-2 w-full bg-slate-200/50 dark:bg-slate-800/50 rounded-full overflow-hidden">
                                <div 
                                  className="h-full bg-slate-300 dark:bg-slate-700/60 rounded-full animate-pulse w-[var(--width)]" 
                                  style={{ '--width': `${width}%` } as React.CSSProperties} 
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {previewPending && (
                    <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
                      <MedicalLoader type="cross" size="sm" className="h-4 w-4" />
                      Updating risk preview...
                    </div>
                  )}

                  {previewError && <div className="flex items-center gap-3 text-sm text-red-600 dark:text-red-400"><p>{previewError}</p><button type="button" className="underline" onClick={() => setPreviewRetry((n) => n + 1)}>Retry</button></div>}

                  {preview && (
                    <>
                      {preview.isFallback && (
                        <div className="flex items-start gap-2 rounded-xl border border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/30 px-3 py-2 text-xs text-amber-800 dark:text-amber-400">
                          <span className="mt-0.5 shrink-0">⚠️</span>
                          <span>
                            <strong>Rule-based estimate</strong> — ML model unavailable. Results are from a simplified heuristic and may be less accurate.
                          </span>
                        </div>
                      )}

                      <p className="text-xs text-slate-600 dark:text-slate-400">Prediction method: <strong>{preview.prediction_method === "rule_based" ? "Clinical rule-based estimate — not an ML prediction" : preview.prediction_method === "ml_model" ? "ML model" : "Method unavailable"}</strong>{preview.model_version ? ` · Model ${preview.model_version}` : " · Model version unavailable"}</p>

                      <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/40 p-5 text-center">
                        <p className="text-xs font-bold uppercase tracking-[0.12em] text-slate-500">{preview.prediction_method === "ml_model" ? "Model probability (not calibrated clinical certainty)" : preview.prediction_method === "rule_based" ? "Rule-based estimate" : "Risk score (method unavailable)"}</p>
                        <p className="mt-2 text-5xl font-black text-foreground">{preview.riskScore.toFixed(1)}%</p>
                        <span className={`mt-3 inline-flex rounded-full border px-3 py-1 text-sm font-bold ${getRiskBadgeClass(preview.riskCategory)}`}>
                          {preview.riskCategory} Risk
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">Research/prototype decision-support tool only. This estimate is not a diagnosis and does not replace professional medical assessment. The model also uses default values for insulin and skin thickness, which this form does not collect.</p>

                      <div>
                        <p className="text-xs font-bold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400 mb-2">Key Drivers</p>
                        <div className="space-y-2">
                          {preview.factors.length > 0 ? (
                            preview.factors.slice(0, 3).map((factor) => (
                              <div key={`${factor.name}-${factor.impact}`} className="rounded-xl border border-border p-3 bg-card">
                                <div className="flex items-center justify-between gap-2">
                                  <p className="font-bold text-sm text-foreground">{factor.name}</p>
                                  <span
                                    className={`text-xs font-bold ${factor.impact === "positive" ? "text-red-600 dark:text-red-400" : "text-green-600 dark:text-green-400"}`}
                                  >
                                    {factor.impact === "positive" ? "Increases" : "Decreases"}
                                  </span>
                                </div>
                                <p className="text-xs text-slate-500 mt-1">{factor.description}</p>
                              </div>
                            ))
                          ) : (
                            <p className="text-sm text-slate-500 dark:text-slate-400">No significant factors highlighted yet.</p>
                          )}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}
            </section>
          </div>
        </div>
      </TooltipProvider>
    </AppLayout>
    </ErrorBoundary>
  );
}


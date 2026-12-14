import React from 'react';
import { useState, useEffect, useRef } from "react";
import jsPDF from "jspdf";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { Loader2, LogOut, Download, AlertTriangle, Heart, Activity, FileText, ChevronLeft } from "lucide-react";
import { formatCompactDate, formatReadableDate } from "@/utils/dateFormat";
import { EmptyState } from "@/components/EmptyState";
import { useTranslation } from "react-i18next";
import { ApiClient } from "@/lib/apiClient";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import ThemeToggle from "@/components/ThemeToggle";

interface PatientUser {
  id: string;
  patientName: string;
  email: string;
}

interface Assessment {
  id: number;
  patientName: string;
  gender: string;
  age: number;
  hypertension: boolean;
  heartDisease: boolean;
  smokingHistory: string;
  bmi: number;
  hba1cLevel: number;
  bloodGlucoseLevel: number;
  riskScore: number;
  riskCategory: string;
  factors: { name: string; impact: string; description: string }[];
  clinicianAdvice?: string[];
  patientAdvice?: string[];
  confidenceInterval?: string | null;
  modelConfidence?: number | null;
  createdAt: string;
}

interface TrendPoint {
  date: string;
  riskScore: number;
  riskCategory: string;
}

function riskColor(category: string): string {
  switch (category) {
    case "HIGH": return "text-red-600 bg-red-100 dark:text-red-400 dark:bg-red-950/50";
    case "MODERATE": return "text-amber-800 bg-amber-100 dark:text-amber-400 dark:bg-amber-950/50";
    default: return "text-green-800 bg-green-100 dark:text-green-400 dark:bg-green-950/50";
  }
}

function riskColorHex(category: string): string {
  switch (category) {
    case "HIGH": return "#dc2626";
    case "MODERATE": return "#d97706";
    default: return "#16a34a";
  }
}

export default function MyHealth() {
  const [, navigate] = useLocation();
  const [user, setUser] = useState<PatientUser | null>(null);
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [trends, setTrends] = useState<TrendPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedAssessment, setSelectedAssessment] = useState<Assessment | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sessionError, setSessionError] = useState(false);
  const [trendError, setTrendError] = useState(false);
  const [loadingTrends, setLoadingTrends] = useState(true);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState(false);
  const detailHeadingRef = useRef<HTMLHeadingElement>(null);
  const previouslyOpenedId = useRef<number | null>(null);
  const { t } = useTranslation();

  useEffect(() => {
    fetchUser();
  }, []);

  useEffect(() => {
    if (selectedAssessment) {
      previouslyOpenedId.current = selectedAssessment.id;
      detailHeadingRef.current?.focus();
      window.scrollTo(0, 0);
    } else if (previouslyOpenedId.current !== null) {
      document.getElementById(`open-assessment-${previouslyOpenedId.current}`)?.focus();
      previouslyOpenedId.current = null;
    }
  }, [selectedAssessment]);

  async function fetchUser() {
    setLoading(true);
    setSessionError(false);
    try {
      const response = await ApiClient.requestRaw("/api/patient/auth/me");
      if (response.status === 401 || response.status === 403) {
        navigate("/patient-login");
        return;
      }
      if (!response.ok) throw new Error("Session check failed");
      const data = await response.json();
      setUser(data.user);
      void fetchAssessments();
      void fetchTrends();
    } catch {
      setSessionError(true);
      setLoading(false);
    }
  }

  async function fetchAssessments() {
    setLoading(true);
    setError(null);
    try {
      const response = await ApiClient.requestRaw("/api/patient/assessments?limit=50");
      if (!response.ok) throw new Error("Assessment load failed");
      const data = await response.json();
      setAssessments(data.data ?? []);
    } catch {
      setError(t("myHealth.loadError"));
    } finally {
      setLoading(false);
    }
  }

  async function fetchTrends() {
    setTrendError(false);
    setLoadingTrends(true);
    try {
      const response = await ApiClient.requestRaw("/api/patient/trends");
      if (!response.ok) throw new Error("Trend load failed");
      const data = await response.json();
      const points: TrendPoint[] = data ?? [];
      setTrends([...points].sort((first, second) => Date.parse(first.date) - Date.parse(second.date)));
    } catch {
      setTrendError(true);
    } finally {
      setLoadingTrends(false);
    }
  }

  async function handleLogout() {
    setSigningOut(true);
    setSignOutError(false);
    try {
      await ApiClient.post("/api/patient/auth/logout");
      navigate("/patient-login");
    } catch {
      setSignOutError(true);
    } finally {
      setSigningOut(false);
    }
  }

  function handleDownloadPdf(assessment: Assessment) {
    const doc = new jsPDF();
    doc.setFontSize(18);
    doc.text(t("myHealth.pdfTitle"), 14, 22);
    doc.setFontSize(11);
    doc.text(t("myHealth.pdfPatient", { name: assessment.patientName }), 14, 32);
    doc.text(t("myHealth.pdfDate", { date: formatReadableDate(assessment.createdAt, { includeTime: false }) }), 14, 40);
    doc.text(t("myHealth.pdfRiskScore", { score: assessment.riskScore.toFixed(1) }), 14, 50);
    doc.text(t("myHealth.pdfRiskCategory", { category: assessment.riskCategory }), 14, 58);
    doc.text(t("myHealth.pdfAgeGender", { age: assessment.age, gender: assessment.gender }), 14, 66);
    doc.text(t("myHealth.pdfBmi", { bmi: assessment.bmi }) + "  |  " + t("myHealth.pdfHba1c", { hba1c: assessment.hba1cLevel }), 14, 74);
    doc.text(t("myHealth.pdfGlucose", { glucose: assessment.bloodGlucoseLevel }), 14, 82);
    doc.save(`health-summary-${assessment.id}.pdf`);
  }

  function getPatientAdvice(assessment: Assessment): string[] {
    if (assessment.patientAdvice && assessment.patientAdvice.length > 0) {
      return assessment.patientAdvice;
    }
    if (assessment.riskCategory === "HIGH") {
      return [t("myHealth.fallbackAdviceHigh")];
    }
    if (assessment.riskCategory === "MODERATE") {
      return [t("myHealth.fallbackAdviceModerate")];
    }
    return [t("myHealth.fallbackAdviceLow")];
  }

  if (loading && !user) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-background">
        <div role="status"><Loader2 className="h-8 w-8 animate-spin text-primary motion-reduce:animate-none" aria-hidden="true" /><span className="sr-only">Loading patient portal</span></div>
      </main>
    );
  }

  if (sessionError) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-md items-center px-4">
        <Card className="w-full">
          <CardHeader>
            <h1 className="text-xl font-semibold">{t("myHealth.title")}</h1>
          </CardHeader>
          <CardContent>
            <EmptyState icon={AlertTriangle} title="Patient portal unavailable" description="Your session could not be verified. Please try again." actionLabel="Retry" actionOnClick={fetchUser} />
          </CardContent>
        </Card>
      </main>
    );
  }

  if (selectedAssessment) {
    const sa = selectedAssessment;
    return (
      <main className="min-h-dvh bg-background">
        <div className="mx-auto max-w-4xl px-4 py-4 sm:p-6">
          <Button variant="ghost" onClick={() => setSelectedAssessment(null)} className="mb-4 min-h-[44px] min-w-[44px]">
            <ChevronLeft className="mr-2 h-5 w-5" /> {t("myHealth.backToHealth")}
          </Button>
          <Card>
            <CardHeader className="px-4 sm:px-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <h1 ref={detailHeadingRef} tabIndex={-1} className="text-xl font-semibold sm:text-2xl">{t("myHealth.assessmentLabel", { id: sa.id })}</h1>
                <Button variant="outline" size="sm" onClick={() => handleDownloadPdf(sa)} className="min-h-[44px] self-start sm:self-auto">
                  <Download className="mr-2 h-5 w-5" /> {t("myHealth.pdfDownload")}
                </Button>
              </div>
            </CardHeader>
            <CardContent className="px-4 sm:px-6 space-y-6">
              <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
                <div className="rounded-lg bg-muted p-3 sm:p-4">
                  <p className="text-xs text-muted-foreground">{t("myHealth.date")}</p>
                  <p className="font-medium text-sm sm:text-base">{formatReadableDate(sa.createdAt, { includeTime: false })}</p>
                </div>
                <div className="rounded-lg bg-muted p-3 sm:p-4">
                  <p className="text-xs text-muted-foreground">{t("myHealth.riskScore")}</p>
                  <p className="font-medium text-sm sm:text-base">{sa.riskScore.toFixed(1)}%</p>
                </div>
                <div className="rounded-lg bg-muted p-3 sm:p-4">
                  <p className="text-xs text-muted-foreground">{t("myHealth.category")}</p>
                  <Badge className={riskColor(sa.riskCategory) + " text-xs sm:text-sm"}>{sa.riskCategory}</Badge>
                </div>
                <div className="rounded-lg bg-muted p-3 sm:p-4">
                  <p className="text-xs text-muted-foreground">{t("myHealth.ageGender")}</p>
                  <p className="font-medium text-sm sm:text-base">{sa.age} / {sa.gender}</p>
                </div>
              </div>

              <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-900 dark:bg-emerald-950/40 sm:p-5">
                <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold text-emerald-800 dark:text-emerald-300 sm:text-base">
                  <Heart className="h-5 w-5" /> {t("myHealth.yourHealthAdvice")}
                </h2>
                <ul className="space-y-1.5">
                  {getPatientAdvice(sa).map((a, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-green-700 dark:text-green-300">
                      <span className="mt-1 block h-1.5 w-1.5 rounded-full bg-green-500" />
                      {a}
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h2 className="mb-3 text-sm font-semibold text-foreground">{t("myHealth.keyFactors")}</h2>
                <div className="space-y-2">
                  {sa.factors.map((f, i) => (
                    <div key={i} className="flex items-start gap-3 rounded-lg border dark:border-gray-700 p-3 dark:bg-gray-800/50">
                      {f.impact === "positive" ? (
                        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" />
                      ) : (
                        <Activity className="mt-0.5 h-5 w-5 shrink-0 text-green-500" />
                      )}
                      <div>
                        <p className="text-sm font-medium dark:text-gray-100">{f.name}</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">{f.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
                <div className="rounded-lg bg-gray-50 dark:bg-gray-800 p-3">
                  <p className="text-xs text-gray-500 dark:text-gray-400">{t("myHealth.bmi")}</p>
                  <p className="font-medium dark:text-gray-100">{sa.bmi}</p>
                </div>
                <div className="rounded-lg bg-gray-50 dark:bg-gray-800 p-3">
                  <p className="text-xs text-gray-500 dark:text-gray-400">{t("myHealth.hba1c")}</p>
                  <p className="font-medium dark:text-gray-100">{sa.hba1cLevel}%</p>
                </div>
                <div className="rounded-lg bg-gray-50 dark:bg-gray-800 p-3">
                  <p className="text-xs text-gray-500 dark:text-gray-400">{t("myHealth.bloodGlucose")}</p>
                  <p className="font-medium dark:text-gray-100">{sa.bloodGlucoseLevel} mg/dL</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-gray-900 dark:to-gray-950">
      <header className="border-b bg-white/80 backdrop-blur-sm dark:bg-gray-900/80 dark:border-gray-800">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 p-4">
          <div className="min-w-0">
            <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100">{t("myHealth.title")}</h1>
            {user && <p className="break-words text-sm text-muted-foreground">{t("myHealth.welcome", { name: user.patientName })}</p>}
          </div>
          <div className="flex items-center gap-2">
            <LanguageSwitcher variant="minimal" />
            <ThemeToggle />
            <Button variant="ghost" size="sm" onClick={handleLogout} isLoading={signingOut} className="min-h-[44px] shrink-0">
              <LogOut className="mr-2 h-5 w-5" /> <span>{t("myHealth.signOut")}</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-4 sm:p-6">
        {signOutError && (
          <p role="alert" className="mb-4 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">Sign-out failed. Please try again.</p>
        )}

        <Tabs defaultValue="assessments" className="space-y-4 sm:space-y-6">
          <div className="overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0">
            <TabsList aria-label="My health" className="h-auto w-full text-foreground sm:w-auto">
              <TabsTrigger value="assessments" className="min-h-[44px] min-w-0 flex-1 whitespace-normal px-2 sm:flex-none sm:px-3"><FileText className="mr-2 h-4 w-4 shrink-0" /> {t("myHealth.tabAssessments")}</TabsTrigger>
              <TabsTrigger value="trends" className="min-h-[44px] min-w-0 flex-1 whitespace-normal px-2 sm:flex-none sm:px-3"><Activity className="mr-2 h-4 w-4 shrink-0" /> {t("myHealth.tabTrends")}</TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="assessments">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg dark:text-gray-100">{t("myHealth.assessmentHistory")}</CardTitle>
              </CardHeader>
              <CardContent className="px-0 sm:px-6">
                {loading ? (
                  <p role="status" className="p-6 text-center text-muted-foreground">Loading assessments…</p>
                ) : error ? (
                  <EmptyState icon={AlertTriangle} title={error} description="Try again to load your assessment history." actionLabel="Retry" actionOnClick={fetchAssessments} />
                ) : assessments.length === 0 ? (
                  <EmptyState
                    icon={FileText}
                    title={t('myHealth.emptyAssessments.title')}
                    description={t('myHealth.emptyAssessments.description')}
                    actionLabel={t('myHealth.emptyAssessments.actionLabel')}
                    actionOnClick={() => {
                      void fetchAssessments();
                      void fetchTrends();
                    }}
                    secondaryActionLabel={t('myHealth.emptyAssessments.secondaryActionLabel')}
                    secondaryActionOnClick={handleLogout}
                  />
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="px-2 sm:px-4">{t("myHealth.date")}</TableHead>
                        <TableHead className="px-2 sm:px-4">{t("myHealth.riskScore")}</TableHead>
                        <TableHead className="px-2 sm:px-4">{t("myHealth.category")}</TableHead>
                        <TableHead className="hidden sm:table-cell">{t("myHealth.age")}</TableHead>
                        <TableHead className="px-2 text-right sm:px-4">{t("myHealth.action")}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {assessments.map((a) => (
                        <TableRow key={a.id}>
                          <TableCell className="p-2 sm:p-4">
                            <button
                              type="button"
                              id={`open-assessment-${a.id}`}
                              className="min-h-11 rounded text-left text-sm font-semibold text-blue-700 dark:text-blue-300 underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                              onClick={() => setSelectedAssessment(a)}
                            >
                              {formatReadableDate(a.createdAt, { includeTime: false })}
                            </button>
                          </TableCell>
                          <TableCell className="px-2 font-medium sm:px-4">{a.riskScore.toFixed(1)}%</TableCell>
                          <TableCell className="px-2 sm:px-4">
                            <Badge className={riskColor(a.riskCategory)}>{a.riskCategory}</Badge>
                          </TableCell>
                          <TableCell className="hidden sm:table-cell">{a.age}</TableCell>
                          <TableCell className="px-2 text-right sm:px-4">
                            <Button variant="ghost" size="icon" aria-label={`${t("myHealth.pdfDownload")} · ${t("myHealth.assessmentLabel", { id: a.id })}`} onClick={() => handleDownloadPdf(a)} className="min-h-11 min-w-11">
                              <Download className="h-5 w-5" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="trends">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg dark:text-gray-100">{t("myHealth.riskTrends")}</CardTitle>
              </CardHeader>
              <CardContent className="px-4 sm:px-6">
                {loadingTrends ? (
                  <p role="status" className="py-6 text-center text-muted-foreground">Loading trends…</p>
                ) : trendError ? (
                  <EmptyState icon={AlertTriangle} title="Unable to load trends" description="Try again to load your assessment trends." actionLabel="Retry" actionOnClick={fetchTrends} />
                ) : trends.length < 2 ? (
                  <EmptyState
                    icon={Activity}
                    title={trends.length === 1 ? t('myHealth.emptyTrends.titleOne') : t('myHealth.emptyTrends.titleNone')}
                    description={
                      trends.length === 1
                        ? t('myHealth.emptyTrends.descriptionOne')
                        : t('myHealth.emptyTrends.descriptionNone')
                    }
                    actionLabel={t('myHealth.emptyTrends.actionLabel')}
                    actionOnClick={() => {
                      fetchTrends();
                    }}
                  />
                ) : (
                  <div className="h-60 sm:h-80">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={trends} margin={{ top: 12, right: 16, left: 0, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                        <XAxis dataKey="date" tickFormatter={(date) => formatCompactDate(date)} tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} />
                        <YAxis domain={[0, 100]} width={36} tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} />
                        <Tooltip
                          labelFormatter={(date) => formatReadableDate(date, { includeTime: false })}
                          contentStyle={{ backgroundColor: "hsl(var(--popover))", borderColor: "hsl(var(--border))", color: "hsl(var(--popover-foreground))" }}
                        />
                        <Legend formatter={(value) => <span className="text-muted-foreground">{value}</span>} />
                        <Line type="monotone" dataKey="riskScore" stroke="hsl(var(--primary))" strokeWidth={2} dot={{ r: 4 }} name={`${t("myHealth.riskScore")} (%)`} isAnimationActive={false} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}


import React from 'react';
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { AppLayout } from "@/components/layout/AppLayout";
import {
  Activity, Brain, RefreshCw, Clock, TrendingUp, Target,
  CheckCircle2, XCircle, Loader2, BarChart3, Database,
  AlertTriangle, ArrowUpDown
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EmptyState } from "@/components/EmptyState";
import { formatReadableDate } from "@/utils/dateFormat";
import { ApiClient } from "@/lib/apiClient";

type ModelVersion = {
  id: number;
  version: number;
  accuracy: number | null;
  precision: number | null;
  recall: number | null;
  f1Score: number | null;
  aucRoc: number | null;
  datasetHash: string | null;
  numSamples: number | null;
  numFeatures: number | null;
  classBalance: Record<string, number> | null;
  featureDistributions: Record<string, { mean: number; std: number }> | null;
  trainingDurationMs: number | null;
  status: string;
  errorMessage: string | null;
  createdAt: string;
};

type DatasetStats = {
  classBalance: Record<string, number>;
  featureStats: Record<string, { mean: number; std: number }>;
  totalSamples: number;
};

function MetricCard({ title, value, icon: Icon, suffix, color }: {
  title: string;
  value: string | number;
  icon: any;
  suffix?: string;
  color: string;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium text-slate-500 dark:text-slate-400">{title}</CardTitle>
        <Icon className={`h-4 w-4 ${color}`} />
      </CardHeader>
      <CardContent>
        <p className="text-3xl font-bold dark:text-gray-100">
          {value ?? "—"}
          {suffix && <span className="text-sm font-normal text-slate-400 dark:text-slate-500 ml-1">{suffix}</span>}
        </p>
      </CardContent>
    </Card>
  );
}

function StatusBadge({ status }: { status: string }) {
  if (status === "completed") return <Badge className="bg-green-100 text-green-700 border-green-200 dark:bg-green-950/40 dark:text-green-400 dark:border-green-900">Completed</Badge>;
  if (status === "training") return <Badge variant="secondary" className="animate-pulse">Training…</Badge>;
  if (status === "failed") return <Badge variant="destructive">Failed</Badge>;
  return <Badge variant="outline">{status}</Badge>;
}

function ScoreBar({ label, value, maxValue = 1 }: { label: string; value: number | null; maxValue?: number }) {
  const pct = value !== null ? Math.round((value / maxValue) * 100) : 0;
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-sm">
        <span className="font-medium text-slate-600 dark:text-slate-400">{label}</span>
        <span className="font-bold text-slate-800 dark:text-gray-100">{value !== null ? value.toFixed(4) : "—"}</span>
      </div>
      <Progress value={pct} className="h-2" />
    </div>
  );
}

function RetrainDialog({ onConfirm, isTraining }: { onConfirm: () => void; isTraining: boolean }) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button isLoading={isTraining} loadingText="Retraining…" className="gap-2">
          <RefreshCw className="h-4 w-4" />
          Retrain Model
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Confirm Model Retraining</DialogTitle>
          <DialogDescription>
            This will re-train the logistic regression model on the full dataset.
            Existing model file will be replaced. Predictions may change slightly.
          </DialogDescription>
        </DialogHeader>
        <div className="flex items-start gap-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 p-3 text-sm text-amber-800 dark:text-amber-400">
          <AlertTriangle className="h-5 w-5 mt-0.5 shrink-0" />
          <span>Retraining may take a few seconds. Predictions will be temporarily unavailable.</span>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={() => { onConfirm(); setOpen(false); }}>Start Retraining</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function MetricsTab({ versions }: { versions: ModelVersion[] }) {
  const latest = versions[0];

  if (!latest) {
    return (
      <EmptyState
        icon={Brain}
        title="No Model Versions"
        description="Train the model to see performance metrics."
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <MetricCard title="Accuracy" value={latest.accuracy !== null ? (latest.accuracy * 100).toFixed(1) : "—"} icon={Target} suffix="%" color="text-blue-600" />
        <MetricCard title="Precision" value={latest.precision !== null ? (latest.precision * 100).toFixed(1) : "—"} icon={TrendingUp} suffix="%" color="text-emerald-600" />
        <MetricCard title="Recall" value={latest.recall !== null ? (latest.recall * 100).toFixed(1) : "—"} icon={Activity} suffix="%" color="text-violet-600" />
        <MetricCard title="F1 Score" value={latest.f1Score !== null ? (latest.f1Score * 100).toFixed(1) : "—"} icon={Target} suffix="%" color="text-amber-600" />
        <MetricCard title="AUC-ROC" value={latest.aucRoc !== null ? latest.aucRoc.toFixed(4) : "—"} icon={BarChart3} color="text-rose-600" />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Metric Scores</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <ScoreBar label="Accuracy" value={latest.accuracy} />
          <ScoreBar label="Precision" value={latest.precision} />
          <ScoreBar label="Recall" value={latest.recall} />
          <ScoreBar label="F1 Score" value={latest.f1Score} />
          {latest.aucRoc !== null && <ScoreBar label="AUC-ROC" value={latest.aucRoc} />}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Version Details</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
            <div>
              <dt className="text-slate-500 dark:text-slate-400">Version</dt>
              <dd className="font-semibold dark:text-gray-100">v{latest.version}</dd>
            </div>
            <div>
              <dt className="text-slate-500 dark:text-slate-400">Status</dt>
              <dd><StatusBadge status={latest.status} /></dd>
            </div>
            <div>
              <dt className="text-slate-500 dark:text-slate-400">Samples</dt>
              <dd className="font-semibold dark:text-gray-100">{latest.numSamples?.toLocaleString() ?? "—"}</dd>
            </div>
            <div>
              <dt className="text-slate-500 dark:text-slate-400">Features</dt>
              <dd className="font-semibold dark:text-gray-100">{latest.numFeatures ?? "—"}</dd>
            </div>
            <div>
              <dt className="text-slate-500 dark:text-slate-400">Training Duration</dt>
              <dd className="font-semibold dark:text-gray-100">{latest.trainingDurationMs ? `${(latest.trainingDurationMs / 1000).toFixed(1)}s` : "—"}</dd>
            </div>
            <div>
              <dt className="text-slate-500 dark:text-slate-400">Trained At</dt>
              <dd className="font-semibold dark:text-gray-100">{formatReadableDate(latest.createdAt, { fallback: "—" })}</dd>
            </div>
          </dl>
        </CardContent>
      </Card>
    </div>
  );
}

function DatasetStatsTab({ stats }: { stats: DatasetStats | null }) {
  if (!stats || !stats.totalSamples) {
    return (
      <EmptyState
        icon={Database}
        title="No Dataset Statistics"
        description="Train the model to see dataset statistics."
      />
    );
  }

  const classEntries = Object.entries(stats.classBalance);
  const total = classEntries.reduce((sum, [, count]) => sum + count, 0);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-1 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Dataset Overview</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
              <div>
                <dt className="text-slate-500 dark:text-slate-400">Total Samples</dt>
                <dd className="font-semibold text-lg dark:text-gray-100">{stats.totalSamples.toLocaleString()}</dd>
              </div>
              <div>
                <dt className="text-slate-500 dark:text-slate-400">Features</dt>
                <dd className="font-semibold text-lg dark:text-gray-100">{Object.keys(stats.featureStats).length}</dd>
              </div>
            </dl>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Class Balance</CardTitle>
          <CardDescription>Distribution of diabetes outcomes in the dataset</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {classEntries.map(([label, count]) => {
            const pct = total > 0 ? ((count / total) * 100).toFixed(1) : "0";
            return (
              <div key={label} className="space-y-1">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-slate-600 dark:text-slate-300">
                    {label === "1" ? "Diabetic (1)" : label === "0" ? "Non-Diabetic (0)" : label}
                  </span>
                  <span className="text-slate-500 dark:text-slate-400">{count.toLocaleString()} ({pct}%)</span>
                </div>
                <Progress value={parseFloat(pct)} className="h-2" />
              </div>
            );
          })}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Feature Distributions</CardTitle>
          <CardDescription>Mean and standard deviation per feature</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-gray-700 text-left text-slate-500 dark:text-slate-400">
                  <th className="pb-3 font-medium">Feature</th>
                  <th className="pb-3 font-medium text-right">Mean</th>
                  <th className="pb-3 font-medium text-right">Std Dev</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(stats.featureStats).map(([name, { mean, std }]) => (
                  <tr key={name} className="border-b border-slate-100 dark:border-gray-800">
                    <td className="py-2 font-medium text-slate-700 dark:text-gray-200">{name}</td>
                    <td className="py-2 text-right text-slate-500 dark:text-slate-400">{mean.toFixed(4)}</td>
                    <td className="py-2 text-right text-slate-500 dark:text-slate-400">{std.toFixed(4)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function VersionHistoryTab({ versions }: { versions: ModelVersion[] }) {
  if (!versions.length) {
    return (
      <EmptyState
        icon={Clock}
        title="No Version History"
        description="Train the model to start tracking versions."
      />
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Model Version History</CardTitle>
        <CardDescription>All past training runs with performance snapshots</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-gray-700 text-left text-slate-500 dark:text-slate-400">
                <th className="pb-3 font-medium">Version</th>
                <th className="pb-3 font-medium">Accuracy</th>
                <th className="pb-3 font-medium">Precision</th>
                <th className="pb-3 font-medium">Recall</th>
                <th className="pb-3 font-medium">F1</th>
                <th className="pb-3 font-medium">AUC-ROC</th>
                <th className="pb-3 font-medium">Status</th>
                <th className="pb-3 font-medium">Date</th>
              </tr>
            </thead>
            <tbody>
              {versions.map((v) => (
                <tr key={v.id} className="border-b border-slate-100 dark:border-gray-800 hover:bg-slate-50 dark:hover:bg-gray-800/50">
                  <td className="py-3 font-bold text-slate-700 dark:text-gray-200">v{v.version}</td>
                  <td className="py-3">{v.accuracy !== null ? (v.accuracy * 100).toFixed(1) + "%" : "—"}</td>
                  <td className="py-3">{v.precision !== null ? (v.precision * 100).toFixed(1) + "%" : "—"}</td>
                  <td className="py-3">{v.recall !== null ? (v.recall * 100).toFixed(1) + "%" : "—"}</td>
                  <td className="py-3">{v.f1Score !== null ? (v.f1Score * 100).toFixed(1) + "%" : "—"}</td>
                  <td className="py-3">{v.aucRoc !== null ? v.aucRoc.toFixed(4) : "—"}</td>
                  <td className="py-3"><StatusBadge status={v.status} /></td>
                  <td className="py-3 text-slate-500 dark:text-slate-400">{formatReadableDate(v.createdAt, { fallback: "—", includeTime: false })}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}

export default function ModelMonitoring() {
  const queryClient = useQueryClient();

  const versionsQuery = useQuery<ModelVersion[]>({
    queryKey: ["/api/admin/model/versions"],
    queryFn: async () => {
      return ApiClient.get("/api/admin/model/versions");
    },
    refetchInterval: 30000,
  });

  const datasetStatsQuery = useQuery<DatasetStats>({
    queryKey: ["/api/admin/model/dataset-stats"],
    queryFn: async () => {
      return ApiClient.get("/api/admin/model/dataset-stats");
    },
  });

  const retrainMutation = useMutation({
    mutationFn: () => ApiClient.post<{ version?: number }>("/api/admin/model/retrain"),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/model/versions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/model/dataset-stats"] });
    },
  });

  const versions = versionsQuery.data ?? [];
  const isTraining = retrainMutation.isPending;

  return (
    <AppLayout>
      <div className="mx-auto max-w-6xl px-4 py-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Brain className="h-7 w-7 shrink-0 text-blue-600" />
            <h1 className="text-2xl font-bold text-slate-800 dark:text-gray-100">Model Monitoring</h1>
          </div>
          <RetrainDialog onConfirm={() => retrainMutation.mutate()} isTraining={isTraining} />
        </div>

        {retrainMutation.isError && (
          <div className="mb-4 flex items-center gap-2 rounded-lg bg-red-50 dark:bg-red-950/30 p-3 text-sm text-red-700 dark:text-red-400 border border-red-200 dark:border-red-900">
            <XCircle className="h-5 w-5" />
            {retrainMutation.error?.message || "Retraining failed"}
          </div>
        )}

        {retrainMutation.isSuccess && (
          <div className="mb-4 flex items-center gap-2 rounded-lg bg-green-50 dark:bg-green-950/30 p-3 text-sm text-green-700 dark:text-green-400 border border-green-200 dark:border-green-900">
            <CheckCircle2 className="h-5 w-5" />
            Model retrained successfully{retrainMutation.data?.version !== undefined ? ` (v${retrainMutation.data.version})` : ""}
          </div>
        )}

        <Tabs defaultValue="metrics">
          <TabsList aria-label="Model monitoring" className="grid h-auto w-full grid-cols-3 text-foreground sm:inline-grid sm:w-auto">
            <TabsTrigger value="metrics" className="min-h-11 min-w-0 whitespace-normal px-1 text-xs sm:px-3 sm:text-sm">Performance Metrics</TabsTrigger>
            <TabsTrigger value="dataset" className="min-h-11 min-w-0 whitespace-normal px-1 text-xs sm:px-3 sm:text-sm">Dataset Statistics</TabsTrigger>
            <TabsTrigger value="history" className="min-h-11 min-w-0 whitespace-normal px-1 text-xs sm:px-3 sm:text-sm">Version History</TabsTrigger>
          </TabsList>
          <Card className="mt-4">
            <CardContent className="px-4 pt-4 sm:px-6 sm:pt-6">
              <TabsContent value="metrics" className="mt-0">
                {versionsQuery.isLoading ? <p role="status" className="py-8 text-center text-muted-foreground">Loading model metrics…</p> : versionsQuery.isError ? (
                  <EmptyState icon={AlertTriangle} title="Unable to load model metrics" description="Try again to refresh the model information." actionLabel="Retry" actionOnClick={() => void versionsQuery.refetch()} />
                ) : <MetricsTab versions={versions} />}
              </TabsContent>
              <TabsContent value="dataset" className="mt-0">
                {datasetStatsQuery.isLoading ? <p role="status" className="py-8 text-center text-muted-foreground">Loading dataset statistics…</p> : datasetStatsQuery.isError ? (
                  <EmptyState icon={AlertTriangle} title="Unable to load dataset statistics" description="Try again to refresh the dataset information." actionLabel="Retry" actionOnClick={() => void datasetStatsQuery.refetch()} />
                ) : <DatasetStatsTab stats={datasetStatsQuery.data ?? null} />}
              </TabsContent>
              <TabsContent value="history" className="mt-0">
                {versionsQuery.isLoading ? <p role="status" className="py-8 text-center text-muted-foreground">Loading version history…</p> : versionsQuery.isError ? (
                  <EmptyState icon={AlertTriangle} title="Unable to load version history" description="Try again to refresh the model history." actionLabel="Retry" actionOnClick={() => void versionsQuery.refetch()} />
                ) : <VersionHistoryTab versions={versions} />}
              </TabsContent>
            </CardContent>
          </Card>
        </Tabs>
      </div>
    </AppLayout>
  );
}


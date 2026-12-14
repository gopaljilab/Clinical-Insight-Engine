import Papa from "papaparse";
import { useState, useCallback, useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { AssessmentResponse } from "@shared/routes";
import { ApiClient } from "@/lib/apiClient";
import { buildCsvImportPreview, type ImportPreviewSummary, type ImportAssessmentRow } from "@/utils/csvImportPreview";

export type ImportStep =
  | "idle"
  | "parsing"
  | "validating"
  | "importing"
  | "done"
  | "error";

export interface BulkImportState {
  step: ImportStep;
  progress: number;
  preview: ImportPreviewSummary | null;
  results: AssessmentResponse[];
  fileName: string;
  fileSize: number;
  error: string | null;
}

export interface BulkImportActions {
  parseFile: (file: File) => Promise<void>;
  confirmImport: () => Promise<void>;
  reset: () => void;
}

const INITIAL_STATE: BulkImportState = {
  step: "idle",
  progress: 0,
  preview: null,
  results: [],
  fileName: "",
  fileSize: 0,
  error: null,
};

type BatchResponse = {
  jobId?: string | number;
  assessments?: AssessmentResponse[];
};

type BatchJob = { status: string; error?: string; result?: BatchResponse };

const POLL_INTERVAL_MS = 5_000;
const MAX_STATUS_CHECKS = 60;
const MAX_RATE_LIMIT_WAIT_MS = 15 * 60_000;
const DEFAULT_RATE_LIMIT_WAIT_MS = 30_000;

function waitForNextPoll(delayMs: number, signal: AbortSignal): Promise<void> {
  signal.throwIfAborted();
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", cancel);
      resolve();
    }, delayMs);

    function cancel() {
      clearTimeout(timer);
      reject(signal.reason);
    }

    signal.addEventListener("abort", cancel, { once: true });
  });
}

function getRetryAfterDelay(retryAfter: string | null | undefined): number {
  const value = retryAfter?.trim() ?? "";
  const delay = /^\d+$/.test(value) ? Number(value) * 1000 : Date.parse(value) - Date.now();
  return Number.isNaN(delay) ? DEFAULT_RATE_LIMIT_WAIT_MS : Math.max(POLL_INTERVAL_MS, delay);
}

async function loadBatchResults(jobId: string | number, signal: AbortSignal) {
  const url = `/api/assessments/jobs/${encodeURIComponent(jobId)}`;
  let successfulChecks = 0;
  let delayMs = POLL_INTERVAL_MS;
  let rateLimitWaitMs = 0;

  while (successfulChecks < MAX_STATUS_CHECKS) {
    await waitForNextPoll(delayMs, signal);
    signal.throwIfAborted();
    let job: BatchJob;
    try {
      job = await ApiClient.get<BatchJob>(url, { signal });
    } catch (error) {
      const responseError = error as { status?: number; retryAfter?: string | null } | null;
      if (responseError?.status !== 429) throw error;

      delayMs = getRetryAfterDelay(responseError.retryAfter);
      rateLimitWaitMs += delayMs;
      if (rateLimitWaitMs > MAX_RATE_LIMIT_WAIT_MS) break;
      continue;
    }

    successfulChecks += 1;
    delayMs = POLL_INTERVAL_MS;
    if (job.status === "completed" && Array.isArray(job.result?.assessments)) return job.result.assessments;
    if (job.status === "failed") throw new Error(job.error || "The batch could not be processed.");
    if (job.status === "completed") throw new Error("The import finished without returning its records. Check History before retrying.");
  }
  throw new Error("The import is still processing. Check History before submitting the file again.");
}

/**
 * A React hook to manage file parsing, CSV validation, batch upload, and progress tracking for patient telemetry imports.
 * @returns The result of the operation.
 */
export function useBulkImport(): BulkImportState & BulkImportActions {
  const [state, setState] = useState<BulkImportState>(INITIAL_STATE);

  const queryClient = useQueryClient();
  const activeImport = useRef<AbortController | null>(null);

  useEffect(() => () => activeImport.current?.abort(), []);

  const reset = useCallback(() => setState(INITIAL_STATE), []);

  const parseFile = useCallback(async (file: File) => {
    setState({ ...INITIAL_STATE, step: "parsing", progress: 10, fileName: file.name, fileSize: file.size });

    try {
      const isExcel = /\.xlsx?$/i.test(file.name);
      let parsedRows: Record<string, unknown>[];

      if (isExcel) {
        const XLSX = await import("xlsx");
        setState((s) => ({ ...s, progress: 25 }));

        const buffer = await file.arrayBuffer();
        const workbook = XLSX.read(buffer, { type: "array" });
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const json = XLSX.utils.sheet_to_json(sheet, { defval: "" }) as Record<string, unknown>[];

        parsedRows = json.map((row) => {
          const normalized: Record<string, unknown> = {};
          for (const [key, val] of Object.entries(row)) {
            const trimmed = key.trim();
            normalized[trimmed] = val;
          }
          return normalized;
        });
      } else {
        const result = await new Promise<Papa.ParseResult<Record<string, unknown>>>((resolve, reject) => {
          Papa.parse(file, {
            header: true,
            skipEmptyLines: true,
            complete: resolve,
            error: reject,
          });
        });
        parsedRows = result.data;
      }

      setState((s) => ({ ...s, step: "validating", progress: 50 }));

      const preview = buildCsvImportPreview(parsedRows);

      if (preview.validRows.length === 0) {
        setState((s) => ({
          ...s,
          step: "error",
          error: "No valid rows found in the file. Check the preview for details.",
          preview,
          progress: 50,
        }));
        return;
      }

      setState((s) => ({ ...s, step: "validating", preview, progress: 60 }));
    } catch (err: unknown) {
      setState((s) => ({
        ...s,
        step: "error",
        error: (err as Error).message || "Failed to parse file.",
        progress: 50,
      }));
    }
  }, []);

  const confirmImport = useCallback(async () => {
    if (!state.preview?.validRows.length || activeImport.current) return;

    const controller = new AbortController();
    activeImport.current = controller;
    const { signal } = controller;
    setState((s) => ({ ...s, step: "importing", progress: 70, error: null }));

    try {
      const assessments = state.preview.validRows.map((row) => row.data!) as ImportAssessmentRow[];
      const response = await ApiClient.post<BatchResponse>("/api/assessments/bulk", { assessments }, { signal });
      const results = response.jobId !== undefined
        ? await loadBatchResults(response.jobId, signal)
        : response.assessments;
      signal.throwIfAborted();
      if (!Array.isArray(results)) throw new Error("No import results were returned. Check History before retrying.");
      setState((s) => ({ ...s, step: "done", progress: 100, results }));
      void queryClient.invalidateQueries({ queryKey: ["/api/assessments"] });
      void queryClient.invalidateQueries({ queryKey: ["assessments-patient"] });
      void queryClient.invalidateQueries({ queryKey: ["/api/analytics"] });
    } catch (err: unknown) {
      if (!signal.aborted) {
        setState((s) => ({
          ...s,
          step: "error",
          error: (err as Error).message || "Import failed.",
        }));
      }
    } finally {
      activeImport.current = null;
    }
  }, [state.preview, queryClient]);

  return { ...state, parseFile, confirmImport, reset };
}

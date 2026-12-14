import { useQuery, useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, type AssessmentInput, type AssessmentResponse, type AssessmentSimulationResponse, type AssessmentWhatIfResponse, type AssessmentWhatIfBatchResponse, type AssessmentsListResponse } from "@shared/routes";
import { ApiClient } from "../lib/apiClient";
import { TypedApiClient } from "../lib/typedApiClient";
import { useToast } from "./use-toast";

// Parse with logging to catch silent Zod JSON translation errors
function parseWithLogging<T>(schema: any, data: unknown, label: string): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    console.error(`[Zod] ${label} validation failed:`, result.error.format());
    throw result.error;
  }
  return result.data;
}

// The base query key for all assessments list queries.
const ASSESSMENTS_LIST_QUERY_KEY = api.assessments.list.path;

/**
 * A React hook to query the assessments list, supporting pagination, sorting, search term, and range filters.
 * @param params - The params parameter.
 * @returns The result of the operation.
 */
export function useAssessments(params?: {
  page?: number;
  limit?: number;
  sortBy?: string;
  order?: string;
  searchTerm?: string;
  riskCategory?: string;
  gender?: string;
  minAge?: number;
  maxAge?: number;
  startDate?: string;
  endDate?: string;
}) {
  return useQuery({
    queryKey: [ASSESSMENTS_LIST_QUERY_KEY, params],
    queryFn: async () => {
      const data = await TypedApiClient.assessments.list(params);
      return parseWithLogging<AssessmentsListResponse>(api.assessments.list.responses[200], data, "assessments.list");
    },
  });
}

/**
 * Hook to search assessments filtered by a patient name.
 *
 * FIX for Issue #744 (Cross-Patient Data Leakage):
 * Each unique `patientName` gets its own React Query cache key:
 *   ["assessments-patient", "<patientName>"]
 *
 * This means switching from Patient A to Patient B will NEVER show Patient A's
 * cached data in Patient B's view — the two patients have separate cache entries.
 *
 * The cache entry is also invalidated whenever a new assessment is created.
 *
 * @param patientName - The exact patient name to filter by. Pass null/undefined
 *   to skip the query entirely (no stale data risk when no patient is selected).
 */
export function usePatientAssessments(patientName: string | null | undefined) {
  return useInfiniteQuery({
    // CRITICAL: Patient name is part of the query key so each patient has
    // an isolated cache entry. This prevents cross-patient data leakage.
    queryKey: ["assessments-patient", patientName ?? ""],
    enabled: Boolean(patientName),
    queryFn: async ({ pageParam }) => {
      const params: Record<string, string | number> = { limit: 50 };
      if (patientName) params.q = patientName;
      if (pageParam !== undefined) params.cursor = pageParam;

      const data = await TypedApiClient.assessments.search(params);

      // Ensure the returned records actually belong to this patient.
      // This is a client-side safety guard in addition to server-side scoping.
      const safeData = {
        ...data,
        data: Array.isArray(data.data)
          ? data.data.filter(
              (a: any) =>
                (a.patientName ?? "").toLowerCase() === (patientName ?? "").toLowerCase()
            )
          : [],
      };

      return safeData as AssessmentsListResponse;
    },
    initialPageParam: undefined as number | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor,
  });
}

/**
 * Utility hook to explicitly clear a patient's cached assessment data.
 * Call this when navigating away from a patient's profile to ensure
 * the next visit always loads fresh data from the server.
 */
export function useClearPatientCache() {
  const queryClient = useQueryClient();
  return (patientName: string | null | undefined) => {
    if (!patientName) return;
    queryClient.removeQueries({
      queryKey: ["assessments-patient", patientName],
    });
  };
}

/**
 * A React hook to remove a specific patient assessment and invalidate associated queries.
 * @returns The result of the operation.
 */
export function useDeleteAssessment() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (id: number) => {
      await ApiClient.delete(`/api/assessments/${id}`);
      return true;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [ASSESSMENTS_LIST_QUERY_KEY] });
      queryClient.invalidateQueries({ queryKey: ["assessments-patient"] });
      toast({
        title: "Assessment deleted",
        description: "The assessment has been successfully removed.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Deletion failed",
        description: (error as Error).message || "An unexpected error occurred while deleting.",
        variant: "destructive",
      });
    },
  });
}
/**
 * A React hook to submit a new patient assessment and automatically refresh the assessments list cache.
 * @returns The result of the operation.
 */
export function useCreateAssessment() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: AssessmentInput) => {
      // Ensure numeric fields are coerced correctly before sending if needed
      const validated = api.assessments.create.input.parse(data);

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 75000); // 75s overall timeout

      try {
        const res = await ApiClient.requestRaw(api.assessments.create.path, {
          method: api.assessments.create.method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(validated),
          signal: controller.signal,
        });

        if (!res.ok) {
          const errorData = await res.json().catch(() => null);
          const err = new Error(
            errorData?.message || (res.status === 400 ? "Validation failed" : "Failed to create assessment"),
          ) as Error & { status: number };
          err.status = res.status;
          throw err;
        }

        const responseData = await res.json();

        // If the backend returns 202, it means the job is queued
        if (res.status === 202 && responseData.jobId) {
          const POLL_INTERVAL_MS = 2000;
          const MAX_ATTEMPTS = 30; // 30 × 2s = 60-second total timeout

          return new Promise<AssessmentResponse>((resolve, reject) => {
            controller.signal.addEventListener("abort", () => {
              reject(new Error("Clinical assessment timed out. Please try again."));
            });

            let attempts = 0;

            const poll = async () => {
              if (attempts >= MAX_ATTEMPTS) {
                reject(new Error(
                  "Assessment is taking longer than expected. Please check your History for results."
                ));
                return;
              }

              attempts += 1;

              if (controller.signal.aborted) return;
              try {
                const jobData = await ApiClient.get<{ status: string; error?: string; result?: unknown }>(
                  `/api/assessments/jobs/${responseData.jobId}`,
                  { signal: controller.signal }
                );

                if (jobData.status === "completed") {
                  resolve(parseWithLogging<AssessmentResponse>(api.assessments.create.responses[201], jobData.result, "assessments.create.job"));
                } else if (jobData.status === "failed") {
                  reject(new Error(jobData.error || "Job failed"));
                } else {
                  setTimeout(poll, POLL_INTERVAL_MS);
                }
              } catch (err) {
                reject(err);
              }
            };
            // Start polling
            setTimeout(poll, 1000);
          });
        }

        return parseWithLogging<AssessmentResponse>(api.assessments.create.responses[201], responseData, "assessments.create");
      } finally {
        clearTimeout(timeoutId);
      }
    },
    onSuccess: () => {
      // Invalidate both the full list and all per-patient caches so new
      // assessments are reflected immediately without stale data leaking.
      queryClient.invalidateQueries({ queryKey: [ASSESSMENTS_LIST_QUERY_KEY] });
      queryClient.invalidateQueries({ queryKey: ["assessments-patient"] });
    },
    onError: (error: unknown) => {
      const err = error as Error & { status?: number };
      let description = err.message || "An unexpected error occurred during the assessment.";
      if (err.message?.includes("timed out") || err.message?.includes("taking longer")) {
        description = "The analysis took too long. Please check your History for results.";
      } else if (err.status === 400) {
        description = "Please check the form — some values are invalid.";
      } else if (err.status === 401) {
        description = "Your session has expired. Please log in again.";
      } else if (err.status === 403) {
        description = "You do not have permission to create assessments.";
      } else if (err.status === 429) {
        description = "Too many requests. Please wait a moment and try again.";
      } else if (err.status === 503 || err.status === 502) {
        description = "The assessment service is temporarily unavailable. Please try again shortly.";
      }
      toast({
        title: "Assessment Failed",
        description,
        variant: "destructive",
      });
    },
  });
}

/**
 * A React hook to simulate a diabetes risk score based on what-if updates to patient parameters.
 * @returns The result of the operation.
 */
export function useSimulateAssessment() {
  return useMutation({
    mutationFn: async (data: AssessmentInput) => {
      const validated = api.assessments.simulate.input.parse(data);
      const responseData = await TypedApiClient.assessments.simulate(validated);
      return parseWithLogging<AssessmentSimulationResponse>(
        api.assessments.simulate.responses[200],
        responseData,
        "assessments.simulate"
      );
    },
  });
}

/**
 * React hook for  what if assessment.
 * @returns The result of the operation.
 */
export function useWhatIfAssessment() {
  return useMutation({
    mutationFn: async (data: AssessmentInput) => {
      const validated = api.assessments.whatIf.input.parse(data);
      const responseData = await TypedApiClient.assessments.whatIf(validated);
      return parseWithLogging<AssessmentWhatIfResponse>(
        api.assessments.whatIf.responses[200],
        responseData,
        "assessments.whatIf"
      );
    },
  });
}

/**
 * React hook for  what if batch.
 * @returns The result of the operation.
 */
export function useWhatIfBatch() {
  return useMutation({
    mutationFn: async (data: {
      original: AssessmentInput;
      perturbations: Record<string, string | number | boolean>[];
    }) => {
      const validated = api.assessments.whatIfBatch.input.parse(data);
      const responseData = await TypedApiClient.assessments.whatIfBatch(validated);
      return parseWithLogging<AssessmentWhatIfBatchResponse>(
        api.assessments.whatIfBatch.responses[200],
        responseData,
        "assessments.whatIfBatch"
      );
    },
  });
}

/**
 * React hook for  what if auto.
 * @returns The result of the operation.
 */
export function useWhatIfAuto() {
  return useMutation({
    mutationFn: async (data: AssessmentInput) => {
      const validated = api.assessments.create.input.parse(data);
      return ApiClient.post<any>("/api/assessments/what-if/auto", validated);
    },
  });
}

export function useUpdateClinicalNote() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({
      id,
      clinicalNote,
    }: {
      id: number;
      clinicalNote: string;
    }) => {
      const res = await ApiClient.requestRaw(`/api/assessments/${id}/note`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clinicalNote }),
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => null);
        throw new Error(errorData?.message || "Failed to update clinical note");
      }

      return res.json() as Promise<{ clinicalNote: string | null }>;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [ASSESSMENTS_LIST_QUERY_KEY] });
      queryClient.invalidateQueries({ queryKey: ["assessments-patient"] });
      toast({ title: "Clinical note updated successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Failed to update clinical note", description: error.message, variant: "destructive" });
    },
  });
}

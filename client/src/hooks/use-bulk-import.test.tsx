import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { useBulkImport } from "./use-bulk-import";

const csv = [
  "patientName,gender,age,hypertension,heartDisease,smokingHistory,bmi,hba1cLevel,bloodGlucoseLevel",
  "Sample Patient,Female,45,false,false,never,24,5.2,95",
].join("\n");

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it.each([
  { retryAfter: "12", waitMs: 12_000 },
  { retryAfter: "Thu, 01 Jan 1970 00:00:25 GMT", waitMs: 20_000 },
  { retryAfter: null, waitMs: 30_000 },
])("keeps tracking the same batch after a 429 with Retry-After $retryAfter", async ({ retryAfter, waitMs }) => {
  const queryClient = new QueryClient();
  function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  }

  const { result } = renderHook(() => useBulkImport(), { wrapper: Wrapper });
  await act(() => result.current.parseFile(new File([csv], "assessments.csv")));
  expect(result.current.preview?.validRows).toHaveLength(1);

  vi.useFakeTimers();
  vi.setSystemTime(0);
  const assessments = [{ id: 42, patientName: "Sample Patient" }];
  const fetchMock = vi.fn<typeof fetch>()
    .mockResolvedValueOnce(Response.json({ jobId: "batch-42" }, { status: 202 }))
    .mockResolvedValueOnce(Response.json({ message: "Rate limit reached" }, {
      status: 429,
      headers: retryAfter ? { "Retry-After": retryAfter } : undefined,
    }))
    .mockResolvedValueOnce(Response.json({ status: "completed", result: { assessments } }));
  vi.stubGlobal("fetch", fetchMock);

  await act(async () => { void result.current.confirmImport(); });
  await act(() => vi.advanceTimersByTimeAsync(5_000));
  expect(result.current.step).toBe("importing");
  expect(result.current.error).toBeNull();
  expect(fetchMock).toHaveBeenCalledTimes(2);

  await act(() => vi.advanceTimersByTimeAsync(waitMs - 1));
  expect(fetchMock).toHaveBeenCalledTimes(2);
  await act(() => vi.advanceTimersByTimeAsync(1));

  expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
    "/api/assessments/bulk",
    "/api/assessments/jobs/batch-42",
    "/api/assessments/jobs/batch-42",
  ]);
  expect(result.current.step).toBe("done");
  expect(result.current.results).toEqual(assessments);
});

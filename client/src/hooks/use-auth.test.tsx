import React from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useAuth } from "./use-auth";
import { ApiClient } from "@/lib/apiClient";

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
  };
}

describe("useAuth", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it("ignores localStorage.dev_mock_user and stays unauthenticated on 401", async () => {
    localStorage.setItem(
      "dev_mock_user",
      JSON.stringify({ email: "forged@example.com", name: "Forged", role: "ADMIN" }),
    );
    vi.spyOn(ApiClient, "get").mockRejectedValue({ status: 401, message: "Unauthorized" });

    const { result } = renderHook(() => useAuth(), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(ApiClient.get).toHaveBeenCalledWith("/api/auth/me");
    expect(result.current.user).toBeNull();
    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.isError).toBe(false);
  });

  it("surfaces non-401 errors instead of silently returning null", async () => {
    vi.spyOn(ApiClient, "get").mockRejectedValue(new Error("Service unavailable"));

    const { result } = renderHook(() => useAuth(), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.user).toBeNull();
    expect(result.current.isError).toBe(true);
    expect(result.current.error?.message).toBe("Service unavailable");
  });
});

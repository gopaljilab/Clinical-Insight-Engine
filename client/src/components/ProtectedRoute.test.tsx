import React from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ProtectedRoute } from "./ProtectedRoute";
import { ApiClient } from "@/lib/apiClient";

vi.mock("wouter", async (importOriginal) => {
  const actual = await importOriginal<typeof import("wouter")>();
  return {
    ...actual,
    Redirect: ({ to }: { to: string }) => <div data-testid="redirect" data-to={to} />,
  };
});

function renderWithQueryClient() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <ProtectedRoute>
        <div>Protected Workspace</div>
      </ProtectedRoute>
    </QueryClientProvider>,
  );
}

describe("ProtectedRoute", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("redirects to /login when /api/auth/me returns 401", async () => {
    vi.spyOn(ApiClient, "get").mockRejectedValueOnce({ status: 401, message: "Unauthorized" });

    renderWithQueryClient();

    const redirect = await screen.findByTestId("redirect");
    expect(redirect).toHaveAttribute("data-to", "/login");
  });

  it("renders retry state instead of redirecting on transient server errors", async () => {
    const getSpy = vi
      .spyOn(ApiClient, "get")
      .mockRejectedValueOnce(new Error("Service unavailable"))
      .mockResolvedValueOnce({ user: { email: "doc@example.com", name: "Dr. Pat", role: "CLINICIAN" } });

    renderWithQueryClient();

    expect(await screen.findByText(/can't reach the server/i)).toBeInTheDocument();
    expect(screen.getByText("Service unavailable")).toBeInTheDocument();
    expect(screen.queryByTestId("redirect")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /retry/i }));

    await waitFor(() => expect(getSpy).toHaveBeenCalledTimes(2));
    expect(await screen.findByText("Protected Workspace")).toBeInTheDocument();
  });
});

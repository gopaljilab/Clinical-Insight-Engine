import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AuthFlow } from "./AuthFlow";
import { ApiClient } from "@/lib/apiClient";
import { queryClient } from "@/lib/queryClient";

const mockSetLocation = vi.fn();

vi.mock("wouter", async (importOriginal) => {
  const actual = await importOriginal<typeof import("wouter")>();
  return {
    ...actual,
    useLocation: () => ["/login", mockSetLocation] as const,
  };
});

describe("AuthFlow", () => {
  beforeEach(() => {
    localStorage.clear();
    queryClient.clear();
    mockSetLocation.mockClear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it("does not render a Quick Demo Sign-In bypass button", () => {
    render(
      <QueryClientProvider client={queryClient}>
        <AuthFlow initialMode="login" />
      </QueryClientProvider>,
    );

    expect(screen.queryByRole("button", { name: /quick demo/i })).not.toBeInTheDocument();
  });

  it("displays server error on failed login and does not navigate to /dashboard", async () => {
    const onSuccess = vi.fn();
    vi.spyOn(ApiClient, "post").mockRejectedValueOnce(new Error("Invalid email or password."));

    render(
      <QueryClientProvider client={queryClient}>
        <AuthFlow initialMode="login" onSuccess={onSuccess} />
      </QueryClientProvider>,
    );

    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: "admin@clinical-insight-engine.dev" },
    });
    fireEvent.change(screen.getByLabelText(/^password$/i), {
      target: { value: "admin123" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^sign in$/i }));

    expect(await screen.findByText("Invalid email or password.")).toBeInTheDocument();
    expect(onSuccess).not.toHaveBeenCalled();
    expect(mockSetLocation).not.toHaveBeenCalled();
    expect(localStorage.getItem("dev_mock_user")).toBeNull();
  });

  it("shows verification error when OTP verification fails and never bypasses to /dashboard", async () => {
    const onSuccess = vi.fn();
    vi.spyOn(ApiClient, "post")
      .mockResolvedValueOnce({ message: "OTP sent" })
      .mockRejectedValueOnce(new Error(""));

    render(
      <QueryClientProvider client={queryClient}>
        <AuthFlow initialMode="login" onSuccess={onSuccess} />
      </QueryClientProvider>,
    );

    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: "clinician@example.com" },
    });
    fireEvent.change(screen.getByLabelText(/^password$/i), {
      target: { value: "WrongPassword1!" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^sign in$/i }));

    expect(await screen.findByText(/verify your email/i)).toBeInTheDocument();

    const otpInputs = screen.getAllByRole("textbox");
    otpInputs.forEach((input, index) => {
      fireEvent.change(input, { target: { value: String(index + 1) } });
    });

    fireEvent.click(screen.getByRole("button", { name: /verify & continue/i }));

    await waitFor(() => {
      expect(
        screen.getByText("Verification failed. Please check the code and try again."),
      ).toBeInTheDocument();
    });
    expect(onSuccess).not.toHaveBeenCalled();
    expect(mockSetLocation).not.toHaveBeenCalled();
    expect(localStorage.getItem("dev_mock_user")).toBeNull();
  });
});

import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AppLayout } from "./AppLayout";
import { ApiClient } from "@/lib/apiClient";
import { queryClient } from "@/lib/queryClient";

const mockSetLocation = vi.fn();
const mockToast = vi.fn();

vi.mock("wouter", () => ({
  Link: ({ href, children, ...props }: any) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
  useLocation: () => ["/dashboard", mockSetLocation] as const,
}));

vi.mock("../ThemeToggle", () => ({ default: () => <div data-testid="theme-toggle" /> }));
vi.mock("../LanguageSwitcher", () => ({ LanguageSwitcher: () => <div data-testid="lang" /> }));
vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast: mockToast }) }));

describe("AppLayout sign-out", () => {
  beforeEach(() => {
    localStorage.clear();
    mockSetLocation.mockClear();
    mockToast.mockClear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("logs error, shows warning toast, keeps cache intact, and stays on page when logout request fails", async () => {
    const logoutError = new Error("Network failure");
    const consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const clearSpy = vi.spyOn(queryClient, "clear");
    vi.spyOn(ApiClient, "get").mockResolvedValue({ user: { email: "doc@example.com", name: "Dr. Pat" } });
    vi.spyOn(ApiClient, "post").mockRejectedValueOnce(logoutError);

    render(
      <AppLayout>
        <div>Workspace Content</div>
      </AppLayout>,
    );

    const signOutBtn = await screen.findByRole("button", { name: /sign out/i });
    fireEvent.click(signOutBtn);

    await waitFor(() =>
      expect(mockToast).toHaveBeenCalledWith(
        expect.objectContaining({
          description: "Couldn't end your session on the server. Please try again.",
          variant: "destructive",
        }),
      ),
    );
    expect(consoleErrorSpy).toHaveBeenCalledWith("Failed to sign out on server:", logoutError);
    expect(clearSpy).not.toHaveBeenCalled();
    expect(mockSetLocation).not.toHaveBeenCalled();
    expect(localStorage.getItem("dev_mock_user")).toBeNull();
  });

  it("clears client query cache and navigates home when logout succeeds", async () => {
    const clearSpy = vi.spyOn(queryClient, "clear");
    vi.spyOn(ApiClient, "get").mockResolvedValue({ user: { email: "doc@example.com", name: "Dr. Pat" } });
    vi.spyOn(ApiClient, "post").mockResolvedValueOnce({ message: "Logged out" });

    render(
      <AppLayout>
        <div>Workspace Content</div>
      </AppLayout>,
    );

    const signOutBtn = await screen.findByRole("button", { name: /sign out/i });
    fireEvent.click(signOutBtn);

    await waitFor(() => expect(clearSpy).toHaveBeenCalledOnce());
    expect(mockSetLocation).toHaveBeenCalledWith("/");
  });
});

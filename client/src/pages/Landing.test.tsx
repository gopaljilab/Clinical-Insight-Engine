import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Landing from "./Landing";

const mockSetLocation = vi.fn();

vi.mock("wouter", () => ({
  useLocation: () => ["/", mockSetLocation] as const,
}));

vi.mock("@/components/ThemeToggle", () => ({
  default: () => <div data-testid="theme-toggle" />,
}));

describe("Landing page", () => {
  beforeEach(() => {
    mockSetLocation.mockClear();
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: query.includes("1024px"),
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });
    globalThis.IntersectionObserver = class IntersectionObserver {
      observe = vi.fn();
      unobserve = vi.fn();
      disconnect = vi.fn();
      takeRecords = vi.fn(() => []);
      root = null;
      rootMargin = "";
      thresholds = [];
    } as unknown as typeof globalThis.IntersectionObserver;
  });

  it("renders research disclaimers, honest sample console labels, and avoids unsupported compliance claims", () => {
    render(<Landing />);

    expect(screen.getAllByText(/Research prototype for education/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/Illustrative example, not real data/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByText(/HIPAA Compliant/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/SOC2 Type II/i)).not.toBeInTheDocument();
  });

  it("toggles the mobile navigation drawer with aria-expanded", () => {
    render(<Landing />);

    const menuButton = screen.getByRole("button", { name: "Open navigation menu" });
    expect(menuButton).toHaveAttribute("aria-expanded", "false");
    expect(document.getElementById("landing-mobile-nav")).toBeNull();

    fireEvent.click(menuButton);
    expect(screen.getByRole("button", { name: "Close navigation menu" })).toHaveAttribute("aria-expanded", "true");
    const mobileNav = document.getElementById("landing-mobile-nav");
    expect(mobileNav).toBeInTheDocument();

    fireEvent.click(screen.getAllByRole("link", { name: "Workflow" })[1]);
    expect(document.getElementById("landing-mobile-nav")).toBeNull();
  });
});

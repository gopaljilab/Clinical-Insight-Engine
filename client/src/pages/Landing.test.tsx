import React from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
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

    expect(screen.getByText(/Educational and research prototype/i)).toBeInTheDocument();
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

    fireEvent.click(within(screen.getByRole("navigation", { name: "Mobile navigation" }))
      .getByRole("link", { name: "How It Works" }));
    expect(document.getElementById("landing-mobile-nav")).toBeNull();
  });

  it("updates illustrative trend selections and switches audience views", async () => {
    render(<Landing />);
    const console = within(screen.getByRole("region", { name: /Patient Risk Console interactive preview/i }));
    const january = console.getByRole("button", { name: "Jan" });
    fireEvent.click(january);
    expect(january).toHaveAttribute("aria-pressed", "true");
    expect(console.getByRole("status")).toHaveTextContent("Jan 53/100");

    fireEvent.click(console.getByRole("button", { name: "Patient View" }));
    expect(await console.findByRole("heading", { name: "What does moderate mean?" })).toBeInTheDocument();
    expect(console.getByRole("button", { name: "Patient View" })).toHaveAttribute("aria-pressed", "true");
  });

  it("shows method-specific cutoffs when exploring the model output", () => {
    render(<Landing />);
    const model = within(screen.getByRole("region", { name: /See what goes into the score/i }));
    fireEvent.click(model.getByRole("button", { name: "Risk Output" }));
    expect(model.getByRole("tab", { name: "Risk categories" })).toHaveAttribute("aria-selected", "true");
    expect(model.getByRole("row", { name: /ML model/ })).toHaveTextContent("20 to <50");
    expect(model.getByRole("row", { name: /Rule-based demo/ })).toHaveTextContent("30 to <60");
  });
});

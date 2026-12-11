import React from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  CountUp,
  FaqItem,
  Reveal,
  ScrollProgress,
  ScrollRiskStory,
  StaggerGroup,
  StaggerItem,
  formatRiskScore,
} from "./ScrollEffects";

let mockReduceMotion = false;

vi.mock("framer-motion", async (importOriginal) => {
  const actual = await importOriginal<typeof import("framer-motion")>();
  return {
    ...actual,
    useReducedMotion: () => mockReduceMotion,
  };
});

function setupMatchMedia(desktop = true) {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: query.includes("1024px") ? desktop : false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
}

describe("formatRiskScore", () => {
  it("returns N/A for missing or NaN scores rather than 0%", () => {
    expect(formatRiskScore(undefined)).toBe("N/A");
    expect(formatRiskScore(null)).toBe("N/A");
    expect(formatRiskScore(Number.NaN)).toBe("N/A");
    expect(formatRiskScore(Number.POSITIVE_INFINITY)).toBe("N/A");
  });

  it("rounds valid numeric scores cleanly", () => {
    expect(formatRiskScore(42)).toBe("42");
    expect(formatRiskScore(41.6)).toBe("42");
  });
});

describe("ScrollEffects", () => {
  beforeEach(() => {
    mockReduceMotion = false;
    setupMatchMedia(true);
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

  it("renders static final state immediately when prefers-reduced-motion is active", () => {
    mockReduceMotion = true;
    const { container } = render(
      <>
        <ScrollProgress />
        <CountUp to={1000} />
        <ScrollRiskStory />
      </>
    );

    expect(screen.getByText("1,000")).toBeInTheDocument();
    const sample = within(screen.getByRole("group", { name: "Illustrative example inputs" }));
    expect(sample.getByText("HbA1c")).toBeInTheDocument();
    expect(sample.getByText("BMI")).toBeInTheDocument();
    expect(sample.getByText("Blood glucose")).toBeInTheDocument();
    expect(screen.getByText("42")).toBeInTheDocument();
    expect(screen.getByText("Moderate")).toBeInTheDocument();

    expect(container.querySelector(".workflow-line-progress")).toBeNull();
    expect(container.querySelector(".fixed")).toBeNull();
  });

  it("shows N/A when CountUp receives NaN", () => {
    render(<CountUp to={Number.NaN} />);
    expect(screen.getByText("N/A")).toBeInTheDocument();
  });

  it("unpins ScrollRiskStory below desktop breakpoint with static rows and visible Moderate badge", () => {
    setupMatchMedia(false);
    const { container } = render(<ScrollRiskStory />);
    expect(container.querySelector(".workflow-line-progress")).toBeNull();
    const sample = within(screen.getByRole("group", { name: "Illustrative example inputs" }));
    expect(sample.getByText("HbA1c")).toBeVisible();
    expect(sample.getByText("BMI")).toBeVisible();
    expect(sample.getByText("Blood glucose")).toBeVisible();
    expect(screen.getByText("42")).toBeInTheDocument();
    expect(screen.getByText("Moderate")).not.toHaveStyle({ opacity: "0" });
  });

  it("toggles FaqItem disclosure with aria-expanded", () => {
    render(<FaqItem question="How is data handled?">Optional PHI redaction.</FaqItem>);
    const btn = screen.getByRole("button", { name: "How is data handled?" });
    expect(btn).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText("Optional PHI redaction.")).not.toBeInTheDocument();

    fireEvent.click(btn);
    expect(btn).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("Optional PHI redaction.")).toBeInTheDocument();

    fireEvent.click(btn);
    expect(btn).toHaveAttribute("aria-expanded", "false");
  });

  it("renders Reveal, StaggerGroup, and StaggerItem cleanly when prefers-reduced-motion is active", () => {
    mockReduceMotion = true;
    render(
      <Reveal>
        <div>Revealed Section</div>
        <StaggerGroup>
          <StaggerItem>Card One</StaggerItem>
          <StaggerItem>Card Two</StaggerItem>
        </StaggerGroup>
      </Reveal>
    );

    expect(screen.getByText("Revealed Section")).toBeVisible();
    expect(screen.getByText("Card One")).toBeVisible();
    expect(screen.getByText("Card Two")).toBeVisible();
  });

  it("renders Reveal, StaggerGroup, and StaggerItem cleanly under default motion", () => {
    mockReduceMotion = false;
    render(
      <Reveal delay={0.1}>
        <StaggerGroup>
          <StaggerItem>Animated Card</StaggerItem>
        </StaggerGroup>
      </Reveal>
    );

    expect(screen.getByText("Animated Card")).toBeInTheDocument();
  });
});

import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ThemeToggle from "./ThemeToggle";
import { ThemeProvider } from "./ThemeProvider";

describe("ThemeToggle", () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove("light", "dark");
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });
  });

  afterEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("offers Light, Dark, and System options with visible focus ring and current theme indicator", async () => {
    render(
      <ThemeProvider storageKey="theme-test" defaultTheme="system">
        <ThemeToggle />
      </ThemeProvider>,
    );

    const trigger = screen.getByRole("button", { name: /toggle theme/i });
    expect(trigger).toHaveAttribute("aria-label", "Toggle theme (current: system)");
    expect(trigger.className).toContain("focus-visible:ring-2");

    trigger.focus();
    fireEvent.keyDown(trigger, { key: "ArrowDown" });

    const lightItem = await screen.findByRole("menuitemradio", { name: "Light" });
    const darkItem = screen.getByRole("menuitemradio", { name: "Dark" });
    const systemItem = screen.getByRole("menuitemradio", { name: "System" });

    expect(systemItem).toHaveAttribute("aria-checked", "true");
    expect(lightItem).toHaveAttribute("aria-checked", "false");
    expect(darkItem).toHaveAttribute("aria-checked", "false");

    fireEvent.click(darkItem);
    expect(localStorage.getItem("theme-test")).toBe("dark");
    expect(document.documentElement).toHaveClass("dark");
    expect(screen.getByRole("button", { name: /toggle theme/i })).toHaveAttribute(
      "aria-label",
      "Toggle theme (current: dark)",
    );
  });
});

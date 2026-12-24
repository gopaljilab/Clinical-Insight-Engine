import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ThemeToggle from "./ThemeToggle";
import { ThemeProvider } from "./ThemeProvider";

function renderToggle() {
  return render(
    <ThemeProvider storageKey="theme-test">
      <ThemeToggle />
    </ThemeProvider>
  );
}

describe("ThemeToggle", () => {
  let preference: EventTarget & { matches: boolean };

  beforeEach(() => {
    preference = Object.assign(new EventTarget(), { matches: false });
    vi.stubGlobal("matchMedia", () => preference);
  });

  afterEach(() => {
    localStorage.removeItem("theme-test");
    document.documentElement.classList.remove("light", "dark");
    vi.unstubAllGlobals();
  });

  it("switches in one click without opening a menu and remembers the choice", () => {
    const { unmount } = renderToggle();
    const button = screen.getByRole("button", { name: "Switch to dark mode" });
    expect(button).not.toHaveAttribute("aria-haspopup");
    expect(button.className).toContain("focus-visible:ring-2");
    fireEvent.click(button);
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(document.documentElement).toHaveClass("dark");
    expect(localStorage.getItem("theme-test")).toBe("dark");
    unmount();

    renderToggle();
    fireEvent.click(screen.getByRole("button", { name: "Switch to light mode" }));
    expect(document.documentElement).toHaveClass("light");
    expect(localStorage.getItem("theme-test")).toBe("light");
  });

  it("starts from a dark device preference and switches directly to light", () => {
    preference.matches = true;
    renderToggle();
    expect(document.documentElement).toHaveClass("dark");
    expect(localStorage.getItem("theme-test")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Switch to light mode" }));
    expect(document.documentElement).toHaveClass("light");
  });

  it("follows a saved system preference until the user chooses a mode", () => {
    localStorage.setItem("theme-test", "system");
    renderToggle();
    function setDeviceDark(matches: boolean) {
      preference.matches = matches;
      act(() => { preference.dispatchEvent(new Event("change")); });
    }
    setDeviceDark(true);
    expect(document.documentElement).toHaveClass("dark");
    fireEvent.click(screen.getByRole("button", { name: "Switch to light mode" }));
    setDeviceDark(false);
    setDeviceDark(true);
    expect(document.documentElement).toHaveClass("light");
    expect(screen.getByRole("button", { name: "Switch to dark mode" })).toBeInTheDocument();
  });
});

import { act, fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

describe("LandingIntro", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
    window.history.replaceState(null, "", "/");
  });

  it("waits for the overlay fade and stays dismissed on a return visit", async () => {
    const { default: LandingIntro } = await import("./LandingIntro");
    const { container, unmount } = render(<LandingIntro />);
    const overlay = container.firstElementChild!;
    expect(overlay).toHaveAttribute("aria-hidden", "true");
    // React listens for the prefixed event in jsdom without AnimationEvent.
    const end = "AnimationEvent" in window ? "animationend" : "webkitAnimationEnd";
    fireEvent(container.querySelector("path")!, new Event(end, { bubbles: true }));
    expect(overlay).toBeInTheDocument();
    fireEvent(overlay, new Event(end, { bubbles: true }));
    expect(container).toBeEmptyDOMElement();
    unmount();
    expect(render(<LandingIntro />).container).toBeEmptyDOMElement();
  });

  it("releases the page when the animation is interrupted", async () => {
    const { default: LandingIntro } = await import("./LandingIntro");
    vi.useFakeTimers();
    const { container } = render(<LandingIntro />);
    expect(container).not.toBeEmptyDOMElement();
    act(() => vi.advanceTimersByTime(2000));
    expect(container).toBeEmptyDOMElement();
  });

  it("skips motion for reduced-motion preferences and direct section links", async () => {
    const { default: LandingIntro } = await import("./LandingIntro");
    window.history.replaceState(null, "", "/#faq");
    expect(render(<LandingIntro />).container).toBeEmptyDOMElement();
    window.history.replaceState(null, "", "/");
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    expect(render(<LandingIntro />).container).toBeEmptyDOMElement();
  });

  it.each(["keydown", "scroll", "wheel", "focusin"])("dismisses on %s", async event => {
    const { default: LandingIntro } = await import("./LandingIntro");
    const { container } = render(<LandingIntro />);
    expect(container).not.toBeEmptyDOMElement();
    fireEvent(window, new Event(event));
    expect(container).toBeEmptyDOMElement();
  });
});

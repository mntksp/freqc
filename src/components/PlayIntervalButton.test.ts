import { describe, expect, test, vi } from "vitest";
import { render, screen } from "@testing-library/svelte";
import { userEvent } from "@testing-library/user-event";
import PlayIntervalButton from "./PlayIntervalButton.svelte";
import type { Waveform } from "../lib/audio.js";

function setup(
  overrides: Partial<{
    waveform: Waveform;
    onclick: () => void;
    playing: boolean;
    disabled: boolean;
  }> = {},
) {
  const onclick = vi.fn();
  const result = render(PlayIntervalButton, {
    waveform: "sine",
    onclick,
    playing: false,
    disabled: false,
    ...overrides,
  });
  return { onclick, ...result };
}

function getSvgPath(container: HTMLElement) {
  return container.querySelector("svg path")!.getAttribute("d");
}

describe("PlayIntervalButton", () => {
  test("renders a button labelled for single-tap play", () => {
    setup();
    expect(
      screen.getByRole("button", { name: /play interval/i }),
    ).toBeInTheDocument();
  });

  test("clicking fires onclick", async () => {
    const { onclick } = setup();
    const btn = screen.getByRole("button");
    await userEvent.click(btn);
    expect(onclick).toHaveBeenCalledTimes(1);
  });

  test("clicking multiple times fires onclick multiple times", async () => {
    const { onclick } = setup();
    const btn = screen.getByRole("button");
    await userEvent.click(btn);
    await userEvent.click(btn);
    expect(onclick).toHaveBeenCalledTimes(2);
  });

  test("playing=true adds the playing class", () => {
    setup({ playing: true });
    const btn = screen.getByRole("button");
    expect(btn).toHaveClass("playing");
  });

  test("playing=false does not have the playing class", () => {
    setup({ playing: false });
    const btn = screen.getByRole("button");
    expect(btn).not.toHaveClass("playing");
  });

  test("disabled=true makes the button disabled", () => {
    setup({ disabled: true });
    const btn = screen.getByRole("button");
    expect(btn).toBeDisabled();
  });

  test("defaults to sine waveform icon (quadratic bezier curves)", () => {
    const { container } = setup();
    expect(getSvgPath(container)).toMatch(/Q/);
  });

  test("each waveform renders a distinct SVG path", () => {
    const waveforms: Waveform[] = ["sine", "square", "sawtooth", "triangle"];
    const paths = waveforms.map((waveform) => {
      const { container, unmount } = setup({ waveform });
      const d = getSvgPath(container);
      unmount();
      return d;
    });
    expect(new Set(paths).size).toBe(4);
  });

  test("sine uses curves; square/sawtooth/triangle use only straight lines", () => {
    const { container: sc } = setup({ waveform: "sine" });
    expect(getSvgPath(sc)).toMatch(/Q/);

    for (const waveform of ["square", "sawtooth", "triangle"] as Waveform[]) {
      const { container, unmount } = setup({ waveform });
      expect(getSvgPath(container)).not.toMatch(/Q|C/);
      unmount();
    }
  });
});

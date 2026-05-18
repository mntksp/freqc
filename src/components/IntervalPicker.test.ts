import { describe, expect, test, vi } from "vitest";
import { render, screen } from "@testing-library/svelte";
import { userEvent } from "@testing-library/user-event";
import IntervalPicker from "./IntervalPicker.svelte";
import type { IntervalSemitone } from "../lib/intervals.js";

function setup(
  overrides: Partial<{
    value: IntervalSemitone | null;
    correctAnswer: IntervalSemitone | null;
    disabled: boolean;
  }> = {},
) {
  const onchange = vi.fn();
  const result = render(IntervalPicker, {
    value: null,
    correctAnswer: null,
    onchange,
    disabled: false,
    ...overrides,
  });
  return { onchange, ...result };
}

describe("IntervalPicker", () => {
  test("renders 12 buttons", () => {
    setup();
    expect(screen.getAllByRole("button")).toHaveLength(12);
  });

  test("each button shows its shortName", () => {
    setup();
    expect(screen.getByRole("button", { name: "min2" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "perf5" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Oct" })).toBeInTheDocument();
  });

  test("each button has title equal to its longName", () => {
    setup();
    expect(screen.getByRole("button", { name: "min2" })).toHaveAttribute(
      "title",
      "minor 2nd",
    );
    expect(screen.getByRole("button", { name: "perf5" })).toHaveAttribute(
      "title",
      "perfect 5th",
    );
    expect(screen.getByRole("button", { name: "Oct" })).toHaveAttribute(
      "title",
      "octave",
    );
  });

  test("selected button has aria-pressed=true, others false; no result classes", () => {
    setup({ value: 5, correctAnswer: null });
    const perf4 = screen.getByRole("button", { name: "perf4" });
    expect(perf4).toHaveAttribute("aria-pressed", "true");
    const others = screen
      .getAllByRole("button")
      .filter((b) => b.textContent?.trim() !== "perf4");
    for (const btn of others) {
      expect(btn).toHaveAttribute("aria-pressed", "false");
    }
    for (const btn of screen.getAllByRole("button")) {
      expect(btn).not.toHaveClass("result-correct");
      expect(btn).not.toHaveClass("result-incorrect");
    }
  });

  test("correct guess revealed: perf4 has result-correct, no result-incorrect, all disabled", () => {
    setup({ value: 5, correctAnswer: 5 });
    const perf4 = screen.getByRole("button", { name: "perf4" });
    expect(perf4).toHaveClass("result-correct");
    for (const btn of screen.getAllByRole("button")) {
      expect(btn).not.toHaveClass("result-incorrect");
      expect(btn).toBeDisabled();
    }
  });

  test("wrong guess revealed: wrong button has result-incorrect, correct has result-correct, all disabled", () => {
    setup({ value: 4, correctAnswer: 7 });
    const maj3 = screen.getByRole("button", { name: "maj3" });
    const perf5 = screen.getByRole("button", { name: "perf5" });
    expect(maj3).toHaveClass("result-incorrect");
    expect(perf5).toHaveClass("result-correct");
    for (const btn of screen.getAllByRole("button")) {
      expect(btn).toBeDisabled();
    }
  });

  test("clicking a button fires onchange with the correct semitone value", async () => {
    const user = userEvent.setup();
    const { onchange } = setup({ value: null, correctAnswer: null });
    await user.click(screen.getByRole("button", { name: "min3" }));
    expect(onchange).toHaveBeenCalledWith(3);
  });

  test("disabled=true disables all 12 buttons", () => {
    setup({ disabled: true });
    for (const btn of screen.getAllByRole("button")) {
      expect(btn).toBeDisabled();
    }
  });
});

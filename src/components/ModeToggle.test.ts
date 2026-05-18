import { describe, expect, test, vi } from "vitest";
import { render, screen } from "@testing-library/svelte";
import { userEvent } from "@testing-library/user-event";
import ModeToggle from "./ModeToggle.svelte";

type Mode = "frequency" | "interval";

function setup(
  overrides: Partial<{ value: Mode; disabled: boolean }> = {},
) {
  const onchange = vi.fn();
  const result = render(ModeToggle, {
    value: "frequency",
    onchange,
    disabled: false,
    ...overrides,
  });
  return { onchange, ...result };
}

describe("ModeToggle", () => {
  test("renders Freq and Interval buttons", () => {
    setup();
    expect(screen.getByRole("button", { name: "Freq" })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Interval" }),
    ).toBeInTheDocument();
  });

  test("value=frequency: Freq button has aria-pressed=true", () => {
    setup({ value: "frequency" });
    expect(screen.getByRole("button", { name: "Freq" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("button", { name: "Interval" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });

  test("value=interval: Interval button has aria-pressed=true", () => {
    setup({ value: "interval" });
    expect(screen.getByRole("button", { name: "Interval" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("button", { name: "Freq" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });

  test("clicking Freq fires onchange('frequency')", async () => {
    const user = userEvent.setup();
    const { onchange } = setup();
    await user.click(screen.getByRole("button", { name: "Freq" }));
    expect(onchange).toHaveBeenCalledWith("frequency");
  });

  test("clicking Interval fires onchange('interval')", async () => {
    const user = userEvent.setup();
    const { onchange } = setup();
    await user.click(screen.getByRole("button", { name: "Interval" }));
    expect(onchange).toHaveBeenCalledWith("interval");
  });

  test("disabled=true disables both buttons", () => {
    setup({ disabled: true });
    expect(screen.getByRole("button", { name: "Freq" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Interval" })).toBeDisabled();
  });
});

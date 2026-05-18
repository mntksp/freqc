import { describe, expect, test, vi } from "vitest";
import { render, screen } from "@testing-library/svelte";
import { fireEvent } from "@testing-library/dom";
import RangeSlider from "./RangeSlider.svelte";
import { sliderToHz, hzToSlider } from "../lib/frequency.js";

function setup(
  overrides: Partial<{
    lowHz: number;
    highHz: number;
    actualHz: number | null;
    disabled: boolean;
  }> = {},
) {
  const onchange = vi.fn();
  const props = {
    lowHz: sliderToHz(0.2),
    highHz: sliderToHz(0.8),
    actualHz: null as number | null,
    onchange,
    disabled: false,
    ...overrides,
  };
  const result = render(RangeSlider, props);
  return { onchange, props, ...result };
}

function thumbs(): { low: HTMLInputElement; high: HTMLInputElement } {
  const inputs = screen.getAllByRole("slider") as HTMLInputElement[];
  // Order matches DOM order: low rendered first, then high.
  return { low: inputs[0]!, high: inputs[1]! };
}

describe("RangeSlider", () => {
  test("renders two range inputs", () => {
    setup();
    expect(screen.getAllByRole("slider")).toHaveLength(2);
  });

  test("initial slider positions reflect lowHz / highHz via hzToSlider", () => {
    const lowHz = sliderToHz(0.3);
    const highHz = sliderToHz(0.7);
    setup({ lowHz, highHz });
    const { low, high } = thumbs();
    expect(Number(low.value)).toBe(Math.round(hzToSlider(lowHz) * 1000));
    expect(Number(high.value)).toBe(Math.round(hzToSlider(highHz) * 1000));
  });

  test("formatted Hz labels are displayed for both thumbs", () => {
    setup({ lowHz: 100, highHz: 2000 });
    expect(screen.getByText("100 Hz")).toBeInTheDocument();
    expect(screen.getByText("2 kHz")).toBeInTheDocument();
  });

  test("moving the low thumb fires onchange with new Hz values", async () => {
    const { onchange, props } = setup();
    const { low } = thumbs();
    await fireEvent.input(low, { target: { value: "400" } });
    expect(onchange).toHaveBeenCalledOnce();
    const [newLow, newHigh] = onchange.mock.calls[0]!;
    expect(newLow).toBeCloseTo(sliderToHz(0.4), 4);
    expect(newHigh).toBe(props.highHz);
  });

  test("moving the high thumb fires onchange with new Hz values", async () => {
    const { onchange, props } = setup();
    const { high } = thumbs();
    await fireEvent.input(high, { target: { value: "600" } });
    const [newLow, newHigh] = onchange.mock.calls[0]!;
    expect(newLow).toBe(props.lowHz);
    expect(newHigh).toBeCloseTo(sliderToHz(0.6), 4);
  });

  test("low thumb cannot cross above high", async () => {
    const { onchange, props } = setup({
      lowHz: sliderToHz(0.3),
      highHz: sliderToHz(0.5),
    });
    const { low } = thumbs();
    // Try to push low all the way to 1000 — should clamp just below high.
    await fireEvent.input(low, { target: { value: "1000" } });
    const [newLow] = onchange.mock.calls[0]!;
    expect(newLow).toBeLessThan(props.highHz);
  });

  test("high thumb cannot cross below low", async () => {
    const { onchange, props } = setup({
      lowHz: sliderToHz(0.5),
      highHz: sliderToHz(0.7),
    });
    const { high } = thumbs();
    await fireEvent.input(high, { target: { value: "0" } });
    const [, newHigh] = onchange.mock.calls[0]!;
    expect(newHigh).toBeGreaterThan(props.lowHz);
  });

  test("thumb gap is exactly 1 slider unit when low pushed to high at slider position 0.9", async () => {
    const lowHz = sliderToHz(0.9);
    const highHz = sliderToHz(0.99);
    const { onchange } = setup({ lowHz, highHz });
    const { low } = thumbs();
    // Push low all the way to 1000, should clamp to highSlider - 1
    await fireEvent.input(low, { target: { value: "1000" } });
    const [newLow] = onchange.mock.calls[0]!;
    expect(newLow).toBeLessThan(highHz);
    // Verify gap is exactly 1 slider unit
    const newLowSliderPos = Math.round(hzToSlider(newLow) * 1000);
    const highSliderPos = Math.round(hzToSlider(highHz) * 1000);
    expect(highSliderPos - newLowSliderPos).toBe(1);
  });

  test("thumb gap is exactly 1 slider unit when low pushed to high at slider position 0.01", async () => {
    const lowHz = sliderToHz(0.01);
    const highHz = sliderToHz(0.1);
    const { onchange } = setup({ lowHz, highHz });
    const { low } = thumbs();
    // Push low all the way to 1000, should clamp to highSlider - 1
    await fireEvent.input(low, { target: { value: "1000" } });
    const [newLow] = onchange.mock.calls[0]!;
    expect(newLow).toBeLessThan(highHz);
    // Verify gap is exactly 1 slider unit
    const newLowSliderPos = Math.round(hzToSlider(newLow) * 1000);
    const highSliderPos = Math.round(hzToSlider(highHz) * 1000);
    expect(highSliderPos - newLowSliderPos).toBe(1);
  });

  test("thumb gap is exactly 1 slider unit when high pushed to low", async () => {
    const highHz = sliderToHz(0.1);
    const lowHz = sliderToHz(0.01);
    const { onchange } = setup({ lowHz, highHz });
    const { high } = thumbs();
    await fireEvent.input(high, { target: { value: "0" } });
    const [, newHigh] = onchange.mock.calls[0]!;
    expect(newHigh).toBeGreaterThan(lowHz);
    // Verify gap is exactly 1 slider unit
    const lowSliderPos = Math.round(hzToSlider(lowHz) * 1000);
    const newHighSliderPos = Math.round(hzToSlider(newHigh) * 1000);
    expect(newHighSliderPos - lowSliderPos).toBe(1);
  });

  test("actual-frequency marker is hidden until actualHz is set", () => {
    const { rerender } = setup({ actualHz: null });
    expect(screen.queryByText(/440 Hz/)).not.toBeInTheDocument();

    rerender({
      lowHz: sliderToHz(0.2),
      highHz: sliderToHz(0.8),
      actualHz: 440,
      onchange: vi.fn(),
      disabled: false,
    });
    expect(screen.getByText("440 Hz")).toBeInTheDocument();
  });

  test("disabled=true disables both inputs", () => {
    setup({ disabled: true });
    const { low, high } = thumbs();
    expect(low).toBeDisabled();
    expect(high).toBeDisabled();
  });

  test("low thumb input with NaN value does not invoke onchange", () => {
    const { onchange } = setup();
    const { low } = thumbs();
    Object.defineProperty(low, "value", {
      value: "foo",
      writable: true,
      configurable: true,
    });
    fireEvent.input(low);
    expect(onchange).not.toHaveBeenCalled();
  });

  test("high thumb input with NaN value does not invoke onchange", () => {
    const { onchange } = setup();
    const { high } = thumbs();
    Object.defineProperty(high, "value", {
      value: "foo",
      writable: true,
      configurable: true,
    });
    fireEvent.input(high);
    expect(onchange).not.toHaveBeenCalled();
  });

  describe("dynamic z-index on pointerdown", () => {
    function getTrackContainer(container: HTMLElement) {
      return container.querySelector(".track-container") as HTMLElement;
    }

    function mockTrackRect(track: HTMLElement, width = 400) {
      vi.spyOn(track, "getBoundingClientRect").mockReturnValue({
        left: 0,
        top: 0,
        right: width,
        bottom: 0,
        width,
        height: 0,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      } as DOMRect);
    }

    test("pointerdown near low thumb raises low thumb z-index to 4", async () => {
      // lowHz at 20% (slider pos 200), highHz at 80% (slider pos 800)
      const { container } = setup({
        lowHz: sliderToHz(0.2),
        highHz: sliderToHz(0.8),
      });
      const track = getTrackContainer(container);
      mockTrackRect(track);

      // Click at 20% of 400px = clientX 80, near the low thumb
      await fireEvent.pointerDown(track, { clientX: 80, bubbles: true });

      expect(track.dataset.activeThumb).toBe("low");
    });

    test("pointerdown near high thumb raises high thumb z-index to 4", async () => {
      const { container } = setup({
        lowHz: sliderToHz(0.2),
        highHz: sliderToHz(0.8),
      });
      const track = getTrackContainer(container);
      mockTrackRect(track);

      // Click at 80% of 400px = clientX 320, near the high thumb
      await fireEvent.pointerDown(track, { clientX: 320, bubbles: true });

      expect(track.dataset.activeThumb).toBe("high");
    });

    test("pointerdown when disabled does not change active thumb", async () => {
      const { container } = setup({
        lowHz: sliderToHz(0.5),
        highHz: sliderToHz(0.5),
        disabled: true,
      });
      const track = getTrackContainer(container);
      mockTrackRect(track);

      // Click near low thumb — but disabled, so should stay on high default
      await fireEvent.pointerDown(track, { clientX: 200, bubbles: true });

      // Default activeThumb is 'high', so it should stay 'high'
      expect(track.dataset.activeThumb).toBe("high");
    });
  });
});

import { test, expect } from "@playwright/test";

test.describe("round flow", () => {
  test("idle → guessing → revealed → next round", async ({ page }) => {
    await page.goto("/");

    // Idle state: stats panel hidden, submit disabled.
    await expect(page.getByText("Rounds", { exact: false })).toHaveCount(0);
    const submit = page.getByRole("button", { name: "Submit" });
    await expect(submit).toBeDisabled();

    // Hold and release the play button → guessing state.
    const playBtn = page.getByRole("button", { name: /play tone \(hold\)/i });
    await playBtn.dispatchEvent("pointerdown", { pointerId: 1, button: 0 });
    await expect(playBtn).toHaveClass(/playing/);
    await playBtn.dispatchEvent("pointerup", { pointerId: 1, button: 0 });
    await expect(playBtn).not.toHaveClass(/playing/);

    // Submit still disabled until the slider is touched.
    await expect(submit).toBeDisabled();

    // Touch the slider via keyboard.
    const lowThumb = page.getByRole("slider").first();
    await lowThumb.focus();
    await page.keyboard.press("ArrowRight");
    await expect(submit).toBeEnabled();

    // Submit a guess → revealed state.
    await submit.click();
    await expect(page.getByText("Rounds")).toBeVisible();
    await expect(page.getByText("Within Range")).toBeVisible();
    await expect(page.getByText("Avg Error")).toBeVisible();

    // "Next round →" button replaces Submit.
    const nextRound = page.getByRole("button", { name: /next round/i });
    await expect(nextRound).toBeVisible();

    // Advance to next round → submit disabled again.
    await nextRound.click();
    await expect(page.getByRole("button", { name: "Submit" })).toBeDisabled();
  });

  test("play button icon changes to match selected waveform", async ({
    page,
  }) => {
    await page.goto("/");

    const playBtn = page.getByRole("button", { name: /play tone \(hold\)/i });
    const getPath = () => playBtn.locator("svg path").getAttribute("d");

    const sinePath = await getPath();

    await page.getByRole("button", { name: "Square" }).click();
    const squarePath = await getPath();
    expect(squarePath).not.toBe(sinePath);

    await page.getByRole("button", { name: "Saw" }).click();
    const sawPath = await getPath();
    expect(sawPath).not.toBe(sinePath);
    expect(sawPath).not.toBe(squarePath);

    await page.getByRole("button", { name: "Triangle" }).click();
    const trianglePath = await getPath();
    expect(trianglePath).not.toBe(sinePath);
    expect(trianglePath).not.toBe(squarePath);
    expect(trianglePath).not.toBe(sawPath);

    // Switching back restores the sine path
    await page.getByRole("button", { name: "Sine" }).click();
    expect(await getPath()).toBe(sinePath);
  });

  test("waveform picker reflects selection", async ({ page }) => {
    await page.goto("/");

    const sine = page.getByRole("button", { name: "Sine" });
    const square = page.getByRole("button", { name: "Square" });

    await expect(sine).toHaveAttribute("aria-pressed", "true");
    await square.click();
    await expect(square).toHaveAttribute("aria-pressed", "true");
    await expect(sine).toHaveAttribute("aria-pressed", "false");
  });

  test("stats panel counts rounds across multiple submissions", async ({
    page,
  }) => {
    await page.goto("/");

    const playBtn = page.getByRole("button", { name: /play tone \(hold\)/i });

    async function completeRound() {
      await playBtn.dispatchEvent("pointerdown", { pointerId: 1, button: 0 });
      await expect(playBtn).toHaveClass(/playing/);
      await playBtn.dispatchEvent("pointerup", { pointerId: 1, button: 0 });
      await expect(playBtn).not.toHaveClass(/playing/);
      const lowThumb = page.getByRole("slider").first();
      await lowThumb.focus();
      await page.keyboard.press("ArrowRight");
      await page.getByRole("button", { name: "Submit" }).click();
    }

    for (let i = 0; i < 3; i++) {
      await completeRound();
      await page.getByRole("button", { name: /next round/i }).click();
    }
    await completeRound();

    // Rounds counter animates to 4.
    await expect(page.getByText("4", { exact: true })).toBeVisible({
      timeout: 2000,
    });
  });
});

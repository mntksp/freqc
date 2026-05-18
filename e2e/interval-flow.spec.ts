import { test, expect } from "@playwright/test";

test.describe("interval mode round flow", () => {
  test("switch to interval mode", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Interval" }).click();
    await expect(
      page.getByRole("button", { name: /play interval/i }),
    ).toBeVisible();
  });

  test("full round: idle → play → pick → submit → revealed → next", async ({
    page,
  }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Interval" }).click();

    // Stats panel hidden initially
    await expect(page.getByText("Rounds")).toHaveCount(0);

    // Submit disabled before picking anything
    const submit = page.getByRole("button", { name: "Submit" });
    await expect(submit).toBeDisabled();

    // Interval picker disabled until play is clicked
    const firstPickerBtn = page.getByRole("button", { name: "min2" });
    await expect(firstPickerBtn).toBeDisabled();

    // Play the interval → picker becomes enabled
    await page.getByRole("button", { name: /play interval/i }).click();
    await expect(firstPickerBtn).toBeEnabled();

    // Submit still disabled until a pick is made
    await expect(submit).toBeDisabled();

    // Pick an interval
    await firstPickerBtn.click();
    await expect(firstPickerBtn).toHaveAttribute("aria-pressed", "true");

    // Submit now enabled
    await expect(submit).toBeEnabled();

    // Submit → revealed
    await submit.click();
    await expect(page.getByText("Rounds")).toBeVisible();
    await expect(page.getByText("Accuracy")).toBeVisible();
    await expect(page.getByText("Streak")).toBeVisible();

    // Reveal text contains Hz values and a direction word
    const revealText = page.locator(".reveal-text");
    await expect(revealText).toBeVisible();
    await expect(revealText).toContainText("Hz");
    await expect(revealText).toContainText(/ascending|descending/);

    // At least one button has result-correct class
    const correctBtn = page.locator(".btn.result-correct");
    await expect(correctBtn).toHaveCount(1);

    // "Next round →" replaces Submit
    const nextRound = page.getByRole("button", { name: /next round/i });
    await expect(nextRound).toBeVisible();

    // Advance to next round → picker and submit reset
    await nextRound.click();
    await expect(submit).toBeDisabled();
    await expect(page.locator(".reveal-text")).toHaveCount(0);
  });

  test("replay before submit is allowed", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Interval" }).click();

    const playBtn = page.getByRole("button", { name: /play interval/i });
    await playBtn.click();
    // Second click should not throw — just replays
    await playBtn.click();

    // Picker still enabled after replay
    await expect(page.getByRole("button", { name: "min2" })).toBeEnabled();
  });

  test("mode switch from Interval to Freq resets interval stats", async ({
    page,
  }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Interval" }).click();

    // Complete one round
    await page.getByRole("button", { name: /play interval/i }).click();
    await page.getByRole("button", { name: "min2" }).click();
    await page.getByRole("button", { name: "Submit" }).click();
    await expect(page.getByText("Rounds")).toBeVisible();

    // Switch to Freq mode
    await page.getByRole("button", { name: "Freq" }).click();
    await expect(page.getByText("Rounds")).toHaveCount(0);

    // Switch back to Interval → stats reset
    await page.getByRole("button", { name: "Interval" }).click();
    await expect(page.getByText("Rounds")).toHaveCount(0);
  });

  test("mode switch from Freq to Interval resets frequency stats", async ({
    page,
  }) => {
    await page.goto("/");

    // Complete one Frequency round
    const playBtn = page.getByRole("button", { name: /play tone \(hold\)/i });
    await playBtn.dispatchEvent("pointerdown", { pointerId: 1, button: 0 });
    await playBtn.dispatchEvent("pointerup", { pointerId: 1, button: 0 });
    const lowThumb = page.getByRole("slider").first();
    await lowThumb.focus();
    await page.keyboard.press("ArrowRight");
    await page.getByRole("button", { name: "Submit" }).click();
    await expect(page.getByText("Rounds")).toBeVisible();

    // Switch to Interval → Freq stats gone
    await page.getByRole("button", { name: "Interval" }).click();
    await expect(page.getByText("Rounds")).toHaveCount(0);

    // Switch back to Freq → Freq stats also reset (component unmounted)
    await page.getByRole("button", { name: "Freq" }).click();
    await expect(page.getByText("Rounds")).toHaveCount(0);
  });
});

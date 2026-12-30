import { expect, test } from "@playwright/test";

import { activities } from "@/data/activities";

test("Surprise me: accept, tick the steps, finish and see it in History", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Surprise me" }).click();

  const card = page.getByRole("article");
  const title = await card.getByRole("heading", { level: 2 }).innerText();
  await card.getByRole("button", { name: "Let's do it" }).click();
  await expect(card.getByText("In progress")).toBeVisible();

  const steps = card.getByRole("checkbox");
  const stepCount = await steps.count();
  expect(stepCount).toBeGreaterThanOrEqual(2);
  for (const step of await steps.all()) {
    await step.check();
  }
  await expect(
    card.getByText(`${stepCount} of ${stepCount} done`),
  ).toBeVisible();
  // Ticking everything must not finish the activity on its own.
  await expect(card.getByText("In progress")).toBeVisible();

  await card.getByRole("button", { name: "I did it" }).click();
  await expect(card.getByText("Nice! Your streak has started.")).toBeVisible();

  await page.getByRole("link", { name: "History" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("History");
  // Next.js keeps the previous page hidden in the DOM, so look inside History.
  await expect(
    page.getByRole("region", { name: "Today" }).getByText(title),
  ).toBeVisible();
  await expect(page.getByText("1 activity completed")).toBeVisible();
});

test("Help me pick: the suggestion fits the answers, and can be saved", async ({
  page,
}) => {
  await page.goto("/pick");
  await page.getByText("Lonely", { exact: true }).click();
  await page.getByText("15 min", { exact: true }).click();
  await page.getByRole("button", { name: "Pick for me" }).click();
  await expect(page).toHaveURL(/mood=lonely/);
  await expect(page).toHaveURL(/time=15/);

  const heading = page.getByRole("article").getByRole("heading", { level: 2 });
  await expect(heading).toBeFocused();
  const title = await heading.innerText();
  const activity = activities.find((item) => item.title === title);
  expect(activity?.moods).toContain("lonely");
  expect(activity?.minutes).toBeLessThanOrEqual(15);

  await page.getByRole("button", { name: "Save" }).click();
  await page.getByRole("link", { name: "Saved" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Saved");
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
});

test("keyboard only: skip the navigation and start an activity", async ({
  page,
}) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: "Skip to content" }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("main")).toBeFocused();

  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Surprise me" })).toBeFocused();
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Let's do it" }).press("Enter");
  await expect(page.getByRole("heading", { name: "Your steps" })).toBeFocused();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Space");
  await expect(page.getByRole("checkbox").first()).toBeChecked();

  // The skip link must reach the new page, not the hidden previous one.
  await page.getByRole("link", { name: "History" }).press("Enter");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("History");
  await page.getByRole("link", { name: "Skip to content" }).press("Enter");
  await expect(page.getByRole("main")).toBeFocused();
});

test("works offline after one visit", async ({ page, context }) => {
  await page.goto("/");
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await context.setOffline(true);

  for (const [path, heading] of [
    ["/pick", "Help me pick"],
    ["/saved", "Saved"],
    ["/history", "History"],
    ["/unwind", "Unwind"],
    ["/never-seen", "You're offline"],
  ]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading);
  }

  await page.goto("/");
  await page.getByRole("button", { name: "Surprise me" }).click();
  await expect(page.getByRole("button", { name: "Let's do it" })).toBeVisible();
});

test("the footer and background come back after leaving Unwind", async ({
  page,
}) => {
  const footer = page.getByRole("contentinfo");
  const background = page.locator(".aurora");

  await page.goto("/");
  await page.getByRole("link", { name: "Unwind" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Unwind");
  await expect(footer).toBeHidden();
  await expect(background).toBeHidden();

  await page.getByRole("link", { name: "Home" }).click();
  await expect(footer).toBeVisible();
  await expect(background).toBeVisible();

  await page.goBack();
  await expect(footer).toBeHidden();
  await page.goForward();
  await expect(footer).toBeVisible();

  // Opening Unwind directly hides them too.
  await page.goto("/unwind");
  await expect(footer).toBeHidden();
});

test("no page scrolls sideways", async ({ page }) => {
  for (const path of ["/", "/pick", "/saved", "/history", "/unwind"]) {
    await page.goto(path);
    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    );
    expect(overflow, path).toBeLessThanOrEqual(0);
  }
});

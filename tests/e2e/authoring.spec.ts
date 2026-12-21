import { expect, test, type Page } from "@playwright/test";
import type { Deck } from "../../src/storyboard/model";
import { PLAN_KEY } from "../../src/storyboard/storage";

const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
async function saved(page: Page): Promise<Deck> {
  await page.waitForFunction(
    () =>
      document.querySelector<HTMLElement>("#app")?.dataset.saving !== "true",
  );
  return page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key)!),
    PLAN_KEY,
  );
}
async function point(page: Page, x: number, y: number) {
  return page.locator(".drawing svg").evaluate(
    (el, { x, y }) => {
      const q = new DOMPoint(x, y).matrixTransform(
        (el as SVGSVGElement).getScreenCTM()!,
      );
      return { x: q.x, y: q.y };
    },
    { x, y },
  );
}

test("the moving example previews a real route and scrubbing keeps saved positions", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Try moving example" })
    .click();
  await expect(button(page, "Stop")).toBeVisible();
  const example = await saved(page);
  expect(example.slides[2]!.motion!.ids).toHaveLength(4);
  await button(page, "Stop").click();
  const slider = page.getByRole("slider", { name: "Movement progress" });
  const train = page.locator(".drawing .equipment:not(.ghost)").first();
  const end = await train.getAttribute("transform");
  await slider.focus();
  await slider.press("Home");
  const start = await train.getAttribute("transform");
  expect(start).not.toEqual(end);
  await slider.press("PageUp");
  expect(await train.getAttribute("transform")).not.toEqual(start);
  expect(await saved(page)).toEqual(example);
  await slider.press("End");
  await expect(train).toHaveAttribute("transform", end!);
  await button(page, "Present").click();
  await page.keyboard.press("Escape");
  await expect(page.locator(".step-list .current")).toContainText(
    "Take the siding",
  );
  await button(page, "Undo").click();
  expect((await saved(page)).tracks).toHaveLength(0);
  await page.getByLabel("Plan title").fill("Mine");
  await button(page, "Help").click();
  await expect(
    page.getByRole("dialog").getByText("Try moving example"),
  ).toHaveCount(0);
  await button(page, "Skip guide").click();
  expect((await saved(page)).title).toBe("Mine");
});

test("two off-grid clicks create a straight track and keyboard history respects typing", async ({
  page,
}) => {
  await page.goto("/");
  await button(page, "Draw tracks").click();
  for (const x of [107, 807]) {
    const p = await point(page, x, 367);
    await page.mouse.click(p.x, p.y);
  }
  const layout = await saved(page);
  expect(layout.tracks).toHaveLength(1);
  expect(layout.tracks[0]!.a.y).toEqual(layout.tracks[0]!.b.y);
  await page.keyboard.press("Control+z");
  expect((await saved(page)).tracks).toHaveLength(0);
  await page.keyboard.press("Control+Shift+z");
  expect((await saved(page)).tracks).toEqual(layout.tracks);
  await page.getByLabel("Step title").fill("North yard");
  await page.keyboard.press("Control+z");
  expect((await saved(page)).tracks).toEqual(layout.tracks);
});

test.describe("touch authoring", () => {
  test.use({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  test("build, move and replay a train with taps only", async ({ page }) => {
    await page.goto("/");
    const tap = (name: string) => button(page, name).tap();
    await tap("Skip guide");
    await tap("With siding");
    await tap("+ Next step");
    await tap("Add locomotive + 3 cars");
    await tap("+");
    const start = (await saved(page)).slides[1]!.units;
    expect(new Set(start.map((u) => u.x)).size).toBe(5);
    await tap("+ Next step");
    await tap("Select all");
    await tap("Set destination");
    const target = await point(page, 820, 320);
    await page.touchscreen.tap(target.x, target.y);
    const plan = await saved(page);
    expect(plan.slides[2]!.motion?.ids).toHaveLength(5);
    expect(plan.slides[2]!.units.every((u) => u.y === 320)).toBe(true);
    await expect(page.locator(".current")).toBeInViewport();
    await expect(button(page, "▶ Preview step")).toBeInViewport();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(390);
    await page.setViewportSize({ width: 320, height: 640 });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(320);
    await tap("▶ Preview step");
    await tap("Stop");
    await page.reload();
    await tap("Go to last step");
    await expect(page.locator(".drawing .motion-path")).toHaveCount(1);
    expect(await saved(page)).toEqual(plan);
  });
});

import { expect, test } from "@playwright/test";

test("Quick Start keeps every car on the turnout and inside the picture throughout the loop", async ({
  page,
}) => {
  await page.goto("/");
  const animation = page.locator(".tour-yard svg");
  for (const width of [1300, 375]) {
    await page.setViewportSize({ width, height: 740 });
    const stats = await animation.evaluate((el) => {
      const svg = el as SVGSVGElement;
      svg.pauseAnimations();
      const units = Array.from(svg.querySelectorAll<SVGGElement>("g")).filter(
        (g) => g.querySelector("rect"),
      );
      const pane = svg.getBoundingClientRect();
      let clipped = 0,
        maxError = 0,
        minGap = Infinity;
      const visited = new Set<number>();
      for (let n = 0; n <= 120; n++) {
        svg.setCurrentTime(n / 20);
        let previous = Infinity;
        units.forEach((unit, i) => {
          const bounds = unit.getBoundingClientRect();
          if (
            bounds.left < pane.left ||
            bounds.right > pane.right ||
            bounds.top < pane.top ||
            bounds.bottom > pane.bottom
          )
            clipped++;
          // Check the final rendered transform, including the rotation of each car.
          const matrix = svg
            .getScreenCTM()!
            .inverse()
            .multiply(unit.getScreenCTM()!);
          const { e: x, f: y } = matrix;
          const railY =
            x <= 145 ? 95 : x >= 202 ? 43 : 95 - ((x - 145) * 52) / 57;
          maxError = Math.max(maxError, Math.abs(y - railY));
          minGap = Math.min(minGap, previous - x);
          previous = x;
          if (x > 202 && Math.abs(y - 43) < 0.1) visited.add(i);
        });
      }
      return {
        cars: units.length,
        clipped,
        maxError,
        minGap,
        arrivals: visited.size,
      };
    });
    expect(stats.cars).toBe(4);
    expect(stats.clipped).toBe(0);
    expect(stats.maxError).toBeLessThan(0.1);
    expect(stats.minGap).toBeGreaterThan(20);
    expect(stats.arrivals).toBe(4);
  }
});

test("preview frames the complete movement and restores the editing view on stop or finish", async ({
  page,
}) => {
  await page.goto("/");
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await page.getByRole("dialog").getByText("Try moving example").click();
  await click("Stop");
  const canvas = page.locator(".drawing svg");
  for (let i = 0; i < 4; i++) await click("Zoom in");
  const edited = await canvas.getAttribute("viewBox");
  for (const stop of [true, false]) {
    await click("▶ Preview step");
    await expect(canvas).not.toHaveAttribute("viewBox", edited!, {
      timeout: 1200,
    });
    const visible = await canvas.evaluate((el) => {
      const rect = el.getBoundingClientRect(),
        svg = el as SVGSVGElement;
      return [128 - 24, 838 + 24].every((x) => {
        const p = new DOMPoint(x, 380).matrixTransform(svg.getScreenCTM()!);
        return p.x >= rect.left && p.x <= rect.right;
      });
    });
    expect(visible).toBe(true);
    if (stop) await click("Stop");
    await expect(canvas).toHaveAttribute("viewBox", edited!);
  }
});

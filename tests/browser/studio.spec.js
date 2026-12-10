import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("negative: choosing no size explains the problem and keeps the bag empty", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("button", { name: "Add to demo bag", exact: true })
    .click();
  await expect(page.locator("#size-error")).toBeVisible();
  await expect(page.locator("#size-error")).not.toBeEmpty();
  await expect(page.locator("#bag-count")).toHaveText("0");
});

test("positive: a shopper can choose sizes, add items, and empty the demo bag", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator('input[name="size"][value="M"]').check();
  await page
    .getByRole("button", { name: "Add to demo bag", exact: true })
    .click();
  await expect(page.locator("#bag-count")).toHaveText("1");
  await expect(page.locator("#bag-status")).toContainText("M");
  await page.locator('input[name="size"][value="L"]').check();
  await page
    .getByRole("button", { name: "Add to demo bag", exact: true })
    .click();
  await expect(page.locator("#bag-count")).toHaveText("2");
  await page
    .getByRole("button", { name: "Empty demo bag", exact: true })
    .click();
  await expect(page.locator("#bag-count")).toHaveText("0");
  await page.reload();
  await expect(page.locator("#bag-count")).toHaveText("0");
});

test("style guide samples navigate and change with the selected direction", async ({
  page,
}) => {
  await page.goto("/styleguide.html");
  await page.getByRole("link", { name: "Secondary action" }).click();
  await expect(page).toHaveURL(/#voice$/);
  await page.goto("/styleguide.html");
  await page.getByLabel("Keep it low-key").check();
  await expect(page.locator("#guide-style-result")).toContainText(
    "muted colors and an easy layer",
  );
});

test("shop confirmation fades before it is removed", async ({ page }) => {
  await page.clock.install();
  await page.goto("/");
  await page.locator('input[name="size"][value="M"]').check();
  await page
    .getByRole("button", { name: "Add to demo bag", exact: true })
    .click();
  const status = page.locator("#bag-status");
  await expect(status).toBeVisible();
  await page.clock.fastForward(4700);
  await expect(status).toHaveClass(/is-fading/);
  await page.clock.fastForward(800);
  await expect(status).toBeHidden();
});

test("bag quantity, subtotal, and demo receipt persist through reload", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator('input[name="size"][value="M"]').check();
  const add = page.getByRole("button", {
    name: "Add to demo bag",
    exact: true,
  });
  await add.click();
  await add.click();
  await expect(page.locator("#bag-count")).toHaveText("2");
  await expect(page.locator("#bag-total")).toHaveText("$56.00");
  await page.reload();
  await expect(page.locator("#bag-count")).toHaveText("2");
  await expect(page.locator("#bag-total")).toHaveText("$56.00");
  await page.getByRole("button", { name: "Place demo order" }).click();
  const receipt = page.locator("#bag-status");
  await expect(receipt).toContainText("Total: $56.00");
  const reference = (await receipt.textContent()).match(/FORM-[A-Z0-9]+/)?.[0];
  expect(reference).toBeTruthy();
  await page.reload();
  await expect(page.locator("#order-history")).toContainText(reference);
  await expect(page.locator("#order-history")).toContainText("$56.00");
});

test("first-visit storage notice can be dismissed accessibly", async ({
  page,
}) => {
  await page.goto("/");
  const notice = page.getByRole("region", {
    name: "Cookie and storage notice",
  });
  await expect(notice).toBeVisible();
  await expect(notice).toContainText("does not use tracking cookies");
  await notice.getByRole("button", { name: "Got it" }).click();
  await page.reload();
  await expect(notice).toBeHidden();
});

test("keyboard: the skip link reaches main and the size controls work without a mouse", async ({
  page,
}) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: /skip/i });
  await expect(skip).toBeFocused();
  await page.keyboard.press("Enter");
  // Focus a native radio, then use its real keyboard behavior and the next control.
  await page.locator('input[name="size"][value="S"]').focus();
  await page.keyboard.press("Space");
  await page.keyboard.press("ArrowRight");
  await expect(page.locator('input[name="size"][value="M"]')).toBeChecked();
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("button", { name: "Add to demo bag", exact: true }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("#bag-count")).toHaveText("1");
});

for (const route of ["/", "/styleguide.html", "/studio.html"]) {
  test(`page integrity and automated accessibility: ${route}`, async ({
    page,
  }) => {
    const failures = [];
    page.on("pageerror", (error) => failures.push(error.message));
    page.on("response", (response) => {
      if (
        response.url().startsWith("http://127.0.0.1:5174") &&
        response.status() >= 400
      ) {
        failures.push(`${response.status()} ${response.url()}`);
      }
    });
    await page.goto(route);
    await expect(page.getByRole("main")).toBeVisible();
    const brokenImages = await page
      .locator("img")
      .evaluateAll((images) =>
        images
          .filter((image) => !image.complete || image.naturalWidth === 0)
          .map((image) => image.src),
      );
    expect(brokenImages).toEqual([]);
    const links = await page
      .locator("a[href]")
      .evaluateAll((anchors) =>
        anchors.map((anchor) => anchor.getAttribute("href")),
      );
    for (const href of links) {
      if (href.startsWith("#")) {
        expect(
          await page.locator(`[id="${href.slice(1)}"]`).count(),
          href,
        ).toBeGreaterThan(0);
      } else if (!/^(https?:|mailto:)/.test(href)) {
        const response = await page.request.get(new URL(href, page.url()).href);
        expect(response.ok(), href).toBeTruthy();
      }
    }
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    expect(results.violations).toEqual([]);
    expect(failures).toEqual([]);
  });

  test(`narrow screen: readable page without horizontal overflow ${route}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(route);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBeTruthy();
    await expect(page.getByRole("main")).toBeVisible();
  });
}

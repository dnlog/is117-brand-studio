import { test, expect } from "@playwright/test";

const builds = [
  { name: "Build A", path: "/build-a.html" },
  { name: "Build B", path: "/build-b.html" },
];

for (const build of builds) {
  test(`${build.name}: reject missing size and invalid quantities`, async ({
    page,
  }) => {
    await page.goto(build.path);
    await page.getByLabel("Demo name").fill("Taylor Example");
    await page.getByLabel("Demo email").fill("demo@example.test");
    await page.getByRole("button", { name: /demo order/i }).click();
    await expect(page.locator("#form-error")).toContainText(
      "Choose a shirt size",
    );
    await expect(page.locator("#order-history")).toContainText(
      "No demo orders yet",
    );

    await page.getByLabel("Size").selectOption("M");
    await page.getByLabel("Quantity").fill("0");
    await page.getByRole("button", { name: /demo order/i }).click();
    await expect(page.locator("#form-error")).toContainText(
      "whole-number quantity",
    );

    await page.getByLabel("Quantity").fill("11");
    await page.getByRole("button", { name: /demo order/i }).click();
    await expect(page.locator("#form-error")).toContainText(
      "whole-number quantity",
    );
    await expect(page.locator("#order-history")).toContainText(
      "No demo orders yet",
    );
  });

  test(`${build.name}: calculate, save a demo order, and retain it after reload`, async ({
    page,
  }) => {
    await page.goto(build.path);
    await page.getByLabel("Size").selectOption("L");
    await page.getByLabel("Quantity").fill("3");
    await expect(page.locator("#order-total")).toHaveText("$84.00");
    await page.getByLabel("Demo name").fill("Taylor Example");
    await page.getByLabel("Demo email").fill("demo@example.test");
    await page.getByRole("button", { name: /demo order/i }).click();
    await expect(page.locator("#order-confirmation")).toContainText(
      "FORM-DEMO-",
    );
    await expect(page.locator("#order-confirmation")).toContainText("$84.00");
    const reference = (
      await page.locator("#order-confirmation").textContent()
    ).match(/FORM-DEMO-[A-Z0-9]+/)?.[0];
    expect(reference).toBeTruthy();
    await page.reload();
    await expect(page.locator("#order-history")).toContainText(reference);
    await expect(page.locator("#order-history")).toContainText("$84.00");
  });
}

test("the shared order history is visible after switching layouts", async ({
  page,
}) => {
  await page.goto("/build-a.html");
  await page.getByLabel("Size").selectOption("S");
  await page.getByLabel("Quantity").fill("1");
  await page.getByLabel("Demo name").fill("Taylor Example");
  await page.getByLabel("Demo email").fill("demo@example.test");
  await page.getByRole("button", { name: /demo order/i }).click();
  const reference = (
    await page.locator("#order-confirmation").textContent()
  ).match(/FORM-DEMO-[A-Z0-9]+/)?.[0];
  await page.goto("/build-b.html");
  await expect(page.locator("#order-history")).toContainText(reference);
  await expect(page.locator("#order-history")).toContainText("$28.00");
});

for (const build of builds) {
  test(`${build.name}: page integrity, mobile layout, and accessibility`, async ({
    page,
  }) => {
    const failures = [];
    page.on("pageerror", (error) => failures.push(error.message));
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(build.path);
    await expect(page.getByRole("main")).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBeTruthy();
    await expect(
      page.getByRole("heading", { name: "Demo order history" }),
    ).toBeVisible();
    expect(failures).toEqual([]);
  });
}

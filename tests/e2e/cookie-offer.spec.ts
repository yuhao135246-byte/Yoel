import { expect, test } from "@playwright/test";

const target = process.env.COOKIE_OFFER_TEST_URL;
const cartKey = "cadence-cart";
const coffee = { slug: "long-black", name: "澳黑", price: 16, quantity: 1 };
const cookie = {
  slug: "unit-07-floral-cookie", name: "花卉曲奇", price: 3.8, quantity: 2,
  selectedOptions: [{ groupKey: "flavor", groupLabel: "口味", value: "original", label: "原味" }]
};

test.beforeEach(({ page }) => page.emulateMedia({ reducedMotion: "reduce" }));
test.skip(!target, "Set COOKIE_OFFER_TEST_URL to a deployment where UNIT 07 is on sale.");

test("mixed pricing, full quota, and removing coffee", async ({ page }) => {
  await page.addInitScript(({ key, items }) => {
    if (!sessionStorage.getItem("test-seeded")) {
      localStorage.setItem(key, JSON.stringify(items));
      sessionStorage.setItem("test-seeded", "1");
    }
  }, { key: cartKey, items: [cookie, coffee] });
  await page.goto(`${target}/cart`);
  await expect(page.getByText("合计 ¥6.80")).toBeVisible();
  await page.getByRole("button", { name: "去结算" }).click();
  await expect(page).toHaveURL(/\/checkout$/);
  await page.goto(`${target}/cart`);
  const coffeeRow = page.getByRole("button", { name: "减少 澳黑 数量" });
  await coffeeRow.click();
  await expect(page.getByText("合计 ¥7.60")).toBeVisible();
  await expect(page.getByText(/咖啡搭配价 · 已省/)).toHaveCount(0);
});

test("one add even when clicked twice, and checkout gets the paired price", async ({ page }) => {
  await page.addInitScript(({ key, item }) => {
    if (!sessionStorage.getItem("test-seeded")) {
      localStorage.setItem(key, JSON.stringify([item]));
      sessionStorage.setItem("test-seeded", "1");
    }
  }, { key: cartKey, item: coffee });
  await page.goto(`${target}/cart`);
  await page.getByRole("button", { name: "去结算" }).click();
  await expect(page.getByRole("heading", { name: "加 ¥3，搭一片花卉曲奇" })).toBeVisible();
  await page.getByRole("region", { name: "加 ¥3，搭一片花卉曲奇" }).getByRole("combobox").selectOption("matcha");
  await page.getByRole("button", { name: "加购并继续结算" }).evaluate((button) => {
    const target = button as HTMLButtonElement;
    target.click();
    target.click();
  });
  await expect(page).toHaveURL(/\/checkout$/);
  await expect(page.getByText("合计 ¥3.00")).toBeVisible();
  const items = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? "[]"), cartKey);
  expect(items.filter((item: { slug: string }) => item.slug === cookie.slug)).toMatchObject([
    { quantity: 1, selectedOptions: [{ value: "matcha" }] }
  ]);
});

test("skip adds nothing and does not prompt again", async ({ page }) => {
  await page.addInitScript(({ key, item }) => {
    if (!sessionStorage.getItem("test-seeded")) {
      localStorage.setItem(key, JSON.stringify([item]));
      sessionStorage.setItem("test-seeded", "1");
    }
  }, { key: cartKey, item: coffee });
  await page.goto(`${target}/cart`);
  await page.getByRole("button", { name: "去结算" }).click();
  await page.getByRole("button", { name: "暂不需要，继续结算" }).click();
  await expect(page).toHaveURL(/\/checkout$/);
  expect(await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? "[]"), cartKey)).toHaveLength(1);
  await page.goto(`${target}/cart`);
  await page.getByRole("button", { name: "去结算" }).click();
  await expect(page).toHaveURL(/\/checkout$/);
});

import assert from "node:assert/strict";
import { test } from "node:test";
import { COOKIE_SLUG, quoteCart, calculateOrderTotal } from "../lib/order-pricing";

const catalog = [
  { slug: "long-black", price: 16, available: true },
  { slug: "fruit-lemon-tea", price: 16 },
  { slug: "sweet-pepper-chicken-wrap", price: 22 },
  { slug: COOKIE_SLUG, price: 3.8, available: true }
];
const coffee = { slug: "long-black", price: 1, quantity: 1 };
const cookie = (value: string, quantity = 1) => ({
  slug: COOKIE_SLUG, price: 0, quantity, selectedOptions: [{ groupKey: "flavor", value }]
});

test("one cup pairs one cookie even when cookies were added first", () => {
  for (const items of [[coffee, cookie("original", 2)], [cookie("original", 2), coffee]]) {
    const quote = quoteCart(items, catalog);
    assert.equal(quote.subtotalCents, 2280);
    assert.equal(calculateOrderTotal(quote.subtotalCents / 100), 24.8);
    assert.deepEqual(quote.lines[items.indexOf(coffee) === 0 ? 1 : 0], {
      listUnitCents: 380, pairedQuantity: 1, pairedUnitCents: 300, discountCents: 80, paidCents: 680
    });
  }
});

test("allocates across flavors in fixed priority, independent of cart order", () => {
  const items = [cookie("chocolate"), cookie("matcha"), cookie("original"), { ...coffee, quantity: 2 }];
  const quote = quoteCart(items, catalog);
  assert.deepEqual(quote.lines.map((line) => line.pairedQuantity), [0, 1, 1, 0]);
  assert.equal(quote.subtotalCents, 4180);
  assert.equal(quote.remainingOffers, 0);
});

test("recomputes after quantity changes or removing coffee; other categories do not qualify", () => {
  assert.equal(quoteCart([coffee], catalog).remainingOffers, 1);
  assert.equal(quoteCart([{ ...coffee, quantity: 3 }, cookie("matcha")], catalog).remainingOffers, 2);
  const quote = quoteCart([cookie("matcha", 2), ...catalog.slice(1, 3).map((p) => ({ ...p, quantity: 3 }))], catalog);
  assert.equal(quote.remainingOffers, 0);
  assert.equal(quote.lines[0].paidCents, 760);
  assert.equal(quote.lines[0].discountCents, 0);
});

test("does not offer an unavailable or repriced cookie", () => {
  for (const override of [{ available: false }, { price: 4 }]) {
    const products = catalog.map((p) => p.slug === COOKIE_SLUG ? { ...p, ...override } : p);
    const quote = quoteCart([coffee, cookie("original")], products);
    assert.equal(quote.remainingOffers, 0);
    assert.equal(quote.lines[1].discountCents, 0);
  }
});

test("premium cranberry almond retains its 50-cent surcharge before and after pairing", () => {
  const products = catalog.map((product) => product.slug === COOKIE_SLUG
    ? { ...product, optionGroups: [{ key: "flavor", label: "口味", options: [
      { value: "coffee", label: "咖啡味" },
      { value: "cranberry-almond", label: "蔓越莓杏仁", priceDeltaCents: 50 }
    ] }] } : product);
  const premium = cookie("cranberry-almond", 2);
  assert.equal(quoteCart([premium], products).subtotalCents, 860);
  const quote = quoteCart([premium, coffee], products);
  assert.deepEqual(quote.lines[0], { listUnitCents: 430, pairedQuantity: 1, pairedUnitCents: 350, discountCents: 80, paidCents: 780 });
  assert.equal(quoteCart([cookie("coffee"), coffee], products).lines[0].paidCents, 300);
  assert.equal(quoteCart([premium, cookie("coffee"), coffee], products).lines[0].pairedQuantity, 0);
  assert.equal(quoteCart([premium, cookie("coffee"), coffee], products).lines[1].pairedQuantity, 1);
});

test("Bekele Honey pour-over earns one cookie pairing per cup", () => {
  const product = { slug: "ethiopia-bekele-honey-pour-over", price: 29, available: true };
  const quote = quoteCart([{ ...product, quantity: 1 }, cookie("original", 2)], [...catalog, product]);
  assert.equal(quote.subtotalCents, 3580);
  assert.equal(quote.lines[1].pairedQuantity, 1);
});

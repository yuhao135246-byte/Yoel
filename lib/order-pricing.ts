import type { ProductOptionGroup } from "./data";

export const DELIVERY_FEE = 2;
export const COOKIE_SLUG = "unit-07-floral-cookie";
export const COOKIE_LIST_CENTS = 380;
export const COOKIE_PAIR_CENTS = 300;
export const COOKIE_PAIR_SAVING_CENTS = COOKIE_LIST_CENTS - COOKIE_PAIR_CENTS;
export const COOKIE_FLAVOR_KEY = "flavor";
export const COOKIE_PROMPT_KEY = "cadence-cookie-offer-dismissed";

const eligibleCoffee = new Set([
  "latte", "cappuccino", "mocha", "long-black", "magic", "melbourne-flat-white",
  "tanat-ombligon", "tanat-peach", "tanat-sidra", "bourbon", "guatemalasan01",
  "kenya-kangocho-iced-pour-over", "ethiopia-bekele-honey-pour-over",
  "the-naughty-dog-special-edition-cold-batch-brew"
]);
const flavorOrder = ["original", "matcha", "chocolate", "coffee", "cranberry-almond"];

type PricedItem = {
  price: number;
  quantity: number;
};

type CartPriceItem = PricedItem & {
  slug?: string;
  selectedOptions?: { groupKey: string; value: string }[];
};

export type PriceProduct = { slug: string; price: number; available?: boolean; optionGroups?: ProductOptionGroup[] };

export function getUnitPriceCents(product: PriceProduct, selectedOptions: CartPriceItem["selectedOptions"] = []) {
  const base = Math.round(product.price * 100);
  if (product.slug !== COOKIE_SLUG) return base;
  const flavor = selectedOptions.find((option) => option.groupKey === COOKIE_FLAVOR_KEY)?.value;
  const delta = product.optionGroups?.find((group) => group.key === COOKIE_FLAVOR_KEY)
    ?.options.find((option) => option.value === flavor)?.priceDeltaCents;
  return base + (typeof delta === "number" && Number.isSafeInteger(delta) && delta >= 0 ? delta : 0);
}

export type LinePricing = {
  listUnitCents: number;
  pairedQuantity: number;
  pairedUnitCents: number;
  discountCents: number;
  paidCents: number;
};

export function quoteCart(items: CartPriceItem[], products: PriceProduct[]) {
  const catalog = new Map(products.map((product) => [product.slug, product]));
  const count = (quantity: number) => Number.isSafeInteger(quantity) && quantity > 0 ? quantity : 0;
  const canonical = (slug = "") => slug === "stitch-cold-brew"
    ? "the-naughty-dog-special-edition-cold-batch-brew" : slug;
  const productFor = (slug?: string) => catalog.get(canonical(slug)) ?? catalog.get(slug ?? "");
  let remaining = items.reduce((sum, item) => {
    const product = productFor(item.slug);
    return product && product.available !== false && eligibleCoffee.has(canonical(item.slug))
      ? sum + count(item.quantity) : sum;
  }, 0);

  const flavorRank = (item: CartPriceItem) => {
    const rank = flavorOrder.indexOf(item.selectedOptions?.find((option) => option.groupKey === COOKIE_FLAVOR_KEY)?.value ?? "");
    return rank === -1 ? flavorOrder.length : rank;
  };
  const paired = new Map<number, number>();
  const cookie = catalog.get(COOKIE_SLUG);
  const offerActive = Boolean(cookie && cookie.available !== false && Math.round(cookie.price * 100) === COOKIE_LIST_CENTS);
  if (offerActive) {
    items.map((item, index) => ({ item, index }))
      .filter(({ item }) => item.slug === COOKIE_SLUG)
      .sort((a, b) => flavorRank(a.item) - flavorRank(b.item) || a.index - b.index)
      .forEach(({ item, index }) => {
        const qty = Math.min(remaining, count(item.quantity));
        paired.set(index, qty);
        remaining -= qty;
      });
  }

  const lines: LinePricing[] = items.map((item, index) => {
    const product = productFor(item.slug);
    const listUnitCents = product ? getUnitPriceCents(product, item.selectedOptions) : Math.round(item.price * 100);
    const pairedQuantity = paired.get(index) ?? 0;
    const discountCents = pairedQuantity * COOKIE_PAIR_SAVING_CENTS;
    return {
      listUnitCents,
      pairedQuantity,
      pairedUnitCents: pairedQuantity ? listUnitCents - COOKIE_PAIR_SAVING_CENTS : listUnitCents,
      discountCents,
      paidCents: listUnitCents * count(item.quantity) - discountCents
    };
  });

  return {
    lines,
    subtotalCents: lines.reduce((sum, line) => sum + line.paidCents, 0),
    remainingOffers: offerActive ? remaining : 0
  };
}

export const formatCents = (cents: number) => `¥${(cents / 100).toFixed(2)}`;

export function calculateSubtotal(items: PricedItem[]) {
  return items.reduce((sum, item) => sum + item.price * item.quantity, 0);
}

export function calculateDeliveryFee(subtotal: number) {
  return subtotal > 0 ? DELIVERY_FEE : 0;
}

export function calculateOrderTotal(subtotal: number) {
  return (Math.round(subtotal * 100) + Math.round(calculateDeliveryFee(subtotal) * 100)) / 100;
}

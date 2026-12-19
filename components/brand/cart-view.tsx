"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  calculateDeliveryFee,
  calculateOrderTotal,
  COOKIE_FLAVOR_KEY, COOKIE_PROMPT_KEY, COOKIE_SLUG, COOKIE_PAIR_SAVING_CENTS, getUnitPriceCents, formatCents, quoteCart
} from "@/lib/order-pricing";
import { notifyCartChanged } from "@/components/brand/floating-cart-button";
import { products, type Product } from "@/lib/data";
import { LinePrice } from "@/components/brand/line-price";

type CartItem = {
  slug: string;
  name: string;
  image?: string;
  price: number;
  quantity: number;
  selectedOptions?: {
    groupKey: string;
    groupLabel: string;
    value: string;
    label: string;
  }[];
};

export function CartView({ catalog }: { catalog: Product[] }) {
  const router = useRouter();
  const continuing = useRef(false);
  const offerHeading = useRef<HTMLHeadingElement>(null);
  const [offerOpen, setOfferOpen] = useState(false);
  const [flavor, setFlavor] = useState("");
  const [items, setItems] = useState<CartItem[]>([]);
  const [remainingStockMap, setRemainingStockMap] = useState<Record<string, number>>({});
  const [stockError, setStockError] = useState("");

  useEffect(() => {
    const raw = window.localStorage.getItem("cadence-cart");
    setItems(raw ? JSON.parse(raw) : []);
  }, []);

  useEffect(() => {
    let active = true;

    async function loadStock() {
      try {
        const response = await fetch("/api/inventory", { cache: "no-store" });
        const result = await response.json();

        if (!response.ok) {
          return;
        }

        if (!active || !Array.isArray(result.records)) {
          return;
        }

        const stockMap = Object.fromEntries(
          result.records.map((record: { productId: string; remainingStock: number }) => [
            record.productId,
            Number(record.remainingStock ?? 0)
          ])
        );

        setRemainingStockMap(stockMap);
      } catch {
        // Ignore stock load failure in cart; server-side validation still runs at checkout.
      }
    }

    void loadStock();

    return () => {
      active = false;
    };
  }, []);

  function persistItems(nextItems: CartItem[]) {
    setItems(nextItems);
    window.localStorage.setItem("cadence-cart", JSON.stringify(nextItems));
    notifyCartChanged();
    if (!nextItems.length) window.sessionStorage.removeItem(COOKIE_PROMPT_KEY);
  }

  function decreaseQuantity(indexToChange: number) {
    const nextItems = items.flatMap((item, index) => {
      if (index !== indexToChange) {
        return item;
      }

      if (item.quantity <= 1) {
        return [];
      }

      return {
        ...item,
        quantity: item.quantity - 1
      };
    });

    persistItems(nextItems);
  }

  function increaseQuantity(indexToChange: number) {
    const current = items[indexToChange];
    if (!current) {
      return;
    }

    const remaining = remainingStockMap[current.slug];

    const sameProductQuantity = items.reduce((sum, item) => item.slug === current.slug ? sum + item.quantity : sum, 0);
    if (Number.isFinite(remaining) && sameProductQuantity + 1 > remaining) {
      setStockError(`库存不足\n当前剩余：${remaining}`);
      return;
    }

    setStockError("");
    const nextItems = items.map((item, index) =>
      index === indexToChange
        ? {
            ...item,
            quantity: item.quantity + 1
          }
        : item
    );

    persistItems(nextItems);
  }

  function removeItem(indexToRemove: number) {
    persistItems(items.filter((_, index) => index !== indexToRemove));
  }

  const { lines, subtotalCents, remainingOffers } = useMemo(() => quoteCart(items, catalog), [items, catalog]);
  const subtotal = subtotalCents / 100;
  const deliveryFee = useMemo(() => calculateDeliveryFee(subtotal), [subtotal]);
  const total = useMemo(() => calculateOrderTotal(subtotal), [subtotal]);
  const productBySlug = useMemo(() => new Map(products.map((product) => [product.slug, product])), []);
  const cookie = catalog.find((product) => product.slug === COOKIE_SLUG);
  const flavorGroup = cookie?.optionGroups?.find((group) => group.key === COOKIE_FLAVOR_KEY);
  const selectedListCents = cookie ? getUnitPriceCents(cookie, [{ groupKey: COOKIE_FLAVOR_KEY, value: flavor }]) : 380;
  const selectedPairCents = selectedListCents - COOKIE_PAIR_SAVING_CENTS;
  const cookieQuantity = items.filter((item) => item.slug === COOKIE_SLUG).reduce((sum, item) => sum + item.quantity, 0);
  const cookieStock = remainingStockMap[COOKIE_SLUG];
  const canAdd = !Number.isFinite(cookieStock) || cookieQuantity < cookieStock;

  useEffect(() => {
    if (offerOpen) offerHeading.current?.focus();
  }, [offerOpen]);

  function continueCheckout(addCookie: boolean) {
    if (continuing.current) return;
    if (addCookie) {
      const option = flavorGroup?.options.find((entry) => entry.value === flavor);
      if (!cookie || !flavorGroup || !option || !remainingOffers || !canAdd) return;
      continuing.current = true;
      const selection = { groupKey: flavorGroup.key, groupLabel: flavorGroup.label, value: option.value, label: option.label };
      const index = items.findIndex((item) => item.slug === COOKIE_SLUG && item.selectedOptions?.some((entry) => entry.groupKey === selection.groupKey && entry.value === selection.value));
      persistItems(index < 0
        ? [...items, { slug: cookie.slug, name: cookie.name, image: cookie.image, price: selectedListCents / 100, quantity: 1, selectedOptions: [selection] }]
        : items.map((item, i) => i === index ? { ...item, quantity: item.quantity + 1 } : item));
    }
    continuing.current = true;
    router.push("/checkout");
  }

  function startCheckout() {
    if (remainingOffers > 0 && flavorGroup?.options.length && canAdd && !window.sessionStorage.getItem(COOKIE_PROMPT_KEY)) {
      window.sessionStorage.setItem(COOKIE_PROMPT_KEY, "1");
      setOfferOpen(true);
    } else {
      continueCheckout(false);
    }
  }

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 md:px-8 md:py-12">
      <p className="font-mono text-xs uppercase tracking-[0.2em] text-warm">购物车</p>
      <h1 className="mt-4 text-5xl leading-none md:mt-6 md:text-7xl">确认订单</h1>
      <div className="mt-8 grid gap-3 md:mt-10 md:gap-4">
        {items.length === 0 ? (
          <p className="text-sm text-graphite">购物车为空。</p>
        ) : (
          items.map((item, index) => (
            <div key={`${item.slug}-${index}`} className="grid gap-3 border-t border-ink/15 py-4 text-base md:grid-cols-[auto_1fr_auto_0.35fr] md:items-center md:gap-4 md:py-5">
              <div className="relative h-20 w-24 overflow-hidden border border-ink/10 bg-bone md:h-20 md:w-28">
                <Image
                  src={item.image ?? productBySlug.get(item.slug)?.image ?? "/assets/Latte.png"}
                  alt={item.name}
                  fill
                  sizes="112px"
                  unoptimized={item.slug === COOKIE_SLUG}
                  className="object-cover"
                />
              </div>
              <div className="grid gap-1">
                <p>{item.name}</p>
                {item.selectedOptions?.map((option) => (
                  <p key={`${item.slug}-${index}-${option.groupKey}`} className="text-sm text-graphite">
                    {option.groupLabel}：{option.label}
                  </p>
                ))}
                {(productBySlug.get(item.slug)?.inventoryItems ?? []).map((included, includedIndex) => {
                  const includedProduct = productBySlug.get(included.slug);
                  if (!includedProduct) {
                    return null;
                  }

                  return (
                    <p key={`${item.slug}-${index}-included-${includedIndex}`} className="text-sm text-graphite">
                      {includedProduct.name} x {included.quantity * item.quantity}
                    </p>
                  );
                })}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  aria-label={`减少 ${item.name} 数量`}
                  onClick={() => decreaseQuantity(index)}
                  className="flex h-10 w-10 items-center justify-center border border-ink/20 text-lg"
                >
                  -
                </button>
                <span className="min-w-12 text-center font-mono">x {item.quantity}</span>
                <button
                  type="button"
                  aria-label={`增加 ${item.name} 数量`}
                  onClick={() => increaseQuantity(index)}
                  className="flex h-10 w-10 items-center justify-center border border-ink/20 text-lg"
                >
                  +
                </button>
                <button type="button" onClick={() => removeItem(index)} className="ml-0 border border-ink/20 px-3 py-2 text-xs uppercase tracking-[0.16em] text-graphite md:ml-2">
                  删除
                </button>
              </div>
              <LinePrice pricing={lines[index]} quantity={item.quantity} />
            </div>
          ))
        )}
      </div>
      {stockError ? <p className="mt-3 text-sm text-red-600 whitespace-pre-line">{stockError}</p> : null}
      <div className="mt-6 grid gap-2 border-t border-ink/15 pt-4 text-base md:mt-8 md:gap-3 md:pt-5 md:text-sm">
        <div className="flex items-center justify-between">
          <span>商品金额</span>
          <span className="font-mono">RMB {subtotal}</span>
        </div>
        <div className="flex items-center justify-between">
          <span>配送费</span>
          <span className="font-mono">RMB {deliveryFee}</span>
        </div>
        <div className="flex items-center justify-between text-lg md:text-base">
          <span>订单总额</span>
          <span className="font-mono">RMB {total}</span>
        </div>
      </div>
      <div className="mt-6 flex items-center justify-end">
        <button
          type="button"
          disabled={!items.length || offerOpen}
          onClick={startCheckout}
          className="w-full border border-ink bg-ink px-4 py-3 text-sm uppercase tracking-[0.18em] text-paper md:w-auto md:px-5 md:py-4"
        >
          去结算
        </button>
      </div>
      {offerOpen ? (
        <section className="mt-4 grid gap-3 border-t border-ink/15 py-4" aria-labelledby="cookie-offer-title">
          <h2 id="cookie-offer-title" ref={offerHeading} tabIndex={-1} className="text-xl">加 {selectedPairCents === 300 ? "¥3" : formatCents(selectedPairCents)}，搭一片花卉曲奇</h2>
          <p className="text-sm text-graphite">原价 {formatCents(selectedListCents)}，口味可选，花型随机。</p>
          <label className="grid max-w-xs gap-2 text-sm">
            口味
            <select value={flavor} onChange={(event) => setFlavor(event.target.value)} className="min-h-11 border border-ink/20 bg-paper px-3">
              <option value="">请选择口味</option>
              {cookie && flavorGroup?.options.map((option) => <option key={option.value} value={option.value}>{option.label} · {formatCents(getUnitPriceCents(cookie, [{ groupKey: COOKIE_FLAVOR_KEY, value: option.value }]) - COOKIE_PAIR_SAVING_CENTS)}</option>)}
            </select>
          </label>
          <div className="flex flex-wrap gap-3">
            <button type="button" disabled={!flavor || !remainingOffers || !canAdd} onClick={() => continueCheckout(true)} className="min-h-11 bg-ink px-4 text-sm text-paper disabled:opacity-50">加购并继续结算</button>
            <button type="button" onClick={() => continueCheckout(false)} className="min-h-11 border border-ink/20 px-4 text-sm">暂不需要，继续结算</button>
          </div>
        </section>
      ) : null}
    </section>
  );
}

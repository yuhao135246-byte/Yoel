"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { Product } from "@/lib/data";
import { COOKIE_SLUG, getUnitPriceCents, formatCents } from "@/lib/order-pricing";

type ProductCardProps = {
  product: Product;
  priority?: boolean;
  remainingStock?: number;
};

export function ProductCard({ product, priority = false, remainingStock }: ProductCardProps) {
  const isFood = product.category === "FOOD";
  const comingSoon = isFood && product.available === false && product.availability === "即将推出";
  const title = isFood && product.layer ? `${product.layer} — ${product.name}` : product.name;
  const currency = product.currency ?? "RMB";
  const stockLabel =
    typeof remainingStock === "number"
      ? remainingStock <= 0
        ? "售罄"
        : `仅剩 ${remainingStock}`
      : product.available === false
        ? "售罄"
      : null;

  const initialOptionValues = useMemo(
    () => Object.fromEntries((product.optionGroups ?? []).map((group) => [group.key, group.options[0]?.value ?? ""])),
    [product.optionGroups]
  );

  const [selectedValues, setSelectedValues] = useState<Record<string, string>>(initialOptionValues);
  const priceLabel = isFood && product.slug === COOKIE_SLUG
    ? formatCents(getUnitPriceCents(product, Object.entries(selectedValues).map(([groupKey, value]) => ({ groupKey, value }))))
    : /^[¥$€£]$/.test(currency) ? `${currency}${product.price}` : `${currency} ${product.price}`;

  useEffect(() => {
    const listener = (event: Event) => {
      const detail = (event as CustomEvent<{ slug?: string; values?: Record<string, string> }>).detail;
      if (!detail || detail.slug !== product.slug) {
        return;
      }
      setSelectedValues(detail.values ?? initialOptionValues);
    };

    window.addEventListener("product-option-change", listener as EventListener);
    return () => {
      window.removeEventListener("product-option-change", listener as EventListener);
    };
  }, [initialOptionValues, product.slug]);

  const selectedImage = useMemo(() => {
    for (const group of product.optionGroups ?? []) {
      const optionValue = selectedValues[group.key];
      if (!optionValue) {
        continue;
      }
      const option = group.options.find((item) => item.value === optionValue);
      if (option?.image) {
        return option.image;
      }
    }
    return product.image;
  }, [product.image, product.optionGroups, selectedValues]);

  const visibleDetails = useMemo(
    () =>
      (product.details ?? [])
        .map((detail) => {
          const trimmed = detail.trim();
          if (!trimmed) {
            return null;
          }

          if (/\/assets\//i.test(trimmed)) {
            const labelMatch = trimmed.match(/^(.*?)(?:[:：]\s*)?(?:\/assets\/[^\s,;]+)$/i);
            return labelMatch && labelMatch[1]?.trim() ? labelMatch[1].trim() : null;
          }

          return trimmed;
        })
        .filter((detail): detail is string => Boolean(detail)),
    [product.details]
  );

  return (
    <article className="grid gap-4 border-t border-ink/15 pt-4 md:gap-5 md:pt-5">
      {comingSoon ? (
        <figure>
          <Image src={selectedImage} alt={title} width={1508} height={1043} unoptimized
            className="block h-auto w-full" />
          <figcaption className="mt-2 text-xs text-graphite">设计效果图</figcaption>
        </figure>
      ) : (
        <Link href={product.category === "OBJECT" ? "/objects" : "/coffee"} className="block overflow-hidden bg-bone">
          <Image
            src={selectedImage}
            alt={product.name}
            width={1200}
            height={900}
            priority={priority}
            unoptimized={product.slug === COOKIE_SLUG}
            className="aspect-[16/10] w-full object-cover md:aspect-[4/3]"
          />
        </Link>
      )}
      <div className="grid gap-2 md:gap-3">
        <div className="flex items-start justify-between gap-3 md:gap-4">
          <div>
            {!isFood ? <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-warm">{product.layer}</p> : null}
            <h3 className="mt-1 text-2xl md:mt-2">{title}</h3>
            {typeof product.score === "number" ? <p className="mt-1 text-sm text-graphite">{product.score} 分</p> : null}
            {product.subtitle ? <p className="mt-1 text-sm text-graphite">{product.subtitle}</p> : null}
          </div>
          {comingSoon ? (
            <span className="shrink-0 bg-[#f9cd35] px-2 py-1 text-xs text-ink">即将推出</span>
          ) : !isFood || product.price > 0 ? <p className="font-mono text-sm">{priceLabel}</p> : null}
        </div>
        <p className={isFood ? "whitespace-pre-line text-base leading-7 text-graphite" : "text-base leading-6 text-graphite"}>{product.description}</p>
        <div className={isFood ? "grid gap-2 text-sm text-graphite" : "grid gap-0.5 text-sm text-graphite"}>
          {visibleDetails.map((detail) => (
            <p key={detail}>{isFood ? detail : `• ${detail}`}</p>
          ))}
        </div>
        {!comingSoon ? <p className="text-xs uppercase tracking-[0.18em] text-graphite">{product.availability}</p> : null}
        {!comingSoon && stockLabel ? <p className="font-mono text-xs uppercase tracking-[0.16em] text-warm">{stockLabel}</p> : null}
      </div>
    </article>
  );
}

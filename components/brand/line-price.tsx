import { COOKIE_SLUG, formatCents, type LinePricing } from "@/lib/order-pricing";

export function LinePrice({ pricing, quantity }: { pricing: LinePricing; quantity: number }) {
  const fullQuantity = quantity - pricing.pairedQuantity;
  return (
    <div className="space-y-1 text-sm text-graphite">
      {pricing.pairedQuantity > 0 ? (
        <>
          <p><s>{formatCents(pricing.listUnitCents)}</s>{" "}<strong>{formatCents(pricing.pairedUnitCents)}</strong> × {pricing.pairedQuantity}</p>
          {fullQuantity > 0 ? <p>{formatCents(pricing.listUnitCents)} × {fullQuantity}（原价）</p> : null}
          <p>咖啡搭配价 · 已省 {formatCents(pricing.discountCents)}</p>
        </>
      ) : <p>{formatCents(pricing.listUnitCents)} × {quantity}</p>}
      <p className="font-mono text-ink">合计 {formatCents(pricing.paidCents)}</p>
    </div>
  );
}

type StoredLine = {
  slug?: string;
  name: string;
  quantity: number;
  selectedOptions?: { label: string }[];
  pricing?: LinePricing;
};

export function SavedOrderLines({ items }: { items: StoredLine[] }) {
  const cookies = items.filter((item) => item.slug === COOKIE_SLUG && item.pricing);
  if (!cookies.length) return null;
  return (
    <ul className="grid gap-3 border-t border-ink/15 pt-3">
      {cookies.map((item, index) => (
        <li key={index}>
          <p>{item.name} × {item.quantity}{item.selectedOptions?.length ? ` · ${item.selectedOptions.map((option) => option.label).join(" / ")}` : ""}</p>
          {item.pricing ? <LinePrice pricing={item.pricing} quantity={item.quantity} /> : null}
        </li>
      ))}
    </ul>
  );
}

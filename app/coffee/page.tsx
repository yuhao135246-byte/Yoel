import { AddToCartButton } from "@/components/brand/add-to-cart-button";
import { OrderPanel } from "@/components/brand/order-panel";
import { ProductCard } from "@/components/brand/product-card";
import { getDefaultBookingDate } from "@/lib/delivery";
import { ensureInventoryForNextDays, getInventoryByDate, getInventoryByDateReadonly } from "@/lib/inventory";
import { getActiveCatalogProducts } from "@/lib/product-catalog";
import { supabase, supabaseAdmin } from "@/lib/supabase";

export const dynamic = "force-dynamic";
export const revalidate = 0;

async function loadStockMap() {
  const deliveryDate = getDefaultBookingDate();

  if (!supabaseAdmin) {
    if (supabase) {
      try {
        const records = await getInventoryByDateReadonly(supabase, deliveryDate);
        return {
          deliveryDate,
          map: new Map(records.map((item) => [item.productId, item.remainingStock]))
        };
      } catch {
        return {
          deliveryDate,
          map: new Map<string, number>()
        };
      }
    }

    return {
      deliveryDate,
      map: new Map<string, number>()
    };
  }

  try {
    await ensureInventoryForNextDays(supabaseAdmin, 2);
    const records = await getInventoryByDate(supabaseAdmin, deliveryDate);
    return {
      deliveryDate,
      map: new Map(records.map((item) => [item.productId, item.remainingStock]))
    };
  } catch {
    if (supabase) {
      try {
        const records = await getInventoryByDateReadonly(supabase, deliveryDate);
        return {
          deliveryDate,
          map: new Map(records.map((item) => [item.productId, item.remainingStock]))
        };
      } catch {
        return {
          deliveryDate,
          map: new Map<string, number>()
        };
      }
    }

    return {
      deliveryDate,
      map: new Map<string, number>()
    };
  }
}

export default async function CoffeePage() {
  let products: Awaited<ReturnType<typeof getActiveCatalogProducts>> = [];
  let catalogUnavailable = false;

  try {
    products = await getActiveCatalogProducts();
  } catch (error) {
    catalogUnavailable = true;
    console.error("[coffee-page] Product catalog unavailable", error instanceof Error ? error.message : "Unknown catalog error");
  }

  const coffee = products.filter((product) => product.category === "COFFEE" || product.category === "POUR_OVER" || product.category === "SANDWICH");
  const food = products.filter((product) => product.category === "FOOD");
  const unit07 = food.find((product) => product.slug === "unit-07-floral-cookie");
  const otherFood = food.filter((product) => product !== unit07);
  const stock = await loadStockMap();

  function renderFood(product: (typeof food)[number], priority = false) {
    const remainingStock = stock.map.get(product.slug);
    return (
      <div key={product.slug} className="grid gap-5">
        <ProductCard product={product} remainingStock={remainingStock} priority={priority} />
        {product.available ? (
          <AddToCartButton product={product} remainingStock={remainingStock} deliveryDate={stock.deliveryDate} />
        ) : null}
      </div>
    );
  }

  return (
    <main className="bg-paper text-ink">
      <section className="mx-auto max-w-7xl px-4 py-8 md:px-8 md:py-16">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-warm">本周菜单</p>
        <h1 className="mt-4 max-w-4xl text-6xl leading-none md:mt-6 md:text-8xl">本周菜单</h1>
        <p className="mt-4 max-w-2xl text-base leading-7 text-graphite md:mt-8">
          以冷萃为核心，记录不同产地、处理法与发酵实验带来的风味变化。
        </p>
      </section>
      {catalogUnavailable ? (
        <section className="mx-auto max-w-7xl px-4 pb-10 md:px-8 md:pb-14">
          <div className="border border-ink/15 px-5 py-8 text-center md:px-8">
            <p className="text-lg">商品目录暂时无法加载，请稍后刷新页面。</p>
          </div>
        </section>
      ) : null}
      {unit07 ? (
        <section aria-label={unit07.name} className="mx-auto grid max-w-7xl gap-6 px-4 pb-10 md:grid-cols-2 md:px-8 md:pb-14">
          {renderFood(unit07, true)}
        </section>
      ) : null}
      <section className="mx-auto grid max-w-7xl gap-6 px-4 pb-10 md:grid-cols-2 md:px-8 md:pb-14">
        {coffee.map((product, index) => (
          <div key={product.slug} className="grid gap-5">
            <ProductCard
              product={product}
              priority={!unit07 && index === 0}
              remainingStock={stock.map.get(product.slug)}
            />
            <AddToCartButton
              product={product}
              remainingStock={stock.map.get(product.slug)}
              deliveryDate={stock.deliveryDate}
            />
          </div>
        ))}
      </section>
      {otherFood.length > 0 ? (
        <section aria-label="食品" className="mx-auto max-w-7xl px-4 pb-10 md:px-8 md:pb-14">
          <div className="grid gap-6 md:grid-cols-2">
            {otherFood.map((product) => renderFood(product))}
          </div>
        </section>
      ) : null}
      {coffee.length > 0 ? <OrderPanel products={coffee} /> : null}
    </main>
  );
}

import { CartView } from "@/components/brand/cart-view";
import { getActiveCatalogProducts } from "@/lib/product-catalog";

export const dynamic = "force-dynamic";

export default async function CartPage() {
  const catalog = await getActiveCatalogProducts().catch(() => []);
  return (
    <main className="min-h-screen bg-paper text-ink">
      <CartView catalog={catalog} />
    </main>
  );
}

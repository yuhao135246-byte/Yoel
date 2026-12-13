import { CheckoutForm } from "@/components/brand/checkout-form";
import { getActiveCatalogProducts } from "@/lib/product-catalog";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function CheckoutPage() {
  const catalog = await getActiveCatalogProducts().catch(() => []);
  return (
    <main className="min-h-screen bg-paper text-ink">
      <CheckoutForm catalog={catalog} />
    </main>
  );
}

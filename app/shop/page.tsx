import { CatalogBrowse } from "@/components/CatalogBrowse";
import Navbar from "@/components/Navbar";
import { PaymentSuccessHandler } from "@/components/PaymentSuccessHandler";
import { getShopCatalog } from "@/lib/shop-data";

export const dynamic = "force-dynamic";

export default async function ShopPage() {
  const { categories, totalProducts } = await getShopCatalog();

  return (
    <main className="min-h-screen bg-page">
      <Navbar />
      <PaymentSuccessHandler />
      <CatalogBrowse
        categories={categories}
        totalProducts={totalProducts}
        title="Space for the work only you can make"
        subtitle="Materials chosen with care—so you can lose yourself in color, texture, and ideas. Wander by medium, linger where it feels right, and collect what belongs in your practice."
        leadSpacing="belowNav"
      />
    </main>
  );
}

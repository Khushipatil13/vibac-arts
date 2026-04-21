import { CatalogBrowse } from "@/components/CatalogBrowse";
import { HomeStorySections } from "@/components/HomeStorySections";
import HeroCanvas from "@/components/HeroCanvas";
import Navbar from "@/components/Navbar";
import { pickCommunityMosaicImages, pickInspirationProducts } from "@/lib/home-story-data";
import { getShopCatalog } from "@/lib/shop-data";

export const dynamic = "force-dynamic";

const sections = [
  {
    title: "Signature Pigments",
    body: "Our studio-grade colors are crafted for artists who demand rich tone, fluid blendability, and long-lasting brilliance."
  },
  {
    title: "Made For Motion",
    body: "From muralists to digital creators, Vibac Arts materials are engineered to keep up with expressive, high-energy workflows."
  },
  {
    title: "Shop The Collection",
    body: "Explore curated paint sets, limited drops, and creator tools designed to turn inspiration into finished pieces."
  }
];

export default async function HomePage() {
  const { categories, totalProducts } = await getShopCatalog();
  const inspirationPicks = pickInspirationProducts(categories, 6);
  const communityImages = pickCommunityMosaicImages(categories, 9);

  return (
    <main className="min-h-screen bg-page text-black">
      <Navbar />
      <HeroCanvas />

      <div id="browse">
        <CatalogBrowse
          categories={categories}
          totalProducts={totalProducts}
          title="Browse by category"
          subtitle="Choose a category to see every product. Add items to your cart as you go."
          leadSpacing="default"
        />
      </div>

      <HomeStorySections
        inspirationPicks={inspirationPicks}
        communityImages={communityImages}
      />

      <section className="relative z-20 bg-page">
        {sections.map((section) => (
          <article
            key={section.title}
            className="mx-auto flex min-h-screen w-full max-w-6xl flex-col justify-center border-b border-black/10 px-6 py-20 sm:px-10"
          >
            <p className="mb-6 text-xs font-semibold uppercase tracking-[0.32em] text-black/45">
              Vibac Arts
            </p>
            <h3 className="max-w-4xl text-4xl font-black uppercase leading-[0.95] sm:text-6xl md:text-7xl">
              {section.title}
            </h3>
            <p className="mt-8 max-w-2xl text-lg leading-relaxed text-black/75 sm:text-xl">
              {section.body}
            </p>
          </article>
        ))}
      </section>
    </main>
  );
}

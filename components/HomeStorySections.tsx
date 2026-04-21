import Image from "next/image";
import Link from "next/link";
import type { ShopProduct } from "@/lib/shop-data";

function isPublicRelativeImage(src: string) {
  return src.startsWith("/") && !src.startsWith("//");
}

function StoryImage({
  src,
  alt,
  sizes,
  className,
  priority
}: {
  src: string;
  alt: string;
  sizes: string;
  className?: string;
  priority?: boolean;
}) {
  if (isPublicRelativeImage(src)) {
    return (
      <Image
        src={src}
        alt={alt}
        fill
        className={className}
        sizes={sizes}
        priority={priority}
      />
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} className={`absolute inset-0 h-full w-full object-cover ${className ?? ""}`} />
  );
}

type Props = {
  inspirationPicks: ShopProduct[];
  communityImages: string[];
};

export function HomeStorySections({ inspirationPicks, communityImages }: Props) {
  const mosaic = communityImages.slice(0, 9);
  const hasPicks = inspirationPicks.length > 0;

  return (
    <div className="relative z-20 text-[#1a1625]">
      {/* Bridge from browse section */}
      <div
        className="pointer-events-none h-px bg-gradient-to-r from-transparent via-[#1a1625]/8 to-transparent"
        aria-hidden
      />

      {/* —— Inspiration Picks —— */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#f7f4ef] via-[#faf7f2] to-page pb-[max(4rem,env(safe-area-inset-bottom)+2.5rem)] pt-14 sm:pb-24 sm:pt-20">
        <div
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_90%_50%_at_10%_0%,rgba(124,58,237,0.08),transparent_55%),radial-gradient(ellipse_70%_45%_at_90%_30%,rgba(251,191,36,0.06),transparent_50%)]"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute -left-20 top-1/4 h-80 w-80 rounded-full bg-violet-200/20 blur-3xl"
          aria-hidden
        />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-8 lg:px-10">
          <header className="mx-auto max-w-3xl text-center">
            <p className="text-[10px] font-semibold uppercase tracking-[0.38em] text-[#6b5a7a] sm:text-[11px]">
              Trending now
            </p>
            <h2 className="mt-4 font-serif text-[clamp(1.75rem,4.5vw,3rem)] font-medium leading-[1.12] tracking-tight text-[#14111c] motion-safe:animate-home-rise">
              Inspiration picks
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-[15px] leading-relaxed text-[#534a5c] sm:text-[17px]">
              Large, tactile cards—hover for depth and motion. Each piece is a doorway into the full collection.
            </p>
          </header>

          {hasPicks ? (
            <div className="mt-12 grid gap-6 sm:mt-16 sm:grid-cols-2 sm:gap-8 lg:grid-cols-3">
              {inspirationPicks.map((product, i) => (
                <Link
                  key={product.id}
                  href="/shop"
                  className="group relative flex flex-col overflow-hidden rounded-[1.75rem] bg-white/60 shadow-[0_16px_48px_rgba(26,22,37,0.08)] ring-1 ring-[#1a1625]/[0.06] transition duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-safe:sm:hover:-translate-y-2 motion-safe:sm:hover:shadow-[0_28px_64px_rgba(91,33,182,0.18)] motion-safe:sm:hover:ring-[#7c3aed]/20"
                >
                  <div className="relative aspect-[4/5] w-full overflow-hidden bg-gradient-to-br from-[#ede9fe] to-[#fce7f3]">
                    <StoryImage
                      src={product.image}
                      alt={product.name}
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      className="transition duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-safe:sm:group-hover:scale-[1.06]"
                      priority={i < 2}
                    />
                    <div
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1a0f2e]/85 via-[#2d1b4e]/2 to-transparent opacity-90 transition duration-500 motion-safe:sm:group-hover:from-[#1a0f2e]/92"
                      aria-hidden
                    />
                    <div
                      className="pointer-events-none absolute inset-0 opacity-0 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.4)] transition duration-500 motion-safe:sm:group-hover:opacity-100"
                      aria-hidden
                    />
                  </div>
                  <div className="flex flex-1 flex-col justify-between gap-3 p-5 sm:p-6">
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#7c3aed]/90">
                        {product.category}
                      </p>
                      <h3 className="mt-2 font-serif text-xl font-medium leading-snug tracking-tight text-[#14111c] sm:text-[1.35rem]">
                        {product.name}
                      </h3>
                    </div>
                    <div className="flex items-end justify-between gap-3 border-t border-[#1a1625]/[0.06] pt-4">
                      <p className="font-serif text-lg tabular-nums text-[#1a1625] sm:text-xl">
                        Rs {product.price.toFixed(2)}
                      </p>
                      <span className="rounded-full bg-gradient-to-r from-[#4c1d95] to-[#7c3aed] px-4 py-2 text-[9px] font-bold uppercase tracking-[0.18em] text-white shadow-[0_8px_24px_rgba(91,33,182,0.35)] transition duration-300 motion-safe:sm:group-hover:shadow-[0_12px_28px_rgba(124,58,237,0.45)]">
                        View in shop
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <p className="mx-auto mt-12 max-w-md rounded-2xl border border-dashed border-[#1a1625]/12 bg-white/50 p-8 text-center text-sm text-[#5c5266]">
              Products will appear here once your catalog is seeded.{" "}
              <Link href="/shop" className="font-semibold text-[#5b21b6] underline-offset-2 hover:underline">
                Open the shop
              </Link>
            </p>
          )}
        </div>
      </section>

      <div
        className="h-px bg-gradient-to-r from-transparent via-[#1a1625]/6 to-transparent"
        aria-hidden
      />

      {/* —— Create. Learn. Evolve. —— */}
      <section className="relative overflow-hidden py-[max(3.5rem,env(safe-area-inset-bottom)+2rem)] sm:py-24">
        <div
          className="absolute inset-0 bg-gradient-to-br from-[#ede9fe]/90 via-[#f5f3ff]/85 to-[#ffedd5]/75"
          aria-hidden
        />
        <div
          className="absolute -right-24 top-0 h-96 w-96 rounded-full bg-[#c4b5fd]/30 blur-3xl"
          aria-hidden
        />
        <div
          className="absolute -left-16 bottom-0 h-72 w-72 rounded-full bg-amber-200/25 blur-3xl"
          aria-hidden
        />
        <div
          className="absolute inset-0 bg-[url('data:image/svg+xml,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%2280%22%20height=%2280%22%20viewBox=%220%200%2080%2080%22%3E%3Cg%20fill=%22%231a1625%22%20fill-opacity=%220.02%22%3E%3Cpath%20d=%22M0%200h40v40H0zM40%2040h40v40H40z%22/%3E%3C/g%3E%3C/svg%3E')] opacity-60"
          aria-hidden
        />

        <div className="relative mx-auto max-w-4xl px-4 text-center sm:px-8">
          <p className="text-[10px] font-semibold uppercase tracking-[0.36em] text-[#6b5a7a]">
            Learning hub
          </p>
          <h2 className="mt-5 font-serif text-[clamp(1.9rem,5vw,3.25rem)] font-medium leading-[1.08] tracking-tight text-[#14111c] motion-safe:animate-home-rise motion-safe:[animation-delay:90ms]">
            Create. Learn. Evolve.
          </h2>
          <p className="mx-auto mt-6 max-w-2xl text-[16px] leading-[1.7] text-[#3d3646] sm:text-lg">
            Workshops, guides, and material deep-dives—built for artists who want their practice to grow with every
            session. Start with the right tools, then push further.
          </p>
          <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row sm:gap-5">
            <Link
              href="/shop"
              className="inline-flex min-h-[48px] w-full max-w-xs touch-manipulation items-center justify-center rounded-full bg-[#1a1625] px-8 py-3.5 text-[10px] font-bold uppercase tracking-[0.2em] text-white shadow-[0_14px_40px_rgba(26,22,37,0.25)] transition duration-300 motion-safe:hover:-translate-y-0.5 motion-safe:hover:shadow-[0_20px_48px_rgba(26,22,37,0.3)] sm:w-auto sm:min-h-0"
            >
              Explore materials
            </Link>
            <Link
              href="/register"
              className="inline-flex min-h-[48px] w-full max-w-xs touch-manipulation items-center justify-center rounded-full border border-[#1a1625]/15 bg-white/70 px-8 py-3.5 text-[10px] font-bold uppercase tracking-[0.2em] text-[#3d3646] shadow-[0_8px_28px_rgba(26,22,37,0.06)] backdrop-blur-md transition duration-300 motion-safe:hover:border-[#7c3aed]/30 motion-safe:hover:bg-white motion-safe:hover:text-[#5b21b6] sm:w-auto sm:min-h-0"
            >
              Join the community
            </Link>
          </div>
        </div>
      </section>

      <div
        className="h-px bg-gradient-to-r from-transparent via-[#1a1625]/6 to-transparent"
        aria-hidden
      />

      {/* —— Join our creative community —— */}
      <section className="relative bg-page pb-[max(4rem,env(safe-area-inset-bottom)+2.5rem)] pt-14 sm:pb-24 sm:pt-20">
        <div className="relative mx-auto max-w-7xl px-4 sm:px-8 lg:px-10">
          <div className="grid items-center gap-12 lg:grid-cols-[1fr_1.05fr] lg:gap-16">
            <div className="max-w-xl lg:max-w-none">
              <p className="text-[10px] font-semibold uppercase tracking-[0.36em] text-[#6b5a7a]">
                Stay connected
              </p>
              <h2 className="mt-4 font-serif text-[clamp(1.75rem,4vw,2.75rem)] font-medium leading-[1.12] tracking-tight text-[#14111c] motion-safe:animate-home-rise motion-safe:[animation-delay:120ms]">
                Join our creative community
              </h2>
              <p className="mt-5 text-[15px] leading-[1.75] text-[#534a5c] sm:text-[17px]">
                See new drops, studio stories, and maker spotlights. We share process—not just products—so you always
                feel part of something in motion.
              </p>

              <div className="mt-8 flex flex-wrap gap-3">
                <a
                  href="https://www.instagram.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#1a1625]/10 bg-white/80 px-5 py-2.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#3d3646] shadow-sm backdrop-blur-sm transition duration-300 hover:border-pink-300/60 hover:text-pink-600"
                >
                  <span className="h-2 w-2 rounded-full bg-gradient-to-br from-pink-500 to-orange-400" aria-hidden />
                  Instagram
                </a>
                <a
                  href="https://www.youtube.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#1a1625]/10 bg-white/80 px-5 py-2.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#3d3646] shadow-sm backdrop-blur-sm transition duration-300 hover:border-red-300/60 hover:text-red-600"
                >
                  <span className="h-2 w-2 rounded-full bg-red-600" aria-hidden />
                  YouTube
                </a>
                <Link
                  href="/register"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#7c3aed]/25 bg-gradient-to-r from-[#5b21b6]/10 to-[#7c3aed]/10 px-5 py-2.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#5b21b6] shadow-sm transition duration-300 hover:border-[#7c3aed]/40"
                >
                  Newsletter
                </Link>
              </div>
            </div>

            <div className="relative">
              {mosaic.length >= 6 ? (
                <div className="grid grid-cols-3 gap-2 sm:gap-3">
                  {mosaic.map((src, idx) => (
                    <div
                      key={`${src}-${idx}`}
                      className="relative aspect-square overflow-hidden rounded-2xl bg-gradient-to-br from-[#ede9fe] to-[#fce7f3] shadow-[0_12px_32px_rgba(26,22,37,0.08)] ring-1 ring-white/80 sm:rounded-3xl"
                    >
                      <StoryImage
                        src={src}
                        alt=""
                        sizes="(max-width: 1024px) 33vw, 220px"
                        className="transition duration-700 motion-safe:hover:scale-105"
                      />
                      <div
                        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1a1625]/25 to-transparent opacity-60"
                        aria-hidden
                      />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {[0, 1, 2, 3, 4, 5].map((i) => (
                    <div
                      key={i}
                      className="aspect-square rounded-2xl bg-gradient-to-br from-[#ede9fe] via-[#fce7f3] to-[#fef3c7] shadow-inner ring-1 ring-[#1a1625]/5 sm:rounded-3xl"
                    />
                  ))}
                </div>
              )}
              <p className="mt-4 text-center text-[11px] text-[#6b5a7a] sm:text-left">
                A living collage from the catalog—updated as you curate the store.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

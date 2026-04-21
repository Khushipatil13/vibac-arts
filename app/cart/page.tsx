import dynamic from "next/dynamic";

const CartPageClient = dynamic(() => import("./CartPageClient"), {
  ssr: false,
  loading: () => (
    <main
      className="min-h-[100dvh] bg-page px-4 pb-[max(5rem,env(safe-area-inset-bottom)+3rem)] pt-[max(5.5rem,env(safe-area-inset-top)+4rem)] sm:px-10"
    >
      <div className="mx-auto max-w-4xl">
        <h1 className="text-3xl font-black uppercase">Your Cart</h1>
        <p className="mt-3 rounded-lg border border-black/10 bg-white p-6 text-sm text-black/60">Loading cart…</p>
      </div>
    </main>
  )
});

export default function CartPage() {
  return <CartPageClient />;
}

"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

type Cat = { id: string; name: string };

export function AdminAddProductForm({ categories }: { categories: Cat[] }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? "");
  const [price, setPrice] = useState("199");
  const [stock, setStock] = useState("10");
  const [image, setImage] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // If the first render had no categories, then categories arrive after refresh, keep
  // categoryId in sync (useState init only runs once).
  useEffect(() => {
    if (categories.length === 0) return;
    setCategoryId((prev) =>
      prev && categories.some((c) => c.id === prev) ? prev : (categories[0]?.id ?? "")
    );
  }, [categories]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!categoryId) {
      setError("Create a category first.");
      return;
    }
    setLoading(true);
    try {
      const r = await fetch("/api/admin/products", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          categoryId,
          price: Number(price),
          stock: Number(stock),
          image: image.trim() || null,
          description: description.trim() || null
        })
      });
      let j: { error?: string } = {};
      try {
        j = (await r.json()) as { error?: string };
      } catch {
        throw new Error(r.status === 401 ? "Sign in as admin (admin@vibac.art) and try again." : "Bad response from server");
      }
      if (!r.ok) {
        throw new Error(
          j.error ??
            (r.status === 401 ? "Unauthorized — use an admin account." : "Could not create product")
        );
      }
      setName("");
      setPrice("199");
      setStock("10");
      setImage("");
      setDescription("");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  if (categories.length === 0) {
    return (
      <p className="rounded-xl bg-adm-fog px-4 py-3 text-sm text-adm-muted">
        Add a category above before you can create products.
      </p>
    );
  }

  return (
    <form onSubmit={(e) => void onSubmit(e)} className="mt-4 space-y-3 rounded-xl border border-adm-line/60 bg-adm-fog/40 p-4">
      <p className="text-xs font-bold uppercase tracking-wider text-adm-muted">New product</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="mb-1 block text-[11px] font-semibold text-adm-muted">Name</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            maxLength={200}
            placeholder="Product name"
            className="min-h-[44px] w-full rounded-lg border border-adm-line bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-adm-blue/30"
          />
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-semibold text-adm-muted">Category</label>
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="min-h-[44px] w-full rounded-lg border border-adm-line bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-adm-blue/30"
          >
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-semibold text-adm-muted">Price (Rs)</label>
          <input
            type="number"
            min={0}
            step={0.01}
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            required
            className="min-h-[44px] w-full rounded-lg border border-adm-line bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-adm-blue/30"
          />
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-semibold text-adm-muted">Stock</label>
          <input
            type="number"
            min={0}
            step={1}
            value={stock}
            onChange={(e) => setStock(e.target.value)}
            required
            className="min-h-[44px] w-full rounded-lg border border-adm-line bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-adm-blue/30"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="mb-1 block text-[11px] font-semibold text-adm-muted">Image URL (optional)</label>
          <input
            value={image}
            onChange={(e) => setImage(e.target.value)}
            placeholder="/images/prime/ezgif-frame-001.jpg"
            className="min-h-[44px] w-full rounded-lg border border-adm-line bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-adm-blue/30"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="mb-1 block text-[11px] font-semibold text-adm-muted">Description (optional)</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={2}
            maxLength={2000}
            className="w-full rounded-lg border border-adm-line bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-adm-blue/30"
          />
        </div>
      </div>
      {error ? <p className="text-sm font-medium text-red-600">{error}</p> : null}
      <button
        type="submit"
        disabled={loading}
        className="min-h-[48px] w-full touch-manipulation rounded-xl bg-gradient-to-r from-adm-blue to-sky-500 py-3 text-xs font-bold uppercase tracking-wide text-white shadow-adm-float disabled:opacity-50 sm:w-auto sm:px-8 sm:py-2.5"
      >
        {loading ? "Creating…" : "Create product"}
      </button>
    </form>
  );
}

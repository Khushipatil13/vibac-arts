"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

export type ManageableRow = {
  id: string;
  name: string;
  stock: number;
  active: boolean;
  categoryName: string;
  categoryId: string;
  price: number;
};

const LOW_STOCK_MAX = 10;

type StockBand = "out" | "low" | "ok";

function stockBand(stock: number): StockBand {
  if (stock <= 0) return "out";
  if (stock <= LOW_STOCK_MAX) return "low";
  return "ok";
}

function formatCompactINR(n: number): string {
  if (!Number.isFinite(n) || n < 0) return "₹0";
  if (n >= 10000000) return `₹${(n / 10000000).toFixed(2)}Cr`;
  if (n >= 100000) return `₹${(n / 100000).toFixed(1)}L`;
  if (n >= 1000) return `₹${(n / 1000).toFixed(1)}K`;
  return `₹${Math.round(n).toLocaleString("en-IN")}`;
}

async function patchProduct(
  id: string,
  body: { stock?: number; active?: boolean }
): Promise<{ ok: boolean; error?: string }> {
  const r = await fetch(`/api/admin/products/${encodeURIComponent(id)}`, {
    method: "PATCH",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
  const j = (await r.json()) as { error?: string };
  if (!r.ok) return { ok: false, error: j.error };
  return { ok: true };
}

async function deleteProduct(id: string): Promise<{ ok: boolean; error?: string; message?: string }> {
  const r = await fetch(`/api/admin/products/${encodeURIComponent(id)}`, {
    method: "DELETE",
    credentials: "include"
  });
  const j = (await r.json()) as { error?: string; message?: string; deactivated?: boolean };
  if (!r.ok) return { ok: false, error: j.error };
  return { ok: true, message: j.message };
}

function StatusCell({ stock }: { stock: number }) {
  const b = stockBand(stock);
  if (b === "out") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-2.5 py-1 text-[11px] font-semibold text-red-800 ring-1 ring-red-100">
        <span className="h-2 w-2 shrink-0 rounded-full bg-red-500" />
        Out
      </span>
    );
  }
  if (b === "low") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-900 ring-1 ring-amber-100">
        <span className="h-2 w-2 shrink-0 rounded-full bg-amber-400" />
        Low
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800 ring-1 ring-emerald-100">
      <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-500" />
      OK
    </span>
  );
}

function InventoryRow({
  product,
  selected,
  onToggleSelect,
  onRefresh
}: {
  product: ManageableRow;
  selected: boolean;
  onToggleSelect: () => void;
  onRefresh: () => void;
}) {
  const [qty, setQty] = useState(String(product.stock));
  const [saving, setSaving] = useState(false);
  const [savedFlash, setSavedFlash] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSent = useRef(product.stock);

  useEffect(() => {
    setQty(String(product.stock));
    lastSent.current = product.stock;
  }, [product.id, product.stock]);

  const flushSave = useCallback(
    async (raw: string) => {
      const n = Number(raw);
      if (!Number.isInteger(n) || n < 0) {
        setErr("Invalid");
        return;
      }
      if (n === lastSent.current) {
        setErr(null);
        return;
      }
      setSaving(true);
      setErr(null);
      const res = await patchProduct(product.id, { stock: n });
      setSaving(false);
      if (!res.ok) {
        setErr(res.error ?? "Failed");
        return;
      }
      lastSent.current = n;
      setSavedFlash(true);
      setTimeout(() => setSavedFlash(false), 1200);
      onRefresh();
    },
    [product.id, onRefresh]
  );

  const scheduleSave = useCallback(
    (raw: string) => {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => void flushSave(raw), 650);
    },
    [flushSave]
  );

  const onQtyChange = (v: string) => {
    setQty(v.replace(/\D/g, "").slice(0, 8));
    scheduleSave(v.replace(/\D/g, "").slice(0, 8));
  };

  const onBlur = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    void flushSave(qty);
  };

  const toggleVisible = async () => {
    setSaving(true);
    const res = await patchProduct(product.id, { active: !product.active });
    setSaving(false);
    if (!res.ok) window.alert(res.error ?? "Failed");
    else onRefresh();
  };

  const remove = async () => {
    if (!window.confirm(`Remove “${product.name}”?`)) return;
    setSaving(true);
    const res = await deleteProduct(product.id);
    setSaving(false);
    if (!res.ok) window.alert(res.error ?? "Failed");
    else {
      if (res.message) window.alert(res.message);
      onRefresh();
    }
  };

  const n = Number(qty);
  const displayBand = Number.isInteger(n) && n >= 0 ? stockBand(n) : stockBand(product.stock);

  return (
    <tr
      className={`border-b border-adm-line/50 transition-colors hover:bg-slate-50/80 ${
        selected ? "bg-adm-blue-soft/40" : ""
      } ${displayBand === "out" ? "bg-red-50/30" : displayBand === "low" ? "bg-amber-50/20" : ""}`}
    >
      <td className="px-3 py-2.5 align-middle">
        <input
          type="checkbox"
          checked={selected}
          onChange={onToggleSelect}
          className="h-4 w-4 rounded border-slate-300 text-adm-blue focus:ring-adm-blue"
          aria-label={`Select ${product.name}`}
        />
      </td>
      <td className="max-w-[200px] px-3 py-2.5 align-middle">
        <p className="truncate font-semibold text-adm-ink">{product.name}</p>
        {!product.active ? (
          <span className="text-[10px] font-medium uppercase text-slate-500">Hidden</span>
        ) : null}
      </td>
      <td className="hidden px-3 py-2.5 align-middle text-sm text-adm-muted md:table-cell">
        <span className="line-clamp-2">{product.categoryName}</span>
      </td>
      <td className="px-3 py-2.5 align-middle text-right text-sm tabular-nums text-adm-muted">
        ₹{product.price.toLocaleString("en-IN", { maximumFractionDigits: 0 })}
      </td>
      <td className="px-3 py-2.5 align-middle">
        <div className="flex items-center justify-end gap-2">
          <input
            type="text"
            inputMode="numeric"
            value={qty}
            onChange={(e) => onQtyChange(e.target.value)}
            onBlur={onBlur}
            disabled={saving}
            className={`w-16 rounded-lg border px-2 py-1.5 text-center text-sm font-bold tabular-nums shadow-sm outline-none transition focus:ring-2 focus:ring-adm-blue/25 ${
              displayBand === "out"
                ? "border-red-200 bg-red-50/80"
                : displayBand === "low"
                  ? "border-amber-200 bg-amber-50/60"
                  : "border-slate-200 bg-white"
            }`}
            aria-label={`Stock for ${product.name}`}
          />
          {saving ? (
            <span className="text-[10px] font-medium text-adm-muted">…</span>
          ) : savedFlash ? (
            <span className="text-[10px] font-semibold text-emerald-600">✓</span>
          ) : err ? (
            <span className="text-[10px] text-red-600">{err}</span>
          ) : null}
        </div>
      </td>
      <td className="px-3 py-2.5 align-middle">
        <StatusCell stock={Number.isInteger(n) && n >= 0 ? n : product.stock} />
      </td>
      <td className="px-3 py-2.5 align-middle">
        <div className="flex items-center justify-end gap-1">
          <button
            type="button"
            title={product.active ? "Hide from shop" : "Show in shop"}
            disabled={saving}
            onClick={() => void toggleVisible()}
            className="rounded-lg border border-slate-200 bg-white p-2 text-sm shadow-sm transition hover:border-adm-blue/30 hover:bg-adm-blue-soft/50 disabled:opacity-50"
          >
            {product.active ? "👁️" : "🚫"}
          </button>
          <button
            type="button"
            title="Remove"
            disabled={saving}
            onClick={() => void remove()}
            className="rounded-lg border border-red-100 bg-white p-2 text-sm text-red-600 shadow-sm transition hover:bg-red-50 disabled:opacity-50"
          >
            🗑
          </button>
        </div>
      </td>
    </tr>
  );
}

type VisFilter = "all" | "active" | "hidden";
type StockFilter = "all" | "out" | "low" | "healthy";

export function AdminProductInventory({ products }: { products: ManageableRow[] }) {
  const router = useRouter();
  const refresh = useCallback(() => router.refresh(), [router]);

  const [search, setSearch] = useState("");
  const [stockFilter, setStockFilter] = useState<StockFilter>("all");
  const [visFilter, setVisFilter] = useState<VisFilter>("all");
  const [categoryId, setCategoryId] = useState<string>("");
  const [priceMin, setPriceMin] = useState("");
  const [priceMax, setPriceMax] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [quickAttention, setQuickAttention] = useState(false);

  const categories = useMemo(() => {
    const m = new Map<string, string>();
    for (const p of products) m.set(p.categoryId, p.categoryName);
    return [...m.entries()].sort((a, b) => a[1].localeCompare(b[1]));
  }, [products]);

  const summary = useMemo(() => {
    let out = 0;
    let low = 0;
    let ok = 0;
    let value = 0;
    for (const p of products) {
      value += p.stock * p.price;
      const b = stockBand(p.stock);
      if (b === "out") out += 1;
      else if (b === "low") low += 1;
      else ok += 1;
    }
    const needsAttention = products.filter((p) => p.stock <= LOW_STOCK_MAX).length;
    return { out, low, ok, value, total: products.length, needsAttention };
  }, [products]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const pMin = priceMin.trim() === "" ? null : Number(priceMin);
    const pMax = priceMax.trim() === "" ? null : Number(priceMax);

    return products.filter((p) => {
      if (q && !p.name.toLowerCase().includes(q)) return false;
      if (categoryId && p.categoryId !== categoryId) return false;
      if (visFilter === "active" && !p.active) return false;
      if (visFilter === "hidden" && p.active) return false;
      if (stockFilter === "out" && stockBand(p.stock) !== "out") return false;
      if (stockFilter === "low" && stockBand(p.stock) !== "low") return false;
      if (stockFilter === "healthy" && stockBand(p.stock) !== "ok") return false;
      if (pMin !== null && !Number.isNaN(pMin) && p.price < pMin) return false;
      if (pMax !== null && !Number.isNaN(pMax) && p.price > pMax) return false;
      return true;
    });
  }, [products, search, categoryId, visFilter, stockFilter, priceMin, priceMax]);

  const finalRows = useMemo(() => {
    let list = quickAttention ? filtered.filter((p) => p.stock <= LOW_STOCK_MAX) : filtered;
    return [...list].sort((a, b) => {
      const o = (x: StockBand) => (x === "out" ? 0 : x === "low" ? 1 : 2);
      const pa = stockBand(a.stock);
      const pb = stockBand(b.stock);
      if (o(pa) !== o(pb)) return o(pa) - o(pb);
      return a.name.localeCompare(b.name);
    });
  }, [filtered, quickAttention]);

  const allSelected = finalRows.length > 0 && finalRows.every((p) => selected.has(p.id));
  const toggleAll = () => {
    if (allSelected) {
      setSelected(new Set());
    } else {
      setSelected(new Set(finalRows.map((p) => p.id)));
    }
  };

  const toggleOne = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const runBulk = async (action: "hide" | "show" | "delete" | "stock", stockVal?: number) => {
    const ids = [...selected];
    if (!ids.length) return;
    if (action === "delete" && !window.confirm(`Remove ${ids.length} product(s)?`)) return;
    if (action === "stock") {
      const v = stockVal ?? Number(window.prompt("Set stock quantity for selected items?", "10"));
      if (!Number.isInteger(v) || v < 0) return;
      for (let i = 0; i < ids.length; i += 1) {
        await patchProduct(ids[i], { stock: v });
      }
    } else if (action === "hide") {
      for (const id of ids) await patchProduct(id, { active: false });
    } else if (action === "show") {
      for (const id of ids) await patchProduct(id, { active: true });
    } else {
      for (const id of ids) {
        const r = await deleteProduct(id);
        if (r.message) window.alert(r.message);
      }
    }
    setSelected(new Set());
    refresh();
  };

  const restockAllLow = async () => {
    const targets = products.filter((p) => p.stock <= LOW_STOCK_MAX);
    if (!targets.length) {
      window.alert("No items with stock ≤10.");
      return;
    }
    if (!window.confirm(`Add +10 units to ${targets.length} product(s) currently at ≤10 stock?`)) return;
    for (const p of targets) {
      await patchProduct(p.id, { stock: Math.min(p.stock + 10, 999999) });
    }
    refresh();
  };

  const exportCsv = () => {
    const rows = finalRows.map((p) => ({
      name: p.name,
      category: p.categoryName,
      stock: p.stock,
      price: p.price,
      active: p.active ? "yes" : "no",
      status: stockBand(p.stock)
    }));
    const head = ["Name", "Category", "Stock", "Price", "Visible", "Status"];
    const esc = (s: string | number) => `"${String(s).replace(/"/g, '""')}"`;
    const lines = [head.join(","), ...rows.map((r) => [r.name, r.category, r.stock, r.price, r.active, r.status].map(esc).join(","))];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `inventory-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  if (products.length === 0) {
    return <p className="rounded-xl bg-adm-fog py-6 text-center text-sm text-adm-muted">No products yet.</p>;
  }

  return (
    <div className="mt-4 space-y-5">
      {/* 1. Smart top summary */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-red-100 bg-white p-4 shadow-[0_2px_12px_rgba(15,23,42,0.06)] transition hover:shadow-md">
          <p className="text-xs font-semibold uppercase tracking-wide text-red-600/90">Out of stock</p>
          <p className="mt-2 text-3xl font-black tabular-nums text-red-700">{summary.out}</p>
        </div>
        <div className="rounded-2xl border border-amber-100 bg-white p-4 shadow-[0_2px_12px_rgba(15,23,42,0.06)] transition hover:shadow-md">
          <p className="text-xs font-semibold uppercase tracking-wide text-amber-800/90">Low stock</p>
          <p className="mt-1 text-[10px] text-amber-700/70">1–{LOW_STOCK_MAX} units</p>
          <p className="mt-1 text-3xl font-black tabular-nums text-amber-950">{summary.low}</p>
        </div>
        <div className="rounded-2xl border border-emerald-100 bg-white p-4 shadow-[0_2px_12px_rgba(15,23,42,0.06)] transition hover:shadow-md">
          <p className="text-xs font-semibold uppercase tracking-wide text-emerald-800/90">In stock</p>
          <p className="mt-1 text-[10px] text-emerald-700/70">&gt;{LOW_STOCK_MAX} units</p>
          <p className="mt-1 text-3xl font-black tabular-nums text-emerald-900">{summary.ok}</p>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-gradient-to-br from-white to-slate-50 p-4 shadow-[0_2px_12px_rgba(15,23,42,0.06)] transition hover:shadow-md">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">Inventory value</p>
          <p className="mt-2 text-2xl font-black tabular-nums text-adm-ink sm:text-3xl">{formatCompactINR(summary.value)}</p>
          <p className="mt-1 text-[10px] text-adm-muted">Σ stock × price · {summary.total} SKUs</p>
        </div>
      </div>

      {/* 8. Alert panel */}
      {summary.needsAttention > 0 ? (
        <div className="flex flex-col gap-3 rounded-2xl border border-amber-200/80 bg-amber-50/50 px-4 py-3 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="text-xl" aria-hidden>
              ⚠️
            </span>
            <p className="text-sm font-medium text-amber-950">
              <strong>{summary.needsAttention}</strong> product{summary.needsAttention === 1 ? "" : "s"} need restocking (≤{LOW_STOCK_MAX} units or out).
            </p>
          </div>
          <button
            type="button"
            onClick={() => setQuickAttention(true)}
            className="shrink-0 rounded-xl bg-adm-ink px-4 py-2.5 text-xs font-bold uppercase tracking-wide text-white shadow-sm transition hover:bg-slate-800"
          >
            View now
          </button>
        </div>
      ) : null}
      {quickAttention ? (
        <button
          type="button"
          onClick={() => setQuickAttention(false)}
          className="text-xs font-semibold text-adm-blue underline-offset-2 hover:underline"
        >
          Clear “needs restocking” filter
        </button>
      ) : null}

      {/* 7. Quick actions */}
      <div className="flex flex-wrap gap-2">
        <Link
          href="/admin#products"
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-adm-blue to-sky-500 px-4 py-2.5 text-xs font-bold uppercase tracking-wide text-white shadow-md transition hover:opacity-95"
        >
          ➕ Add product
        </Link>
        <button
          type="button"
          onClick={() => void restockAllLow()}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold uppercase tracking-wide text-adm-ink shadow-sm transition hover:border-adm-blue/25 hover:bg-adm-blue-soft/30"
        >
          📦 Restock low ( +10 )
        </button>
        <button
          type="button"
          onClick={exportCsv}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold uppercase tracking-wide text-adm-ink shadow-sm transition hover:border-adm-blue/25 hover:bg-adm-blue-soft/30"
        >
          📤 Export CSV
        </button>
      </div>

      {/* 6. Search + filters */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_2px_12px_rgba(15,23,42,0.04)]">
        <div className="flex flex-col gap-3 lg:flex-row lg:flex-wrap lg:items-end">
          <div className="min-w-[200px] flex-1">
            <label className="text-[10px] font-bold uppercase tracking-wide text-adm-muted">Search</label>
            <div className="relative mt-1">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-adm-muted">🔍</span>
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Product name…"
                className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm shadow-sm outline-none transition focus:border-adm-blue/40 focus:ring-2 focus:ring-adm-blue/15"
              />
            </div>
          </div>
          <div className="w-full min-w-[140px] lg:w-40">
            <label className="text-[10px] font-bold uppercase tracking-wide text-adm-muted">Stock</label>
            <select
              value={stockFilter}
              onChange={(e) => setStockFilter(e.target.value as StockFilter)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm shadow-sm outline-none focus:ring-2 focus:ring-adm-blue/15"
            >
              <option value="all">All</option>
              <option value="out">Out of stock</option>
              <option value="low">Low (1–10)</option>
              <option value="healthy">Healthy (&gt;10)</option>
            </select>
          </div>
          <div className="w-full min-w-[140px] lg:w-44">
            <label className="text-[10px] font-bold uppercase tracking-wide text-adm-muted">Category</label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm shadow-sm outline-none focus:ring-2 focus:ring-adm-blue/15"
            >
              <option value="">All categories</option>
              {categories.map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex gap-2">
            <div className="w-24">
              <label className="text-[10px] font-bold uppercase tracking-wide text-adm-muted">Price min</label>
              <input
                value={priceMin}
                onChange={(e) => setPriceMin(e.target.value)}
                placeholder="₹"
                className="mt-1 w-full rounded-xl border border-slate-200 px-2 py-2.5 text-sm shadow-sm"
              />
            </div>
            <div className="w-24">
              <label className="text-[10px] font-bold uppercase tracking-wide text-adm-muted">Price max</label>
              <input
                value={priceMax}
                onChange={(e) => setPriceMax(e.target.value)}
                placeholder="₹"
                className="mt-1 w-full rounded-xl border border-slate-200 px-2 py-2.5 text-sm shadow-sm"
              />
            </div>
          </div>
          <div className="w-full min-w-[120px] lg:w-36">
            <label className="text-[10px] font-bold uppercase tracking-wide text-adm-muted">Visibility</label>
            <select
              value={visFilter}
              onChange={(e) => setVisFilter(e.target.value as VisFilter)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm shadow-sm outline-none focus:ring-2 focus:ring-adm-blue/15"
            >
              <option value="all">All</option>
              <option value="active">Visible</option>
              <option value="hidden">Hidden</option>
            </select>
          </div>
        </div>
        <p className="mt-3 text-[11px] text-adm-muted">
          Showing <strong className="text-adm-ink">{finalRows.length}</strong> of {products.length} products
        </p>
      </div>

      {/* 4. Bulk actions */}
      {selected.size > 0 ? (
        <div className="flex flex-col gap-3 rounded-2xl border border-adm-blue/20 bg-adm-blue-soft/40 px-4 py-3 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm font-semibold text-adm-ink">
            {selected.size} selected
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void runBulk("stock")}
              className="rounded-lg bg-white px-3 py-2 text-xs font-bold uppercase shadow-sm ring-1 ring-slate-200 transition hover:ring-adm-blue/30"
            >
              Set stock…
            </button>
            <button
              type="button"
              onClick={() => void runBulk("hide")}
              className="rounded-lg bg-white px-3 py-2 text-xs font-bold uppercase shadow-sm ring-1 ring-slate-200 transition hover:ring-adm-blue/30"
            >
              Hide
            </button>
            <button
              type="button"
              onClick={() => void runBulk("show")}
              className="rounded-lg bg-white px-3 py-2 text-xs font-bold uppercase shadow-sm ring-1 ring-slate-200 transition hover:ring-adm-blue/30"
            >
              Show
            </button>
            <button
              type="button"
              onClick={() => void runBulk("delete")}
              className="rounded-lg bg-red-50 px-3 py-2 text-xs font-bold uppercase text-red-700 shadow-sm ring-1 ring-red-100 transition hover:bg-red-100"
            >
              Remove
            </button>
            <button
              type="button"
              onClick={() => setSelected(new Set())}
              className="rounded-lg px-3 py-2 text-xs font-semibold text-adm-muted hover:text-adm-ink"
            >
              Clear
            </button>
          </div>
        </div>
      ) : null}

      {/* 2. Compact table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_2px_16px_rgba(15,23,42,0.06)]">
        <div className="max-h-[min(70vh,520px)] overflow-auto">
          <table className="w-full min-w-[640px] border-collapse text-left text-sm">
            <thead className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50/95 backdrop-blur-sm">
              <tr>
                <th className="w-10 px-3 py-3 align-middle">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={toggleAll}
                    className="h-4 w-4 rounded border-slate-300 text-adm-blue"
                    aria-label="Select all visible"
                  />
                </th>
                <th className="px-3 py-3 text-[10px] font-bold uppercase tracking-wider text-adm-muted">Product</th>
                <th className="hidden px-3 py-3 text-[10px] font-bold uppercase tracking-wider text-adm-muted md:table-cell">
                  Category
                </th>
                <th className="px-3 py-3 text-right text-[10px] font-bold uppercase tracking-wider text-adm-muted">Price</th>
                <th className="px-3 py-3 text-right text-[10px] font-bold uppercase tracking-wider text-adm-muted">Stock</th>
                <th className="px-3 py-3 text-[10px] font-bold uppercase tracking-wider text-adm-muted">Status</th>
                <th className="px-3 py-3 text-right text-[10px] font-bold uppercase tracking-wider text-adm-muted">Actions</th>
              </tr>
            </thead>
            <tbody>
              {finalRows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-adm-muted">
                    No products match these filters.
                  </td>
                </tr>
              ) : (
                finalRows.map((p) => (
                  <InventoryRow
                    key={p.id}
                    product={p}
                    selected={selected.has(p.id)}
                    onToggleSelect={() => toggleOne(p.id)}
                    onRefresh={refresh}
                  />
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

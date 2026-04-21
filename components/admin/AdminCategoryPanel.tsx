"use client";

import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { AdminDashboardData } from "@/lib/admin-data";

export type CategoryRow = {
  id: string;
  name: string;
  productCount: number;
};

type Cat = AdminDashboardData["categories"][number];
type TreeNode = Cat & { children: TreeNode[] };

function buildTree(flat: Cat[]): TreeNode[] {
  const byParent = new Map<string | null, Cat[]>();
  for (const c of flat) {
    const k = c.parentId;
    if (!byParent.has(k)) byParent.set(k, []);
    byParent.get(k)!.push(c);
  }
  for (const list of byParent.values()) {
    list.sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
  }
  const walk = (parentId: string | null): TreeNode[] =>
    (byParent.get(parentId) ?? []).map((c) => ({
      ...c,
      children: walk(c.id)
    }));
  return walk(null);
}

function filterTree(nodes: TreeNode[], q: string): TreeNode[] {
  const needle = q.trim().toLowerCase();
  if (!needle) return nodes;
  const filt = (n: TreeNode): TreeNode | null => {
    const kids = n.children.map(filt).filter(Boolean) as TreeNode[];
    const selfMatch = n.name.toLowerCase().includes(needle);
    if (selfMatch || kids.length) return { ...n, children: kids };
    return null;
  };
  return nodes.map(filt).filter(Boolean) as TreeNode[];
}

function FolderIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M4 7.5C4 6.67 4.67 6 5.5 6h4.17l1.5 2H18.5c.83 0 1.5.67 1.5 1.5v7c0 .83-.67 1.5-1.5 1.5h-13A1.5 1.5 0 0 1 4 16.5v-9Z"
        className="fill-sky-200/90 stroke-sky-400/50"
        strokeWidth="1.2"
      />
    </svg>
  );
}

function GripIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="currentColor" aria-hidden>
      <circle cx="5" cy="4" r="1.25" />
      <circle cx="11" cy="4" r="1.25" />
      <circle cx="5" cy="8" r="1.25" />
      <circle cx="11" cy="8" r="1.25" />
      <circle cx="5" cy="12" r="1.25" />
      <circle cx="11" cy="12" r="1.25" />
    </svg>
  );
}

function Sparkline({ points }: { points: { label: string; value: number }[] }) {
  const w = 220;
  const h = 72;
  const pad = 6;
  const vals = points.map((p) => p.value);
  const maxV = Math.max(...vals, 1);
  const innerH = h - pad * 2;
  const innerW = w - pad * 2;
  const n = Math.max(points.length, 2);
  const step = innerW / Math.max(n - 1, 1);
  const pts = points.map((p, i) => {
    const x = pad + i * step;
    const y = pad + innerH * (1 - p.value / maxV);
    return [x, y] as const;
  });
  const lineD = pts.map(([x, y], i) => `${i === 0 ? "M" : "L"} ${x} ${y}`).join(" ");
  const areaD =
    pts.length > 0
      ? `${lineD} L ${pts[pts.length - 1][0]} ${pad + innerH} L ${pts[0][0]} ${pad + innerH} Z`
      : "";

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-[4.5rem] w-full" preserveAspectRatio="none" aria-hidden>
      <defs>
        <linearGradient id="catSparkFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="rgb(56, 189, 248)" stopOpacity="0.22" />
          <stop offset="100%" stopColor="rgb(56, 189, 248)" stopOpacity="0" />
        </linearGradient>
      </defs>
      {areaD ? <path d={areaD} fill="url(#catSparkFill)" /> : null}
      {lineD ? (
        <path
          d={lineD}
          fill="none"
          stroke="rgb(14, 165, 233)"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : null}
    </svg>
  );
}

function Toggle({
  checked,
  disabled,
  onChange,
  label
}: {
  checked: boolean;
  disabled?: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-7 w-[2.85rem] shrink-0 items-center rounded-full border border-slate-200/80 transition-all ${
        checked ? "bg-sky-400/90 shadow-[0_2px_12px_rgba(14,165,233,0.35)]" : "bg-slate-100"
      } ${disabled ? "cursor-not-allowed opacity-50" : "hover:brightness-[1.02] active:scale-[0.98]"}`}
    >
      <span
        className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${
          checked ? "translate-x-[1.35rem]" : "translate-x-0"
        }`}
      />
    </button>
  );
}

type AdminCategoryPanelProps = {
  categories: AdminDashboardData["categories"];
  categoryAnalytics: AdminDashboardData["categoryAnalytics"];
};

export function AdminCategoryPanel({ categories, categoryAnalytics }: AdminCategoryPanelProps) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set());
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [newName, setNewName] = useState("");
  const [subName, setSubName] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const next = new Set(categories.filter((c) => c.childCount > 0).map((c) => c.id));
    setExpanded(next);
  }, [categories]);

  useEffect(() => {
    if (categories.length === 0) {
      setSelectedId(null);
      return;
    }
    if (!selectedId || !categories.some((c) => c.id === selectedId)) {
      const roots = categories
        .filter((c) => c.parentId === null)
        .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
      const pick = roots[0] ?? categories[0];
      setSelectedId(pick.id);
    }
  }, [categories, selectedId]);

  const selected = useMemo(
    () => categories.find((c) => c.id === selectedId) ?? null,
    [categories, selectedId]
  );

  useEffect(() => {
    if (selected) {
      setImageUrl(selected.image ?? "");
    }
  }, [selected?.id, selected?.image]);

  const tree = useMemo(() => buildTree(categories), [categories]);
  const filteredTree = useMemo(() => filterTree(tree, search), [tree, search]);
  const dragEnabled = search.trim().length === 0;

  const patchCategory = useCallback(
    async (id: string, body: Record<string, unknown>) => {
      setError(null);
      setBusy(id + JSON.stringify(Object.keys(body).sort()));
      try {
        const r = await fetch(`/api/admin/categories/${encodeURIComponent(id)}`, {
          method: "PATCH",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body)
        });
        const j = (await r.json()) as { error?: string };
        if (!r.ok) throw new Error(j.error ?? "Update failed");
        router.refresh();
      } catch (e) {
        setError(e instanceof Error ? e.message : "Something went wrong");
      } finally {
        setBusy(null);
      }
    },
    [router]
  );

  async function addCategory(parentId: string | null, name: string) {
    const trimmed = name.trim();
    if (!trimmed) return;
    setError(null);
    setBusy("add");
    try {
      const r = await fetch("/api/admin/categories", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmed, parentId })
      });
      const j = (await r.json()) as { error?: string; category?: { id: string } };
      if (!r.ok) throw new Error(j.error ?? "Could not add category");
      if (parentId === null) setNewName("");
      else setSubName("");
      if (j.category?.id) setSelectedId(j.category.id);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setBusy(null);
    }
  }

  async function removeCategory(c: Cat) {
    if (c.childCount > 0) {
      window.alert("Remove subcategories before deleting this category.");
      return;
    }
    if (c.productCount > 0) {
      window.alert(
        `This category has ${c.productCount} product(s). Delete or move those products first, then try again.`
      );
      return;
    }
    if (!window.confirm(`Delete category “${c.name}”?`)) return;
    setBusy("del");
    try {
      const r = await fetch(`/api/admin/categories/${encodeURIComponent(c.id)}`, {
        method: "DELETE",
        credentials: "include"
      });
      const j = (await r.json()) as { error?: string };
      if (!r.ok) {
        window.alert(j.error ?? "Could not delete category");
        return;
      }
      setSelectedId(null);
      router.refresh();
    } finally {
      setBusy(null);
    }
  }

  async function reorderSiblings(parentId: string | null, orderedIds: string[]) {
    setBusy("reorder");
    try {
      const r = await fetch("/api/admin/categories/reorder", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ parentId, orderedIds })
      });
      const j = (await r.json()) as { error?: string };
      if (!r.ok) throw new Error(j.error ?? "Reorder failed");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Reorder failed");
    } finally {
      setBusy(null);
    }
  }

  function siblingsOf(parentId: string | null): string[] {
    return categories
      .filter((c) =>
        parentId === null ? c.parentId === null : c.parentId === parentId
      )
      .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name))
      .map((c) => c.id);
  }

  function onDropRow(targetId: string, parentId: string | null) {
    if (!dragId || dragId === targetId) return;
    const sibs = siblingsOf(parentId);
    if (!sibs.includes(dragId) || !sibs.includes(targetId)) return;
    const without = sibs.filter((id) => id !== dragId);
    const ti = without.indexOf(targetId);
    const next = [...without.slice(0, ti), dragId, ...without.slice(ti)];
    void reorderSiblings(parentId, next);
    setDragId(null);
  }

  function toggleExpand(id: string) {
    setExpanded((prev) => {
      const n = new Set(prev);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  }

  function renderRows(nodes: TreeNode[], depth: number, parentId: string | null): ReactNode[] {
    return nodes.flatMap((n) => {
      const isOpen = expanded.has(n.id);
      const row = (
        <motion.div
          key={n.id}
          layout
          className={`group relative flex items-center gap-1 rounded-xl border border-transparent px-1 py-0.5 transition-colors ${
            selectedId === n.id
              ? "border-sky-200/90 bg-white/90 shadow-[0_2px_16px_rgba(14,165,233,0.12)]"
              : "hover:border-slate-200/80 hover:bg-white/60"
          }`}
          onDragOver={(e) => {
            if (!dragEnabled || !dragId) return;
            e.preventDefault();
            e.dataTransfer.dropEffect = "move";
          }}
          onDrop={(e) => {
            e.preventDefault();
            if (!dragEnabled) return;
            onDropRow(n.id, parentId);
          }}
        >
          <button
            type="button"
            draggable={dragEnabled}
            onDragStart={(e) => {
              if (!dragEnabled) return;
              setDragId(n.id);
              e.dataTransfer.effectAllowed = "move";
              e.dataTransfer.setData("text/plain", n.id);
            }}
            onDragEnd={() => setDragId(null)}
            className={`flex h-9 w-7 shrink-0 cursor-grab touch-manipulation items-center justify-center rounded-lg text-slate-300 transition hover:bg-slate-100 hover:text-slate-500 active:cursor-grabbing ${
              dragEnabled ? "" : "cursor-default opacity-40 hover:bg-transparent"
            }`}
            title={dragEnabled ? "Drag to reorder" : "Clear search to reorder"}
            aria-label="Reorder"
          >
            <GripIcon className="h-4 w-4" />
          </button>
          <div style={{ width: depth * 14 }} className="shrink-0" />
          {n.children.length > 0 ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                toggleExpand(n.id);
              }}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 transition hover:bg-sky-50 hover:text-sky-600"
              aria-expanded={isOpen}
              aria-label={isOpen ? "Collapse" : "Expand"}
            >
              <svg
                viewBox="0 0 20 20"
                className={`h-4 w-4 transition-transform ${isOpen ? "rotate-90" : ""}`}
                fill="currentColor"
                aria-hidden
              >
                <path d="M7 5l5 5-5 5V5z" />
              </svg>
            </button>
          ) : (
            <span className="w-8 shrink-0" />
          )}
          <button
            type="button"
            onClick={() => setSelectedId(n.id)}
            className="flex min-w-0 flex-1 items-center gap-2 rounded-lg py-1.5 pl-1 pr-2 text-left transition"
          >
            <FolderIcon className="h-8 w-8 shrink-0" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold text-slate-800">{n.name}</span>
              <span className="text-[11px] font-medium text-slate-400">{n.productCount} products</span>
            </span>
            {!n.visible ? (
              <span className="shrink-0 rounded-md bg-slate-200/80 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-600">
                Hidden
              </span>
            ) : null}
            {n.featured ? (
              <span className="shrink-0 rounded-md bg-amber-100/90 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-800">
                Featured
              </span>
            ) : null}
          </button>
        </motion.div>
      );

      const kids =
        n.children.length > 0 && isOpen ? renderRows(n.children, depth + 1, n.id) : [];
      return [row, ...kids];
    });
  }

  const analytics = selected ? categoryAnalytics[selected.id] ?? [] : [];

  return (
    <section className="overflow-hidden rounded-[1.35rem] border border-sky-100/70 bg-gradient-to-br from-sky-50/50 via-white to-amber-50/30 shadow-[0_10px_48px_rgba(15,23,42,0.055)] backdrop-blur-[2px]">
      <header className="border-b border-slate-200/60 px-4 py-4 sm:px-6 sm:py-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <h2 className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl">Categories</h2>
            <p className="mt-1 max-w-xl text-sm leading-relaxed text-slate-500">
              Organize your catalog with nested groups, visibility, and featured highlights. Drag rows to
              reorder siblings; changes sync to the shop when visible categories are published.
            </p>
          </div>
          <div className="w-full lg:w-auto lg:min-w-[260px]">
            <label htmlFor="cat-search" className="sr-only">
              Search categories
            </label>
            <input
              id="cat-search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search categories…"
              className="h-11 w-full rounded-xl border border-slate-200/90 bg-white/80 px-3.5 text-sm text-slate-800 shadow-[inset_0_1px_2px_rgba(15,23,42,0.04)] outline-none ring-sky-300/30 placeholder:text-slate-400 focus:border-sky-300 focus:ring-2"
            />
          </div>
        </div>
        <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-end">
          <div className="min-w-0 flex-1">
            <label htmlFor="new-root-name" className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-400">
              New category name
            </label>
            <input
              id="new-root-name"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void addCategory(null, newName);
                }
              }}
              placeholder="e.g. Painting, Resin Art…"
              maxLength={120}
              className="h-11 w-full rounded-xl border border-slate-200/90 bg-white/90 px-3.5 text-sm text-slate-800 outline-none ring-sky-300/30 focus:border-sky-300 focus:ring-2"
            />
          </div>
          <button
            type="button"
            disabled={busy === "add" || !newName.trim()}
            onClick={() => void addCategory(null, newName)}
            className="h-11 shrink-0 rounded-xl bg-gradient-to-r from-sky-500 to-sky-600 px-6 text-sm font-semibold text-white shadow-[0_4px_20px_rgba(14,165,233,0.35)] transition hover:brightness-[1.03] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-45"
          >
            {busy === "add" ? "Adding…" : "Add category"}
          </button>
        </div>
        {error ? <p className="mt-3 text-sm font-medium text-red-600">{error}</p> : null}
      </header>

      <div className="grid lg:grid-cols-[minmax(0,1.15fr)_minmax(300px,1fr)] lg:divide-x lg:divide-slate-200/50">
        <div className="max-h-[min(52vh,28rem)] overflow-y-auto overscroll-contain p-3 sm:p-4">
          {categories.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200/80 bg-white/40 py-12 text-center text-sm text-slate-500">
              No categories yet. Add a root category to get started.
            </div>
          ) : (
            <div className="space-y-0.5">{renderRows(filteredTree, 0, null)}</div>
          )}
        </div>

        <aside className="flex flex-col border-t border-slate-200/50 bg-white/25 p-4 sm:p-5 lg:border-t-0">
          {!selected ? (
            <p className="py-10 text-center text-sm text-slate-500">Select a category to edit details.</p>
          ) : (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <label htmlFor="cat-detail-name" className="sr-only">
                    Category name
                  </label>
                  <input
                    ref={nameInputRef}
                    id="cat-detail-name"
                    key={selected.id}
                    defaultValue={selected.name}
                    onBlur={(e) => {
                      const v = e.target.value.trim();
                      if (v && v !== selected.name) void patchCategory(selected.id, { name: v });
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") e.currentTarget.blur();
                    }}
                    className="w-full border-b border-transparent bg-transparent text-lg font-bold tracking-tight text-slate-900 outline-none transition placeholder:text-slate-300 focus:border-sky-300"
                  />
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center rounded-full bg-sky-100/80 px-2.5 py-0.5 text-xs font-semibold text-sky-800">
                      {selected.productCount} products
                    </span>
                    {selected.visible && selected.productCount > 0 ? (
                      <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-100">
                        Active
                      </span>
                    ) : null}
                    {selected.productCount === 0 ? (
                      <span className="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-900 ring-1 ring-amber-100/80">
                        Empty
                      </span>
                    ) : null}
                    {!selected.visible ? (
                      <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                        Hidden from shop
                      </span>
                    ) : null}
                  </div>
                </div>
              </div>

              <div className="my-5 h-px bg-gradient-to-r from-transparent via-slate-200 to-transparent" />

              <div className="relative overflow-hidden rounded-2xl border border-slate-200/60 bg-gradient-to-b from-white to-slate-50/80 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.8)]">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                  Category preview
                </p>
                <div className="relative mt-3 aspect-[16/10] w-full overflow-hidden rounded-xl bg-gradient-to-br from-slate-100 to-sky-50/50 ring-1 ring-slate-200/60">
                  {(() => {
                    const thumb = selected.image ?? selected.previewImage;
                    if (!thumb) {
                      return (
                        <div className="flex h-full items-center justify-center text-sm text-slate-400">
                          No image set
                        </div>
                      );
                    }
                    if (thumb.startsWith("/")) {
                      return (
                        <Image
                          src={thumb}
                          alt=""
                          fill
                          className="object-cover"
                          sizes="(max-width: 768px) 100vw, 360px"
                        />
                      );
                    }
                    return (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={thumb} alt="" className="h-full w-full object-cover" />
                    );
                  })()}
                </div>
                <label htmlFor="cat-image-url" className="mt-3 block text-xs font-medium text-slate-500">
                  Image URL
                </label>
                <input
                  id="cat-image-url"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  onBlur={() => {
                    const v = imageUrl.trim();
                    const next = v || null;
                    const cur = selected.image;
                    if (next !== cur && (next ?? "") !== (cur ?? "")) {
                      void patchCategory(selected.id, { image: next });
                    }
                  }}
                  placeholder="https://… or /images/…"
                  className="mt-1 w-full rounded-lg border border-slate-200/80 bg-white/90 px-3 py-2 text-xs text-slate-800 outline-none focus:border-sky-300 focus:ring-1 focus:ring-sky-200"
                />
              </div>

              <div className="mt-5 space-y-4">
                <div className="flex items-center justify-between gap-3 rounded-xl bg-white/60 px-3 py-2.5 ring-1 ring-slate-200/50">
                  <div>
                    <p className="text-sm font-semibold text-slate-800">Visible on storefront</p>
                    <p className="text-xs text-slate-500">Hidden categories stay in admin for assignments.</p>
                  </div>
                  <Toggle
                    checked={selected.visible}
                    disabled={!!busy}
                    label="Visible on storefront"
                    onChange={(v) => void patchCategory(selected.id, { visible: v })}
                  />
                </div>
                <div className="flex items-center justify-between gap-3 rounded-xl bg-white/60 px-3 py-2.5 ring-1 ring-slate-200/50">
                  <div>
                    <p className="text-sm font-semibold text-slate-800">Featured category</p>
                    <p className="text-xs text-slate-500">Featured groups sort first in the shop.</p>
                  </div>
                  <Toggle
                    checked={selected.featured}
                    disabled={!!busy}
                    label="Featured category"
                    onChange={(v) => void patchCategory(selected.id, { featured: v })}
                  />
                </div>
              </div>

              <div className="mt-6">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                  Performance (7 days, paid revenue)
                </p>
                <div className="mt-2 rounded-xl border border-slate-200/50 bg-white/70 p-2 shadow-sm">
                  <Sparkline points={analytics} />
                </div>
              </div>

              <div className="mt-6 flex flex-wrap gap-2 border-t border-slate-200/50 pt-5">
                <button
                  type="button"
                  onClick={() => nameInputRef.current?.focus()}
                  className="rounded-xl border border-slate-200/90 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:border-sky-200 hover:bg-sky-50/50"
                >
                  Edit name
                </button>
                <button
                  type="button"
                  onClick={() => void removeCategory(selected)}
                  disabled={busy === "del"}
                  className="rounded-xl border border-red-100 bg-red-50/80 px-4 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-100 disabled:opacity-50"
                >
                  Delete
                </button>
              </div>

              <div className="mt-5 rounded-xl bg-slate-50/80 p-3 ring-1 ring-slate-200/40">
                <p className="text-xs font-semibold text-slate-700">Add subcategory</p>
                <p className="mt-0.5 text-[11px] text-slate-500">Creates a nested group under “{selected.name}”.</p>
                <form
                  className="mt-2 flex flex-col gap-2 sm:flex-row"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void addCategory(selected.id, subName);
                  }}
                >
                  <input
                    value={subName}
                    onChange={(e) => setSubName(e.target.value)}
                    placeholder="e.g. Acrylic, Watercolor…"
                    maxLength={120}
                    className="h-10 min-w-0 flex-1 rounded-lg border border-slate-200/90 bg-white px-3 text-sm outline-none focus:border-sky-300 focus:ring-1 focus:ring-sky-200"
                  />
                  <button
                    type="submit"
                    disabled={busy === "add" || !subName.trim()}
                    className="h-10 shrink-0 rounded-lg bg-slate-900 px-4 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-45"
                  >
                    Add subcategory
                  </button>
                </form>
              </div>
            </>
          )}
        </aside>
      </div>
    </section>
  );
}

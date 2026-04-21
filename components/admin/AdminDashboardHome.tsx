import Image from "next/image";
import Link from "next/link";
import { AdminAddProductForm } from "@/components/admin/AdminAddProductForm";
import { AdminCategoryPanel } from "@/components/admin/AdminCategoryPanel";
import { AdminProductInventory } from "@/components/admin/AdminProductInventory";
import type { AdminDashboardData } from "@/lib/admin-data";

function formatMoney(n: number) {
  return `Rs ${n.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
}

/** next/image only allows configured remote hosts; use <img> for absolute / protocol-relative URLs. */
function isPublicRelativeImage(src: string) {
  return src.startsWith("/") && !src.startsWith("//");
}

function SalesChart({ days }: { days: AdminDashboardData["chartDays"] }) {
  const w = 640;
  const h = 220;
  const padX = 28;
  const padY = 20;
  const innerW = w - padX * 2;
  const innerH = h - padY * 2;
  const revenues = days.map((d) => d.revenue);
  const orders = days.map((d) => d.orders);
  const maxR = Math.max(...revenues, 1);
  const maxO = Math.max(...orders, 1);
  const n = Math.max(days.length, 2);
  const step = innerW / (n - 1);

  const linePoints = (vals: number[], max: number) =>
    vals.map((v, i) => {
      const x = padX + i * step;
      const y = padY + innerH - (v / max) * innerH;
      return [x, y] as const;
    });

  const ptsRev = linePoints(revenues, maxR);
  const ptsOrd = linePoints(
    orders.map((o) => o * (maxR / maxO)),
    maxR
  );

  const smooth = (pts: readonly (readonly [number, number])[]) => {
    if (pts.length === 0) return "";
    if (pts.length === 1) return `M ${pts[0][0]} ${pts[0][1]}`;
    let d = `M ${pts[0][0]} ${pts[0][1]}`;
    for (let i = 0; i < pts.length - 1; i += 1) {
      const [x0, y0] = pts[i];
      const [x1, y1] = pts[i + 1];
      const c1x = x0 + (x1 - x0) * 0.45;
      const c2x = x0 + (x1 - x0) * 0.55;
      d += ` C ${c1x} ${y0}, ${c2x} ${y1}, ${x1} ${y1}`;
    }
    return d;
  };

  const dRev = smooth(ptsRev);
  const dOrd = smooth(ptsOrd);
  const areaD = `${dRev} L ${padX + innerW} ${padY + innerH} L ${padX} ${padY + innerH} Z`;

  return (
    <div className="relative mx-auto w-full max-w-[640px] overflow-hidden rounded-xl bg-adm-fog/35 sm:rounded-2xl">
      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="mx-auto block h-[150px] w-full max-h-[220px] sm:h-[190px] lg:h-[220px]"
        preserveAspectRatio="xMidYMid meet"
        aria-hidden
      >
        <defs>
          <linearGradient id="admFillBlue" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgb(91, 141, 239)" stopOpacity="0.25" />
            <stop offset="100%" stopColor="rgb(91, 141, 239)" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="admLineOrange" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#f6b08c" />
            <stop offset="100%" stopColor="#e8956f" />
          </linearGradient>
        </defs>
        <path d={areaD} fill="url(#admFillBlue)" />
        <path
          d={dRev}
          fill="none"
          stroke="rgb(91, 141, 239)"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d={dOrd}
          fill="none"
          stroke="url(#admLineOrange)"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={0.9}
        />
      </svg>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-[11px] font-semibold sm:absolute sm:right-3 sm:top-3 sm:mt-0 lg:right-4 lg:top-4">
        <span className="flex items-center gap-1.5 text-adm-blue">
          <span className="h-2 w-2 shrink-0 rounded-full bg-adm-blue" /> Revenue
        </span>
        <span className="flex items-center gap-1.5 text-adm-coral">
          <span className="h-2 w-2 shrink-0 rounded-full bg-adm-coral" /> Orders (scaled)
        </span>
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const s = status.toLowerCase();
  let cls = "bg-slate-100 text-slate-600";
  if (s.includes("pending")) cls = "bg-teal-50 text-teal-700 ring-1 ring-teal-100";
  else if (s.includes("ship")) cls = "bg-adm-blue-soft text-adm-blue ring-1 ring-adm-blue/15";
  else if (s.includes("complete") || s.includes("deliver")) cls = "bg-adm-peach text-adm-coral ring-1 ring-orange-100";
  return (
    <span className={`inline-flex max-w-full rounded-full px-2.5 py-1 text-[11px] font-semibold leading-tight ${cls}`}>
      {status}
    </span>
  );
}

export function AdminDashboardHome({ data }: { data: AdminDashboardData }) {
  const visitorHint = Math.min(999, data.productCount * 6 + data.orderCount * 4 + 42);
  const categorySelectOptions = data.categories.map((c) => ({ id: c.id, name: c.name }));

  return (
    <div className="space-y-5 sm:space-y-6 lg:space-y-8">
      {/* Stat cards */}
      <section
        id="dashboard"
        className="grid grid-cols-1 gap-3 scroll-mt-28 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4"
      >
        <article className="relative overflow-hidden rounded-xl border border-white/60 bg-white/90 p-4 shadow-adm-card backdrop-blur-sm sm:rounded-2xl sm:p-5">
          <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-adm-peach/40 blur-2xl" />
          <p className="text-xs font-semibold uppercase tracking-wider text-adm-muted">Monthly sales</p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-adm-ink">{formatMoney(data.monthlySales)}</p>
          <p className="mt-1 text-[11px] text-adm-muted">Paid orders this month</p>
          <span className="absolute bottom-4 right-4 flex h-10 w-10 items-center justify-center rounded-xl bg-adm-peach text-lg">
            🛍️
          </span>
        </article>
        <article className="relative overflow-hidden rounded-xl border border-white/60 bg-white/90 p-4 shadow-adm-card backdrop-blur-sm sm:rounded-2xl sm:p-5">
          <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-emerald-100/50 blur-2xl" />
          <p className="text-xs font-semibold uppercase tracking-wider text-adm-muted">Weekly revenue</p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-adm-ink">{formatMoney(data.weeklyRevenue)}</p>
          <p className="mt-1 text-[11px] text-adm-muted">Last 7 days (paid)</p>
          <span className="absolute bottom-4 right-4 flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-lg">
            📄
          </span>
        </article>
        <article className="relative overflow-hidden rounded-xl border border-white/60 bg-white/90 p-4 shadow-adm-card backdrop-blur-sm sm:rounded-2xl sm:p-5">
          <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-adm-blue-soft blur-2xl" />
          <p className="text-xs font-semibold uppercase tracking-wider text-adm-muted">New orders</p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-adm-ink">{data.newOrdersWeek}</p>
          <p className="mt-1 text-[11px] text-adm-muted">Placed in the last week</p>
          <span className="absolute bottom-4 right-4 flex h-10 w-10 items-center justify-center rounded-xl bg-adm-blue-soft text-lg">
            📦
          </span>
        </article>
        <article className="relative overflow-hidden rounded-xl border border-white/60 bg-white/90 p-4 shadow-adm-card backdrop-blur-sm sm:rounded-2xl sm:p-5">
          <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-adm-lilac/40 blur-2xl" />
          <p className="text-xs font-semibold uppercase tracking-wider text-adm-muted">Engagement</p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-adm-ink">{visitorHint}</p>
          <p className="mt-1 text-[11px] text-adm-muted">Catalog activity index (demo)</p>
          <span className="absolute bottom-4 right-4 flex h-10 w-10 items-center justify-center rounded-xl bg-adm-lilac/60 text-lg">
            👤
          </span>
        </article>
      </section>

      <div className="grid items-start gap-5 sm:gap-6 xl:grid-cols-12 2xl:grid-cols-1">
        {/* Chart: narrow column + fixed max chart width — avoids a half-screen “empty” card on ultrawide */}
        <section className="min-w-0 w-full xl:col-span-5 2xl:col-span-1">
          <div className="rounded-xl border border-white/60 bg-white/90 p-4 shadow-adm-card backdrop-blur-sm sm:rounded-2xl sm:p-6">
            <div className="mb-3 flex flex-col gap-2 sm:mb-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-3">
              <div>
                <h2 className="text-base font-bold text-adm-ink">Sales overview</h2>
                <p className="text-xs text-adm-muted">Last 14 days · revenue &amp; order curve</p>
              </div>
              <span className="rounded-full bg-adm-fog px-3 py-1 text-[11px] font-semibold text-adm-muted">
                Daily view
              </span>
            </div>
            <SalesChart days={data.chartDays} />
          </div>
        </section>

        {/* Catalog — wider column on xl; full width row below chart on 2xl */}
        <section className="min-w-0 w-full space-y-5 sm:space-y-6 xl:col-span-7 2xl:col-span-1">
          <div
            id="products"
            className="scroll-mt-28 rounded-xl border border-white/60 bg-white/90 p-4 shadow-adm-card backdrop-blur-sm sm:rounded-2xl sm:p-6"
          >
            <h2 className="text-base font-bold text-adm-ink">Products</h2>
            <p className="text-xs text-adm-muted">Add items to the live catalog. Best sellers by units sold:</p>
            <div className="mt-4 space-y-3">
              {data.bestSellers.length === 0 ? (
                <p className="rounded-xl bg-adm-fog py-6 text-center text-sm text-adm-muted">No sales data yet.</p>
              ) : (
                data.bestSellers.map((p, i) => (
                  <div
                    key={p.id}
                    className="flex items-center gap-3 rounded-xl border border-adm-line/80 bg-adm-fog/40 p-2.5"
                  >
                    <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-white shadow-sm">
                      {isPublicRelativeImage(p.image) ? (
                        <Image src={p.image} alt="" fill className="object-cover" sizes="56px" />
                      ) : (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={p.image}
                          alt=""
                          className="absolute inset-0 h-full w-full object-cover"
                        />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-adm-ink">{p.name}</p>
                      <p className="text-xs text-adm-muted">{formatMoney(p.price)}</p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2 py-1 text-[11px] font-bold ${
                        i % 2 === 0 ? "bg-adm-peach text-adm-coral" : "bg-adm-blue-soft text-adm-blue"
                      }`}
                    >
                      {p.performancePct}%
                    </span>
                  </div>
                ))
              )}
            </div>
            <AdminAddProductForm categories={categorySelectOptions} />
            <div className="mt-4 flex flex-col gap-2 sm:flex-row">
              <Link
                href="/shop"
                className="inline-flex min-h-[48px] flex-1 touch-manipulation items-center justify-center rounded-xl border border-adm-line bg-white px-4 py-3 text-center text-xs font-bold uppercase tracking-wide text-adm-ink transition active:bg-adm-fog sm:min-h-0 sm:py-2.5 sm:hover:border-adm-blue/30"
              >
                Open shop (customer view)
              </Link>
              <Link
                href="/#browse"
                className="inline-flex min-h-[48px] flex-1 touch-manipulation items-center justify-center rounded-xl border border-adm-line bg-white px-4 py-3 text-center text-xs font-bold uppercase tracking-wide text-adm-ink transition active:bg-adm-fog sm:min-h-0 sm:py-2.5 sm:hover:border-adm-blue/30"
              >
                Home catalog
              </Link>
            </div>
          </div>

          <div
            id="inventory"
            className="scroll-mt-28 rounded-xl border border-white/60 bg-white/90 p-4 shadow-adm-card backdrop-blur-sm sm:rounded-2xl sm:p-6"
          >
            <h2 className="text-base font-bold text-adm-ink">Manage inventory</h2>
            <p className="text-xs text-adm-muted">
              Stock, visibility, and removal (items with order history are hidden, not deleted).
            </p>
            <AdminProductInventory products={data.manageableProducts} />
          </div>

          <div id="categories" className="scroll-mt-28">
            <AdminCategoryPanel categories={data.categories} categoryAnalytics={data.categoryAnalytics} />
          </div>
        </section>
      </div>

      <div className="grid items-start gap-5 sm:gap-6 lg:grid-cols-2 xl:grid-cols-3">
        <section
          id="orders"
          className="min-w-0 scroll-mt-28 rounded-xl border border-white/60 bg-white/90 p-4 shadow-adm-card backdrop-blur-sm sm:rounded-2xl sm:p-6 xl:col-span-2"
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-adm-ink">Recent orders</h2>
              <p className="text-xs text-adm-muted">Latest activity</p>
            </div>
            <span className="text-[11px] font-semibold text-adm-muted">{data.orderCount} total</span>
          </div>

          {/* Mobile: stacked cards */}
          <div className="space-y-3 md:hidden">
            {data.recentOrders.length === 0 ? (
              <p className="rounded-xl bg-adm-fog py-10 text-center text-sm text-adm-muted">No orders yet.</p>
            ) : (
              data.recentOrders.map((o) => (
                <div
                  key={o.id}
                  className="rounded-xl border border-adm-line/60 bg-adm-fog/30 p-4 active:bg-adm-fog/50"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-mono text-xs font-bold text-adm-ink">{o.orderNumber}</p>
                    <StatusBadge status={o.status} />
                  </div>
                  <p className="mt-2 text-sm text-adm-muted">{o.customer}</p>
                  <p className="mt-2 text-lg font-bold text-adm-ink">{formatMoney(o.total)}</p>
                </div>
              ))
            )}
          </div>

          {/* Tablet+ : table */}
          <div className="hidden overflow-x-auto rounded-xl border border-adm-line/60 md:block">
            <table className="w-full min-w-[520px] text-left text-sm">
              <thead>
                <tr className="border-b border-adm-line bg-adm-fog/50 text-[11px] font-semibold uppercase tracking-wider text-adm-muted">
                  <th className="px-4 py-3">Order ID</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {data.recentOrders.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-10 text-center text-adm-muted">
                      No orders yet.
                    </td>
                  </tr>
                ) : (
                  data.recentOrders.map((o) => (
                    <tr key={o.id} className="border-b border-adm-line/50 last:border-0">
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-adm-ink">{o.orderNumber}</td>
                      <td className="px-4 py-3 text-adm-muted">{o.customer}</td>
                      <td className="px-4 py-3 font-semibold text-adm-ink">{formatMoney(o.total)}</td>
                      <td className="px-4 py-3">
                        <StatusBadge status={o.status} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <div className="mt-4 hidden text-right md:block">
            <span className="text-xs font-semibold text-adm-blue">Scroll table horizontally if needed →</span>
          </div>
        </section>

        <section
          id="customers"
          className="min-w-0 scroll-mt-28 rounded-xl border border-white/60 bg-white/90 p-4 shadow-adm-card backdrop-blur-sm sm:rounded-2xl sm:p-6"
        >
          <h2 className="text-base font-bold text-adm-ink">Top customers</h2>
          <p className="text-xs text-adm-muted">By lifetime spend</p>
          <ul className="mt-4 space-y-3">
            {data.topCustomers.length === 0 ? (
              <li className="rounded-xl bg-adm-fog py-8 text-center text-sm text-adm-muted">No customer orders</li>
            ) : (
              data.topCustomers.map((c, idx) => (
                <li
                  key={c.userId}
                  className="flex min-h-[56px] items-center gap-3 rounded-xl border border-adm-line/60 bg-adm-fog/30 p-3"
                >
                  {c.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={c.image} alt="" className="h-11 w-11 rounded-full object-cover ring-2 ring-white" />
                  ) : (
                    <span className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-adm-blue/80 to-violet-400 text-sm font-bold text-white ring-2 ring-white">
                      {(c.name || c.email || "?").slice(0, 1).toUpperCase()}
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-adm-ink">{c.name}</p>
                    <p className="text-[11px] text-adm-muted">
                      {c.orderCount} orders · #{idx + 1}
                    </p>
                  </div>
                  <p className="shrink-0 text-sm font-bold text-adm-blue">{formatMoney(c.revenue)}</p>
                </li>
              ))
            )}
          </ul>
        </section>
      </div>

      {/* Low stock + placeholders */}
      <div className="grid items-start gap-5 sm:gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-white/60 bg-white/90 p-4 shadow-adm-card backdrop-blur-sm sm:rounded-2xl sm:p-6">
          <h2 className="text-base font-bold text-adm-ink">Low stock watch</h2>
          <p className="text-xs text-adm-muted">Products at ≤10 units</p>
          <ul className="mt-4 space-y-2">
            {data.lowStockProducts.length === 0 ? (
              <li className="rounded-xl bg-adm-mint/40 py-6 text-center text-sm text-teal-800/80">All stocked up</li>
            ) : (
              data.lowStockProducts.map((p) => (
                <li
                  key={p.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-adm-line/60 px-3 py-2"
                >
                  <span className="truncate text-sm font-medium text-adm-ink">{p.name}</span>
                  <span className="shrink-0 rounded-full bg-adm-peach px-2 py-0.5 text-[11px] font-bold text-adm-coral">
                    {p.stock} left
                  </span>
                </li>
              ))
            )}
          </ul>
        </section>

        <section
          id="reports"
          className="scroll-mt-28 rounded-xl border border-white/60 bg-gradient-to-br from-white/95 to-adm-blue-soft/30 p-4 shadow-adm-card backdrop-blur-sm sm:rounded-2xl sm:p-6"
        >
          <h2 className="text-base font-bold text-adm-ink">Reports</h2>
          <p className="mt-2 text-sm leading-relaxed text-adm-muted">
            Export sales, tax, and inventory reports here in a future update. Connect Google Analytics for real visitor
            counts.
          </p>
          <button
            type="button"
            className="mt-4 flex min-h-[48px] touch-manipulation items-center justify-center rounded-xl bg-white/80 px-4 py-3 text-xs font-bold uppercase tracking-wide text-adm-muted ring-1 ring-adm-line sm:min-h-0 sm:py-2"
            disabled
          >
            Coming soon
          </button>
        </section>
      </div>

      <section
        id="settings"
        className="scroll-mt-28 rounded-xl border border-dashed border-adm-line bg-white/50 p-4 text-center text-sm text-adm-muted sm:rounded-2xl sm:p-6"
      >
        Settings panel placeholder — use <code className="rounded bg-adm-fog px-1.5 py-0.5 text-xs">.env.local</code>{" "}
        for Stripe, auth, and database.
      </section>
    </div>
  );
}

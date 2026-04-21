import { prisma } from "@/lib/prisma";
import { resolveProductDisplayImage } from "@/lib/product-display-image";

export type ChartDay = { label: string; revenue: number; orders: number };

export type BestSellerRow = {
  id: string;
  name: string;
  /** Resolved URL (never missing local prime frames). */
  image: string;
  price: number;
  unitsSold: number;
  performancePct: number;
};

export type TopCustomerRow = {
  userId: string;
  name: string;
  email: string | null;
  image: string | null;
  orderCount: number;
  revenue: number;
};

export type AdminDashboardData = {
  categoryCount: number;
  productCount: number;
  orderCount: number;
  monthlySales: number;
  weeklyRevenue: number;
  newOrdersWeek: number;
  chartDays: ChartDay[];
  bestSellers: BestSellerRow[];
  topCustomers: TopCustomerRow[];
  categories: {
    id: string;
    name: string;
    slug: string;
    productCount: number;
    childCount: number;
    parentId: string | null;
    visible: boolean;
    featured: boolean;
    image: string | null;
    sortOrder: number;
    previewImage: string | null;
  }[];
  categoryAnalytics: Record<string, { label: string; value: number }[]>;
  recentOrders: {
    id: string;
    orderNumber: string;
    customer: string;
    total: number;
    status: string;
  }[];
  lowStockProducts: { id: string; name: string; stock: number; image: string | null }[];
  manageableProducts: {
    id: string;
    name: string;
    stock: number;
    active: boolean;
    categoryName: string;
    categoryId: string;
    price: number;
  }[];
};

/** Safe fallback when the DB is unreachable so the admin shell can still render. */
export function emptyAdminDashboardData(): AdminDashboardData {
  return {
    categoryCount: 0,
    productCount: 0,
    orderCount: 0,
    monthlySales: 0,
    weeklyRevenue: 0,
    newOrdersWeek: 0,
    chartDays: [],
    bestSellers: [],
    topCustomers: [],
    categories: [],
    categoryAnalytics: {},
    recentOrders: [],
    lowStockProducts: [],
    manageableProducts: []
  };
}

function startOfDay(d: Date) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

export async function getAdminDashboardData(): Promise<AdminDashboardData> {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const weekAgo = new Date(now);
  weekAgo.setDate(weekAgo.getDate() - 7);
  const chartStart = new Date(now);
  chartStart.setDate(chartStart.getDate() - 13);
  chartStart.setHours(0, 0, 0, 0);
  const catTrendStart = new Date(now);
  catTrendStart.setDate(catTrendStart.getDate() - 6);
  catTrendStart.setHours(0, 0, 0, 0);

  const [
    categoryCount,
    productCount,
    orderCount,
    monthlyAgg,
    weeklyAgg,
    newOrdersWeek,
    ordersForChart,
    bestGroups,
    customerGroups,
    categories,
    recentOrdersRaw,
    lowStock,
    manageableRaw,
    catTrendItems
  ] = await Promise.all([
    prisma.category.count(),
    prisma.product.count({ where: { active: true } }),
    prisma.order.count(),
    prisma.order.aggregate({
      where: {
        createdAt: { gte: monthStart },
        paymentStatus: "PAID"
      },
      _sum: { total: true }
    }),
    prisma.order.aggregate({
      where: {
        createdAt: { gte: weekAgo },
        paymentStatus: "PAID"
      },
      _sum: { total: true }
    }),
    prisma.order.count({ where: { createdAt: { gte: weekAgo } } }),
    prisma.order.findMany({
      where: { createdAt: { gte: chartStart } },
      select: { createdAt: true, total: true }
    }),
    prisma.orderItem.groupBy({
      by: ["productId"],
      _sum: { quantity: true },
      orderBy: { _sum: { quantity: "desc" } },
      take: 6
    }),
    prisma.order.groupBy({
      by: ["userId"],
      _sum: { total: true },
      _count: { id: true },
      orderBy: { _sum: { total: "desc" } },
      take: 5
    }),
    prisma.category.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      include: { _count: { select: { products: true, children: true } } }
    }),
    prisma.order.findMany({
      take: 8,
      orderBy: { createdAt: "desc" },
      include: { user: { select: { name: true, email: true } } }
    }),
    prisma.product.findMany({
      where: { active: true, stock: { lte: 10 } },
      orderBy: { stock: "asc" },
      take: 5,
      select: { id: true, name: true, stock: true, image: true }
    }),
    prisma.product.findMany({
      take: 200,
      orderBy: { updatedAt: "desc" },
      select: {
        id: true,
        name: true,
        stock: true,
        active: true,
        price: true,
        category: { select: { id: true, name: true } }
      }
    }),
    prisma.orderItem.findMany({
      where: {
        order: {
          paymentStatus: "PAID",
          createdAt: { gte: catTrendStart }
        }
      },
      select: {
        lineTotal: true,
        product: { select: { categoryId: true } },
        order: { select: { createdAt: true } }
      }
    })
  ]);

  const dayBuckets = new Map<string, { revenue: number; orders: number }>();
  for (let i = 13; i >= 0; i -= 1) {
    const d = startOfDay(new Date(now));
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    dayBuckets.set(key, { revenue: 0, orders: 0 });
  }
  for (const o of ordersForChart) {
    const key = startOfDay(new Date(o.createdAt)).toISOString().slice(0, 10);
    const b = dayBuckets.get(key);
    if (b) {
      b.revenue += Number(o.total);
      b.orders += 1;
    }
  }
  const chartDays: ChartDay[] = [...dayBuckets.entries()].map(([key, v]) => ({
    label: key.slice(5),
    revenue: v.revenue,
    orders: v.orders
  }));

  const maxUnits = Math.max(1, bestGroups[0]?._sum.quantity ?? 1);
  const productIds = bestGroups.map((g) => g.productId);
  const products =
    productIds.length > 0
      ? await prisma.product.findMany({
          where: { id: { in: productIds } },
          select: { id: true, name: true, image: true, price: true, category: { select: { slug: true } } }
        })
      : [];
  const byId = new Map(products.map((p) => [p.id, p]));
  const bestSellers: BestSellerRow[] = bestGroups
    .map((g) => {
      const p = byId.get(g.productId);
      if (!p) return null;
      const units = g._sum.quantity ?? 0;
      return {
        id: p.id,
        name: p.name,
        image: resolveProductDisplayImage({
          image: p.image,
          categorySlug: p.category.slug,
          productId: p.id
        }),
        price: Number(p.price),
        unitsSold: units,
        performancePct: Math.min(100, Math.round((units / maxUnits) * 100))
      };
    })
    .filter((x): x is BestSellerRow => x !== null)
    .slice(0, 4);

  const userIds = customerGroups.map((c) => c.userId);
  const users =
    userIds.length > 0
      ? await prisma.user.findMany({
          where: { id: { in: userIds } },
          select: { id: true, name: true, email: true, image: true }
        })
      : [];
  const userById = new Map(users.map((u) => [u.id, u]));
  const topCustomers: TopCustomerRow[] = customerGroups.map((c) => {
    const u = userById.get(c.userId);
    return {
      userId: c.userId,
      name: u?.name ?? u?.email ?? "Customer",
      email: u?.email ?? null,
      image: u?.image ?? null,
      orderCount: c._count.id,
      revenue: Number(c._sum.total ?? 0)
    };
  });

  const statusLabel = (s: string) => {
    const map: Record<string, string> = {
      PENDING: "Pending",
      CONFIRMED: "Confirmed",
      PACKED: "Packed",
      SHIPPED: "Shipped",
      DELIVERED: "Completed",
      CANCELLED: "Cancelled"
    };
    return map[s] ?? s;
  };

  const recentOrders = recentOrdersRaw.map((o) => ({
    id: o.id,
    orderNumber: o.orderNumber,
    customer: o.user.name ?? o.user.email ?? "—",
    total: Number(o.total),
    status: statusLabel(o.status)
  }));

  const catDayKeys: string[] = [];
  for (let i = 0; i < 7; i += 1) {
    const d = new Date(catTrendStart);
    d.setDate(d.getDate() + i);
    catDayKeys.push(startOfDay(d).toISOString().slice(0, 10));
  }
  const catDayKeySet = new Set(catDayKeys);
  const trendByCat = new Map<string, Map<string, number>>();
  for (const it of catTrendItems) {
    const dayKey = startOfDay(new Date(it.order.createdAt)).toISOString().slice(0, 10);
    if (!catDayKeySet.has(dayKey)) continue;
    const cid = it.product.categoryId;
    if (!trendByCat.has(cid)) trendByCat.set(cid, new Map());
    const m = trendByCat.get(cid)!;
    m.set(dayKey, (m.get(dayKey) ?? 0) + Number(it.lineTotal));
  }
  const categoryAnalytics: Record<string, { label: string; value: number }[]> = {};
  for (const c of categories) {
    const m = trendByCat.get(c.id) ?? new Map();
    categoryAnalytics[c.id] = catDayKeys.map((key) => ({
      label: key.slice(5),
      value: Math.round((m.get(key) ?? 0) * 100) / 100
    }));
  }

  const categoryIds = categories.map((c) => c.id);
  const previewRows =
    categoryIds.length > 0
      ? await prisma.product.findMany({
          where: {
            categoryId: { in: categoryIds },
            active: true
          },
          select: {
            id: true,
            categoryId: true,
            image: true,
            category: { select: { slug: true } }
          },
          orderBy: { updatedAt: "desc" }
        })
      : [];
  const previewByCat = new Map<string, string>();
  for (const r of previewRows) {
    if (previewByCat.has(r.categoryId)) continue;
    previewByCat.set(
      r.categoryId,
      resolveProductDisplayImage({
        image: r.image,
        categorySlug: r.category.slug,
        productId: r.id
      })
    );
  }

  return {
    categoryCount,
    productCount,
    orderCount,
    monthlySales: Number(monthlyAgg._sum.total ?? 0),
    weeklyRevenue: Number(weeklyAgg._sum.total ?? 0),
    newOrdersWeek,
    chartDays,
    bestSellers,
    topCustomers,
    categories: categories.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      productCount: c._count.products,
      childCount: c._count.children,
      parentId: c.parentId,
      visible: c.visible,
      featured: c.featured,
      image: c.image,
      sortOrder: c.sortOrder,
      previewImage: previewByCat.get(c.id) ?? null
    })),
    categoryAnalytics,
    recentOrders,
    lowStockProducts: lowStock,
    manageableProducts: manageableRaw.map((p) => ({
      id: p.id,
      name: p.name,
      stock: p.stock,
      active: p.active,
      categoryName: p.category.name,
      categoryId: p.category.id,
      price: Number(p.price)
    }))
  };
}

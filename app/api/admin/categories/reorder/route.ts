import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-session";
import { prisma } from "@/lib/prisma";
import { revalidateCatalogPaths } from "@/lib/revalidate-catalog";

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: { parentId?: string | null; orderedIds?: string[] };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const orderedIds = Array.isArray(body.orderedIds) ? body.orderedIds.filter((x) => typeof x === "string") : [];
  if (orderedIds.length === 0) {
    return NextResponse.json({ error: "orderedIds is required." }, { status: 400 });
  }

  let parentId: string | null;
  if (body.parentId === null) {
    parentId = null;
  } else if (typeof body.parentId === "string" && body.parentId.trim()) {
    parentId = body.parentId.trim();
  } else {
    const first = await prisma.category.findUnique({
      where: { id: orderedIds[0] },
      select: { parentId: true }
    });
    if (!first) {
      return NextResponse.json({ error: "Category not found." }, { status: 400 });
    }
    parentId = first.parentId;
  }

  const rows = await prisma.category.findMany({
    where: { id: { in: orderedIds } },
    select: { id: true, parentId: true }
  });
  if (rows.length !== orderedIds.length) {
    return NextResponse.json({ error: "One or more categories were not found." }, { status: 400 });
  }
  for (const r of rows) {
    const same =
      (r.parentId === null && parentId === null) ||
      (r.parentId !== null && r.parentId === parentId);
    if (!same) {
      return NextResponse.json(
        { error: "All reordered categories must share the same parent." },
        { status: 400 }
      );
    }
  }

  await prisma.$transaction(
    orderedIds.map((cid, index) =>
      prisma.category.update({
        where: { id: cid },
        data: { sortOrder: index }
      })
    )
  );

  revalidateCatalogPaths();

  return NextResponse.json({ ok: true });
}

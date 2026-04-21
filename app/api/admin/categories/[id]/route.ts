import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-session";
import { categoryDescendantIds, findSiblingNameConflict } from "@/lib/category-admin";
import { prisma } from "@/lib/prisma";
import { revalidateCatalogPaths } from "@/lib/revalidate-catalog";
import { uniqueCategorySlug } from "@/lib/unique-slug";

type RouteContext = { params: { id: string } };

export async function PATCH(request: Request, context: RouteContext) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = context.params;

  let body: {
    name?: string;
    visible?: boolean;
    featured?: boolean;
    image?: string | null;
    parentId?: string | null;
    sortOrder?: number;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const existing = await prisma.category.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Category not found." }, { status: 404 });
  }

  const normalizeParent = (v: string | null | undefined): string | null | undefined => {
    if (v === undefined) return undefined;
    if (v === null) return null;
    const t = v.trim();
    return t ? t : null;
  };

  const nextParent =
    normalizeParent(body.parentId) === undefined ? existing.parentId : normalizeParent(body.parentId)!;

  const nextName =
    typeof body.name === "string" ? body.name.trim() : existing.name;

  const data: {
    name?: string;
    slug?: string;
    visible?: boolean;
    featured?: boolean;
    image?: string | null;
    parentId?: string | null;
    sortOrder?: number;
  } = {};

  if (typeof body.name === "string") {
    if (!nextName || nextName.length > 120) {
      return NextResponse.json({ error: "Name is required (max 120 characters)." }, { status: 400 });
    }
  }

  if (body.parentId !== undefined) {
    if (nextParent === id) {
      return NextResponse.json({ error: "A category cannot be its own parent." }, { status: 400 });
    }
    if (nextParent) {
      const parent = await prisma.category.findUnique({ where: { id: nextParent } });
      if (!parent) {
        return NextResponse.json({ error: "Parent category not found." }, { status: 400 });
      }
      const descendants = await categoryDescendantIds(id);
      if (descendants.has(nextParent)) {
        return NextResponse.json(
          { error: "Cannot move a category under one of its descendants." },
          { status: 400 }
        );
      }
    }
  }

  const finalParent = body.parentId !== undefined ? nextParent : existing.parentId;
  const finalName = body.name !== undefined ? nextName : existing.name;

  if (body.name !== undefined || body.parentId !== undefined) {
    const conflict = await findSiblingNameConflict(finalName, finalParent, id);
    if (conflict) {
      return NextResponse.json(
        { error: "A sibling category with this name already exists under the same parent." },
        { status: 409 }
      );
    }
  }

  if (typeof body.name === "string") {
    data.name = finalName;
    if (finalName !== existing.name) {
      data.slug = await uniqueCategorySlug(finalName);
    }
  }

  if (typeof body.visible === "boolean") data.visible = body.visible;
  if (typeof body.featured === "boolean") data.featured = body.featured;
  if (body.image !== undefined) {
    data.image =
      typeof body.image === "string" && body.image.trim() ? body.image.trim() : null;
  }

  if (body.parentId !== undefined) {
    data.parentId = nextParent;
  }

  if (typeof body.sortOrder === "number" && Number.isFinite(body.sortOrder)) {
    data.sortOrder = Math.max(0, Math.floor(body.sortOrder));
  }

  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: "No valid fields to update." }, { status: 400 });
  }

  const category = await prisma.category.update({
    where: { id },
    data
  });

  revalidateCatalogPaths();

  return NextResponse.json({
    category: {
      id: category.id,
      name: category.name,
      slug: category.slug,
      parentId: category.parentId,
      visible: category.visible,
      featured: category.featured,
      image: category.image,
      sortOrder: category.sortOrder
    }
  });
}

export async function DELETE(_request: Request, context: RouteContext) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = context.params;

  const category = await prisma.category.findUnique({
    where: { id },
    include: { _count: { select: { products: true, children: true } } }
  });

  if (!category) {
    return NextResponse.json({ error: "Category not found." }, { status: 404 });
  }

  if (category._count.children > 0) {
    return NextResponse.json(
      { error: "Remove or move subcategories before deleting this category." },
      { status: 409 }
    );
  }

  if (category._count.products > 0) {
    return NextResponse.json(
      {
        error:
          "This category still has products. Delete or move those products first, or remove them from the storefront."
      },
      { status: 409 }
    );
  }

  await prisma.category.delete({ where: { id } });

  revalidateCatalogPaths();

  return NextResponse.json({ ok: true });
}

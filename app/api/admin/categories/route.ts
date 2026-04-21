import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-session";
import { findSiblingNameConflict, nextSiblingSortOrder } from "@/lib/category-admin";
import { prisma } from "@/lib/prisma";
import { revalidateCatalogPaths } from "@/lib/revalidate-catalog";
import { uniqueCategorySlug } from "@/lib/unique-slug";

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: { name?: string; parentId?: string | null; visible?: boolean; featured?: boolean; image?: string | null };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (!name || name.length > 120) {
    return NextResponse.json({ error: "Name is required (max 120 characters)." }, { status: 400 });
  }

  const parentId =
    typeof body.parentId === "string" && body.parentId.trim()
      ? body.parentId.trim()
      : body.parentId === null
        ? null
        : null;

  if (parentId) {
    const parent = await prisma.category.findUnique({ where: { id: parentId } });
    if (!parent) {
      return NextResponse.json({ error: "Parent category not found." }, { status: 400 });
    }
  }

  const conflict = await findSiblingNameConflict(name, parentId);
  if (conflict) {
    return NextResponse.json(
      { error: "A sibling category with this name already exists under the same parent." },
      { status: 409 }
    );
  }

  const slug = await uniqueCategorySlug(name);
  const sortOrder = await nextSiblingSortOrder(parentId);
  const visible = typeof body.visible === "boolean" ? body.visible : true;
  const featured = typeof body.featured === "boolean" ? body.featured : false;
  const image =
    typeof body.image === "string" && body.image.trim() ? body.image.trim() : null;

  const category = await prisma.category.create({
    data: {
      name,
      slug,
      productCount: 0,
      parentId,
      visible,
      featured,
      image,
      sortOrder
    }
  });

  revalidateCatalogPaths();

  return NextResponse.json({
    category: {
      id: category.id,
      name: category.name,
      slug: category.slug,
      productCount: 0,
      parentId: category.parentId,
      visible: category.visible,
      featured: category.featured,
      image: category.image,
      sortOrder: category.sortOrder
    }
  });
}

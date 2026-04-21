import { prisma } from "@/lib/prisma";

export async function categoryDescendantIds(rootId: string): Promise<Set<string>> {
  const out = new Set<string>();
  const queue = [rootId];
  while (queue.length) {
    const id = queue.shift()!;
    if (out.has(id)) continue;
    out.add(id);
    const kids = await prisma.category.findMany({
      where: { parentId: id },
      select: { id: true }
    });
    for (const k of kids) queue.push(k.id);
  }
  return out;
}

export async function findSiblingNameConflict(
  name: string,
  parentId: string | null,
  excludeId?: string
) {
  return prisma.category.findFirst({
    where: {
      name,
      parentId: parentId === null ? null : parentId,
      ...(excludeId ? { id: { not: excludeId } } : {})
    },
    select: { id: true }
  });
}

export async function nextSiblingSortOrder(parentId: string | null): Promise<number> {
  const agg = await prisma.category.aggregate({
    where: { parentId: parentId === null ? null : parentId },
    _max: { sortOrder: true }
  });
  return (agg._max.sortOrder ?? -1) + 1;
}

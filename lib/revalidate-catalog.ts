import { revalidatePath } from "next/cache";

/** Call after catalog mutations so shop / home pick up changes. */
export function revalidateCatalogPaths() {
  revalidatePath("/");
  revalidatePath("/shop");
  revalidatePath("/admin");
}

import { redirect } from "next/navigation";
import { findLensPortal } from "@/lib/data/towns";
import { portalHref } from "@/lib/routes";

/**
 * GET /lens/go?q=Brainerd, MN (or ?zip=56401) — redirects straight to the
 * community's portal, or back to the Lens search with a "not found" message.
 */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const query = (params.get("q") ?? params.get("zip") ?? "").trim();
  const found = query ? await findLensPortal(query) : null;
  if (found) redirect(portalHref(found.scid, found.zip));
  redirect(query ? `/lens?${new URLSearchParams({ q: query, missing: "1" })}` : "/lens");
}

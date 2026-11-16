import { findLensPortal } from "@/lib/data/towns";
import { badRequest, json, notFound, queryParam } from "../../_lib";

/** GET /api/towns/lens?q=56401 — the Service Center portal for an exact ZIP or town. */
export async function GET(request: Request) {
  const q = queryParam(request, "q");
  if (!q) return badRequest("Missing q");
  const portal = await findLensPortal(q);
  return portal ? json(portal) : notFound(`No community found for "${q}"`);
}

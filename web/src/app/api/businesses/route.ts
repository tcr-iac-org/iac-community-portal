import { getBusinesses } from "@/lib/data/portal";
import { badRequest, json, queryParam } from "../_lib";

/** GET /api/businesses?category=Hardware Retailers&scid=9 — directory listings. */
export async function GET(request: Request) {
  const category = queryParam(request, "category");
  const scid = queryParam(request, "scid");
  if (!category || !scid) return badRequest("category and scid are required");
  return json(await getBusinesses(category, scid));
}

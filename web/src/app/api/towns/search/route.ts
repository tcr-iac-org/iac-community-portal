import { searchTowns } from "@/lib/data/towns";
import { badRequest, json, queryParam } from "../../_lib";

/**
 * GET /api/towns/search?q=Brainerd, MN — resolves a city, "city, state" or
 * ZIP to one town (with its Service Center portal), several same-name towns,
 * or none. Replaces downloading the 13 MB town index in the browser.
 */
export async function GET(request: Request) {
  const q = queryParam(request, "q");
  if (!q) return badRequest("Missing q");
  return json(await searchTowns(q));
}

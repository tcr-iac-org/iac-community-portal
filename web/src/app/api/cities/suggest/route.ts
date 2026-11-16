import { getCitySuggestions } from "@/lib/data/towns";
import { json, queryParam } from "../../_lib";

/** GET /api/cities/suggest?q=bra — up to ~10 city/ZIP suggestions by name prefix. */
export async function GET(request: Request) {
  const q = queryParam(request, "q");
  return json(q.length < 2 ? [] : await getCitySuggestions(q));
}

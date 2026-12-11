import { getFullServiceArea, getIacBoundaries } from "@/lib/data/service-centers";
import { json } from "../_lib";

/**
 * GET /api/boundaries — outlines for the national map: every IAC's
 * precomputed hull plus the real dissolved Minneapolis-St Paul service area.
 */
export async function GET() {
  const [iacs, serviceArea] = await Promise.all([getIacBoundaries(), getFullServiceArea()]);
  return json({ iacs, serviceArea });
}

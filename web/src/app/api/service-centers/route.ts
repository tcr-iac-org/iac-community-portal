import { getScLocations, getServiceCenters } from "@/lib/data/service-centers";
import { json } from "../_lib";

/** GET /api/service-centers — every Service Center with its location and size. */
export async function GET() {
  const [centers, locations] = await Promise.all([getServiceCenters(), getScLocations()]);
  return json(
    Object.entries(centers).map(([scid, sc]) => ({
      scid,
      name: sc.name,
      zipCount: sc.zips.length,
      location: locations[scid] ?? null,
    })),
  );
}

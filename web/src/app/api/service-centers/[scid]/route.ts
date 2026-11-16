import {
  getPortalConfig,
  getScClassifications,
  getScLocation,
  getServiceCenter,
  getViabilityScores,
} from "@/lib/data/service-centers";
import { json, notFound } from "../../_lib";

/** GET /api/service-centers/:scid — one Service Center with everything known about it. */
export async function GET(_request: Request, ctx: RouteContext<"/api/service-centers/[scid]">) {
  const { scid } = await ctx.params;
  const sc = await getServiceCenter(scid);
  if (!sc) return notFound(`No Service Center ${scid}`);
  const [location, classifications, portal, viability] = await Promise.all([
    getScLocation(scid),
    getScClassifications(),
    getPortalConfig(scid),
    getViabilityScores(scid),
  ]);
  return json({
    scid,
    ...sc,
    location,
    classification: classifications[scid] ?? null,
    portal,
    viability,
  });
}

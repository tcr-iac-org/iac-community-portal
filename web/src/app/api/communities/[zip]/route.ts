import { getCommunity } from "@/lib/data/communities";
import { json, notFound } from "../../_lib";

/** GET /api/communities/:zip — the community (ZIP area) profile record. */
export async function GET(_request: Request, ctx: RouteContext<"/api/communities/[zip]">) {
  const { zip } = await ctx.params;
  const community = await getCommunity(zip);
  return community ? json(community) : notFound(`No community for ZIP ${zip}`);
}

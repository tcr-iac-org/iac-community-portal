import "server-only";
import { communitiesSchema, type Community } from "./schemas";
import { loadJson } from "./source";

const getCommunityMap = () => loadJson("community_data.json", communitiesSchema);

export async function getCommunity(zip: string): Promise<Community | null> {
  return (await getCommunityMap())[zip] ?? null;
}

export async function getCommunities(): Promise<Community[]> {
  return Object.values(await getCommunityMap());
}

export async function getCommunitiesForServiceCenter(scid: string): Promise<Community[]> {
  return (await getCommunities()).filter((c) => c.scid === scid);
}

/** Community records for a set of ZIPs (missing ZIPs are skipped). */
export async function getCommunitiesByZip(zips: string[]): Promise<Record<string, Community>> {
  const all = await getCommunityMap();
  return Object.fromEntries(zips.filter((z) => all[z]).map((z) => [z, all[z]]));
}

export type LandCoverTotals = { totals: [string, number][]; totalAcres: number };

/** Land cover summed across communities, largest first. */
export function aggregateLandCover(communities: Community[]): LandCoverTotals {
  const totals = new Map<string, number>();
  let totalAcres = 0;
  for (const c of communities) {
    for (const [name, acres] of Object.entries(c.landform ?? {})) {
      totals.set(name, (totals.get(name) ?? 0) + acres);
      totalAcres += acres;
    }
  }
  return { totals: [...totals].sort((a, b) => b[1] - a[1]), totalAcres };
}

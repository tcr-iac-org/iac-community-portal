import "server-only";
import {
  indexTowns,
  resolveLensQuery,
  resolveTownQuery,
  suggestCities,
  type IndexedTown,
  type TownResolution,
} from "../search";
import { cityLookupSchema, townIndexSchema, type TownRecord } from "./schemas";
import { getLivePortalScids, getZipToScid, resolvePortalTarget } from "./service-centers";
import { loadJson } from "./source";

let indexed: Promise<IndexedTown[]> | undefined;
const getTownIndex = () =>
  (indexed ??= loadJson("iac_town_lookup_index.json", townIndexSchema).then(indexTowns));

export type PortalTarget = { scid: string; zip: string; name: string };
export type TownSearchResult =
  | { type: "single"; record: TownRecord; target: PortalTarget | null }
  | Exclude<TownResolution, { type: "single" }>;

/** Map search: resolves a query and, for one town, which portal it belongs to. */
export async function searchTowns(query: string): Promise<TownSearchResult> {
  const result = resolveTownQuery(await getTownIndex(), query);
  if (result.type !== "single") return result;
  const { record } = result;
  const target = await resolvePortalTarget(record.representative_zip, record.lat, record.lon);
  return {
    type: "single",
    record,
    target: target && {
      scid: target.scid,
      zip: record.representative_zip || target.location.anchor_zip,
      name: target.location.name,
    },
  };
}

export async function findLensPortal(query: string) {
  return resolveLensQuery(await getTownIndex(), await getZipToScid(), query);
}

export async function getCitySuggestions(query: string) {
  const lookup = await loadJson("city_lookup.json", cityLookupSchema);
  const live = new Set(await getLivePortalScids());
  return suggestCities(lookup, query).map((s) => ({
    ...s,
    hasPortal: s.scid !== null && live.has(s.scid),
  }));
}

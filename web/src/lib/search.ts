/**
 * Pure search/matching logic ported from the legacy pages (iac_map.html,
 * lens.html, index.html). Kept free of data loading so it can be unit-tested
 * and reused unchanged when the data moves to a database.
 */
import type { ScLocation, TownRecord } from "./data/schemas";

/** Normalizes a place name for matching: "St. Cloud, MN" → "saint cloud mn". */
export function normalizePlace(value: unknown): string {
  return String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/\./g, "")
    .replace(/,/g, "")
    .replace(/\s+/g, " ")
    .replace(/^st /, "saint ")
    .replace(/^ste /, "sainte ")
    .replace(/^mt /, "mount ")
    .replace(/^ft /, "fort ");
}

export type IndexedTown = TownRecord & { key: string; cityState: string; cityKey: string };

export function indexTowns(records: TownRecord[]): IndexedTown[] {
  return records.map((r) => ({
    ...r,
    key: normalizePlace(r.search_key),
    cityState: normalizePlace(`${r.city} ${r.state}`),
    cityKey: normalizePlace(r.city),
  }));
}

export type TownResolution =
  | { type: "single"; record: TownRecord }
  | { type: "ambiguous"; matches: TownRecord[] }
  | { type: "none" };

const population = (r: TownRecord) => r.total_town_population ?? 0;

/** Among same-name matches the largest town wins (e.g. "Washington" → DC). */
function mostProminent<T extends TownRecord>(matches: T[]): T | null {
  return matches.reduce<T | null>(
    (best, r) => (!best || population(r) > population(best) ? r : best),
    null,
  );
}

function strip({ key: _k, cityState: _c, cityKey: _ck, ...record }: IndexedTown): TownRecord {
  return record;
}

/** Find-your-community search on the map page. */
export function resolveTownQuery(towns: IndexedTown[], query: string): TownResolution {
  const q = normalizePlace(query);
  if (!q) return { type: "none" };

  const exact =
    towns.find((r) => r.key === q) ??
    towns.find((r) => r.cityState === q) ??
    towns.find((r) => r.representative_zip === q.replace(/\s/g, ""));
  if (exact) return { type: "single", record: strip(exact) };

  const sameName = towns.filter((r) => r.cityKey === q);
  if (sameName.length === 1) return { type: "single", record: strip(sameName[0]) };
  if (sameName.length > 1) {
    return {
      type: "ambiguous",
      matches: sameName.map(strip).sort((a, b) => population(b) - population(a)),
    };
  }

  const prefix = towns.filter((r) => r.key.startsWith(q));
  const partial =
    mostProminent(prefix.filter((r) => r.service_status === "Active")) ?? mostProminent(prefix);
  return partial ? { type: "single", record: strip(partial) } : { type: "none" };
}

/** "Go to your Lens" search: exact matches only, resolved to a portal ZIP. */
export function resolveLensQuery(
  towns: IndexedTown[],
  zipToScid: Map<string, string>,
  query: string,
): { scid: string; zip: string } | null {
  const q = normalizePlace(query);
  if (!q) return null;
  const direct = zipToScid.get(q);
  if (direct) return { scid: direct, zip: q };

  let match = towns.find((r) => r.key === q) ?? towns.find((r) => r.cityState === q);
  if (!match) {
    const sameName = towns.filter((r) => r.cityKey === q);
    if (sameName.length === 1) match = sameName[0];
  }
  const zip = match?.representative_zip;
  const scid = zip ? zipToScid.get(zip) : undefined;
  return zip && scid ? { scid, zip } : null;
}

/** Closest Service Center within ~170 miles (2.5°), longitude scaled by latitude. */
export function nearestServiceCenter(
  locations: Record<string, ScLocation>,
  lat: number,
  lon: number,
  maxDegrees = 2.5,
): { scid: string; location: ScLocation } | null {
  let best: { scid: string; location: ScLocation; dist: number } | null = null;
  for (const [scid, location] of Object.entries(locations)) {
    const dLat = location.lat - lat;
    const dLon = (location.lng - lon) * Math.cos((lat * Math.PI) / 180);
    const dist = Math.hypot(dLat, dLon);
    if (!best || dist < best.dist) best = { scid, location, dist };
  }
  return best && best.dist <= maxDegrees ? { scid: best.scid, location: best.location } : null;
}

export type CitySuggestion = {
  city: string;
  state: string;
  zip: string;
  scid: string | null;
  scName: string | null;
};

/** Prefix suggestions from the city lookup (keys are lowercase city names). */
export function suggestCities(
  lookup: Record<string, Array<Omit<CitySuggestion, "scName"> & { sc: string | null }>>,
  query: string,
  limit = 10,
): CitySuggestion[] {
  const q = query.toLowerCase().trim();
  if (!q) return [];
  const results: CitySuggestion[] = [];
  for (const [key, entries] of Object.entries(lookup)) {
    if (key.startsWith(q)) {
      for (const e of entries) {
        results.push({ city: e.city, state: e.state, zip: e.zip, scid: e.scid, scName: e.sc });
      }
    }
    if (results.length >= limit) break;
  }
  return results;
}

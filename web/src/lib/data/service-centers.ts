import "server-only";
import { nearestServiceCenter } from "../search";
import {
  iacBoundariesSchema,
  portalConfigsSchema,
  scClassificationsSchema,
  scLocationsSchema,
  serviceAreaSchema,
  serviceCentersSchema,
  viabilityScoresSchema,
  type PortalConfig,
  type ScLocation,
  type ServiceCenter,
} from "./schemas";
import { loadJson } from "./source";
import { z } from "zod";

export const getServiceCenters = () => loadJson("service_centers.json", serviceCentersSchema);
export const getScLocations = () => loadJson("sc_locations.json", scLocationsSchema);
export const getScClassifications = () =>
  loadJson("sc_classification.json", scClassificationsSchema);
const getPortalConfigs = () => loadJson("portal/service_center_portals.json", portalConfigsSchema);
const getTradeAreaZipLists = () =>
  loadJson("portal/trade_area_zips.json", z.record(z.string(), z.array(z.string())));

export async function getServiceCenter(scid: string): Promise<ServiceCenter | null> {
  return (await getServiceCenters())[scid] ?? null;
}

export async function getScLocation(scid: string): Promise<ScLocation | null> {
  return (await getScLocations())[scid] ?? null;
}

/** "Brainerd Service Center" → "Brainerd". */
export const shortScName = (name: string) => name.replace(" Service Center", "");

/**
 * Header text for a Service Center portal. Centers without hand-written
 * portal copy get generic text built from their name (the legacy page fell
 * back to Brainerd's copy instead).
 */
export async function getPortalConfig(scid: string): Promise<PortalConfig | null> {
  const configured = (await getPortalConfigs())[scid];
  if (configured) return configured;
  const sc = await getServiceCenter(scid);
  if (!sc) return null;
  const short = shortScName(sc.name);
  return {
    name: sc.name,
    tagline2: `Serving the ${short} Region`,
    iacLine: "Information Age Community — Minneapolis · St Paul",
    vision1: "",
    vision2: "",
    tagline: `Connecting the ${short} Region to the Information Age`,
    videoId: "Gdl_vfZPQoQ",
  };
}

/** Service Centers with hand-written portal pages. */
export async function getLivePortalScids(): Promise<string[]> {
  return Object.keys(await getPortalConfigs());
}

/** Trade-area ZIPs used to filter the business directory (per John Sanger). */
export async function getTradeAreaZips(scid: string): Promise<string[]> {
  return (await getTradeAreaZipLists())[scid] ?? [];
}

let zipToScid: Promise<Map<string, string>> | undefined;
/** ZIP → owning Service Center, from service_centers.json. */
export function getZipToScid(): Promise<Map<string, string>> {
  zipToScid ??= getServiceCenters().then((centers) => {
    const map = new Map<string, string>();
    for (const [scid, sc] of Object.entries(centers)) {
      for (const z of sc.zips) map.set(z.zip, scid);
    }
    return map;
  });
  return zipToScid;
}

/**
 * Which Service Center portal a searched town belongs to: its ZIP's actual
 * trade-area jurisdiction first, else the geographically nearest center.
 */
export async function resolvePortalTarget(zip: string | null, lat: number, lon: number) {
  const locations = await getScLocations();
  const scid = zip ? (await getZipToScid()).get(zip) : undefined;
  if (scid && locations[scid]) return { scid, location: locations[scid] };
  return nearestServiceCenter(locations, lat, lon);
}

export const getIacBoundaries = () => loadJson("iac_boundaries.json", iacBoundariesSchema);
export const getFullServiceArea = () => loadJson("iac_full_service_area.json", serviceAreaSchema);

export async function getViabilityScores(scid: string) {
  const all = await loadJson("viability_scores.json", z.record(z.string(), viabilityScoresSchema));
  return all[scid] ?? null;
}

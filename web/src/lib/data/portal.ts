import "server-only";
import { z } from "zod";
import {
  businessesSchema,
  concernOptionsSchema,
  contactSchema,
  documentSchema,
  menusSchema,
  type Business,
  type DocumentEntry,
} from "./schemas";
import { getTradeAreaZips } from "./service-centers";
import { loadJson } from "./source";

export const getMenus = () => loadJson("portal/menus.json", menusSchema);
export const getContacts = () => loadJson("portal/contacts.json", z.array(contactSchema));
export const getConcernOptions = () =>
  loadJson("portal/concern_options.json", concernOptionsSchema);

/**
 * Business directory listings for one NAICS category, limited to the Service
 * Center's trade-area ZIPs when it has a trade area on file.
 */
export async function getBusinesses(category: string, scid: string): Promise<Business[]> {
  const all = await loadJson("portal/businesses.json", businessesSchema);
  const rows = all[category] ?? [];
  const zips = new Set(await getTradeAreaZips(scid));
  return zips.size ? rows.filter((r) => zips.has(r.zip)) : rows;
}

const getDocumentMap = () => loadJson("documents.json", z.record(z.string(), documentSchema));

export async function getDocument(slug: string): Promise<DocumentEntry | null> {
  const doc = (await getDocumentMap())[slug];
  return doc ? { slug, ...doc } : null;
}

/** Looks up a document by its file name, for redirecting legacy viewer URLs. */
export async function findDocumentByFile(file: string): Promise<DocumentEntry | null> {
  const entry = Object.entries(await getDocumentMap()).find(([, d]) => d.file === file);
  return entry ? { slug: entry[0], ...entry[1] } : null;
}

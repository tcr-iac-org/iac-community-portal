/**
 * Validates every file in web/data against its schema, so a bad hand edit or
 * re-import fails CI instead of a page at runtime.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import * as s from "./schemas";

const DATA = path.join(__dirname, "../../../data");
/** Reads a data file the way source.ts does, dropping a maintainer "_comment". */
const read = (file: string): unknown => {
  const value = JSON.parse(readFileSync(path.join(DATA, file), "utf8"));
  if (Array.isArray(value)) return value;
  const { _comment: _, ...rest } = value;
  return rest;
};

const files: [string, z.ZodType][] = [
  ["community_data.json", s.communitiesSchema],
  ["service_centers.json", s.serviceCentersSchema],
  ["sc_locations.json", s.scLocationsSchema],
  ["sc_classification.json", s.scClassificationsSchema],
  ["iac_town_lookup_index.json", s.townIndexSchema],
  ["city_lookup.json", s.cityLookupSchema],
  ["iac_boundaries.json", s.iacBoundariesSchema],
  ["iac_full_service_area.json", s.serviceAreaSchema],
  ["portal/businesses.json", s.businessesSchema],
  ["portal/service_center_portals.json", s.portalConfigsSchema],
  ["portal/menus.json", s.menusSchema],
  ["portal/contacts.json", z.array(s.contactSchema)],
  ["portal/concern_options.json", s.concernOptionsSchema],
  ["portal/trade_area_zips.json", z.record(z.string(), z.array(z.string()))],
  ["viability_scores.json", z.record(z.string(), s.viabilityScoresSchema)],
  ["documents.json", z.record(z.string(), s.documentSchema)],
];

describe("data files", () => {
  it.each(files)("%s matches its schema", (file, schema) => {
    const result = schema.safeParse(read(file));
    expect(result.success ? "" : result.error.message).toBe("");
  });

  it("every Service Center location has a service center record", () => {
    const centers = s.serviceCentersSchema.parse(read("service_centers.json"));
    const locations = s.scLocationsSchema.parse(read("sc_locations.json"));
    expect(Object.keys(locations).filter((id) => !centers[id])).toEqual([]);
  });

  it("every menu file and document exists in public/files", () => {
    const menus = s.menusSchema.parse(read("portal/menus.json"));
    const docs = z.record(z.string(), s.documentSchema).parse(read("documents.json"));
    const walk = (items: s.MenuItem[]): string[] =>
      items.flatMap((i) => [
        ...(i.action?.type === "file" ? [i.action.file] : []),
        ...walk(i.children ?? []),
      ]);
    const referenced = [
      ...walk([...menus.telecenter, ...menus.directory, ...menus.engagement]),
      ...Object.values(docs).map((d) => d.file),
    ];
    const missing = referenced.filter((f) => {
      try {
        readFileSync(path.join(__dirname, "../../../public/files", f));
        return false;
      } catch {
        return true;
      }
    });
    expect(missing).toEqual([]);
  });
});

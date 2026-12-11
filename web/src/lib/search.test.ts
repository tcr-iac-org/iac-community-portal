import { describe, expect, it } from "vitest";
import type { TownRecord } from "./data/schemas";
import {
  indexTowns,
  nearestServiceCenter,
  normalizePlace,
  resolveLensQuery,
  resolveTownQuery,
  suggestCities,
} from "./search";

const town = (
  city: string,
  state: string,
  zip: string,
  pop: number,
  active = true,
): TownRecord => ({
  search_key: `${city.toUpperCase()}, ${state}`,
  city,
  state,
  representative_zip: zip,
  lat: 45,
  lon: -94,
  iac_name: "Minneapolis-St Paul",
  service_status: active ? "Active" : "Inactive",
  total_town_population: pop,
});

const towns = indexTowns([
  town("Brainerd", "MN", "56401", 13000),
  town("Saint Cloud", "MN", "56301", 68000),
  town("Washington", "DC", "20001", 690000, false),
  town("Washington", "AR", "71862", 150, false),
  town("Brainerdville", "WI", "54000", 10, false),
]);

describe("normalizePlace", () => {
  it("lowercases, strips punctuation and expands abbreviations", () => {
    expect(normalizePlace("  St. Cloud,  MN ")).toBe("saint cloud mn");
    expect(normalizePlace("Mt Vernon")).toBe("mount vernon");
  });
});

describe("resolveTownQuery", () => {
  it("matches city, state exactly", () => {
    expect(resolveTownQuery(towns, "Brainerd, MN")).toMatchObject({
      type: "single",
      record: { representative_zip: "56401" },
    });
  });
  it("matches abbreviations and ZIP codes", () => {
    expect(resolveTownQuery(towns, "St Cloud MN")).toMatchObject({
      record: { city: "Saint Cloud" },
    });
    expect(resolveTownQuery(towns, "56401")).toMatchObject({ record: { city: "Brainerd" } });
  });
  it("returns same-name towns largest first", () => {
    const result = resolveTownQuery(towns, "washington");
    expect(result.type).toBe("ambiguous");
    if (result.type === "ambiguous") {
      expect(result.matches.map((m) => m.state)).toEqual(["DC", "AR"]);
    }
  });
  it("prefers active towns for partial matches", () => {
    expect(resolveTownQuery(towns, "brain")).toMatchObject({ record: { city: "Brainerd" } });
  });
  it("does not leak index keys into results", () => {
    const result = resolveTownQuery(towns, "Brainerd, MN");
    expect(result.type === "single" && "key" in result.record).toBe(false);
  });
  it("returns none for blanks and unknown towns", () => {
    expect(resolveTownQuery(towns, "  ").type).toBe("none");
    expect(resolveTownQuery(towns, "atlantis").type).toBe("none");
  });
});

describe("resolveLensQuery", () => {
  const zipToScid = new Map([["56401", "9"]]);
  it("resolves a ZIP or exact town to its portal", () => {
    expect(resolveLensQuery(towns, zipToScid, "56401")).toEqual({ scid: "9", zip: "56401" });
    expect(resolveLensQuery(towns, zipToScid, "brainerd")).toEqual({ scid: "9", zip: "56401" });
  });
  it("rejects ambiguous names and towns without a portal", () => {
    expect(resolveLensQuery(towns, zipToScid, "washington")).toBeNull();
    expect(resolveLensQuery(towns, zipToScid, "Saint Cloud, MN")).toBeNull();
  });
});

describe("nearestServiceCenter", () => {
  const locations = {
    "9": {
      name: "Brainerd Service Center",
      lat: 46.3,
      lng: -94.1,
      anchor_zip: "56401",
      anchor_town: "Brainerd",
    },
    "1": {
      name: "Aberdeen Service Center",
      lat: 45.5,
      lng: -98.5,
      anchor_zip: "57401",
      anchor_town: "Aberdeen",
    },
  };
  it("finds the closest center within range", () => {
    expect(nearestServiceCenter(locations, 46, -94.5)?.scid).toBe("9");
  });
  it("returns null beyond ~170 miles", () => {
    expect(nearestServiceCenter(locations, 30, -80)).toBeNull();
  });
});

describe("suggestCities", () => {
  const lookup = {
    brainerd: [{ city: "Brainerd", state: "MN", zip: "56401", scid: "9", sc: "Brainerd" }],
    baxter: [{ city: "Baxter", state: "MN", zip: "56425", scid: "9", sc: "Brainerd" }],
  };
  it("matches name prefixes", () => {
    expect(suggestCities(lookup, "Bra")).toEqual([
      { city: "Brainerd", state: "MN", zip: "56401", scid: "9", scName: "Brainerd" },
    ]);
    expect(suggestCities(lookup, "")).toEqual([]);
  });
});

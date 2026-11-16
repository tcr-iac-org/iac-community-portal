// One-time import of the legacy static site's data into web/data/.
//
// Copies the JSON data files and extracts the data that was hard-coded in
// legacy page scripts (portal.html) into JSON, so the app reads every dataset
// through src/lib/data. Re-run while the legacy site is still being edited:
//   npm run data:import
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const WEB = join(dirname(fileURLToPath(import.meta.url)), "..");
const LEGACY = join(WEB, "..");
const DATA = join(WEB, "data");
mkdirSync(join(DATA, "portal"), { recursive: true });

const copies = {
  "community_data.json": "community_data.json",
  "city_lookup.json": "city_lookup.json",
  "iac_town_lookup_index.json": "iac_town_lookup_index.json",
  "files/service_centers.json": "service_centers.json",
  "files/sc_locations.json": "sc_locations.json",
  "files/sc_classification.json": "sc_classification.json",
  "files/iac_boundaries.json": "iac_boundaries.json",
  "files/iac_full_service_area.json": "iac_full_service_area.json",
};
for (const [from, to] of Object.entries(copies)) {
  copyFileSync(join(LEGACY, from), join(DATA, to));
}

/** Evaluates `const NAME = <object literal>` from a legacy page script. */
function extractConst(source, name) {
  const start = source.search(new RegExp("const " + name + "\\s*="));
  if (start < 0) throw new Error(`${name} not found`);
  const open = source.indexOf("{", start);
  let depth = 0;
  let quote = null;
  for (let i = open; i < source.length; i++) {
    const ch = source[i];
    if (quote) {
      if (ch === "\\") i++;
      else if (ch === quote) quote = null;
    } else if (ch === '"' || ch === "'" || ch === "`") quote = ch;
    else if (ch === "{") depth++;
    else if (ch === "}" && --depth === 0) {
      return vm.runInNewContext(`(${source.slice(open, i + 1)})`);
    }
  }
  throw new Error(`${name} is unterminated`);
}

const portal = readFileSync(join(LEGACY, "portal.html"), "utf8");

// Business directory: { category: [[name, address, url, zip], ...] }
const naics = extractConst(portal, "NAICS_DATA");
const businesses = Object.fromEntries(
  Object.entries(naics).map(([category, rows]) => [
    category,
    rows.map(([name, address, url, zip]) => ({ name, address, url: url || null, zip })),
  ]),
);

// Legacy menu items carry inline JS in `onclick`; translate each known
// handler into a declarative action the React menu understands.
function toAction(onclick) {
  if (onclick === "showConcernsForm()") return { type: "concerns-form" };
  if (onclick.includes("viability-calculator.html")) return { type: "viability-calculator" };
  if (onclick.includes("iac_map.html")) return { type: "link", href: "/map" };
  const external = onclick.match(/window\.open\('([^']+)'/);
  if (external) return { type: "external", href: external[1] };
  throw new Error(`Unknown menu onclick: ${onclick}`);
}
function convertMenu(items) {
  return items.map((item) => {
    const out = { title: item.title };
    if (item.table) out.action = { type: "directory", category: item.title };
    else if (item.onclick) out.action = toAction(item.onclick);
    else if (item.file) out.action = { type: "file", file: item.file };
    const children = convertMenu(item.children || []);
    if (children.length) out.children = children;
    return out;
  });
}
const menus = extractConst(portal, "MENUS");

const write = (file, value) =>
  writeFileSync(join(DATA, file), JSON.stringify(value, null, 2) + "\n");

write("portal/businesses.json", businesses);
write("portal/trade_area_zips.json", extractConst(portal, "SC_ZIPS"));
write("portal/service_center_portals.json", extractConst(portal, "SC_DATA"));
write("portal/menus.json", {
  telecenter: convertMenu(menus[1]),
  directory: convertMenu(menus[2]),
  engagement: convertMenu(menus[3]),
});

console.log("Imported legacy data into", DATA);

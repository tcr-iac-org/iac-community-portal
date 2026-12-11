import { describe, expect, it } from "vitest";
import { config } from "../proxy";
import { LEGACY_PATHS, legacyRedirect } from "./legacy-redirects";

const docs = {
  telecenter: { file: "IAC-TeleCenter-Concept.docx" },
  "econsensus-report": { file: "eConsensus_Report_Format.pdf" },
};
const go = (url: string) => {
  const u = new URL(url, "http://x");
  return legacyRedirect(u.pathname, u.searchParams, docs);
};

describe("legacyRedirect", () => {
  it.each([
    ["/iac_home.html", "/"],
    ["/index.html", "/find"],
    ["/intro.html", "/intro"],
    ["/iac_map.html", "/map"],
    ["/iac_map.html?view=map", "/map?view=map"],
    ["/lens.html", "/lens"],
    ["/lens.html?zip=56401", "/lens/go?q=56401"],
    ["/lens.html?q=Brainerd,%20MN", "/lens/go?q=Brainerd%2C+MN"],
    ["/portal.html?scid=5&zip=55912", "/service-centers/5?zip=55912"],
    ["/portal.html", "/service-centers/9"],
    ["/community-profile.html?scid=9&zip=56401", "/service-centers/9/profile?zip=56401"],
    ["/community-profile.html?scid=all", "/service-centers"],
    ["/profile.html?zip=56425&scid=9", "/communities/56425?scid=9"],
    ["/profile.html", "/communities/56468"],
    ["/viability-calculator.html?scid=42&zip=56258", "/service-centers/42/viability?zip=56258"],
    [
      "/doc-viewer.html?path=files/IAC-TeleCenter-Concept.docx&title=The%20TeleCenter",
      "/docs/telecenter",
    ],
    ["/doc-viewer.html?path=files/Other.pdf", "/files/Other.pdf"],
    ["/econsensus-doc.html", "/docs/econsensus-report"],
    [
      "/files/neighborhood-map.html?scid=9&zip=56401&view=neighborhood&pop=1",
      "/service-centers/9/map?zip=56401&view=neighborhood&pop=1",
    ],
    ["/files/neighborhood-map.html?scid=38&zip=56345", "/service-centers/38/map?zip=56345"],
    ["/files/neighborhood-map.html", "/map"],
    ["/files/receptionists.html", "/receptionists"],
  ])("%s → %s", (from, to) => {
    expect(go(from)).toBe(to);
  });

  it("ignores unknown paths", () => {
    expect(go("/somewhere.html")).toBeNull();
  });

  it("the proxy matcher covers every legacy path", () => {
    expect([...config.matcher].sort()).toEqual([...LEGACY_PATHS].sort());
  });
});

/**
 * Maps URLs from the legacy static site (portal.html?scid=9, …) to the new
 * routes, so bookmarks and shared links keep working. Pure, for unit tests;
 * src/proxy.ts applies it with permanent redirects.
 */
import {
  communityHref,
  documentHref,
  neighborhoodMapHref,
  portalHref,
  scProfileHref,
  viabilityHref,
} from "./routes";

type Docs = Record<string, { file: string }>;

/** Legacy pages' own defaults when a parameter was missing. */
const DEFAULT_SCID = "9";
const DEFAULT_PROFILE_ZIP = "56468";

const slugForFile = (docs: Docs, file: string) =>
  Object.entries(docs).find(([, d]) => d.file === file)?.[0];

export const LEGACY_PATHS = [
  "/iac_home.html",
  "/index.html",
  "/intro.html",
  "/lens.html",
  "/iac_map.html",
  "/portal.html",
  "/community-profile.html",
  "/profile.html",
  "/viability-calculator.html",
  "/doc-viewer.html",
  "/image-doc.html",
  "/econsensus-doc.html",
  "/files/neighborhood-map.html",
  "/files/receptionists.html",
] as const;

export function legacyRedirect(
  pathname: string,
  params: URLSearchParams,
  docs: Docs,
): string | null {
  const get = (name: string) => params.get(name)?.trim() || undefined;
  const scid = get("scid") ?? DEFAULT_SCID;
  const zip = get("zip");

  switch (pathname) {
    case "/iac_home.html":
      return "/";
    case "/index.html":
      return "/find";
    case "/intro.html":
      return "/intro";
    case "/lens.html": {
      const q = get("zip") ?? get("q");
      return q ? `/lens/go?${new URLSearchParams({ q })}` : "/lens";
    }
    case "/iac_map.html":
      return get("view") === "map" ? "/map?view=map" : "/map";
    case "/portal.html":
      return portalHref(scid, zip);
    case "/community-profile.html":
      return scProfileHref(scid, zip);
    case "/profile.html":
      return communityHref(zip ?? DEFAULT_PROFILE_ZIP, get("scid"));
    case "/viability-calculator.html":
      return viabilityHref(scid, zip);
    case "/doc-viewer.html":
    case "/image-doc.html": {
      const file = (get("path") ?? get("src") ?? "").replace(/^files\//, "");
      const slug = file && slugForFile(docs, file);
      if (slug) return documentHref(slug);
      return file ? `/files/${file}` : "/";
    }
    case "/econsensus-doc.html":
      return documentHref(slugForFile(docs, "eConsensus_Report_Format.pdf") ?? "econsensus-report");
    case "/files/neighborhood-map.html":
      return get("scid")
        ? neighborhoodMapHref(get("scid")!, zip, {
            neighborhood: get("view") === "neighborhood",
            popChange: get("pop") === "1",
          })
        : "/map";
    case "/files/receptionists.html":
      return "/receptionists";
    default:
      return null;
  }
}

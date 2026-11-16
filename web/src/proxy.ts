import { NextResponse, type NextRequest } from "next/server";
import documents from "../data/documents.json";
import { legacyRedirect } from "./lib/legacy-redirects";

const { _comment: _, ...docs } = documents;

/** Permanently redirects legacy static-site URLs (portal.html, …) to the new routes. */
export function proxy(request: NextRequest) {
  const target = legacyRedirect(request.nextUrl.pathname, request.nextUrl.searchParams, docs);
  if (!target) return NextResponse.next();
  return NextResponse.redirect(new URL(target, request.url), 308);
}

// Must be literal for static analysis; keep in sync with LEGACY_PATHS.
export const config = {
  matcher: [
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
  ],
};

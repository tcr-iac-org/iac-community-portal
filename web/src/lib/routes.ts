/**
 * URL builders for every page that takes parameters, so links stay
 * consistent and the legacy .html redirects map onto one place.
 */
const withQuery = (path: string, query: Record<string, string | undefined | false>) => {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) if (value) params.set(key, value);
  const qs = params.toString();
  return qs ? `${path}?${qs}` : path;
};

/** Service Center portal (legacy portal.html). */
export const portalHref = (scid: string, zip?: string) =>
  withQuery(`/service-centers/${encodeURIComponent(scid)}`, { zip });

/** Service Center profile (legacy community-profile.html); the IAC-wide report for "all". */
export const scProfileHref = (scid: string, zip?: string) =>
  scid === "all"
    ? "/service-centers"
    : withQuery(`/service-centers/${encodeURIComponent(scid)}/profile`, { zip });

/** Neighborhood / community map (legacy files/neighborhood-map.html). */
export const neighborhoodMapHref = (
  scid: string,
  zip?: string,
  opts: { neighborhood?: boolean; popChange?: boolean } = {},
) =>
  withQuery(`/service-centers/${encodeURIComponent(scid)}/map`, {
    zip,
    view: opts.neighborhood && "neighborhood",
    pop: opts.popChange && "1",
  });

/** Viability calculator (legacy viability-calculator.html). */
export const viabilityHref = (scid: string, zip?: string) =>
  withQuery(`/service-centers/${encodeURIComponent(scid)}/viability`, { zip });

/** Community (ZIP) profile (legacy profile.html). */
export const communityHref = (zip: string, scid?: string) =>
  withQuery(`/communities/${encodeURIComponent(zip)}`, { scid });

/** Concept document viewer. */
export const documentHref = (slug: string) => `/docs/${encodeURIComponent(slug)}`;

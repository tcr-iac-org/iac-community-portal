"use client";

import "leaflet/dist/leaflet.css";
import { bboxPolygon, centroid, convex, featureCollection, intersect, union } from "@turf/turf";
import type { Feature, FeatureCollection, MultiPolygon, Polygon } from "geojson";
import L from "leaflet";
import { useEffect, useRef, useState } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import type { Community, ScClassification, ScLocation, ServiceCenter } from "@/lib/data/schemas";
import { communityHref, neighborhoodMapHref, portalHref, scProfileHref } from "@/lib/routes";
import {
  landformColors,
  mapColors,
  noDataColor,
  profilePieLegend,
  scoreColors,
  scoreLegendColors,
} from "@/styles/palette";
import { tiles } from "@/styles/tiles";
import panel from "./map-panel.module.css";
import styles from "./neighborhood-map.module.css";

const TIGERWEB =
  "https://tigerweb.geo.census.gov/arcgis/rest/services/TIGERweb/tigerWMS_Current/MapServer/2/query";
/** Each adjoining center costs a TIGERweb fetch and a polygon dissolve; 20+ at once crashed tabs. */
const MAX_VIEWPORT_ADJ = 10;

type IndicatorKey =
  | "none"
  | "pop_change"
  | "pop_balance"
  | "pop_size"
  | "lfpr"
  | "income"
  | "unemployment"
  | "poverty"
  | "landform";

/** 1–10 scored fields (10 = best). Community-level ones are scored once per Service Center. */
const INDICATORS: Record<
  Exclude<IndicatorKey, "none" | "landform">,
  {
    field: string;
    legend: [string, string, string, string];
    title: string;
    communityLevel: boolean;
  }
> = {
  pop_change: {
    field: "pop_change_score",
    legend: ["Significant decline", "Declining", "Expanding", "Significant growth"],
    title: "Population Change View",
    communityLevel: false,
  },
  pop_balance: {
    field: "pop_balance_score",
    legend: [
      "Most rural-heavy",
      "Rural-leaning",
      "Trade Center-concentrated",
      "Most Trade Center-concentrated",
    ],
    title: "Population Balance View",
    communityLevel: true,
  },
  pop_size: {
    field: "pop_size_score",
    legend: ["Smallest Community", "Below average size", "Above average size", "Largest Community"],
    title: "Population Size View",
    communityLevel: true,
  },
  lfpr: {
    field: "labor_force_participation_score",
    legend: [
      "Lowest participation",
      "Low participation",
      "High participation",
      "Highest participation",
    ],
    title: "Labor Force Participation View",
    communityLevel: false,
  },
  income: {
    field: "median_household_income_score",
    legend: ["Lowest income", "Below average", "Above average", "Highest income"],
    title: "Median Household Income View",
    communityLevel: false,
  },
  unemployment: {
    field: "unemployment_rate_score",
    legend: ["Highest unemployment", "Above average", "Below average", "Lowest unemployment"],
    title: "Unemployment Rate View",
    communityLevel: false,
  },
  poverty: {
    field: "poverty_rate_score",
    legend: ["Highest poverty", "Above average", "Below average", "Lowest poverty"],
    title: "Poverty Rate View",
    communityLevel: false,
  },
};

const INDICATOR_OPTIONS: [IndicatorKey, string][] = [
  ["none", "Community View"],
  ["pop_change", "Population Change"],
  ["pop_balance", "Population Balance"],
  ["pop_size", "Population Size"],
  ["lfpr", "Labor Force Participation"],
  ["income", "Median Household Income"],
  ["unemployment", "Unemployment Rate"],
  ["poverty", "Poverty Rate"],
  ["landform", "Dominant Landform"],
];

export type CenterSummary = { name: string; zips: string[] };

type Props = {
  scid: string;
  selectedZip: string;
  neighborhoodView: boolean;
  startInPopChange: boolean;
  serviceCenter: ServiceCenter;
  communities: Record<string, Community>;
  locations: Record<string, ScLocation>;
  classifications: Record<string, ScClassification>;
  centers: Record<string, CenterSummary>;
};

const zipQuery = (zips: string[]) =>
  `${TIGERWEB}?where=${encodeURIComponent(`ZCTA5 IN (${zips.map((z) => `'${z}'`).join(",")})`)}&outFields=ZCTA5&f=geojson&outSR=4326`;

type ZipFeature = Feature<Polygon | MultiPolygon, { ZCTA5: string }>;

/** Unions ZIP polygons into one outline; falls back to a convex hull on topology errors. */
function dissolve(fc: FeatureCollection<Polygon | MultiPolygon>) {
  try {
    return union(fc) ?? fc;
  } catch {
    try {
      return convex(fc) ?? fc;
    } catch {
      return fc;
    }
  }
}

/**
 * A Service Center's community map (legacy files/neighborhood-map.html): its
 * ZIP areas from the Census TIGERweb service, recoloured by indicator, with
 * neighbouring centers outlined and clickable.
 */
export default function NeighborhoodMap(props: Props) {
  const { scid, selectedZip, neighborhoodView, startInPopChange, serviceCenter: sc } = props;
  const mapEl = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const restyle = useRef<() => void>(() => {});
  const pieLayer = useRef<L.LayerGroup | null>(null);
  const basemaps = useRef<{ streets: L.TileLayer; imagery: L.TileLayer } | null>(null);

  const [indicator, setIndicator] = useState<IndicatorKey>(
    startInPopChange ? "pop_change" : "none",
  );
  const [hollow, setHollow] = useState(false);
  const [satellite, setSatellite] = useState(false);
  const [showPies, setShowPies] = useState(false);
  const [failed, setFailed] = useState(false);
  const [landformsPresent, setLandformsPresent] = useState<string[]>([]);

  // Leaflet callbacks read the current view settings through this ref.
  const state = useRef({ indicator, hollow });

  const short = sc.name.replace(" Service Center", "");
  const modeLabel = neighborhoodView ? "Neighborhood Map" : "Community Map";
  const areaCount = `${sc.zips.length} community area${sc.zips.length !== 1 ? "s" : ""}`;

  // ── Map, ZIP layers and adjoining centers (once) ──
  useEffect(() => {
    if (!mapEl.current) return;
    const { communities, locations, centers } = props;
    const map = L.map(mapEl.current, { zoomControl: false });
    mapRef.current = map;
    const streets = L.tileLayer(tiles.streets.url, tiles.streets).addTo(map);
    const imagery = L.tileLayer(tiles.imagery.url, tiles.imagery);
    basemaps.current = { streets, imagery };

    const zipColor = (zip: string): string => {
      const { indicator: ind } = state.current;
      if (ind === "landform") {
        return landformColors[communities[zip]?.dominant_landform ?? ""] ?? noDataColor;
      }
      if (ind === "none") return "";
      const cfg = INDICATORS[ind];
      const record = (cfg.communityLevel ? sc : communities[zip]) as
        Record<string, unknown> | undefined;
      return scoreColors[Number(record?.[cfg.field])] ?? noDataColor;
    };
    const styleFor = (zip: string): L.PathOptions => {
      const { indicator: ind, hollow: h } = state.current;
      const selected = zip === selectedZip;
      if (ind !== "none") {
        return {
          color: mapColors.outline,
          weight: selected ? 3.5 : 2,
          fillColor: zipColor(zip),
          fillOpacity: h ? 0 : 0.55,
        };
      }
      return {
        color: mapColors.outline,
        weight: 2.5,
        fillColor: selected ? mapColors.selectedCommunity : mapColors.communityArea,
        fillOpacity: h ? 0 : selected ? 0.45 : 0.25,
      };
    };

    const zipLayers: { layer: L.Path; zip: string; town: string }[] = [];
    restyle.current = () => zipLayers.forEach(({ layer, zip }) => layer.setStyle(styleFor(zip)));

    // Labels shrink to fit their ZIP polygon and hide when too small to read.
    const sizeLabels = () => {
      for (const { layer, town } of zipLayers) {
        const b = (layer as L.Polygon).getBounds();
        const nw = map.latLngToContainerPoint(b.getNorthWest());
        const se = map.latLngToContainerPoint(b.getSouthEast());
        const w = Math.abs(se.x - nw.x);
        const h = Math.abs(se.y - nw.y);
        const raw = Math.min((w * 0.75) / Math.max(town.length * 0.58, 1), h * 0.45);
        const el = layer.getTooltip()?.getElement();
        if (!el) continue;
        el.style.display = raw < 9 ? "none" : "block";
        el.style.fontSize = `${Math.max(6, Math.min(16, raw)).toFixed(1)}px`;
        el.style.maxWidth = `${Math.max(w * 0.9, 20)}px`;
        el.style.overflow = "hidden";
        el.style.textOverflow = "ellipsis";
      }
    };

    // Adjoining centers: data-linked secondaries always; others while on screen.
    const dataAdj = [
      ...new Set(
        sc.zips
          .map((z) => z.secondary_scid)
          .filter((s) => s != null)
          .map(String)
          .filter((s) => s !== scid),
      ),
    ];
    const adjCache: Record<string, Feature | FeatureCollection> = {};
    const adjLayers: Record<string, L.GeoJSON> = {};
    const inFlight = new Set<string>();
    const here = locations[scid];

    const addAdj = (adjScid: string, geo: Feature | FeatureCollection) => {
      const adj = centers[adjScid];
      const anchor = locations[adjScid]?.anchor_zip ?? adj.zips[0];
      const layer = L.geoJSON(geo, {
        style: {
          color: mapColors.outline,
          weight: 1.5,
          fillOpacity: 0,
          dashArray: "5 4",
          className: panel.clickable,
        },
        onEachFeature: (_f, l) => {
          l.on("click", () => (window.location.href = neighborhoodMapHref(adjScid, anchor)));
          l.bindTooltip(adj.name.replace(" Service Center", " SC"), {
            permanent: true,
            direction: "center",
            className: panel.adjLabel,
            opacity: 0.9,
          });
        },
      }).addTo(map);
      adjLayers[adjScid] = layer;
      // Re-anchor the label inside the visible part of the shape, so a big
      // neighbour's label (its only click target) isn't off-screen.
      try {
        const b = map.getBounds();
        const view = bboxPolygon([b.getWest(), b.getSouth(), b.getEast(), b.getNorth()]);
        const shape = "features" in geo ? geo.features[0] : geo;
        const clipped = intersect(featureCollection([shape as Feature<Polygon>, view]));
        if (clipped) {
          const [lng, lat] = centroid(clipped).geometry.coordinates;
          layer.eachLayer((l) => l.getTooltip()?.setLatLng([lat, lng]));
        }
      } catch {
        /* keep Leaflet's default label position */
      }
    };
    const ensureAdj = (adjScid: string) => {
      if (adjLayers[adjScid] || !centers[adjScid]?.zips.length) return;
      if (adjCache[adjScid]) return addAdj(adjScid, adjCache[adjScid]);
      if (inFlight.has(adjScid)) return;
      inFlight.add(adjScid);
      fetch(zipQuery(centers[adjScid].zips))
        .then((r) => r.json())
        .then((data: FeatureCollection<Polygon | MultiPolygon>) => {
          if (!data.features?.length || mapRef.current !== map) return;
          adjCache[adjScid] = dissolve(data);
          addAdj(adjScid, adjCache[adjScid]);
        })
        .catch(() => {})
        .finally(() => inFlight.delete(adjScid));
    };
    const refreshAdjacency = () => {
      const bounds = map.getBounds();
      const visible = Object.keys(locations)
        .filter((id) => id !== scid && bounds.contains([locations[id].lat, locations[id].lng]))
        .sort((a, b) =>
          here
            ? Math.hypot(locations[a].lat - here.lat, locations[a].lng - here.lng) -
              Math.hypot(locations[b].lat - here.lat, locations[b].lng - here.lng)
            : 0,
        )
        .slice(0, MAX_VIEWPORT_ADJ);
      const wanted = new Set([...dataAdj, ...visible]);
      wanted.forEach(ensureAdj);
      for (const id of Object.keys(adjLayers)) {
        if (!wanted.has(id)) {
          adjLayers[id].remove();
          delete adjLayers[id];
        }
      }
    };

    fetch(zipQuery(sc.zips.map((z) => z.zip)))
      .then((r) => r.json())
      .then((data: FeatureCollection<Polygon | MultiPolygon, { ZCTA5: string }>) => {
        if (mapRef.current !== map) return;
        if (!data.features?.length) throw new Error("No boundaries");
        const main = L.geoJSON(data, {
          style: (f) => styleFor((f as ZipFeature).properties.ZCTA5),
          onEachFeature: (feature, layer) => {
            const zip = (feature as ZipFeature).properties.ZCTA5;
            const town = sc.zips.find((z) => z.zip === zip)?.town ?? zip;
            const path = layer as L.Path;
            zipLayers.push({ layer: path, zip, town });
            path.bindTooltip(town, {
              permanent: true,
              direction: "center",
              className: panel.zipLabel,
              opacity: 0.9,
            });
            path.on("click", () => (window.location.href = communityHref(zip, scid)));
            path.on("mouseover", () => {
              const base = styleFor(zip);
              path.setStyle({
                ...base,
                weight: 3.5,
                fillOpacity: state.current.hollow
                  ? 0.12
                  : Math.min((base.fillOpacity ?? 0) + 0.2, 0.7),
              });
            });
            path.on("mouseout", () => path.setStyle(styleFor(zip)));
          },
        }).addTo(map);
        map.fitBounds(main.getBounds(), { padding: neighborhoodView ? [10, 10] : [40, 40] });
        setLandformsPresent([
          ...new Set(
            zipLayers
              .map((l) => communities[l.zip]?.dominant_landform)
              .filter((x): x is string => !!x),
          ),
        ]);
        sizeLabels();
        refreshAdjacency();
        map.on("zoomend moveend", refreshAdjacency);
      })
      .catch((err) => {
        console.error("Map error:", err);
        if (mapRef.current === map) setFailed(true);
      });

    map.on("zoomend moveend", sizeLabels);
    return () => {
      map.remove();
      mapRef.current = null;
    };
    // The map is built once per page; props don't change after mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    state.current = { indicator, hollow };
    restyle.current();
  }, [indicator, hollow]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !basemaps.current) return;
    const { streets, imagery } = basemaps.current;
    (satellite ? streets : imagery).remove();
    (satellite ? imagery : streets).addTo(map);
  }, [satellite]);

  // Community-profile pie markers (Economy / Role / Identity + border-scale ring).
  useEffect(() => {
    const map = mapRef.current;
    pieLayer.current?.remove();
    pieLayer.current = null;
    if (!map || !showPies) return;
    const group = L.layerGroup();
    for (const id of [scid, ...nearbyCenters(scid, props.locations, props.serviceCenter)]) {
      const marker = pieMarker(
        id,
        props.centers[id]?.name ?? "",
        props.locations[id],
        props.classifications[id],
      );
      if (marker) group.addLayer(marker);
    }
    pieLayer.current = group.addTo(map);
  }, [showPies, scid, props.locations, props.centers, props.classifications, props.serviceCenter]);

  const title =
    indicator === "none"
      ? modeLabel
      : indicator === "landform"
        ? "Dominant Landform View"
        : INDICATORS[indicator].title;

  return (
    <div className={styles.page}>
      <div className={styles.infoBar}>
        <strong>
          {sc.name} · {modeLabel}
        </strong>
        <span className={styles.infoCount}>{areaCount}</span>
        <span className={styles.hint}>
          Click any community to view its profile · Adjoining centers outlined
        </span>
      </div>

      <div className={styles.body}>
        {failed ? (
          <div className={styles.mapError}>
            <div aria-hidden="true">⚠️</div>
            <h3>Map Temporarily Unavailable</h3>
            <p>Unable to load community boundaries. Please check your connection.</p>
          </div>
        ) : (
          <div ref={mapEl} className={styles.map} />
        )}

        <aside className={`${panel.panel} ${styles.panel}`}>
          <div className={panel.panelTitle}>
            {short} — {title}
          </div>
          <div className={panel.panelSub}>{areaCount}</div>

          <Legend indicator={indicator} landforms={landformsPresent} />
          {showPies && (
            <div className={panel.legend}>
              <b>Community Profile</b>
              {profilePieLegend.map((p) => (
                <Swatch key={p.label} color={p.color} label={p.label} />
              ))}
            </div>
          )}

          <hr className={panel.divider} />
          <div className={panel.zoomRow}>
            <Button variant="panel" title="Zoom in" onClick={() => mapRef.current?.zoomIn()}>
              +
            </Button>
            <Button variant="panel" title="Zoom out" onClick={() => mapRef.current?.zoomOut()}>
              −
            </Button>
          </div>
          <Button variant="panel" onClick={() => setHollow((h) => !h)}>
            {hollow ? "Filled View" : "Outline View"}
          </Button>
          <Button variant="panel" onClick={() => setSatellite((s) => !s)}>
            {satellite ? "Streets View" : "Satellite View"}
          </Button>
          <label className={panel.selectLabel} htmlFor="indicator">
            View Indicator
          </label>
          <select
            id="indicator"
            className={panel.select}
            value={indicator}
            onChange={(e) => setIndicator(e.target.value as IndicatorKey)}
          >
            {INDICATOR_OPTIONS.map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
          <Button variant="panel" onClick={() => setShowPies((s) => !s)}>
            {showPies ? "Hide Community Profile" : "Show Community Profile"}
          </Button>

          <div className={panel.controls}>
            <ButtonLink variant="panel" href={portalHref(scid, selectedZip)}>
              ← Back to the Community Page
            </ButtonLink>
            <ButtonLink
              variant="panel"
              href={scProfileHref(scid, selectedZip)}
              target="_blank"
              rel="noreferrer"
            >
              Community Profile
            </ButtonLink>
            <ButtonLink variant="panel" href="/">
              Back to Home Page
            </ButtonLink>
            <ButtonLink variant="panel" href="/map">
              Find Your Community
            </ButtonLink>
          </div>
        </aside>
      </div>
    </div>
  );
}

function Swatch({ color, label, dashed }: { color: string; label: string; dashed?: boolean }) {
  return (
    <div className={panel.legendRow}>
      <svg width="14" height="14" aria-hidden="true">
        <rect
          x="1"
          y="1"
          width="12"
          height="12"
          rx="2"
          fill={dashed ? "none" : color}
          stroke={dashed ? color : mapColors.white}
          strokeOpacity={dashed ? 1 : 0.4}
          strokeWidth="2"
          strokeDasharray={dashed ? "3 2" : undefined}
        />
      </svg>
      <span>{label}</span>
    </div>
  );
}

function Legend({ indicator, landforms }: { indicator: IndicatorKey; landforms: string[] }) {
  if (indicator === "none") {
    return (
      <div className={panel.legend}>
        <Swatch color={mapColors.selectedCommunity} label="Selected Community" />
        <Swatch color={mapColors.communityArea} label="Community Area" />
        <Swatch color={mapColors.outline} label="Adjoining SC" dashed />
      </div>
    );
  }
  if (indicator === "landform") {
    return (
      <div className={panel.legend}>
        {landforms.map((lf) => (
          <Swatch key={lf} color={landformColors[lf] ?? noDataColor} label={lf} />
        ))}
        <Swatch color={noDataColor} label="No data" />
      </div>
    );
  }
  const [worst, low, high, best] = INDICATORS[indicator].legend;
  const labels = [worst, low, "Average", high, best];
  return (
    <div className={panel.legend}>
      {scoreLegendColors.map((c, i) => (
        <Swatch key={c} color={c} label={labels[i]} />
      ))}
      <Swatch color={noDataColor} label="No data" />
    </div>
  );
}

/**
 * Neighbours shown with profile pies: data-linked secondary centers plus the
 * nearest six within ~1.4° (≈100 miles).
 */
function nearbyCenters(scid: string, locations: Record<string, ScLocation>, sc: ServiceCenter) {
  const linked = sc.zips
    .map((z) => z.secondary_scid)
    .filter((s) => s != null)
    .map(String);
  const here = locations[scid];
  const near = here
    ? Object.entries(locations)
        .filter(([id]) => id !== scid && !linked.includes(id))
        .map(([id, c]) => ({
          id,
          dist: Math.hypot(
            c.lat - here.lat,
            (c.lng - here.lng) * Math.cos((here.lat * Math.PI) / 180),
          ),
        }))
        .filter((d) => d.dist <= 1.4)
        .sort((a, b) => a.dist - b.dist)
        .slice(0, 6)
        .map((d) => d.id)
    : [];
  return [...new Set([...linked, ...near])].filter((id) => id !== scid);
}

function arc(cx: number, cy: number, r: number, start: number, end: number) {
  const rad = (d: number) => ((d - 90) * Math.PI) / 180;
  const [x1, y1] = [cx + r * Math.cos(rad(start)), cy + r * Math.sin(rad(start))];
  const [x2, y2] = [cx + r * Math.cos(rad(end)), cy + r * Math.sin(rad(end))];
  return `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${end - start > 180 ? 1 : 0} 1 ${x2} ${y2} Z`;
}

const escapeHtml = (s: string) =>
  s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

function pieMarker(scid: string, name: string, loc?: ScLocation, cls?: ScClassification) {
  if (!loc) return null;
  const label = escapeHtml(name.replace(" Service Center", ""));
  const hasData = cls?.economic_type && cls.role_type && cls.identity_type;
  let icon: string;
  if (hasData) {
    const border = cls.border_style ?? { width: 6, opacity: 0.12, dash: "none" };
    const c = 17;
    const wedge = (start: number, end: number, color?: string | null) =>
      `<path d="${arc(c, c, 14, start, end)}" fill="${escapeHtml(color || mapColors.pieFallback)}" stroke="${mapColors.white}" stroke-width="0.5"/>`;
    icon = `<svg width="34" height="34" viewBox="0 0 34 34">${wedge(0, 120, cls.econ_color)}${wedge(120, 240, cls.role_color)}${wedge(240, 360, cls.ident_color)}<circle cx="${c}" cy="${c}" r="14" fill="none" stroke="${mapColors.pieStroke}" stroke-width="${Math.max(1.5, (border.width || 6) * 0.4)}" stroke-opacity="${border.opacity}" stroke-dasharray="${border.dash === "none" ? "none" : "3,2"}"/></svg>`;
  } else {
    icon = `<div class="${styles.piePending}" title="Classification pending"></div>`;
  }
  const marker = L.marker([loc.lat, loc.lng], {
    icon: L.divIcon({
      html: `<div class="${styles.pieWrap}">${icon}<div class="${styles.pieLabel}">${label}</div></div>`,
      className: "",
      iconSize: [70, 50],
      iconAnchor: [35, 25],
    }),
  });
  const n = escapeHtml(name);
  marker.bindPopup(
    hasData
      ? `<div class="${styles.popup}"><b>${n}</b><br>Border Scale: ${escapeHtml(cls.border_scale ?? "N/A")}<br>Economy: ${escapeHtml(cls.econ_abbr || cls.economic_type || "")}<br>Role: ${escapeHtml(cls.role_abbr || cls.role_type || "")}<br>Identity: ${escapeHtml(cls.ident_abbr || cls.identity_type || "")}</div>`
      : `<div class="${styles.popup}"><b>${n}</b><br>Classification data pending review</div>`,
  );
  return marker;
}

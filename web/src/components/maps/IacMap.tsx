"use client";

import "leaflet/dist/leaflet.css";
import Image from "next/image";
import L from "leaflet";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import type { ScLocation, TownRecord } from "@/lib/data/schemas";
import type { TownSearchResult } from "@/lib/data/towns";
import { neighborhoodMapHref, portalHref } from "@/lib/routes";
import { mapColors } from "@/styles/palette";
import { tiles } from "@/styles/tiles";
import styles from "./iac-map.module.css";
import panel from "./map-panel.module.css";

/** Big always-on town labels appear from this zoom in; below it, hover-only. */
const TOWN_LABEL_ZOOM = 7;
const US_BOUNDS: L.LatLngBoundsExpression = [
  [24.4, -125.0],
  [49.6, -66.9],
];

type SingleResult = Extract<TownSearchResult, { type: "single" }>;
type Boundaries = { iacs: Record<string, [number, number][]>; serviceArea: [number, number][][][] };

const shortName = (name: string) => name.replace(" Service Center", "");
const isActiveCenter = (sc: ScLocation) => sc.name.includes("Minneapolis-St Paul");

/**
 * "Find Your Community": a search screen that fades into a national map of
 * every IAC, the Minneapolis-St Paul service area and its Service Centers
 * (legacy iac_map.html). `startOnMap` skips the search screen ("View the IAC").
 */
export default function IacMap({
  locations,
  startOnMap,
}: {
  locations: Record<string, ScLocation>;
  startOnMap: boolean;
}) {
  const mapEl = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<Record<string, L.CircleMarker>>({});
  const searchLayer = useRef<L.Marker | null>(null);
  const highlighted = useRef<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [onMap, setOnMap] = useState(startOnMap);
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState("");
  const [picker, setPicker] = useState<TownRecord[] | null>(null);
  const [portal, setPortal] = useState<string | null>(null);

  // ── Map setup (once) ──
  useEffect(() => {
    if (!mapEl.current || mapRef.current) return;
    const map = L.map(mapEl.current, { center: [44.5, -96.0], zoom: 5, zoomControl: false });
    mapRef.current = map;
    L.tileLayer(tiles.lightGray.url, tiles.lightGray).addTo(map);

    // Outlines are added beneath the Service Center dots.
    fetch("/api/boundaries")
      .then((r) => r.json() as Promise<Boundaries>)
      .then(({ iacs, serviceArea }) => {
        for (const [name, points] of Object.entries(iacs)) {
          // Minneapolis-St Paul's hull is stale; the real service area replaces it.
          if (name === "Minneapolis-St Paul") continue;
          L.polygon(points, {
            color: mapColors.inactiveIac,
            weight: 1.5,
            fillColor: mapColors.inactiveIac,
            fillOpacity: 0.06,
            opacity: 0.6,
          })
            .bindTooltip(`${name} IAC`, { direction: "center" })
            .addTo(map)
            .bringToBack();
        }
        for (const rings of serviceArea) {
          L.polygon(rings, {
            color: mapColors.white,
            weight: 1.5,
            fillColor: mapColors.activeIac,
            fillOpacity: 0.07,
            interactive: false,
          }).addTo(map);
        }
      })
      .catch((e) => console.warn("Could not load IAC boundaries:", e));

    for (const [scid, sc] of Object.entries(locations)) {
      const active = isActiveCenter(sc);
      const radius = active ? 9 : 5;
      const marker = L.circleMarker([sc.lat, sc.lng], {
        radius,
        fillColor: active ? mapColors.activeIac : mapColors.serviceCenter,
        color: mapColors.white,
        weight: 2,
        fillOpacity: 0.9,
        className: panel.clickable,
      }).addTo(map);
      const goToNeighborhood = () => {
        window.location.href = neighborhoodMapHref(scid, sc.anchor_zip, { neighborhood: true });
      };
      marker.on("click", goToNeighborhood);
      marker.on("tooltipopen", (e) => {
        const el = e.tooltip.getElement();
        if (el) el.onclick = goToNeighborhood;
      });
      markersRef.current[scid] = marker;
    }

    const updateLabels = () => {
      const big = map.getZoom() >= TOWN_LABEL_ZOOM;
      for (const [scid, marker] of Object.entries(markersRef.current)) {
        const sc = locations[scid];
        const radius = isActiveCenter(sc) ? 9 : 5;
        marker.unbindTooltip();
        marker.bindTooltip(big ? sc.anchor_town || shortName(sc.name) : shortName(sc.name), {
          permanent: big,
          direction: "top",
          className: big ? panel.townLabel : panel.scTooltip,
          offset: [0, big ? -radius - 10 : -radius],
        });
      }
    };
    map.on("zoomend", updateLabels);
    updateLabels();

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [locations]);

  useEffect(() => {
    if (onMap) setTimeout(() => mapRef.current?.invalidateSize(), 100);
  }, [onMap]);

  const clearHighlight = useCallback(() => {
    const scid = highlighted.current;
    if (scid && markersRef.current[scid]) {
      const active = isActiveCenter(locations[scid]);
      markersRef.current[scid].setStyle({
        fillColor: active ? mapColors.activeIac : mapColors.serviceCenter,
        radius: active ? 9 : 5,
        weight: 2,
      } as L.CircleMarkerOptions);
    }
    highlighted.current = null;
    searchLayer.current?.remove();
    searchLayer.current = null;
    setPortal(null);
  }, [locations]);

  const showResult = useCallback(
    (result: SingleResult) => {
      const map = mapRef.current;
      if (!map) return;
      clearHighlight();
      const { record, target } = result;
      const active = record.service_status === "Active";

      const flag = L.divIcon({
        html: `<div class="${panel.flag}">🚩</div>`,
        iconSize: [32, 32],
        iconAnchor: [5, 32],
        popupAnchor: [10, -28],
        className: "",
      });
      searchLayer.current = L.marker([record.lat, record.lon], { icon: flag }).addTo(map);

      if (target && markersRef.current[target.scid]) {
        highlighted.current = target.scid;
        const marker = markersRef.current[target.scid];
        marker.setStyle({
          fillColor: active ? mapColors.activeIac : mapColors.inactiveIac,
          radius: 20,
          weight: 3,
          color: mapColors.white,
        } as L.CircleMarkerOptions);
        marker.openTooltip();
      }
      map.fitBounds(US_BOUNDS, { animate: true, duration: 1 });

      const popup = document.createElement("div");
      const city = popup.appendChild(document.createElement("div"));
      city.className = panel.popupCity;
      city.textContent = `${record.city}, ${record.state}`;
      const status = popup.appendChild(document.createElement("div"));
      status.className = active ? panel.statusActive : panel.statusInactive;
      status.textContent = active ? "● Active IAC" : "● IAC not yet active";
      searchLayer.current.bindPopup(popup, { closeButton: true }).openPopup();

      setPortal(active && target ? portalHref(target.scid, target.zip) : null);
    },
    [clearHighlight],
  );

  const goToMap = (result?: SingleResult) => {
    setOnMap(true);
    if (result) setTimeout(() => showResult(result), 850);
  };

  async function search() {
    const q = query.trim();
    if (!q) return;
    setSearching(true);
    setError("");
    try {
      const res = await fetch(`/api/towns/search?q=${encodeURIComponent(q)}`);
      const result = (await res.json()) as TownSearchResult;
      if (result.type === "none") {
        setError('City not found. Try "City, ST" format e.g. "Brainerd, MN"');
        inputRef.current?.select();
      } else if (result.type === "ambiguous") {
        setPicker(result.matches);
      } else {
        goToMap(result);
      }
    } catch {
      setError("Search is unavailable right now. Please try again.");
    } finally {
      setSearching(false);
    }
  }

  async function pick(record: TownRecord) {
    setPicker(null);
    const res = await fetch(
      `/api/towns/search?q=${encodeURIComponent(`${record.city}, ${record.state}`)}`,
    );
    const result = (await res.json()) as TownSearchResult;
    goToMap(result.type === "single" ? result : undefined);
  }

  function newSearch() {
    clearHighlight();
    setPicker(null);
    setQuery("");
    setError("");
    setOnMap(false);
    setTimeout(() => inputRef.current?.focus(), 50);
  }

  return (
    <div className={styles.root}>
      <Image
        className={styles.logo}
        src="/files/LENS_LOGO_recolored.png"
        alt=""
        width={84}
        height={84}
      />

      <div className={`${styles.welcome} ${onMap ? styles.hidden : ""}`} inert={onMap}>
        <h1 className={styles.title}>
          Welcome to the
          <br />
          Information Age Community
        </h1>
        <p className={styles.tagline}>
          A community-governed network based upon the concepts of collaboration, critical mass and
          data-based decision making.
        </p>
        <p className={styles.prompt}>Want to know more? Find an IAC Community, enter it here</p>
        <form
          className={styles.search}
          onSubmit={(e) => {
            e.preventDefault();
            search();
          }}
        >
          <input
            ref={inputRef}
            className={styles.input}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={(e) => e.target.select()}
            placeholder="Enter city name or ZIP code..."
            aria-label="City name or ZIP code"
            autoComplete="off"
          />
          <button className={styles.searchButton} type="submit" disabled={searching}>
            {searching ? "Searching…" : "Search"}
          </button>
        </form>
        <div className={styles.error} role="alert">
          {error}
        </div>
        <ButtonLink variant="floating" href="/">
          ← Back to Home Page
        </ButtonLink>
      </div>

      <div className={`${styles.mapScreen} ${onMap ? "" : styles.hidden}`} inert={!onMap}>
        <div ref={mapEl} className={styles.map} />
        <aside className={`${panel.panel} ${panel.panelActive}`}>
          <div className={panel.legend}>
            <LegendDot color={mapColors.activeIac} label="Active IAC (Minneapolis-St Paul)" />
            <LegendDot color={mapColors.inactiveIac} label="IAC not yet active" />
            <LegendDot color={mapColors.serviceCenter} label="Service Center location" />
            <LegendSwatch label="IAC full service area" />
          </div>
          <div className={panel.controls}>
            <div className={panel.zoomRow}>
              <Button variant="panel" title="Zoom in" onClick={() => mapRef.current?.zoomIn()}>
                +
              </Button>
              <Button variant="panel" title="Zoom out" onClick={() => mapRef.current?.zoomOut()}>
                −
              </Button>
            </div>
            {portal && (
              <ButtonLink variant="panel" highlight href={portal}>
                Access Community Page →
              </ButtonLink>
            )}
            <ButtonLink variant="panel" href="/service-centers">
              IAC Profile Page
            </ButtonLink>
            <Button variant="panel" onClick={newSearch}>
              ← New Search
            </Button>
            <ButtonLink variant="panel" href="/">
              ← Back to Home Page
            </ButtonLink>
          </div>
        </aside>
      </div>

      {picker && (
        <div
          className={styles.pickerOverlay}
          role="dialog"
          aria-modal="true"
          aria-label="Choose a town"
        >
          <div className={styles.picker}>
            <h2>Multiple towns match — which one did you mean?</h2>
            <div className={styles.pickerList}>
              {picker.map((r) => (
                <button
                  key={r.search_key}
                  type="button"
                  className={styles.pickerItem}
                  onClick={() => pick(r)}
                >
                  <span className={styles.pickerCity}>
                    {r.city}, {r.state}
                  </span>
                  <span className={styles.pickerPop}>
                    {r.total_town_population
                      ? `${r.total_town_population.toLocaleString("en-US")} people`
                      : "population unknown"}
                  </span>
                </button>
              ))}
            </div>
            <button type="button" className={styles.pickerCancel} onClick={() => setPicker(null)}>
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/** Legend colours come from the map palette, so they're drawn as SVG fills. */
function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <div className={panel.legendRow}>
      <svg width="12" height="12" aria-hidden="true">
        <circle cx="6" cy="6" r="5" fill={color} stroke={mapColors.white} strokeWidth="1.5" />
      </svg>
      {label}
    </div>
  );
}

function LegendSwatch({ label }: { label: string }) {
  return (
    <div className={panel.legendRow}>
      <svg width="12" height="12" aria-hidden="true">
        <rect
          x="0.5"
          y="0.5"
          width="11"
          height="11"
          rx="2"
          fill={mapColors.activeIac}
          fillOpacity="0.18"
          stroke={mapColors.activeIac}
        />
      </svg>
      {label}
    </div>
  );
}

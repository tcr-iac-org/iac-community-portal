/**
 * Colours used from JavaScript — map polygons, markers and data-viz scales —
 * where CSS variables can't reach (Leaflet writes SVG attributes). The
 * TypeScript counterpart of tokens.css: add colours here, not inline.
 */
export const mapColors = {
  activeIac: "#16a34a",
  inactiveIac: "#dc2626",
  serviceCenter: "#4ba3d4",
  outline: "#004a99",
  selectedCommunity: "#2e7d4f",
  communityArea: "#4a90d9",
  white: "#ffffff",
  pieStroke: "#222222",
  pieFallback: "#cccccc",
} as const;

/** 1–10 indicator scores (10 = best), red → green. */
export const scoreColors: Record<number, string> = {
  1: "#7f1d1d",
  2: "#e05252",
  3: "#e05252",
  4: "#e05252",
  5: "#e8c34a",
  6: "#e8c34a",
  7: "#5bbf6a",
  8: "#5bbf6a",
  9: "#5bbf6a",
  10: "#15803d",
};

/** The five legend swatches shown for score scales (worst → best). */
export const scoreLegendColors = ["#7f1d1d", "#e05252", "#e8c34a", "#5bbf6a", "#15803d"] as const;

export const noDataColor = "#9ca3af";

export const landformColors: Record<string, string> = {
  "Agricultural Plain": "#d9c66b",
  Forested: "#2f6b3a",
  "Grassland/Open": "#a3c96b",
  Urbanised: "#8a8a8a",
  "Water-Dominated": "#4a90d9",
  Wetland: "#5fb8a8",
  Barren: "#c9b79c",
};

/** Community-profile pie wedges (legend). */
export const profilePieLegend = [
  { label: "Top — Economy", color: "#c0392b" },
  { label: "Right — Role", color: "#4a90d9" },
  { label: "Left — Identity", color: "#5ab870" },
  { label: "Ring — Border Scale", color: "#333333" },
] as const;

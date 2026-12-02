import { ROXAS_BARANGAYS } from "./roxasLocation";

/**
 * MapLibre styles for the Roxas maps. Tiles come from OpenFreeMap (no API key),
 * using the OpenMapTiles schema. Barangay labels use our own reference list so
 * the map names the same places the search menu does.
 */
export const IMAGERY_URL =
  "https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";

const REGULAR = ["Noto Sans Regular"];
const BOLD = ["Noto Sans Bold"];

const MAJOR = ["motorway", "trunk", "primary"];
const MIDDLE = ["secondary", "tertiary"];
const MINOR = ["minor", "service"];

const isClass = (classes) => ["in", ["get", "class"], ["literal", classes]];
const byZoom = (...stops) => [
  "interpolate",
  ["exponential", 1.5],
  ["zoom"],
  ...stops,
];

const fill = (id, color, paint = {}, extra = {}) => ({
  id,
  type: "fill",
  source: "streets",
  "source-layer": id,
  paint: { "fill-color": color, ...paint },
  ...extra,
});

const road = (id, classes, color, width, paint = {}) => ({
  id,
  type: "line",
  source: "streets",
  "source-layer": "transportation",
  filter: isClass(classes),
  layout: { "line-cap": "round", "line-join": "round" },
  paint: { "line-color": color, "line-width": width, ...paint },
});

const streetGround = [
  fill("landcover", [
    "match",
    ["get", "class"],
    "wood",
    "#cfe0c3",
    "grass",
    "#dde8cd",
    "farmland",
    "#e3e9cd",
    "wetland",
    "#d3e4d8",
    "sand",
    "#f3e6c4",
    "#e6ebd4",
  ]),
  fill("landuse", [
    "match",
    ["get", "class"],
    "residential",
    "#eee6d9",
    ["school", "college", "university"],
    "#f4e5bf",
    "hospital",
    "#f5dcd6",
    ["commercial", "retail"],
    "#f1dfcb",
    ["pitch", "playground"],
    "#cfe3bd",
    "#ece7dc",
  ]),
  fill("park", "#cfe0c3", { "fill-opacity": 0.5 }),
  {
    id: "waterway",
    type: "line",
    source: "streets",
    "source-layer": "waterway",
    paint: {
      "line-color": "#9fcbdb",
      "line-width": byZoom(10, 0.8, 14, 2, 18, 8),
    },
  },
  fill("water", "#b3d8e5"),
  fill(
    "building",
    "#dfd3c0",
    { "fill-outline-color": "#cbbca3" },
    { minzoom: 14 },
  ),
];

const streetRoads = [
  road("path", ["path", "track"], "#c4b698", byZoom(12, 0.6, 18, 3), {
    "line-dasharray": [2, 1.5],
  }),
  road("minor-case", MINOR, "#d8ccb7", byZoom(12, 0.8, 14, 3, 18, 19)),
  road("middle-case", MIDDLE, "#cfc0a3", byZoom(10, 1.2, 14, 6, 18, 25)),
  road("major-case", MAJOR, "#dcae4c", byZoom(9, 1.8, 14, 8.5, 18, 31)),
  road("minor", MINOR, "#ffffff", byZoom(12, 0.3, 14, 2, 18, 16)),
  road("middle", MIDDLE, "#ffffff", byZoom(10, 0.6, 14, 4.5, 18, 22)),
  road("major", MAJOR, "#f8d785", byZoom(9, 1, 14, 6.5, 18, 27)),
];

const satelliteRoads = [
  road("minor", MINOR, "rgba(255,255,255,0.4)", byZoom(12, 0.4, 18, 8)),
  road("middle", MIDDLE, "rgba(255,255,255,0.6)", byZoom(11, 0.8, 18, 12)),
  road("major", MAJOR, "rgba(248,215,133,0.85)", byZoom(11, 1.4, 18, 16)),
];

function labels(satellite) {
  const halo = satellite ? "rgba(12,24,40,0.85)" : "rgba(255,255,255,0.92)";
  const name = ["coalesce", ["get", "name:en"], ["get", "name"]];
  const label = (id, sourceLayer, layout, paint, extra = {}) => ({
    id,
    type: "symbol",
    source: "streets",
    "source-layer": sourceLayer,
    layout: {
      "text-field": name,
      "text-font": REGULAR,
      "text-size": 11.5,
      ...layout,
    },
    paint: { "text-halo-color": halo, "text-halo-width": 1.5, ...paint },
    ...extra,
  });

  return [
    label(
      "label-water",
      "water_name",
      { "text-size": 13 },
      {
        "text-color": satellite ? "#d8ecf5" : "#3a6f89",
        "text-halo-color": satellite ? halo : "rgba(190,222,233,0.8)",
      },
    ),
    label(
      "label-road",
      "transportation_name",
      { "symbol-placement": "line", "text-size": byZoom(13, 10.5, 18, 14) },
      { "text-color": satellite ? "#ffffff" : "#5d6675" },
      { minzoom: 13 },
    ),
    // Landmarks people give directions by appear first, everything else once
    // the map is close enough to have room for it.
    label(
      "label-landmark",
      "poi",
      { "text-max-width": 8, "text-padding": 8 },
      { "text-color": satellite ? "#f8e7bd" : "#82540a" },
      {
        minzoom: 14,
        filter: isClass([
          "town_hall",
          "hospital",
          "school",
          "college",
          "ferry_terminal",
          "harbor",
          "bus",
          "place_of_worship",
        ]),
      },
    ),
    label(
      "label-poi",
      "poi",
      { "text-max-width": 8, "text-padding": 8 },
      { "text-color": satellite ? "#f8e7bd" : "#82540a" },
      { minzoom: 16 },
    ),
    {
      id: "label-barangay",
      type: "symbol",
      source: "barangays",
      layout: {
        "text-field": ["get", "name"],
        "text-font": BOLD,
        "text-size": byZoom(11, 11, 15, 15),
        "text-max-width": 7,
        "text-padding": 4,
      },
      paint: {
        "text-color": satellite ? "#ffffff" : "#14263f",
        "text-halo-color": halo,
        "text-halo-width": 1.8,
      },
    },
  ];
}

export function roxasMapStyle(view) {
  const satellite = view === "satellite";
  return {
    version: 8,
    glyphs: "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf",
    sources: {
      streets: { type: "vector", url: "https://tiles.openfreemap.org/planet" },
      barangays: {
        type: "geojson",
        data: {
          type: "FeatureCollection",
          features: ROXAS_BARANGAYS.map((barangay) => ({
            type: "Feature",
            properties: { name: barangay.name },
            geometry: {
              type: "Point",
              coordinates: [barangay.lng, barangay.lat],
            },
          })),
        },
      },
      ...(satellite && {
        imagery: {
          type: "raster",
          tiles: [IMAGERY_URL],
          tileSize: 256,
          maxzoom: 18,
        },
      }),
    },
    layers: [
      {
        id: "background",
        type: "background",
        paint: { "background-color": satellite ? "#1d3340" : "#eaeeda" },
      },
      ...(satellite
        ? [{ id: "imagery", type: "raster", source: "imagery" }]
        : streetGround),
      ...(satellite ? satelliteRoads : streetRoads),
      ...labels(satellite),
    ],
  };
}

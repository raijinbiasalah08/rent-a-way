import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import L from "leaflet";
import { Pane, Polygon, TileLayer, useMap } from "react-leaflet";
import boundary from "../utils/roxasBoundary.json";
import { IMAGERY_URL, roxasMapStyle } from "../utils/roxasMapStyle";
import "./RoxasBasemap.css";

const outline = boundary.coordinates[0].map(([lng, lat]) => [lat, lng]);
// Everything except Roxas, so neighboring towns stay readable but recede.
const surroundings = [
  [[5, 115], [20, 115], [20, 130], [5, 130]],
  outline,
];

const STREET_CREDIT =
  '<a href="https://openfreemap.org">OpenFreeMap</a> © <a href="https://www.openmaptiles.org/">OpenMapTiles</a> © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';
const IMAGERY_CREDIT =
  'Imagery: <a href="https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f6a7f08febac2a9">Esri</a>, Vantor, Earthstar Geographics, and the GIS User Community';
const BOUNDARY_CREDIT =
  'Boundary: NAMRIA/PSA via <a href="https://github.com/faeldon/philippines-json-maps">Philippine JSON Maps</a>';

const VIEWS = [
  { id: "satellite", label: "Satellite" },
  { id: "streets", label: "Map" },
];

const RETRY_AFTER_MS = 6000;
const MAX_RETRIES = 2;

function VectorBasemap({ view, onUnavailable }) {
  const map = useMap();
  const layerRef = useRef(null);
  const viewRef = useRef(view);

  useEffect(() => {
    let cancelled = false;
    let retryTimer;

    // MapLibre never retries the request that describes the street tiles, so
    // one dropped connection would leave an empty map.
    const watchStreets = (gl, retries = 0) => {
      retryTimer = setTimeout(() => {
        if (gl.getSource("streets")?.vectorLayerIds) return;
        if (retries === MAX_RETRIES) {
          onUnavailable();
          return;
        }
        gl.setStyle(roxasMapStyle(viewRef.current), { diff: false });
        watchStreets(gl, retries + 1);
      }, RETRY_AFTER_MS);
    };

    // Loaded on demand: MapLibre is large and only map pages need it.
    Promise.all([
      import("@maplibre/maplibre-gl-leaflet"),
      import("maplibre-gl/dist/maplibre-gl.css"),
    ])
      .then(() => {
        if (cancelled) return;
        layerRef.current = L.maplibreGL({
          style: roxasMapStyle(viewRef.current),
          attributionControl: false,
          padding: 0.2,
        }).addTo(map);
        watchStreets(layerRef.current.getMaplibreMap());
      })
      .catch(() => {
        if (!cancelled) onUnavailable();
      });
    return () => {
      cancelled = true;
      clearTimeout(retryTimer);
      layerRef.current?.remove();
      layerRef.current = null;
    };
  }, [map, onUnavailable]);

  useEffect(() => {
    if (viewRef.current === view) return;
    viewRef.current = view;
    layerRef.current?.getMaplibreMap()?.setStyle(roxasMapStyle(view));
  }, [view]);

  useEffect(() => {
    const control = map.attributionControl;
    const credits = [STREET_CREDIT, BOUNDARY_CREDIT];
    if (view === "satellite") credits.unshift(IMAGERY_CREDIT);
    credits.forEach((credit) => control?.addAttribution(credit));
    return () =>
      credits.forEach((credit) => control?.removeAttribution(credit));
  }, [map, view]);

  return null;
}

function ViewSwitch({ position, view, onChange }) {
  const map = useMap();
  const [container, setContainer] = useState(null);

  useEffect(() => {
    const control = L.control({ position });
    control.onAdd = () => {
      const element = L.DomUtil.create("div", "roxas-view-switch");
      L.DomEvent.disableClickPropagation(element);
      setContainer(element);
      return element;
    };
    control.addTo(map);
    return () => control.remove();
  }, [map, position]);

  return (
    container &&
    createPortal(
      VIEWS.map(({ id, label }) => (
        <button
          key={id}
          type="button"
          aria-pressed={view === id}
          onClick={() => onChange(id)}
        >
          {label}
        </button>
      )),
      container,
    )
  );
}

function supportsWebGL() {
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return Boolean(gl);
  } catch {
    return false;
  }
}

export default function RoxasBasemap({
  switchPosition = "topright",
  defaultView = "satellite",
}) {
  const [view, setView] = useState(defaultView);
  const [vector, setVector] = useState(supportsWebGL);
  const showImageryOnly = useCallback(() => setVector(false), []);

  return (
    <>
      {vector ? (
        <>
          <VectorBasemap view={view} onUnavailable={showImageryOnly} />
          <ViewSwitch
            position={switchPosition}
            view={view}
            onChange={setView}
          />
        </>
      ) : (
        // Without WebGL, plain imagery still gives people a working map.
        <TileLayer
          url={IMAGERY_URL}
          attribution={`${IMAGERY_CREDIT} | ${BOUNDARY_CREDIT}`}
        />
      )}
      <Pane
        name="roxas-boundary-mask"
        style={{ zIndex: 450, pointerEvents: "none" }}
      >
        <Polygon
          positions={surroundings}
          interactive={false}
          pathOptions={{
            stroke: false,
            fillColor: "#f1ece1",
            fillOpacity: 0.62,
            fillRule: "evenodd",
          }}
        />
        <Polygon
          positions={outline}
          interactive={false}
          pathOptions={{
            fill: false,
            color: view === "satellite" || !vector ? "#f8d785" : "#14263f",
            weight: 2,
            opacity: 0.75,
          }}
        />
      </Pane>
    </>
  );
}

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Circle, MapContainer, useMap, useMapEvents } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Compass,
  Copy,
  ExternalLink,
  Loader2,
  LocateFixed,
  MapPin,
  Navigation,
  RotateCcw,
  Search,
  X,
} from "lucide-react";
import toast from "react-hot-toast";
import RoxasBasemap from "./RoxasBasemap";
import {
  ROXAS_BARANGAYS,
  ROXAS_BOUNDING_BOX,
  ROXAS_BOUNDS,
  ROXAS_CENTER,
  ROXAS_LANDMARKS,
  findNearestRoxasBarangay,
  formatRoxasAddress,
  getBarangayCoordinates,
  isWithinRoxas,
} from "../utils/roxasLocation";

function MapBridge({
  targetView,
  visible,
  programmaticRef,
  onMoveStart,
  onMoving,
  onMoveEnd,
}) {
  const map = useMap();
  const lastViewKey = useRef("");

  useEffect(() => {
    if (!targetView) return;
    const key = `${targetView.lat},${targetView.lng},${targetView.zoom},${targetView.seq}`;
    if (key === lastViewKey.current) return;
    lastViewKey.current = key;
    programmaticRef.current = true;
    const nextZoom = targetView.zoom ?? Math.max(map.getZoom(), 15);
    map.flyTo([targetView.lat, targetView.lng], nextZoom, { duration: 0.65 });
  }, [targetView, map, programmaticRef]);

  useEffect(() => {
    if (!visible) return;
    const id = window.requestAnimationFrame(() => {
      map.invalidateSize({ animate: false });
    });
    return () => window.cancelAnimationFrame(id);
  }, [visible, map]);

  useMapEvents({
    movestart() {
      onMoveStart();
    },
    move() {
      const c = map.getCenter();
      onMoving(c.lat, c.lng);
    },
    moveend() {
      const c = map.getCenter();
      onMoveEnd(c.lat, c.lng);
    },
    click(e) {
      map.panTo(e.latlng, { animate: true });
    },
  });

  return null;
}

export default function LocationPicker({
  location = "",
  barangay = "",
  street = "",
  landmark = "",
  latitude = null,
  longitude = null,
  onChange,
  required = false,
  error = "",
  hideHeader = false,
  step: controlledStep,
  onStepChange,
  onValidityChange,
  extraStep2Content = null,
}) {
  const hasValidInputCoords =
    latitude != null && longitude != null && isWithinRoxas(latitude, longitude);

  const initialLat = hasValidInputCoords ? Number(latitude) : ROXAS_CENTER[0];
  const initialLng = hasValidInputCoords ? Number(longitude) : ROXAS_CENTER[1];

  const initialBarangay =
    barangay ||
    (hasValidInputCoords
      ? findNearestRoxasBarangay(initialLat, initialLng).name
      : location &&
          ROXAS_BARANGAYS.find((b) =>
            location.toLowerCase().includes(b.name.toLowerCase()),
          )?.name) ||
    ROXAS_BARANGAYS[0].name;

  const [internalStep, setInternalStep] = useState(1);
  const activeStep = controlledStep ?? internalStep;
  const setActiveStep = useCallback(
    (next) => {
      if (controlledStep === undefined) setInternalStep(next);
      onStepChange?.(next);
    },
    [controlledStep, onStepChange],
  );

  const [selectedBarangay, setSelectedBarangay] = useState(initialBarangay);
  const [autoMatched, setAutoMatched] = useState(false);
  const [streetInput, setStreetInput] = useState(street || "");
  const [landmarkInput, setLandmarkInput] = useState(landmark || "");
  const [coords, setCoords] = useState([initialLat, initialLng]);
  const [liveCenter, setLiveCenter] = useState([initialLat, initialLng]);
  const [isPanning, setIsPanning] = useState(false);
  const [outsideRoxas, setOutsideRoxas] = useState(false);
  const [boundaryError, setBoundaryError] = useState("");
  const [gpsAccuracy, setGpsAccuracy] = useState(null);
  const [locating, setLocating] = useState(false);
  const [copiedCoords, setCopiedCoords] = useState(false);

  // Search state
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [remoteResults, setRemoteResults] = useState([]);
  const [searchingRemote, setSearchingRemote] = useState(false);
  const searchBoxRef = useRef(null);

  // Imperative map flyTo trigger
  const [targetView, setTargetView] = useState(null);
  const seqRef = useRef(0);
  const programmaticRef = useRef(false);
  const lastValidCoordsRef = useRef([initialLat, initialLng]);
  const stateRef = useRef({
    selectedBarangay: initialBarangay,
    streetInput: street || "",
    landmarkInput: landmark || "",
  });

  useEffect(() => {
    stateRef.current = { selectedBarangay, streetInput, landmarkInput };
  }, [selectedBarangay, streetInput, landmarkInput]);

  useEffect(() => {
    onValidityChange?.(!outsideRoxas);
  }, [outsideRoxas, onValidityChange]);

  const flyToPoint = useCallback((lat, lng, zoom = 16) => {
    seqRef.current += 1;
    setTargetView({ lat, lng, zoom, seq: seqRef.current });
  }, []);

  const notifyChange = useCallback(
    (b, s, l, lat, lng) => {
      const fullAddress = formatRoxasAddress(b, s, l);
      onChange?.({
        barangay: b,
        street: s,
        landmark: l,
        location: fullAddress,
        latitude: lat,
        longitude: lng,
      });
    },
    [onChange],
  );

  // Sync external prop changes
  useEffect(() => {
    if (barangay && barangay !== stateRef.current.selectedBarangay) {
      setSelectedBarangay(barangay);
    }
    if (
      latitude != null &&
      longitude != null &&
      isWithinRoxas(latitude, longitude)
    ) {
      const numLat = Number(latitude);
      const numLng = Number(longitude);
      setCoords((prev) => {
        if (
          Math.abs(prev[0] - numLat) < 1e-6 &&
          Math.abs(prev[1] - numLng) < 1e-6
        ) {
          return prev;
        }
        lastValidCoordsRef.current = [numLat, numLng];
        setLiveCenter([numLat, numLng]);
        return [numLat, numLng];
      });
    }
  }, [barangay, latitude, longitude]);

  // Close search dropdown on outside click
  useEffect(() => {
    const handleOutside = (e) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const handleMoveStart = useCallback(() => {
    setIsPanning(true);
  }, []);

  const handleMoving = useCallback((lat, lng) => {
    setLiveCenter([lat, lng]);
    setOutsideRoxas(!isWithinRoxas(lat, lng));
  }, []);

  const handleMoveEnd = useCallback(
    (lat, lng) => {
      setIsPanning(false);
      setLiveCenter([lat, lng]);

      if (programmaticRef.current) {
        programmaticRef.current = false;
        setOutsideRoxas(!isWithinRoxas(lat, lng));
        return;
      }

      if (!isWithinRoxas(lat, lng)) {
        setOutsideRoxas(true);
        setBoundaryError(
          "Crosshair is outside Roxas, Oriental Mindoro. Pan inside the boundary or tap Snap back.",
        );
        return;
      }

      const roundedLat = parseFloat(lat.toFixed(6));
      const roundedLng = parseFloat(lng.toFixed(6));
      setOutsideRoxas(false);
      setBoundaryError("");
      setCoords([roundedLat, roundedLng]);
      lastValidCoordsRef.current = [roundedLat, roundedLng];

      const nearest = findNearestRoxasBarangay(roundedLat, roundedLng);
      const nextBarangay = nearest.name;
      setSelectedBarangay(nextBarangay);
      setAutoMatched(true);

      notifyChange(
        nextBarangay,
        stateRef.current.streetInput,
        stateRef.current.landmarkInput,
        roundedLat,
        roundedLng,
      );
    },
    [notifyChange],
  );

  const handleSnapBack = () => {
    const [lat, lng] = lastValidCoordsRef.current;
    setOutsideRoxas(false);
    setBoundaryError("");
    flyToPoint(lat, lng, 15);
  };

  const handleResetToBarangay = () => {
    const [lat, lng] = getBarangayCoordinates(selectedBarangay);
    const roundedLat = parseFloat(lat.toFixed(6));
    const roundedLng = parseFloat(lng.toFixed(6));
    setCoords([roundedLat, roundedLng]);
    setLiveCenter([roundedLat, roundedLng]);
    lastValidCoordsRef.current = [roundedLat, roundedLng];
    setOutsideRoxas(false);
    setBoundaryError("");
    setGpsAccuracy(null);
    flyToPoint(roundedLat, roundedLng, 15);
    notifyChange(
      selectedBarangay,
      streetInput,
      landmarkInput,
      roundedLat,
      roundedLng,
    );
  };

  const handleBarangayChange = (newBarangay) => {
    setSelectedBarangay(newBarangay);
    setAutoMatched(false);
    setBoundaryError("");
    setOutsideRoxas(false);

    const [lat, lng] = getBarangayCoordinates(newBarangay);
    const roundedLat = parseFloat(lat.toFixed(6));
    const roundedLng = parseFloat(lng.toFixed(6));
    setCoords([roundedLat, roundedLng]);
    setLiveCenter([roundedLat, roundedLng]);
    lastValidCoordsRef.current = [roundedLat, roundedLng];
    setGpsAccuracy(null);
    flyToPoint(roundedLat, roundedLng, 15);

    notifyChange(
      newBarangay,
      streetInput,
      landmarkInput,
      roundedLat,
      roundedLng,
    );
  };

  const handleStreetChange = (newStreet) => {
    setStreetInput(newStreet);
    notifyChange(
      selectedBarangay,
      newStreet,
      landmarkInput,
      coords[0],
      coords[1],
    );
  };

  const handleLandmarkChange = (newLandmark) => {
    setLandmarkInput(newLandmark);
    notifyChange(
      selectedBarangay,
      streetInput,
      newLandmark,
      coords[0],
      coords[1],
    );
  };

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      return toast.error("Geolocation is not supported by your browser");
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude: gpsLat, longitude: gpsLng, accuracy } = pos.coords;
        setLocating(false);

        if (!isWithinRoxas(gpsLat, gpsLng)) {
          setBoundaryError(
            "Your device GPS is outside Roxas, Oriental Mindoro. Pan the map or search a Barangay instead.",
          );
          toast.error(
            "Your current GPS is outside Roxas, Oriental Mindoro.",
          );
          return;
        }

        const roundedLat = parseFloat(gpsLat.toFixed(6));
        const roundedLng = parseFloat(gpsLng.toFixed(6));
        const nearest = findNearestRoxasBarangay(roundedLat, roundedLng);

        setBoundaryError("");
        setOutsideRoxas(false);
        setCoords([roundedLat, roundedLng]);
        setLiveCenter([roundedLat, roundedLng]);
        lastValidCoordsRef.current = [roundedLat, roundedLng];
        setSelectedBarangay(nearest.name);
        setAutoMatched(true);
        setGpsAccuracy(
          Number.isFinite(accuracy) ? Math.min(Math.max(accuracy, 15), 250) : 40,
        );
        flyToPoint(roundedLat, roundedLng, 17);
        toast.success(`GPS pinned in Brgy. ${nearest.name}`);

        notifyChange(
          nearest.name,
          streetInput,
          landmarkInput,
          roundedLat,
          roundedLng,
        );
      },
      (err) => {
        setLocating(false);
        console.warn("GPS location error:", err);
        toast.error(
          "Unable to get GPS position. Search a Barangay or pan the map instead.",
        );
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  // Local filtered suggestions (Barangays + Landmarks)
  const localMatches = useMemo(() => {
    const q = query.trim().toLowerCase();
    const barangayItems = ROXAS_BARANGAYS.filter(
      (b) =>
        !q ||
        b.name.toLowerCase().includes(q) ||
        b.description.toLowerCase().includes(q),
    ).map((b) => ({
      id: `brgy-${b.name}`,
      kind: "Barangay",
      label: `Brgy. ${b.name}`,
      sub: b.description,
      barangay: b.name,
      lat: b.lat,
      lng: b.lng,
    }));

    const landmarkItems = ROXAS_LANDMARKS.filter(
      (l) =>
        !q ||
        l.name.toLowerCase().includes(q) ||
        l.barangay.toLowerCase().includes(q) ||
        l.note.toLowerCase().includes(q),
    ).map((l) => ({
      id: `lm-${l.name}`,
      kind: "Landmark",
      label: l.name,
      sub: `Brgy. ${l.barangay} · ${l.note}`,
      barangay: l.barangay,
      landmarkName: l.name,
      lat: l.lat,
      lng: l.lng,
    }));

    return q ? [...landmarkItems, ...barangayItems].slice(0, 7) : [...landmarkItems.slice(0, 3), ...barangayItems.slice(0, 5)];
  }, [query]);

  const handleSelectPlace = (place) => {
    const roundedLat = parseFloat(Number(place.lat).toFixed(6));
    const roundedLng = parseFloat(Number(place.lng).toFixed(6));
    if (!isWithinRoxas(roundedLat, roundedLng)) {
      toast.error("That result is outside Roxas, Oriental Mindoro.");
      return;
    }

    const nextBarangay =
      place.barangay || findNearestRoxasBarangay(roundedLat, roundedLng).name;
    const nextLandmark =
      !landmarkInput && place.landmarkName
        ? `Near ${place.landmarkName}`
        : landmarkInput;

    setSelectedBarangay(nextBarangay);
    setAutoMatched(!place.barangay);
    if (nextLandmark !== landmarkInput) setLandmarkInput(nextLandmark);
    setCoords([roundedLat, roundedLng]);
    setLiveCenter([roundedLat, roundedLng]);
    lastValidCoordsRef.current = [roundedLat, roundedLng];
    setOutsideRoxas(false);
    setBoundaryError("");
    setGpsAccuracy(null);
    setQuery(place.label);
    setSearchOpen(false);
    setRemoteResults([]);
    flyToPoint(roundedLat, roundedLng, place.kind === "Barangay" ? 15 : 16);

    notifyChange(
      nextBarangay,
      streetInput,
      nextLandmark,
      roundedLat,
      roundedLng,
    );
  };

  const handleRemoteSearch = async () => {
    const q = query.trim();
    if (!q || searchingRemote) return;
    setSearchingRemote(true);
    setSearchOpen(true);
    try {
      const { minLng, maxLat, maxLng, minLat } = ROXAS_BOUNDING_BOX;
      const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&bounded=1&viewbox=${minLng},${maxLat},${maxLng},${minLat}&q=${encodeURIComponent(
        `${q}, Roxas, Oriental Mindoro, Philippines`,
      )}`;
      const res = await fetch(url, {
        headers: { Accept: "application/json" },
      });
      if (!res.ok) throw new Error("Search unavailable");
      const data = await res.json();
      const inside = (Array.isArray(data) ? data : [])
        .filter((item) => isWithinRoxas(Number(item.lat), Number(item.lon)))
        .map((item) => {
          const lat = Number(item.lat);
          const lng = Number(item.lon);
          const nearest = findNearestRoxasBarangay(lat, lng);
          return {
            id: `osm-${item.place_id}`,
            kind: "Map match",
            label: item.name || item.display_name.split(",")[0],
            sub: `Near Brgy. ${nearest.name}, Roxas`,
            barangay: nearest.name,
            lat,
            lng,
          };
        });
      setRemoteResults(inside);
      if (inside.length === 0) {
        toast("No matching roads found inside Roxas — try selecting a Barangay.");
      }
    } catch {
      toast.error("Street search is unavailable right now. Pick a Barangay or pan the map.");
    } finally {
      setSearchingRemote(false);
    }
  };

  const handleCopyCoords = async () => {
    const text = `${coords[0].toFixed(5)}, ${coords[1].toFixed(5)}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedCoords(true);
      toast.success("Coordinates copied");
      window.setTimeout(() => setCopiedCoords(false), 1500);
    } catch {
      toast.error("Couldn't copy coordinates");
    }
  };

  const formattedAddress = formatRoxasAddress(
    selectedBarangay,
    streetInput,
    landmarkInput,
  );
  const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${coords[0]},${coords[1]}`;

  return (
    <div className="space-y-3 font-sans">
      {!hideHeader && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <label className="flex items-center gap-1.5 text-sm font-extrabold text-[#101b30]">
              <MapPin className="h-4 w-4 text-[#966200]" />
              <span>Pickup &amp; Lister Location</span>
              {required && <span className="text-red-500">*</span>}
            </label>
            <p className="text-xs text-slate-500">
              Restricted to{" "}
              <strong className="text-slate-700">Roxas, Oriental Mindoro</strong>
            </p>
          </div>
          <span className="rounded-full border border-[#eadfc6] bg-[#fef4d6] px-2.5 py-0.5 text-[11px] font-bold text-[#966200]">
            Roxas Municipal Map
          </span>
        </div>
      )}

      {/* ── 2-STEP PRECISION SWITCHER ── */}
      <div
        role="tablist"
        aria-label="Location setup steps"
        className="grid grid-cols-2 gap-2 rounded-2xl border border-[#e6dfd1] bg-[#f8f5ef] p-1.5"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeStep === 1}
          onClick={() => setActiveStep(1)}
          className={`flex items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-bold transition cursor-pointer ${
            activeStep === 1
              ? "bg-[#101b30] text-white shadow-sm"
              : "bg-white text-slate-600 hover:text-[#101b30]"
          }`}
        >
          <span
            className={`grid h-5 w-5 shrink-0 place-items-center rounded-full text-[10px] font-black ${
              activeStep === 1
                ? "bg-[#ffc52f] text-[#101b30]"
                : "bg-[#fef4d6] text-[#966200]"
            }`}
          >
            1
          </span>
          <span className="truncate">Pin on Roxas Map</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeStep === 2}
          onClick={() => setActiveStep(2)}
          className={`flex items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-bold transition cursor-pointer ${
            activeStep === 2
              ? "bg-[#101b30] text-white shadow-sm"
              : "bg-white text-slate-600 hover:text-[#101b30]"
          }`}
        >
          <span
            className={`grid h-5 w-5 shrink-0 place-items-center rounded-full text-[10px] font-black ${
              activeStep === 2
                ? "bg-[#ffc52f] text-[#101b30]"
                : "bg-[#fef4d6] text-[#966200]"
            }`}
          >
            2
          </span>
          <span className="truncate">Confirm Details</span>
        </button>
      </div>

      {/* ── STEP 1: INTERACTIVE CROSSHAIR MAP ── */}
      <div className={activeStep === 1 ? "space-y-2.5" : "hidden"}>
        {/* Search + GPS Bar (above map to avoid covering Leaflet controls) */}
        <div ref={searchBoxRef} className="relative z-20 flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onFocus={() => setSearchOpen(true)}
              onChange={(e) => {
                setQuery(e.target.value);
                setSearchOpen(true);
                if (!e.target.value.trim()) setRemoteResults([]);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  if (localMatches.length > 0 && !remoteResults.length) {
                    handleSelectPlace(localMatches[0]);
                  } else {
                    handleRemoteSearch();
                  }
                } else if (e.key === "Escape") {
                  setSearchOpen(false);
                }
              }}
              placeholder="Jump to barangay, road, or landmark in Roxas…"
              className="w-full rounded-full border border-slate-200 bg-white py-2 pl-8 pr-8 text-xs font-medium text-[#101b30] placeholder:text-slate-400 shadow-2xs outline-none transition focus:border-[#101b30] focus:ring-2 focus:ring-[#101b30]/10"
            />
            {query && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  setQuery("");
                  setRemoteResults([]);
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}

            {searchOpen && (
              <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-30 max-h-60 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl">
                {localMatches.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectPlace(item)}
                    className="flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left transition hover:bg-[#f8f5ef] cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-xs font-bold text-[#101b30]">
                        {item.label}
                      </div>
                      <div className="truncate text-[10.5px] text-slate-500">
                        {item.sub}
                      </div>
                    </div>
                    <span className="shrink-0 rounded-full bg-[#f4f5f7] px-2 py-0.5 text-[10px] font-bold text-slate-600">
                      {item.kind}
                    </span>
                  </button>
                ))}

                {remoteResults.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectPlace(item)}
                    className="flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left transition hover:bg-[#f8f5ef] cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-xs font-bold text-[#101b30]">
                        {item.label}
                      </div>
                      <div className="truncate text-[10.5px] text-slate-500">
                        {item.sub}
                      </div>
                    </div>
                    <span className="shrink-0 rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700">
                      Street
                    </span>
                  </button>
                ))}

                {query.trim().length >= 2 && (
                  <button
                    type="button"
                    onClick={handleRemoteSearch}
                    disabled={searchingRemote}
                    className="mt-1 flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-[#101b30] hover:bg-slate-100 cursor-pointer"
                  >
                    {searchingRemote ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Search className="h-3.5 w-3.5" />
                    )}
                    <span>
                      {searchingRemote
                        ? "Searching Roxas roads…"
                        : `Search Roxas streets for “${query.trim()}”`}
                    </span>
                  </button>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleUseCurrentLocation}
            disabled={locating}
            title="Pin using your current GPS inside Roxas"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#101b30] px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-[#1f355f] disabled:opacity-60 cursor-pointer"
          >
            {locating ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#ffc52f]" />
            ) : (
              <LocateFixed className="h-3.5 w-3.5 text-[#ffc52f]" />
            )}
            <span className="hidden sm:inline">
              {locating ? "Locating…" : "Use my GPS"}
            </span>
            <span className="sm:hidden">{locating ? "…" : "GPS"}</span>
          </button>
        </div>

        {/* Interactive Map Container with Fixed Center Crosshair */}
        <div className="relative h-64 sm:h-72 w-full overflow-hidden rounded-2xl border border-slate-200 shadow-inner">
          <MapContainer
            center={coords}
            zoom={15}
            minZoom={12}
            maxBounds={ROXAS_BOUNDS}
            maxBoundsViscosity={0.85}
            scrollWheelZoom={true}
            className="h-full w-full"
            style={{ height: "100%", width: "100%", zIndex: 1 }}
          >
            <RoxasBasemap switchPosition="topright" />

            <MapBridge
              targetView={targetView}
              visible={activeStep === 1}
              programmaticRef={programmaticRef}
              onMoveStart={handleMoveStart}
              onMoving={handleMoving}
              onMoveEnd={handleMoveEnd}
            />

            {gpsAccuracy && !outsideRoxas && (
              <Circle
                center={coords}
                radius={gpsAccuracy}
                pathOptions={{
                  color: "#2563eb",
                  fillColor: "#3b82f6",
                  fillOpacity: 0.14,
                  weight: 1.5,
                }}
              />
            )}
          </MapContainer>

          {/* Fixed Center Crosshair Pin (Grab/Airbnb style) */}
          <div className="pointer-events-none absolute left-1/2 top-1/2 z-[450] flex -translate-x-1/2 -translate-y-full flex-col items-center">
            <div
              className={`mb-1 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold shadow-md transition-all ${
                outsideRoxas
                  ? "bg-red-600 text-white"
                  : "bg-[#101b30]/95 text-white"
              }`}
            >
              {outsideRoxas ? (
                "Outside Roxas boundary"
              ) : isPanning ? (
                "Release to set pin"
              ) : (
                <>
                  <span className="text-[#ffc52f]">Brgy. {selectedBarangay}</span>
                  <span className="hidden sm:inline"> · Move map to aim</span>
                </>
              )}
            </div>
            <svg
              width="34"
              height="42"
              viewBox="0 0 34 42"
              className={`drop-shadow-md transition-transform duration-150 ${
                isPanning ? "-translate-y-1.5 scale-105" : ""
              }`}
              aria-hidden="true"
            >
              <ellipse
                cx="17"
                cy="38"
                rx={isPanning ? "6" : "8"}
                ry="3"
                fill="rgba(16,27,48,0.28)"
              />
              <path
                d="M17,2 C9,2 3,8 3,16 C3,26 17,36 17,36 C17,36 31,26 31,16 C31,8 25,2 17,2 Z"
                fill={outsideRoxas ? "#dc2626" : "#101b30"}
                stroke="#ffffff"
                strokeWidth="2.2"
              />
              <circle
                cx="17"
                cy="15.5"
                r="5"
                fill={outsideRoxas ? "#fecaca" : "#ffc52f"}
              />
            </svg>
          </div>
        </div>

        {/* Clean Docked Status & Action Bar (never collides with Leaflet attribution) */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-[#f8f5ef] px-3 py-2 text-xs">
          <div className="flex min-w-0 items-center gap-1.5">
            {outsideRoxas ? (
              <>
                <AlertCircle className="h-3.5 w-3.5 shrink-0 text-red-600" />
                <span className="truncate font-bold text-red-700">
                  Outside Roxas
                </span>
              </>
            ) : (
              <>
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                <span className="font-bold text-[#101b30]">Inside Roxas</span>
                <span className="text-slate-400">·</span>
                <button
                  type="button"
                  onClick={handleCopyCoords}
                  title="Copy coordinates"
                  className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-slate-600 hover:text-[#101b30] cursor-pointer"
                >
                  <span>
                    {liveCenter[0].toFixed(5)}, {liveCenter[1].toFixed(5)}
                  </span>
                  {copiedCoords ? (
                    <Check className="h-3 w-3 text-emerald-600" />
                  ) : (
                    <Copy className="h-3 w-3 text-slate-400" />
                  )}
                </button>
              </>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {outsideRoxas ? (
              <button
                type="button"
                onClick={handleSnapBack}
                className="inline-flex items-center gap-1 rounded-full bg-red-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-red-700 cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                Snap back
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleResetToBarangay}
                  title={`Center on Brgy. ${selectedBarangay}`}
                  className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:border-slate-300 hover:text-[#101b30] cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset
                </button>
                <a
                  href={googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-full bg-[#101b30] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#1f355f]"
                >
                  <span>Google Maps</span>
                  <ExternalLink className="h-3 w-3 text-[#ffc52f]" />
                </a>
              </>
            )}
          </div>
        </div>

        {/* Inline Step 1 -> Step 2 CTA when uncontrolled (AddProduct, Profile, Settings) */}
        {controlledStep === undefined && (
          <div className="flex items-center justify-between gap-2 pt-0.5">
            <p className="truncate text-[11px] text-slate-500">
              Pan or tap map to position pin, then confirm details.
            </p>
            <button
              type="button"
              disabled={outsideRoxas}
              onClick={() => setActiveStep(2)}
              className="shrink-0 rounded-full bg-[#ffc52f] px-3.5 py-1.5 text-xs font-extrabold text-[#101b30] shadow-xs transition hover:bg-[#ffd159] disabled:opacity-50 cursor-pointer"
            >
              Confirm Pin →
            </button>
          </div>
        )}
      </div>

      {/* ── STEP 2: CONFIRM ADDRESS & DETAILS ── */}
      {activeStep === 2 && (
        <div className="space-y-3">
          {/* Pinned coordinates recap bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#eadfc6] bg-[#fffaf0] px-3.5 py-2.5">
            <div className="flex min-w-0 items-center gap-2">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-[#101b30] text-[#ffc52f]">
                <Navigation className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <div className="text-xs font-extrabold text-[#101b30]">
                  Pinned in Brgy. {selectedBarangay}
                </div>
                <div className="font-mono text-[11px] text-slate-500">
                  {coords[0].toFixed(5)}, {coords[1].toFixed(5)}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveStep(1)}
              className="rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-bold text-[#101b30] hover:bg-slate-50 cursor-pointer"
            >
              Adjust pin
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {/* Barangay Selector */}
            <div>
              <div className="mb-1 flex items-center justify-between gap-1">
                <label className="text-xs font-bold text-slate-700">
                  Barangay <span className="text-red-500">*</span>
                </label>
                {autoMatched && (
                  <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                    ✓ Detected from pin
                  </span>
                )}
              </div>
              <select
                value={selectedBarangay}
                onChange={(e) => handleBarangayChange(e.target.value)}
                className="w-full cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-[#101b30] outline-none transition focus:border-[#101b30] focus:ring-2 focus:ring-[#101b30]/10"
              >
                {ROXAS_BARANGAYS.map((b) => (
                  <option key={b.name} value={b.name}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Street / Purok / Sitio */}
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Street / Purok / Sitio{" "}
                <span className="font-normal text-slate-400">(optional)</span>
              </label>
              <input
                type="text"
                value={streetInput}
                onChange={(e) => handleStreetChange(e.target.value)}
                placeholder="e.g. Purok 3 or Rizal St."
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-medium text-[#101b30] placeholder:text-slate-400 outline-none transition focus:border-[#101b30] focus:ring-2 focus:ring-[#101b30]/10"
              />
            </div>
          </div>

          {/* Nearby Landmark */}
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              Nearby Landmark{" "}
              <span className="font-normal text-slate-400">
                (helps renters find pickup easily)
              </span>
            </label>
            <input
              type="text"
              value={landmarkInput}
              onChange={(e) => handleLandmarkChange(e.target.value)}
              placeholder="e.g. Near Barangay Hall or across Public Market"
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-medium text-[#101b30] placeholder:text-slate-400 outline-none transition focus:border-[#101b30] focus:ring-2 focus:ring-[#101b30]/10"
            />
          </div>

          {/* Formatted Address Preview Card */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200/80 bg-[#f8f5ef] px-3.5 py-2.5 text-xs">
            <div className="flex min-w-0 items-start gap-2">
              <Compass className="mt-0.5 h-4 w-4 shrink-0 text-[#966200]" />
              <div className="min-w-0">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#966200]">
                  Saved pickup address
                </div>
                <div className="break-words font-bold text-[#101b30]">
                  {formattedAddress}
                </div>
              </div>
            </div>
            <a
              href={googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex shrink-0 items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-[#101b30] hover:bg-slate-50"
            >
              Verify on Maps
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>

          {extraStep2Content}
        </div>
      )}

      {/* Boundary / Form Error Alert */}
      {(boundaryError || error) && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
          <span>{boundaryError || error}</span>
        </div>
      )}
    </div>
  );
}

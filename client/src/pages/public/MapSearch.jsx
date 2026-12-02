import RoxasBasemap from "../../components/RoxasBasemap";
import "./MapSearch.css";
import { apiAssetUrl } from "../../config";
import { useCallback, useState, useEffect, useRef, useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  MapContainer,
  Marker,
  Popup,
  Circle,
  ZoomControl,
  useMap,
  useMapEvents,
} from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import {
  AlertCircle,
  ArrowRight,
  Building2,
  CalendarDays,
  Camera,
  Car,
  Check,
  Crosshair,
  Dumbbell,
  GraduationCap,
  Heart,
  Home,
  LayoutGrid,
  LocateFixed,
  MapPin,
  Maximize,
  MessageSquare,
  RotateCcw,
  Search,
  Share2,
  Star,
  Tent,
  X,
} from "lucide-react";
import { getProduct, getProducts } from "../../api/products";
import { useCustomerLocation } from "../../context/CustomerLocationContext";
import { useFavorites } from "../../context/FavoritesContext";
import { calculateDistance, formatDistance } from "../../utils/geo";
import { getListingCode } from "../../utils/listingCode";
import {
  ROXAS_CENTER,
  ROXAS_BOUNDS,
  ROXAS_BARANGAYS,
  isWithinRoxas,
  getBarangayCoordinates,
} from "../../utils/roxasLocation";
import api from "../../api/axios";
import LoadingSpinner from "../../components/LoadingSpinner";
import toast from "react-hot-toast";

const CATEGORIES = [
  { id: "", label: "All equipment", icon: LayoutGrid },
  { id: "Cameras", label: "Cameras", icon: Camera },
  { id: "Camping", label: "Camping", icon: Tent },
  { id: "Sports", label: "Sports", icon: Dumbbell },
  { id: "Event", label: "Events", icon: CalendarDays },
  { id: "Household", label: "Household", icon: Home },
  { id: "School", label: "School", icon: GraduationCap },
  { id: "Vehicles", label: "Vehicles", icon: Car },
  { id: "Apartments", label: "Apartments", icon: Building2 },
];

const formatPrice = (price) =>
  `₱${Number(price || 0).toLocaleString("en-PH")}`;

const rentalLength = ({ min_days, max_days }) => {
  const min = min_days || 1;
  const max = max_days || 30;
  return min === max
    ? `${min} day${min === 1 ? "" : "s"}`
    : `${min}–${max} days`;
};

const showPlaceholder = ({ currentTarget }) => {
  if (!currentTarget.src.endsWith("/placeholder.svg"))
    currentTarget.src = "/placeholder.svg";
};

const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function MapRentalCard({
  product,
  distance,
  selected,
  onSelect,
  onHover,
  onLeave,
  cardRef,
}) {
  const { favoriteIds, toggleFavorite } = useFavorites();
  const [shareCopied, setShareCopied] = useState(false);
  const favorite = favoriteIds.has(product.id);
  const isAvailable = product.availability === "available";
  const image = apiAssetUrl(product.primary_image) || "/placeholder.svg";

  const shareListing = async () => {
    const url = new URL(`/product/${product.id}`, window.location.origin).href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: product.title,
          text: `Rent ${product.title} for ₱${Number(product.price_per_day || 0).toLocaleString("en-PH")} per day`,
          url,
        });
      } catch {
        // Dismissing the native share sheet is a normal user action.
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setShareCopied(true);
      window.setTimeout(() => setShareCopied(false), 1400);
    } catch {
      setShareCopied(false);
    }
  };

  return (
    <article
      ref={cardRef}
      onMouseEnter={onHover}
      onMouseLeave={onLeave}
      className={`map-rental-card${selected ? " is-selected" : ""}`}
    >
      <div className="map-card-media">
        <button
          type="button"
          className="map-card-photo"
          onClick={onSelect}
          aria-label={`Show ${product.title} on map`}
        >
          <img
            src={image}
            alt=""
            loading="lazy"
            onError={showPlaceholder}
          />
        </button>
        <button
          type="button"
          className={`map-card-favorite${favorite ? " is-saved" : ""}`}
          aria-label={`${favorite ? "Remove" : "Save"} ${product.title}${favorite ? " from" : " to"} favorites`}
          aria-pressed={favorite}
          onClick={() => toggleFavorite(product.id)}
        >
          <Heart size={17} fill={favorite ? "currentColor" : "none"} />
        </button>
      </div>

      <div className="map-card-body">
        <h2>
          <button type="button" onClick={onSelect}>
            {product.title}
          </button>
        </h2>
        <p className="map-card-place">
          <span>{product.barangay || product.location || "Roxas"}</span>
          {distance && <span>{distance}</span>}
        </p>
        <p className="map-card-price">
          <strong>{formatPrice(product.price_per_day)}</strong> per day
        </p>
        <p className="map-card-terms">
          <span className={isAvailable ? "is-available" : "is-unconfirmed"}>
            {isAvailable ? "Available" : "Check availability"}
          </span>
          <span>{rentalLength(product)}</span>
          {Number(product.avg_rating) > 0 && (
            <span>
              <Star size={13} fill="currentColor" aria-label="Rating" />
              {Number(product.avg_rating).toFixed(1)}
            </span>
          )}
        </p>
      </div>

      <div className="map-card-footer">
        <p>
          <span>{product.supplier_name || "Local supplier"}</span>
          <small>{getListingCode(product)}</small>
        </p>
        <button
          type="button"
          className={`map-icon-button${shareCopied ? " is-copied" : ""}`}
          aria-label={shareCopied ? "Listing link copied" : "Share listing"}
          onClick={shareListing}
        >
          {shareCopied ? <Check size={16} /> : <Share2 size={16} />}
        </button>
        {product.supplier_id && (
          <Link
            className="map-icon-button"
            to={`/messages?userId=${encodeURIComponent(product.supplier_id)}`}
            aria-label={`Message ${product.supplier_name || "supplier"}`}
          >
            <MessageSquare size={16} />
          </Link>
        )}
        <Link to={`/product/${product.id}`} className="map-card-view">
          View
        </Link>
      </div>
    </article>
  );
}

const PIN_HEIGHT = 38;
const MAX_ZOOM = 18;

function priceIcon(price, active, stackIndex) {
  // Pins that share one address are stacked so each price stays readable.
  const lift = stackIndex * (PIN_HEIGHT + 4);
  return L.divIcon({
    className: "rental-price-marker",
    html: `<span class="${active ? "is-active" : ""}${stackIndex ? " is-stacked" : ""}">${formatPrice(price)}</span>`,
    iconSize: [92, PIN_HEIGHT],
    iconAnchor: [46, PIN_HEIGHT + 6 + lift],
    popupAnchor: [0, -(PIN_HEIGHT + 8) - lift],
  });
}

// Group pins that would cover each other at this zoom. The selected listing
// always keeps its own pin, because its popup is attached to it.
function groupPins(map, zoom, products, selectedId) {
  const groups = [];
  const ordered = [...products].sort(
    (a, b) => (b.id === selectedId) - (a.id === selectedId),
  );
  for (const product of ordered) {
    const point = map.project(
      [Number(product.latitude), Number(product.longitude)],
      zoom,
    );
    const group = groups.find(
      ({ items, point: anchor }) =>
        (zoom >= MAX_ZOOM || items[0].id !== selectedId) &&
        Math.abs(anchor.x - point.x) < 84 &&
        Math.abs(anchor.y - point.y) < PIN_HEIGHT + 4,
    );
    if (group) group.items.push(product);
    else groups.push({ point, items: [product] });
  }
  return groups;
}

function RentalPins({ products, selectedId, hoveredId, renderPin }) {
  const map = useMap();
  const [zoom, setZoom] = useState(() => map.getZoom());
  useMapEvents({ zoomend: () => setZoom(map.getZoom()) });

  const groups = useMemo(
    () => groupPins(map, zoom, products, selectedId),
    [map, zoom, products, selectedId],
  );

  return groups.flatMap(({ items }) =>
    items.length === 1 || zoom >= MAX_ZOOM ? (
      items.map((product, index) => renderPin(product, index))
    ) : (
      <ClusterMarker
        key={`group-${items.map((item) => item.id).join("-")}`}
        items={items}
        active={items.some((item) => item.id === hoveredId)}
      />
    ),
  );
}

function ClusterMarker({ items, active }) {
  const map = useMap();
  const bounds = useMemo(
    () =>
      L.latLngBounds(
        items.map((item) => [Number(item.latitude), Number(item.longitude)]),
      ),
    [items],
  );
  const icon = useMemo(
    () =>
      L.divIcon({
        className: "rental-price-marker",
        html: `<span class="is-group${active ? " is-active" : ""}">${items.length} rentals</span>`,
        iconSize: [92, PIN_HEIGHT],
        iconAnchor: [46, PIN_HEIGHT + 6],
      }),
    [items.length, active],
  );
  return (
    <Marker
      position={bounds.getCenter()}
      icon={icon}
      title={`Zoom in to ${items.length} rentals`}
      zIndexOffset={active ? 1000 : 0}
      eventHandlers={{
        click: () =>
          map.flyToBounds(bounds, {
            padding: [90, 90],
            maxZoom: MAX_ZOOM,
            duration: 0.7,
            animate: !prefersReducedMotion(),
          }),
      }}
    />
  );
}

function RentalPopup({ children }) {
  const map = useMap();
  const [size, setSize] = useState(() => map.getSize());
  const popupRef = useRef(null);
  // Phones hide the category bar while a popup is open; wider screens keep it.
  const topPadding = window.innerWidth < 768 ? 12 : 72;
  // Leave room for the pin, the popup tip and the bottom padding.
  const maxHeight = Math.max(120, size.y - topPadding - 130);

  useEffect(() => {
    const onResize = () => setSize(map.getSize());
    map.on("resize", onResize);
    return () => map.off("resize", onResize);
  }, [map]);

  useEffect(() => {
    const popup = popupRef.current;
    if (!popup) return;
    Object.assign(popup.options, {
      minWidth: Math.min(208, Math.max(120, size.x - 64)),
      maxWidth: Math.min(260, Math.max(120, size.x - 64)),
      maxHeight,
      autoPanPaddingTopLeft: [12, topPadding],
    });
    popup.update();
  }, [size, maxHeight, topPadding]);

  // React Leaflet updates an open popup on every render, and Leaflet pans on
  // every update. Panning refetches listings, so that would never settle: keep
  // autoPan off except for one pass after opening.
  const eventHandlers = useMemo(
    () => ({
      add: ({ target: popup }) =>
        requestAnimationFrame(() => {
          if (!popup.isOpen()) return;
          popup.options.autoPan = true;
          popup.update();
          popup.options.autoPan = false;
        }),
    }),
    [],
  );

  return (
    <Popup
      ref={popupRef}
      autoPan={false}
      eventHandlers={eventHandlers}
      className="rental-map-popup"
      minWidth={Math.min(208, Math.max(120, size.x - 64))}
      maxWidth={Math.min(260, Math.max(120, size.x - 64))}
      maxHeight={maxHeight}
      autoPanPaddingTopLeft={[12, topPadding]}
      autoPanPaddingBottomRight={[12, 52]}
    >
      {children}
    </Popup>
  );
}

function EquipmentMarker({
  product,
  active,
  stackIndex,
  markerRef,
  children,
  ...props
}) {
  const position = useMemo(
    () => [Number(product.latitude), Number(product.longitude)],
    [product.latitude, product.longitude],
  );
  const icon = useMemo(
    () => priceIcon(product.price_per_day, active, stackIndex),
    [product.price_per_day, active, stackIndex],
  );
  return (
    <Marker ref={markerRef} position={position} icon={icon} {...props}>
      {children}
    </Marker>
  );
}

const RADIUS_OPTIONS = [
  { label: "Any distance", value: null },
  { label: "Within 500 m", value: 0.5 },
  { label: "Within 1 km", value: 1 },
  { label: "Within 2 km", value: 2 },
  { label: "Within 5 km", value: 5 },
  { label: "Within 10 km", value: 10 },
  { label: "Within 15 km", value: 15 },
];

const userBeaconIcon = L.divIcon({
  className: "user-beacon-marker",
  html: "<span></span>",
  iconSize: [28, 28],
  iconAnchor: [14, 14],
});

function MapDivider({ stacked = false }) {
  const [value, setValue] = useState(stacked ? 35 : 10);
  const dragOffset = useRef(0);
  const label = stacked ? "Resize map height" : "Resize results panel width";

  function resize(handle, percent) {
    const next = Math.max(0, Math.min(100, Math.round(percent)));
    setValue(next);
    handle.parentElement.style.setProperty(
      stacked ? "--map-height-fraction" : "--results-width-fraction",
      next / 100,
    );
  }

  return (
    <div
      role="separator"
      tabIndex={0}
      aria-label={label}
      aria-orientation={stacked ? "horizontal" : "vertical"}
      aria-controls={stacked ? "rental-map-panel" : "rental-results-panel"}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={value}
      title={label}
      className={`map-divider ${stacked ? "is-horizontal" : "is-vertical"}`}
      onPointerDown={(event) => {
        if (event.button !== 0 || !event.isPrimary) return;
        const handle = event.currentTarget;
        const rect = handle.getBoundingClientRect();
        dragOffset.current = stacked ? event.clientY - rect.top : event.clientX - rect.left;
        handle.setPointerCapture(event.pointerId);
      }}
      onPointerMove={(event) => {
        const handle = event.currentTarget;
        if (!handle.hasPointerCapture(event.pointerId)) return;
        const workspace = handle.parentElement;
        const rect = workspace.getBoundingClientRect();
        const distance = stacked
          ? event.clientY - rect.top - workspace.clientTop
          : event.clientX - rect.left - workspace.clientLeft;
        // Matches the pane limits in MapSearch.css.
        const minimum = stacked ? 260 : 360;
        const maximum = stacked ? 620 : workspace.clientWidth * 0.65;
        resize(handle, 100 * (distance - dragOffset.current - minimum) / (maximum - minimum));
      }}
      onKeyDown={(event) => {
        const next = {
          Home: 0,
          End: 100,
          [stacked ? "ArrowUp" : "ArrowLeft"]: value - 5,
          [stacked ? "ArrowDown" : "ArrowRight"]: value + 5,
        }[event.key];
        if (next === undefined) return;
        event.preventDefault();
        resize(event.currentTarget, next);
      }}
    />
  );
}

// Helper component to handle map instance and smooth fly-to
function MapController({ flyTarget, onBoundsChange, onArrive }) {
  const map = useMap();
  useEffect(() => {
    const observer = new ResizeObserver(() =>
      map.invalidateSize({ animate: false, debounceMoveend: true }),
    );
    observer.observe(map.getContainer());
    return () => observer.disconnect();
  }, [map]);

  useEffect(() => {
    if (!flyTarget) return undefined;
    const options = { duration: 0.7, animate: !prefersReducedMotion() };
    const arrive = () => onArrive(flyTarget.openId);
    if (flyTarget.openId) map.once("moveend", arrive);
    if (flyTarget.bounds) map.flyToBounds(flyTarget.bounds, options);
    else map.flyTo(flyTarget.coords, flyTarget.zoom || 14, options);
    return () => map.off("moveend", arrive);
  }, [flyTarget, map, onArrive]);

  useMapEvents({
    moveend: () => {
      const b = map.getBounds();
      onBoundsChange({
        minLat: b.getSouth(),
        maxLat: b.getNorth(),
        minLng: b.getWest(),
        maxLng: b.getEast(),
        centerLat: map.getCenter().lat,
        centerLng: map.getCenter().lng,
      });
    },
  });

  return null;
}

// Helper to capture clicks on the map when manual pinning mode is active
function MapClickHandler({ active, onSelectLocation }) {
  useMapEvents({
    click(e) {
      if (active) {
        onSelectLocation(e.latlng.lat, e.latlng.lng);
      }
    },
  });
  return null;
}

// Leave room around the town so edge pins and their popups can be centered.
const PAN_LIMITS = L.latLngBounds(ROXAS_BOUNDS).pad(0.35);

export default function MapSearch() {
  const [searchParams, setSearchParams] = useSearchParams();
  const categoryParam = searchParams.get("category") || "";
  const barangayParam = searchParams.get("barangay") || "";
  const focusedProductParam = searchParams.get("product") || "";

  const [selectedCategory, setSelectedCategory] = useState(categoryParam);
  const [selectedBarangay, setSelectedBarangay] = useState(barangayParam);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [retry, setRetry] = useState(0);
  const mapPanelRef = useRef(null);
  const [bounds, setBounds] = useState(null);

  // Geolocation & Radius state
  const {
    customerCoords,
    setCustomerCoords,
    requestCustomerLocation,
    selectBarangay,
  } = useCustomerLocation();
  const [userLocation, setUserLocation] = useState(
    customerCoords || ROXAS_CENTER,
  );
  const [isGpsSource, setIsGpsSource] = useState(false);
  const [locating, setLocating] = useState(false);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [selectedRadius, setSelectedRadius] = useState(null); // in km
  const [flyTarget, setFlyTarget] = useState(null);
  const [focusedProduct, setFocusedProduct] = useState(null);
  const [restoringFocusedProduct, setRestoringFocusedProduct] = useState(
    Boolean(focusedProductParam),
  );

  // Manual Location Selection Fallback state
  const [showManualBar, setShowManualBar] = useState(false);
  const [manualQuery, setManualQuery] = useState("");
  const [searchingManual, setSearchingManual] = useState(false);
  const [isManualPinMode, setIsManualPinMode] = useState(false);

  // Card & Marker synchronization
  const [hoveredId, setHoveredId] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const cardRefs = useRef({});
  const markerRefs = useRef({});
  const openPopup = useCallback((id) => {
    markerRefs.current[id]?.openPopup();
  }, []);


  // Auto-prompt GPS on initial mount with enableHighAccuracy: true
  useEffect(() => {
    if (customerCoords) {
      const initialCoords = barangayParam
        ? getBarangayCoordinates(barangayParam)
        : customerCoords;
      setUserLocation(initialCoords);
      // Otherwise the map opens on the whole town, so every listing shows.
      if (barangayParam) setFlyTarget({ coords: initialCoords, zoom: 14 });
    } else {
      // Prompt user for high-accuracy browser geolocation
      requestCustomerLocation(true)
        .then((coords) => {
          setUserLocation(coords);
          setIsGpsSource(true);
          setFlyTarget({ coords, zoom: 14 });
        })
        .catch((err) => {
          console.warn(
            "Geolocation auto-prompt error or dismissed:",
            err.message,
          );
          setPermissionDenied(true);
        });
    }
  }, []);

  useEffect(() => {
    setSelectedCategory(categoryParam);
    setSelectedBarangay(barangayParam);
  }, [categoryParam, barangayParam]);

  // Keep a selected map listing in the URL so a refresh can restore it.
  useEffect(() => {
    if (!focusedProductParam) {
      setFocusedProduct(null);
      setRestoringFocusedProduct(false);
      return undefined;
    }

    let current = true;
    setRestoringFocusedProduct(true);
    getProduct(focusedProductParam)
      .then((res) => {
        if (!current) return;
        const product = res.data?.data;
        if (!product || !isWithinRoxas(product.latitude, product.longitude)) {
          setFocusedProduct(null);
          return;
        }
        const primaryImage =
          product.primary_image ||
          product.images?.find((image) => image.is_primary)?.url ||
          product.images?.[0]?.url ||
          null;
        const restoredProduct = { ...product, primary_image: primaryImage };
        setFocusedProduct(restoredProduct);
        setSelectedId(restoredProduct.id);

        const lat = Number(restoredProduct.latitude);
        const lng = Number(restoredProduct.longitude);
        if (Number.isFinite(lat) && Number.isFinite(lng) && lat !== 0 && lng !== 0) {
          setFlyTarget({
            coords: [lat, lng],
            zoom: 15,
            openId: restoredProduct.id,
          });
        }
      })
      .catch(() => {
        if (!current) return;
        setFocusedProduct((product) =>
          String(product?.id) === String(focusedProductParam) ? product : null,
        );
        setSearchParams((currentParams) => {
          const nextParams = new URLSearchParams(currentParams);
          nextParams.delete("product");
          return nextParams;
        });
      })
      .finally(() => {
        if (current) setRestoringFocusedProduct(false);
      });

    return () => {
      current = false;
    };
  }, [focusedProductParam, setSearchParams]);

  // Sync category param with URL
  const handleCategorySelect = (catId) => {
    setSelectedCategory(catId);
    const newParams = new URLSearchParams(searchParams);
    if (catId) newParams.set("category", catId);
    else newParams.delete("category");
    setSearchParams(newParams);
  };

  // Sync barangay param with URL and fly to canonical barangay coordinates
  const handleBarangaySelect = (bName) => {
    setSelectedBarangay(bName);
    const newParams = new URLSearchParams(searchParams);
    if (bName) {
      newParams.set("barangay", bName);
      selectBarangay(bName);
      setUserLocation(getBarangayCoordinates(bName));
      setIsGpsSource(false);
      const bCoords = getBarangayCoordinates(bName);
      setFlyTarget({ coords: bCoords, zoom: 15 });
    } else {
      newParams.delete("barangay");
      setFlyTarget({ bounds: ROXAS_BOUNDS });
    }
    setSearchParams(newParams);
  };

  const handleRadiusSelect = (radius) => {
    setSelectedRadius(radius);
    if (radius)
      setFlyTarget({ bounds: L.latLng(userLocation).toBounds(radius * 2000) });
  };

  // High Accuracy Browser GPS Trigger - Calibrated strictly for Roxas
  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      return toast.error("Geolocation is not supported by your browser");
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = parseFloat(pos.coords.latitude.toFixed(6));
        const lng = parseFloat(pos.coords.longitude.toFixed(6));
        setLocating(false);

        if (!isWithinRoxas(lat, lng)) {
          toast(
            "Your device GPS is outside Roxas. Calibrating distances from Roxas reference.",
            {
              icon: "📍",
            },
          );
          const fallbackCoords = getBarangayCoordinates(
            selectedBarangay || "Poblacion",
          );
          setUserLocation(fallbackCoords);
          setCustomerCoords(fallbackCoords);
          setIsGpsSource(false);
          setFlyTarget({ coords: fallbackCoords, zoom: 14 });
          return;
        }

        const coords = [lat, lng];
        setUserLocation(coords);
        setCustomerCoords(coords);
        setIsGpsSource(true);
        setPermissionDenied(false);
        setFlyTarget({ coords, zoom: 15 });
        toast.success("Exact GPS location captured in Roxas!");
      },
      (err) => {
        setLocating(false);
        console.warn("Geolocation error:", err.message);
        setPermissionDenied(true);
        setShowManualBar(true);
        toast.error(
          "Location permission was denied or timed out. Please select your Roxas barangay.",
        );
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 },
    );
  };

  // Manual Address Search (Forward Geocoding) - Restricted strictly to Roxas
  const handleManualSearch = async (e) => {
    if (e) e.preventDefault();
    if (!manualQuery.trim())
      return toast.error("Please enter a Roxas location or landmark name");

    setSearchingManual(true);
    try {
      const res = await api.get("/products/geocode/search", {
        params: { q: `${manualQuery.trim()}, Roxas, Oriental Mindoro` },
      });
      const results = res.data?.data || [];
      if (results.length > 0) {
        const topResult = results[0];
        const newLat = parseFloat(parseFloat(topResult.lat).toFixed(6));
        const newLng = parseFloat(parseFloat(topResult.lon).toFixed(6));

        if (!isWithinRoxas(newLat, newLng)) {
          toast.error(
            "Only locations within Roxas, Oriental Mindoro are allowed.",
          );
          return;
        }

        const coords = [newLat, newLng];
        setUserLocation(coords);
        setCustomerCoords(coords);
        setIsGpsSource(false);
        setFlyTarget({ coords, zoom: 15 });
        toast.success(`Location set: ${topResult.display_name.split(",")[0]}`);
        setShowManualBar(false);
        setPermissionDenied(false);
        setIsManualPinMode(false);
      } else {
        toast.error(
          'Location not found in Roxas. Select a Barangay or click "Choose on map".',
        );
      }
    } catch (err) {
      console.warn("Manual geocode search failed:", err);
      toast.error(
        'Search failed. You can click "Choose on map" to drop your pin directly.',
      );
    } finally {
      setSearchingManual(false);
    }
  };

  // Handle direct click on map to set user location - strictly validates Roxas boundaries
  const handleSelectMapPoint = (lat, lng) => {
    const roundedLat = parseFloat(lat.toFixed(6));
    const roundedLng = parseFloat(lng.toFixed(6));

    if (!isWithinRoxas(roundedLat, roundedLng)) {
      return toast.error(
        "Only locations within Roxas, Oriental Mindoro are allowed.",
      );
    }

    const coords = [roundedLat, roundedLng];
    setUserLocation(coords);
    setCustomerCoords(coords);
    setIsGpsSource(false);
    setIsManualPinMode(false);
    setShowManualBar(false);
    setPermissionDenied(false);
    toast.success("Search location updated");
  };

  // Fetch products whenever bounds, category, barangay, or radius changes
  useEffect(() => {
    let current = true;
    setLoading(true);
    setLoadError("");

    const query = { limit: 60 };

    if (selectedCategory) {
      query.category = selectedCategory;
    }

    if (selectedBarangay) {
      query.barangay = selectedBarangay;
    }

    if (selectedRadius && userLocation) {
      // Radius query from user's GPS / local beacon
      query.userLat = userLocation[0];
      query.userLng = userLocation[1];
      query.radiusKm = selectedRadius;
    } else if (bounds) {
      // Standard viewport bounding box
      query.minLat = bounds.minLat;
      query.maxLat = bounds.maxLat;
      query.minLng = bounds.minLng;
      query.maxLng = bounds.maxLng;
    }

    getProducts(query)
      .then((res) => {
        if (current) setProducts((res.data?.data?.products || []).filter(
          (product) => isWithinRoxas(product.latitude, product.longitude),
        ));
      })
      .catch(() => {
        if (current)
          setLoadError("We couldn’t load this area. Please try again.");
      })
      .finally(() => {
        if (current) setLoading(false);
      });
    return () => {
      current = false;
    };
  }, [
    bounds,
    selectedCategory,
    selectedBarangay,
    selectedRadius,
    userLocation,
    retry,
  ]);

  // The focused listing stays in the list and on the map even if a viewport
  // refresh finishes before Leaflet has reported its new bounds.
  const mapProducts = useMemo(() => {
    if (
      !focusedProduct ||
      products.some((product) => String(product.id) === String(focusedProduct.id))
    ) {
      return products;
    }
    return [...products, focusedProduct];
  }, [products, focusedProduct]);

  const focusProduct = (product) => {
    setFocusedProduct(product);
    setSelectedId(product.id);
    setSearchParams((currentParams) => {
      const nextParams = new URLSearchParams(currentParams);
      nextParams.set("product", String(product.id));
      return nextParams;
    });
  };

  // Scroll card into view when map marker is clicked
  const handleMarkerClick = (id) => {
    const product = mapProducts.find((item) => String(item.id) === String(id));
    if (product) focusProduct(product);
    const cardEl = cardRefs.current[id];
    if (cardEl) {
      // Scroll the list only. On phones the list sits below the map, and moving
      // the page would hide the popup that just opened.
      const list = cardEl.parentElement;
      list.scrollTo({
        top: cardEl.offsetTop - list.offsetTop,
        behavior: prefersReducedMotion() ? "auto" : "smooth",
      });
    }
  };

  const browseParams = new URLSearchParams();
  if (selectedCategory) browseParams.set("category", selectedCategory);
  if (selectedBarangay) browseParams.set("barangay", selectedBarangay);
  const browseUrl = "/browse" + (browseParams.size ? "?" + browseParams : "");
  function resetFilters() {
    setSelectedRadius(null);
    setSelectedCategory("");
    setSelectedBarangay("");
    setSearchParams({});
    setSelectedId(null);
    setFocusedProduct(null);
    setFlyTarget({ bounds: ROXAS_BOUNDS });
  }
  function showProductOnMap(product) {
    focusProduct(product);
    if (product.latitude && product.longitude) {
      setFlyTarget({
        coords: [Number(product.latitude), Number(product.longitude)],
        zoom: 15,
        openId: product.id,
      });
      if (window.innerWidth < 768)
        mapPanelRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
    }
  }

  const searching = loading || restoringFocusedProduct;
  const hasFilters = Boolean(
    selectedCategory || selectedBarangay || selectedRadius,
  );
  const locationOpen = showManualBar || permissionDenied;
  const distanceTo = (product) =>
    userLocation
      ? formatDistance(
          calculateDistance(
            ...userLocation,
            product.latitude,
            product.longitude,
          ),
        )
      : null;
  const closeLocationControls = () => {
    setShowManualBar(false);
    setPermissionDenied(false);
    setIsManualPinMode(false);
  };

  return (
    <div className="map-explorer">
      <section
        id="rental-results-panel"
        className="map-panel"
        aria-label="Rentals on the map"
      >
        <div className="map-search">
          <header className="map-heading">
            <h1>Rentals in Roxas</h1>
            <div className="map-view-switch">
              <Link to={browseUrl}>
                <LayoutGrid size={15} />
                List
              </Link>
              <span aria-current="page">
                <MapPin size={15} />
                Map
              </span>
            </div>
          </header>

          <div className="map-fields">
            <label>
              <span>Area</span>
              <select
                value={selectedBarangay}
                onChange={(e) => handleBarangaySelect(e.target.value)}
              >
                <option value="">All barangays</option>
                {ROXAS_BARANGAYS.map((b) => (
                  <option key={b.name} value={b.name}>
                    {b.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span>From search point</span>
              <select
                value={selectedRadius ?? ""}
                onChange={(e) =>
                  handleRadiusSelect(
                    e.target.value ? Number(e.target.value) : null,
                  )
                }
              >
                {RADIUS_OPTIONS.map((opt) => (
                  <option key={opt.label} value={opt.value ?? ""}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="map-location-actions">
            <button type="button" onClick={handleLocateMe} disabled={locating}>
              <LocateFixed
                size={16}
                className={locating ? "animate-spin" : ""}
              />
              {locating ? "Locating…" : "Use my location"}
            </button>
            <button
              type="button"
              aria-expanded={locationOpen}
              aria-controls="manual-location-controls"
              onClick={() =>
                locationOpen ? closeLocationControls() : setShowManualBar(true)
              }
            >
              <MapPin size={16} />
              Set location
            </button>
          </div>

          {locationOpen && (
            <div id="manual-location-controls" className="map-manual">
              <p>
                {permissionDenied
                  ? "We can’t access your location. Search for a landmark or choose a point on the map."
                  : "Search for a landmark or choose a point on the map."}
              </p>
              <button
                type="button"
                className="map-manual-close"
                onClick={closeLocationControls}
                aria-label="Close location controls"
              >
                <X size={16} />
              </button>
              <form onSubmit={handleManualSearch}>
                <Search size={16} aria-hidden="true" />
                <input
                  type="text"
                  value={manualQuery}
                  onChange={(e) => setManualQuery(e.target.value)}
                  aria-label="Roxas landmark"
                  placeholder="Roxas municipal hall"
                />
                <button type="submit" disabled={searchingManual}>
                  {searchingManual ? "Finding…" : "Find"}
                </button>
              </form>
              <button
                type="button"
                className="map-manual-pin"
                aria-pressed={isManualPinMode}
                onClick={() => {
                  setIsManualPinMode((v) => !v);
                  if (!isManualPinMode && window.innerWidth < 768)
                    mapPanelRef.current?.scrollIntoView({
                      behavior: "smooth",
                      block: "center",
                    });
                }}
              >
                <Crosshair size={16} />
                {isManualPinMode ? "Stop choosing" : "Choose on map"}
              </button>
            </div>
          )}
        </div>

        <div className="map-results">
          <div className="map-results-header">
            <p role="status">
              {searching
                ? "Searching this area…"
                : loadError
                  ? "Unable to load listings"
                  : `${mapProducts.length} ${mapProducts.length === 1 ? "rental" : "rentals"} in this area`}
            </p>
            {hasFilters && (
              <button type="button" onClick={resetFilters}>
                <RotateCcw size={14} />
                Reset filters
              </button>
            )}
          </div>
          <div className="map-result-cards">
            {loadError ? (
              <div className="map-empty" role="alert">
                <AlertCircle size={26} />
                <h2>Listings didn’t load</h2>
                <p>Check your connection, then try again.</p>
                <button type="button" onClick={() => setRetry((n) => n + 1)}>
                  Try again
                </button>
              </div>
            ) : searching && !mapProducts.length ? (
              <div className="map-empty">
                <LoadingSpinner />
              </div>
            ) : mapProducts.length === 0 ? (
              <div className="map-empty">
                <MapPin size={26} />
                <h2>No rentals in this area</h2>
                <p>Zoom out, widen the distance or try another category.</p>
                <button type="button" onClick={resetFilters}>
                  Show all rentals
                </button>
              </div>
            ) : (
              <>
                {mapProducts.map((product) => (
                  <MapRentalCard
                    key={product.id}
                    product={product}
                    distance={distanceTo(product)}
                    selected={selectedId === product.id}
                    onSelect={() => showProductOnMap(product)}
                    onHover={() => setHoveredId(product.id)}
                    onLeave={() => setHoveredId(null)}
                    cardRef={(el) => (cardRefs.current[product.id] = el)}
                  />
                ))}
                <p className="map-distance-note">
                  Distances are straight lines from your search point.
                </p>
              </>
            )}
          </div>
        </div>
      </section>

      <MapDivider />
      <MapDivider stacked />
      <div
        ref={mapPanelRef}
        id="rental-map-panel"
        className={`map-canvas-panel${isManualPinMode ? " is-pinning" : ""}`}
        role="region"
        aria-label="Equipment map"
      >
        {isManualPinMode ? (
          <p className="map-pin-guide" role="status">
            <Crosshair size={16} />
            Choose a point in Roxas
          </p>
        ) : (
          <nav className="map-categories" aria-label="Map equipment categories">
            {CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              return (
                <button
                  type="button"
                  key={cat.id}
                  aria-pressed={selectedCategory === cat.id}
                  onClick={() => handleCategorySelect(cat.id)}
                >
                  <Icon size={16} />
                  {cat.label}
                </button>
              );
            })}
          </nav>
        )}
        <MapContainer
          bounds={ROXAS_BOUNDS}
          minZoom={11}
          maxZoom={MAX_ZOOM}
          zoomSnap={0.25}
          zoomControl={false}
          maxBounds={PAN_LIMITS}
          maxBoundsViscosity={1.0}
          style={{ width: "100%", height: "100%" }}
          whenReady={(e) => {
            const map = e.target;
            const b = map.getBounds();
            setBounds({
              minLat: b.getSouth(),
              maxLat: b.getNorth(),
              minLng: b.getWest(),
              maxLng: b.getEast(),
              centerLat: map.getCenter().lat,
              centerLng: map.getCenter().lng,
            });
          }}
        >
          <RoxasBasemap switchPosition="bottomleft" />
          <ZoomControl position="bottomright" />

          <MapController
            flyTarget={flyTarget}
            onBoundsChange={setBounds}
            onArrive={openPopup}
          />
          <MapClickHandler
            active={isManualPinMode}
            onSelectLocation={handleSelectMapPoint}
          />

          {selectedRadius && (
            <Circle
              center={userLocation}
              radius={selectedRadius * 1000}
              interactive={false}
              pathOptions={{
                color: "#14263f",
                fillColor: "#f8d785",
                fillOpacity: 0.16,
                weight: 2,
                dashArray: "6, 6",
              }}
            />
          )}

          {userLocation && (
            <Marker
              position={userLocation}
              icon={userBeaconIcon}
              title={isGpsSource ? "Your location" : "Your search point"}
              zIndexOffset={-1000}
            >
              <Popup>
                <strong>
                  {isGpsSource ? "Your location" : "Your search point"}
                </strong>
                <br />
                Distances are measured from here.
              </Popup>
            </Marker>
          )}

          <RentalPins
            products={mapProducts}
            selectedId={selectedId}
            hoveredId={hoveredId}
            renderPin={(product, stackIndex) => {
              const active =
                hoveredId === product.id || selectedId === product.id;
              const distance = distanceTo(product);
              return (
                <EquipmentMarker
                  key={product.id}
                  product={product}
                  active={active}
                  stackIndex={stackIndex}
                  markerRef={(marker) => {
                    markerRefs.current[product.id] = marker;
                  }}
                  title={`${product.title}, ${formatPrice(product.price_per_day)} per day`}
                  zIndexOffset={active ? 1000 : 0}
                  eventHandlers={{
                    click: () => handleMarkerClick(product.id),
                  }}
                >
                  <RentalPopup>
                    <div className="rental-map-popup-body">
                      <img
                        src={
                          apiAssetUrl(product.primary_image) ||
                          "/placeholder.svg"
                        }
                        alt=""
                        onError={showPlaceholder}
                      />
                      <h2>{product.title}</h2>
                      <p>
                        {product.barangay || product.location || "Roxas"}
                        {distance && `, ${distance}`}
                      </p>
                      <p className="rental-map-popup-price">
                        <strong>{formatPrice(product.price_per_day)}</strong>{" "}
                        per day
                      </p>
                      <Link to={`/product/${product.id}`}>
                        View details <ArrowRight size={15} />
                      </Link>
                    </div>
                  </RentalPopup>
                </EquipmentMarker>
              );
            }}
          />
        </MapContainer>
        <button
          type="button"
          className="map-fit"
          onClick={() => setFlyTarget({ bounds: ROXAS_BOUNDS })}
          aria-label="Show all of Roxas"
          title="Show all of Roxas"
        >
          <Maximize size={18} />
        </button>
      </div>
    </div>
  );
}

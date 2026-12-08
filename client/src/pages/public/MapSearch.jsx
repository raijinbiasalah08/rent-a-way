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
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Crosshair,
  Dumbbell,
  GraduationCap,
  Heart,
  Home,
  LayoutGrid,
  List,
  LocateFixed,
  MapPin,
  Maximize,
  MessageSquare,
  RotateCcw,
  Search,
  Share2,
  SlidersHorizontal,
  Star,
  Tent,
  X,
} from "lucide-react";
import { getProduct, getProducts } from "../../api/products";
import { useCustomerLocation } from "../../context/CustomerLocationContext";
import { useFavorites } from "../../context/FavoritesContext";
import { calculateDistance, formatDistance } from "../../utils/geo";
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
  { id: "", label: "All", icon: LayoutGrid },
  { id: "Cameras", label: "Cameras", icon: Camera },
  { id: "Camping", label: "Camping", icon: Tent },
  { id: "Sports", label: "Sports", icon: Dumbbell },
  { id: "Event", label: "Events", icon: CalendarDays },
  { id: "Household", label: "Household", icon: Home },
  { id: "School", label: "School", icon: GraduationCap },
  { id: "Vehicles", label: "Vehicles", icon: Car },
  { id: "Apartments", label: "Apartments", icon: Building2 },
];

const RADIUS_OPTIONS = [
  { label: "Any distance", shortLabel: "Any km", value: null },
  { label: "Within 500 m", shortLabel: "500 m", value: 0.5 },
  { label: "Within 1 km", shortLabel: "1 km", value: 1 },
  { label: "Within 2 km", shortLabel: "2 km", value: 2 },
  { label: "Within 5 km", shortLabel: "5 km", value: 5 },
  { label: "Within 10 km", shortLabel: "10 km", value: 10 },
  { label: "Within 15 km", shortLabel: "15 km", value: 15 },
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

function useShareListing(product) {
  const [shareCopied, setShareCopied] = useState(false);
  const shareListing = async (event) => {
    event?.stopPropagation();
    if (!product) return;
    const url = new URL(`/product/${product.id}`, window.location.origin).href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: product.title,
          text: `Rent ${product.title} for ₱${Number(product.price_per_day || 0).toLocaleString("en-PH")} per day`,
          url,
        });
      } catch {
        // Dismissing native share sheet is a normal user action.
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
  return { shareCopied, shareListing };
}

function FilmstripCard({
  product,
  distance,
  selected,
  onSelect,
  onHover,
  onLeave,
  cardRef,
  compact = false,
}) {
  const { favoriteIds, toggleFavorite } = useFavorites();
  const { shareCopied, shareListing } = useShareListing(product);
  const favorite = favoriteIds.has(product.id);
  const isAvailable = product.availability === "available";
  const image = apiAssetUrl(product.primary_image) || "/placeholder.svg";

  return (
    <article
      ref={cardRef}
      onMouseEnter={onHover}
      onMouseLeave={onLeave}
      onClick={onSelect}
      className={`map-film-card${selected ? " is-selected" : ""}${compact ? " is-sheet" : ""}`}
    >
      <div className="map-film-media">
        <img
          src={image}
          alt={product.title}
          loading="lazy"
          onError={showPlaceholder}
        />
        <button
          type="button"
          className={`map-film-fav${favorite ? " is-saved" : ""}`}
          aria-label={`${favorite ? "Remove" : "Save"} ${product.title}${favorite ? " from" : " to"} favorites`}
          aria-pressed={favorite}
          onClick={(e) => {
            e.stopPropagation();
            toggleFavorite(product.id);
          }}
        >
          <Heart size={14} fill={favorite ? "currentColor" : "none"} />
        </button>
      </div>

      <div className="map-film-body">
        <div className="map-film-top">
          <h3>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSelect();
              }}
            >
              {product.title}
            </button>
          </h3>
          <p className="map-film-place">
            <span>{product.barangay || product.location || "Roxas"}</span>
            {distance && (
              <>
                <span aria-hidden="true">·</span>
                <span>{distance}</span>
              </>
            )}
            {Number(product.avg_rating) > 0 && (
              <span className="map-film-rating">
                <Star size={11} fill="currentColor" aria-hidden="true" />
                {Number(product.avg_rating).toFixed(1)}
              </span>
            )}
          </p>
          <p className="map-film-sub">
            <span className={`map-avail-dot${isAvailable ? " is-ok" : ""}`} />
            <span>{isAvailable ? "Available" : "Check dates"}</span>
            <span aria-hidden="true">·</span>
            <span>{rentalLength(product)}</span>
          </p>
        </div>

        <div className="map-film-foot">
          <p className="map-film-price">
            <strong>{formatPrice(product.price_per_day)}</strong>
            <span>/day</span>
          </p>

          <div className="map-film-actions">
            <button
              type="button"
              className={`map-film-icon${shareCopied ? " is-copied" : ""}`}
              aria-label={shareCopied ? "Link copied" : "Share listing"}
              onClick={shareListing}
            >
              {shareCopied ? <Check size={14} /> : <Share2 size={14} />}
            </button>
            {product.supplier_id && (
              <Link
                className="map-film-icon"
                to={`/messages?userId=${encodeURIComponent(product.supplier_id)}`}
                aria-label={`Message ${product.supplier_name || "supplier"}`}
                onClick={(e) => e.stopPropagation()}
              >
                <MessageSquare size={14} />
              </Link>
            )}
            <Link
              to={`/product/${product.id}`}
              className="map-film-view"
              onClick={(e) => e.stopPropagation()}
            >
              View
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}

const PIN_HEIGHT = 36;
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
        iconSize: [96, PIN_HEIGHT],
        iconAnchor: [48, PIN_HEIGHT + 6],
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
            padding: [110, 120],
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
  const isPhone = typeof window !== "undefined" && window.innerWidth < 768;
  const topPadding = isPhone ? 108 : 122;
  const bottomPadding = isPhone ? 186 : 162;
  const maxHeight = Math.max(130, size.y - topPadding - bottomPadding);

  useEffect(() => {
    const onResize = () => setSize(map.getSize());
    map.on("resize", onResize);
    return () => map.off("resize", onResize);
  }, [map]);

  useEffect(() => {
    const popup = popupRef.current;
    if (!popup) return;
    Object.assign(popup.options, {
      minWidth: Math.min(216, Math.max(140, size.x - 56)),
      maxWidth: Math.min(256, Math.max(140, size.x - 56)),
      maxHeight,
      autoPanPaddingTopLeft: [14, topPadding],
      autoPanPaddingBottomRight: [14, bottomPadding],
    });
    popup.update();
  }, [size, maxHeight, topPadding, bottomPadding]);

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
      minWidth={Math.min(216, Math.max(140, size.x - 56))}
      maxWidth={Math.min(256, Math.max(140, size.x - 56))}
      maxHeight={maxHeight}
      autoPanPaddingTopLeft={[14, topPadding]}
      autoPanPaddingBottomRight={[14, bottomPadding]}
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

const userBeaconIcon = L.divIcon({
  className: "user-beacon-marker",
  html: "<span></span>",
  iconSize: [28, 28],
  iconAnchor: [14, 14],
});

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
  const [bounds, setBounds] = useState(null);

  // Spatial UI state
  const [deckCollapsed, setDeckCollapsed] = useState(false);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const filmstripTrackRef = useRef(null);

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
  const [selectedRadius, setSelectedRadius] = useState(null);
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
  const { favoriteIds, toggleFavorite } = useFavorites();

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
      if (barangayParam) setFlyTarget({ coords: initialCoords, zoom: 14 });
    } else {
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
        if (
          Number.isFinite(lat) &&
          Number.isFinite(lng) &&
          lat !== 0 &&
          lng !== 0
        ) {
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

  const handleCategorySelect = (catId) => {
    setSelectedCategory(catId);
    const newParams = new URLSearchParams(searchParams);
    if (catId) newParams.set("category", catId);
    else newParams.delete("category");
    setSearchParams(newParams);
  };

  const handleBarangaySelect = (bName) => {
    setSelectedBarangay(bName);
    const newParams = new URLSearchParams(searchParams);
    if (bName) {
      newParams.set("barangay", bName);
      selectBarangay(bName);
      const bCoords = getBarangayCoordinates(bName);
      setUserLocation(bCoords);
      setIsGpsSource(false);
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
            { icon: "📍" },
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
        setShowManualBar(false);
        setMobileFilterOpen(false);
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
        setMobileFilterOpen(false);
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
    setMobileFilterOpen(false);
    setPermissionDenied(false);
    toast.success("Search location updated");
  };

  // Fetch products whenever bounds, category, barangay, or radius changes
  useEffect(() => {
    let current = true;
    setLoading(true);
    setLoadError("");

    const query = { limit: 60 };
    if (selectedCategory) query.category = selectedCategory;
    if (selectedBarangay) query.barangay = selectedBarangay;

    if (selectedRadius && userLocation) {
      query.userLat = userLocation[0];
      query.userLng = userLocation[1];
      query.radiusKm = selectedRadius;
    } else if (bounds) {
      query.minLat = bounds.minLat;
      query.maxLat = bounds.maxLat;
      query.minLng = bounds.minLng;
      query.maxLng = bounds.maxLng;
    }

    getProducts(query)
      .then((res) => {
        if (current)
          setProducts(
            (res.data?.data?.products || []).filter((product) =>
              isWithinRoxas(product.latitude, product.longitude),
            ),
          );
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

  const mapProducts = useMemo(() => {
    if (
      !focusedProduct ||
      products.some(
        (product) => String(product.id) === String(focusedProduct.id),
      )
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

  const scrollCardIntoView = (id) => {
    const cardEl = cardRefs.current[id];
    const track = filmstripTrackRef.current;
    if (cardEl && track) {
      const targetLeft =
        cardEl.offsetLeft - (track.clientWidth - cardEl.clientWidth) / 2;
      track.scrollTo({
        left: Math.max(0, targetLeft),
        behavior: prefersReducedMotion() ? "auto" : "smooth",
      });
    }
  };

  const handleMarkerClick = (id) => {
    const product = mapProducts.find((item) => String(item.id) === String(id));
    if (product) focusProduct(product);
    setDeckCollapsed(false);
    scrollCardIntoView(id);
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
    setMobileFilterOpen(false);
    setFlyTarget({ bounds: ROXAS_BOUNDS });
  }

  function showProductOnMap(product, { closeSheet = false } = {}) {
    focusProduct(product);
    if (closeSheet) setMobileSheetOpen(false);
    if (product.latitude && product.longitude) {
      setFlyTarget({
        coords: [Number(product.latitude), Number(product.longitude)],
        zoom: 15,
        openId: product.id,
      });
    }
    scrollCardIntoView(product.id);
  }

  // Active index for mobile spotlight stepper
  const activeIndex = useMemo(() => {
    if (!mapProducts.length) return -1;
    const idx = mapProducts.findIndex((p) => String(p.id) === String(selectedId));
    return idx >= 0 ? idx : 0;
  }, [mapProducts, selectedId]);

  const spotlightProduct =
    activeIndex >= 0 ? mapProducts[activeIndex] : null;

  const stepSpotlight = (delta) => {
    if (mapProducts.length < 2) return;
    const nextIdx =
      (activeIndex + delta + mapProducts.length) % mapProducts.length;
    showProductOnMap(mapProducts[nextIdx]);
  };

  const scrollFilmstrip = (dir) => {
    const track = filmstripTrackRef.current;
    if (!track) return;
    track.scrollBy({
      left: dir * Math.max(280, track.clientWidth * 0.65),
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });
  };

  const searching = loading || restoringFocusedProduct;
  const hasFilters = Boolean(
    selectedCategory || selectedBarangay || selectedRadius,
  );
  const desktopPopoverOpen = showManualBar || permissionDenied;

  const distanceTo = (product) =>
    userLocation && product?.latitude && product?.longitude
      ? formatDistance(
          calculateDistance(
            ...userLocation,
            product.latitude,
            product.longitude,
          ),
        )
      : null;

  const closePopovers = () => {
    setShowManualBar(false);
    setPermissionDenied(false);
    setMobileFilterOpen(false);
    setIsManualPinMode(false);
  };

  const activeRadiusShort =
    RADIUS_OPTIONS.find((opt) => opt.value === selectedRadius)?.shortLabel ||
    "Any km";

  const statusText = searching
    ? "Searching Roxas…"
    : loadError
      ? "Couldn’t load area"
      : `${mapProducts.length} ${mapProducts.length === 1 ? "rental" : "rentals"} in view`;

  return (
    <div
      className={`map-spatial${isManualPinMode ? " is-pinning" : ""}${deckCollapsed ? " is-deck-collapsed" : ""}`}
      role="region"
      aria-label="Roxas rental map"
    >
      {/* Screen-reader H1 for page landmark */}
      <h1 className="sr-only">Rentals in Roxas Map</h1>

      {/* 1. FULL-BLEED LEAFLET MAP */}
      <div className="map-spatial-canvas">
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
          <RoxasBasemap switchPosition="bottomleft" defaultView="satellite" />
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
                color: "#101b30",
                fillColor: "#ffc52f",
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
              const isAvailable = product.availability === "available";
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
                      <div className="rental-map-popup-media">
                        <img
                          src={
                            apiAssetUrl(product.primary_image) ||
                            "/placeholder.svg"
                          }
                          alt=""
                          onError={showPlaceholder}
                        />
                        <span className="rental-map-popup-pill">
                          {isAvailable ? "Available" : "Check dates"}
                          {distance ? ` · ${distance}` : ""}
                        </span>
                      </div>
                      <h2>{product.title}</h2>
                      <p className="rental-map-popup-place">
                        {product.barangay || product.location || "Roxas"}
                      </p>
                      <div className="rental-map-popup-foot">
                        <p className="rental-map-popup-price">
                          <strong>{formatPrice(product.price_per_day)}</strong>
                          <span>/day</span>
                        </p>
                        <Link to={`/product/${product.id}`}>
                          View <ArrowRight size={14} />
                        </Link>
                      </div>
                    </div>
                  </RentalPopup>
                </EquipmentMarker>
              );
            }}
          />
        </MapContainer>
      </div>

      {/* 2. FLOATING TOP CONTROLS: CAPSULE + CATEGORIES + POPOVER */}
      <div className="map-spatial-top">
        {/* Desktop Centered Floating Search Capsule */}
        <div className="map-capsule" role="search" aria-label="Filter rentals on map">
          <label className="map-cap-field">
            <span className="map-cap-label">Area</span>
            <select
              value={selectedBarangay}
              onChange={(e) => handleBarangaySelect(e.target.value)}
              aria-label="Filter by barangay"
            >
              <option value="">All barangays</option>
              {ROXAS_BARANGAYS.map((b) => (
                <option key={b.name} value={b.name}>
                  {b.name}
                </option>
              ))}
            </select>
          </label>

          <span className="map-cap-sep" aria-hidden="true" />

          <label className="map-cap-field">
            <span className="map-cap-label">Radius</span>
            <select
              value={selectedRadius ?? ""}
              onChange={(e) =>
                handleRadiusSelect(
                  e.target.value ? Number(e.target.value) : null,
                )
              }
              aria-label="Filter by distance from search point"
            >
              {RADIUS_OPTIONS.map((opt) => (
                <option key={opt.label} value={opt.value ?? ""}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>

          <span className="map-cap-sep" aria-hidden="true" />

          <button
            type="button"
            className={`map-cap-action${isGpsSource ? " is-active" : ""}`}
            onClick={handleLocateMe}
            disabled={locating}
            title="Use my GPS location"
          >
            <LocateFixed
              size={15}
              className={locating ? "animate-spin" : ""}
            />
            <span>{locating ? "Locating…" : "GPS"}</span>
          </button>

          <button
            type="button"
            className={`map-cap-action${desktopPopoverOpen || isManualPinMode ? " is-active" : ""}`}
            aria-expanded={desktopPopoverOpen}
            aria-controls="map-location-popover"
            onClick={() => {
              if (desktopPopoverOpen) closePopovers();
              else setShowManualBar(true);
            }}
          >
            <MapPin size={15} />
            <span>Set pin</span>
          </button>

          <Link to={browseUrl} className="map-cap-list-btn">
            <LayoutGrid size={14} />
            <span>List view</span>
          </Link>
        </div>

        {/* Mobile Compact Floating Search Pill */}
        <div className="map-mobile-bar">
          <button
            type="button"
            className="map-mobile-filter-trigger"
            aria-expanded={mobileFilterOpen}
            aria-controls="map-mobile-filter-popover"
            onClick={() => setMobileFilterOpen((v) => !v)}
          >
            <SlidersHorizontal size={15} className="map-mobile-trigger-ico" />
            <span className="map-mobile-trigger-text">
              {selectedBarangay || "All barangays"} · {activeRadiusShort}
            </span>
          </button>

          <div className="map-mobile-bar-actions">
            <button
              type="button"
              className="map-mobile-count-pill"
              onClick={() => setMobileSheetOpen(true)}
            >
              {searching ? "…" : `${mapProducts.length} nearby`}
            </button>
            <Link
              to={browseUrl}
              className="map-mobile-list-pill"
              aria-label="Switch to browse list view"
              title="Browse list view"
            >
              <List size={15} />
            </Link>
          </div>
        </div>

        {/* Category Pill Bar or Pinning Banner */}
        {isManualPinMode ? (
          <div className="map-pin-guide" role="status">
            <Crosshair size={16} />
            <span>Tap anywhere in Roxas to set your search point</span>
            <button
              type="button"
              className="map-pin-cancel"
              onClick={() => setIsManualPinMode(false)}
            >
              Cancel
            </button>
          </div>
        ) : (
          <nav
            className="map-spatial-cats"
            aria-label="Map equipment categories"
          >
            {CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              const isAll = cat.id === "";
              const pressed = selectedCategory === cat.id;
              return (
                <button
                  type="button"
                  key={cat.id}
                  aria-pressed={pressed}
                  onClick={() => handleCategorySelect(cat.id)}
                >
                  <Icon size={14} />
                  <span>
                    {isAll && !searching && !loadError
                      ? `All (${mapProducts.length})`
                      : cat.label}
                  </span>
                </button>
              );
            })}
            {hasFilters && (
              <button
                type="button"
                className="map-cat-reset"
                onClick={resetFilters}
              >
                <RotateCcw size={13} />
                <span>Reset</span>
              </button>
            )}
          </nav>
        )}

        {/* Desktop Set-Pin / Permission Popover */}
        {desktopPopoverOpen && (
          <div id="map-location-popover" className="map-popover is-desktop-only">
            <div className="map-popover-head">
              <p>
                {permissionDenied
                  ? "Location unavailable. Search a Roxas landmark or drop a pin on the map."
                  : "Set your Roxas search point for distance calculations."}
              </p>
              <button
                type="button"
                className="map-popover-close"
                onClick={closePopovers}
                aria-label="Close location controls"
              >
                <X size={15} />
              </button>
            </div>
            <form className="map-popover-search" onSubmit={handleManualSearch}>
              <Search size={15} aria-hidden="true" />
              <input
                type="text"
                value={manualQuery}
                onChange={(e) => setManualQuery(e.target.value)}
                aria-label="Roxas landmark"
                placeholder="e.g. Roxas Municipal Hall, Paclasan..."
              />
              <button type="submit" disabled={searchingManual}>
                {searchingManual ? "Finding…" : "Find"}
              </button>
            </form>
            <button
              type="button"
              className="map-popover-pin-btn"
              aria-pressed={isManualPinMode}
              onClick={() => {
                setIsManualPinMode((v) => !v);
                setShowManualBar(false);
                setPermissionDenied(false);
              }}
            >
              <Crosshair size={15} />
              {isManualPinMode ? "Stop choosing" : "Choose point on map"}
            </button>
          </div>
        )}

        {/* Mobile Unified Filter & Location Popover */}
        {mobileFilterOpen && (
          <div
            id="map-mobile-filter-popover"
            className="map-popover is-mobile-only"
          >
            <div className="map-popover-head">
              <strong>Filter &amp; search point</strong>
              <button
                type="button"
                className="map-popover-close"
                onClick={() => setMobileFilterOpen(false)}
                aria-label="Close filters"
              >
                <X size={16} />
              </button>
            </div>

            <div className="map-popover-grid">
              <label>
                <span>Area (Barangay)</span>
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

            <div className="map-popover-quick-row">
              <button
                type="button"
                className={`map-popover-chip${isGpsSource ? " is-active" : ""}`}
                onClick={handleLocateMe}
                disabled={locating}
              >
                <LocateFixed
                  size={15}
                  className={locating ? "animate-spin" : ""}
                />
                {locating ? "Locating…" : "Use my GPS"}
              </button>
              <button
                type="button"
                className={`map-popover-chip${isManualPinMode ? " is-active" : ""}`}
                onClick={() => {
                  setIsManualPinMode((v) => !v);
                  setMobileFilterOpen(false);
                }}
              >
                <Crosshair size={15} />
                Drop pin on map
              </button>
            </div>

            <form className="map-popover-search" onSubmit={handleManualSearch}>
              <Search size={15} aria-hidden="true" />
              <input
                type="text"
                value={manualQuery}
                onChange={(e) => setManualQuery(e.target.value)}
                aria-label="Search Roxas landmark"
                placeholder="Search landmark in Roxas..."
              />
              <button type="submit" disabled={searchingManual}>
                {searchingManual ? "…" : "Find"}
              </button>
            </form>

            {hasFilters && (
              <button
                type="button"
                className="map-popover-reset"
                onClick={resetFilters}
              >
                <RotateCcw size={14} />
                Reset all filters
              </button>
            )}
          </div>
        )}
      </div>

      {/* 3. RIGHT-SIDE FLOATING MAP UTILITY BUTTONS (Fit Roxas + Mobile GPS) */}
      <div className="map-utility-stack">
        <button
          type="button"
          className="map-util-btn is-mobile-only"
          onClick={handleLocateMe}
          disabled={locating}
          aria-label="Center on my location"
          title="Center on my location"
        >
          <LocateFixed size={17} className={locating ? "animate-spin" : ""} />
        </button>
        <button
          type="button"
          className="map-util-btn"
          onClick={() => setFlyTarget({ bounds: ROXAS_BOUNDS })}
          aria-label="Show all of Roxas"
          title="Show all of Roxas"
        >
          <Maximize size={17} />
        </button>
      </div>

      {/* 4. DESKTOP FLOATING BOTTOM FILMSTRIP DECK */}
      <section
        className="map-filmstrip-dock"
        aria-label="Rentals in current map area"
      >
        <div className="map-dock-bar">
          <div className="map-dock-status" role="status">
            <span className="map-dock-dot" aria-hidden="true" />
            <span>{statusText}</span>
            {hasFilters && (
              <button
                type="button"
                className="map-dock-reset"
                onClick={resetFilters}
              >
                <RotateCcw size={12} />
                Reset
              </button>
            )}
          </div>

          <div className="map-dock-controls">
            {!deckCollapsed && mapProducts.length > 2 && (
              <div className="map-dock-arrows">
                <button
                  type="button"
                  onClick={() => scrollFilmstrip(-1)}
                  aria-label="Scroll rentals left"
                >
                  <ChevronLeft size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => scrollFilmstrip(1)}
                  aria-label="Scroll rentals right"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            )}
            <button
              type="button"
              className="map-dock-toggle"
              onClick={() => setDeckCollapsed((v) => !v)}
              aria-expanded={!deckCollapsed}
            >
              {deckCollapsed ? (
                <>
                  <ChevronUp size={15} />
                  <span>Show cards</span>
                </>
              ) : (
                <>
                  <ChevronDown size={15} />
                  <span>Hide</span>
                </>
              )}
            </button>
          </div>
        </div>

        {!deckCollapsed && (
          <div className="map-filmstrip-body">
            {loadError ? (
              <div className="map-dock-empty" role="alert">
                <AlertCircle size={18} />
                <span>{loadError}</span>
                <button type="button" onClick={() => setRetry((n) => n + 1)}>
                  Try again
                </button>
              </div>
            ) : searching && !mapProducts.length ? (
              <div className="map-dock-empty">
                <LoadingSpinner />
                <span>Finding rentals around Roxas…</span>
              </div>
            ) : mapProducts.length === 0 ? (
              <div className="map-dock-empty">
                <MapPin size={18} />
                <span>
                  No rentals in this area. Zoom out or try another category.
                </span>
                <button type="button" onClick={resetFilters}>
                  Show all rentals
                </button>
              </div>
            ) : (
              <div ref={filmstripTrackRef} className="map-filmstrip-track">
                {mapProducts.map((product) => (
                  <FilmstripCard
                    key={product.id}
                    product={product}
                    distance={distanceTo(product)}
                    selected={String(selectedId) === String(product.id)}
                    onSelect={() => showProductOnMap(product)}
                    onHover={() => setHoveredId(product.id)}
                    onLeave={() => setHoveredId(null)}
                    cardRef={(el) => {
                      cardRefs.current[product.id] = el;
                    }}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* 5. MOBILE ACTIVE PIN SPOTLIGHT CARD */}
      <section
        className="map-mobile-spotlight"
        aria-label="Selected rental spotlight"
      >
        {loadError ? (
          <div className="map-spot-empty" role="alert">
            <AlertCircle size={18} />
            <span>{loadError}</span>
            <button type="button" onClick={() => setRetry((n) => n + 1)}>
              Retry
            </button>
          </div>
        ) : searching && !spotlightProduct ? (
          <div className="map-spot-empty">
            <LoadingSpinner />
            <span>Searching Roxas…</span>
          </div>
        ) : !spotlightProduct ? (
          <div className="map-spot-empty">
            <MapPin size={18} />
            <span>No rentals in this area</span>
            <button type="button" onClick={resetFilters}>
              Show all
            </button>
          </div>
        ) : (
          <div className="map-spot-card">
            <div className="map-spot-head">
              <span className="map-spot-eyebrow">
                {selectedId ? "Selected pin" : "Nearby rental"} ·{" "}
                {activeIndex + 1} of {mapProducts.length}
              </span>
              <div className="map-spot-nav">
                {mapProducts.length > 1 && (
                  <>
                    <button
                      type="button"
                      className="map-spot-step"
                      onClick={() => stepSpotlight(-1)}
                      aria-label="Previous rental"
                    >
                      <ChevronLeft size={15} />
                    </button>
                    <button
                      type="button"
                      className="map-spot-step"
                      onClick={() => stepSpotlight(1)}
                      aria-label="Next rental"
                    >
                      <ChevronRight size={15} />
                    </button>
                  </>
                )}
                <button
                  type="button"
                  className="map-spot-all-btn"
                  onClick={() => setMobileSheetOpen(true)}
                >
                  All ({mapProducts.length})
                </button>
              </div>
            </div>

            <div
              className="map-spot-main"
              onClick={() => showProductOnMap(spotlightProduct)}
            >
              <div className="map-spot-media">
                <img
                  src={
                    apiAssetUrl(spotlightProduct.primary_image) ||
                    "/placeholder.svg"
                  }
                  alt={spotlightProduct.title}
                  onError={showPlaceholder}
                />
                <button
                  type="button"
                  className={`map-film-fav${favoriteIds.has(spotlightProduct.id) ? " is-saved" : ""}`}
                  aria-label="Toggle favorite"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleFavorite(spotlightProduct.id);
                  }}
                >
                  <Heart
                    size={13}
                    fill={
                      favoriteIds.has(spotlightProduct.id)
                        ? "currentColor"
                        : "none"
                    }
                  />
                </button>
              </div>

              <div className="map-spot-info">
                <h2>{spotlightProduct.title}</h2>
                <p className="map-spot-meta">
                  <span>
                    {spotlightProduct.barangay ||
                      spotlightProduct.location ||
                      "Roxas"}
                  </span>
                  {distanceTo(spotlightProduct) && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{distanceTo(spotlightProduct)}</span>
                    </>
                  )}
                  <span aria-hidden="true">·</span>
                  <span
                    className={
                      spotlightProduct.availability === "available"
                        ? "is-avail"
                        : ""
                    }
                  >
                    {spotlightProduct.availability === "available"
                      ? "Available"
                      : "Check dates"}
                  </span>
                </p>

                <div className="map-spot-foot">
                  <p className="map-spot-price">
                    <strong>
                      {formatPrice(spotlightProduct.price_per_day)}
                    </strong>
                    <span>/day</span>
                  </p>
                  <div className="map-spot-cta-group">
                    {spotlightProduct.supplier_id && (
                      <Link
                        className="map-film-icon"
                        to={`/messages?userId=${encodeURIComponent(spotlightProduct.supplier_id)}`}
                        aria-label={`Message ${spotlightProduct.supplier_name || "supplier"}`}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <MessageSquare size={15} />
                      </Link>
                    )}
                    <Link
                      to={`/product/${spotlightProduct.id}`}
                      className="map-spot-cta"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <span>View</span>
                      <ArrowRight size={14} />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* 6. MOBILE EXPANDABLE ALL-LISTINGS SHEET */}
      {mobileSheetOpen && (
        <div
          className="map-mobile-sheet-backdrop"
          onClick={() => setMobileSheetOpen(false)}
        >
          <div
            className="map-mobile-sheet"
            role="dialog"
            aria-modal="true"
            aria-label="All rentals in current map area"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="map-sheet-handle" aria-hidden="true" />
            <div className="map-sheet-head">
              <div>
                <strong>{statusText}</strong>
                <p>Tap any item to focus it on the Roxas map</p>
              </div>
              <button
                type="button"
                className="map-popover-close"
                onClick={() => setMobileSheetOpen(false)}
                aria-label="Back to map"
              >
                <X size={18} />
              </button>
            </div>

            <div className="map-sheet-list">
              {mapProducts.length === 0 ? (
                <div className="map-spot-empty">
                  <MapPin size={18} />
                  <span>No rentals in this area</span>
                  <button type="button" onClick={resetFilters}>
                    Show all
                  </button>
                </div>
              ) : (
                mapProducts.map((product) => (
                  <FilmstripCard
                    key={product.id}
                    product={product}
                    distance={distanceTo(product)}
                    selected={String(selectedId) === String(product.id)}
                    onSelect={() =>
                      showProductOnMap(product, { closeSheet: true })
                    }
                    compact
                  />
                ))
              )}
              {mapProducts.length > 0 && (
                <p className="map-sheet-note">
                  Distances are straight lines from your search point.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import {
  Search,
  MapPin,
  CalendarDays,
  Clock3,
  ArrowRight,
  Star,
  ChevronRight,
  SlidersHorizontal,
  Navigation,
  LayoutGrid,
  RotateCcw,
  Heart,
  ChevronLeft,
  AlertCircle,
  MessageSquare,
  Check,
  Share2,
  Sparkles,
} from "lucide-react";
import { getProducts } from "../../api/products";
import { useFavorites } from "../../context/FavoritesContext";
import { useCustomerLocation } from "../../context/CustomerLocationContext";
import { ROXAS_BARANGAYS } from "../../utils/roxasLocation";
import { getListingCode } from "../../utils/listingCode";
import { apiAssetUrl } from "../../config";
import "./Browse.css";
import "./BrowsePremium.css";

const PAGE_SIZE = 6;
const MARKETPLACE_FEATURES = [
  { icon: Search, label: "COMPARE LOCAL LISTINGS" },
  { icon: MessageSquare, label: "MESSAGE SUPPLIERS" },
  { icon: CalendarDays, label: "CHOOSE YOUR DATES" },
  { icon: MapPin, label: "RENTALS AROUND ROXAS" },
];
const STATUS = {
  available: ["Available", "available"],
  limited: ["Limited stock", "limited"],
  rented: ["Rented out", "unavailable"],
  maintenance: ["Maintenance", "unavailable"],
  unavailable: ["Unavailable", "unavailable"],
};

function getVisiblePages(page, totalPages) {
  if (totalPages <= 5)
    return Array.from({ length: totalPages }, (_, index) => ({
      number: index + 1,
    }));

  const visible = new Set([1, totalPages]);
  for (
    let number = Math.max(1, page - 1);
    number <= Math.min(totalPages, page + 1);
    number++
  ) {
    visible.add(number);
  }

  const sorted = [...visible].sort((a, b) => a - b);
  return sorted.flatMap((number, index) => {
    const previous = sorted[index - 1];
    return [
      ...(previous && number - previous > 1
        ? [{ ellipsis: true, key: `gap-${previous}-${number}` }]
        : []),
      { number },
    ];
  });
}

function ProductCard({ product, wide, dateQuery }) {
  const detailUrl = "/product/" + product.id + dateQuery;
  const { favoriteIds, toggleFavorite } = useFavorites();
  const { getItemDistance } = useCustomerLocation();
  const [shareCopied, setShareCopied] = useState(false);
  const favorite = favoriteIds.has(product.id);
  const distance = getItemDistance(product.latitude, product.longitude);
  const images = [
    ...new Set(
      (product.images || [])
        .map((image) => image.url)
        .filter(Boolean)
        .concat(product.primary_image || []),
    ),
  ];
  const [imageIndex, setImageIndex] = useState(0);
  const [galleryPaused, setGalleryPaused] = useState(false);
  const [status, tone] = STATUS[product.availability] || STATUS.unavailable;

  useEffect(() => {
    setImageIndex(0);
  }, [product.id]);

  useEffect(() => {
    if (images.length < 2 || galleryPaused) return;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let timer;
    function syncAutoplay() {
      window.clearInterval(timer);
      if (!preference.matches) {
        timer = window.setInterval(() => {
          setImageIndex((index) => (index + 1) % images.length);
        }, 3500);
      }
    }
    syncAutoplay();
    preference.addEventListener("change", syncAutoplay);
    return () => {
      window.clearInterval(timer);
      preference.removeEventListener("change", syncAutoplay);
    };
  }, [galleryPaused, images.length]);

  const changeImage = (direction) => {
    setImageIndex((index) => (index + direction + images.length) % images.length);
  };

  const shareListing = async () => {
    const url = new URL(detailUrl, window.location.origin).href;
    const shareData = {
      title: product.title,
      text: "Rent " + product.title + " for ₱" + Number(product.price_per_day || 0).toLocaleString("en-PH") + " per day",
      url,
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
      } catch {
        // Closing the native share sheet is a normal user action.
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
      className={"browse-product browse-reference-card motion-card " + (wide ? "browse-product-wide" : "")}
    >
      <div
        className="browse-card-hero"
        onMouseEnter={() => setGalleryPaused(true)}
        onMouseLeave={() => setGalleryPaused(false)}
        onFocus={() => setGalleryPaused(true)}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget))
            setGalleryPaused(false);
        }}
      >
        <Link
          to={detailUrl}
          className="browse-card-image"
          aria-label={"View " + product.title}
        >
          <span
            className="browse-gallery-track"
            aria-hidden="true"
            style={{ transform: "translate3d(-" + imageIndex * 100 + "%, 0, 0)" }}
          >
            {images.length ? (
              images.map((image) => (
                <img
                  key={image}
                  src={apiAssetUrl(image) || "/placeholder.svg"}
                  alt=""
                  loading="lazy"
                  onError={(event) => {
                    if (!event.currentTarget.src.endsWith("/placeholder.svg"))
                      event.currentTarget.src = "/placeholder.svg";
                  }}
                />
              ))
            ) : (
              <img src="/placeholder.svg" alt="" />
            )}
          </span>
        </Link>
        <span className="browse-card-category">{product.category}</span>
        <span className={"browse-card-availability " + tone}>{status}</span>
        <button
          type="button"
          className={"browse-card-favorite " + (favorite ? "is-saved" : "")}
          aria-label={(favorite ? "Remove" : "Save") + " " + product.title + (favorite ? " from" : " to") + " favorites"}
          aria-pressed={favorite}
          onClick={() => toggleFavorite(product.id)}
        >
          <Heart size={21} fill={favorite ? "currentColor" : "none"} />
        </button>
        {images.length > 1 && (
          <>
            <button
              type="button"
              className="browse-gallery-arrow previous"
              aria-label={"Previous photo of " + product.title}
              onClick={() => changeImage(-1)}
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              className="browse-gallery-arrow next"
              aria-label={"Next photo of " + product.title}
              onClick={() => changeImage(1)}
            >
              <ChevronRight size={18} />
            </button>
            <span className="browse-gallery-count" aria-live="polite">
              {imageIndex + 1}/{images.length}
            </span>
          </>
        )}
      </div>

      <div className="browse-card-body">
        <div className="browse-card-badge-slot">
          <span className="browse-card-code-badge">
            {getListingCode(product)}
          </span>
        </div>
        <h3 className="browse-card-title">
          <Link to={detailUrl}>{product.title}</Link>
        </h3>
        <div className="browse-card-location-line">
          <p className="browse-card-location">
            <MapPin size={16} aria-hidden="true" />
            <span>
              {product.barangay
                ? product.barangay + ", Roxas"
                : product.location || "Roxas, Oriental Mindoro"}
            </span>
          </p>
          {distance && (
            <span className="browse-card-distance">
              <Navigation size={14} aria-hidden="true" />
              {distance}
            </span>
          )}
        </div>
        <div className="browse-card-price">
          <strong>₱{Number(product.price_per_day || 0).toLocaleString("en-PH")}</strong>
          <span>per day</span>
        </div>
        <div className="browse-card-facts">
          <span>
            <CalendarDays size={17} aria-hidden="true" />
            Min. {product.min_days || 1} day{(product.min_days || 1) === 1 ? "" : "s"}
          </span>
          <span>
            <Clock3 size={17} aria-hidden="true" />
            Max. {product.max_days || 30} days
          </span>
          <span>
            <Star size={16} aria-hidden="true" />
            {Number(product.avg_rating) > 0
              ? Number(product.avg_rating).toFixed(1)
              : "No reviews"}
          </span>
        </div>
        {product.specs && (
          <p className="browse-card-specs" title={product.specs}>
            {product.specs}
          </p>
        )}
        <div className="browse-card-supplier">
          <div className="browse-card-supplier-info">
            {product.supplier_avatar ? (
              <img
                src={apiAssetUrl(product.supplier_avatar)}
                alt=""
                onError={(event) => { event.currentTarget.hidden = true; }}
              />
            ) : (
              <span className="browse-card-supplier-initial" aria-hidden="true">
                {(product.supplier_name || "S").slice(0, 1).toUpperCase()}
              </span>
            )}
            <span>
              <small>{product.supplier_badge || "Listed by"}</small>
              <strong>{product.supplier_name || "Local supplier"}</strong>
            </span>
          </div>
          <div className="browse-card-actions">
            <button
              type="button"
              className={shareCopied ? "is-copied" : ""}
              aria-label={shareCopied ? "Listing link copied" : "Share listing"}
              onClick={shareListing}
            >
              {shareCopied ? <Check size={16} /> : <Share2 size={16} />}
            </button>
            {product.supplier_id && (
              <Link
                to={"/messages?userId=" + encodeURIComponent(product.supplier_id)}
                aria-label={"Message " + (product.supplier_name || "supplier")}
              >
                <MessageSquare size={16} />
              </Link>
            )}
            <Link to={detailUrl} className="browse-card-view">
              View <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
const CATEGORY_TILES = [
  { id: "", label: "All rentals", sub: "Full catalog", accent: "tile-navy", icon: null },
  { id: "Cameras", label: "Cameras", sub: "Photo & video", accent: "tile-blue", icon: "/category-icons/camera.png" },
  { id: "Camping", label: "Camping", sub: "Outdoor gear", accent: "tile-emerald", icon: "/category-icons/mountain.png" },
  { id: "Sports", label: "Sports", sub: "Active & bikes", accent: "tile-teal", icon: "/category-icons/bicycle.png" },
  { id: "Event", label: "Events", sub: "Sound & tents", accent: "tile-violet", icon: "/category-icons/calendar.png" },
  { id: "Household", label: "Household", sub: "Home & tools", accent: "tile-slate", icon: "/category-icons/wrench.png" },
  { id: "School", label: "School", sub: "Project kits", accent: "tile-amber", icon: "/category-icons/book.png" },
  { id: "Vehicles", label: "Vehicles", sub: "Rides & vans", accent: "tile-indigo", icon: "/category-icons/car.png" },
  { id: "Apartments", label: "Apartments", sub: "Local stays", accent: "tile-rose", icon: "/category-icons/apartment.png" },
];

function HeroSpotlightCarousel({ products, dateQuery }) {
  const slides = products.slice(0, 5);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const { favoriteIds, toggleFavorite } = useFavorites();
  const { getItemDistance } = useCustomerLocation();

  const slideCount = slides.length;
  const safeIndex = slideCount ? index % slideCount : 0;

  useEffect(() => {
    setIndex(0);
  }, [slideCount, slides[0]?.id]);

  useEffect(() => {
    if (slideCount < 2 || paused) return undefined;
    const pref = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (pref.matches) return undefined;
    const id = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % slideCount);
    }, 6000);
    return () => window.clearInterval(id);
  }, [slideCount, paused]);

  if (!slideCount) return null;
  const current = slides[safeIndex];
  const detailUrl = "/product/" + current.id + dateQuery;
  const favorite = favoriteIds.has(current.id);
  const distance = getItemDistance(current.latitude, current.longitude);
  const [status, tone] = STATUS[current.availability] || STATUS.unavailable;
  const heroImage =
    current.primary_image || current.images?.[0]?.url || "";

  return (
    <section
      className="browse-spotlight-section"
      aria-label="Featured rentals spotlight"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setPaused(false);
      }}
    >
      <div className="browse-section-head">
        <div>
          <span className="browse-section-eyebrow">Spotlight Carousel</span>
          <h2>Featured around Roxas</h2>
        </div>
        {slideCount > 1 && (
          <div className="browse-carousel-controls">
            <button
              type="button"
              className="browse-carousel-arrow"
              aria-label="Previous featured rental"
              onClick={() => setIndex((prev) => (prev - 1 + slideCount) % slideCount)}
            >
              <ChevronLeft size={17} />
            </button>
            <button
              type="button"
              className="browse-carousel-arrow"
              aria-label="Next featured rental"
              onClick={() => setIndex((prev) => (prev + 1) % slideCount)}
            >
              <ChevronRight size={17} />
            </button>
          </div>
        )}
      </div>

      <article className="browse-spotlight-card">
        <div className="browse-spotlight-media">
          <Link to={detailUrl} aria-label={"View " + current.title}>
            <img
              key={current.id}
              src={heroImage ? apiAssetUrl(heroImage) : "/placeholder.svg"}
              alt={current.title}
              onError={(event) => {
                if (!event.currentTarget.src.endsWith("/placeholder.svg"))
                  event.currentTarget.src = "/placeholder.svg";
              }}
            />
          </Link>
          <span className="browse-spotlight-badge">
            <Sparkles size={12} aria-hidden="true" />
            Featured · {current.category || "Rental"}
          </span>
          <span className={"browse-card-availability " + tone}>{status}</span>
          <button
            type="button"
            className={"browse-card-favorite " + (favorite ? "is-saved" : "")}
            aria-label={(favorite ? "Remove" : "Save") + " " + current.title}
            aria-pressed={favorite}
            onClick={() => toggleFavorite(current.id)}
          >
            <Heart size={19} fill={favorite ? "currentColor" : "none"} />
          </button>
        </div>

        <div className="browse-spotlight-body">
          <div>
            <div className="browse-spotlight-meta-row">
              <span className="browse-card-code-badge">
                {getListingCode(current)}
              </span>
              {distance && (
                <span className="browse-card-distance">
                  <Navigation size={12} aria-hidden="true" />
                  {distance}
                </span>
              )}
            </div>
            <h3 className="browse-spotlight-title">
              <Link to={detailUrl}>{current.title}</Link>
            </h3>
            <p className="browse-spotlight-loc">
              <MapPin size={15} aria-hidden="true" />
              <span>
                {current.barangay
                  ? current.barangay + ", Roxas"
                  : current.location || "Roxas, Oriental Mindoro"}
              </span>
            </p>
            {(current.specs || current.description) && (
              <p className="browse-spotlight-desc">
                {current.specs || current.description}
              </p>
            )}
            <div className="browse-spotlight-facts">
              <span>
                <CalendarDays size={14} aria-hidden="true" />
                {current.min_days || 1}–{current.max_days || 30} days
              </span>
              <span>
                <Star size={14} aria-hidden="true" />
                {Number(current.avg_rating) > 0
                  ? Number(current.avg_rating).toFixed(1)
                  : "New listing"}
              </span>
              <span>
                Listed by <strong>{current.supplier_name || "Local supplier"}</strong>
              </span>
            </div>
          </div>

          <div className="browse-spotlight-footer">
            <div className="browse-spotlight-price">
              <strong>
                ₱{Number(current.price_per_day || 0).toLocaleString("en-PH")}
              </strong>
              <span>per day</span>
            </div>
            <div className="browse-spotlight-ctas">
              {current.supplier_id && (
                <Link
                  to={"/messages?userId=" + encodeURIComponent(current.supplier_id)}
                  className="browse-spotlight-msg"
                >
                  <MessageSquare size={15} aria-hidden="true" />
                  Message
                </Link>
              )}
              <Link to={detailUrl} className="browse-spotlight-cta">
                Check dates <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </article>

      {slideCount > 1 && (
        <div className="browse-spotlight-dots" role="tablist" aria-label="Featured slides">
          {slides.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={idx === safeIndex}
              aria-label={`Show featured rental ${idx + 1}: ${item.title}`}
              className={idx === safeIndex ? "is-active" : ""}
              onClick={() => setIndex(idx)}
            />
          ))}
        </div>
      )}
    </section>
  );
}

function ReadyTodayShelf({ products, dateQuery }) {
  const railRef = useRef(null);
  const ready = products.filter(
    (p) => !p.availability || p.availability === "available" || p.availability === "limited",
  );
  const items = ready.length ? ready : products;
  if (items.length < 2) return null;

  const scrollBy = (dir) => {
    railRef.current?.scrollBy({ left: dir * 320, behavior: "smooth" });
  };

  return (
    <section className="browse-shelf-section" aria-label="Ready to rent today">
      <div className="browse-section-head">
        <div>
          <span className="browse-section-eyebrow">Quick Shelf</span>
          <h2>Ready to rent today</h2>
        </div>
        <div className="browse-carousel-controls">
          <button
            type="button"
            className="browse-carousel-arrow"
            aria-label="Scroll shelf left"
            onClick={() => scrollBy(-1)}
          >
            <ChevronLeft size={17} />
          </button>
          <button
            type="button"
            className="browse-carousel-arrow"
            aria-label="Scroll shelf right"
            onClick={() => scrollBy(1)}
          >
            <ChevronRight size={17} />
          </button>
        </div>
      </div>

      <div ref={railRef} className="browse-shelf-rail">
        {items.map((item) => {
          const detailUrl = "/product/" + item.id + dateQuery;
          const img = item.primary_image || item.images?.[0]?.url || "";
          return (
            <Link key={item.id} to={detailUrl} className="browse-shelf-card">
              <div className="browse-shelf-photo">
                <img
                  src={img ? apiAssetUrl(img) : "/placeholder.svg"}
                  alt=""
                  loading="lazy"
                  onError={(e) => {
                    if (!e.currentTarget.src.endsWith("/placeholder.svg"))
                      e.currentTarget.src = "/placeholder.svg";
                  }}
                />
                <span className="browse-shelf-cat">{item.category}</span>
                <span className="browse-shelf-avail">Available</span>
              </div>
              <div className="browse-shelf-meta">
                <div className="min-w-0">
                  <div className="browse-shelf-title">{item.title}</div>
                  <div className="browse-shelf-loc">
                    {item.barangay ? `${item.barangay}, Roxas` : item.location || "Roxas"}
                  </div>
                </div>
                <span className="browse-shelf-price">
                  ₱{Number(item.price_per_day || 0).toLocaleString("en-PH")}
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

export default function Browse() {
  const [searchParams, setSearchParams] = useSearchParams();
  const queryKey = searchParams.toString();
  const start = searchParams.get("startDate");
  const end = searchParams.get("endDate");
  const dateQuery =
    start && end
      ? "?" + new URLSearchParams({ start_date: start, end_date: end })
      : "";
  const category = searchParams.get("category") || "";
  const availableOnly = searchParams.get("availability") === "available";
  const page = Math.max(1, Number.parseInt(searchParams.get("page"), 10) || 1);
  const [products, setProducts] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [validation, setValidation] = useState("");
  const [draft, setDraft] = useState({
    q: "",
    barangay: "",
    minPrice: "",
    maxPrice: "",
    startDate: "",
    endDate: "",
  });
  const budgetPanel = useRef(null);
  const datePanel = useRef(null);
  const dateStart = useRef(null);
  const { detecting, requestCustomerLocation, isGpsInsideRoxas } =
    useCustomerLocation();
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Manila",
  }).format(new Date());
  const mapParams = new URLSearchParams();
  if (category) mapParams.set("category", category);
  if (searchParams.get("barangay"))
    mapParams.set("barangay", searchParams.get("barangay"));
  const mapUrl = `/map${mapParams.size ? `?${mapParams}` : ""}`;

  useEffect(() => {
    const params = new URLSearchParams(queryKey);
    const legacyPrice = (params.get("price") || "").split("-");
    setDraft({
      q: params.get("q") || "",
      barangay: params.get("barangay") || "",
      minPrice: params.get("minPrice") ?? legacyPrice[0] ?? "",
      maxPrice: params.get("maxPrice") ?? legacyPrice[1] ?? "",
      startDate: params.get("startDate") || "",
      endDate: params.get("endDate") || "",
    });
    setValidation("");
  }, [queryKey]);

  useEffect(() => {
    let current = true;
    const params = new URLSearchParams(queryKey);
    const legacyPrice = (params.get("price") || "").split("-");
    const apiParams = {
      page,
      limit: PAGE_SIZE,
      search: params.get("q") || undefined,
      category: params.get("category") || undefined,
      barangay: params.get("barangay") || undefined,
      minPrice: params.get("minPrice") ?? (legacyPrice[0] || undefined),
      maxPrice: params.get("maxPrice") ?? (legacyPrice[1] || undefined),
      availability: params.get("availability") || undefined,
      startDate: params.get("startDate") || undefined,
      endDate: params.get("endDate") || undefined,
    };
    setLoading(true);
    setError("");
    getProducts(apiParams)
      .then((res) => {
        if (!current) return;
        setProducts(res.data.data.products || []);
        setTotal(res.data.data.total || 0);
        setTotalPages(res.data.data.totalPages || 1);
      })
      .catch((e) => {
        if (current)
          setError(
            e.response?.data?.message ||
              "We couldn't load equipment. Please try again.",
          );
      })
      .finally(() => {
        if (current) setLoading(false);
      });
    return () => {
      current = false;
    };
  }, [queryKey, page, attempt]);

  function updateParam(key, value) {
    const next = new URLSearchParams(searchParams);
    if (value !== "") next.set(key, String(value));
    else next.delete(key);
    if (key !== "page") next.set("page", "1");
    setSearchParams(next);
  }
  function submit(e) {
    e.preventDefault();
    if (
      draft.minPrice &&
      draft.maxPrice &&
      Number(draft.minPrice) > Number(draft.maxPrice)
    ) {
      setFiltersOpen(true);
      if (budgetPanel.current) budgetPanel.current.open = true;
      setValidation("Maximum price must be at least the minimum price.");
      return;
    }
    if (
      (draft.startDate || draft.endDate) &&
      (!draft.startDate ||
        !draft.endDate ||
        draft.endDate <= draft.startDate ||
        draft.startDate < today)
    ) {
      setValidation("Choose a start date from today and an end date after it.");
      openDates();
      return;
    }
    const next = new URLSearchParams(searchParams);
    next.delete("price");
    Object.entries(draft).forEach(([key, value]) =>
      value.trim() ? next.set(key, value.trim()) : next.delete(key),
    );
    next.set("page", "1");
    setSearchParams(next);
    setValidation("");
    setFiltersOpen(false);
    if (datePanel.current) datePanel.current.open = false;
    if (budgetPanel.current) budgetPanel.current.open = false;
  }
  function reset() {
    setSearchParams({});
    setDraft({
      q: "",
      barangay: "",
      minPrice: "",
      maxPrice: "",
      startDate: "",
      endDate: "",
    });
    setValidation("");
  }
  function change(key, value) {
    setDraft((previous) => ({ ...previous, [key]: value }));
  }
  function openDates() {
    if (datePanel.current) datePanel.current.open = true;
    setFiltersOpen(true);
    requestAnimationFrame(() => dateStart.current?.focus());
  }
  const hasFilters = [...searchParams.keys()].some(
    (key) => key !== "page" && searchParams.get(key),
  );
  const dateLabel =
    draft.startDate && draft.endDate
      ? `${draft.startDate} – ${draft.endDate}`
      : "Select dates";
  const visiblePages = getVisiblePages(page, totalPages);
  const firstResult = total ? (page - 1) * PAGE_SIZE + 1 : 0;
  const lastResult = Math.min(page * PAGE_SIZE, total);

  return (
    <div className="browse-page browse-layout-b">
      <Helmet>
        <title>
          {category ? `${category} Rentals` : "Browse Rentals"} | Rent-A-Way
        </title>
        <meta
          name="description"
          content="Find equipment for your next project, adventure, or event in Roxas, Oriental Mindoro."
        />
      </Helmet>
      <div className="browse-container">
        {/* Style 3: Airy Light Studio Hero + seamless floating search capsule */}
        <section className="browse-hero-studio" aria-label="Search Roxas rentals">
          <div className="browse-hero-meta-row">
            <span className="browse-hero-eyebrow">Roxas, Oriental Mindoro</span>
            <Link to={mapUrl} className="browse-hero-map-pill">
              <MapPin size={14} aria-hidden="true" />
              Map
            </Link>
          </div>
          <div className="browse-hero-studio-copy">
            <h1>
              {category
                ? `${category} rentals in Roxas.`
                : "Find gear, vehicles & stays nearby."}
            </h1>
            <p className="browse-hero-copy">
              Compare local listings and book directly with suppliers around
              Roxas.
            </p>
          </div>

          <form
            id="browse-search"
            onSubmit={submit}
            className={`browse-search-bar ${filtersOpen ? "filters-expanded" : ""}`}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                const panel = e.target.closest("details[open]");
                if (panel) {
                  panel.open = false;
                  panel.querySelector("summary")?.focus();
                }
              }
            }}
            onInvalid={() => {
              setFiltersOpen(true);
              if (budgetPanel.current) budgetPanel.current.open = true;
            }}
            aria-label="Search rentals"
          >
            <label className="browse-search-field">
              <Search size={20} aria-hidden="true" />
              <span className="sr-only">Search rentals</span>
              <input
                value={draft.q}
                onChange={(e) => change("q", e.target.value)}
                placeholder="Search rentals in Roxas…"
                maxLength={200}
              />
            </label>
            <label id="browse-location-filter" className="browse-location-field">
              <MapPin size={18} aria-hidden="true" />
              <span>
                <span className="browse-field-label">Location</span>
                <select
                  aria-label="Search location"
                  value={draft.barangay}
                  onChange={(e) => change("barangay", e.target.value)}
                >
                  <option value="">All barangays</option>
                  {ROXAS_BARANGAYS.map((b) => (
                    <option key={b.name} value={b.name}>
                      {b.name}, Roxas
                    </option>
                  ))}
                </select>
              </span>
            </label>
            <details
              id="browse-date-filter"
              ref={datePanel}
              className="browse-date-picker"
            >
              <summary>
                <CalendarDays size={18} />
                <span>
                  <span className="browse-field-label">Rental dates</span>
                  <span className="browse-date-label">{dateLabel}</span>
                </span>
              </summary>
              <div className="browse-date-panel">
                <label>
                  Start date
                  <input
                    ref={dateStart}
                    type="date"
                    min={today}
                    value={draft.startDate}
                    onChange={(e) => change("startDate", e.target.value)}
                  />
                </label>
                <label>
                  End date
                  <input
                    type="date"
                    min={draft.startDate || today}
                    value={draft.endDate}
                    onChange={(e) => change("endDate", e.target.value)}
                  />
                </label>
                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      change("startDate", "");
                      change("endDate", "");
                    }}
                  >
                    Clear dates
                  </button>
                  <button type="submit" className="browse-primary">
                    Apply dates
                  </button>
                </div>
              </div>
            </details>
            <details
              id="browse-budget-filter"
              ref={budgetPanel}
              className="browse-budget-picker"
            >
              <summary>
                <SlidersHorizontal size={17} />
                Daily budget
              </summary>
              <div className="browse-budget-panel">
                <fieldset>
                  <legend className="browse-filter-label">Daily budget</legend>
                  <div className="browse-budget">
                    <label>
                      <span className="sr-only">Minimum daily price</span>
                      <input
                        form="browse-search"
                        type="number"
                        min="0"
                        max="1000000"
                        step="0.01"
                        placeholder="₱ Min"
                        value={draft.minPrice}
                        onChange={(e) => change("minPrice", e.target.value)}
                      />
                    </label>
                    <span>–</span>
                    <label>
                      <span className="sr-only">Maximum daily price</span>
                      <input
                        form="browse-search"
                        type="number"
                        min="0"
                        max="1000000"
                        step="0.01"
                        placeholder="₱ Max"
                        value={draft.maxPrice}
                        onChange={(e) => change("maxPrice", e.target.value)}
                      />
                    </label>
                  </div>
                </fieldset>
                <button type="submit" className="browse-primary">
                  Apply budget
                </button>
              </div>
            </details>
            <button
              type="button"
              className="browse-mobile-filter-toggle browse-secondary"
              aria-expanded={filtersOpen}
              aria-controls="browse-location-filter browse-date-filter browse-budget-filter"
              onClick={() => setFiltersOpen(!filtersOpen)}
            >
              <SlidersHorizontal size={16} />
              {filtersOpen ? "Hide filters" : "Filters"}
            </button>
            <button className="browse-primary browse-search-submit" type="submit">
              Search <ArrowRight size={17} className="sm:hidden" />
            </button>
          </form>
        </section>

        {validation && (
          <p className="browse-validation" role="alert">
            {validation}
          </p>
        )}

        {/* Curated Category Bento Shelf */}
        <section className="browse-cat-shelf-section" aria-label="Browse by category">
          <div className="browse-section-head">
            <div>
              <span className="browse-section-eyebrow">Categories</span>
              <h2>Browse by category</h2>
            </div>
          </div>
          <nav className="browse-cat-shelf" aria-label="Rental categories">
            {CATEGORY_TILES.map((tile) => (
              <button
                type="button"
                key={tile.label}
                aria-pressed={category === tile.id}
                onClick={() => updateParam("category", tile.id)}
                className={`browse-cat-tile ${tile.accent} ${category === tile.id ? "is-active" : ""}`}
              >
                <span className="browse-cat-tile-icon" aria-hidden="true">
                  {tile.icon ? (
                    <img src={tile.icon} alt="" width="30" height="30" />
                  ) : (
                    <LayoutGrid size={20} />
                  )}
                </span>
                <span className="browse-cat-tile-text">
                  <strong>{tile.label}</strong>
                  <small aria-hidden="true">{tile.sub}</small>
                </span>
              </button>
            ))}
          </nav>
        </section>

        {/* Featured Hero Spotlight Carousel + Ready Today Shelf on Page 1 */}
        {!loading && !error && page === 1 && products.length > 0 && (
          <>
            <HeroSpotlightCarousel products={products} dateQuery={dateQuery} />
            <ReadyTodayShelf products={products} dateQuery={dateQuery} />
          </>
        )}
        <div className="browse-body">
          <section className="browse-results" aria-label="Rental results">
            <div className="browse-results-heading">
              <div>
                <h2 className="sr-only">Rental results</h2>
                <p role="status" aria-live="polite">
                  {loading
                    ? "Finding rentals…"
                    : error
                      ? "Rentals unavailable"
                      : total
                        ? `Showing ${firstResult}–${lastResult} of ${total} rentals`
                        : "0 rentals"}
                </p>
              </div>
              <div className="browse-view-toggle">
                <span aria-current="page">
                  <LayoutGrid size={16} />
                  Grid
                </span>
                <Link to={mapUrl}>
                  <MapPin size={16} />
                  Map
                </Link>
              </div>
            </div>
            <div className="browse-results-tools">
              <label className="browse-availability">
                <span>Available only</span>
                <input
                  type="checkbox"
                  role="switch"
                  checked={availableOnly}
                  onChange={(e) =>
                    updateParam(
                      "availability",
                      e.target.checked ? "available" : "",
                    )
                  }
                />
                <span className="browse-switch" aria-hidden="true" />
              </label>
              {hasFilters && (
                <button onClick={reset}>
                  <RotateCcw size={14} />
                  Reset filters
                </button>
              )}
              <button
                disabled={detecting}
                onClick={() => requestCustomerLocation(false).catch(() => {})}
              >
                <Navigation size={14} />
                {detecting
                  ? "Locating…"
                  : isGpsInsideRoxas
                    ? "Update my location"
                    : "Use my location"}
              </button>
            </div>
            {loading && !products.length ? (
              <div
                className="browse-loading"
                role="status"
                aria-busy="true"
                aria-live="polite"
              >
                <span className="sr-only">Loading equipment</span>
                {Array.from({ length: PAGE_SIZE }, (_, index) => (
                  <div key={index} className="browse-skeleton" aria-hidden="true">
                    <div className="browse-skeleton-photo" />
                    <div className="browse-skeleton-content">
                      <span className="browse-skeleton-meta" />
                      <span className="browse-skeleton-title" />
                      <span className="browse-skeleton-description" />
                      <span className="browse-skeleton-footer" />
                    </div>
                  </div>
                ))}
              </div>
            ) : error ? (
              <div className="browse-empty" role="alert">
                <AlertCircle size={32} />
                <h3>Let's try that again</h3>
                <p>{error}</p>
                <button
                  className="browse-primary"
                  onClick={() => setAttempt((n) => n + 1)}
                >
                  Retry
                </button>
              </div>
            ) : products.length === 0 ? (
              <div className="browse-empty">
                <Search size={32} />
                <h3>
                  {hasFilters
                    ? "No rentals match your search"
                    : "New rentals are on the way"}
                </h3>
                <p>
                  {hasFilters
                    ? "Try a different category, location, or date range to find your next rental."
                    : "Local suppliers haven't added rentals here yet. Check back soon."}
                </p>
                {hasFilters ? (
                  <button className="browse-primary" onClick={reset}>
                    Clear all filters
                  </button>
                ) : (
                  <Link className="browse-primary" to="/for-suppliers">
                    Become a supplier <ArrowRight size={17} />
                  </Link>
                )}
              </div>
            ) : (
              <div
                aria-busy={loading}
                className={`browse-product-grid ${products.length === 1 ? "single-result" : ""}`}
              >
                {products.map((product) => (
                  <ProductCard
                    dateQuery={dateQuery}
                    key={product.id}
                    product={product}
                  />
                ))}
              </div>
            )}
            {!error && totalPages > 1 && (
              <nav className="browse-pagination" aria-label="Results pages">
                <button
                  aria-label="Previous page"
                  disabled={page <= 1}
                  onClick={() => updateParam("page", page - 1)}
                >
                  <ChevronLeft size={18} />
                </button>
                <div className="browse-page-numbers" aria-label="Page numbers">
                  {visiblePages.map((item) =>
                    item.ellipsis ? (
                      <span
                        key={item.key}
                        className="browse-page-ellipsis"
                        aria-hidden="true"
                      >
                        …
                      </span>
                    ) : (
                      <button
                        key={item.number}
                        type="button"
                        aria-label={`Page ${item.number}`}
                        aria-current={page === item.number ? "page" : undefined}
                        onClick={() => updateParam("page", item.number)}
                      >
                        {item.number}
                      </button>
                    ),
                  )}
                </div>
                <button
                  aria-label="Next page"
                  disabled={page >= totalPages}
                  onClick={() => updateParam("page", page + 1)}
                >
                  <ChevronRight size={18} />
                </button>
                <span className="browse-pagination-summary">
                  Page {page} of {totalPages}
                </span>
              </nav>
            )}
          </section>
        </div>
      </div>
      <div
        className="browse-feature-ticker"
        role="region"
        aria-label="Rent-A-Way marketplace features"
      >
        <p className="sr-only">
          Compare local listings. Message suppliers. Choose your dates. Rentals
          around Roxas.
        </p>
        <div className="animate-marquee" aria-hidden="true">
          {[0, 1].map((copy) => (
            <div key={copy} className="marquee-group">
              {MARKETPLACE_FEATURES.map(({ icon: Icon, label }) => (
                <span key={label}>
                  <Icon size={16} aria-hidden="true" />
                  {label}
                  <span className="browse-feature-dot">●</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

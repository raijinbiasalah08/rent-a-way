import { memo, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import {
  Search,
  ArrowRight,
  MapPin,
  Heart,
  LayoutGrid,
  Star,
  SlidersHorizontal,
  Compass,
  Sparkles,
} from "lucide-react";
import { getProducts } from "../../api/products";
import { useFavorites } from "../../context/FavoritesContext";
import { useCustomerLocation } from "../../context/CustomerLocationContext";
import { BARANGAY_NAMES } from "../../utils/roxasLocation";
import { apiAssetUrl } from "../../config";
import "./Home.css";

const CATEGORIES = [
  {
    id: "Cameras",
    label: "Cameras",
    name: "Cameras & Drones",
    icon: "/category-icons/camera.png",
  },
  {
    id: "Camping",
    label: "Camping",
    name: "Camping Equipment",
    icon: "/category-icons/mountain.png",
  },
  {
    id: "Sports",
    label: "Sports",
    name: "Sports Equipment",
    icon: "/category-icons/bicycle.png",
  },
  {
    id: "Event",
    label: "Events",
    name: "Event Equipment",
    icon: "/category-icons/calendar.png",
  },
  {
    id: "Household",
    label: "Household",
    name: "Household Equipment",
    icon: "/category-icons/wrench.png",
  },
  {
    id: "School",
    label: "School",
    name: "School Project Equipment",
    icon: "/category-icons/book.png",
  },
  {
    id: "Vehicles",
    label: "Vehicles",
    name: "Vehicles",
    icon: "/category-icons/car.png",
  },
  {
    id: "Apartments",
    label: "Apartments",
    name: "Apartments",
    icon: "/category-icons/apartment.png",
  },
];

const FEATURED_BARANGAYS = [
  "Paclasan",
  "Bagumbayan",
  "San Isidro",
  "Dangay",
  "San Aquilino",
  "Odiong",
];

const AVAILABILITY = {
  available: ["Available", "is-available"],
  limited: ["Limited", "is-limited"],
  rented: ["Rented out", "is-unavailable"],
  maintenance: ["Maintenance", "is-unavailable"],
};

const ListingCard = memo(function ListingCard({ product }) {
  const { favoriteIds, toggleFavorite } = useFavorites();
  const { getItemDistance } = useCustomerLocation();
  const saved = favoriteIds?.has(product.id);
  const distance = getItemDistance(product.latitude, product.longitude);
  const minDays = product.min_days || 1;
  const maxDays = product.max_days || 30;
  const rating = Number(product.avg_rating);
  const supplier = product.supplier_name || "Local supplier";
  const [status, tone] = AVAILABILITY[product.availability] || [
    "Unavailable",
    "is-unavailable",
  ];
  const placeLabel = product.barangay
    ? `${product.barangay}, Roxas`
    : product.location || "Roxas, Oriental Mindoro";

  return (
    <article className="discovery-card motion-card">
      <div className="discovery-photo">
        <img
          src={
            product.primary_image
              ? apiAssetUrl(product.primary_image)
              : "/placeholder.svg"
          }
          alt={product.title}
          loading="lazy"
          onError={(e) => {
            e.currentTarget.onerror = null;
            e.currentTarget.src = "/placeholder.svg";
          }}
        />
        <span className={`discovery-status ${tone}`}>
          <span className="discovery-status-dot" aria-hidden="true" />
          {status}
        </span>
        {distance && <span className="discovery-distance">{distance}</span>}
      </div>

      <button
        type="button"
        className="rental-save discovery-save"
        aria-label={`${saved ? "Unsave" : "Save"} ${product.title}`}
        aria-pressed={Boolean(saved)}
        onClick={() => toggleFavorite(product.id)}
      >
        <Heart size={18} fill={saved ? "currentColor" : "none"} />
      </button>

      <div className="discovery-body">
        <div className="discovery-meta-top">
          <span className="discovery-category">{product.category}</span>
          <span
            className="discovery-rating"
            aria-label={
              rating > 0 ? `Rated ${rating.toFixed(1)} out of 5` : "New listing"
            }
          >
            <Star
              size={13}
              aria-hidden="true"
              fill={rating > 0 ? "currentColor" : "none"}
            />
            {rating > 0 ? rating.toFixed(1) : "New"}
          </span>
        </div>

        <h3 className="discovery-title">
          <Link to={`/product/${product.id}`}>{product.title}</Link>
        </h3>

        <p className="discovery-sub">
          <span className="discovery-place">
            <MapPin size={13} aria-hidden="true" />
            <span>{placeLabel}</span>
          </span>
          <span className="discovery-sep" aria-hidden="true">
            ·
          </span>
          <span className="discovery-days">
            {minDays}–{maxDays}d
          </span>
        </p>

        <div className="discovery-footer">
          <p className="discovery-price">
            <strong>
              ₱{Number(product.price_per_day || 0).toLocaleString("en-PH")}
            </strong>
            <span>/day</span>
          </p>
          <span className="discovery-supplier" title={`Listed by ${supplier}`}>
            {product.supplier_avatar ? (
              <img
                src={apiAssetUrl(product.supplier_avatar)}
                alt=""
                loading="lazy"
                onError={(e) => {
                  e.currentTarget.hidden = true;
                }}
              />
            ) : (
              <span className="discovery-initial" aria-hidden="true">
                {supplier.slice(0, 1).toUpperCase()}
              </span>
            )}
            <span className="discovery-supplier-name">{supplier}</span>
          </span>
        </div>
      </div>
    </article>
  );
});

export default function Home() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [barangay, setBarangay] = useState("");
  const [sort, setSort] = useState("newest");
  const [products, setProducts] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let current = true;
    setLoading(true);
    setError(false);
    getProducts({
      limit: 12,
      ...(category ? { category } : {}),
      ...(barangay ? { barangay } : {}),
    })
      .then((response) => {
        if (!current) return;
        const payload = response.data?.data || {};
        const items = payload.products || [];
        setProducts(items);
        setTotal(Number(payload.total ?? items.length));
      })
      .catch(() => {
        if (current) setError(true);
      })
      .finally(() => {
        if (current) setLoading(false);
      });
    return () => {
      current = false;
    };
  }, [category, barangay, retry]);

  const sorted = useMemo(() => {
    return [...products].sort((a, b) =>
      sort === "low"
        ? Number(a.price_per_day) - Number(b.price_per_day)
        : sort === "high"
          ? Number(b.price_per_day) - Number(a.price_per_day)
          : new Date(b.created_at) - new Date(a.created_at),
    );
  }, [products, sort]);

  const filterParams = new URLSearchParams();
  if (category) filterParams.set("category", category);
  if (barangay) filterParams.set("barangay", barangay);
  const querySuffix = filterParams.size ? `?${filterParams}` : "";
  const mapUrl = `/map${querySuffix}`;
  const browseUrl = `/browse${querySuffix}`;

  const extraBarangaySelected =
    barangay && !FEATURED_BARANGAYS.includes(barangay);
  const hasActiveFilters = Boolean(category || barangay);

  function submitSearch(event) {
    event.preventDefault();
    const query = new URLSearchParams();
    if (search.trim()) query.set("q", search.trim());
    if (category) query.set("category", category);
    if (barangay) query.set("barangay", barangay);
    navigate(`/browse${query.size ? `?${query}` : ""}`);
  }

  function clearFilters() {
    setCategory("");
    setBarangay("");
  }

  return (
    <div className="market-home discovery-home">
      <Helmet>
        <title>Rent-A-Way — Rentals in Roxas</title>
        <meta
          name="description"
          content="Explore equipment, vehicles and apartments from local suppliers in Roxas, Oriental Mindoro."
        />
      </Helmet>

      {/* Top Discovery Dock */}
      <section className="discovery-dock" aria-label="Discover rentals in Roxas">
        <div className="discovery-container">
          <div className="discovery-dock-top">
            <div className="discovery-heading">
              <h1>Rent locally in Roxas</h1>
              <p>
                Equipment, vehicles &amp; apartments from trusted neighbors across
                Oriental Mindoro.
              </p>
            </div>

            <div className="discovery-dock-actions">
              <form
                onSubmit={submitSearch}
                className="discovery-search-pill"
                aria-label="Search rentals"
              >
                <label>
                  <Search size={17} aria-hidden="true" />
                  <span className="sr-only">Search rentals</span>
                  <input
                    type="search"
                    placeholder="Search cameras, tents, scooters, rooms..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    maxLength={200}
                  />
                </label>
                <button type="submit" aria-label="Search rentals">
                  <ArrowRight size={17} />
                </button>
              </form>

              <Link to={browseUrl} className="discovery-browse-cta">
                <Compass size={16} aria-hidden="true" />
                <span>Browse rentals</span>
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* Unified Sticky-Style Icon Tab Bar + Map Switch */}
          <div className="discovery-tabs-bar">
            <nav
              className="discovery-icon-tabs"
              aria-label="Filter rentals by category"
            >
              <button
                type="button"
                className="discovery-itab"
                aria-pressed={category === ""}
                onClick={() => setCategory("")}
              >
                <span className="discovery-itab-glyph" aria-hidden="true">
                  <LayoutGrid size={21} />
                </span>
                <span>All rentals</span>
              </button>
              {CATEGORIES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="discovery-itab"
                  aria-pressed={category === item.id}
                  onClick={() =>
                    setCategory((prev) => (prev === item.id ? "" : item.id))
                  }
                >
                  <img
                    src={item.icon}
                    alt=""
                    width="24"
                    height="24"
                    loading="eager"
                  />
                  <span>{item.label}</span>
                </button>
              ))}
            </nav>

            <div className="discovery-bar-tools">
              <label className="discovery-sort-wrap">
                <SlidersHorizontal size={14} aria-hidden="true" />
                <span className="sr-only">Sort displayed rentals</span>
                <select
                  aria-label="Sort displayed rentals"
                  value={sort}
                  onChange={(e) => setSort(e.target.value)}
                >
                  <option value="newest">Newest</option>
                  <option value="low">Price: Low–High</option>
                  <option value="high">Price: High–Low</option>
                </select>
              </label>

              <Link
                to={mapUrl}
                className="discovery-map-btn"
                aria-label="Show rentals on Roxas map"
              >
                <MapPin size={15} aria-hidden="true" />
                <span>Show map</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <div className="discovery-container discovery-main">
        {/* Nearby in Roxas Barangay Quick-Filter Strip */}
        <section
          className="discovery-barangay-banner"
          aria-label="Filter by Roxas barangay"
        >
          <div className="discovery-barangay-copy">
            <span className="discovery-barangay-pin" aria-hidden="true">
              <MapPin size={16} />
            </span>
            <div>
              <h2>Nearby in Roxas, Oriental Mindoro</h2>
              <p>
                {loading
                  ? "Checking available rentals around you..."
                  : `${total} ${total === 1 ? "listing" : "listings"}${
                      barangay ? ` in ${barangay}` : " across Roxas"
                    }${category ? ` · ${category === "Event" ? "Events" : category}` : ""}`}
              </p>
            </div>
          </div>

          <div className="discovery-barangay-controls">
            <div className="discovery-barangay-chips">
              <button
                type="button"
                className="discovery-brgy-chip"
                aria-pressed={barangay === ""}
                onClick={() => setBarangay("")}
              >
                All Roxas
              </button>
              {FEATURED_BARANGAYS.map((name) => (
                <button
                  key={name}
                  type="button"
                  className="discovery-brgy-chip"
                  aria-pressed={barangay === name}
                  onClick={() =>
                    setBarangay((prev) => (prev === name ? "" : name))
                  }
                >
                  {name}
                </button>
              ))}
              {extraBarangaySelected && (
                <button
                  type="button"
                  className="discovery-brgy-chip"
                  aria-pressed="true"
                  onClick={() => setBarangay("")}
                >
                  {barangay} ×
                </button>
              )}
            </div>

            <label className="discovery-brgy-select">
              <span className="sr-only">Choose any Roxas barangay</span>
              <select
                aria-label="Choose any Roxas barangay"
                value={barangay}
                onChange={(e) => setBarangay(e.target.value)}
              >
                <option value="">All 20 barangays</option>
                {BARANGAY_NAMES.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </section>

        {/* Immediate Above-the-Fold Listings Grid */}
        <section id="explore-rentals" className="discovery-explore">
          {loading ? (
            <div
              className="discovery-grid"
              role="status"
              aria-label="Loading rentals"
              aria-busy="true"
              aria-live="polite"
            >
              {[0, 1, 2, 3, 4, 5].map((n) => (
                <div
                  key={n}
                  className="discovery-skeleton"
                  aria-hidden="true"
                >
                  <div className="market-skeleton-photo discovery-skeleton-photo" />
                  <div className="discovery-skeleton-body">
                    <span className="market-skeleton-line discovery-skeleton-kicker" />
                    <span className="market-skeleton-line discovery-skeleton-title" />
                    <span className="market-skeleton-line discovery-skeleton-meta" />
                    <span className="market-skeleton-line discovery-skeleton-price" />
                  </div>
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="discovery-empty" role="alert">
              <h3>We couldn’t load the rentals.</h3>
              <p>Please check your connection and try again in a moment.</p>
              <button
                type="button"
                className="discovery-empty-btn"
                onClick={() => setRetry((n) => n + 1)}
              >
                Try again
              </button>
            </div>
          ) : sorted.length ? (
            <>
              <div className="discovery-grid">
                {sorted.map((product) => (
                  <ListingCard key={product.id} product={product} />
                ))}
              </div>

              <div className="discovery-browse-row">
                <Link className="market-browse-all discovery-browse-more" to={browseUrl}>
                  Browse all rentals <ArrowRight size={17} />
                </Link>
                <Link className="discovery-map-secondary" to={mapUrl}>
                  <MapPin size={16} /> Explore on Roxas Map
                </Link>
              </div>
            </>
          ) : (
            <div className="discovery-empty">
              <h3>
                {hasActiveFilters
                  ? "No matching rentals in this area yet"
                  : "New rentals will appear here"}
              </h3>
              <p>
                {hasActiveFilters
                  ? "Try another Roxas barangay or explore all available categories."
                  : "Local suppliers across Roxas can add their first listing."}
              </p>
              <div className="discovery-empty-actions">
                {hasActiveFilters ? (
                  <>
                    <button
                      type="button"
                      className="discovery-empty-btn"
                      onClick={clearFilters}
                    >
                      Clear filters
                    </button>
                    <Link to="/browse" className="discovery-empty-link">
                      Browse all rentals <ArrowRight size={15} />
                    </Link>
                  </>
                ) : (
                  <Link to="/for-suppliers" className="discovery-empty-btn">
                    List a rental <ArrowRight size={16} />
                  </Link>
                )}
              </div>
            </div>
          )}
        </section>

        {/* Dual-Role Split CTA */}
        <section
          id="how-it-works"
          className="discovery-role-split"
          aria-label="Get started with Rent-A-Way"
        >
          <div className="discovery-role-card">
            <div className="discovery-role-copy">
              <span className="discovery-role-eyebrow">For renters</span>
              <h2>New to Rent-A-Way?</h2>
              <p>
                Compare local listings, message suppliers directly, and arrange
                pickup in 3 simple steps.
              </p>
            </div>
            <Link to="/how-it-works" className="discovery-role-btn">
              How it works <ArrowRight size={15} />
            </Link>
          </div>

          <div className="discovery-role-card is-dark">
            <div className="discovery-role-copy">
              <span className="discovery-role-eyebrow">
                <Sparkles size={13} aria-hidden="true" /> For local suppliers
              </span>
              <h2>Got gear sitting idle in Roxas?</h2>
              <p>
                Turn cameras, tents, tools, vehicles, or rooms into daily income
                with zero upfront fees.
              </p>
            </div>
            <Link to="/for-suppliers" className="discovery-role-btn is-gold">
              List an item <ArrowRight size={15} />
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}

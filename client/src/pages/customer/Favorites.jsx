import { memo, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  Heart,
  MapPin,
  Search,
  Star,
  Tag,
  X,
} from "lucide-react";
import WorkspacePage from "../../components/WorkspacePage";
import LoadingSpinner from "../../components/LoadingSpinner";
import { matchesListing } from "../../components/ListingSearch";
import { getFavorites } from "../../api/favorites";
import { useFavorites } from "../../context/FavoritesContext";
import { useCustomerLocation } from "../../context/CustomerLocationContext";
import { apiAssetUrl } from "../../config";
import "./Favorites.css";

const QUICK_CATEGORIES = [
  { id: "Cameras", label: "Cameras" },
  { id: "Camping", label: "Camping" },
  { id: "Vehicles", label: "Vehicles" },
  { id: "Event", label: "Events" },
  { id: "Apartments", label: "Apartments" },
  { id: "Sports", label: "Sports" },
];

const formatNumber = new Intl.NumberFormat("en-PH").format;

function StatusBadge({ status }) {
  if (status === "available")
    return (
      <span className="fav-status is-available">
        <span className="fav-status-dot" aria-hidden="true" />
        Available
      </span>
    );
  if (status === "limited")
    return (
      <span className="fav-status is-limited">
        <span className="fav-status-dot" aria-hidden="true" />
        Limited
      </span>
    );
  return (
    <span className="fav-status is-unavailable">
      <span className="fav-status-dot" aria-hidden="true" />
      Rented out
    </span>
  );
}

const ShortlistCard = memo(function ShortlistCard({ product }) {
  const { toggleFavorite } = useFavorites();
  const { getItemDistance } = useCustomerLocation();
  const image = product.primary_image
    ? apiAssetUrl(product.primary_image)
    : "/placeholder.svg";
  const distance = getItemDistance(product.latitude, product.longitude);
  const rating = Number(product.avg_rating || 0);
  const minDays = Number(product.min_days || 1);
  const place = product.barangay
    ? `${product.barangay}, Roxas`
    : product.location || "Roxas, Oriental Mindoro";

  return (
    <article className="fav-card motion-card">
      <div className="fav-photo">
        <img
          src={image}
          alt={product.title}
          loading="lazy"
          onError={(e) => {
            e.currentTarget.onerror = null;
            e.currentTarget.src = "/placeholder.svg";
          }}
        />
        <StatusBadge status={product.availability || "available"} />
        {distance && <span className="fav-dist">{distance}</span>}
        <button
          type="button"
          aria-label={`Remove ${product.title} from saved gear`}
          title="Remove from saved"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            toggleFavorite(product.product_id);
          }}
          className="fav-heart"
        >
          <Heart size={16} fill="currentColor" aria-hidden="true" />
        </button>
      </div>

      <div className="fav-body">
        <div className="fav-meta-top">
          <span className="fav-category">{product.category}</span>
          <span className="fav-rating">
            <Star
              size={12}
              fill={rating > 0 ? "currentColor" : "none"}
              className="text-amber-500"
              aria-hidden="true"
            />
            {rating > 0 ? rating.toFixed(1) : "New"}
          </span>
        </div>

        <h3 className="fav-title">
          <Link to={`/product/${product.product_id}`}>{product.title}</Link>
        </h3>

        <p className="fav-sub">
          <span className="fav-place">
            <MapPin size={12} aria-hidden="true" />
            <span>{place}</span>
          </span>
          <span aria-hidden="true">·</span>
          <span>Min {minDays}d</span>
        </p>

        <div className="fav-footer">
          <p className="fav-price">
            <strong>
              ₱{Number(product.price_per_day || 0).toLocaleString("en-PH")}
            </strong>
            <span>/day</span>
          </p>
          <span className="fav-reserve-pill" aria-hidden="true">
            Reserve <ArrowRight size={13} />
          </span>
        </div>
      </div>
    </article>
  );
});

export default function Favorites() {
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [sort, setSort] = useState("newest");
  const { favoriteIds } = useFavorites();

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    getFavorites()
      .then((res) => {
        if (active) setFavorites(res.data?.data?.items || []);
      })
      .catch(() => {
        if (active) setError("We couldn’t load your saved equipment.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [favoriteIds, retry]);

  const availableCount = useMemo(
    () =>
      favorites.filter((item) => (item.availability || "available") === "available")
        .length,
    [favorites],
  );

  const lowestRate = useMemo(() => {
    if (!favorites.length) return null;
    return Math.min(
      ...favorites.map((item) => Number(item.price_per_day || 0)),
    );
  }, [favorites]);

  const categoryCounts = useMemo(() => {
    const map = new Map();
    favorites.forEach((item) => {
      if (!item.category) return;
      map.set(item.category, (map.get(item.category) || 0) + 1);
    });
    return [...map.entries()];
  }, [favorites]);

  const matches = useMemo(() => {
    const filtered = favorites.filter((item) => {
      if (!matchesListing(item, query)) return false;
      if (
        statusFilter === "available" &&
        (item.availability || "available") !== "available"
      )
        return false;
      if (categoryFilter && item.category !== categoryFilter) return false;
      return true;
    });
    return [...filtered].sort((a, b) =>
      sort === "low"
        ? Number(a.price_per_day || 0) - Number(b.price_per_day || 0)
        : sort === "high"
          ? Number(b.price_per_day || 0) - Number(a.price_per_day || 0)
          : 0,
    );
  }, [favorites, query, statusFilter, categoryFilter, sort]);

  const hasFilters = Boolean(
    query.trim() || statusFilter !== "all" || categoryFilter,
  );

  const resetFilters = () => {
    setQuery("");
    setStatusFilter("all");
    setCategoryFilter("");
  };

  return (
    <WorkspacePage
      eyebrow="Renter workspace"
      title={
        !loading && favorites.length > 0 ? (
          <>
            {formatNumber(favorites.length)} saved{" "}
            <em>in your shortlist.</em>
          </>
        ) : (
          <>
            Saved gear <em>&amp; shortlist.</em>
          </>
        )
      }
      description="Compare rates, Roxas barangays, and live availability before you book."
      action={
        <Link className="daybook-link" to="/browse">
          Browse rentals <ArrowRight size={14} aria-hidden="true" />
        </Link>
      }
    >
      {!loading && !error && favorites.length > 0 && (
        <>
          {/* 3-Tile Shortlist KPI Strip */}
          <section
            aria-label="Saved gear summary"
            className="fav-kpi-strip"
          >
            <button
              type="button"
              onClick={resetFilters}
              aria-pressed={!hasFilters}
              className={`studio-kpi-card studio-kpi-btn ${!hasFilters ? "is-selected" : ""}`}
            >
              <div className="studio-kpi-head">
                <span className="studio-kpi-label">Saved</span>
                <span className="studio-kpi-icon bg-rose-50 text-rose-600">
                  <Heart size={15} fill="currentColor" aria-hidden="true" />
                </span>
              </div>
              <div className="studio-kpi-value">
                {formatNumber(favorites.length)}
              </div>
            </button>

            <button
              type="button"
              onClick={() =>
                setStatusFilter((prev) =>
                  prev === "available" ? "all" : "available",
                )
              }
              aria-pressed={statusFilter === "available"}
              className={`studio-kpi-card studio-kpi-btn ${statusFilter === "available" ? "is-selected" : ""}`}
            >
              <div className="studio-kpi-head">
                <span className="studio-kpi-label">Available</span>
                <span className="studio-kpi-icon bg-emerald-50 text-emerald-700">
                  <CheckCircle2 size={15} aria-hidden="true" />
                </span>
              </div>
              <div className="studio-kpi-value">
                {formatNumber(availableCount)}
              </div>
            </button>

            <button
              type="button"
              onClick={() => setSort("low")}
              aria-pressed={sort === "low"}
              className={`studio-kpi-card studio-kpi-btn ${sort === "low" ? "is-selected" : ""}`}
            >
              <div className="studio-kpi-head">
                <span className="studio-kpi-label">Lowest / day</span>
                <span className="studio-kpi-icon bg-amber-50 text-amber-700">
                  <Tag size={15} aria-hidden="true" />
                </span>
              </div>
              <div className="studio-kpi-value">
                {lowestRate != null
                  ? `₱${formatNumber(lowestRate)}`
                  : "—"}
              </div>
            </button>
          </section>

          {/* Unified Studio Toolbar: Filter Pills + Search + Sort */}
          <div className="admin-toolbar">
            <div className="admin-toolbar-filters">
              <fieldset className="min-w-0">
                <legend className="sr-only">Filter saved gear</legend>
                <div className="daybook-words">
                  <button
                    type="button"
                    aria-pressed={statusFilter === "all" && !categoryFilter}
                    onClick={() => {
                      setStatusFilter("all");
                      setCategoryFilter("");
                    }}
                  >
                    <span className="daybook-chip-label">All</span>
                    <span className="daybook-chip-count tabular-nums">
                      {formatNumber(favorites.length)}
                    </span>
                  </button>

                  <button
                    type="button"
                    aria-pressed={statusFilter === "available"}
                    onClick={() =>
                      setStatusFilter((prev) =>
                        prev === "available" ? "all" : "available",
                      )
                    }
                  >
                    <span className="daybook-chip-label">Available now</span>
                    <span className="daybook-chip-count tabular-nums">
                      {formatNumber(availableCount)}
                    </span>
                  </button>

                  {categoryCounts.map(([cat, count]) => (
                    <button
                      key={cat}
                      type="button"
                      aria-pressed={categoryFilter === cat}
                      onClick={() =>
                        setCategoryFilter((prev) => (prev === cat ? "" : cat))
                      }
                    >
                      <span className="daybook-chip-label">
                        {cat === "Event" ? "Events" : cat}
                      </span>
                      <span className="daybook-chip-count tabular-nums">
                        {formatNumber(count)}
                      </span>
                    </button>
                  ))}
                </div>
              </fieldset>
            </div>

            <div className="admin-toolbar-search">
              <div className="daybook-search min-w-0 flex-1">
                <label htmlFor="favorites-search" className="sr-only">
                  Search saved gear
                </label>
                <Search size={17} aria-hidden="true" />
                <input
                  id="favorites-search"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search saved gear by title, category, or barangay"
                />
                {query && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => setQuery("")}
                  >
                    <X size={17} />
                  </button>
                )}
              </div>

              <label className="fav-sort-wrap">
                <span className="sr-only">Sort saved gear</span>
                <select
                  aria-label="Sort saved gear"
                  value={sort}
                  onChange={(e) => setSort(e.target.value)}
                >
                  <option value="newest">Recently saved</option>
                  <option value="low">Price: Low–High</option>
                  <option value="high">Price: High–Low</option>
                </select>
              </label>
            </div>
          </div>
        </>
      )}

      {loading ? (
        <div
          role="status"
          className="flex min-h-60 items-center justify-center rounded-[20px] border border-slate-200/80 bg-white shadow-xs"
        >
          <LoadingSpinner />
        </div>
      ) : error ? (
        <div role="alert" className="daybook-empty">
          <span className="daybook-empty-icon">
            <Heart size={20} aria-hidden="true" />
          </span>
          <h2>Saved items are unavailable</h2>
          <p>{error} Your favorites are still saved to your account.</p>
          <button
            type="button"
            onClick={() => setRetry((current) => current + 1)}
            className="daybook-primary mt-1"
          >
            Try again
          </button>
        </div>
      ) : favorites.length === 0 ? (
        <div className="daybook-empty">
          <span className="daybook-empty-icon">
            <Heart size={22} aria-hidden="true" />
          </span>
          <h2>Start your Roxas shortlist</h2>
          <p>
            Tap the heart on any camera, tent, vehicle, or stay to compare
            prices and check live availability right here.
          </p>
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            <Link to="/browse" className="studio-gold-btn">
              Browse rentals <ArrowRight size={15} aria-hidden="true" />
            </Link>
            <Link to="/map" className="daybook-link">
              <MapPin size={14} aria-hidden="true" />
              Explore Roxas map
            </Link>
          </div>
          <div className="fav-quick-cats" aria-label="Popular categories">
            {QUICK_CATEGORIES.map((cat) => (
              <Link
                key={cat.id}
                to={`/browse?category=${encodeURIComponent(cat.id)}`}
                className="fav-quick-cat-pill"
              >
                {cat.label}
              </Link>
            ))}
          </div>
        </div>
      ) : matches.length === 0 ? (
        <div className="daybook-empty">
          <span className="daybook-empty-icon">
            <Heart size={20} aria-hidden="true" />
          </span>
          <h2>No matching saved gear</h2>
          <p>Try clearing your search or switching to another filter.</p>
          <button
            type="button"
            className="daybook-link mt-1"
            onClick={resetFilters}
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="fav-grid">
          {matches.map((fav) => (
            <ShortlistCard key={fav.product_id} product={fav} />
          ))}
        </div>
      )}
    </WorkspacePage>
  );
}

import { memo, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Edit2,
  Eye,
  Package,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import WorkspacePage from "../../components/WorkspacePage";
import LoadingSpinner from "../../components/LoadingSpinner";
import { matchesListing } from "../../components/ListingSearch";
import api from "../../api/axios";
import { apiAssetUrl } from "../../config";
import "./MyProducts.css";

const formatNumber = new Intl.NumberFormat("en-PH").format;

function StatusBadge({ status }) {
  if (status === "available") {
    return (
      <span className="inv-status is-available">
        <span className="inv-status-dot" aria-hidden="true" />
        Available
      </span>
    );
  }
  if (status === "limited") {
    return (
      <span className="inv-status is-limited">
        <span className="inv-status-dot" aria-hidden="true" />
        Limited
      </span>
    );
  }
  return (
    <span className="inv-status">
      <span className="inv-status-dot" aria-hidden="true" />
      Paused
    </span>
  );
}

const InventoryCard = memo(function InventoryCard({
  product,
  isUpdating,
  isDeleting,
  isConfirmingDelete,
  onToggleAvailability,
  onRequestDelete,
  onConfirmDelete,
  onCancelDelete,
}) {
  const isAvailable = product.availability === "available";
  const minDays = Number(product.min_days || 1);
  const categoryLabel =
    product.category === "Event" ? "Events" : product.category || "Equipment";

  return (
    <article className="inv-card motion-card">
      <div className="inv-photo">
        {product.primary_image ? (
          <img
            src={apiAssetUrl(product.primary_image)}
            alt={product.title}
            loading="lazy"
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = "/placeholder.svg";
            }}
          />
        ) : (
          <div className="inv-photo-fallback" aria-hidden="true">
            <Package size={32} />
          </div>
        )}

        <StatusBadge status={product.availability || "available"} />

        <Link
          to={`/product/${product.id}`}
          aria-label={`Preview public listing for ${product.title}`}
          title="Preview public listing"
          className="inv-eye"
        >
          <Eye size={15} aria-hidden="true" />
        </Link>
      </div>

      <div className="inv-body">
        <span className="inv-category">{categoryLabel}</span>
        <h3 className="inv-title" title={product.title}>
          {product.title}
        </h3>

        <div className="inv-price-row">
          <p className="inv-price">
            <strong>
              ₱{formatNumber(Number(product.price_per_day || 0))}
            </strong>
            <span>/day</span>
          </p>
          <span className="inv-min-days">Min {minDays}d</span>
        </div>

        <div className="inv-toggle-row">
          <button
            type="button"
            disabled={isUpdating}
            aria-pressed={isAvailable}
            onClick={() => onToggleAvailability(product)}
            className={`inv-toggle-pill ${isAvailable ? "" : "is-off"}`}
          >
            <span className="inv-switch-track" aria-hidden="true" />
            <span>
              {isUpdating
                ? "Updating…"
                : isAvailable
                  ? "Live · Available"
                  : "Paused / Rented"}
            </span>
          </button>
        </div>

        <div className="inv-footer">
          {isConfirmingDelete ? (
            <div className="inv-confirm-row">
              <button
                type="button"
                onClick={() => onConfirmDelete(product.id)}
                disabled={isDeleting}
                className="inv-confirm-yes"
              >
                {isDeleting ? "Deleting…" : "Yes, delete"}
              </button>
              <button
                type="button"
                onClick={onCancelDelete}
                className="inv-confirm-cancel"
              >
                Cancel
              </button>
            </div>
          ) : (
            <>
              <Link
                to={`/supplier/products/${product.id}/edit`}
                className="inv-edit-btn"
              >
                <Edit2 size={13} aria-hidden="true" />
                Edit
              </Link>
              <button
                type="button"
                onClick={() => onRequestDelete(product.id)}
                aria-label={`Delete ${product.title}`}
                title="Delete listing"
                className="inv-delete-btn"
              >
                <Trash2 size={14} aria-hidden="true" />
              </button>
            </>
          )}
        </div>
      </div>
    </article>
  );
});

export default function MyProducts() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);
  const [confirmId, setConfirmId] = useState(null);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [sort, setSort] = useState("newest");

  const fetchProducts = () => {
    setLoading(true);
    setError("");
    api
      .get("/products/mine")
      .then((res) => setProducts(res.data.data || []))
      .catch(() => setError("Failed to load your listings."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const handleDelete = async (id) => {
    setDeletingId(id);
    try {
      await api.delete(`/products/${id}`);
      setProducts((prev) => prev.filter((p) => p.id !== id));
    } catch {
      setError("Failed to delete listing. Please try again.");
    } finally {
      setDeletingId(null);
      setConfirmId(null);
    }
  };

  const toggleAvailability = async (product) => {
    const next = product.availability === "available" ? "rented" : "available";
    setUpdatingId(product.id);
    try {
      await api.put(`/products/${product.id}`, {
        title: product.title,
        description: product.description,
        category: product.category,
        price_per_day: product.price_per_day,
        min_days: product.min_days,
        max_days: product.max_days,
        specs: product.specs,
        availability: next,
      });
      setProducts((prev) =>
        prev.map((p) =>
          p.id === product.id ? { ...p, availability: next } : p,
        ),
      );
    } catch {
      setError("Failed to update availability.");
    } finally {
      setUpdatingId(null);
    }
  };

  const availableCount = useMemo(
    () => products.filter((item) => item.availability === "available").length,
    [products],
  );

  const pausedCount = useMemo(
    () => products.filter((item) => item.availability !== "available").length,
    [products],
  );

  const categoryCounts = useMemo(() => {
    const map = new Map();
    products.forEach((item) => {
      if (!item.category) return;
      map.set(item.category, (map.get(item.category) || 0) + 1);
    });
    return [...map.entries()];
  }, [products]);

  const matches = useMemo(() => {
    const filtered = products.filter((item) => {
      if (!matchesListing(item, query)) return false;
      if (statusFilter === "available" && item.availability !== "available") {
        return false;
      }
      if (statusFilter === "paused" && item.availability === "available") {
        return false;
      }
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
  }, [products, query, statusFilter, categoryFilter, sort]);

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
      eyebrow="Supplier workspace"
      title={
        !loading && products.length > 0 ? (
          <>
            {formatNumber(products.length)}{" "}
            {products.length === 1 ? "listing" : "listings"}{" "}
            <em>in your catalog.</em>
          </>
        ) : (
          <>
            Inventory <em>&amp; catalog.</em>
          </>
        )
      }
      description="Manage availability, daily rates, and live listings across Roxas."
      action={
        <div className="flex flex-wrap items-center gap-2">
          <Link className="daybook-link" to="/supplier/products/new?plans">
            Subscription packages
          </Link>
          <Link className="daybook-primary" to="/supplier/products/new">
            <Plus size={15} aria-hidden="true" /> Add listing
          </Link>
        </div>
      }
    >
      {error && products.length > 0 && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          <AlertTriangle className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
          <span>{error}</span>
          <button
            type="button"
            aria-label="Dismiss error"
            onClick={() => setError("")}
            className="ml-auto text-lg leading-none text-red-400 hover:text-red-600"
          >
            ×
          </button>
        </div>
      )}

      {!loading && products.length > 0 && (
        <>
          {/* 3-Tile Inventory KPI Strip */}
          <section
            aria-label="Inventory summary"
            className="inv-kpi-strip"
          >
            <button
              type="button"
              onClick={resetFilters}
              aria-pressed={!hasFilters}
              className={`studio-kpi-card studio-kpi-btn ${!hasFilters ? "is-selected" : ""}`}
            >
              <div className="studio-kpi-head">
                <span className="studio-kpi-label">Total listings</span>
                <span className="studio-kpi-icon bg-slate-100 text-slate-700">
                  <Package size={15} aria-hidden="true" />
                </span>
              </div>
              <div className="studio-kpi-value">
                {formatNumber(products.length)}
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
              onClick={() =>
                setStatusFilter((prev) =>
                  prev === "paused" ? "all" : "paused",
                )
              }
              aria-pressed={statusFilter === "paused"}
              className={`studio-kpi-card studio-kpi-btn ${statusFilter === "paused" ? "is-selected" : ""}`}
            >
              <div className="studio-kpi-head">
                <span className="studio-kpi-label">Rented / Paused</span>
                <span className="studio-kpi-icon bg-blue-50 text-blue-700">
                  <Clock size={15} aria-hidden="true" />
                </span>
              </div>
              <div className="studio-kpi-value">
                {formatNumber(pausedCount)}
              </div>
            </button>
          </section>

          {/* Unified Studio Toolbar: Filter Pills + Search + Sort */}
          <div className="admin-toolbar">
            <div className="admin-toolbar-filters">
              <fieldset className="min-w-0">
                <legend className="sr-only">Filter inventory</legend>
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
                      {formatNumber(products.length)}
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
                    <span className="daybook-chip-label">Available</span>
                    <span className="daybook-chip-count tabular-nums">
                      {formatNumber(availableCount)}
                    </span>
                  </button>

                  <button
                    type="button"
                    aria-pressed={statusFilter === "paused"}
                    onClick={() =>
                      setStatusFilter((prev) =>
                        prev === "paused" ? "all" : "paused",
                      )
                    }
                  >
                    <span className="daybook-chip-label">Rented / Paused</span>
                    <span className="daybook-chip-count tabular-nums">
                      {formatNumber(pausedCount)}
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
                <label htmlFor="inventory-search" className="sr-only">
                  Search inventory
                </label>
                <Search size={17} aria-hidden="true" />
                <input
                  id="inventory-search"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search inventory by title or category"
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

              <label className="inv-sort-wrap">
                <span className="sr-only">Sort inventory</span>
                <select
                  aria-label="Sort inventory"
                  value={sort}
                  onChange={(e) => setSort(e.target.value)}
                >
                  <option value="newest">Newest</option>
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
      ) : error && products.length === 0 ? (
        <div role="alert" className="daybook-empty">
          <span className="daybook-empty-icon">
            <AlertTriangle size={20} aria-hidden="true" />
          </span>
          <h2>Couldn’t load your listings</h2>
          <p>{error}</p>
          <button
            type="button"
            onClick={fetchProducts}
            className="daybook-primary mt-1"
          >
            Try again
          </button>
        </div>
      ) : products.length === 0 ? (
        <div className="daybook-empty">
          <span className="daybook-empty-icon">
            <Package size={22} aria-hidden="true" />
          </span>
          <h2>Publish your first Roxas rental</h2>
          <p>
            List cameras, camping gear, vehicles, or equipment so nearby renters
            in Roxas can book directly.
          </p>
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            <Link to="/supplier/products/new" className="studio-gold-btn">
              <Plus size={15} aria-hidden="true" />
              Add your first listing
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
            <Link to="/supplier/products/new?plans" className="daybook-link">
              View subscription plans
            </Link>
          </div>
        </div>
      ) : matches.length === 0 ? (
        <div className="daybook-empty">
          <span className="daybook-empty-icon">
            <Package size={20} aria-hidden="true" />
          </span>
          <h2>No matching listings</h2>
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
        <div className="inv-grid">
          {matches.map((product) => (
            <InventoryCard
              key={product.id}
              product={product}
              isUpdating={updatingId === product.id}
              isDeleting={deletingId === product.id}
              isConfirmingDelete={confirmId === product.id}
              onToggleAvailability={toggleAvailability}
              onRequestDelete={setConfirmId}
              onConfirmDelete={handleDelete}
              onCancelDelete={() => setConfirmId(null)}
            />
          ))}
        </div>
      )}
    </WorkspacePage>
  );
}

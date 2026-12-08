import RoxasBasemap from "../../components/RoxasBasemap";
import { apiAssetUrl } from "../../config";
import { useState, useEffect, useRef } from "react";
import {
  Link,
  useParams,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import { Helmet } from "react-helmet-async";
import {
  ChevronRight,
  ChevronLeft,
  ChevronRight as ChevronRightIcon,
  MapPin,
  Calendar,
  Clock,
  ThumbsUp,
  Star,
  Check,
  ArrowRight,
  Package,
  MessageSquare,
  X,
  Send,
  Image,
  Navigation,
  Heart,
  Share2,
} from "lucide-react";
import { getProduct, getProducts, submitReview } from "../../api/products";
import { sendMessage } from "../../api/messages";
import { useAuth } from "../../context/AuthContext";
import { useFavorites } from "../../context/FavoritesContext";
import { useCustomerLocation } from "../../context/CustomerLocationContext";
import LoadingSpinner from "../../components/LoadingSpinner";
import toast from "react-hot-toast";
import DatePicker from "react-datepicker";
import { addDays, format, isMatch } from "date-fns";
import "react-datepicker/dist/react-datepicker.css";
import { MapContainer, Marker, Popup } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import {
  ROXAS_BOUNDS,
  isWithinRoxas,
  formatRoxasAddress,
} from "../../utils/roxasLocation";
import "./ProductDetail.css";

// Fix Leaflet default icon paths
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

/* ─── Helpers ────────────────────────────────────────────────── */
function Stars({ rating, size = "sm" }) {
  const sz = size === "sm" ? "w-3.5 h-3.5" : "w-4 h-4";
  return (
    <div className="flex items-center gap-0.5" aria-hidden="true">
      {[1, 2, 3, 4, 5].map((i) => (
        <svg
          key={i}
          className={`${sz} ${i <= Math.round(rating) ? "text-amber-400" : "text-slate-200"}`}
          fill="currentColor"
          viewBox="0 0 20 20"
        >
          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
        </svg>
      ))}
    </div>
  );
}

function StatusBadge({ status }) {
  if (!["available", "limited", "rented"].includes(status))
    return (
      <span className="pd-pill pd-pill--slate">
        {status === "maintenance" ? "Under maintenance" : "Unavailable"}
      </span>
    );
  if (status === "limited")
    return (
      <span className="pd-pill pd-pill--amber">
        <span className="pd-dot bg-amber-500" aria-hidden="true" />
        Limited stock
      </span>
    );
  if (status === "rented")
    return (
      <span className="pd-pill pd-pill--blue">
        <span className="pd-dot bg-blue-500" aria-hidden="true" />
        Rented out
      </span>
    );
  return (
    <span className="pd-pill pd-pill--green">
      <span className="pd-dot bg-emerald-500" aria-hidden="true" />
      Available
    </span>
  );
}

/* ─── Main Page ──────────────────────────────────────────────── */
export default function ProductDetail() {
  const { id } = useParams();
  const [query] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { favoriteIds, toggleFavorite } = useFavorites();
  const { detecting, requestCustomerLocation, getItemDistance } =
    useCustomerLocation();

  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [attempt, setAttempt] = useState(0);

  const [imgIdx, setImgIdx] = useState(0);
  const [activeTab, setActiveTab] = useState("overview");
  const [startDate, setStartDate] = useState("");
  const [returnDate, setReturnDate] = useState("");
  const [helpfulVotes, setHelpfulVotes] = useState({});

  const [showMessageModal, setShowMessageModal] = useState(false);
  const [messageContent, setMessageContent] = useState("");

  const [showReviewModal, setShowReviewModal] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewImage, setReviewImage] = useState(null);
  const [submittingReview, setSubmittingReview] = useState(false);

  const bookingPanelRef = useRef(null);

  useEffect(() => {
    let current = true;
    setLoading(true);
    setProduct(null);
    setRelated([]);
    setLoadError("");
    getProduct(id)
      .then((res) => {
        if (!current) return;
        setProduct(res.data.data);
        setLoading(false);
        getProducts({ category: res.data.data.category, limit: 4 })
          .then(({ data }) => {
            if (current)
              setRelated(
                (data.data?.products || [])
                  .filter((p) => p.id !== id)
                  .slice(0, 3),
              );
          })
          .catch(() => {});
      })
      .catch((err) => {
        if (!current) return;
        setLoadError(
          err.response?.status === 404
            ? "This listing is no longer available."
            : "Could not load this listing.",
        );
        setLoading(false);
      });

    setImgIdx(0);
    setActiveTab("overview");
    setHelpfulVotes({});
    window.scrollTo(0, 0);
    return () => {
      current = false;
    };
  }, [id, attempt]);

  useEffect(() => {
    const start = query.get("start_date") || "";
    const end = query.get("end_date") || "";
    const valid =
      [start, end].every(
        (date) =>
          /^\d{4}-\d{2}-\d{2}$/.test(date) && isMatch(date, "yyyy-MM-dd"),
      ) && end > start;
    setStartDate(valid ? start : "");
    setReturnDate(valid ? end : "");
  }, [id, query]);

  if (loading) {
    return (
      <div className="pd-page flex min-h-screen items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 role="alert" className="mb-5 text-2xl font-bold text-[#101b30]">
          {loadError}
        </h1>
        <div className="flex flex-wrap justify-center gap-3">
          <Link className="btn-primary" to="/browse">
            Browse equipment
          </Link>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => setAttempt((value) => value + 1)}
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  const images =
    product.images?.length > 0
      ? product.images.map((img) =>
          img.url.startsWith("http") ? img.url : apiAssetUrl(img.url),
        )
      : ["/placeholder.svg"];

  const saved = favoriteIds?.has(product.id);
  const distance = getItemDistance(product.latitude, product.longitude);
  const minDays = Number(product.min_days) || 1;
  const maxDays = Number(product.max_days) || 30;
  const rating = Number(product.avg_rating || 0);
  const reviewCount = Number(product.review_count || product.reviews?.length || 0);
  const supplierName = product.supplier_name || "Local supplier";
  const barangayText = product.barangay
    ? `Brgy. ${product.barangay}, Roxas`
    : product.location || "Roxas, Oriental Mindoro";

  /* ── Date / pricing logic ── */
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Manila",
  }).format(new Date());
  const days =
    startDate && returnDate
      ? Math.max(
          1,
          Math.ceil((new Date(returnDate) - new Date(startDate)) / 86400000),
        )
      : 0;
  const pricePerDay = Number(product.price_per_day || 0);
  const total = days * pricePerDay;
  const canReserve = Boolean(
    startDate &&
      returnDate &&
      startDate >= today &&
      returnDate > startDate &&
      days >= minDays &&
      days <= maxDays &&
      product.availability === "available",
  );

  const durationPresets = [1, 3, 7].filter(
    (d) => d >= minDays && d <= maxDays,
  );
  if (durationPresets.length === 0) durationPresets.push(minDays);

  const applyPresetDays = (presetDays) => {
    const baseStart =
      startDate && startDate >= today
        ? new Date(`${startDate}T00:00:00`)
        : new Date(`${today}T00:00:00`);
    const nextEnd = addDays(baseStart, presetDays);
    setStartDate(format(baseStart, "yyyy-MM-dd"));
    setReturnDate(format(nextEnd, "yyyy-MM-dd"));
  };

  const handleReserve = () => {
    navigate(
      `/customer/checkout?product_id=${product.id}&start_date=${startDate}&end_date=${returnDate}`,
    );
  };

  const handleMobileBarAction = () => {
    if (canReserve) {
      handleReserve();
      return;
    }
    bookingPanelRef.current?.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
      block: "center",
    });
    setTimeout(() => {
      document.getElementById("reservation-dates")?.focus();
    }, 280);
  };

  const handleShare = async () => {
    const shareUrl = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({
          title: `${product.title} — Rent-A-Way`,
          text: `Rent ${product.title} for ₱${pricePerDay.toLocaleString("en-PH")}/day in Roxas.`,
          url: shareUrl,
        });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl);
        toast.success("Listing link copied!");
      }
    } catch {
      // User dismissed share sheet
    }
  };

  const handleSendMessage = async () => {
    if (!user) {
      toast.error("Please log in to send a message.");
      navigate("/login", { state: { returnTo: `/product/${id}` } });
      return;
    }
    if (!messageContent.trim()) return;

    try {
      await sendMessage({
        receiver_id: product.supplier_id,
        content: messageContent,
        product_id: product.id,
      });
      toast.success("Message sent!");
      setShowMessageModal(false);
      setMessageContent("");
      navigate("/messages");
    } catch {
      toast.error("Failed to send message.");
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!reviewComment.trim()) return toast.error("Please enter a comment");

    setSubmittingReview(true);
    try {
      const formData = new FormData();
      formData.append("product_id", product.id);
      formData.append("rating", reviewRating);
      formData.append("comment", reviewComment);
      if (reviewImage) formData.append("image", reviewImage);

      await submitReview(formData);
      toast.success("Review submitted successfully!");
      setShowReviewModal(false);
      setReviewComment("");
      setReviewImage(null);
      setReviewRating(5);

      const res = await getProduct(id);
      setProduct(res.data.data);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to submit review");
    } finally {
      setSubmittingReview(false);
    }
  };

  const parsedSpecs = [];
  try {
    const sp = JSON.parse(product.specs || "[]");
    if (Array.isArray(sp)) {
      sp.forEach((s) => parsedSpecs.push(s));
    } else if (product.specs) {
      parsedSpecs.push({ label: "Details", value: String(product.specs) });
    }
  } catch {
    if (product.specs)
      parsedSpecs.push({ label: "Details", value: product.specs });
  }

  return (
    <div className="pd-page">
      <Helmet>
        <title>{product.title} | Rent-A-Way</title>
        <meta
          name="description"
          content={
            product.description?.substring(0, 160) ||
            "Rent this item on Rent-A-Way."
          }
        />
        {images.length > 0 && <meta property="og:image" content={images[0]} />}
      </Helmet>

      <div className="pd-container">
        {/* ── TOP UTILITY BAR (Breadcrumb + Share / Save) ── */}
        <div className="pd-topbar">
          <nav aria-label="Breadcrumb" className="pd-crumb">
            <Link to="/">Home</Link>
            <ChevronRight size={13} aria-hidden="true" />
            <Link to="/browse">Browse</Link>
            <ChevronRight size={13} aria-hidden="true" />
            <Link
              to={`/browse?category=${encodeURIComponent(product.category)}`}
            >
              {product.category}
            </Link>
            <ChevronRight size={13} aria-hidden="true" />
            <span className="pd-crumb-current">{product.title}</span>
          </nav>

          <div className="pd-util-actions">
            <button type="button" className="pd-util-pill" onClick={handleShare}>
              <Share2 size={14} aria-hidden="true" />
              <span>Share</span>
            </button>
            <button
              type="button"
              className={`pd-util-pill ${saved ? "is-saved" : ""}`}
              aria-pressed={Boolean(saved)}
              onClick={() => toggleFavorite(product.id)}
            >
              <Heart
                size={14}
                fill={saved ? "currentColor" : "none"}
                aria-hidden="true"
              />
              <span>{saved ? "Saved" : "Save"}</span>
            </button>
          </div>
        </div>

        {/* ══ OPTION 2: SPLIT STUDIO SHOWCASE HERO CARD ═══════════ */}
        <section className="pd-hero-card" aria-label="Listing showcase and booking">
          {/* Left: Interactive Photo Stage + Thumbnails */}
          <div className="pd-gallery">
            <div className="pd-stage">
              <img
                key={images[imgIdx]}
                src={images[imgIdx]}
                alt={product.title}
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = "/placeholder.svg";
                }}
              />
              <span className="pd-counter">
                {imgIdx + 1} / {images.length}
              </span>
              {imgIdx > 0 && (
                <button
                  type="button"
                  aria-label="Previous photo"
                  onClick={() => setImgIdx((i) => i - 1)}
                  className="pd-nav-arrow is-left"
                >
                  <ChevronLeft size={18} />
                </button>
              )}
              {imgIdx < images.length - 1 && (
                <button
                  type="button"
                  aria-label="Next photo"
                  onClick={() => setImgIdx((i) => i + 1)}
                  className="pd-nav-arrow is-right"
                >
                  <ChevronRightIcon size={18} />
                </button>
              )}
            </div>

            {images.length > 1 && (
              <div className="pd-thumbs" aria-label="Product photos">
                {images.map((img, i) => (
                  <button
                    key={i}
                    type="button"
                    aria-label={`View photo ${i + 1}`}
                    aria-pressed={i === imgIdx}
                    onClick={() => setImgIdx(i)}
                    className={`pd-thumb ${i === imgIdx ? "is-active" : ""}`}
                  >
                    <img
                      src={img}
                      alt=""
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = "/placeholder.svg";
                      }}
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right: Unified Title, Price, Dates, Reserve & Supplier Panel */}
          <div className="pd-panel" ref={bookingPanelRef}>
            <div className="pd-badges">
              <span className="pd-pill pd-pill--gold">
                <Package size={12} aria-hidden="true" />
                {product.category}
              </span>
              <StatusBadge status={product.availability || "available"} />
              {distance && (
                <span className="pd-pill pd-pill--blue">
                  <Navigation size={11} aria-hidden="true" />
                  {distance}
                </span>
              )}
            </div>

            <div>
              <h1 className="pd-title">{product.title}</h1>
              <div className="pd-meta-line">
                <span className="pd-meta-rating">
                  <Star
                    size={13}
                    fill={rating > 0 ? "currentColor" : "none"}
                    className="text-amber-500"
                    aria-hidden="true"
                  />
                  <strong>{rating > 0 ? rating.toFixed(1) : "New"}</strong>
                  {reviewCount > 0 && (
                    <span className="text-slate-500">({reviewCount})</span>
                  )}
                </span>
                <span aria-hidden="true">·</span>
                <span className="pd-meta-place">
                  <MapPin size={13} aria-hidden="true" />
                  {barangayText}
                </span>
              </div>
            </div>

            <div className="pd-price-box">
              <div className="pd-price">
                <strong>₱{pricePerDay.toLocaleString("en-PH")}</strong>
                <span>/ day</span>
              </div>
              <span className="pd-pill pd-pill--slate">
                Min {minDays} {minDays === 1 ? "day" : "days"}
              </span>
            </div>

            {/* Date Picker + Quick Duration Presets */}
            <div className="pd-date-block">
              <label htmlFor="reservation-dates" className="pd-field-label">
                Pickup &amp; return dates
              </label>
              <div className="pd-datepicker-wrap">
                <Calendar size={16} className="pd-date-ico" aria-hidden="true" />
                <DatePicker
                  id="reservation-dates"
                  selected={
                    startDate ? new Date(`${startDate}T00:00:00`) : null
                  }
                  onChange={(dates) => {
                    const [start, end] = dates;
                    setStartDate(start ? format(start, "yyyy-MM-dd") : "");
                    setReturnDate(end ? format(end, "yyyy-MM-dd") : "");
                  }}
                  startDate={
                    startDate ? new Date(`${startDate}T00:00:00`) : null
                  }
                  endDate={
                    returnDate ? new Date(`${returnDate}T00:00:00`) : null
                  }
                  selectsRange
                  minDate={new Date(`${today}T00:00:00`)}
                  placeholderText="Select start and return dates"
                  className="pd-date-input"
                />
              </div>

              <div className="pd-presets" aria-label="Quick rental durations">
                {durationPresets.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    aria-pressed={days === preset && Boolean(startDate)}
                    onClick={() => applyPresetDays(preset)}
                    className={`pd-preset-btn ${days === preset && startDate ? "is-active" : ""}`}
                  >
                    {preset} {preset === 1 ? "day" : "days"}
                  </button>
                ))}
              </div>
            </div>

            {days > 0 && (
              <div className="pd-calc">
                <div className="pd-calc-row">
                  <span>
                    ₱{pricePerDay.toLocaleString("en-PH")} × {days}{" "}
                    {days === 1 ? "day" : "days"}
                  </span>
                  <span>₱{total.toLocaleString("en-PH")}</span>
                </div>
                <div className="pd-calc-total">
                  <span>Estimated total</span>
                  <span>₱{total.toLocaleString("en-PH")}</span>
                </div>
                {days < minDays && (
                  <p className="mt-1 text-xs font-semibold text-amber-700">
                    Minimum rental is {minDays} {minDays === 1 ? "day" : "days"}.
                  </p>
                )}
              </div>
            )}

            <div>
              <button
                type="button"
                onClick={handleReserve}
                disabled={!canReserve}
                className={`pd-reserve-btn ${canReserve ? "is-ready" : ""}`}
              >
                <Calendar size={16} aria-hidden="true" />
                <span>Reserve this item</span>
                <ArrowRight size={16} aria-hidden="true" />
              </button>
              <p aria-live="polite" className="pd-reserve-hint">
                {product.availability !== "available"
                  ? "Reservations are currently closed for this item."
                  : !startDate
                    ? "Pick dates or tap a duration above to see your total."
                    : !returnDate
                      ? "Choose a return date to continue."
                      : returnDate <= startDate
                        ? "Choose a return date after pickup."
                        : days > maxDays
                          ? `Maximum rental duration is ${maxDays} days.`
                          : "You will review booking details before confirming."}
              </p>
            </div>

            {/* Clean Supplier Strip */}
            <div className="pd-supplier-strip">
              <div className="pd-supplier-info">
                {product.supplier_avatar ? (
                  <img
                    src={
                      product.supplier_avatar.startsWith("http")
                        ? product.supplier_avatar
                        : apiAssetUrl(product.supplier_avatar)
                    }
                    alt={supplierName}
                    className="pd-supplier-ava"
                  />
                ) : (
                  <span className="pd-supplier-initial" aria-hidden="true">
                    {supplierName.charAt(0).toUpperCase()}
                  </span>
                )}
                <div className="min-w-0">
                  <div className="pd-supplier-name">
                    <span>{supplierName}</span>
                    {product.supplier_badge && (
                      <span className="pd-pill pd-pill--blue !py-0.5 !text-[10px]">
                        {product.supplier_badge}
                      </span>
                    )}
                  </div>
                  <p className="pd-supplier-loc">{barangayText}</p>
                </div>
              </div>

              <div className="pd-supplier-btns">
                <Link
                  to={`/browse?category=${encodeURIComponent(product.category)}`}
                  className="pd-sub-btn"
                >
                  More items
                </Link>
                <button
                  type="button"
                  onClick={() => setShowMessageModal(true)}
                  className="pd-sub-btn is-dark"
                >
                  <MessageSquare size={13} aria-hidden="true" />
                  Message
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* ══ TABBED DETAILS WORKSPACE ════════════════════════════ */}
        <section className="pd-details-section" aria-label="Listing details">
          <div className="pd-tabs" role="tablist" aria-label="Item information">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "overview"}
              onClick={() => setActiveTab("overview")}
              className={`pd-tab ${activeTab === "overview" ? "is-active" : ""}`}
            >
              Overview &amp; Specs
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "map"}
              onClick={() => setActiveTab("map")}
              className={`pd-tab ${activeTab === "map" ? "is-active" : ""}`}
            >
              Pickup Map
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "reviews"}
              onClick={() => setActiveTab("reviews")}
              className={`pd-tab ${activeTab === "reviews" ? "is-active" : ""}`}
            >
              Reviews ({reviewCount})
            </button>
          </div>

          {/* TAB 1: OVERVIEW & SPECS */}
          {activeTab === "overview" && (
            <div className="pd-tab-card" role="tabpanel">
              <h2 className="pd-card-heading">About this rental</h2>
              <p className="pd-desc">
                {product.description || "No description provided by supplier."}
              </p>

              <div className="pd-facts-grid">
                <div className="pd-fact-tile">
                  <small>Duration</small>
                  <strong>
                    {minDays}–{maxDays} days
                  </strong>
                </div>
                <div className="pd-fact-tile">
                  <small>Pickup area</small>
                  <strong>{product.barangay || "Roxas"}</strong>
                </div>
                <div className="pd-fact-tile">
                  <small>Category</small>
                  <strong>{product.category}</strong>
                </div>
                <div className="pd-fact-tile">
                  <small>Arrangement</small>
                  <strong>Direct supplier chat</strong>
                </div>
              </div>

              {parsedSpecs.length > 0 && (
                <div className="pd-specs-wrap">
                  <h3 className="pd-sub-heading">Specifications</h3>
                  <dl className="pd-specs-grid">
                    {parsedSpecs.map((spec, i) => (
                      <div key={i} className="pd-spec-item">
                        <dt>{spec.label || spec.name}</dt>
                        <dd>{spec.value}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: PICKUP MAP */}
          {activeTab === "map" && (
            <div className="pd-tab-card" role="tabpanel">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="pd-card-heading !mb-0.5">
                    Pickup &amp; lister location
                  </h2>
                  <p className="text-xs text-[#5c687e]">
                    {product.barangay
                      ? formatRoxasAddress(
                          product.barangay,
                          product.supplier_address || product.location,
                        )
                      : product.location || "Roxas, Oriental Mindoro"}
                  </p>
                </div>
                <Link
                  to={`/map?product=${encodeURIComponent(product.id)}`}
                  className="pd-sub-btn"
                >
                  Open interactive map <ArrowRight size={13} aria-hidden="true" />
                </Link>
              </div>

              {distance ? (
                <div className="mb-4 flex items-center justify-between rounded-xl border border-blue-200/80 bg-blue-50/70 px-3.5 py-2.5 text-xs text-[#1e3a8a]">
                  <span className="flex items-center gap-1.5 font-semibold">
                    <Navigation size={14} aria-hidden="true" /> Distance from
                    your location
                  </span>
                  <span className="rounded-full bg-white px-2.5 py-0.5 font-extrabold text-[#101b30] shadow-xs">
                    {distance}
                  </span>
                </div>
              ) : (
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
                  <span className="flex items-center gap-1.5">
                    <Navigation size={14} className="text-slate-400" /> Check
                    how far this pickup spot is from you
                  </span>
                  <button
                    type="button"
                    onClick={() => requestCustomerLocation(false)}
                    disabled={detecting}
                    className="font-bold text-[#233f91] hover:underline"
                  >
                    {detecting ? "Detecting…" : "Calculate distance"}
                  </button>
                </div>
              )}

              {isWithinRoxas(product.latitude, product.longitude) ? (
                <div className="overflow-hidden rounded-2xl border border-slate-200/90">
                  <div className="h-64 w-full">
                    <MapContainer
                      center={[product.latitude, product.longitude]}
                      zoom={15}
                      minZoom={12}
                      maxZoom={18}
                      maxBounds={ROXAS_BOUNDS}
                      maxBoundsViscosity={1.0}
                      scrollWheelZoom={false}
                      style={{ height: "100%", width: "100%", zIndex: 1 }}
                    >
                      <RoxasBasemap />
                      <Marker position={[product.latitude, product.longitude]}>
                        <Popup>
                          <div className="p-1 font-sans text-xs">
                            <p className="font-bold text-gray-900">
                              {product.title}
                            </p>
                            <p className="mt-0.5 text-gray-600">
                              {barangayText}
                            </p>
                          </div>
                        </Popup>
                      </Marker>
                    </MapContainer>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-white px-3.5 py-2.5 text-xs text-[#5c687e]">
                    <span className="flex items-center gap-1.5">
                      <Check size={14} className="text-emerald-600" />
                      Exact meetup details are shared once your booking is
                      approved.
                    </span>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-2 rounded-xl bg-slate-50 p-4 text-xs text-slate-600">
                  <Clock size={16} className="shrink-0 text-slate-400" />
                  Exact pickup pinpoint is shared with you once the supplier
                  approves the booking.
                </div>
              )}
            </div>
          )}

          {/* TAB 3: RATINGS & REVIEWS */}
          {activeTab === "reviews" && (
            <div className="pd-tab-card" role="tabpanel">
              <div className="pd-review-summary">
                <div className="flex items-center gap-3.5">
                  <span className="pd-review-score">
                    {rating.toFixed(1)}
                  </span>
                  <div>
                    <Stars rating={rating} size="md" />
                    <p className="mt-1 text-xs text-[#5c687e]">
                      {reviewCount} verified{" "}
                      {reviewCount === 1 ? "review" : "reviews"} · Renters only
                    </p>
                  </div>
                </div>

                {user && user.role === "customer" && (
                  <button
                    type="button"
                    onClick={() => setShowReviewModal(true)}
                    className="pd-sub-btn is-dark"
                  >
                    Write a review
                  </button>
                )}
              </div>

              {!product.reviews || product.reviews.length === 0 ? (
                <div className="mt-4 rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-8 text-center">
                  <p className="text-sm font-bold text-[#101b30]">
                    No reviews yet for this rental
                  </p>
                  <p className="mt-1 text-xs text-[#5c687e]">
                    Verified renters can share feedback after completing their
                    booking.
                  </p>
                </div>
              ) : (
                <div className="mt-4 grid gap-3">
                  {product.reviews.map((review) => (
                    <article
                      key={review.id}
                      className="rounded-2xl border border-slate-200/70 bg-slate-50/40 p-4"
                    >
                      <div className="mb-2 flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          {review.avatar ? (
                            <img
                              src={
                                review.avatar.startsWith("http")
                                  ? review.avatar
                                  : apiAssetUrl(review.avatar)
                              }
                              className="h-9 w-9 shrink-0 rounded-full object-cover"
                              alt={review.name}
                            />
                          ) : (
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#14263f] text-xs font-bold text-white">
                              {review.name?.charAt(0)?.toUpperCase() || "R"}
                            </div>
                          )}
                          <div>
                            <div className="text-sm font-bold text-[#101b30]">
                              {review.name}
                            </div>
                            <Stars rating={review.rating} />
                          </div>
                        </div>
                        <span className="text-xs text-slate-400">
                          {new Date(review.date).toLocaleDateString("en-PH", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })}
                        </span>
                      </div>
                      <p className="mb-3 text-sm leading-relaxed text-slate-600">
                        {review.text}
                      </p>
                      {review.image_url && (
                        <div className="mb-3">
                          <img
                            src={apiAssetUrl(review.image_url)}
                            alt="Review attachment"
                            className="h-28 w-auto cursor-pointer rounded-xl border border-slate-200 object-cover transition hover:opacity-90"
                            onClick={() =>
                              window.open(
                                apiAssetUrl(review.image_url),
                                "_blank",
                              )
                            }
                          />
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          setHelpfulVotes((v) => ({
                            ...v,
                            [review.id]: (v[review.id] ?? 0) + 1,
                          }))
                        }
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-[#101b30]"
                      >
                        <ThumbsUp size={13} aria-hidden="true" />
                        Helpful · {helpfulVotes[review.id] ?? 0}
                      </button>
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>

        {/* ── RELATED RENTALS ── */}
        {related.length > 0 && (
          <section className="pd-related" aria-label="Related rentals">
            <div className="mb-4 flex items-end justify-between gap-3">
              <div>
                <span className="pd-eyebrow">You might also need</span>
                <h2 className="pd-section-title">
                  More {product.category.toLowerCase()} in Roxas
                </h2>
              </div>
              <Link
                to={`/browse?category=${encodeURIComponent(product.category)}`}
                className="text-xs font-bold text-[#233f91] hover:underline"
              >
                View all &rarr;
              </Link>
            </div>

            <div className="pd-related-grid">
              {related.map((rel) => {
                const img = rel.primary_image
                  ? rel.primary_image.startsWith("http")
                    ? rel.primary_image
                    : apiAssetUrl(rel.primary_image)
                  : "/placeholder.svg";
                return (
                  <Link
                    key={rel.id}
                    to={`/product/${rel.id}`}
                    className="pd-rel-card"
                  >
                    <div className="pd-rel-photo">
                      <img
                        src={img}
                        alt={rel.title}
                        loading="lazy"
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = "/placeholder.svg";
                        }}
                      />
                      <div className="absolute left-2.5 top-2.5">
                        <StatusBadge status={rel.availability || "available"} />
                      </div>
                    </div>
                    <div className="pd-rel-body">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-[#966200]">
                          {rel.category}
                        </span>
                        <span className="inline-flex items-center gap-1 font-bold text-[#101b30]">
                          <Star
                            size={12}
                            fill={Number(rel.avg_rating) > 0 ? "currentColor" : "none"}
                            className="text-amber-500"
                          />
                          {Number(rel.avg_rating) > 0
                            ? Number(rel.avg_rating).toFixed(1)
                            : "New"}
                        </span>
                      </div>
                      <h3 className="pd-rel-title">{rel.title}</h3>
                      <div className="pd-rel-foot">
                        <p className="pd-rel-price">
                          <strong>
                            ₱{Number(rel.price_per_day || 0).toLocaleString("en-PH")}
                          </strong>
                          <span>/day</span>
                        </p>
                        <span className="pd-rel-view">
                          View <ArrowRight size={13} aria-hidden="true" />
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}
      </div>

      {/* ══ STICKY DARK-NAVY MOBILE BOTTOM RESERVE BAR ══════════ */}
      <div className="pd-mobile-bar" role="region" aria-label="Quick reserve bar">
        <div className="min-w-0">
          <div className="pd-mob-price">
            ₱{pricePerDay.toLocaleString("en-PH")} <span>/ day</span>
          </div>
          <div className="pd-mob-sub">
            {days > 0
              ? `${days} ${days === 1 ? "day" : "days"} · ₱${total.toLocaleString("en-PH")} est. total`
              : `Min ${minDays} ${minDays === 1 ? "day" : "days"} · Pick dates`}
          </div>
        </div>
        <button
          type="button"
          disabled={product.availability !== "available"}
          onClick={handleMobileBarAction}
          className="pd-mob-reserve-btn"
        >
          <span>{canReserve ? "Reserve" : "Select dates"}</span>
          <ArrowRight size={15} aria-hidden="true" />
        </button>
      </div>

      {/* ── MESSAGE SUPPLIER MODAL ── */}
      {showMessageModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="flex w-full max-w-md flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 p-4">
              <h2 className="font-bold text-[#101b30]">
                Message {supplierName}
              </h2>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setShowMessageModal(false)}
                className="text-slate-400 hover:text-[#101b30]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex items-center gap-3 border-b border-slate-100 bg-slate-50 p-4">
              <img
                src={images[0]}
                alt=""
                className="h-10 w-10 rounded-lg object-cover"
              />
              <div className="min-w-0">
                <div className="line-clamp-1 text-sm font-bold text-[#101b30]">
                  {product.title}
                </div>
                <div className="text-xs text-slate-500">Regarding this item</div>
              </div>
            </div>
            <div className="p-4">
              <textarea
                value={messageContent}
                onChange={(e) => setMessageContent(e.target.value)}
                placeholder="Hi, I have a question about this item..."
                className="h-32 w-full resize-none rounded-xl border border-slate-200 p-3 text-sm outline-none transition focus:border-[#101b30]"
              />
            </div>
            <div className="flex justify-end gap-2 border-t border-slate-100 p-4">
              <button
                type="button"
                onClick={() => setShowMessageModal(false)}
                className="pd-sub-btn"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSendMessage}
                disabled={!messageContent.trim()}
                className="pd-sub-btn is-dark disabled:opacity-50"
              >
                Send Message <Send size={14} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── REVIEW MODAL ── */}
      {showReviewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="flex w-full max-w-md flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 p-4">
              <h2 className="font-bold text-[#101b30]">Write a Review</h2>
              <button
                type="button"
                aria-label="Close review modal"
                onClick={() => setShowReviewModal(false)}
                className="text-slate-400 hover:text-[#101b30]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={handleReviewSubmit}
              className="flex flex-col gap-4 p-5"
            >
              <div>
                <label className="mb-2 block text-sm font-bold text-slate-700">
                  Rating
                </label>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setReviewRating(i)}
                      className="transition-transform hover:scale-110 focus:outline-none"
                    >
                      <svg
                        className={`h-8 w-8 ${i <= reviewRating ? "text-amber-400" : "text-slate-200"}`}
                        fill="currentColor"
                        viewBox="0 0 20 20"
                      >
                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                      </svg>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-bold text-slate-700">
                  Your Review
                </label>
                <textarea
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Share your experience with this item..."
                  className="h-32 w-full resize-none rounded-xl border border-slate-200 p-3 text-sm outline-none transition focus:border-[#101b30]"
                  required
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-bold text-slate-700">
                  Add a Photo (optional)
                </label>
                <div className="flex items-center gap-3">
                  <label className="flex h-12 w-12 cursor-pointer items-center justify-center rounded-xl border-2 border-dashed border-slate-300 transition hover:border-[#101b30] hover:bg-slate-50">
                    <Image className="h-5 w-5 text-slate-400" />
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => setReviewImage(e.target.files[0])}
                    />
                  </label>
                  {reviewImage && (
                    <div className="max-w-[200px] truncate text-sm text-slate-600">
                      {reviewImage.name}
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowReviewModal(false)}
                  className="pd-sub-btn"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingReview}
                  className="pd-sub-btn is-dark disabled:opacity-50"
                >
                  {submittingReview ? "Submitting..." : "Post Review"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

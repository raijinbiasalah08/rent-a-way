import WorkspacePage from "./WorkspacePage";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import RentalStatusMark, { RentalApprovalIcon } from "./RentalStatusMark";
import { Link } from "react-router-dom";
import { getRentals, updateRentalStatus } from "../api/rentals";
import { createReview } from "../api/reviews";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";
import focusRentalStatus from "../utils/focusRentalStatus";
import ComplaintModal from "./ComplaintModal";
import toast from "react-hot-toast";
import {
  Package,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock,
  MessageSquare,
  Loader2,
  Search,
  X,
} from "lucide-react";

const RENTAL_STATUSES = [
  "all",
  "pending",
  "approved",
  "active",
  "overdue",
  "returned",
  "completed",
  "cancelled",
  "rejected",
];

const formatNumber = new Intl.NumberFormat("en-PH").format;

export default function RentalWorkspace() {
  const { user } = useAuth();
  const { socket } = useSocket();
  const customer = user.role === "customer";
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("all");
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState("");
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [review, setReview] = useState(null);
  const [rating, setRating] = useState("5");
  const [comment, setComment] = useState("");
  const [complaint, setComplaint] = useState(null);
  const query = useRef({ page, status: tab });
  const latestLoad = useRef(0);

  const load = useCallback(async (background = false) => {
    const request = ++latestLoad.current;
    if (!background) {
      setLoading(true);
      setRows([]);
    }
    setError("");
    try {
      const result = await getRentals({ ...query.current, limit: 50 });
      if (request !== latestLoad.current) return;
      setRows(result.data.data || []);
      setHasMore(Boolean(result.data.hasMore));
      if (result.data.summary) setSummary(result.data.summary);
    } catch (e) {
      if (request === latestLoad.current)
        setError(
          e.response?.data?.message ||
            (background
              ? "Unable to refresh rentals"
              : "Unable to load rentals"),
        );
    } finally {
      if (request === latestLoad.current) setLoading(false);
    }
  }, []);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      const matchesTab =
        tab === "all" || (tab === "overdue" ? r.is_overdue : r.status === tab);
      if (!matchesTab) return false;
      if (!q) return true;
      return (
        r.product_title?.toLowerCase().includes(q) ||
        r.customer_name?.toLowerCase().includes(q) ||
        r.supplier_name?.toLowerCase().includes(q) ||
        r.notes?.toLowerCase().includes(q) ||
        String(r.id || "")
          .toLowerCase()
          .includes(q)
      );
    });
  }, [rows, tab, search]);

  useEffect(() => {
    query.current = { page, status: tab };
    load();
    return () => {
      latestLoad.current += 1;
    };
  }, [load, page, tab]);

  useEffect(() => {
    const refresh = () => load(true);
    function onRentalChanged(updated) {
      if (updated?.id && updated.status) {
        setRows((current) =>
          current.map((row) =>
            row.id === updated.id ? { ...row, status: updated.status } : row,
          ),
        );
      }
      refresh();
    }
    socket?.on("rental_status_changed", onRentalChanged);
    socket?.on("connect", refresh);
    return () => {
      socket?.off("rental_status_changed", onRentalChanged);
      socket?.off("connect", refresh);
    };
  }, [load, socket]);

  async function change(event, r, status) {
    focusRentalStatus(event, tab !== "all");
    setBusy(r.id);
    try {
      const { data } = await updateRentalStatus(r.id, status);
      setRows((current) =>
        current.map((row) =>
          row.id === r.id ? { ...row, ...data.data } : row,
        ),
      );
      if (
        data.data.status === "approved" &&
        query.current.status === "pending"
      ) {
        toast.success("Rental approved", {
          icon: <RentalApprovalIcon animated />,
        });
      } else {
        toast.success("Rental updated");
      }
      await load(true);
    } catch (e) {
      toast.error(e.response?.data?.message || "Unable to update rental");
    } finally {
      setBusy("");
    }
  }

  async function submitReview(e) {
    e.preventDefault();
    setBusy(review.id);
    try {
      await createReview({
        rental_id: review.id,
        product_id: review.product_id,
        rating: Number(rating),
        comment,
      });
      setReview(null);
      setComment("");
      toast.success("Review published");
      await load(true);
    } catch (e) {
      toast.error(e.response?.data?.message || "Unable to submit review");
    } finally {
      setBusy("");
    }
  }

  const actions = customer
    ? {
        pending: [["cancelled", "Cancel request"]],
        approved: [["cancelled", "Cancel booking"]],
        active: [["returned", "Mark returned"]],
      }
    : {
        pending: [
          ["approved", "Approve"],
          ["rejected", "Decline"],
        ],
        approved: [
          ["active", "Confirm handover"],
          ["cancelled", "Cancel booking"],
        ],
        active: [["returned", "Record return"]],
        returned: [["completed", "Verify return"]],
      };

  const countFor = (status) => {
    if (!summary) return undefined;
    if (status === "all") return summary.total || 0;
    if (status === "overdue") return rows.filter((r) => r.is_overdue).length;
    return summary[status] || 0;
  };

  const pendingCount = summary?.pending || 0;
  const activeCount = summary?.active || 0;
  const completedCount = summary?.completed || 0;
  const totalCount = summary?.total || 0;

  const metricTiles = [
    {
      value: "all",
      label: customer ? "All rentals" : "All requests",
      count: totalCount,
      tone: "bg-slate-100 text-slate-700",
      icon: CalendarDays,
    },
    {
      value: "pending",
      label: "Pending",
      count: pendingCount,
      tone: "bg-amber-50 text-amber-700",
      icon: Clock,
    },
    {
      value: "active",
      label: "Active",
      count: activeCount,
      tone: "bg-emerald-50 text-emerald-700",
      icon: Package,
    },
    {
      value: "completed",
      label: "Completed",
      count: completedCount,
      tone: "bg-blue-50 text-blue-800",
      icon: CheckCircle2,
    },
  ];

  const selectStatus = (nextStatus) => {
    setPage(1);
    setTab(nextStatus);
  };

  const hasFilters = tab !== "all" || Boolean(search.trim());
  const overviewPath = customer ? "/customer/dashboard" : "/supplier/dashboard";

  return (
    <WorkspacePage
      eyebrow={customer ? "Renter workspace" : "Supplier workspace"}
      title={
        pendingCount > 0 ? (
          <>
            {formatNumber(pendingCount)}{" "}
            {pendingCount === 1 ? "request is" : "requests are"}{" "}
            <em>waiting.</em>
          </>
        ) : customer ? (
          <>
            My rentals <em>&amp; bookings.</em>
          </>
        ) : (
          <>
            Rental requests <em>&amp; handovers.</em>
          </>
        )
      }
      description={
        customer
          ? "Track your requests, pickup dates, and returns across Roxas."
          : "Review incoming booking requests and manage handovers and returns."
      }
      action={
        <Link
          className="daybook-link"
          to={customer ? "/browse" : "/supplier/products"}
        >
          {customer ? "Browse rentals" : "View inventory"}{" "}
          <ArrowRight size={14} aria-hidden="true" />
        </Link>
      }
    >
      {/* Interactive 4-Card KPI Strip (4 cols desktop, 2x2 mobile) */}
      <div
        className="studio-kpi-strip"
        aria-label={customer ? "Your rental summary" : "Rental request summary"}
      >
        {metricTiles.map(({ value, label, count, tone, icon: Icon }) => {
          const active = tab === value;
          return (
            <button
              key={label}
              type="button"
              onClick={() =>
                selectStatus(active && value !== "all" ? "all" : value)
              }
              aria-pressed={active}
              className={`studio-kpi-card studio-kpi-btn ${active ? "is-selected" : ""}`}
            >
              <div className="studio-kpi-head">
                <span className="studio-kpi-label">{label}</span>
                <span className={`studio-kpi-icon ${tone}`}>
                  <Icon size={15} aria-hidden="true" />
                </span>
              </div>
              <div className="studio-kpi-value">
                {summary == null && loading ? "…" : formatNumber(count)}
              </div>
            </button>
          );
        })}
      </div>

      {/* Unified Studio Toolbar: Single-Row Scrollable Status Pills + Search */}
      <div className="admin-toolbar">
        <div className="admin-toolbar-filters">
          <fieldset className="min-w-0">
            <legend className="sr-only">Filter rentals by status</legend>
            <div className="daybook-words">
              {RENTAL_STATUSES.map((status) => {
                const badgeCount = countFor(status);
                return (
                  <button
                    key={status}
                    type="button"
                    aria-pressed={tab === status}
                    onClick={() => selectStatus(status)}
                  >
                    <span className="daybook-chip-label">{status}</span>
                    {badgeCount != null && (
                      <span className="daybook-chip-count tabular-nums">
                        {formatNumber(badgeCount)}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </fieldset>
        </div>

        <div className="admin-toolbar-search">
          <div className="daybook-search min-w-0 flex-1">
            <label htmlFor="workspace-rentals-search" className="sr-only">
              Search rentals
            </label>
            <Search size={17} aria-hidden="true" />
            <input
              id="workspace-rentals-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                customer
                  ? "Search by item, supplier, or booking ID"
                  : "Search by item, renter, or booking ID"
              }
            />
            {search && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearch("")}
              >
                <X size={17} />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Rental Records Surface */}
      <section tabIndex={-1} aria-label="Rentals" className="min-w-0">
        {error && (
          <div
            role="alert"
            className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            <span>{error}</span>
            <button
              type="button"
              onClick={() => load()}
              className="font-bold underline"
            >
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <div
            role="status"
            className="flex min-h-44 items-center justify-center gap-3 rounded-[20px] border border-slate-200/80 bg-white text-sm font-medium text-slate-600 shadow-xs"
          >
            <Loader2 className="h-5 w-5 animate-spin text-[#101b30]" />
            Loading rentals…
          </div>
        ) : filteredRows.length > 0 ? (
          <div className="workspace-surface min-w-0 overflow-hidden">
            <div className="divide-y divide-slate-200/80">
              {filteredRows.map((r) => (
                <article key={r.id} className="min-w-0 p-4 sm:px-5">
                  <div className="grid min-w-0 grid-cols-2 items-start gap-3 lg:grid-cols-[minmax(0,2fr)_minmax(0,1.4fr)_minmax(0,1fr)_7.5rem]">
                    <div className="col-span-2 min-w-0 lg:col-span-1">
                      <Link
                        to={`/product/${r.product_id}`}
                        className="break-words text-base font-bold text-[#101b30] hover:text-[#233f91] sm:text-lg"
                      >
                        {r.product_title}
                      </Link>
                      <p className="mt-0.5 text-sm text-[#5c687e]">
                        {customer ? "Supplier" : "Renter"} ·{" "}
                        {customer ? r.supplier_name : r.customer_name}
                      </p>
                    </div>
                    <div>
                      <p className="mb-1 text-xs font-semibold text-slate-500">
                        Rental period
                      </p>
                      <p className="flex items-center gap-2 text-sm text-slate-800">
                        <CalendarDays
                          size={15}
                          className="hidden shrink-0 text-slate-400 lg:block"
                          aria-hidden="true"
                        />
                        <span className="min-w-0 break-words">
                          {r.start_date} — {r.end_date}
                        </span>
                      </p>
                    </div>
                    <div>
                      <p className="mb-1 text-xs font-semibold text-slate-500">
                        Estimated value
                      </p>
                      <p className="text-sm font-bold tabular-nums text-[#101b30]">
                        ₱{Number(r.total_price || 0).toLocaleString("en-PH")}
                      </p>
                    </div>
                    <span
                      role="status"
                      tabIndex={-1}
                      className={`inline-flex h-fit items-center gap-1 justify-self-start rounded-full px-2.5 py-1 text-xs font-bold capitalize lg:justify-self-end ${r.is_overdue ? "bg-rose-100 text-rose-800" : "bg-blue-50 text-blue-800"}`}
                    >
                      <RentalStatusMark
                        status={r.is_overdue ? "overdue" : r.status}
                      />
                      {r.is_overdue ? "Overdue" : r.status}
                    </span>
                  </div>
                  {r.notes && (
                    <p className="mt-3 whitespace-pre-wrap rounded-xl bg-slate-50 px-3 py-2 text-sm text-slate-600 [overflow-wrap:anywhere]">
                      {r.notes}
                    </p>
                  )}
                  <div className="mt-3.5 flex flex-wrap items-center gap-2 text-sm">
                    {(actions[r.status] || []).map(([status, label]) => (
                      <button
                        key={status}
                        type="button"
                        disabled={busy === r.id}
                        onClick={(event) => change(event, r, status)}
                        className={
                          status === "cancelled" || status === "rejected"
                            ? "daybook-link !border-rose-200 !bg-rose-50 !text-rose-700 hover:!bg-rose-100"
                            : "daybook-primary !min-h-[38px] !px-4 !text-[13px]"
                        }
                      >
                        {label}
                      </button>
                    ))}
                    <Link
                      className="daybook-link"
                      to={`/messages?userId=${customer ? r.supplier_id : r.customer_id}`}
                    >
                      <MessageSquare size={15} aria-hidden="true" />
                      Message
                    </Link>
                    {customer && r.status === "completed" && !r.review_id && (
                      <button
                        type="button"
                        className="daybook-link"
                        onClick={() => setReview(r)}
                      >
                        Write review
                      </button>
                    )}
                    <button
                      type="button"
                      className="ml-auto text-xs font-semibold text-slate-500 underline hover:text-slate-800"
                      onClick={() => setComplaint(r)}
                    >
                      Report issue
                    </button>
                  </div>
                </article>
              ))}
            </div>

            {(hasMore || page > 1) && (
              <nav
                aria-label="Rental pages"
                className="flex items-center justify-between gap-3 border-t border-slate-200/80 p-3 text-sm sm:justify-end sm:gap-4"
              >
                <button
                  type="button"
                  className="daybook-link disabled:opacity-40"
                  disabled={page === 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  Previous
                </button>
                <span role="status" className="shrink-0 text-xs font-semibold text-slate-600">
                  Page {page}
                  {hasMore ? " · More results" : ""}
                </span>
                <button
                  type="button"
                  className="daybook-link disabled:opacity-40"
                  disabled={!hasMore}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </button>
              </nav>
            )}
          </div>
        ) : (
          !error && (
            <div className="daybook-empty">
              <span className="daybook-empty-icon">
                <Package size={22} aria-hidden="true" />
              </span>
              <h2>
                {hasFilters
                  ? "No matching rentals"
                  : customer
                    ? "No rental bookings yet"
                    : "No rental requests yet"}
              </h2>
              <p>
                {hasFilters
                  ? "Try clearing your search or switching to another status filter."
                  : customer
                    ? "Explore equipment, vehicles, and apartments around Roxas to send your first request."
                    : "Customer booking requests will appear here automatically when someone reserves your gear."}
              </p>
              <div className="mt-1 flex flex-wrap justify-center gap-2">
                {hasFilters ? (
                  <button
                    type="button"
                    className="daybook-link"
                    onClick={() => {
                      setSearch("");
                      selectStatus("all");
                    }}
                  >
                    Reset filters
                  </button>
                ) : (
                  <>
                    <Link
                      className="daybook-primary"
                      to={customer ? "/browse" : "/supplier/products"}
                    >
                      {customer ? "Explore equipment" : "View my equipment"}
                      <ArrowRight size={15} aria-hidden="true" />
                    </Link>
                    <Link className="daybook-link" to={overviewPath}>
                      Back to overview
                    </Link>
                  </>
                )}
              </div>
            </div>
          )
        )}
      </section>

      {review && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={submitReview}
            role="dialog"
            aria-modal="true"
            aria-label="Write review"
            className="w-full max-w-md space-y-4 rounded-2xl bg-white p-6 shadow-2xl"
          >
            <h2 className="text-xl font-bold text-[#101b30]">
              Review {review.product_title}
            </h2>
            <label className="block text-sm font-semibold text-slate-700">
              Rating
              <select
                className="input mt-1"
                value={rating}
                onChange={(e) => setRating(e.target.value)}
              >
                {[5, 4, 3, 2, 1].map((n) => (
                  <option key={n} value={n}>
                    {n} stars
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm font-semibold text-slate-700">
              Your experience
              <textarea
                className="input mt-1"
                maxLength={5000}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
              />
            </label>
            <div className="flex items-center gap-2 pt-1">
              <button disabled={!!busy} className="daybook-primary">
                Publish review
              </button>
              <button
                type="button"
                onClick={() => setReview(null)}
                className="daybook-link"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}
      {complaint && (
        <ComplaintModal
          reportedId={customer ? complaint.supplier_id : complaint.customer_id}
          reportedName={
            customer ? complaint.supplier_name : complaint.customer_name
          }
          onClose={() => setComplaint(null)}
        />
      )}
    </WorkspacePage>
  );
}

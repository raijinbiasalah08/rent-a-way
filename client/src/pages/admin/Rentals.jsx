import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock,
  Package,
} from "lucide-react";
import usePagedList from "../../hooks/usePagedList";
import useAdminSummary from "../../hooks/useAdminSummary";
import AdminRecords, {
  AdminAvatar,
  AdminChips,
  AdminHeadline,
  AdminState,
  RENTAL_TONES,
  adminDate,
} from "../../components/AdminRecords";

const DAY = 24 * 60 * 60 * 1000;
const formatNumber = new Intl.NumberFormat("en-PH").format;

function rentalDays(start, end) {
  const days = Math.round((new Date(end) - new Date(start)) / DAY) + 1;
  return Number.isFinite(days) && days > 0 ? days : null;
}

export function rentalEntry(r) {
  const days = rentalDays(r.start_date, r.end_date);
  return {
    media: <AdminAvatar name={r.customer_name} />,
    title: r.product_id ? (
      <Link to={`/product/${r.product_id}`}>
        {r.product_title || "Equipment rental"}
      </Link>
    ) : (
      r.product_title || "Equipment rental"
    ),
    sub: `${r.customer_name || "Renter"} from ${r.supplier_name || "supplier"}`,
    meta: (
      <>
        <strong>
          ₱{Number(r.total_price || 0).toLocaleString("en-PH")}
        </strong>
        {days && ` for ${days} ${days === 1 ? "day" : "days"}`}
        <br />
        {adminDate(r.start_date)} – {adminDate(r.end_date)}
      </>
    ),
    state: (
      <AdminState tone={RENTAL_TONES[r.status]}>{r.status}</AdminState>
    ),
    actions: (
      <span
        title={`Booking ${r.id}`}
        className="text-[13px] tabular-nums text-slate-500"
      >
        #{String(r.id).slice(0, 8).toUpperCase()}
      </span>
    ),
  };
}

function headline(counts) {
  if (counts?.total == null) return {};
  if (!counts.total)
    return { lead: "Bookings & requests", accent: "ready to track." };
  const pending = counts.pending || 0;
  if (pending)
    return {
      lead: `${pending} ${pending === 1 ? "request is" : "requests are"}`,
      accent: "waiting.",
    };
  return {
    lead: `${counts.total} ${counts.total === 1 ? "rental" : "rentals"},`,
    accent: "none waiting.",
  };
}

export default function Rentals() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const list = usePagedList("/admin/rentals", { search, status: statusFilter });
  const { counts } = useAdminSummary("rentals");

  const metricTiles = [
    {
      value: "",
      label: "All rentals",
      count: counts?.total ?? 0,
      tone: "bg-slate-100 text-slate-700",
      icon: CalendarDays,
    },
    {
      value: "pending",
      label: "Pending",
      count: counts?.pending ?? 0,
      tone: "bg-amber-50 text-amber-700",
      icon: Clock,
    },
    {
      value: "active",
      label: "Active",
      count: counts?.active ?? 0,
      tone: "bg-emerald-50 text-emerald-700",
      icon: Package,
    },
    {
      value: "completed",
      label: "Completed",
      count: counts?.completed ?? 0,
      tone: "bg-blue-50 text-blue-800",
      icon: CheckCircle2,
    },
  ];

  return (
    <AdminRecords
      title={<AdminHeadline page="Rentals" {...headline(counts)} />}
      headerAction={
        <Link to="/admin/products" className="daybook-link">
          Review listings <ArrowRight size={14} aria-hidden="true" />
        </Link>
      }
      summary={
        <div className="studio-kpi-strip" aria-label="Rental status overview">
          {metricTiles.map(({ value, label, count, tone, icon: Icon }) => {
            const active = statusFilter === value;
            return (
              <button
                key={label}
                type="button"
                onClick={() =>
                  setStatusFilter((prev) => (prev === value ? "" : value))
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
                  {counts == null ? "…" : formatNumber(count)}
                </div>
              </button>
            );
          })}
        </div>
      }
      noun="rentals"
      list={list}
      entry={rentalEntry}
      search={search}
      setSearch={setSearch}
      searchLabel="Search product, customer, or supplier"
      emptyIcon={CalendarDays}
      emptyTitle="No rental bookings yet"
      emptyDescription="Rental requests will appear here automatically as renters reserve items from local suppliers."
      emptyAction={
        <div className="mt-1 flex flex-wrap justify-center gap-2">
          <Link to="/admin/products" className="daybook-primary">
            Review listings <ArrowRight size={14} aria-hidden="true" />
          </Link>
          <Link to="/admin/dashboard" className="daybook-link">
            Back to overview
          </Link>
        </div>
      }
      filtered={Boolean(search || statusFilter)}
      onReset={() => {
        setSearch("");
        setStatusFilter("");
      }}
      filters={
        <AdminChips
          label="Rental status"
          value={statusFilter}
          onChange={setStatusFilter}
          options={[
            { value: "", label: "All", count: counts?.total },
            ...Object.keys(RENTAL_TONES)
              .filter((status) => status !== "rejected")
              .map((status) => ({
                value: status,
                label: status,
                count: counts && (counts[status] || 0),
              })),
          ]}
        />
      }
    />
  );
}

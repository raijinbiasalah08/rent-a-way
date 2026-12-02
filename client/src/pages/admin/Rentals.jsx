import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Package,
} from "lucide-react";
import usePagedList from "../../hooks/usePagedList";
import useAdminSummary from "../../hooks/useAdminSummary";
import AdminRecords, {
  AdminBadge,
  AdminChips,
  AdminStats,
  adminActionClass,
  adminDate,
} from "../../components/AdminRecords";

const STATUS_STYLES = {
  pending: "bg-amber-50 text-amber-800",
  approved: "bg-blue-50 text-blue-700",
  active: "bg-emerald-50 text-emerald-700",
  completed: "bg-slate-100 text-slate-600",
  returned: "bg-violet-50 text-violet-700",
  cancelled: "bg-red-50 text-red-700",
  declined: "bg-red-50 text-red-700",
};
const DAY = 24 * 60 * 60 * 1000;
function rentalDays(start, end) {
  const days = Math.round((new Date(end) - new Date(start)) / DAY) + 1;
  return Number.isFinite(days) && days > 0 ? days : null;
}

export default function Rentals() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const list = usePagedList("/admin/rentals", { search, status: statusFilter });
  const { counts } = useAdminSummary("rentals");
  const count = (key) => counts && (counts[key] || 0);

  const columns = [
    {
      key: "product",
      label: "Rental",
      render: (r) => (
        <span className="flex min-w-0 items-center gap-3">
          <span className="hidden h-9 w-9 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-600 lg:grid">
            <Package size={16} aria-hidden="true" />
          </span>
          <span className="min-w-0">
            <span className="block font-semibold text-slate-900">
              {r.product_title || r.title || "Equipment rental"}
            </span>
            <span
              title={`Booking ${r.id}`}
              className="block text-xs font-normal text-slate-500"
            >
              Booking #{String(r.id).slice(0, 8).toUpperCase()}
            </span>
          </span>
        </span>
      ),
    },
    {
      key: "people",
      label: "Customer → supplier",
      wide: true,
      render: (r) => (
        <span className="inline-flex flex-wrap items-center gap-1.5">
          <span className="font-medium text-slate-800">
            {r.customer_name || "—"}
          </span>
          <ArrowRight size={12} className="text-slate-400" aria-label="rents from" />
          <span>{r.supplier_name || "—"}</span>
        </span>
      ),
    },
    {
      key: "dates",
      label: "Rental period",
      wide: true,
      render: (r) => {
        const days = rentalDays(r.start_date, r.end_date);
        return (
          <span className="block whitespace-nowrap">
            {adminDate(r.start_date)} – {adminDate(r.end_date)}
            {days && (
              <span className="block text-xs text-slate-500">
                {days} {days === 1 ? "day" : "days"}
              </span>
            )}
          </span>
        );
      },
    },
    {
      key: "total",
      label: "Total",
      align: "right",
      render: (r) => (
        <span className="whitespace-nowrap font-bold tabular-nums text-slate-900">
          ₱{Number(r.total_price || 0).toLocaleString("en-PH")}
        </span>
      ),
    },
    {
      key: "status",
      label: "Status",
      render: (r) => (
        <AdminBadge className={STATUS_STYLES[r.status]}>{r.status}</AdminBadge>
      ),
    },
  ];
  return (
    <AdminRecords
      title="Rentals"
      description="Track rental bookings, dates, and status."
      noun="rentals"
      list={list}
      columns={columns}
      search={search}
      setSearch={setSearch}
      searchLabel="Search product, customer, or supplier"
      emptyDescription="Rental requests will appear here when renters make a booking."
      emptyAction={
        <Link to="/admin/products" className={adminActionClass}>
          Review listings
        </Link>
      }
      filtered={Boolean(search || statusFilter)}
      onReset={() => {
        setSearch("");
        setStatusFilter("");
      }}
      stats={
        <AdminStats
          items={[
            { label: "All bookings", value: counts?.total, icon: CalendarDays },
            {
              label: "Pending requests",
              value: count("pending"),
              icon: Clock3,
              tone: "text-amber-600",
            },
            {
              label: "Active now",
              value: count("active"),
              icon: Package,
              tone: "text-emerald-600",
            },
            {
              label: "Completed",
              value: count("completed"),
              icon: CheckCircle2,
              tone: "text-slate-600",
            },
          ]}
        />
      }
      filters={
        <AdminChips
          label="Rental status"
          value={statusFilter}
          onChange={setStatusFilter}
          options={[
            { value: "", label: "All", count: counts?.total },
            ...Object.keys(STATUS_STYLES).map((status) => ({
              value: status,
              label: status,
              count: count(status),
            })),
          ]}
        />
      }
    />
  );
}

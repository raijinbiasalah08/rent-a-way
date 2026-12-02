import { useState } from "react";
import { Link } from "react-router-dom";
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
  if (!counts.total) return { lead: "No rentals", accent: "yet." };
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

  return (
    <AdminRecords
      title={<AdminHeadline page="Rentals" {...headline(counts)} />}
      noun="rentals"
      list={list}
      entry={rentalEntry}
      search={search}
      setSearch={setSearch}
      searchLabel="Search product, customer, or supplier"
      emptyDescription="Rental requests will appear here when renters make a booking."
      emptyAction={
        <Link to="/admin/products" className="daybook-link">
          Review listings
        </Link>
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

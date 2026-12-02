import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { toggleProduct } from "../../api/admin";
import { apiAssetUrl } from "../../config";
import toast from "react-hot-toast";
import usePagedList from "../../hooks/usePagedList";
import useAdminSummary from "../../hooks/useAdminSummary";
import AdminRecords, {
  AdminChips,
  AdminHeadline,
  AdminState,
  adminDate,
} from "../../components/AdminRecords";
import AdminDialog from "../../components/AdminDialog";

export default function Products() {
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const [statusFilter, setStatusFilter] = useState("");
  const list = usePagedList("/admin/products", { search, status: statusFilter });
  const summary = useAdminSummary("products");
  const counts = summary.counts;
  const refresh = () => {
    list.reload();
    summary.reload();
  };

  const handleToggle = async () => {
    if (savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    try {
      await toggleProduct(selected.id);
      toast.success(
        selected.is_active ? "Listing hidden" : "Listing is live",
      );
      setSelected(null);
      refresh();
    } catch (err) {
      toast.error(
        err.response?.data?.message ||
          "Could not update this listing. Try again.",
      );
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };
  const entry = (p) => ({
    media: (
      <img
        src={p.primary_image ? apiAssetUrl(p.primary_image) : "/placeholder.svg"}
        alt=""
        loading="lazy"
        className="daybook-media"
        onError={(e) => {
          e.currentTarget.onerror = null;
          e.currentTarget.src = "/placeholder.svg";
        }}
      />
    ),
    title: <Link to={`/product/${p.id}`}>{p.title}</Link>,
    sub: p.supplier_name || "—",
    meta: (
      <>
        <strong>
          ₱{Number(p.price_per_day || 0).toLocaleString("en-PH")}
        </strong>{" "}
        per day
        <br />
        {p.category || "Uncategorised"}, added {adminDate(p.created_at)}
      </>
    ),
    state: (
      <AdminState tone={p.is_active ? "green" : "grey"}>
        {p.is_active ? "Live" : "Hidden"}
      </AdminState>
    ),
    actions: (
      <button
        type="button"
        className="daybook-link"
        onClick={() => setSelected(p)}
      >
        {p.is_active ? "Hide" : "Make live"}
        <span className="sr-only"> {p.title}</span>
      </button>
    ),
  });
  const hidden = counts?.inactive || 0;
  const headline =
    counts?.total == null
      ? {}
      : counts.total
        ? {
            lead: `${counts.total} ${counts.total === 1 ? "listing" : "listings"},`,
            accent: hidden ? `${hidden} hidden.` : "all live.",
          }
        : { lead: "No listings", accent: "yet." };
  return (
    <AdminRecords
      title={<AdminHeadline page="Listings" {...headline} />}
      noun="listings"
      list={list}
      entry={entry}
      search={search}
      setSearch={setSearch}
      searchLabel="Search by listing or supplier"
      filtered={Boolean(search || statusFilter)}
      onReset={() => {
        setSearch("");
        setStatusFilter("");
      }}
      emptyDescription="Listings appear here once suppliers publish equipment."
      filters={
        <AdminChips
          label="Listing visibility"
          value={statusFilter}
          onChange={setStatusFilter}
          options={[
            { value: "", label: "All", count: counts?.total },
            {
              value: "active",
              label: "Live",
              count: counts && (counts.active || 0),
            },
            { value: "inactive", label: "Hidden", count: counts && hidden },
          ]}
        />
      }
    >
      {selected && (
        <AdminDialog
          title={
            selected.is_active
              ? "Hide this listing?"
              : "Make this listing live?"
          }
          busy={saving}
          onClose={() => setSelected(null)}
        >
          <p className="break-words text-sm leading-relaxed text-slate-600">
            <strong>{selected.title}</strong>
            {selected.is_active
              ? " will be hidden from rental searches. You can activate it again later."
              : " will be visible in rental searches."}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <button
              onClick={handleToggle}
              disabled={saving}
              className="btn-primary flex-1"
            >
              {saving ? "Saving…" : "Confirm"}
            </button>
            <button
              disabled={saving}
              onClick={() => setSelected(null)}
              className="btn-secondary flex-1"
            >
              Cancel
            </button>
          </div>
        </AdminDialog>
      )}
    </AdminRecords>
  );
}

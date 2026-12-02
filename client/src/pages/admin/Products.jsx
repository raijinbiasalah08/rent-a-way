import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Package, Eye, EyeOff, Store } from "lucide-react";
import { toggleProduct } from "../../api/admin";
import { apiAssetUrl } from "../../config";
import toast from "react-hot-toast";
import usePagedList from "../../hooks/usePagedList";
import useAdminSummary from "../../hooks/useAdminSummary";
import AdminRecords, {
  AdminBadge,
  AdminChips,
  AdminStats,
  AdminStatus,
  adminActionClass,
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
  const columns = [
    {
      key: "product",
      label: "Product",
      render: (p) => (
        <Link
          to={`/product/${p.id}`}
          className="flex min-w-0 items-center gap-3 font-semibold text-[#1e3a8a] hover:underline"
        >
          <img
            src={
              p.primary_image
                ? apiAssetUrl(p.primary_image)
                : "/placeholder.svg"
            }
            alt=""
            className="h-10 w-10 shrink-0 rounded-lg bg-slate-100 object-cover"
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = "/placeholder.svg";
            }}
          />
          <span className="min-w-0 break-words [overflow-wrap:anywhere]">
            {p.title}
          </span>
        </Link>
      ),
    },
    {
      key: "supplier",
      label: "Supplier",
      render: (p) => (
        <span className="inline-flex items-center gap-1.5">
          <Store size={14} className="shrink-0 text-slate-400" aria-hidden="true" />
          {p.supplier_name || "—"}
        </span>
      ),
    },
    {
      key: "category",
      label: "Category",
      render: (p) => (
        <AdminBadge className="bg-violet-50 text-violet-700">
          {p.category || "Uncategorised"}
        </AdminBadge>
      ),
    },
    {
      key: "price",
      label: "Daily rate",
      render: (p) => (
        <span className="font-bold text-slate-900">
          ₱{Number(p.price_per_day || 0).toLocaleString("en-PH")}
          <span className="text-xs font-normal text-slate-500"> / day</span>
        </span>
      ),
    },
    {
      key: "status",
      label: "Status",
      render: (p) => (
        <AdminStatus active={p.is_active}>
          {p.is_active ? "Live" : "Hidden"}
        </AdminStatus>
      ),
    },
    {
      key: "actions",
      label: "Actions",
      align: "right",
      wide: true,
      render: (p) => (
        <button
          onClick={() => setSelected(p)}
          className={`${adminActionClass} ${p.is_active ? "hover:border-red-200 hover:bg-red-50 hover:text-red-700" : "border-emerald-200 text-emerald-800 hover:bg-emerald-50"}`}
        >
          {p.is_active ? (
            <EyeOff size={14} aria-hidden="true" />
          ) : (
            <Eye size={14} aria-hidden="true" />
          )}
          {p.is_active ? "Hide" : "Make live"}
        </button>
      ),
    },
  ];
  return (
    <AdminRecords
      title="Listings"
      description="Review supplier listings, daily rates, and marketplace visibility."
      noun="listings"
      list={list}
      columns={columns}
      search={search}
      setSearch={setSearch}
      searchLabel="Search by listing or supplier"
      filtered={Boolean(search || statusFilter)}
      onReset={() => {
        setSearch("");
        setStatusFilter("");
      }}
      emptyDescription="Listings appear here once suppliers publish equipment."
      stats={
        <AdminStats
          items={[
            { label: "All listings", value: counts?.total, icon: Package },
            { label: "Live", value: counts && (counts.active || 0), icon: Eye, tone: "text-emerald-600" },
            { label: "Hidden", value: counts && (counts.inactive || 0), icon: EyeOff, tone: "text-slate-500" },
          ]}
        />
      }
      filters={
        <AdminChips
          label="Listing visibility"
          value={statusFilter}
          onChange={setStatusFilter}
          options={[
            { value: "", label: "All", count: counts?.total },
            { value: "active", label: "Live", count: counts && (counts.active || 0) },
            { value: "inactive", label: "Hidden", count: counts && (counts.inactive || 0) },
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

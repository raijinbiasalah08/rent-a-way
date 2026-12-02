import { useRef, useState } from "react";
import { updateComplaint } from "../../api/admin";
import toast from "react-hot-toast";
import { Flag, CircleDot, Search as SearchIcon, CheckCircle2 } from "lucide-react";
import usePagedList from "../../hooks/usePagedList";
import useAdminSummary from "../../hooks/useAdminSummary";
import AdminDialog from "../../components/AdminDialog";
import AdminRecords, {
  AdminAvatar,
  AdminBadge,
  AdminChips,
  AdminStats,
  adminActionClass,
  adminDate,
} from "../../components/AdminRecords";

const STATUS_STYLES = {
  open: "bg-red-100 text-red-700",
  investigating: "bg-yellow-100 text-yellow-700",
  resolved: "bg-green-100 text-green-700",
  dismissed: "bg-gray-100 text-gray-500",
};

export default function Complaints() {
  const [filter, setFilter] = useState("");
  const [selected, setSelected] = useState(null);
  const [updating, setUpdating] = useState(false);

  const list = usePagedList("/admin/complaints", { status: filter });
  const summary = useAdminSummary("complaints");
  const counts = summary.counts;
  const count = (key) => counts && (counts[key] || 0);
  const refresh = () => {
    list.reload();
    summary.reload();
  };
  const updatingRef = useRef(false);

  const handleUpdateStatus = async (id, status) => {
    if (updatingRef.current) return;
    updatingRef.current = true;
    setUpdating(true);
    try {
      await updateComplaint(id, { status });
      toast.success(`Complaint marked as ${status}`);
      setSelected(null);
      refresh();
    } catch {
      toast.error("Failed to update complaint");
    } finally {
      updatingRef.current = false;
      setUpdating(false);
    }
  };

  const statuses = Object.keys(STATUS_STYLES);
  const columns = [
    {
      key: "subject",
      label: "Complaint",
      render: (complaint) => (
        <span className="block min-w-0">
          <span className="block font-semibold text-slate-900">
            {complaint.subject}
          </span>
          <span className="mt-0.5 line-clamp-1 text-xs font-normal text-slate-500">
            {complaint.details || "No details provided."}
          </span>
        </span>
      ),
    },
    {
      key: "reporter",
      label: "Reporter",
      render: (c) => (
        <span className="flex items-center gap-2">
          <AdminAvatar name={c.reporter_name} />
          {c.reporter_name || "—"}
        </span>
      ),
    },
    {
      key: "date",
      label: "Reported",
      render: (c) => (
        <span className="whitespace-nowrap">{adminDate(c.created_at)}</span>
      ),
    },
    {
      key: "status",
      label: "Status",
      render: (c) => (
        <AdminBadge className={STATUS_STYLES[c.status]}>{c.status}</AdminBadge>
      ),
    },
    {
      key: "actions",
      label: "Actions",
      align: "right",
      wide: true,
      render: (c) => (
        <button className={adminActionClass} onClick={() => setSelected(c)}>
          Review
        </button>
      ),
    },
  ];

  return (
    <AdminRecords
      title="Complaints"
      description="Review reported issues and track how each case is handled."
      noun="complaints"
      list={list}
      columns={columns}
      filtered={Boolean(filter)}
      onReset={() => setFilter("")}
      emptyDescription="New reports from renters and suppliers will appear here."
      stats={
        <AdminStats
          items={[
            { label: "All complaints", value: counts?.total, icon: Flag },
            { label: "Open", value: count("open"), icon: CircleDot, tone: "text-red-600" },
            { label: "Investigating", value: count("investigating"), icon: SearchIcon, tone: "text-amber-600" },
            { label: "Resolved", value: count("resolved"), icon: CheckCircle2, tone: "text-emerald-600" },
          ]}
        />
      }
      filters={
        <AdminChips
          label="Complaint status"
          value={filter}
          onChange={setFilter}
          options={[
            { value: "", label: "All", count: counts?.total },
            ...statuses.map((status) => ({
              value: status,
              label: status,
              count: count(status),
            })),
          ]}
        />
      }
    >
      {selected && (
        <AdminDialog
          title={selected.subject}
          busy={updating}
          onClose={() => setSelected(null)}
        >
          <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600">
            <AdminBadge className={STATUS_STYLES[selected.status]}>
              {selected.status}
            </AdminBadge>
            <span>
              Reported by {selected.reporter_name} ·{" "}
              {adminDate(selected.created_at)}
            </span>
          </div>
          <p className="my-4 whitespace-pre-wrap rounded-lg bg-slate-50 p-4 text-sm leading-relaxed [overflow-wrap:anywhere]">
            {selected.details || "No details provided."}
          </p>
          <fieldset>
            <legend className="mb-2 text-sm font-semibold text-slate-800">
              {updating ? "Updating status…" : "Update status"}
            </legend>
            <div className="flex flex-wrap gap-2">
              {statuses.map((status) => (
                <button
                  key={status}
                  type="button"
                  disabled={updating || selected.status === status}
                  onClick={() => handleUpdateStatus(selected.id, status)}
                  className={`${adminActionClass} capitalize`}
                >
                  {status}
                </button>
              ))}
            </div>
          </fieldset>
        </AdminDialog>
      )}
    </AdminRecords>
  );
}

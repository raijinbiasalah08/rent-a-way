import { useRef, useState } from "react";
import { updateComplaint } from "../../api/admin";
import toast from "react-hot-toast";
import usePagedList from "../../hooks/usePagedList";
import useAdminSummary from "../../hooks/useAdminSummary";
import AdminDialog from "../../components/AdminDialog";
import AdminRecords, {
  AdminAvatar,
  AdminChips,
  AdminHeadline,
  AdminState,
  adminActionClass,
  adminDate,
} from "../../components/AdminRecords";

const STATUS_TONES = {
  open: "red",
  investigating: "amber",
  resolved: "green",
  dismissed: "grey",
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

  const statuses = Object.keys(STATUS_TONES);
  const entry = (c) => ({
    media: <AdminAvatar name={c.reporter_name} />,
    title: c.subject,
    sub: `Reported by ${c.reporter_name || "unknown"}, ${adminDate(c.created_at)}`,
    meta: (
      <span className="line-clamp-2">{c.details || "No details provided."}</span>
    ),
    state: (
      <AdminState tone={STATUS_TONES[c.status]}>{c.status}</AdminState>
    ),
    actions: (
      <button
        type="button"
        className="daybook-link"
        onClick={() => setSelected(c)}
      >
        Review<span className="sr-only"> {c.subject}</span>
      </button>
    ),
  });
  const open = counts?.open || 0;
  const investigating = counts?.investigating || 0;
  const headline =
    counts?.total == null
      ? {}
      : !counts.total
        ? { lead: "No complaints", accent: "yet." }
        : open
          ? {
              lead: `${open} ${open === 1 ? "complaint" : "complaints"}`,
              accent: open === 1 ? "needs you." : "need you.",
            }
          : investigating
            ? { lead: `${investigating} under`, accent: "investigation." }
            : { lead: "Every complaint", accent: "is closed." };

  return (
    <AdminRecords
      title={<AdminHeadline page="Complaints" {...headline} />}
      noun="complaints"
      list={list}
      entry={entry}
      filtered={Boolean(filter)}
      onReset={() => setFilter("")}
      emptyDescription="New reports from renters and suppliers will appear here."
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
            <AdminState tone={STATUS_TONES[selected.status]}>
              {selected.status}
            </AdminState>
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

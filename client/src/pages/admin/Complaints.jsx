import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Flag,
  MessageSquare,
  Search as SearchIcon,
  ShieldCheck,
} from "lucide-react";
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

const formatNumber = new Intl.NumberFormat("en-PH").format;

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
        ? { lead: "Marketplace reports", accent: "all clear." }
        : open
          ? {
              lead: `${open} ${open === 1 ? "complaint" : "complaints"}`,
              accent: open === 1 ? "needs you." : "need you.",
            }
          : investigating
            ? { lead: `${investigating} under`, accent: "investigation." }
            : { lead: "Every complaint", accent: "is closed." };

  const metricTiles = [
    {
      value: "",
      label: "All reports",
      count: counts?.total ?? 0,
      tone: "bg-slate-100 text-slate-700",
      icon: Flag,
    },
    {
      value: "open",
      label: "Open",
      count: counts?.open ?? 0,
      tone: "bg-rose-50 text-rose-700",
      icon: AlertCircle,
    },
    {
      value: "investigating",
      label: "Investigating",
      count: counts?.investigating ?? 0,
      tone: "bg-amber-50 text-amber-700",
      icon: SearchIcon,
    },
    {
      value: "resolved",
      label: "Resolved",
      count: counts?.resolved ?? 0,
      tone: "bg-emerald-50 text-emerald-700",
      icon: CheckCircle2,
    },
  ];

  return (
    <AdminRecords
      title={<AdminHeadline page="Complaints" {...headline} />}
      headerAction={
        <Link to="/messages" className="daybook-link">
          <MessageSquare size={14} aria-hidden="true" />
          Open messages
        </Link>
      }
      summary={
        <div
          className="studio-kpi-strip"
          aria-label="Complaint status overview"
        >
          {metricTiles.map(({ value, label, count: tileCount, tone, icon: Icon }) => {
            const active = filter === value;
            return (
              <button
                key={label}
                type="button"
                onClick={() =>
                  setFilter((prev) => (prev === value ? "" : value))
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
                  {counts == null ? "…" : formatNumber(tileCount)}
                </div>
              </button>
            );
          })}
        </div>
      }
      noun="complaints"
      list={list}
      entry={entry}
      filtered={Boolean(filter)}
      onReset={() => setFilter("")}
      emptyIcon={ShieldCheck}
      emptyTitle="No open complaints"
      emptyDescription="New reports filed by renters or suppliers will appear here for review and resolution."
      emptyAction={
        <div className="mt-1 flex flex-wrap justify-center gap-2">
          <Link to="/messages" className="daybook-primary">
            Open messages <ArrowRight size={14} aria-hidden="true" />
          </Link>
          <Link to="/admin/dashboard" className="daybook-link">
            Back to overview
          </Link>
        </div>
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

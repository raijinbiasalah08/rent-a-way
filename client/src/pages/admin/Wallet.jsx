import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, QrCode, Receipt } from "lucide-react";
import toast from "react-hot-toast";
import api from "../../api/axios";
import { apiAssetUrl } from "../../config";
import {
  AdminAvatar,
  AdminEntries,
  AdminHeadline,
  AdminSkeleton,
  adminActionClass,
  adminDate,
} from "../../components/AdminRecords";
import WorkspacePage from "../../components/WorkspacePage";
import AdminDialog from "../../components/AdminDialog";

const pesos = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
  maximumFractionDigits: 0,
});

function ReceiverDialog({ receiver, onSaved, onClose }) {
  const [name, setName] = useState(receiver?.account_name || "");
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!file) {
      setPreview("");
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  async function save(event) {
    event.preventDefault();
    if (!file || busy) return;
    setBusy(true);
    setError("");
    try {
      const body = new FormData();
      body.append("accountName", name.trim());
      body.append("qr", file);
      const { data } = await api.put("/admin/wallet/receiver", body);
      onSaved(data.data);
      toast.success("Receiving QR updated");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Could not save the receiving QR. Please try again.",
      );
      setBusy(false);
    }
  }
  return (
    <AdminDialog title="GCash receiving account" busy={busy} onClose={onClose}>
      <form onSubmit={save} className="space-y-4 text-sm">
        <label className="block font-semibold">
          Account name shown in GCash
          <input
            className="mt-1 w-full rounded-xl border border-slate-200 p-3"
            required
            maxLength={100}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <label className="block font-semibold">
          Receiving QR image
          <input
            className="mt-2 block w-full"
            type="file"
            required
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => {
              const next = e.target.files[0];
              const tooLarge = next?.size > 5 * 1024 * 1024;
              setFile(tooLarge ? null : next);
              setError(tooLarge ? "Choose an image under 5 MB." : "");
            }}
          />
        </label>
        {preview && (
          <img
            className="mx-auto max-h-48 rounded-xl border border-slate-200 object-contain p-2"
            src={preview}
            alt="Selected receiving QR"
          />
        )}
        <p className="text-slate-600">
          Upload the official receiving QR for this account. Suppliers will use
          it for both paid plans. Use a QR that lets the payer enter the amount.
        </p>
        {error && (
          <p role="alert" className="text-red-700">
            {error}
          </p>
        )}
        <button
          className="btn-primary w-full"
          disabled={busy || !file || !name.trim()}
        >
          {busy ? "Saving…" : "Save receiving account"}
        </button>
      </form>
    </AdminDialog>
  );
}

export default function Wallet() {
  const [page, setPage] = useState(1);
  const [retry, setRetry] = useState(0);
  const [wallet, setWallet] = useState(null);
  const [failed, setFailed] = useState(false);
  const [editing, setEditing] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    setFailed(false);
    api
      .get("/admin/wallet", {
        params: { page, limit: 20 },
        signal: controller.signal,
      })
      .then(({ data }) => {
        if (!controller.signal.aborted) setWallet(data);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [page, retry]);

  const payments = Number(wallet?.summary.payments || 0);
  const headline = !wallet
    ? {}
    : payments
      ? {
          lead: `${pesos.format(wallet.summary.collected)} collected`,
          accent: `from ${payments} ${payments === 1 ? "payment" : "payments"}.`,
        }
      : { lead: "Nothing collected", accent: "yet." };

  return (
    <WorkspacePage
      title={
        <AdminHeadline
          page="Wallet"
          eyebrow="Admin Wallet & Billing"
          {...headline}
        />
      }
      action={
        <Link className="daybook-link" to="/admin/users">
          Review subscriptions <ArrowRight size={14} aria-hidden="true" />
        </Link>
      }
    >
      {failed ? (
        <div role="alert" className="daybook-empty">
          <h2>Could not load the wallet</h2>
          <button
            type="button"
            className="daybook-link"
            onClick={() => setRetry(retry + 1)}
          >
            Try again
          </button>
        </div>
      ) : !wallet ? (
        <AdminSkeleton noun="wallet" rows={3} />
      ) : (
        <>
          {/* Hero Balance + GCash Setup Bento */}
          <div className="daybook-columns">
            <section className="studio-card studio-card--hero flex flex-col justify-between gap-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Collected Subscriptions
                </span>
                <span className="studio-chip studio-chip--gold-dark">
                  {payments} {payments === 1 ? "payment" : "payments"}
                </span>
              </div>
              <div className="font-['Manrope','Inter',sans-serif] text-4xl font-extrabold tracking-tight text-[#ffc52f] tabular-nums">
                {pesos.format(Number(wallet.summary.collected || 0))}
              </div>
              <p className="text-sm text-slate-300">
                Total confirmed from supplier subscription plans verified by an
                administrator.
              </p>
            </section>

            <section className="studio-card flex flex-wrap items-center justify-between gap-5">
              <div className="min-w-0 flex-1">
                <div className="mb-2 flex items-center gap-2">
                  <span className="grid h-8 w-8 place-items-center rounded-xl bg-amber-50 text-amber-700">
                    <QrCode size={16} aria-hidden="true" />
                  </span>
                  <h2 className="text-base font-extrabold tracking-tight text-[#101b30]">
                    GCash receiving account
                  </h2>
                  <span
                    className={`studio-chip ${
                      wallet.receiver
                        ? "studio-chip--green"
                        : "studio-chip--gold"
                    }`}
                  >
                    {wallet.receiver ? "Configured" : "Not set"}
                  </span>
                </div>
                <p className="mb-4 text-sm text-slate-600">
                  {wallet.receiver?.account_name
                    ? `Receiving as ${wallet.receiver.account_name}`
                    : "Upload your GCash QR so suppliers can pay subscription fees directly."}
                </p>
                <button
                  type="button"
                  className="daybook-primary"
                  onClick={() => setEditing(true)}
                >
                  {wallet.receiver
                    ? "Change receiving account"
                    : "Set up GCash QR"}
                </button>
              </div>
              {wallet.receiver && (
                <a
                  href={apiAssetUrl(wallet.receiver.qr_url)}
                  target="_blank"
                  rel="noreferrer"
                  className="shrink-0 overflow-hidden rounded-2xl border border-slate-200 bg-white p-2 shadow-sm"
                >
                  <img
                    className="h-28 w-28 object-contain"
                    alt="View receiving QR at full size"
                    src={apiAssetUrl(wallet.receiver.qr_url)}
                  />
                </a>
              )}
            </section>
          </div>

          <section className="studio-card">
            <div className="mb-5 flex items-center justify-between gap-2">
              <h2 className="text-lg font-extrabold tracking-tight text-[#101b30]">
                Confirmed payments
              </h2>
              <span className="studio-chip studio-chip--slate">
                {wallet.data.length} shown
              </span>
            </div>
            {wallet.data.length ? (
              <AdminEntries
                records={wallet.data.map((row) => ({
                  ...row,
                  created_at: row.reviewed_at,
                }))}
                entry={(row) => ({
                  media: <AdminAvatar name={row.supplier} />,
                  title: row.supplier,
                  sub:
                    row.plan === "student"
                      ? "Premium Student"
                      : "Premium Business",
                  meta: (
                    <>
                      {row.reference || "Manual confirmation"}
                      <br />
                      {adminDate(row.reviewed_at)}
                    </>
                  ),
                  state: (
                    <strong className="text-base tabular-nums text-[#101b30]">
                      {pesos.format(row.amount)}
                    </strong>
                  ),
                })}
              />
            ) : (
              <div className="daybook-empty">
                <span className="grid h-11 w-11 place-items-center rounded-2xl bg-slate-100 text-slate-600">
                  <Receipt size={20} aria-hidden="true" />
                </span>
                <h2>No confirmed payments yet</h2>
                <p>
                  Payments appear here when an admin confirms a supplier’s
                  subscription.
                </p>
              </div>
            )}
            {wallet.pagination.totalPages > 1 && (
              <div className="flex items-center justify-end gap-3 pt-5 text-sm">
                <button
                  type="button"
                  className={adminActionClass}
                  disabled={page === 1}
                  onClick={() => setPage(page - 1)}
                >
                  Previous
                </button>
                Page {page} of {wallet.pagination.totalPages}
                <button
                  type="button"
                  className={adminActionClass}
                  disabled={page >= wallet.pagination.totalPages}
                  onClick={() => setPage(page + 1)}
                >
                  Next
                </button>
              </div>
            )}
          </section>

          {editing && (
            <ReceiverDialog
              receiver={wallet.receiver}
              onClose={() => setEditing(false)}
              onSaved={(receiver) => {
                setWallet({ ...wallet, receiver });
                setEditing(false);
              }}
            />
          )}
        </>
      )}
    </WorkspacePage>
  );
}

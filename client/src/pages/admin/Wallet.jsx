import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { QrCode } from "lucide-react";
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
            className="mt-1 w-full rounded-lg border p-3"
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
            className="mx-auto max-h-48 object-contain"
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
      title={<AdminHeadline page="Wallet" {...headline} />}
    >
      {failed ? (
        <div role="alert">
          Could not load the wallet.{" "}
          <button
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
          <Link className="daybook-link -ml-1.5 justify-self-start" to="/admin/users">
            Review subscriptions
          </Link>
          <section className="flex flex-wrap items-center justify-between gap-5 border-t-2 border-[#14263f] pt-4">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-bold tracking-tight text-[#14263f]">
                <QrCode size={18} aria-hidden="true" /> GCash receiving account
              </h2>
              <p className="mb-4 mt-1 text-slate-600">
                {wallet.receiver?.account_name ||
                  "Set up the account suppliers will pay."}
              </p>
              <button
                type="button"
                className="daybook-primary"
                onClick={() => setEditing(true)}
              >
                {wallet.receiver ? "Change receiving account" : "Set up GCash QR"}
              </button>
            </div>
            {wallet.receiver && (
              <a
                href={apiAssetUrl(wallet.receiver.qr_url)}
                target="_blank"
                rel="noreferrer"
              >
                <img
                  className="h-28 w-28 object-contain"
                  alt="View receiving QR at full size"
                  src={apiAssetUrl(wallet.receiver.qr_url)}
                />
              </a>
            )}
          </section>
          <section>
            <h2 className="mb-5 text-xl font-bold tracking-tight text-[#14263f]">
              Confirmed payments
            </h2>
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
                    <strong className="text-lg tabular-nums text-[#14263f]">
                      {pesos.format(row.amount)}
                    </strong>
                  ),
                })}
              />
            ) : (
              <div className="daybook-empty">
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

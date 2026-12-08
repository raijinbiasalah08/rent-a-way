import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BarChart3, Layers } from "lucide-react";
import { getReports, getStats } from "../../api/admin";
import { AdminHeadline } from "../../components/AdminRecords";
import WorkspacePage from "../../components/WorkspacePage";

const METRICS = [
  ["totalRentals", "Total rentals"],
  ["activeRentals", "Active rentals"],
  ["pendingRentals", "Pending requests"],
  ["totalProducts", "Live listings"],
  ["totalUsers", "Total users"],
];
const formatNumber = new Intl.NumberFormat("en-PH").format;

function headline(stats) {
  if (stats?.totalRentals == null) return {};
  const rentals = Number(stats.totalRentals);
  const pending = Number(stats.pendingRentals);
  if (!rentals) return { lead: "No rentals", accent: "to report yet." };
  return {
    lead: `${formatNumber(rentals)} ${rentals === 1 ? "rental" : "rentals"},`,
    accent: pending
      ? `${formatNumber(pending)} still waiting.`
      : "none waiting.",
  };
}

function RentalBreakdown({ title, icon: Icon, rows, empty, action, showShare }) {
  const maxCount = Math.max(1, ...rows.map(({ count }) => count));
  const total = rows.reduce((sum, { count }) => sum + count, 0);

  return (
    <section className="studio-card min-w-0">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-base font-extrabold tracking-tight text-[#101b30]">
          <span className="grid h-8 w-8 place-items-center rounded-xl bg-amber-50 text-amber-700">
            <Icon size={16} aria-hidden="true" />
          </span>
          {title}
        </h2>
        <span className="studio-chip studio-chip--slate">
          {rows.length} {rows.length === 1 ? "entry" : "entries"}
        </span>
      </div>

      {rows.length === 0 ? (
        <div className="daybook-empty">
          <p>{empty}</p>
          {action}
        </div>
      ) : (
        <ol className="divide-y divide-slate-100">
          {rows.map(({ label, count }, index) => (
            <li key={`${label}-${index}`} className="py-3.5 first:pt-1 last:pb-1">
              <div className="mb-2 flex items-baseline justify-between gap-4">
                <span className="font-semibold text-[#101b30] [overflow-wrap:anywhere]">
                  {label}
                </span>
                <span className="shrink-0 text-xs font-semibold tabular-nums text-slate-600">
                  {formatNumber(count)} {count === 1 ? "rental" : "rentals"}
                  {showShare && ` · ${Math.round((count / total) * 100)}%`}
                </span>
              </div>
              <div
                aria-hidden="true"
                className="h-2.5 overflow-hidden rounded-full bg-slate-100"
              >
                <div
                  className="admin-bar h-full rounded-full bg-gradient-to-r from-[#101b30] to-[#233f91]"
                  style={{ width: `${(count / maxCount) * 100}%` }}
                />
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

export default function Reports() {
  const [reports, setReports] = useState(null);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let current = true;
    setLoading(true);
    setFailed(false);
    Promise.all([getReports(), getStats()])
      .then(([reportsRes, statsRes]) => {
        if (!current) return;
        setReports(reportsRes.data?.data || {});
        setStats(statsRes.data?.data || {});
      })
      .catch(() => {
        if (current) setFailed(true);
      })
      .finally(() => {
        if (current) setLoading(false);
      });
    return () => {
      current = false;
    };
  }, [attempt]);

  const topProducts = (reports?.topProducts || [])
    .map((product) => ({
      label: product.title,
      count: Number(product.rental_count),
    }))
    .filter(({ count }) => count > 0);
  const byCategory = (reports?.rentalsByCategory || [])
    .map((entry) => ({
      label: entry.category || "Uncategorized",
      count: Number(entry.count),
    }))
    .filter(({ count }) => count > 0)
    .sort((a, b) => b.count - a.count);

  return (
    <WorkspacePage
      title={
        <AdminHeadline
          page="Reports"
          eyebrow="Analytics & Performance"
          {...headline(stats)}
        />
      }
    >
      {failed ? (
        <div role="alert" className="daybook-empty">
          <h2>Couldn’t load reports</h2>
          <p>Check your connection and try again.</p>
          <button
            type="button"
            className="daybook-link"
            onClick={() => setAttempt((value) => value + 1)}
          >
            Try again
          </button>
        </div>
      ) : (
        <>
          <dl aria-busy={loading} className="daybook-figures">
            {METRICS.map(([key, label]) => (
              <div key={key}>
                <dt>{label}</dt>
                <dd>{loading ? "—" : formatNumber(stats?.[key] ?? 0)}</dd>
              </div>
            ))}
          </dl>
          {!loading && (
            <div className="daybook-columns">
              <RentalBreakdown
                title="Most rented listings"
                icon={BarChart3}
                rows={topProducts}
                empty="Listings will appear here once they receive bookings."
                action={
                  <Link to="/admin/products" className="daybook-link">
                    View listings <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                }
              />
              <RentalBreakdown
                title="Rentals by category"
                icon={Layers}
                rows={byCategory}
                showShare
                empty="Category counts will appear once bookings are recorded."
                action={
                  <Link to="/admin/rentals" className="daybook-link">
                    View rentals <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                }
              />
            </div>
          )}
        </>
      )}
    </WorkspacePage>
  );
}

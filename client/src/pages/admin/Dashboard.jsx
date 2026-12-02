import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarCheck,
  ClipboardList,
  Flag,
  Package,
  Users,
} from "lucide-react";
import { getAdminRentals, getStats } from "../../api/admin";
import WorkspacePage, { WorkspaceEmpty } from "../../components/WorkspacePage";
import {
  AdminAvatar,
  AdminBadge,
  AdminChips,
  adminActionClass,
  adminDate,
} from "../../components/AdminRecords";

const TABS = ["All", "Pending", "Active", "Approved", "Completed", "Declined"];
const VISIBLE_ROWS = 8;
const STATUS_STYLES = {
  pending: "bg-amber-50 text-amber-800",
  approved: "bg-blue-50 text-blue-700",
  active: "bg-emerald-50 text-emerald-700",
  completed: "bg-slate-100 text-slate-600",
  returned: "bg-violet-50 text-violet-700",
  rejected: "bg-red-50 text-red-700",
  declined: "bg-red-50 text-red-700",
  cancelled: "bg-red-50 text-red-700",
};
const TILES = [
  ["totalUsers", "Users", Users, "/admin/users"],
  ["totalProducts", "Live listings", Package, "/admin/products"],
  ["activeRentals", "Active rentals", CalendarCheck, "/admin/rentals"],
  ["openComplaints", "Open complaints", Flag, "/admin/complaints"],
];
const formatNumber = new Intl.NumberFormat("en-PH").format;

function isInTab(status, tab) {
  if (tab === "All") return true;
  if (tab === "Declined")
    return ["rejected", "cancelled", "declined"].includes(status);
  return status === tab.toLowerCase();
}

export default function Dashboard() {
  const [stats, setStats] = useState({});
  const [rentals, setRentals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("All");
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    let current = true;
    Promise.allSettled([getStats(), getAdminRentals()]).then(
      ([statsResult, rentalsResult]) => {
        if (!current) return;
        if (statsResult.status === "fulfilled")
          setStats(statsResult.value.data?.data || {});
        if (rentalsResult.status === "fulfilled")
          setRentals(rentalsResult.value.data?.data || []);
        setLoadError(
          [statsResult, rentalsResult].some((r) => r.status === "rejected"),
        );
        setLoading(false);
      },
    );
    return () => {
      current = false;
    };
  }, []);

  const filtered = useMemo(
    () => rentals.filter((rental) => isInTab(rental.status, activeTab)),
    [rentals, activeTab],
  );
  const total = (key) =>
    loading || stats[key] == null ? "—" : formatNumber(Number(stats[key]));
  const pending = Number(stats.pendingRentals);

  return (
    <WorkspacePage
      title="Admin Overview"
      description="What needs your attention across Rent-A-Way today."
    >
      {loadError && (
        <p
          role="alert"
          className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
        >
          Some overview data could not be loaded. You can still open each
          section from the navigation.
        </p>
      )}
      <div aria-busy={loading} className="grid gap-4 lg:grid-cols-2">
        <section className="admin-hero flex flex-col justify-between gap-8 p-5 sm:p-7">
          <div>
            <h2 className="text-sm font-semibold text-[#f6dfad]">
              Pending rental requests
            </h2>
            <p className="mt-3 text-6xl font-bold leading-none tracking-tight tabular-nums">
              {total("pendingRentals")}
            </p>
            <p className="mt-3 text-sm text-slate-200">
              {loading
                ? "Loading requests…"
                : stats.pendingRentals == null
                  ? "Request totals are unavailable right now."
                  : pending > 0
                    ? "Waiting for a supplier to respond."
                    : "No requests are waiting."}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <Link to="/admin/rentals" className="admin-hero-action">
              Review rentals <ArrowRight size={16} aria-hidden="true" />
            </Link>
            <p className="text-sm text-slate-200">
              <span className="font-bold tabular-nums text-white">
                {total("completedRentals")}
              </span>{" "}
              completed so far
            </p>
          </div>
        </section>
        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          {TILES.map(([key, label, Icon, to]) => (
            <Link
              key={key}
              to={to}
              className="workspace-surface admin-tile group flex min-w-0 flex-col justify-between gap-5 p-4 sm:p-5"
            >
              <span className="flex items-center justify-between">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#f8f1e1] text-[#8a5a0b]">
                  <Icon size={18} aria-hidden="true" />
                </span>
                <ArrowUpRight
                  size={18}
                  aria-hidden="true"
                  className="text-slate-400 group-hover:text-[#14263f]"
                />
              </span>
              <span>
                <span className="block text-3xl font-bold tracking-tight tabular-nums text-[#14263f]">
                  {total(key)}
                </span>
                <span className="mt-1 block text-sm font-medium text-slate-600">
                  {label}
                </span>
              </span>
            </Link>
          ))}
        </div>
      </div>

      <section className="workspace-surface min-w-0 overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:px-5 lg:flex-row lg:items-center lg:justify-between">
          <h2 className="text-lg font-bold tracking-tight text-[#14263f]">
            Recent rental requests
          </h2>
          <AdminChips
            label="Filter recent requests by status"
            value={activeTab}
            onChange={setActiveTab}
            options={TABS.map((tab) => ({ value: tab, label: tab }))}
          />
        </div>
        {loading ? (
          <div role="status" className="space-y-3 p-5">
            <span className="sr-only">Loading rental requests…</span>
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-12 rounded-xl bg-slate-100 motion-safe:animate-pulse"
              />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <WorkspaceEmpty
            icon={ClipboardList}
            title={
              rentals.length
                ? "No recent requests with this status"
                : "No rental requests yet"
            }
          >
            <p>
              {rentals.length
                ? "Choose another status to see more requests."
                : "New customer requests will appear here as renters make bookings."}
            </p>
          </WorkspaceEmpty>
        ) : (
          <>
            <ul className="divide-y divide-slate-100">
              {filtered.slice(0, VISIBLE_ROWS).map((rental) => (
                <li
                  key={rental.id}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 px-4 py-3.5 transition-colors hover:bg-[#fdfaf3] sm:px-5 md:grid-cols-[minmax(0,2fr)_minmax(0,1.3fr)_6rem_6.5rem]"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <AdminAvatar name={rental.customer_name} />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {rental.product_title || "Equipment rental"}
                      </p>
                      <p className="truncate text-xs text-slate-600">
                        {rental.customer_name || "Renter"} from{" "}
                        {rental.supplier_name || "supplier"}
                      </p>
                    </div>
                  </div>
                  <p className="order-3 text-xs text-slate-600 md:order-none md:text-sm">
                    {adminDate(rental.start_date)} – {adminDate(rental.end_date)}
                  </p>
                  <p className="order-4 text-right text-sm font-bold tabular-nums text-slate-900 md:order-none">
                    ₱{Number(rental.total_price || 0).toLocaleString("en-PH")}
                  </p>
                  <div className="text-right">
                    <AdminBadge className={STATUS_STYLES[rental.status]}>
                      {rental.status}
                    </AdminBadge>
                  </div>
                </li>
              ))}
            </ul>
            <div className="border-t border-slate-100 px-4 py-3 sm:px-5">
              <Link to="/admin/rentals" className={adminActionClass}>
                View all rentals <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </div>
          </>
        )}
      </section>
    </WorkspacePage>
  );
}

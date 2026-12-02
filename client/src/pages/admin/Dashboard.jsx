import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { getAdminRentals, getStats } from "../../api/admin";
import WorkspacePage from "../../components/WorkspacePage";
import {
  AdminChips,
  AdminEntries,
  AdminHeadline,
  AdminSkeleton,
} from "../../components/AdminRecords";
import { rentalEntry } from "./Rentals";

const TABS = ["All", "Pending", "Active", "Approved", "Completed", "Declined"];
const VISIBLE_ROWS = 8;
const FIGURES = [
  ["totalUsers", "Users", "/admin/users"],
  ["totalProducts", "Live listings", "/admin/products"],
  ["pendingRentals", "Pending requests", "/admin/rentals"],
  ["activeRentals", "Active rentals", "/admin/rentals"],
  ["completedRentals", "Completed", "/admin/rentals"],
  ["openComplaints", "Open complaints", "/admin/complaints"],
];
const formatNumber = new Intl.NumberFormat("en-PH").format;

function isInTab(status, tab) {
  if (tab === "All") return true;
  if (tab === "Declined")
    return ["rejected", "cancelled", "declined"].includes(status);
  return status === tab.toLowerCase();
}

function headline(stats) {
  if (stats?.openComplaints == null) return {};
  const complaints = Number(stats.openComplaints);
  const pending = Number(stats.pendingRentals);
  if (complaints)
    return {
      lead: `${complaints} ${complaints === 1 ? "complaint" : "complaints"}`,
      accent: complaints === 1 ? "needs you." : "need you.",
    };
  if (pending)
    return {
      lead: `${pending} ${pending === 1 ? "request is" : "requests are"}`,
      accent: "waiting on suppliers.",
    };
  return { lead: "Nothing needs you", accent: "right now." };
}

export default function Dashboard() {
  const [stats, setStats] = useState(null);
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

  return (
    <WorkspacePage
      title={<AdminHeadline page="Overview" {...headline(stats)} />}
    >
      {loadError && (
        <p
          role="alert"
          className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
        >
          Some overview data could not be loaded. You can still open each
          section from the menu.
        </p>
      )}
      <section aria-label="Totals" aria-busy={loading}>
        <div className="daybook-figures">
          {FIGURES.map(([key, label, to]) => (
            <Link key={key} to={to}>
              <span className="label">{label}</span>
              <span className="value">
                {stats?.[key] == null ? "—" : formatNumber(Number(stats[key]))}
              </span>
            </Link>
          ))}
        </div>
      </section>
      <section>
        <div className="mb-5 flex flex-wrap items-end justify-between gap-x-8">
          <h2 className="text-xl font-bold tracking-tight text-[#14263f]">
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
          <AdminSkeleton noun="rental requests" rows={3} />
        ) : filtered.length ? (
          <>
            <AdminEntries
              records={filtered.slice(0, VISIBLE_ROWS)}
              entry={rentalEntry}
            />
            <Link to="/admin/rentals" className="daybook-link mt-4">
              View all rentals <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </>
        ) : (
          <div className="daybook-empty">
            <h2>
              {rentals.length
                ? "No recent requests with this status"
                : "No rental requests yet"}
            </h2>
            <p>
              {rentals.length
                ? "Choose another status to see more requests."
                : "New customer requests will appear here as renters make bookings."}
            </p>
          </div>
        )}
      </section>
    </WorkspacePage>
  );
}

import RentalStatusMark from "../../components/RentalStatusMark";
import { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { useSocket } from "../../context/SocketContext";
import { getRentals } from "../../api/rentals";
import LoadingSpinner from "../../components/LoadingSpinner";
import {
  ArrowRight,
  Calendar,
  CalendarDays,
  CheckCircle2,
  Clock,
  Compass,
  Heart,
  MapPin,
  MessageSquare,
  MoreVertical,
  Package,
} from "lucide-react";

const statusColors = {
  active: "bg-blue-100 text-blue-700",
  pending: "bg-amber-100 text-amber-800",
  completed: "bg-gray-100 text-gray-700",
  overdue: "bg-[#0f1729] text-white",
};

const RENTER_TABS = ["All", "Active", "Pending", "Completed", "Overdue"];

const QUICK_RENTAL_CATEGORIES = [
  { id: "Cameras", label: "Cameras" },
  { id: "Camping", label: "Camping" },
  { id: "Vehicles", label: "Vehicles" },
  { id: "Event", label: "Events" },
  { id: "Apartments", label: "Stays" },
];

export default function CustomerDashboard() {
  const { socket } = useSocket();

  const [dbRentals, setDbRentals] = useState([]);
  const [summary, setSummary] = useState({});
  const [activity, setActivity] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("All");

  useEffect(() => {
    let latest = 0;
    async function refresh() {
      const request = ++latest;
      try {
        const { data } = await getRentals();
        if (request !== latest) return;
        setDbRentals(data.data || []);
        setSummary(data.summary || {});
        setActivity(data.activity || []);
      } catch (err) {
        console.warn("Could not load rentals:", err);
      } finally {
        if (request === latest) setLoading(false);
      }
    }
    function onChange(updated) {
      setDbRentals((rows) =>
        rows.map((row) =>
          row.id === updated.id ? { ...row, ...updated } : row,
        ),
      );
      refresh();
    }
    refresh();
    socket?.on("rental_status_changed", onChange);
    socket?.on("connect", refresh);
    return () => {
      latest++;
      socket?.off("rental_status_changed", onChange);
      socket?.off("connect", refresh);
    };
  }, [socket]);

  const allRentals = useMemo(() => {
    return dbRentals.map((r) => {
      const start = new Date(r.start_date);
      const end = new Date(r.end_date);
      const diffDays = Math.max(
        1,
        Math.round((end - start) / (1000 * 60 * 60 * 24)),
      );
      return {
        ...r,
        duration_days: diffDays,
      };
    });
  }, [dbRentals]);

  const metrics = useMemo(() => {
    const total = summary.total || 0;
    const active = summary.active || 0;
    const completed = summary.completed || 0;
    const pending = summary.pending || 0;
    return { total, active, completed, pending };
  }, [summary]);

  const matchesTab = (r, tab) => {
    if (tab === "All") return true;
    if (tab === "Active") return r.status === "active" || r.status === "approved";
    if (tab === "Pending") return r.status === "pending";
    if (tab === "Completed")
      return r.status === "completed" || r.status === "returned";
    if (tab === "Overdue") return r.is_overdue;
    return true;
  };

  const filteredRentals = useMemo(
    () => allRentals.filter((r) => matchesTab(r, activeTab)),
    [allRentals, activeTab],
  );

  const tabCounts = useMemo(() => {
    const map = {};
    for (const tab of RENTER_TABS) {
      map[tab] = allRentals.filter((r) => matchesTab(r, tab)).length;
    }
    return map;
  }, [allRentals]);

  const weeklyActivity = useMemo(() => {
    const today = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Manila",
    }).format(new Date());
    return Array.from({ length: 7 }, (_, index) => {
      const date = new Date(Date.parse(today) - (6 - index) * 86400000);
      const key = date.toISOString().slice(0, 10);
      return {
        day: date.toLocaleDateString("en-PH", {
          weekday: "short",
          timeZone: "UTC",
        }),
        checkouts:
          Number(
            activity.find((row) => row.date === key && row.kind === "starts")
              ?.count,
          ) || 0,
        returns:
          Number(
            activity.find((row) => row.date === key && row.kind === "returns")
              ?.count,
          ) || 0,
      };
    });
  }, [activity]);

  return (
    <div className="ledger-dashboard">
      <div className="ledger-content">
        <header className="workspace-page-head flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <span className="studio-eyebrow block">Renter workspace</span>
            <h1 className="break-words">
              {metrics.active > 0 ? (
                <>
                  {metrics.active}{" "}
                  {metrics.active === 1 ? "rental is" : "rentals are"}{" "}
                  <em>active right now.</em>
                </>
              ) : metrics.pending > 0 ? (
                <>
                  {metrics.pending}{" "}
                  {metrics.pending === 1 ? "request is" : "requests are"}{" "}
                  <em>awaiting approval.</em>
                </>
              ) : (
                <>
                  Ready for your next <em>Roxas rental.</em>
                </>
              )}
            </h1>
          </div>
        </header>

        {/* Compact Status Banner + 4-Card KPI Strip (4 cols desktop, 2x2 mobile) */}
        <section
          aria-label="Renter overview summary"
          aria-busy={loading}
          className="grid gap-3.5"
        >
          <div className="studio-status-banner">
            <div className="min-w-0 flex-1">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <span className="studio-chip studio-chip--gold-dark inline-flex items-center gap-1.5">
                  <MapPin size={11} aria-hidden="true" />
                  {metrics.active > 0
                    ? `${metrics.active} active now`
                    : metrics.pending > 0
                      ? `${metrics.pending} pending approval`
                      : "Roxas, Oriental Mindoro"}
                </span>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-slate-300/90">
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      metrics.active > 0
                        ? "bg-emerald-400"
                        : metrics.pending > 0
                          ? "bg-[#ffc52f]"
                          : "bg-sky-400"
                    }`}
                  />
                  Booking Status
                </span>
              </div>

              <h2 className="text-xl font-extrabold tracking-tight text-white sm:text-2xl">
                {metrics.active > 0
                  ? `You have ${metrics.active} active ${metrics.active === 1 ? "booking" : "bookings"}`
                  : metrics.pending > 0
                    ? `${metrics.pending} booking ${metrics.pending === 1 ? "request" : "requests"} pending supplier review`
                    : "Find cameras, tents, vehicles & stays nearby"}
              </h2>

              <p className="mt-1.5 max-w-xl text-xs leading-relaxed text-slate-300 sm:text-sm">
                {metrics.total > 0
                  ? `${metrics.total} total ${metrics.total === 1 ? "booking" : "bookings"} · ${metrics.completed} completed ${metrics.completed === 1 ? "rental" : "rentals"} with verified local suppliers around Roxas.`
                  : "Compare verified listings around Roxas, message suppliers directly, and pick up locally."}
              </p>

              <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-[11px] font-semibold text-slate-400">
                  Quick jump:
                </span>
                {QUICK_RENTAL_CATEGORIES.map((cat) => (
                  <Link
                    key={cat.id}
                    to={`/browse?category=${encodeURIComponent(cat.id)}`}
                    className="studio-banner-quick-chip"
                  >
                    {cat.label}
                  </Link>
                ))}
              </div>
            </div>

            <div className="flex shrink-0 flex-col gap-2 sm:flex-row lg:flex-col">
              {metrics.active > 0 || metrics.pending > 0 ? (
                <Link to="/customer/rentals" className="studio-gold-btn">
                  View my rentals <ArrowRight size={15} aria-hidden="true" />
                </Link>
              ) : (
                <Link to="/browse" className="studio-gold-btn">
                  Browse rentals <ArrowRight size={15} aria-hidden="true" />
                </Link>
              )}
              <Link to="/map" className="studio-ghost-btn-dark">
                <Compass size={15} aria-hidden="true" />
                Explore Roxas map
              </Link>
            </div>
          </div>

          <div className="studio-kpi-strip">
            <button
              type="button"
              onClick={() => setActiveTab("All")}
              aria-pressed={activeTab === "All"}
              className={`studio-kpi-card studio-kpi-btn ${activeTab === "All" ? "is-selected" : ""}`}
            >
              <div className="studio-kpi-head">
                <span className="studio-kpi-label">Bookings</span>
                <span className="studio-kpi-icon bg-slate-100 text-slate-700">
                  <CalendarDays size={15} aria-hidden="true" />
                </span>
              </div>
              <div className="studio-kpi-value">
                {loading ? "…" : metrics.total}
              </div>
              <div className="studio-kpi-meta">
                <span className="studio-chip studio-chip--slate">All time</span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("Pending")}
              aria-pressed={activeTab === "Pending"}
              className={`studio-kpi-card studio-kpi-btn ${activeTab === "Pending" ? "is-selected" : ""}`}
            >
              <div className="studio-kpi-head">
                <span className="studio-kpi-label">Pending</span>
                <span className="studio-kpi-icon bg-amber-50 text-amber-700">
                  <Clock size={15} aria-hidden="true" />
                </span>
              </div>
              <div className="studio-kpi-value">
                {loading ? "…" : metrics.pending}
              </div>
              <div className="studio-kpi-meta">
                <span
                  className={`studio-chip ${metrics.pending > 0 ? "studio-chip--gold" : "studio-chip--slate"}`}
                >
                  {metrics.pending > 0 ? "Waiting" : "None pending"}
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("Active")}
              aria-pressed={activeTab === "Active"}
              className={`studio-kpi-card studio-kpi-btn ${activeTab === "Active" ? "is-selected" : ""}`}
            >
              <div className="studio-kpi-head">
                <span className="studio-kpi-label">Active</span>
                <span className="studio-kpi-icon bg-emerald-50 text-emerald-700">
                  <Package size={15} aria-hidden="true" />
                </span>
              </div>
              <div className="studio-kpi-value">
                {loading ? "…" : metrics.active}
              </div>
              <div className="studio-kpi-meta">
                <span className="studio-chip studio-chip--green">Ongoing</span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("Completed")}
              aria-pressed={activeTab === "Completed"}
              className={`studio-kpi-card studio-kpi-btn ${activeTab === "Completed" ? "is-selected" : ""}`}
            >
              <div className="studio-kpi-head">
                <span className="studio-kpi-label">Completed</span>
                <span className="studio-kpi-icon bg-blue-50 text-blue-800">
                  <CheckCircle2 size={15} aria-hidden="true" />
                </span>
              </div>
              <div className="studio-kpi-value">
                {loading ? "…" : metrics.completed}
              </div>
              <div className="studio-kpi-meta">
                <span className="studio-chip studio-chip--blue">Returned</span>
              </div>
            </button>
          </div>
        </section>

        {/* Main 2-Column Studio Bento */}
        <div className="studio-bento-main">
          {/* Left: Your Rentals */}
          <section className="studio-card ledger-rentals min-w-0">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-extrabold tracking-tight text-[#101b30] sm:text-lg">
                  Your rentals
                </h2>
                <p className="text-xs text-[#5c687e]">
                  {filteredRentals.length}{" "}
                  {filteredRentals.length === 1 ? "agreement" : "agreements"} in
                  view
                </p>
              </div>
              <Link
                to="/customer/rentals"
                className="shrink-0 text-xs font-bold text-[#233f91] hover:underline"
              >
                View all &rarr;
              </Link>
            </div>

            <fieldset className="mb-4 min-w-0">
              <legend className="sr-only">Filter your rentals</legend>
              <div className="daybook-words">
                {RENTER_TABS.map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setActiveTab(tab)}
                    aria-pressed={activeTab === tab}
                  >
                    <span className="daybook-chip-label">{tab}</span>
                    {!loading && (
                      <span className="daybook-chip-count tabular-nums">
                        {tabCounts[tab]}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </fieldset>

            {loading ? (
              <div className="py-12 text-center">
                <LoadingSpinner />
              </div>
            ) : filteredRentals.length > 0 ? (
              <div className="overflow-x-auto rounded-2xl border border-slate-200/80">
                <table className="workspace-bookings w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-gray-100 text-[10px] font-mono font-bold uppercase tracking-wider text-gray-400">
                      <th className="py-3 px-3">Rental</th>
                      <th className="py-3 px-3">Supplier</th>
                      <th className="py-3 px-3">Period</th>
                      <th className="py-3 px-3">Amount</th>
                      <th className="py-3 px-3">Status</th>
                      <th className="py-3 px-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {filteredRentals.map((rental) => {
                      const status = rental.is_overdue
                        ? "overdue"
                        : (rental.status || "pending").toLowerCase();
                      return (
                        <tr
                          key={rental.id}
                          className="group transition hover:bg-gray-50/70"
                        >
                          <td data-label="Rental" className="py-3.5 px-3">
                            <div className="flex items-center gap-3">
                              <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl border border-blue-100 bg-blue-50 text-[#1e3a8a] transition group-hover:scale-105">
                                <Package className="h-4 w-4" />
                              </div>
                              <div className="min-w-0">
                                <div className="truncate text-sm font-bold text-gray-900 transition group-hover:text-[#1e3a8a]">
                                  {rental.product_title || "Equipment Item"}
                                </div>
                                <div className="font-mono text-[11px] text-gray-400">
                                  {String(rental.id ?? "")
                                    .slice(0, 7)
                                    .toUpperCase()}{" "}
                                  · {rental.product_category || "General"}
                                </div>
                              </div>
                            </div>
                          </td>

                          <td data-label="Supplier" className="py-3.5 px-3">
                            <div className="flex items-center gap-2">
                              <div className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-blue-100 text-[10px] font-bold text-blue-800">
                                {rental.supplier_name
                                  ? rental.supplier_name
                                      .split(" ")
                                      .map((n) => n[0])
                                      .join("")
                                      .slice(0, 2)
                                  : "SU"}
                              </div>
                              <div>
                                <div className="max-w-[130px] truncate font-semibold text-gray-800">
                                  {rental.supplier_name || "Supplier"}
                                </div>
                                {rental.supplier_barangay && (
                                  <div className="truncate text-[11px] text-slate-600">
                                    Brgy. {rental.supplier_barangay}
                                  </div>
                                )}
                              </div>
                            </div>
                          </td>

                          <td
                            data-label="Period"
                            className="whitespace-nowrap py-3.5 px-3 font-medium text-gray-600"
                          >
                            <div>
                              {new Date(rental.start_date).toLocaleDateString(
                                "en-US",
                                { month: "short", day: "numeric" },
                              )}{" "}
                              —{" "}
                              {new Date(rental.end_date).toLocaleDateString(
                                "en-US",
                                { month: "short", day: "numeric" },
                              )}
                              <span className="ml-1.5 text-[11px] text-gray-400">
                                ({rental.duration_days || 1}d)
                              </span>
                            </div>
                          </td>

                          <td
                            data-label="Amount"
                            className="whitespace-nowrap py-3.5 px-3 font-mono text-sm font-extrabold text-gray-900"
                          >
                            ₱{rental.total_price?.toLocaleString()}
                          </td>

                          <td
                            data-label="Status"
                            className="whitespace-nowrap py-3.5 px-3"
                          >
                            <span
                              role="status"
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${statusColors[status] ? `capitalize ${statusColors[status]}` : "bg-blue-50 uppercase text-blue-700"}`}
                            >
                              <RentalStatusMark status={status} />
                              {status}
                            </span>
                          </td>

                          <td
                            data-label="Actions"
                            className="py-3.5 px-3 text-right"
                          >
                            <Link
                              to="/customer/rentals"
                              className="inline-flex rounded-lg p-1.5 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
                              title="View details"
                            >
                              <MoreVertical className="h-4 w-4" />
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="daybook-empty">
                <span className="daybook-empty-icon">
                  <CalendarDays size={20} aria-hidden="true" />
                </span>
                <h2>
                  {allRentals.length
                    ? `No ${activeTab.toLowerCase()} rentals`
                    : "No rental bookings yet"}
                </h2>
                <p>
                  {allRentals.length
                    ? "Try switching status filters to view your other bookings."
                    : "Explore equipment, vehicles, and apartments around Roxas to make your first booking."}
                </p>
                <div className="mt-1 flex flex-wrap justify-center gap-2">
                  {allRentals.length ? (
                    <button
                      type="button"
                      onClick={() => setActiveTab("All")}
                      className="daybook-link"
                    >
                      Show all rentals
                    </button>
                  ) : (
                    <Link to="/browse" className="daybook-primary">
                      Explore rentals{" "}
                      <ArrowRight size={14} aria-hidden="true" />
                    </Link>
                  )}
                </div>
              </div>
            )}
          </section>

          {/* Right: 2x2 Quick Actions + 7-Day Activity */}
          <div className="flex min-w-0 flex-col gap-4">
            <section className="studio-card">
              <h2 className="mb-3 text-base font-extrabold tracking-tight text-[#101b30]">
                Quick workspace actions
              </h2>
              <div className="studio-quick-grid">
                <Link to="/browse" className="studio-quick-tile">
                  <span className="studio-kpi-icon bg-amber-50 text-amber-700">
                    <Compass size={16} aria-hidden="true" />
                  </span>
                  <span className="studio-quick-title">Browse gear</span>
                  <span className="studio-quick-sub">Explore catalog</span>
                </Link>

                <Link to="/map" className="studio-quick-tile">
                  <span className="studio-kpi-icon bg-emerald-50 text-emerald-700">
                    <MapPin size={16} aria-hidden="true" />
                  </span>
                  <span className="studio-quick-title">Roxas map</span>
                  <span className="studio-quick-sub">Nearby pickups</span>
                </Link>

                <Link to="/customer/favorites" className="studio-quick-tile">
                  <span className="studio-kpi-icon bg-rose-50 text-rose-600">
                    <Heart size={16} aria-hidden="true" />
                  </span>
                  <span className="studio-quick-title">Saved items</span>
                  <span className="studio-quick-sub">Your shortlist</span>
                </Link>

                <Link to="/messages" className="studio-quick-tile">
                  <span className="studio-kpi-icon bg-blue-50 text-[#233f91]">
                    <MessageSquare size={16} aria-hidden="true" />
                  </span>
                  <span className="studio-quick-title">Messages</span>
                  <span className="studio-quick-sub">Supplier chat</span>
                </Link>
              </div>
            </section>

            <section className="studio-card space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-base font-extrabold tracking-tight text-[#101b30]">
                    Rental activity
                  </h2>
                  <p className="text-xs text-[#5c687e]">
                    Last 7 days · {metrics.total} total bookings
                  </p>
                </div>
              </div>

              {metrics.total > 0 ? (
                <div className="grid grid-cols-7 gap-2 border-t border-slate-100 pt-5 pb-1">
                  {weeklyActivity.map((item) => (
                    <div
                      key={item.day}
                      className="group flex flex-col items-center gap-2"
                    >
                      <div className="flex h-28 w-full items-end justify-center gap-1 px-0.5 pb-1">
                        <div
                          style={{
                            height: `${Math.max(4, item.checkouts * 2.5)}px`,
                          }}
                          className="w-full max-w-[12px] rounded-t-sm bg-[#1e3a8a] transition group-hover:bg-[#1d4ed8]"
                          title={`Checkouts: ${item.checkouts}`}
                        />
                        <div
                          style={{
                            height: `${Math.max(4, item.returns * 2.5)}px`,
                          }}
                          className="w-full max-w-[12px] rounded-t-sm bg-amber-400 transition group-hover:bg-amber-300"
                          title={`Returns: ${item.returns}`}
                        />
                      </div>
                      <span className="font-mono text-[10px] font-bold uppercase text-slate-500">
                        {item.day}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-6 text-center">
                  <Calendar className="mb-2 h-6 w-6 text-slate-400" />
                  <div className="text-xs font-bold text-[#101b30]">
                    No rental activity this week
                  </div>
                  <p className="mt-0.5 max-w-xs text-[11px] text-[#5c687e]">
                    Scheduled pickup and return dates will graph here.
                  </p>
                </div>
              )}
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}

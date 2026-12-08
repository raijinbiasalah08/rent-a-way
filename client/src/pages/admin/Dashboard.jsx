import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BarChart3,
  CalendarDays,
  CheckCircle2,
  Flag,
  MessageSquare,
  Package,
  QrCode,
  ShieldCheck,
  Users,
} from "lucide-react";
import api from "../../api/axios";
import { getAdminRentals, getStats, getSummary } from "../../api/admin";
import { apiAssetUrl } from "../../config";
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
  return { lead: "Everything looks calm", accent: "across Roxas." };
}

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [summary, setSummary] = useState(null);
  const [rentals, setRentals] = useState([]);
  const [spotlight, setSpotlight] = useState([]);
  const [walletReceiver, setWalletReceiver] = useState(undefined);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("All");
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    let current = true;
    Promise.allSettled([
      getStats(),
      getAdminRentals(),
      getSummary(),
      api.get("/admin/products", { params: { limit: 4, status: "active" } }),
      api.get("/admin/wallet", { params: { page: 1, limit: 1 } }),
    ]).then(([statsRes, rentalsRes, summaryRes, productsRes, walletRes]) => {
      if (!current) return;
      if (statsRes.status === "fulfilled")
        setStats(statsRes.value.data?.data || {});
      if (rentalsRes.status === "fulfilled")
        setRentals(rentalsRes.value.data?.data || []);
      if (summaryRes.status === "fulfilled")
        setSummary(summaryRes.value.data?.data || null);
      if (productsRes.status === "fulfilled") {
        const items =
          productsRes.value.data?.data?.products ||
          productsRes.value.data?.data ||
          [];
        setSpotlight(Array.isArray(items) ? items.slice(0, 4) : []);
      }
      if (walletRes.status === "fulfilled") {
        setWalletReceiver(walletRes.value.data?.receiver || null);
      } else {
        setWalletReceiver(null);
      }
      setLoadError(
        [statsRes, rentalsRes].some((r) => r.status === "rejected"),
      );
      setLoading(false);
    });
    return () => {
      current = false;
    };
  }, []);

  const filtered = useMemo(
    () => rentals.filter((rental) => isInTab(rental.status, activeTab)),
    [rentals, activeTab],
  );

  const tabCounts = useMemo(() => {
    const counts = {};
    for (const tab of TABS) {
      counts[tab] = rentals.filter((r) => isInTab(r.status, tab)).length;
    }
    return counts;
  }, [rentals]);

  const userCounts = summary?.users || {};
  const productCounts = summary?.products || {};
  const openComplaints = Number(stats?.openComplaints || 0);
  const pendingRentals = Number(stats?.pendingRentals || 0);
  const activeRentals = Number(stats?.activeRentals || 0);
  const totalUsers = stats?.totalUsers;
  const totalProducts = stats?.totalProducts;
  const hiddenProducts = Number(productCounts.inactive || 0);

  const needsQr = walletReceiver === null;
  const readiness = needsQr ? 75 : 100;

  return (
    <WorkspacePage
      title={
        <AdminHeadline
          page="Overview"
          eyebrow="Admin Overview"
          {...headline(stats)}
        />
      }
      action={
        <div className="flex flex-wrap items-center gap-2">
          <Link to="/admin/products" className="daybook-link">
            Listings
          </Link>
          <Link to="/admin/users" className="daybook-primary">
            Manage users <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>
      }
    >
      {loadError && (
        <p
          role="alert"
          className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
        >
          Some overview data could not be loaded. You can still open each
          section from the navigation bar.
        </p>
      )}

      {/* Compact Marketplace Status Banner + 4-Tile KPI Strip */}
      <section
        aria-label="Marketplace summary"
        aria-busy={loading}
        className="grid gap-3.5"
      >
        <div className="studio-status-banner">
          <div className="min-w-0">
            <div className="mb-1.5 flex flex-wrap items-center gap-2">
              <span className="studio-chip studio-chip--gold-dark">
                {openComplaints > 0
                  ? `${openComplaints} open ${openComplaints === 1 ? "issue" : "issues"}`
                  : `${readiness}% ready`}
              </span>
              <span className="text-xs font-semibold text-slate-300">
                {openComplaints > 0
                  ? "Needs Attention"
                  : needsQr
                    ? "Setup Readiness"
                    : "Marketplace Status"}
              </span>
            </div>
            <h2 className="text-lg font-extrabold tracking-tight text-white sm:text-xl">
              {openComplaints > 0
                ? `${openComplaints} open ${openComplaints === 1 ? "complaint" : "complaints"} to review`
                : needsQr
                  ? "Connect your GCash receiving QR"
                  : "All systems ready across Roxas"}
            </h2>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-300 sm:text-sm">
              {openComplaints > 0
                ? "Review user reports to keep the Roxas marketplace healthy."
                : needsQr
                  ? "Final step so suppliers can pay for subscription plans directly."
                  : `${formatNumber(activeRentals)} active rentals · ${formatNumber(pendingRentals)} pending requests right now.`}
            </p>
          </div>

          <div className="shrink-0">
            {openComplaints > 0 ? (
              <Link to="/admin/complaints" className="studio-gold-btn">
                Review complaints <ArrowRight size={15} aria-hidden="true" />
              </Link>
            ) : needsQr ? (
              <Link to="/admin/wallet" className="studio-gold-btn">
                <QrCode size={15} aria-hidden="true" />
                Set up GCash QR <ArrowRight size={15} aria-hidden="true" />
              </Link>
            ) : (
              <Link to="/admin/reports" className="studio-gold-btn">
                View reports <ArrowRight size={15} aria-hidden="true" />
              </Link>
            )}
          </div>
        </div>

        {/* 4-Card KPI Strip (4 cols desktop, 2x2 compact grid mobile) */}
        <div className="studio-kpi-strip">
          <Link to="/admin/users" className="studio-kpi-card">
            <div className="studio-kpi-head">
              <span className="studio-kpi-label">Community</span>
              <span className="studio-kpi-icon bg-blue-50 text-blue-800">
                <Users size={15} aria-hidden="true" />
              </span>
            </div>
            <div className="studio-kpi-value">
              {loading && totalUsers == null
                ? "…"
                : formatNumber(Number(totalUsers || 0))}
            </div>
            <div className="studio-kpi-meta">
              {userCounts.suspended > 0 ? (
                <span className="studio-chip studio-chip--red">
                  {formatNumber(userCounts.suspended)} Suspended
                </span>
              ) : userCounts.supplier != null ? (
                <span className="studio-chip studio-chip--blue">
                  {formatNumber(userCounts.supplier)} Suppliers
                </span>
              ) : (
                <span className="studio-chip studio-chip--green">
                  All active
                </span>
              )}
            </div>
          </Link>

          <Link to="/admin/products" className="studio-kpi-card">
            <div className="studio-kpi-head">
              <span className="studio-kpi-label">Listings</span>
              <span className="studio-kpi-icon bg-amber-50 text-amber-700">
                <Package size={15} aria-hidden="true" />
              </span>
            </div>
            <div className="studio-kpi-value">
              {loading && totalProducts == null
                ? "…"
                : formatNumber(Number(totalProducts || 0))}
            </div>
            <div className="studio-kpi-meta">
              <span className="studio-chip studio-chip--green">
                {hiddenProducts > 0
                  ? `${formatNumber(hiddenProducts)} Hidden`
                  : "All live"}
              </span>
            </div>
          </Link>

          <Link to="/admin/rentals" className="studio-kpi-card">
            <div className="studio-kpi-head">
              <span className="studio-kpi-label">Rentals</span>
              <span className="studio-kpi-icon bg-emerald-50 text-emerald-700">
                <CalendarDays size={15} aria-hidden="true" />
              </span>
            </div>
            <div className="studio-kpi-value">
              {loading && stats == null
                ? "…"
                : formatNumber(activeRentals)}
            </div>
            <div className="studio-kpi-meta">
              <span
                className={`studio-chip ${pendingRentals > 0 ? "studio-chip--gold" : "studio-chip--slate"}`}
              >
                {formatNumber(pendingRentals)} Pending
              </span>
            </div>
          </Link>

          <Link to="/admin/complaints" className="studio-kpi-card">
            <div className="studio-kpi-head">
              <span className="studio-kpi-label">Complaints</span>
              <span
                className={`studio-kpi-icon ${openComplaints > 0 ? "bg-rose-50 text-rose-700" : "bg-slate-100 text-slate-600"}`}
              >
                <Flag size={15} aria-hidden="true" />
              </span>
            </div>
            <div className="studio-kpi-value">
              {loading && stats == null
                ? "…"
                : formatNumber(openComplaints)}
            </div>
            <div className="studio-kpi-meta">
              <span
                className={`studio-chip ${openComplaints > 0 ? "studio-chip--red" : "studio-chip--green"}`}
              >
                {openComplaints > 0 ? "Needs review" : "All clear"}
              </span>
            </div>
          </Link>
        </div>
      </section>

      {/* Main Lower 2-Column Bento Workspace */}
      <div className="studio-bento-main">
        {/* Left: Recent Rental Requests */}
        <section className="studio-card min-w-0">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-extrabold tracking-tight text-[#101b30] sm:text-lg">
                Recent rental requests
              </h2>
              <p className="text-xs text-slate-500">
                Latest bookings submitted by renters across Roxas
              </p>
            </div>
            <Link
              to="/admin/rentals"
              className="shrink-0 text-xs font-bold text-[#233f91] hover:underline"
            >
              View all &rarr;
            </Link>
          </div>

          <div className="mb-4">
            <AdminChips
              label="Filter recent requests by status"
              value={activeTab}
              onChange={setActiveTab}
              options={TABS.map((tab) => ({
                value: tab,
                label: tab,
                count: loading ? undefined : tabCounts[tab],
              }))}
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
              <div className="mt-4 flex justify-end">
                <Link to="/admin/rentals" className="daybook-link">
                  View all rentals <ArrowRight size={15} aria-hidden="true" />
                </Link>
              </div>
            </>
          ) : (
            <div className="daybook-empty">
              <span className="daybook-empty-icon">
                <CalendarDays size={20} aria-hidden="true" />
              </span>
              <h2>
                {rentals.length
                  ? `No ${activeTab.toLowerCase()} requests`
                  : "No rental requests yet"}
              </h2>
              <p>
                {rentals.length
                  ? "Choose another status filter to view other bookings."
                  : "New customer bookings will appear here automatically as renters reserve items."}
              </p>
              <div className="mt-1 flex flex-wrap justify-center gap-2">
                {rentals.length ? (
                  <button
                    type="button"
                    onClick={() => setActiveTab("All")}
                    className="daybook-link"
                  >
                    Show all requests
                  </button>
                ) : (
                  <Link to="/admin/products" className="daybook-link">
                    Review live listings{" "}
                    <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                )}
              </div>
            </div>
          )}
        </section>

        {/* Right: Quick Actions + Live Listings Spotlight */}
        <div className="flex min-w-0 flex-col gap-4">
          <section className="studio-card">
            <h2 className="mb-3 text-base font-extrabold tracking-tight text-[#101b30]">
              Quick workspace actions
            </h2>
            <div className="studio-quick-grid">
              <Link to="/messages" className="studio-quick-tile">
                <span className="studio-kpi-icon bg-blue-50 text-[#233f91]">
                  <MessageSquare size={16} aria-hidden="true" />
                </span>
                <span className="studio-quick-title">Messages</span>
                <span className="studio-quick-sub">Admin inbox</span>
              </Link>

              <Link to="/admin/wallet" className="studio-quick-tile">
                <span
                  className={`studio-kpi-icon ${needsQr ? "bg-amber-50 text-amber-700" : "bg-emerald-50 text-emerald-700"}`}
                >
                  {needsQr ? (
                    <QrCode size={16} aria-hidden="true" />
                  ) : (
                    <CheckCircle2 size={16} aria-hidden="true" />
                  )}
                </span>
                <span className="studio-quick-title">Admin wallet</span>
                <span className="studio-quick-sub">
                  {needsQr ? "Set up GCash QR" : "GCash ready"}
                </span>
              </Link>

              <Link to="/admin/reports" className="studio-quick-tile">
                <span className="studio-kpi-icon bg-violet-50 text-violet-700">
                  <BarChart3 size={16} aria-hidden="true" />
                </span>
                <span className="studio-quick-title">Reports</span>
                <span className="studio-quick-sub">Revenue &amp; trends</span>
              </Link>

              <Link to="/admin/settings" className="studio-quick-tile">
                <span className="studio-kpi-icon bg-slate-100 text-slate-700">
                  <ShieldCheck size={16} aria-hidden="true" />
                </span>
                <span className="studio-quick-title">Settings</span>
                <span className="studio-quick-sub">Account &amp; security</span>
              </Link>
            </div>
          </section>

          <section className="studio-card">
            <div className="mb-3.5 flex items-center justify-between gap-2">
              <h2 className="text-base font-extrabold tracking-tight text-[#101b30]">
                Live listings spotlight
              </h2>
              <Link
                to="/admin/products"
                className="text-xs font-bold text-[#233f91] hover:underline"
              >
                View all &rarr;
              </Link>
            </div>

            {spotlight.length ? (
              <div className="studio-spotlight-grid">
                {spotlight.map((item) => (
                  <Link
                    key={item.id}
                    to={`/product/${item.id}`}
                    className="studio-spotlight-item"
                  >
                    <img
                      src={
                        item.primary_image
                          ? apiAssetUrl(item.primary_image)
                          : "/placeholder.svg"
                      }
                      alt=""
                      loading="lazy"
                      className="h-11 w-11 shrink-0 rounded-xl border border-slate-200 bg-slate-100 object-cover"
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = "/placeholder.svg";
                      }}
                    />
                    <div className="min-w-0">
                      <div className="truncate text-sm font-bold text-[#101b30]">
                        {item.title}
                      </div>
                      <div className="truncate text-xs text-slate-500">
                        ₱{Number(item.price_per_day || 0).toLocaleString("en-PH")}
                        /d · {item.category || "Rental"}
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-6 text-center">
                <p className="text-sm font-medium text-slate-600">
                  Published supplier listings will appear here.
                </p>
                <Link
                  to="/admin/products"
                  className="mt-2.5 inline-flex items-center gap-1 text-xs font-bold text-[#233f91] hover:underline"
                >
                  Open catalog <ArrowRight size={13} aria-hidden="true" />
                </Link>
              </div>
            )}
          </section>
        </div>
      </div>
    </WorkspacePage>
  );
}

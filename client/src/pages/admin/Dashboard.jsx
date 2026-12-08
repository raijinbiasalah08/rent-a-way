import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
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

      {/* Top 3-Card Bento Row */}
      <section
        aria-label="Marketplace summary"
        aria-busy={loading}
        className="studio-bento-top"
      >
        {/* Hero Readiness / Priority Card */}
        <div className="studio-card studio-card--hero flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-300">
              {openComplaints > 0
                ? "Needs Attention"
                : needsQr
                  ? "Setup Readiness"
                  : "Marketplace Status"}
            </span>
            <span className="studio-chip studio-chip--gold-dark">
              {openComplaints > 0
                ? `${openComplaints} open`
                : `${readiness}%`}
            </span>
          </div>

          <div>
            <h2 className="text-lg font-extrabold tracking-tight text-white">
              {openComplaints > 0
                ? `${openComplaints} open ${openComplaints === 1 ? "complaint" : "complaints"} to review`
                : needsQr
                  ? "Connect your GCash QR"
                  : "All systems ready"}
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-slate-300">
              {openComplaints > 0
                ? "Review user reports to keep the Roxas marketplace healthy."
                : needsQr
                  ? "Final step so suppliers can pay for subscription plans directly."
                  : `${formatNumber(activeRentals)} active rentals and ${formatNumber(pendingRentals)} pending requests right now.`}
            </p>
          </div>

          <div>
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

        {/* Community Size Bento Card */}
        <Link
          to="/admin/users"
          className="studio-card flex flex-col justify-between gap-4 transition hover:-translate-y-0.5 hover:border-slate-300"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Community Size
            </span>
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-blue-50 text-blue-800">
              <Users size={17} aria-hidden="true" />
            </span>
          </div>
          <div className="studio-metric-big">
            {totalUsers == null ? "—" : formatNumber(Number(totalUsers))}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {userCounts.supplier != null && (
              <span className="studio-chip studio-chip--blue">
                {formatNumber(userCounts.supplier)} Suppliers
              </span>
            )}
            {userCounts.customer != null && (
              <span className="studio-chip studio-chip--slate">
                {formatNumber(userCounts.customer)} Renters
              </span>
            )}
            {userCounts.suspended > 0 ? (
              <span className="studio-chip studio-chip--red">
                {formatNumber(userCounts.suspended)} Suspended
              </span>
            ) : (
              <span className="studio-chip studio-chip--green">
                All active
              </span>
            )}
          </div>
        </Link>

        {/* Active Catalog & Operations Bento Card */}
        <Link
          to="/admin/products"
          className="studio-card flex flex-col justify-between gap-4 transition hover:-translate-y-0.5 hover:border-slate-300"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Active Catalog
            </span>
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-amber-50 text-amber-700">
              <Package size={17} aria-hidden="true" />
            </span>
          </div>
          <div className="studio-metric-big">
            {totalProducts == null ? "—" : formatNumber(Number(totalProducts))}
          </div>
          <div className="flex flex-wrap gap-1.5">
            <span className="studio-chip studio-chip--green">
              {hiddenProducts > 0
                ? `${formatNumber(hiddenProducts)} Hidden`
                : "All Live"}
            </span>
            <span className="studio-chip studio-chip--gold">
              {formatNumber(pendingRentals)} Pending
            </span>
            <span className="studio-chip studio-chip--slate">
              {formatNumber(openComplaints)} Issues
            </span>
          </div>
        </Link>
      </section>

      {/* Main Lower 2-Column Bento Workspace */}
      <div className="studio-bento-main">
        {/* Left: Recent Rental Requests */}
        <section className="studio-card">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-[#101b30]">
                Recent rental requests
              </h2>
              <p className="text-xs text-slate-500">
                Latest bookings submitted by renters across Roxas
              </p>
            </div>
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
              <div className="mt-4 flex justify-end">
                <Link to="/admin/rentals" className="daybook-link">
                  View all rentals <ArrowRight size={15} aria-hidden="true" />
                </Link>
              </div>
            </>
          ) : (
            <div className="daybook-empty">
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-amber-50 text-amber-700">
                <CalendarDays size={20} aria-hidden="true" />
              </span>
              <h2>
                {rentals.length
                  ? "No recent requests with this status"
                  : "No rental requests yet"}
              </h2>
              <p>
                {rentals.length
                  ? "Choose another status filter to see more requests."
                  : "New customer requests will appear here as renters make bookings."}
              </p>
              <Link to="/admin/products" className="daybook-link">
                Review live listings <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </div>
          )}
        </section>

        {/* Right: Live Listings Spotlight + Quick Shortcuts */}
        <div className="flex flex-col gap-4">
          <section className="studio-card">
            <div className="mb-4 flex items-center justify-between gap-2">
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
              <p className="rounded-xl bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">
                Published supplier listings will appear here.
              </p>
            )}
          </section>

          <section className="studio-card">
            <h2 className="mb-3 text-base font-extrabold tracking-tight text-[#101b30]">
              Quick workspace actions
            </h2>
            <div className="grid gap-2">
              <Link
                to="/messages"
                className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-[#f7f8fa] px-4 py-3 text-sm font-semibold text-[#101b30] transition hover:border-slate-300 hover:bg-white"
              >
                <span className="flex items-center gap-2.5">
                  <MessageSquare size={16} className="text-[#233f91]" />
                  Open admin messages
                </span>
                <ArrowRight size={15} className="text-slate-400" />
              </Link>
              <Link
                to="/admin/wallet"
                className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-[#f7f8fa] px-4 py-3 text-sm font-semibold text-[#101b30] transition hover:border-slate-300 hover:bg-white"
              >
                <span className="flex items-center gap-2.5">
                  {needsQr ? (
                    <QrCode size={16} className="text-amber-600" />
                  ) : (
                    <CheckCircle2 size={16} className="text-emerald-600" />
                  )}
                  {needsQr ? "Set up GCash receiving QR" : "Manage admin wallet"}
                </span>
                <ArrowRight size={15} className="text-slate-400" />
              </Link>
              <Link
                to="/admin/settings"
                className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-[#f7f8fa] px-4 py-3 text-sm font-semibold text-[#101b30] transition hover:border-slate-300 hover:bg-white"
              >
                <span className="flex items-center gap-2.5">
                  <ShieldCheck size={16} className="text-slate-600" />
                  Account &amp; security settings
                </span>
                <ArrowRight size={15} className="text-slate-400" />
              </Link>
            </div>
          </section>
        </div>
      </div>
    </WorkspacePage>
  );
}

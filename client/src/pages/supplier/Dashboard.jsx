import RentalStatusMark, { RentalApprovalIcon } from "../../components/RentalStatusMark";
import { useState, useEffect, useMemo, useRef } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { getRentals, updateRentalStatus } from "../../api/rentals";
import { getProducts } from "../../api/products";
import { updateProfile } from "../../api/auth";
import api from "../../api/axios";
import LoadingSpinner from "../../components/LoadingSpinner";
import LocationPicker from "../../components/LocationPicker";
import {
  isWithinRoxas,
  ROXAS_BARANGAYS,
  formatRoxasAddress,
} from "../../utils/roxasLocation";
import { apiAssetUrl } from "../../config";
import focusRentalStatus from "../../utils/focusRentalStatus";
import toast from "react-hot-toast";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import {
  LayoutDashboard,
  Store,
  Package,
  Compass,
  FolderOpen,
  Calendar,
  MessageSquare,
  Bookmark,
  Users,
  FileText,
  Settings,
  Search,
  Moon,
  Bell,
  Check,
  CheckCircle2,
  Clock,
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  TrendingUp,
  TrendingDown,
  Plus,
  Eye,
  ExternalLink,
  ChevronRight,
  ChevronLeft,
  MapPin,
  X,
  Loader2,
  CheckCheck,
  XCircle,
  Phone,
  Mail,
  User,
  ShieldCheck,
  Clock3,
} from "lucide-react";

const STATUS_STYLES = {
  pending: "bg-amber-50 text-amber-800 border-amber-200",
  approved: "bg-blue-50 text-blue-800 border-blue-200",
  active: "bg-emerald-50 text-emerald-800 border-emerald-200",
  completed: "bg-gray-100 text-gray-700 border-gray-200",
  rejected: "bg-rose-50 text-rose-700 border-rose-200",
  cancelled: "bg-rose-50 text-rose-700 border-rose-200",
};

export default function SupplierDashboard() {
  const { user, updateUser } = useAuth();

  const [dbRentals, setDbRentals] = useState([]);
  const [dbProducts, setDbProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedRental, setSelectedRental] = useState(null);
  const [actionLoading, setActionLoading] = useState(null);

  // Quick Location Management state for Roxas, Oriental Mindoro
  const [showLocationModal, setShowLocationModal] = useState(false);
  const [hubStep, setHubStep] = useState(1);
  const [pinInsideRoxas, setPinInsideRoxas] = useState(true);
  const [syncListings, setSyncListings] = useState(true);
  const [editBarangay, setEditBarangay] = useState(
    user?.barangay || "San Aquilino",
  );
  const [editStreet, setEditStreet] = useState("");
  const [editLandmark, setEditLandmark] = useState("");
  const [editLocation, setEditLocation] = useState(
    user?.address || "Brgy. San Aquilino, Roxas, Oriental Mindoro",
  );
  const [editCoords, setEditCoords] = useState(
    user?.latitude &&
      user?.longitude &&
      isWithinRoxas(user.latitude, user.longitude)
      ? [Number(user.latitude), Number(user.longitude)]
      : [12.5967, 121.4841],
  );
  const [savingLocation, setSavingLocation] = useState(false);

  useEffect(() => {
    if (showLocationModal) {
      setHubStep(1);
      setPinInsideRoxas(true);
    }
  }, [showLocationModal]);

  useEffect(() => {
    if (!showLocationModal) return;
    const onKeyDown = (event) => {
      if (event.key === "Escape" && !savingLocation) {
        setShowLocationModal(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showLocationModal, savingLocation]);

  useEffect(() => {
    if (user?.barangay) setEditBarangay(user.barangay);
    if (user?.address) setEditLocation(user.address);
    if (
      user?.latitude &&
      user?.longitude &&
      isWithinRoxas(user.latitude, user.longitude)
    ) {
      setEditCoords([Number(user.latitude), Number(user.longitude)]);
    }
  }, [user]);

  const latestFetch = useRef(0);
  const fetchData = () => {
    const request = ++latestFetch.current;
    Promise.all([getRentals(), api.get("/products/mine")])
      .then(([rentalsRes, productsRes]) => {
        if (request !== latestFetch.current) return;
        setDbRentals(rentalsRes.data?.data || []);
        setSummary(rentalsRes.data.summary || {});
        setDbProducts(productsRes.data?.data || []);
      })
      .catch((err) => {
        console.warn("Could not load supplier dashboard data:", err);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Supplier action handler (Approve / Reject / Handover / Complete)
  const handleStatusUpdate = async (event, rentalId, status, notes = "") => {
    focusRentalStatus(event, activeTab !== "All" && !selectedRental);
    setActionLoading(rentalId + status);
    try {
      const { data } = await updateRentalStatus(rentalId, status, notes);
      setDbRentals((rentals) => rentals.map((rental) =>
        rental.id === rentalId ? { ...rental, ...data.data } : rental,
      ));
      setSelectedRental((current) =>
        current?.id === rentalId ? { ...current, ...data.data } : current,
      );
      toast.success(
        status === "approved"
          ? "Rental approved! Renter has been notified."
          : status === "rejected"
            ? "Rental request declined."
            : status === "active"
              ? "Item handed over — Rental is now active!"
              : status === "completed"
                ? "Rental marked as completed & return verified!"
                : `Rental marked as ${status}`,
        data.data.status === "approved" && activeTab === "Pending"
          ? { icon: <RentalApprovalIcon animated /> }
          : undefined,
      );
      fetchData();
    } catch (err) {
      toast.error(
        err.response?.data?.message || "Failed to update rental status",
      );
    } finally {
      setActionLoading(null);
    }
  };

  // Location saving handler
  const handleSaveLocation = async () => {
    if (!editBarangay) {
      return toast.error("Please select an official Barangay in Roxas");
    }
    if (!editLocation.trim()) {
      return toast.error("Address cannot be empty");
    }
    if (
      !editCoords ||
      !editCoords[0] ||
      !editCoords[1] ||
      !isWithinRoxas(editCoords[0], editCoords[1])
    ) {
      return toast.error(
        "Only locations within Roxas, Oriental Mindoro are allowed.",
      );
    }
    setSavingLocation(true);
    try {
      const res = await updateProfile({
        name: (user?.name || "").trim(),
        ...(user?.phone != null ? { phone: String(user.phone) } : {}),
        barangay: editBarangay,
        address: editLocation.trim(),
        latitude: editCoords[0],
        longitude: editCoords[1],
        sync_listings: syncListings,
      });
      updateUser(
        res.data?.data || {
          barangay: editBarangay,
          address: editLocation.trim(),
          latitude: editCoords[0],
          longitude: editCoords[1],
        },
      );
      toast.success(
        syncListings && dbProducts.length > 0
          ? `Pickup hub updated & synced across ${dbProducts.length} listing${dbProducts.length === 1 ? "" : "s"}!`
          : "Pickup hub updated in Roxas, Oriental Mindoro.",
      );
      setShowLocationModal(false);
      fetchData();
    } catch (err) {
      toast.error(
        err.response?.data?.message || "Failed to update pickup location",
      );
    } finally {
      setSavingLocation(false);
    }
  };

  // Format database rentals
  const allSupplierRentals = useMemo(() => {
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

  // Aggregate Metrics (pure real database values, 0 when empty)
  const [summary, setSummary] = useState({});
  const metrics = useMemo(() => {
    const pending = summary.pending || 0;
    const active = summary.active || 0;
    const approved = summary.approved || 0;
    const completed = summary.completed || 0;
    const totalListings = dbProducts.length;

    return {
      pending,
      active,
      approved,
      completed,
      totalListings,
      totalRequests: summary.total || 0,
    };
  }, [summary, dbProducts]);

  // Filter rentals by tab & search query
  const filteredRentals = useMemo(() => {
    return allSupplierRentals.filter((r) => {
      const matchesSearch =
        !searchQuery ||
        r.product_title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.customer_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.id?.toLowerCase().includes(searchQuery.toLowerCase());

      if (!matchesSearch) return false;

      if (activeTab === "All") return true;
      if (activeTab === "Pending") return r.status === "pending";
      if (activeTab === "Active") return r.status === "active";
      if (activeTab === "Approved") return r.status === "approved";
      if (activeTab === "Completed")
        return r.status === "completed" || r.status === "returned";
      if (activeTab === "Declined")
        return r.status === "rejected" || r.status === "cancelled";
      return true;
    });
  }, [allSupplierRentals, activeTab, searchQuery]);

  // Estimated rental value by product for Section 03 Chart (empty array if no revenue)
  const bookingCounts = useMemo(() => {
    const map = {};
    allSupplierRentals
      .filter((r) =>
        ["approved", "active", "completed", "returned"].includes(r.status),
      )
      .forEach((r) => {
        const title = r.product_title || "Equipment Item";
        if (!map[title]) map[title] = { title, bookings: 0, count: 0 };
        map[title].bookings += 1;
        map[title].count += 1;
      });
    return Object.values(map)
      .sort((a, b) => b.bookings - a.bookings)
      .slice(0, 5);
  }, [allSupplierRentals]);

  const supplierTabs = ["All", "Pending", "Active", "Approved", "Completed", "Declined"];
  const tabCounts = useMemo(() => {
    const map = {};
    for (const tab of supplierTabs) {
      map[tab] = allSupplierRentals.filter((r) => {
        if (tab === "All") return true;
        if (tab === "Declined") return r.status === "rejected" || r.status === "cancelled";
        return r.status === tab.toLowerCase();
      }).length;
    }
    return map;
  }, [allSupplierRentals]);

  return (
    <div className="ledger-dashboard">
      <div className="ledger-content">
        <header className="workspace-page-head flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <span className="studio-eyebrow block">Supplier workspace</span>
            <h1 className="break-words">
              {metrics.pending > 0 ? (
                <>
                  {metrics.pending}{" "}
                  {metrics.pending === 1 ? "request is" : "requests are"}{" "}
                  <em>waiting on you.</em>
                </>
              ) : metrics.active > 0 ? (
                <>
                  {metrics.active}{" "}
                  {metrics.active === 1 ? "rental is" : "rentals are"}{" "}
                  <em>active now.</em>
                </>
              ) : (
                <>
                  Everything looks ready <em>in Roxas.</em>
                </>
              )}
            </h1>
          </div>
        </header>

        {/* Compact Status Banner + 4-Card KPI Strip (4 cols desktop, 2x2 mobile) */}
        <section
          aria-label="Supplier overview summary"
          aria-busy={loading}
          className="grid gap-3.5"
        >
          <div className="studio-status-banner">
            <div className="min-w-0">
              <div className="mb-1.5 flex flex-wrap items-center gap-2">
                <span className="studio-chip studio-chip--gold-dark">
                  {metrics.pending > 0
                    ? `${metrics.pending} pending`
                    : `${metrics.totalListings} live listings`}
                </span>
                <span className="text-xs font-semibold text-slate-300">
                  {user?.barangay
                    ? `Pickup: Brgy. ${user.barangay}, Roxas`
                    : "Roxas Supplier Hub"}
                </span>
              </div>
              <h2 className="text-lg font-extrabold tracking-tight text-white sm:text-xl">
                {metrics.pending > 0
                  ? `${metrics.pending} booking ${metrics.pending === 1 ? "request needs" : "requests need"} your approval`
                  : metrics.totalListings > 0
                    ? "Your catalog is live across Roxas"
                    : "Publish your first item to start earning"}
              </h2>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-300 sm:text-sm">
                {metrics.active} active rentals · {metrics.completed} completed
                handovers so far.
              </p>
            </div>

            <div className="shrink-0">
              {metrics.pending > 0 ? (
                <Link to="/supplier/rentals" className="studio-gold-btn">
                  Review requests <ArrowRight size={15} aria-hidden="true" />
                </Link>
              ) : (
                <Link to="/supplier/products/new" className="studio-gold-btn">
                  <Plus size={15} aria-hidden="true" />
                  Add equipment <ArrowRight size={15} aria-hidden="true" />
                </Link>
              )}
            </div>
          </div>

          <div className="studio-kpi-strip">
            <Link to="/supplier/products" className="studio-kpi-card">
              <div className="studio-kpi-head">
                <span className="studio-kpi-label">Listings</span>
                <span className="studio-kpi-icon bg-amber-50 text-amber-700">
                  <Package size={15} aria-hidden="true" />
                </span>
              </div>
              <div className="studio-kpi-value">
                {loading ? "…" : metrics.totalListings}
              </div>
              <div className="studio-kpi-meta">
                <span className="studio-chip studio-chip--green">Catalog</span>
              </div>
            </Link>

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
                  {metrics.pending > 0 ? "Needs review" : "All caught up"}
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
                  <CalendarDays size={15} aria-hidden="true" />
                </span>
              </div>
              <div className="studio-kpi-value">
                {loading ? "…" : metrics.active}
              </div>
              <div className="studio-kpi-meta">
                <span className="studio-chip studio-chip--green">Out now</span>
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
                <span className="studio-chip studio-chip--blue">Verified</span>
              </div>
            </button>
          </div>
        </section>

        {/* Main 2-Column Studio Bento: Requests Left + Quick Actions Right */}
        <div className="studio-bento-main">
          <section
            tabIndex={-1}
            aria-label="Rental requests and active bookings"
            className="studio-card ledger-rentals min-w-0"
          >
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-extrabold tracking-tight text-[#101b30] sm:text-lg">
                  Rental requests &amp; bookings
                </h2>
                <p className="text-xs text-[#5c687e]">
                  {filteredRentals.length}{" "}
                  {filteredRentals.length === 1 ? "booking" : "bookings"} in view
                </p>
              </div>
              <Link
                to="/supplier/rentals"
                className="shrink-0 text-xs font-bold text-[#233f91] hover:underline"
              >
                View all &rarr;
              </Link>
            </div>

            <fieldset className="mb-4 min-w-0">
              <legend className="sr-only">Filter supplier requests</legend>
              <div className="daybook-words">
                {supplierTabs.map((tab) => (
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

            {/* Data Table */}
            <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white">
              <div className="overflow-x-auto">
                <table
                  className={`workspace-bookings w-full border-collapse text-left ${filteredRentals.length ? "ledger-data-table" : ""}`}
                >
                  <thead
                    className={
                      filteredRentals.length
                        ? undefined
                        : "hidden sm:table-header-group"
                    }
                  >
                    <tr className="border-b border-gray-100 bg-gray-50/75 text-[11px] font-bold text-gray-400 uppercase tracking-wider">
                      <th className="py-3 px-4">Equipment &amp; Renter</th>
                      <th className="py-3 px-3">Duration</th>
                      <th className="py-3 px-3">Dates</th>
                      <th className="py-3 px-3">Value</th>
                      <th className="py-3 px-3">Status</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 text-xs">
                    {loading ? (
                      <tr>
                        <td colSpan={6}>
                          <div className="py-12 flex flex-col items-center justify-center">
                            <LoadingSpinner />
                            <p className="text-xs text-gray-400 mt-3">
                              Loading supplier bookings…
                            </p>
                          </div>
                        </td>
                      </tr>
                    ) : filteredRentals.length === 0 ? (
                      <tr>
                        <td colSpan={6}>
                          <div className="daybook-empty !border-0 !bg-transparent">
                            <span className="daybook-empty-icon">
                              <FolderOpen size={20} aria-hidden="true" />
                            </span>
                            <h2>
                              {activeTab === "All"
                                ? "No rental requests yet"
                                : `No ${activeTab.toLowerCase()} requests`}
                            </h2>
                            <p>
                              {activeTab === "All"
                                ? "Customer requests will appear here automatically as renters book your listings."
                                : "Try selecting another status filter to view other bookings."}
                            </p>
                            <div className="mt-1 flex flex-wrap justify-center gap-2">
                              {activeTab !== "All" ? (
                                <button
                                  type="button"
                                  onClick={() => setActiveTab("All")}
                                  className="daybook-link"
                                >
                                  Show all requests
                                </button>
                              ) : (
                                <Link
                                  to="/supplier/products"
                                  className="daybook-link"
                                >
                                  Review my inventory{" "}
                                  <ArrowRight size={14} aria-hidden="true" />
                                </Link>
                              )}
                            </div>
                          </div>
                        </td>
                      </tr>
                    ) : (
                    filteredRentals.map((rental) => (
                      <tr
                        key={rental.id}
                        className="hover:bg-amber-50/30 transition group"
                      >
                        {/* Equipment & Renter */}
                        <td data-label="Listing and renter" className="py-4 px-5">
                          <div className="flex items-center gap-3.5">
                            <div className="w-11 h-11 rounded-xl bg-gray-100 border border-gray-200 overflow-hidden flex-shrink-0 flex items-center justify-center text-gray-400 shadow-2xs">
                              {rental.primary_image ? (
                                <img
                                  src={apiAssetUrl(rental.primary_image)}
                                  alt={rental.product_title}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <Package className="w-5 h-5 text-gray-400" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <div className="font-bold text-gray-900 truncate">
                                {rental.product_title}
                              </div>
                              <div className="text-[11px] text-gray-500 mt-0.5">
                                Renter:{" "}
                                <strong className="text-gray-700">
                                  {rental.customer_name || "Customer"}
                                </strong>{" "}
                                {rental.barangay && `· ${rental.barangay}`}
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* Duration */}
                        <td data-label="Duration" className="py-4 px-4 font-mono font-medium text-gray-700">
                          <span className="px-2.5 py-1 rounded-lg bg-gray-100 text-gray-700 font-bold text-[11px]">
                            {rental.duration_days || 1} day
                            {rental.duration_days > 1 ? "s" : ""}
                          </span>
                        </td>

                        {/* Dates */}
                        <td data-label="Dates" className="py-4 px-4 text-gray-600">
                          <div className="font-medium text-gray-800">
                            {rental.start_date
                              ? new Date(rental.start_date).toLocaleDateString(
                                  "en-US",
                                  {
                                    month: "short",
                                    day: "numeric",
                                  },
                                )
                              : "—"}
                            <span className="text-gray-400 mx-1">→</span>
                            {rental.end_date
                              ? new Date(rental.end_date).toLocaleDateString(
                                  "en-US",
                                  {
                                    month: "short",
                                    day: "numeric",
                                    year: "numeric",
                                  },
                                )
                              : "—"}
                          </div>
                        </td>

                        {/* Total Estimated rental value */}
                        <td data-label="Estimated value" className="py-4 px-4 font-mono font-bold text-gray-900 text-sm">
                          ₱{(rental.total_price || 0).toLocaleString()}
                        </td>

                        {/* Status */}
                        <td data-label="Status" className="py-4 px-4">
                          <span
                            role="status"
                            tabIndex={-1}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wide border ${STATUS_STYLES[rental.status] || STATUS_STYLES.pending}`}
                          >
                            <RentalStatusMark status={rental.status} dotClass="w-1.5 h-1.5 rounded-full bg-current" />
                            {rental.status}
                          </span>
                        </td>

                        {/* Supplier Quick Actions */}
                        <td data-label="Actions" className="py-4 px-5 text-right">
                          <div className="inline-flex items-center justify-end gap-2">
                            {rental.status === "pending" ? (
                              <>
                                <button
                                  type="button"
                                  onClick={(event) =>
                                    handleStatusUpdate(event, rental.id, "approved")
                                  }
                                  disabled={
                                    actionLoading === rental.id + "approved"
                                  }
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-2xs transition cursor-pointer disabled:opacity-60"
                                  title="Approve rental request"
                                >
                                  {actionLoading === rental.id + "approved" ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  ) : (
                                    <Check className="w-3.5 h-3.5" />
                                  )}
                                  <span>Approve</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={(event) =>
                                    handleStatusUpdate(event, rental.id, "rejected")
                                  }
                                  disabled={
                                    actionLoading === rental.id + "rejected"
                                  }
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-xs transition cursor-pointer disabled:opacity-60"
                                  title="Decline request"
                                >
                                  {actionLoading === rental.id + "rejected" ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  ) : (
                                    <X className="w-3.5 h-3.5" />
                                  )}
                                  <span>Decline</span>
                                </button>
                              </>
                            ) : rental.status === "approved" ? (
                              <button
                                type="button"
                                onClick={(event) =>
                                  handleStatusUpdate(event, rental.id, "active")
                                }
                                disabled={
                                  actionLoading === rental.id + "active"
                                }
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-2xs transition cursor-pointer"
                                title="Mark item as picked up by renter"
                              >
                                {actionLoading === rental.id + "active" ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <Package className="w-3.5 h-3.5" />
                                )}
                                <span>Hand Over</span>
                              </button>
                            ) : rental.status === "active" ? (
                              <button
                                type="button"
                                onClick={(event) =>
                                  handleStatusUpdate(event, rental.id, "completed")
                                }
                                disabled={
                                  actionLoading === rental.id + "completed"
                                }
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-900 text-white font-bold text-xs shadow-2xs transition cursor-pointer"
                                title="Verify return and complete rental"
                              >
                                {actionLoading === rental.id + "completed" ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <CheckCheck className="w-3.5 h-3.5" />
                                )}
                                <span>Verify Return</span>
                              </button>
                            ) : null}

                            <button
                              type="button"
                              onClick={() => setSelectedRental(rental)}
                              className="p-1.5 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition cursor-pointer"
                              title="View Full Rental Agreement"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                  </tbody>
                </table>
              </div>
            </div>
          </section>

          {/* Right: 2x2 Quick Workspace Actions */}
          <div className="flex min-w-0 flex-col gap-4">
            <section className="studio-card">
              <h2 className="mb-3 text-base font-extrabold tracking-tight text-[#101b30]">
                Quick workspace actions
              </h2>
              <div className="studio-quick-grid">
                <Link to="/supplier/products" className="studio-quick-tile">
                  <span className="studio-kpi-icon bg-amber-50 text-amber-700">
                    <Package size={16} aria-hidden="true" />
                  </span>
                  <span className="studio-quick-title">Inventory</span>
                  <span className="studio-quick-sub">
                    {metrics.totalListings} listings
                  </span>
                </Link>

                <Link to="/supplier/products/new" className="studio-quick-tile">
                  <span className="studio-kpi-icon bg-emerald-50 text-emerald-700">
                    <Plus size={16} aria-hidden="true" />
                  </span>
                  <span className="studio-quick-title">Add gear</span>
                  <span className="studio-quick-sub">Publish new item</span>
                </Link>

                <Link to="/messages" className="studio-quick-tile">
                  <span className="studio-kpi-icon bg-blue-50 text-[#233f91]">
                    <MessageSquare size={16} aria-hidden="true" />
                  </span>
                  <span className="studio-quick-title">Messages</span>
                  <span className="studio-quick-sub">Renter inbox</span>
                </Link>

                <button
                  type="button"
                  onClick={() => setShowLocationModal(true)}
                  className="studio-quick-tile text-left"
                >
                  <span className="studio-kpi-icon bg-slate-100 text-slate-700">
                    <MapPin size={16} aria-hidden="true" />
                  </span>
                  <span className="studio-quick-title">Pickup spot</span>
                  <span className="studio-quick-sub">
                    {user?.barangay ? `Brgy. ${user.barangay}` : "Set location"}
                  </span>
                </button>
              </div>
            </section>
          </div>
        </div>

        <section className="space-y-4">
          <div className="flex items-baseline gap-2.5">
            <h2 className="text-lg font-extrabold text-gray-900 tracking-tight">
              Operations &amp; Performance
            </h2>
            <span className="text-[10px] font-mono font-bold text-gray-400 tracking-widest uppercase ml-2 hidden sm:inline">
              Top performing equipment in Roxas
            </span>
          </div>

          {/* ── Top Earning Equipment Chart ── */}
          <div className="studio-card">
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h3 className="font-bold text-sm text-gray-900 flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-blue-600" />
                    Most Booked Equipment in Roxas
                  </h3>
                  <p className="text-[11px] text-gray-500 mt-0.5">
                    Number of approved and completed rental agreements
                  </p>
                </div>
                <Link
                  to="/supplier/products"
                  className="text-xs font-semibold text-blue-700 hover:underline"
                >
                  View Catalog →
                </Link>
              </div>

              {bookingCounts.length > 0 ? (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={bookingCounts}
                      layout="vertical"
                      margin={{ left: 10, right: 20 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        horizontal={false}
                        stroke="#f1f5f9"
                      />
                      <XAxis
                        type="number"
                        axisLine={false}
                        tickLine={false}
                        tickFormatter={(v) => v}
                        tick={{ fontSize: 11, fill: "#64748b" }}
                      />

                      <YAxis
                        type="category"
                        dataKey="title"
                        width={140}
                        axisLine={false}
                        tickLine={false}
                        tick={{
                          fontSize: 11,
                          fill: "#334155",
                          fontWeight: 600,
                        }}
                        tickFormatter={(v) =>
                          v?.length > 18 ? v.slice(0, 18) + "…" : v
                        }
                      />

                      <Tooltip
                        cursor={{ fill: "#f8fafc" }}
                        contentStyle={{
                          borderRadius: "12px",
                          border: "1px solid #e2e8f0",
                          boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.08)",
                        }}
                        formatter={(v) => [v, "Bookings"]}
                      />

                      <Bar
                        dataKey="bookings"
                        fill="#1e3a8a"
                        radius={[0, 6, 6, 0]}
                        barSize={22}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-64 flex flex-col items-center justify-center text-center p-6 border border-dashed border-gray-200 rounded-xl bg-gray-50/50">
                  <Package className="w-8 h-8 text-gray-300 mb-2" />
                  <div className="text-xs font-bold text-gray-700">
                    No bookings recorded yet
                  </div>
                  <p className="text-[11px] text-gray-400 max-w-xs mt-1">
                    Completed and active bookings will display your most booked
                    equipment here.
                  </p>
                </div>
              )}
          </div>
        </section>
      </div>

      {/* ══════════════════════════════════════════════════════════
           RENTAL DETAILS MODAL
        ══════════════════════════════════════════════════════════ */}
      {selectedRental && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div role="dialog" aria-labelledby="agreement-title" className="bg-white rounded-3xl w-full max-w-lg shadow-2xl border border-gray-200 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-6 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
              <div>
                <div className="text-[10px] font-bold text-amber-700 tracking-wider uppercase mb-1">
                  Agreement Details · {selectedRental.id}
                </div>
                <h3 id="agreement-title" className="text-lg font-extrabold text-gray-900">
                  {selectedRental.product_title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRental(null)}
                className="p-2 text-gray-400 hover:text-gray-600 rounded-xl hover:bg-gray-100 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto flex-1">
              <div className="flex items-center justify-between p-3.5 bg-gray-50 rounded-2xl border border-gray-200/70">
                <span className="text-xs font-medium text-gray-600">
                  Status
                </span>
                <span
                  role="status"
                  tabIndex={-1}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide border ${STATUS_STYLES[selectedRental.status] || STATUS_STYLES.pending}`}
                >
                  <RentalStatusMark key={selectedRental.id} status={selectedRental.status} dotClass="w-2 h-2 rounded-full bg-current" />
                  {selectedRental.status}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                  <span className="text-[10px] font-bold text-gray-400 uppercase">
                    Renter
                  </span>
                  <div className="font-bold text-gray-900 mt-1">
                    {selectedRental.customer_name || "Customer"}
                  </div>
                  <div className="text-gray-500 text-[11px] mt-0.5">
                    {selectedRental.barangay || "Roxas"}
                  </div>
                </div>

                <div className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                  <span className="text-[10px] font-bold text-gray-400 uppercase">
                    Duration
                  </span>
                  <div className="font-bold text-gray-900 mt-1">
                    {selectedRental.duration_days || 1} day(s)
                  </div>
                  <div className="text-gray-500 text-[11px] mt-0.5">
                    {selectedRental.start_date} → {selectedRental.end_date}
                  </div>
                </div>
              </div>

              <div className="p-3 bg-gray-50 rounded-xl border border-gray-100 space-y-1 text-xs">
                <div className="flex justify-between">
                  <span className="text-gray-500">Contact Mobile:</span>
                  <span className="font-bold text-gray-800">
                    {selectedRental.customer_phone || "0917 123 4567"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Contact Email:</span>
                  <span className="font-bold text-gray-800">
                    {selectedRental.customer_email || "renter@example.com"}
                  </span>
                </div>
                {selectedRental.notes && (
                  <div className="pt-2 mt-2 border-t border-gray-200">
                    <span className="text-gray-500 block text-[11px]">
                      Renter Notes:
                    </span>
                    <p className="text-gray-800 font-medium mt-0.5 italic text-xs">
                      "{selectedRental.notes}"
                    </p>
                  </div>
                )}
              </div>

              <div className="p-4 bg-blue-50/60 rounded-2xl border border-blue-200/80 flex items-center justify-between">
                <div>
                  <div className="text-[10px] font-bold text-blue-900 uppercase">
                    Total Rental Price
                  </div>
                  <div className="text-xl font-extrabold text-blue-950 font-mono">
                    ₱{(selectedRental.total_price || 0).toLocaleString()}
                  </div>
                </div>
                <span className="text-xs font-semibold text-blue-700 bg-white px-2.5 py-1 rounded-lg border border-blue-200">
                  Supplier confirmation required
                </span>
              </div>
            </div>

            <div className="p-5 border-t border-gray-100 bg-gray-50/50 flex items-center justify-end gap-3">
              {selectedRental.status === "pending" ? (
                <>
                  <button
                    type="button"
                    onClick={(event) =>
                      handleStatusUpdate(event, selectedRental.id, "rejected")
                    }
                    disabled={actionLoading === selectedRental.id + "rejected"}
                    className="px-4 py-2 text-xs font-bold text-rose-700 bg-white hover:bg-rose-50 border border-rose-200 rounded-xl transition cursor-pointer"
                  >
                    Decline Request
                  </button>
                  <button
                    type="button"
                    onClick={(event) =>
                      handleStatusUpdate(event, selectedRental.id, "approved")
                    }
                    disabled={actionLoading === selectedRental.id + "approved"}
                    className="px-5 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition shadow-xs cursor-pointer"
                  >
                    Approve Request
                  </button>
                </>
              ) : selectedRental.status === "approved" ? (
                <button
                  type="button"
                  onClick={(event) =>
                    handleStatusUpdate(event, selectedRental.id, "active")
                  }
                  disabled={actionLoading === selectedRental.id + "active"}
                  className="px-5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition shadow-xs cursor-pointer"
                >
                  Mark as Handed Over
                </button>
              ) : selectedRental.status === "active" ? (
                <button
                  type="button"
                  onClick={(event) =>
                    handleStatusUpdate(event, selectedRental.id, "completed")
                  }
                  disabled={actionLoading === selectedRental.id + "completed"}
                  className="px-5 py-2 text-xs font-bold text-white bg-gray-900 hover:bg-black rounded-xl transition shadow-xs cursor-pointer"
                >
                  Verify Return &amp; Complete
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setSelectedRental(null)}
                  className="px-5 py-2 text-xs font-bold text-gray-700 bg-white border border-gray-200 rounded-xl transition cursor-pointer"
                >
                  Close
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════
           LOCATION EDIT MODAL (Option B: 2-Step Precision Crosshair)
        ══════════════════════════════════════════════════════════ */}
      {showLocationModal && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 backdrop-blur-xs sm:items-center sm:p-4 animate-in fade-in duration-200"
          onClick={() => {
            if (!savingLocation) setShowLocationModal(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="supplier-hub-modal-title"
            className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-white shadow-2xl sm:rounded-3xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
              <div>
                <p className="text-[10.5px] font-extrabold uppercase tracking-[0.09em] text-[#966200]">
                  Roxas Municipal Pickup Hub
                </p>
                <h3
                  id="supplier-hub-modal-title"
                  className="mt-0.5 text-base font-extrabold tracking-tight text-[#101b30] sm:text-lg"
                >
                  Set Your Exact Pickup Point
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => {
                  if (!savingLocation) setShowLocationModal(false);
                }}
                className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-slate-200 bg-slate-50 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4 sm:px-6">
              <LocationPicker
                hideHeader={true}
                step={hubStep}
                onStepChange={setHubStep}
                onValidityChange={setPinInsideRoxas}
                barangay={editBarangay}
                street={editStreet}
                landmark={editLandmark}
                location={editLocation}
                latitude={editCoords ? editCoords[0] : null}
                longitude={editCoords ? editCoords[1] : null}
                required={true}
                onChange={({
                  barangay: newB,
                  street: newS,
                  landmark: newL,
                  location: newLoc,
                  latitude: newLat,
                  longitude: newLng,
                }) => {
                  setEditBarangay(newB);
                  setEditStreet(newS);
                  setEditLandmark(newL);
                  setEditLocation(newLoc);
                  if (newLat && newLng) {
                    setEditCoords([newLat, newLng]);
                  }
                }}
                extraStep2Content={
                  <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-slate-50 px-3.5 py-3">
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#101b30]">
                        {dbProducts.length > 0
                          ? dbProducts.length === 1
                            ? "Sync 1 active equipment listing"
                            : `Sync all ${dbProducts.length} active equipment listings`
                          : "Apply to future equipment listings"}
                      </div>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        {syncListings
                          ? "Updates your pickup address and map pin across your listings automatically."
                          : "Only updates your supplier profile hub; existing listings keep their current pin."}
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={syncListings}
                      onChange={(e) => setSyncListings(e.target.checked)}
                      className="sr-only"
                    />
                    <span
                      aria-hidden="true"
                      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                        syncListings ? "bg-[#101b30]" : "bg-slate-300"
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full transition-transform ${
                          syncListings
                            ? "translate-x-6 bg-[#ffc52f]"
                            : "translate-x-1 bg-white"
                        }`}
                      />
                    </span>
                  </label>
                }
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-100 bg-[#faf9f6] px-5 py-3.5 sm:px-6">
              {hubStep === 2 ? (
                <button
                  type="button"
                  onClick={() => setHubStep(1)}
                  disabled={savingLocation}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50 cursor-pointer"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  <span>Back to Map</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowLocationModal(false)}
                  disabled={savingLocation}
                  className="rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-600 transition hover:text-slate-900 cursor-pointer"
                >
                  Cancel
                </button>
              )}

              <div className="flex items-center gap-2">
                {hubStep === 2 && (
                  <button
                    type="button"
                    onClick={() => setShowLocationModal(false)}
                    disabled={savingLocation}
                    className="hidden rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-600 transition hover:text-slate-900 sm:inline-flex cursor-pointer"
                  >
                    Cancel
                  </button>
                )}

                {hubStep === 1 ? (
                  <button
                    type="button"
                    disabled={!pinInsideRoxas}
                    onClick={() => setHubStep(2)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#ffc52f] px-5 py-2.5 text-xs font-extrabold text-[#101b30] shadow-xs transition hover:bg-[#ffd159] disabled:opacity-50 cursor-pointer"
                  >
                    <span>Confirm Pin → Step 2</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleSaveLocation}
                    disabled={savingLocation || !pinInsideRoxas}
                    className="inline-flex items-center gap-2 rounded-full bg-[#101b30] px-5 py-2.5 text-xs font-extrabold text-white shadow-xs transition hover:bg-[#1f355f] disabled:opacity-50 cursor-pointer"
                  >
                    {savingLocation ? (
                      <Loader2 className="h-4 w-4 animate-spin text-[#ffc52f]" />
                    ) : null}
                    <span>
                      {savingLocation
                        ? syncListings
                          ? "Saving & Syncing…"
                          : "Saving Hub…"
                        : syncListings && dbProducts.length > 0
                          ? `Save & Sync ${dbProducts.length} Listing${dbProducts.length === 1 ? "" : "s"}`
                          : "Save Pickup Hub"}
                    </span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  ImagePlus,
  Loader2,
  MapPin,
  Save,
  Star,
  Trash2,
  X,
} from "lucide-react";
import WorkspacePage from "../../components/WorkspacePage";
import LocationPicker from "../../components/LocationPicker";
import {
  getProduct,
  updateProduct,
  uploadProductImage,
} from "../../api/products";
import api from "../../api/axios";
import { apiAssetUrl } from "../../config";
import { isWithinRoxas } from "../../utils/roxasLocation";

const CATEGORIES = [
  "Cameras & Drones",
  "Camping Equipment",
  "Sports Equipment",
  "Event Equipment",
  "Household Equipment",
  "School Project Equipment",
  "Vehicles",
  "Apartments",
];

const CATEGORY_MAP = {
  "Cameras & Drones": "Cameras",
  "Camping Equipment": "Camping",
  "Sports Equipment": "Sports",
  "Event Equipment": "Event",
  "Household Equipment": "Household",
  "School Project Equipment": "School",
  Vehicles: "Vehicles",
  Apartments: "Apartments",
};

const CATEGORY_REVERSE = Object.fromEntries(
  Object.entries(CATEGORY_MAP).map(([k, v]) => [v, k]),
);

const AVAILABILITY_OPTIONS = [
  {
    value: "available",
    label: "Available",
    dot: "bg-emerald-500",
    active: "border-emerald-500 bg-emerald-50 text-emerald-800",
    badge: "bg-emerald-50 text-emerald-700",
  },
  {
    value: "unavailable",
    label: "Unavailable",
    dot: "bg-rose-500",
    active: "border-rose-400 bg-rose-50 text-rose-800",
    badge: "bg-rose-50 text-rose-700",
  },
  {
    value: "maintenance",
    label: "Maintenance",
    dot: "bg-amber-500",
    active: "border-amber-400 bg-amber-50 text-amber-900",
    badge: "bg-amber-50 text-amber-800",
  },
  {
    value: "rented",
    label: "Rented out",
    dot: "bg-slate-500",
    active: "border-slate-500 bg-slate-100 text-slate-800",
    badge: "bg-slate-100 text-slate-700",
  },
];

export default function EditProduct() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    title: "",
    category: "",
    description: "",
    price_per_day: "",
    min_days: "1",
    max_days: "30",
    specs: "",
    availability: "available",
    location: "",
    barangay: "",
    latitude: null,
    longitude: null,
  });
  const [existingImages, setExistingImages] = useState([]);
  const [newImages, setNewImages] = useState([]);
  const [newPreviews, setNewPreviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [imageBusy, setImageBusy] = useState(false);
  const [draggingOver, setDraggingOver] = useState(false);
  const [dirty, setDirty] = useState(false);
  const previewsRef = useRef([]);

  useEffect(() => {
    previewsRef.current = newPreviews;
  }, [newPreviews]);

  useEffect(() => {
    return () => {
      previewsRef.current.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  const setField = (field) => (e) => {
    setDirty(true);
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  useEffect(() => {
    getProduct(id)
      .then((res) => {
        const p = res.data.data;
        setForm({
          title: p.title || "",
          category: CATEGORY_REVERSE[p.category] || p.category || "",
          description: p.description || "",
          price_per_day: p.price_per_day ?? "",
          min_days: String(p.min_days || "1"),
          max_days: String(p.max_days || "30"),
          specs: p.specs || "",
          availability: p.availability || "available",
          location: p.location || "",
          barangay: p.barangay || "",
          latitude: p.latitude ?? null,
          longitude: p.longitude ?? null,
        });
        setExistingImages(p.images || []);
        setDirty(false);
      })
      .catch(() => setError("Failed to load listing details."))
      .finally(() => setLoading(false));
  }, [id]);

  const addFiles = (fileList) => {
    const files = Array.from(fileList || []).filter((file) =>
      file.type.startsWith("image/"),
    );
    if (!files.length) return;
    const total = existingImages.length + newImages.length + files.length;
    if (total > 5) {
      setError("Maximum 5 images total.");
      return;
    }
    setError("");
    setDirty(true);
    setNewImages((prev) => [...prev, ...files]);
    setNewPreviews((prev) => [
      ...prev,
      ...files.map((f) => URL.createObjectURL(f)),
    ]);
  };

  const handleNewImages = (e) => {
    addFiles(e.target.files);
    e.target.value = "";
  };

  const removeNewImage = (index) => {
    setDirty(true);
    setNewImages((prev) => prev.filter((_, idx) => idx !== index));
    setNewPreviews((prev) => {
      const removed = prev[index];
      if (removed) URL.revokeObjectURL(removed);
      return prev.filter((_, idx) => idx !== index);
    });
  };

  const deleteExistingImage = async (imageId) => {
    setImageBusy(true);
    setError("");
    try {
      await api.delete(`/products/${id}/images/${imageId}`);
      setExistingImages((await getProduct(id)).data.data.images || []);
    } catch {
      setError("Failed to remove image.");
    } finally {
      setImageBusy(false);
    }
  };

  const reorderExistingImages = async (nextImages) => {
    setImageBusy(true);
    setError("");
    try {
      const result = await api.put(`/products/${id}/images/order`, {
        image_ids: nextImages.map((image) => image.id),
      });
      setExistingImages(result.data.data);
    } catch (err) {
      setError(err.response?.data?.message || "Could not reorder images.");
    } finally {
      setImageBusy(false);
    }
  };

  const moveImage = (index, direction) => {
    const images = [...existingImages];
    [images[index], images[index + direction]] = [
      images[index + direction],
      images[index],
    ];
    reorderExistingImages(images);
  };

  const setAsCover = (index) => {
    if (index === 0) return;
    const images = [...existingImages];
    const [picked] = images.splice(index, 1);
    images.unshift(picked);
    reorderExistingImages(images);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!form.title.trim()) return setError("Title is required.");
    if (!form.category) return setError("Please select a category.");
    if (!form.price_per_day || Number(form.price_per_day) <= 0)
      return setError("Enter a valid price per day.");

    setSaving(true);
    try {
      await updateProduct(id, {
        title: form.title.trim(),
        description: form.description.trim(),
        category: CATEGORY_MAP[form.category] || form.category,
        price_per_day: Number(form.price_per_day),
        min_days: Number(form.min_days) || 1,
        max_days: Number(form.max_days) || 30,
        specs: form.specs.trim(),
        availability: form.availability,
        location: form.location.trim(),
        barangay: form.barangay?.trim() || "",
        latitude: form.latitude,
        longitude: form.longitude,
      });

      for (const file of newImages) {
        await uploadProductImage(id, file);
      }

      setDirty(false);
      setSuccess(true);
      setTimeout(() => navigate("/supplier/products"), 1200);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update listing.");
    } finally {
      setSaving(false);
    }
  };

  const totalPhotos = existingImages.length + newImages.length;
  const dailyPrice = Number(form.price_per_day) || 0;
  const shortCategory = CATEGORY_MAP[form.category] || form.category || "Rental";
  const currentStatus =
    AVAILABILITY_OPTIONS.find((opt) => opt.value === form.availability) || {
      value: form.availability,
      label:
        form.availability === "limited" ? "Limited stock" : form.availability,
      dot: "bg-amber-500",
      badge: "bg-amber-50 text-amber-800",
    };

  const coverUrl = useMemo(() => {
    const primary =
      existingImages.find((img) => img.is_primary === 1) || existingImages[0];
    if (primary?.url) return apiAssetUrl(primary.url);
    if (newPreviews[0]) return newPreviews[0];
    return "/placeholder.svg";
  }, [existingImages, newPreviews]);

  const hasValidPin =
    form.latitude != null &&
    form.longitude != null &&
    isWithinRoxas(form.latitude, form.longitude);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#101b30] border-t-transparent" />
      </div>
    );
  }

  return (
    <WorkspacePage
      eyebrow="Supplier Inventory"
      title="Edit listing"
      description="Update your listing details, photos, pricing, and Roxas pickup point."
      action={
        <div className="flex flex-wrap items-center gap-2">
          <Link to="/supplier/products" className="workspace-secondary">
            <ArrowLeft size={15} aria-hidden="true" /> Inventory
          </Link>
          <Link to={`/product/${id}`} className="workspace-secondary">
            View live <ExternalLink size={14} aria-hidden="true" />
          </Link>
        </div>
      }
    >
      {error && (
        <div
          role="alert"
          className="mb-5 flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
        >
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span className="flex-1">{error}</span>
          <button
            type="button"
            aria-label="Dismiss error"
            onClick={() => setError("")}
            className="rounded-full p-1 text-red-400 hover:bg-red-100 hover:text-red-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {success && (
        <div
          role="status"
          className="mb-5 flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800"
        >
          <Check className="h-4 w-4 shrink-0" />
          <span>Listing updated! Returning to inventory…</span>
        </div>
      )}

      <form
        id="edit-listing-form"
        onSubmit={handleSubmit}
        className="grid grid-cols-1 items-start gap-5 pb-20 lg:grid-cols-[minmax(0,1.42fr)_minmax(310px,0.82fr)] lg:pb-6"
      >
        {/* ── LEFT COLUMN: STRUCTURED STUDIO SECTIONS ── */}
        <div className="min-w-0 space-y-5">
          {/* 1. Basics & Pricing */}
          <section className="workspace-surface p-5 sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3.5">
              <div className="flex items-center gap-2.5">
                <span className="grid h-7 w-7 place-items-center rounded-lg bg-[#fef4d6] text-xs font-black text-[#966200]">
                  1
                </span>
                <h2 className="text-base font-extrabold tracking-tight text-[#101b30]">
                  Basics &amp; Pricing
                </h2>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${currentStatus.badge}`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${currentStatus.dot}`} />
                {currentStatus.label}
              </span>
            </div>

            <div className="space-y-4">
              {/* Listing Title */}
              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label
                    htmlFor="listing-title"
                    className="text-xs font-bold text-slate-700"
                  >
                    Listing Title <span className="text-red-500">*</span>
                  </label>
                  <span className="text-[11px] font-medium text-slate-400">
                    {form.title.length} / 150
                  </span>
                </div>
                <input
                  id="listing-title"
                  required
                  type="text"
                  minLength={2}
                  maxLength={150}
                  value={form.title}
                  onChange={setField("title")}
                  placeholder="e.g. Canon EOS R6 Mirrorless Camera"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-[#101b30] placeholder:text-slate-400 outline-none transition focus:border-[#101b30] focus:ring-2 focus:ring-[#101b30]/10"
                />
              </div>

              {/* Category + Daily Rate */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="listing-category"
                    className="mb-1.5 block text-xs font-bold text-slate-700"
                  >
                    Category <span className="text-red-500">*</span>
                  </label>
                  <select
                    id="listing-category"
                    required
                    value={form.category}
                    onChange={setField("category")}
                    className="w-full cursor-pointer rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-[#101b30] outline-none transition focus:border-[#101b30] focus:ring-2 focus:ring-[#101b30]/10"
                  >
                    <option value="">Select a category</option>
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <label
                      htmlFor="listing-price_per_day"
                      className="text-xs font-bold text-slate-700"
                    >
                      Daily Rate <span className="text-red-500">*</span>
                    </label>
                    {dailyPrice > 0 && (
                      <span className="text-[11px] font-semibold text-[#966200]">
                        ≈ ₱{(dailyPrice * 7).toLocaleString("en-PH")} / wk
                      </span>
                    )}
                  </div>
                  <div className="relative flex items-center">
                    <span className="pointer-events-none absolute left-3.5 text-sm font-extrabold text-[#966200]">
                      ₱
                    </span>
                    <input
                      id="listing-price_per_day"
                      required
                      type="number"
                      min="1"
                      value={form.price_per_day}
                      onChange={setField("price_per_day")}
                      placeholder="1500"
                      className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-8 pr-16 text-sm font-bold text-[#101b30] placeholder:font-normal placeholder:text-slate-400 outline-none transition focus:border-[#101b30] focus:ring-2 focus:ring-[#101b30]/10"
                    />
                    <span className="pointer-events-none absolute right-3.5 text-xs font-medium text-slate-400">
                      / day
                    </span>
                  </div>
                </div>
              </div>

              {/* Min/Max Days + Availability Pills */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
                <div>
                  <span className="mb-1.5 block text-xs font-bold text-slate-700">
                    Rental Duration (days)
                  </span>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="relative">
                      <label
                        htmlFor="listing-min_days"
                        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[11px] font-semibold text-slate-400"
                      >
                        Min
                      </label>
                      <input
                        id="listing-min_days"
                        type="number"
                        min="1"
                        value={form.min_days}
                        onChange={setField("min_days")}
                        className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-sm font-semibold text-[#101b30] outline-none transition focus:border-[#101b30] focus:ring-2 focus:ring-[#101b30]/10"
                      />
                    </div>
                    <div className="relative">
                      <label
                        htmlFor="listing-max_days"
                        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[11px] font-semibold text-slate-400"
                      >
                        Max
                      </label>
                      <input
                        id="listing-max_days"
                        type="number"
                        min={Number(form.min_days) || 1}
                        max="365"
                        value={form.max_days}
                        onChange={setField("max_days")}
                        className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-11 pr-3 text-sm font-semibold text-[#101b30] outline-none transition focus:border-[#101b30] focus:ring-2 focus:ring-[#101b30]/10"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <span className="mb-1.5 block text-xs font-bold text-slate-700">
                    Availability Status
                  </span>
                  <div
                    role="radiogroup"
                    aria-label="Listing availability"
                    className="flex flex-wrap gap-1.5"
                  >
                    {AVAILABILITY_OPTIONS.map((opt) => {
                      const selected = form.availability === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          onClick={() => {
                            setDirty(true);
                            setForm((prev) => ({
                              ...prev,
                              availability: opt.value,
                            }));
                          }}
                          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                            selected
                              ? opt.active
                              : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-[#101b30]"
                          }`}
                        >
                          <span className={`h-2 w-2 rounded-full ${opt.dot}`} />
                          {opt.label}
                        </button>
                      );
                    })}
                    {form.availability === "limited" && (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800">
                        Limited (pick a new status)
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* 2. Description & Specs */}
          <section className="workspace-surface p-5 sm:p-6">
            <div className="mb-4 flex items-center gap-2.5 border-b border-slate-100 pb-3.5">
              <span className="grid h-7 w-7 place-items-center rounded-lg bg-[#fef4d6] text-xs font-black text-[#966200]">
                2
              </span>
              <h2 className="text-base font-extrabold tracking-tight text-[#101b30]">
                Description &amp; What&apos;s Included
              </h2>
            </div>

            <div className="space-y-4">
              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label
                    htmlFor="listing-description"
                    className="text-xs font-bold text-slate-700"
                  >
                    Description
                  </label>
                  <span className="text-[11px] text-slate-400">
                    {form.description.length} chars
                  </span>
                </div>
                <textarea
                  id="listing-description"
                  value={form.description}
                  onChange={setField("description")}
                  rows={4}
                  placeholder="Describe your equipment — condition, best use cases, and pickup notes…"
                  className="w-full resize-y rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-[#101b30] placeholder:text-slate-400 outline-none transition focus:border-[#101b30] focus:ring-2 focus:ring-[#101b30]/10"
                />
              </div>

              <div>
                <label
                  htmlFor="listing-specs"
                  className="mb-1.5 block text-xs font-bold text-slate-700"
                >
                  Specs / What&apos;s Included{" "}
                  <span className="font-normal text-slate-400">(optional)</span>
                </label>
                <textarea
                  id="listing-specs"
                  value={form.specs}
                  onChange={setField("specs")}
                  rows={2}
                  placeholder="e.g. 24-70mm lens, 2 batteries, fast charger, padded carry bag"
                  className="w-full resize-y rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-[#101b30] placeholder:text-slate-400 outline-none transition focus:border-[#101b30] focus:ring-2 focus:ring-[#101b30]/10"
                />
              </div>
            </div>
          </section>

          {/* 3. Photos */}
          <section className="workspace-surface p-5 sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3.5">
              <div className="flex items-center gap-2.5">
                <span className="grid h-7 w-7 place-items-center rounded-lg bg-[#fef4d6] text-xs font-black text-[#966200]">
                  3
                </span>
                <h2 className="text-base font-extrabold tracking-tight text-[#101b30]">
                  Photos
                </h2>
              </div>
              <span className="rounded-full bg-[#f8f5ef] px-2.5 py-1 text-xs font-bold text-slate-600">
                {totalPhotos} / 5 photos · First is cover
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {existingImages.map((img, i) => {
                const isCover = img.is_primary === 1 || i === 0;
                return (
                  <div
                    key={img.id}
                    className={`group relative overflow-hidden rounded-2xl border bg-slate-100 ${
                      isCover
                        ? "border-[#ffc52f] ring-2 ring-[#ffc52f]/35"
                        : "border-slate-200"
                    }`}
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden">
                      <img
                        src={apiAssetUrl(img.url)}
                        alt={`Listing photo ${i + 1}`}
                        className="h-full w-full object-cover"
                      />
                      {isCover && (
                        <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-[#ffc52f] px-2 py-0.5 text-[10px] font-black text-[#101b30] shadow-xs">
                          <Star className="h-2.5 w-2.5 fill-current" /> COVER
                        </span>
                      )}
                      <button
                        type="button"
                        disabled={imageBusy}
                        aria-label={`Remove photo ${i + 1}`}
                        onClick={() => deleteExistingImage(img.id)}
                        className="absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-full bg-[#101b30]/80 text-white transition hover:bg-red-600 disabled:opacity-50 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-1 bg-white px-2 py-1.5 text-[11px]">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={imageBusy || i === 0}
                          aria-label={`Move photo ${i + 1} earlier`}
                          onClick={() => moveImage(i, -1)}
                          className="grid h-6 w-6 place-items-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-30 cursor-pointer"
                        >
                          <ChevronLeft className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={imageBusy || i === existingImages.length - 1}
                          aria-label={`Move photo ${i + 1} later`}
                          onClick={() => moveImage(i, 1)}
                          className="grid h-6 w-6 place-items-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-30 cursor-pointer"
                        >
                          <ChevronRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      {!isCover ? (
                        <button
                          type="button"
                          disabled={imageBusy}
                          onClick={() => setAsCover(i)}
                          className="rounded-full bg-[#f8f5ef] px-2 py-0.5 text-[10.5px] font-bold text-[#966200] hover:bg-[#fef4d6] disabled:opacity-40 cursor-pointer"
                        >
                          Set cover
                        </button>
                      ) : (
                        <span className="text-[10.5px] font-bold text-slate-400">
                          Primary
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}

              {newPreviews.map((src, i) => (
                <div
                  key={`new-${i}`}
                  className="relative overflow-hidden rounded-2xl border border-dashed border-[#101b30]/35 bg-slate-100"
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden">
                    <img
                      src={src}
                      alt={`New photo ${i + 1}`}
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute left-2 top-2 rounded-full bg-[#101b30] px-2 py-0.5 text-[10px] font-bold text-[#ffc52f]">
                      NEW
                    </span>
                    <button
                      type="button"
                      aria-label={`Remove new photo ${i + 1}`}
                      onClick={() => removeNewImage(i)}
                      className="absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-full bg-[#101b30]/80 text-white hover:bg-red-600 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="bg-white px-2.5 py-2 text-[10.5px] font-semibold text-slate-500">
                    Uploads when saved
                  </div>
                </div>
              ))}

              {totalPhotos < 5 && (
                <label
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDraggingOver(true);
                  }}
                  onDragLeave={() => setDraggingOver(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDraggingOver(false);
                    addFiles(e.dataTransfer.files);
                  }}
                  className={`flex min-h-[136px] cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed p-4 text-center transition ${
                    draggingOver
                      ? "border-[#101b30] bg-[#fef4d6]/40"
                      : "border-slate-200 bg-[#faf9f6] hover:border-[#101b30]/40 hover:bg-[#f8f5ef]"
                  }`}
                >
                  <span className="grid h-9 w-9 place-items-center rounded-xl bg-white text-[#101b30] shadow-xs border border-slate-200">
                    <ImagePlus className="h-4 w-4" />
                  </span>
                  <span className="text-xs font-bold text-[#101b30]">
                    Add photos
                  </span>
                  <span className="text-[10.5px] text-slate-500">
                    Click or drop ({5 - totalPhotos} left)
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={handleNewImages}
                  />
                </label>
              )}
            </div>
          </section>

          {/* 4. Pickup Location */}
          <section className="workspace-surface p-5 sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3.5">
              <div className="flex items-center gap-2.5">
                <span className="grid h-7 w-7 place-items-center rounded-lg bg-[#fef4d6] text-xs font-black text-[#966200]">
                  4
                </span>
                <h2 className="text-base font-extrabold tracking-tight text-[#101b30]">
                  Roxas Pickup Location
                </h2>
              </div>
              {form.barangay && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">
                  <MapPin className="h-3 w-3" />
                  Brgy. {form.barangay}
                </span>
              )}
            </div>

            <LocationPicker
              hideHeader={true}
              location={form.location}
              barangay={form.barangay}
              latitude={form.latitude}
              longitude={form.longitude}
              onChange={({ location, barangay, latitude, longitude }) => {
                setDirty(true);
                setForm((prev) => ({
                  ...prev,
                  location,
                  barangay,
                  latitude,
                  longitude,
                }));
              }}
            />
          </section>
        </div>

        {/* ── RIGHT COLUMN: STICKY LIVE RENTER PREVIEW & SAVE CARD ── */}
        <aside className="space-y-4 lg:sticky lg:top-24">
          <div className="workspace-surface overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-100 bg-[#faf9f6] px-4 py-3">
              <span className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-[#966200]">
                Live Renter Preview
              </span>
              <span className="text-[11px] font-semibold text-slate-400">
                {dirty ? "● Unsaved edits" : "Updates live"}
              </span>
            </div>

            {/* Simulated Browse Listing Card */}
            <div className="p-4">
              <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#ece6da]">
                  <img
                    src={coverUrl}
                    alt={form.title || "Listing preview"}
                    onError={(e) => {
                      if (!e.currentTarget.src.endsWith("/placeholder.svg")) {
                        e.currentTarget.src = "/placeholder.svg";
                      }
                    }}
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute left-2.5 top-2.5 rounded-full bg-[#101b30] px-2.5 py-1 text-[11px] font-bold text-white">
                    {shortCategory}
                  </span>
                  <span
                    className={`absolute bottom-2.5 left-2.5 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold shadow-xs ${currentStatus.badge}`}
                  >
                    {currentStatus.label}
                  </span>
                </div>

                <div className="p-3.5">
                  <h3 className="truncate text-base font-extrabold tracking-tight text-[#101b30]">
                    {form.title.trim() || "Untitled listing"}
                  </h3>
                  <p className="mt-1 flex items-center gap-1.5 truncate text-xs text-slate-500">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-[#966200]" />
                    <span className="truncate">
                      {form.barangay
                        ? `${form.barangay}, Roxas`
                        : form.location || "Roxas, Oriental Mindoro"}
                    </span>
                  </p>

                  <div className="mt-3 flex items-baseline justify-between gap-2 border-t border-slate-100 pt-2.5">
                    <div>
                      <strong className="text-xl font-extrabold tracking-tight text-[#101b30]">
                        ₱{dailyPrice.toLocaleString("en-PH")}
                      </strong>{" "}
                      <span className="text-xs text-slate-500">per day</span>
                    </div>
                    <span className="rounded-full bg-[#f8f5ef] px-2.5 py-1 text-[11px] font-bold text-slate-600">
                      {form.min_days || 1}–{form.max_days || 30} days
                    </span>
                  </div>
                </div>
              </div>

              {/* Readiness Checklist */}
              <ul className="mt-4 space-y-2 border-t border-slate-100 pt-3.5 text-xs">
                <li className="flex items-center gap-2 font-semibold text-slate-700">
                  <CheckCircle2
                    className={`h-4 w-4 shrink-0 ${
                      form.title.trim() && dailyPrice > 0
                        ? "text-emerald-600"
                        : "text-slate-300"
                    }`}
                  />
                  <span>Title &amp; daily rate set</span>
                </li>
                <li className="flex items-center gap-2 font-semibold text-slate-700">
                  <CheckCircle2
                    className={`h-4 w-4 shrink-0 ${
                      totalPhotos > 0 ? "text-emerald-600" : "text-slate-300"
                    }`}
                  />
                  <span>
                    {totalPhotos > 0
                      ? `Cover photo ready (${totalPhotos}/5)`
                      : "Add at least 1 photo"}
                  </span>
                </li>
                <li className="flex items-center gap-2 font-semibold text-slate-700">
                  <CheckCircle2
                    className={`h-4 w-4 shrink-0 ${
                      hasValidPin ? "text-emerald-600" : "text-slate-300"
                    }`}
                  />
                  <span>
                    {hasValidPin
                      ? `Roxas pickup pin verified`
                      : "Verify pickup pin in Roxas"}
                  </span>
                </li>
              </ul>

              {/* Desktop Primary Actions */}
              <div className="mt-4 hidden space-y-2 lg:block">
                <button
                  type="submit"
                  disabled={saving || success}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-[#101b30] px-5 py-3 text-sm font-extrabold text-white shadow-sm transition hover:bg-[#1f355f] disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
                >
                  {saving ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin text-[#ffc52f]" />
                      Saving changes…
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4 text-[#ffc52f]" />
                      Save Changes
                    </>
                  )}
                </button>
                <Link
                  to="/supplier/products"
                  className="flex w-full items-center justify-center rounded-full border border-slate-200 bg-white px-5 py-2.5 text-sm font-bold text-slate-600 transition hover:bg-slate-50 hover:text-[#101b30]"
                >
                  Cancel
                </Link>
              </div>
            </div>
          </div>
        </aside>
      </form>

      {/* ── MOBILE STICKY SAVE BAR ── */}
      <div className="fixed inset-x-0 bottom-16 z-30 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur-md lg:hidden">
        <div className="mx-auto flex max-w-2xl items-center gap-2.5">
          <Link
            to="/supplier/products"
            className="flex-1 rounded-full border border-slate-200 bg-white py-2.5 text-center text-xs font-bold text-slate-600"
          >
            Cancel
          </Link>
          <button
            type="submit"
            form="edit-listing-form"
            disabled={saving || success}
            className="flex-[1.7] inline-flex items-center justify-center gap-2 rounded-full bg-[#101b30] py-2.5 text-xs font-extrabold text-white shadow-sm disabled:opacity-60 cursor-pointer"
          >
            {saving ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#ffc52f]" />
                Saving…
              </>
            ) : (
              <>
                <Save className="h-3.5 w-3.5 text-[#ffc52f]" />
                Save Changes
              </>
            )}
          </button>
        </div>
      </div>
    </WorkspacePage>
  );
}

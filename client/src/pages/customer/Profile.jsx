import { useRef, useState } from "react";
import { Camera, Lock, ShieldCheck } from "lucide-react";
import toast from "react-hot-toast";
import { updatePassword, updateProfile, uploadAvatar } from "../../api/auth";
import LocationPicker from "../../components/LocationPicker";
import WorkspacePage from "../../components/WorkspacePage";
import { apiAssetUrl } from "../../config";
import { useAuth } from "../../context/AuthContext";
import { useCustomerLocation } from "../../context/CustomerLocationContext";
import { clearToken } from "../../utils/session";

function profileOf(user) {
  return {
    name: user.name || "",
    phone: user.phone || "",
    address: user.address || "",
    barangay: user.barangay || "",
    latitude: user.latitude ?? null,
    longitude: user.longitude ?? null,
  };
}

function Row({
  label,
  value,
  editing,
  onEdit,
  actionLabel = "Change",
  children,
}) {
  return (
    <section className="daybook-row">
      <h2>{label}</h2>
      {editing ? (
        children
      ) : (
        <>
          <p>{value}</p>
          {onEdit && (
            <button type="button" className="daybook-link" onClick={onEdit}>
              {actionLabel}
              <span className="sr-only"> {label.toLowerCase()}</span>
            </button>
          )}
        </>
      )}
    </section>
  );
}

function Editor({
  onSubmit,
  onCancel,
  saving,
  submitLabel = "Save",
  children,
}) {
  return (
    <form className="daybook-editor" onSubmit={onSubmit}>
      {children}
      <div className="flex flex-wrap gap-2">
        <button
          type="submit"
          className="daybook-primary"
          disabled={saving}
          aria-busy={saving}
        >
          {saving ? "Saving…" : submitLabel}
        </button>
        <button
          type="button"
          className="daybook-link"
          disabled={saving}
          onClick={onCancel}
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

const NO_PASSWORDS = { current: "", next: "", confirm: "" };

export default function Profile() {
  const { user, updateUser } = useAuth();
  const { setCustomerCoords } = useCustomerLocation();
  const fileRef = useRef(null);
  const [editing, setEditing] = useState(null);
  const [draft, setDraft] = useState(() => profileOf(user || {}));
  const [passwords, setPasswords] = useState(NO_PASSWORDS);
  const [saving, setSaving] = useState(false);

  if (!user) return null;

  const isSupplier = user.role === "supplier";
  const roleLabel = isSupplier ? "Supplier" : "Renter";
  const eyebrowLabel = isSupplier ? "Supplier Account" : "Renter Account";

  const edit = (key) => {
    setDraft(profileOf(user));
    setPasswords(NO_PASSWORDS);
    setEditing(key);
  };
  const cancel = () => edit(null);

  async function saveProfile(event) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      const res = await updateProfile(draft);
      updateUser(res.data.data);
      if (editing === "location" && draft.latitude && draft.longitude)
        setCustomerCoords([Number(draft.latitude), Number(draft.longitude)]);
      setEditing(null);
      toast.success("Saved");
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Couldn’t save. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function savePassword(event) {
    event.preventDefault();
    if (saving) return;
    if (passwords.next.length < 12)
      return toast.error("New password must be at least 12 characters.");
    if (passwords.next !== passwords.confirm)
      return toast.error("The new passwords don’t match.");
    setSaving(true);
    try {
      await updatePassword({
        currentPassword: passwords.current,
        newPassword: passwords.next,
      });
      toast.success("Password changed. Please sign in again.");
      clearToken();
      window.location.assign("/login");
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Couldn’t change your password.",
      );
      setSaving(false);
    }
  }

  async function savePhoto(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.size > 5 * 1024 * 1024)
      return toast.error("Choose an image under 5 MB.");
    setSaving(true);
    try {
      const data = new FormData();
      data.append("avatar", file);
      updateUser((await uploadAvatar(data)).data.data);
      toast.success("Photo updated");
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Couldn’t upload your photo.",
      );
    } finally {
      setSaving(false);
    }
  }

  const set = (key) => (event) =>
    setDraft((current) => ({ ...current, [key]: event.target.value }));
  const setPassword = (key) => (event) =>
    setPasswords((current) => ({ ...current, [key]: event.target.value }));

  const initial = (user.name || "R").trim().slice(0, 1).toUpperCase();
  const avatarSrc = user.avatar
    ? user.avatar.startsWith("http")
      ? user.avatar
      : apiAssetUrl(user.avatar)
    : null;

  return (
    <WorkspacePage
      eyebrow={eyebrowLabel}
      title={
        <>
          Your account <em>details.</em>
        </>
      }
    >
      <input
        ref={fileRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        aria-label="Profile photo"
        className="hidden"
        onChange={savePhoto}
      />

      <div className="studio-settings-grid">
        {/* Left: Profile & Contact Bento Card */}
        <section className="studio-card">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-5">
            <div className="flex items-center gap-3.5 min-w-0">
              {avatarSrc ? (
                <img
                  src={avatarSrc}
                  alt="Your profile"
                  className="h-14 w-14 shrink-0 rounded-full border border-slate-200 object-cover"
                />
              ) : (
                <span
                  aria-hidden="true"
                  className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-[#ffc52f] text-xl font-extrabold text-[#101b30]"
                >
                  {initial}
                </span>
              )}
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="truncate text-base font-extrabold text-[#101b30]">
                    {user.name}
                  </div>
                  {user.supplier_badge && (
                    <span className="studio-chip studio-chip--gold">
                      {user.supplier_badge}
                    </span>
                  )}
                </div>
                <div className="truncate text-sm text-slate-500">
                  {user.email}
                </div>
              </div>
            </div>
            <button
              type="button"
              className="daybook-link"
              disabled={saving}
              onClick={() => fileRef.current?.click()}
            >
              <Camera size={15} aria-hidden="true" />
              {avatarSrc ? "Change photo" : "Upload photo"}
            </button>
          </div>

          <Row
            label="Full name"
            value={user.name}
            editing={editing === "name"}
            onEdit={() => edit("name")}
          >
            <Editor onSubmit={saveProfile} onCancel={cancel} saving={saving}>
              <label>
                Full name
                <input
                  autoFocus
                  required
                  autoComplete="name"
                  value={draft.name}
                  onChange={set("name")}
                />
              </label>
            </Editor>
          </Row>

          <Row label="Email (can’t be changed)" value={user.email} />

          <Row
            label="Phone"
            value={user.phone || "Not added"}
            actionLabel={user.phone ? "Change" : "Add"}
            editing={editing === "phone"}
            onEdit={() => edit("phone")}
          >
            <Editor onSubmit={saveProfile} onCancel={cancel} saving={saving}>
              <label>
                Phone
                <input
                  autoFocus
                  type="tel"
                  autoComplete="tel"
                  placeholder="+63 912 345 6789"
                  value={draft.phone}
                  onChange={set("phone")}
                />
              </label>
            </Editor>
          </Row>

          <Row
            label="Location"
            value={
              user.address ||
              (user.barangay ? `${user.barangay}, Roxas` : "Not added")
            }
            actionLabel={user.address || user.barangay ? "Change" : "Add"}
            editing={editing === "location"}
            onEdit={() => edit("location")}
          >
            <Editor onSubmit={saveProfile} onCancel={cancel} saving={saving}>
              <LocationPicker
                location={draft.address}
                barangay={draft.barangay}
                latitude={draft.latitude}
                longitude={draft.longitude}
                onChange={({ location, barangay, latitude, longitude }) =>
                  setDraft((current) => ({
                    ...current,
                    address: location,
                    barangay,
                    latitude,
                    longitude,
                  }))
                }
              />
            </Editor>
          </Row>
        </section>

        {/* Right: Security & Password Bento Card */}
        <section className="studio-card">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-base font-extrabold tracking-tight text-[#101b30]">
              <span className="grid h-8 w-8 place-items-center rounded-xl bg-blue-50 text-blue-800">
                <ShieldCheck size={16} aria-hidden="true" />
              </span>
              Security &amp; Sign-in
            </h2>
            <span
              className={`studio-chip ${isSupplier ? "studio-chip--gold" : "studio-chip--blue"}`}
            >
              {roleLabel}
            </span>
          </div>
          <p className="mb-4 text-sm text-slate-600">
            Use a unique password of at least 12 characters. Changing your
            password signs you out across sessions.
          </p>

          {editing === "password" ? (
            <Editor
              onSubmit={savePassword}
              onCancel={cancel}
              saving={saving}
              submitLabel="Change password"
            >
              <label>
                Current password
                <input
                  autoFocus
                  required
                  type="password"
                  autoComplete="current-password"
                  value={passwords.current}
                  onChange={setPassword("current")}
                />
              </label>
              <label>
                New password (at least 12 characters)
                <input
                  required
                  minLength={12}
                  type="password"
                  autoComplete="new-password"
                  value={passwords.next}
                  onChange={setPassword("next")}
                />
              </label>
              <label>
                Confirm new password
                <input
                  required
                  type="password"
                  autoComplete="new-password"
                  value={passwords.confirm}
                  onChange={setPassword("confirm")}
                />
              </label>
            </Editor>
          ) : (
            <div className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-[#f7f8fa] px-4 py-3.5">
              <div className="flex items-center gap-2.5">
                <Lock
                  size={15}
                  className="text-slate-500"
                  aria-hidden="true"
                />
                <div>
                  <div className="text-xs font-semibold text-slate-500">
                    Password
                  </div>
                  <div className="text-sm font-bold tracking-widest text-[#101b30]">
                    ••••••••••••
                  </div>
                </div>
              </div>
              <button
                type="button"
                className="daybook-link"
                onClick={() => edit("password")}
              >
                Change
              </button>
            </div>
          )}
        </section>
      </div>
    </WorkspacePage>
  );
}

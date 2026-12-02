import { useRef, useState } from "react";
import toast from "react-hot-toast";
import { updatePassword, updateProfile, uploadAvatar } from "../../api/auth";
import { AdminHeadline } from "../../components/AdminRecords";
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

function Row({ label, value, editing, onEdit, children }) {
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
              Change<span className="sr-only"> {label.toLowerCase()}</span>
            </button>
          )}
        </>
      )}
    </section>
  );
}

function Editor({ onSubmit, onCancel, saving, submitLabel = "Save", children }) {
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
          className="daybook-link px-3"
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

// Account settings for admins: one row per detail, edited in place.
export default function Settings() {
  const { user, updateUser } = useAuth();
  const { setCustomerCoords } = useCustomerLocation();
  const fileRef = useRef(null);
  const [editing, setEditing] = useState(null);
  const [draft, setDraft] = useState(() => profileOf(user || {}));
  const [passwords, setPasswords] = useState(NO_PASSWORDS);
  const [saving, setSaving] = useState(false);

  if (!user) return null;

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
    if (passwords.next !== passwords.confirm)
      return toast.error("The new passwords don’t match.");
    setSaving(true);
    try {
      await updatePassword({
        currentPassword: passwords.current,
        newPassword: passwords.next,
      });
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

  return (
    <WorkspacePage
      title={<AdminHeadline page="Settings" lead="Your account" accent="details." />}
    >
      <div className="border-t-2 border-[#14263f]">
        <Row
          label="Photo"
          value={
            user.avatar ? (
              <img
                src={apiAssetUrl(user.avatar)}
                alt="Your profile"
                className="h-14 w-14 rounded-full object-cover"
              />
            ) : (
              "Not added"
            )
          }
          onEdit={() => fileRef.current?.click()}
        />
        <input
          ref={fileRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          aria-label="Profile photo"
          className="hidden"
          onChange={savePhoto}
        />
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
        <Row
          label="Password"
          value="Hidden"
          editing={editing === "password"}
          onEdit={() => edit("password")}
        >
          <Editor
            onSubmit={savePassword}
            onCancel={cancel}
            saving={saving}
            submitLabel="Change password"
          >
            <p className="text-sm text-slate-600">
              You’ll need to sign in again after changing it.
            </p>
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
        </Row>
      </div>
    </WorkspacePage>
  );
}

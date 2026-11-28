import { useState } from "react";
import { FiKey } from "react-icons/fi";
import Dialog from "@/components/recruitment/Dialog";
import PasswordField from "./PasswordField";
import { apiRequest } from "@/lib/recruitment/client";

export default function PasswordChangeDialog({ onClose, onSaved }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError("");
    try {
      await apiRequest("/api/admin/auth/password", {
        method: "POST",
        body: JSON.stringify(values),
      });
      onSaved();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog
      title="Update Administrator Password"
      subtitle="Changing your password also signs out any other active browser sessions."
      onClose={onClose}
      busy={busy}
      size="sm"
    >
      <form onSubmit={submit} className="space-y-4">
        <PasswordField
          label="Current Password"
          name="currentPassword"
          autoComplete="current-password"
          required
          disabled={busy}
        />
        <PasswordField
          label="New Password (minimum 12 characters)"
          name="newPassword"
          autoComplete="new-password"
          minLength={12}
          showStrength
          required
          disabled={busy}
        />
        <PasswordField
          label="Confirm New Password"
          name="confirmPassword"
          autoComplete="new-password"
          minLength={12}
          required
          disabled={busy}
        />

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        <div className="flex justify-end gap-3 border-t border-slate-200 pt-4">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2 text-sm font-bold text-white hover:bg-secondary disabled:opacity-50"
          >
            <FiKey className="h-4 w-4" />
            {busy ? "Updating..." : "Update Password"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}

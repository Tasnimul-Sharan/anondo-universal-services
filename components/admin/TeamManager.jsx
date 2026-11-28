import { useEffect, useState } from "react";
import { FiShield, FiTrash2, FiUserPlus } from "react-icons/fi";
import PasswordField from "./PasswordField";
import { FormField } from "@/components/recruitment/ApplicationForm";
import { apiRequest } from "@/lib/recruitment/client";

export default function TeamManager({ currentUser }) {
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    try {
      const data = await apiRequest("/api/admin/team");
      setAdmins(data.admins || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function createAdmin(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const payload = Object.fromEntries(new FormData(form));
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await apiRequest("/api/admin/team", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      form.reset();
      setNotice("New administrator account added.");
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function removeAdmin(admin) {
    if (!window.confirm(`Revoke administrator access for ${admin.email}?`)) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await apiRequest(`/api/admin/team?id=${admin.id}`, { method: "DELETE" });
      setNotice(`Removed administrator access for ${admin.email}.`);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="lg:col-span-7">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="text-base font-bold tracking-normal text-slate-900">
            Authorized Administrators ({admins.length})
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Staff accounts authorized to manage AUSL job circulars and review CVs.
          </p>

          {loading ? (
            <p className="py-10 text-center text-sm text-slate-500">Loading team...</p>
          ) : (
            <div className="mt-4 divide-y divide-slate-100">
              {admins.map((admin) => (
                <div
                  key={admin.id}
                  className="flex items-center justify-between gap-4 py-3.5"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-bold text-slate-900">
                        {admin.full_name || admin.email}
                      </p>
                      <span className="rounded-full bg-secondary/10 px-2 py-0.5 text-[11px] font-bold capitalize text-secondary">
                        {admin.role}
                      </span>
                      {admin.id === currentUser.id && (
                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                          You
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 truncate text-xs text-slate-500">
                      {admin.email} ·{" "}
                      {admin.last_login_at
                        ? `Last sign-in ${new Date(admin.last_login_at).toLocaleDateString(
                            "en-GB"
                          )}`
                        : "Never signed in"}
                    </p>
                  </div>

                  {admin.id !== currentUser.id && admins.length > 1 && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => removeAdmin(admin)}
                      title="Revoke access"
                      className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
                    >
                      <FiTrash2 className="h-3.5 w-3.5" /> Revoke
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="lg:col-span-5">
        <form
          onSubmit={createAdmin}
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
        >
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/15 text-primary">
              <FiUserPlus className="h-4 w-4" />
            </span>
            <h2 className="text-base font-bold tracking-normal text-slate-900">
              Add Administrator
            </h2>
          </div>

          <FormField
            label="Full Name"
            name="full_name"
            placeholder="e.g. HR Manager"
            maxLength={120}
            required
            disabled={busy}
          />
          <FormField
            label="Work Email"
            name="email"
            type="email"
            placeholder="hr@anondouniversalserviceslimited.com"
            maxLength={254}
            required
            disabled={busy}
          />
          <PasswordField
            label="Initial Password (min 12 chars)"
            name="password"
            minLength={12}
            showStrength
            required
            disabled={busy}
          />
          {currentUser.role === "owner" && (
            <label className="block text-sm font-medium text-slate-700">
              Role
              <select
                name="role"
                defaultValue="admin"
                disabled={busy}
                className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900"
              >
                <option value="admin">Admin (Jobs & Applications)</option>
                <option value="owner">Owner (Full Access)</option>
              </select>
            </label>
          )}

          {error && (
            <p
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700"
            >
              {error}
            </p>
          )}
          {notice && (
            <p
              role="status"
              className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-700"
            >
              {notice}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-secondary py-2.5 text-sm font-bold text-white transition hover:bg-primary disabled:opacity-50"
          >
            <FiShield className="h-4 w-4" />
            {busy ? "Creating Account..." : "Grant Admin Access"}
          </button>
        </form>
      </div>
    </div>
  );
}

import { useEffect, useState } from "react";
import {
  FiDownload,
  FiExternalLink,
  FiFileText,
  FiLink,
  FiMail,
  FiPhone,
  FiSave,
  FiStar,
} from "react-icons/fi";
import Dialog from "./Dialog";
import { StatusBadge } from "@/components/admin/DashboardOverview";
import { apiRequest } from "@/lib/recruitment/client";
import { APPLICATION_STATUSES } from "@/lib/recruitment/validation.mjs";

export default function ApplicationReview({ id, onClose, onSaved }) {
  const [application, setApplication] = useState(null);
  const [status, setStatus] = useState("new");
  const [rating, setRating] = useState(null);
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [download, setDownload] = useState(null);

  async function load() {
    setLoading(true);
    setError("");
    try {
      const data = await apiRequest(`/api/admin/applications/${id}`);
      setApplication(data.application);
      setStatus(data.application.status);
      setRating(data.application.rating ?? null);
      setNotes(data.application.notes || "");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [id]);

  async function generateCvLink(copyToClipboard = false) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const result = await apiRequest(`/api/admin/applications/${id}/cv`);
      setDownload(result);
      if (copyToClipboard) {
        try {
          await navigator.clipboard.writeText(result.url);
          setMessage("Temporary signed CV link copied (valid for 5 minutes).");
        } catch {
          setMessage("Signed CV download link generated below (valid for 5 minutes).");
        }
      } else {
        window.open(result.url, "_blank", "noopener,noreferrer");
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function saveReview(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const data = await apiRequest(`/api/admin/applications/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status, rating, notes }),
      });
      setApplication(data.application);
      setMessage("Candidate evaluation saved.");
      onSaved?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog
      title={application?.full_name || "Candidate Review"}
      subtitle={
        application
          ? `${application.job_title} (${application.job_department}) · Applied ${new Date(
              application.created_at
            ).toLocaleDateString("en-GB")}`
          : "Loading candidate dossier..."
      }
      onClose={onClose}
      busy={busy}
      size="lg"
    >
      {error && (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
        >
          {error}
        </div>
      )}

      {loading ? (
        <p className="py-12 text-center text-sm text-slate-500">
          Loading candidate application...
        </p>
      ) : !application ? (
        <button
          type="button"
          onClick={load}
          className="rounded-xl bg-secondary px-4 py-2 text-sm font-semibold text-white"
        >
          Retry Loading
        </button>
      ) : (
        <div className="space-y-6">
          {/* Quick Contact Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge value={application.status} />
              <a
                href={`mailto:${application.email}`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-secondary hover:text-secondary"
              >
                <FiMail className="h-3.5 w-3.5" /> {application.email}
              </a>
              <a
                href={`tel:${application.phone}`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-secondary hover:text-secondary"
              >
                <FiPhone className="h-3.5 w-3.5" /> {application.phone}
              </a>
              {application.portfolio_url && (
                <a
                  href={application.portfolio_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-secondary hover:underline"
                >
                  <FiExternalLink className="h-3.5 w-3.5" /> Portfolio / LinkedIn
                </a>
              )}
            </div>
          </div>

          {/* Candidate Profile Grid */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {[
              ["Current Address", application.address],
              ["Current Organization", application.current_company || "Not specified"],
              ["Expected Salary", application.expected_salary || "Not specified"],
              ["Availability / Notice", application.availability],
            ].map(([label, val]) => (
              <div
                key={label}
                className="rounded-xl border border-slate-200 bg-white p-3.5"
              >
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  {label}
                </p>
                <p className="mt-1 text-sm font-medium text-slate-800">{val}</p>
              </div>
            ))}
          </div>

          <div className="space-y-4">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Educational Qualifications
              </p>
              <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-slate-800">
                {application.education}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Work / Service Experience
              </p>
              <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-slate-800">
                {application.experience}
              </p>
            </div>

            {application.cover_letter && (
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Cover Note
                </p>
                <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-slate-800">
                  {application.cover_letter}
                </p>
              </div>
            )}
          </div>

          {/* Private CV Card */}
          <div className="rounded-xl border border-secondary/25 bg-blue-50/50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-secondary text-white">
                  <FiFileText className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-slate-900">
                    {application.cv_name}
                  </p>
                  <p className="text-xs text-slate-500">
                    {Math.ceil(application.cv_bytes / 1024)} KB · Private Authenticated Cloudinary Asset
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => generateCvLink(false)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-secondary px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-primary disabled:opacity-50"
                >
                  <FiDownload className="h-3.5 w-3.5" /> Download CV
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => generateCvLink(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                >
                  <FiLink className="h-3.5 w-3.5" /> Copy 5-Min Link
                </button>
              </div>
            </div>

            {download && (
              <p className="mt-3 text-xs text-secondary">
                Direct signed link ready:{" "}
                <a
                  href={download.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold underline"
                >
                  Download {download.name}
                </a>{" "}
                (expires in 5 minutes).
              </p>
            )}
          </div>

          {/* Recruiter Evaluation Form */}
          <form
            onSubmit={saveReview}
            className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/70 p-5"
          >
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700">
              Recruiter Evaluation & Stage
            </h3>

            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="mb-1.5 text-xs font-semibold text-slate-600">
                  Pipeline Stage
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {APPLICATION_STATUSES.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setStatus(s)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-bold capitalize transition ${
                        status === s
                          ? "bg-secondary text-white shadow-xs"
                          : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-1.5 text-xs font-semibold text-slate-600">
                  Candidate Rating
                </p>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(rating === star ? null : star)}
                      aria-label={`Rate ${star} stars`}
                      className="rounded p-1 hover:bg-amber-50"
                    >
                      <FiStar
                        className={`h-5 w-5 ${
                          rating && star <= rating
                            ? "fill-amber-400 text-amber-500"
                            : "text-slate-300"
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <label className="block text-xs font-semibold text-slate-700">
              Internal Recruiter Notes (Private)
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                maxLength={10000}
                placeholder="Record interview feedback, notice period verification, salary discussion..."
                className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white p-3 text-sm font-normal text-slate-900 focus:border-secondary focus:outline-none"
              />
            </label>

            {message && (
              <p
                role="status"
                className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800"
              >
                {message}
              </p>
            )}

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                disabled={busy}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
              >
                Close
              </button>
              <button
                type="submit"
                disabled={busy}
                className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2 text-sm font-bold text-white shadow-sm hover:bg-secondary disabled:opacity-50"
              >
                <FiSave className="h-4 w-4" />
                {busy ? "Saving..." : "Save Evaluation"}
              </button>
            </div>
          </form>
        </div>
      )}
    </Dialog>
  );
}

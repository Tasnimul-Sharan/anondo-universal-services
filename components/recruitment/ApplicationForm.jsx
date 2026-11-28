import { useRef, useState } from "react";
import Link from "next/link";
import {
  FiCheckCircle,
  FiCopy,
  FiFileText,
  FiSend,
  FiUploadCloud,
  FiTrash2,
} from "react-icons/fi";
import Dialog from "./Dialog";
import { apiRequest } from "@/lib/recruitment/client";
import { MAX_CV_BYTES } from "@/lib/recruitment/validation.mjs";
import { formatJobDate } from "@/lib/recruitment/job-details.mjs";

export function FormField({ label, multiline = false, rows = 3, hint, className = "", ...props }) {
  const baseInput =
    "mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-xs transition placeholder:text-slate-400 focus:border-secondary focus:outline-none focus:ring-2 focus:ring-secondary/20 disabled:bg-slate-50";

  return (
    <label className={`block min-w-0 text-sm font-medium text-slate-700 ${className}`}>
      <span>
        {label}
        {props.required && <span className="ml-0.5 text-red-600">*</span>}
      </span>
      {multiline ? (
        <textarea rows={rows} className={`${baseInput} resize-y`} {...props} />
      ) : (
        <input className={baseInput} {...props} />
      )}
      {hint && <span className="mt-1 block text-xs font-normal text-slate-500">{hint}</span>}
    </label>
  );
}

export default function ApplicationForm({ job, onClose }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [copied, setCopied] = useState(false);
  const fileInputRef = useRef(null);

  function handleFileChange(event) {
    const file = event.target.files?.[0] || null;
    setError("");
    if (!file) {
      setSelectedFile(null);
      return;
    }
    if (file.size > MAX_CV_BYTES) {
      setError("CV file size exceeds 3 MB. Please compress or choose a smaller file.");
      event.target.value = "";
      setSelectedFile(null);
      return;
    }
    const ext = file.name.split(".").pop()?.toLowerCase();
    if (!["pdf", "doc", "docx"].includes(ext)) {
      setError("Only PDF, DOC, or DOCX CV files are accepted.");
      event.target.value = "";
      setSelectedFile(null);
      return;
    }
    setSelectedFile(file);
  }

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    setError("");
    const form = new FormData(event.currentTarget);
    const file = form.get("cv");
    if (!file || typeof file === "string" || !file.size) {
      setError("Please attach your CV (PDF, DOC, or DOCX up to 3 MB).");
      return;
    }
    if (file.size > MAX_CV_BYTES) {
      setError("Your CV must be 3 MB or smaller.");
      return;
    }
    form.set("job_id", job.id);
    setBusy(true);
    try {
      const response = await apiRequest("/api/recruitment/applications", {
        method: "POST",
        body: form,
      });
      setReceipt(response);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function copyReference() {
    if (!receipt?.id) return;
    try {
      await navigator.clipboard.writeText(receipt.id);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Ignore clipboard permission errors.
    }
  }

  const subtitle = [
    job.department,
    job.location,
    job.type,
    job.deadline ? `Deadline: ${formatJobDate(job.deadline)}` : "Open until filled",
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <Dialog
      title={`Apply for ${job.title}`}
      subtitle={subtitle}
      onClose={onClose}
      busy={busy}
      size="lg"
    >
      {receipt ? (
        <div className="py-8 text-center" role="status">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
            <FiCheckCircle className="h-9 w-9" />
          </div>
          <h3 className="text-2xl font-bold tracking-normal text-slate-900">
            Application Submitted!
          </h3>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-slate-600">
            Thank you for applying to{" "}
            <strong className="text-slate-900">Anondo Universal Services Limited</strong>.
            Our HR & Recruitment team will review your profile and reach out to shortlisted
            candidates.
          </p>
          <div className="mx-auto mt-6 max-w-md rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Application Reference ID
            </p>
            <div className="mt-1.5 flex items-center justify-center gap-2">
              <code className="break-all text-sm font-semibold text-secondary">
                {receipt.id}
              </code>
              <button
                type="button"
                onClick={copyReference}
                className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
              >
                <FiCopy className="h-3.5 w-3.5" />
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="mt-7 inline-flex items-center justify-center rounded-xl bg-primary px-6 py-3 text-sm font-bold text-white shadow-md transition hover:bg-secondary"
          >
            Done & Return
          </button>
        </div>
      ) : (
        <form onSubmit={submit} aria-busy={busy} className="space-y-6">
          <fieldset disabled={busy} className="space-y-6">
            {/* Section 1 */}
            <section className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 sm:p-5">
              <div className="mb-4 flex items-center gap-2.5">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-secondary text-xs font-bold text-white">
                  1
                </span>
                <h3 className="text-base font-bold tracking-normal text-slate-900">
                  Personal & Contact Details
                </h3>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField
                  label="Full Name"
                  name="full_name"
                  placeholder="e.g. Md. Rakibul Hasan"
                  autoComplete="name"
                  maxLength={160}
                  required
                />
                <FormField
                  label="Email Address"
                  name="email"
                  type="email"
                  placeholder="you@example.com"
                  autoComplete="email"
                  maxLength={254}
                  required
                />
                <FormField
                  label="Mobile / Phone Number"
                  name="phone"
                  type="tel"
                  placeholder="+880 1XXX-XXXXXX"
                  autoComplete="tel"
                  maxLength={30}
                  required
                />
                <FormField
                  label="Current Residential Address"
                  name="address"
                  placeholder="Area, Thana, District"
                  autoComplete="street-address"
                  maxLength={500}
                  required
                />
              </div>
            </section>

            {/* Section 2 */}
            <section className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 sm:p-5">
              <div className="mb-4 flex items-center gap-2.5">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-secondary text-xs font-bold text-white">
                  2
                </span>
                <h3 className="text-base font-bold tracking-normal text-slate-900">
                  Qualifications & Experience
                </h3>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField
                  label="Educational Qualifications"
                  name="education"
                  multiline
                  rows={3}
                  placeholder="Highest degree, institution, passing year..."
                  maxLength={1500}
                  required
                />
                <FormField
                  label="Work / Service Experience"
                  name="experience"
                  multiline
                  rows={3}
                  placeholder="Summarize previous roles, military/law enforcement service, or write 'Fresher'..."
                  maxLength={5000}
                  required
                />
                <FormField
                  label="Current / Recent Organization (Optional)"
                  name="current_company"
                  placeholder="Company or unit name"
                  maxLength={160}
                />
                <FormField
                  label="Expected Monthly Salary in BDT (Optional)"
                  name="expected_salary"
                  placeholder="e.g. 25,000 BDT or Negotiable"
                  maxLength={100}
                />
                <FormField
                  label="Notice Period / Available From"
                  name="availability"
                  placeholder="e.g. Immediate / 15 days / 1 month"
                  maxLength={160}
                  required
                />
                <FormField
                  label="LinkedIn or Portfolio URL (Optional)"
                  name="portfolio_url"
                  type="url"
                  placeholder="https://linkedin.com/in/..."
                  maxLength={500}
                />
              </div>
            </section>

            {/* Section 3 */}
            <section className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 sm:p-5">
              <div className="mb-4 flex items-center gap-2.5">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-secondary text-xs font-bold text-white">
                  3
                </span>
                <h3 className="text-base font-bold tracking-normal text-slate-900">
                  Resume / CV & Cover Note
                </h3>
              </div>

              <div className="space-y-4">
                <div>
                  <span className="block text-sm font-medium text-slate-700">
                    Upload CV / Resume <span className="text-red-600">*</span>
                  </span>
                  <div className="mt-1.5 rounded-xl border-2 border-dashed border-slate-300 bg-white p-4 transition hover:border-secondary">
                    <input
                      ref={fileInputRef}
                      type="file"
                      name="cv"
                      accept=".pdf,.doc,.docx"
                      required
                      onChange={handleFileChange}
                      className="sr-only"
                      id="ausl-cv-upload"
                    />
                    {selectedFile ? (
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-secondary/10 text-secondary">
                            <FiFileText className="h-5 w-5" />
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-slate-900">
                              {selectedFile.name}
                            </p>
                            <p className="text-xs text-slate-500">
                              {(selectedFile.size / 1024).toFixed(0)} KB · Ready for encrypted upload
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            if (fileInputRef.current) fileInputRef.current.value = "";
                            setSelectedFile(null);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
                        >
                          <FiTrash2 className="h-3.5 w-3.5" /> Remove
                        </button>
                      </div>
                    ) : (
                      <label
                        htmlFor="ausl-cv-upload"
                        className="flex cursor-pointer flex-col items-center justify-center py-3 text-center"
                      >
                        <FiUploadCloud className="h-8 w-8 text-secondary" />
                        <span className="mt-2 text-sm font-semibold text-slate-800">
                          Click to choose your CV file
                        </span>
                        <span className="mt-1 text-xs text-slate-500">
                          Accepted formats: PDF, DOC, DOCX · Maximum size: 3 MB
                        </span>
                      </label>
                    )}
                  </div>
                </div>

                <FormField
                  label="Cover Letter / Additional Note (Optional)"
                  name="cover_letter"
                  multiline
                  rows={3}
                  placeholder="Share why you are a strong fit for this role..."
                  maxLength={8000}
                />
              </div>

              {/* Honeypot */}
              <div hidden aria-hidden="true">
                <input name="website" tabIndex={-1} autoComplete="off" />
              </div>

              <label className="mt-4 flex items-start gap-3 text-xs leading-relaxed text-slate-600 sm:text-sm">
                <input
                  type="checkbox"
                  name="consent"
                  value="true"
                  required
                  className="mt-1 h-4 w-4 shrink-0 rounded border-slate-300 text-secondary focus:ring-secondary"
                />
                <span>
                  I confirm that the information provided is accurate and I consent to{" "}
                  <Link
                    href="/privacy-policy"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-secondary underline hover:text-primary"
                  >
                    Anondo Universal Services Limited&apos;s Privacy Policy
                  </Link>{" "}
                  for recruitment evaluation and background verification.
                </span>
              </label>
            </section>
          </fieldset>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
            >
              {error}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={busy}
              className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-2.5 text-sm font-bold text-white shadow-md transition hover:bg-secondary disabled:opacity-60"
            >
              <FiSend className="h-4 w-4" />
              {busy ? "Uploading CV & Submitting..." : "Submit Application"}
            </button>
          </div>
        </form>
      )}
    </Dialog>
  );
}

import { useEffect, useState } from "react";
import { FiSave, FiStar } from "react-icons/fi";
import Dialog from "./Dialog";
import { FormField } from "./ApplicationForm";
import { apiRequest } from "@/lib/recruitment/client";
import { notifyJobsChanged } from "@/lib/recruitment/events";
import { JOB_STATUSES, JOB_TYPES } from "@/lib/recruitment/validation.mjs";
import {
  DEPARTMENT_SUGGESTIONS,
  JOB_DETAIL_LISTS,
  WORKPLACE_OPTIONS,
} from "@/lib/recruitment/job-details.mjs";

export default function JobEditor({ job, onClose, onSaved }) {
  const [busy, setBusy] = useState(false);
  const [loadingFull, setLoadingFull] = useState(Boolean(job?.id && !job?.description));
  const [record, setRecord] = useState(job || {});
  const [error, setError] = useState("");
  const [status, setStatus] = useState(
    job?.status === "archived" ? "draft" : job?.status || "published"
  );

  useEffect(() => {
    let active = true;
    if (job?.id && !job?.description) {
      setLoadingFull(true);
      apiRequest(`/api/admin/jobs/${job.id}`)
        .then((data) => {
          if (!active) return;
          setRecord(data.job);
          setStatus(data.job.status === "archived" ? "draft" : data.job.status);
        })
        .catch((err) => {
          if (active) setError(err.message);
        })
        .finally(() => {
          if (active) setLoadingFull(false);
        });
    }
    return () => {
      active = false;
    };
  }, [job]);

  async function save(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const input = Object.fromEntries(new FormData(event.currentTarget));
    input.status = event.nativeEvent.submitter?.value === "draft" ? "draft" : status;

    for (const key of [
      "responsibilities",
      "requirements",
      ...JOB_DETAIL_LISTS.map(([k]) => k),
    ]) {
      input[key] = (input[key] || "")
        .split("\n")
        .map((val) => val.trim())
        .filter(Boolean);
    }
    input.freshers_allowed = input.freshers_allowed === "on";
    input.featured = input.featured === "on";

    try {
      const result = await apiRequest(
        record.id ? `/api/admin/jobs/${record.id}` : "/api/admin/jobs",
        {
          method: record.id ? "PATCH" : "POST",
          body: JSON.stringify(input),
        }
      );
      notifyJobsChanged();
      onSaved(result.job);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const workplaces = [
    ...new Set([...WORKPLACE_OPTIONS, record.workplace].filter(Boolean)),
  ];

  return (
    <Dialog
      title={record.id ? "Edit Job Circular" : "Create Job Circular"}
      subtitle="Publish directly to the AUSL Careers Portal or save privately as a draft."
      onClose={onClose}
      busy={busy}
      size="xl"
    >
      {loadingFull ? (
        <p className="py-12 text-center text-sm text-slate-500">
          Loading position details...
        </p>
      ) : (
        <form onSubmit={save} className="space-y-6">
          <fieldset disabled={busy} className="space-y-6">
            {/* Overview */}
            <section className="rounded-xl border border-slate-200 bg-slate-50/60 p-5">
              <h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-secondary">
                1. Position Overview
              </h3>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <FormField
                  label="Job Title"
                  name="title"
                  defaultValue={record.title}
                  placeholder="e.g. Security Operations Supervisor"
                  maxLength={160}
                  required
                  className="sm:col-span-2"
                />

                <label className="block text-sm font-medium text-slate-700">
                  <span>
                    Department <span className="text-red-600">*</span>
                  </span>
                  <input
                    name="department"
                    list="ausl-departments"
                    defaultValue={record.department}
                    placeholder="Select or type department"
                    maxLength={100}
                    required
                    className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-xs focus:border-secondary focus:outline-none"
                  />
                  <datalist id="ausl-departments">
                    {DEPARTMENT_SUGGESTIONS.map((d) => (
                      <option key={d} value={d} />
                    ))}
                  </datalist>
                </label>

                <FormField
                  label="Job Location"
                  name="location"
                  defaultValue={record.location}
                  placeholder="e.g. Motijheel, Dhaka / Nationwide"
                  maxLength={160}
                  required
                />

                <label className="block text-sm font-medium text-slate-700">
                  <span>Employment Type</span>
                  <select
                    name="type"
                    defaultValue={record.type || "Full-time"}
                    className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-xs focus:border-secondary focus:outline-none"
                  >
                    {JOB_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block text-sm font-medium text-slate-700">
                  <span>Workplace Setting</span>
                  <select
                    name="workplace"
                    defaultValue={record.workplace || ""}
                    className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-xs focus:border-secondary focus:outline-none"
                  >
                    <option value="">Not specified</option>
                    {workplaces.map((w) => (
                      <option key={w} value={w}>
                        {w}
                      </option>
                    ))}
                  </select>
                </label>

                <FormField
                  label="Experience Requirement"
                  name="experience"
                  defaultValue={record.experience}
                  placeholder="e.g. 2–4 years or Retired NCO"
                  maxLength={160}
                  required
                />

                <FormField
                  label="Salary / Compensation (Optional)"
                  name="salary"
                  defaultValue={record.salary}
                  placeholder="e.g. 25,000 – 35,000 BDT / Negotiable"
                  maxLength={160}
                />

                <FormField
                  label="Vacancy Count (Optional)"
                  name="vacancy"
                  type="number"
                  min={1}
                  max={100000}
                  step={1}
                  defaultValue={record.vacancy ?? ""}
                  placeholder="e.g. 10"
                />

                <FormField
                  label="Application Deadline (Optional)"
                  name="deadline"
                  type="date"
                  defaultValue={record.deadline || ""}
                />

                <FormField
                  label="Display Published Date (Optional)"
                  name="published_date"
                  type="date"
                  defaultValue={record.published_date || ""}
                />

                <label className="block text-sm font-medium text-slate-700">
                  <span>Visibility Status</span>
                  <select
                    name="status"
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold capitalize text-slate-900 shadow-xs focus:border-secondary focus:outline-none"
                  >
                    {JOB_STATUSES.filter((s) => s !== "archived").map((s) => (
                      <option key={s} value={s}>
                        {s[0].toUpperCase() + s.slice(1)}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="mt-4 flex flex-wrap gap-6 border-t border-slate-200/80 pt-4">
                <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-semibold text-slate-800">
                  <input
                    type="checkbox"
                    name="featured"
                    defaultChecked={Boolean(record.featured)}
                    className="h-4 w-4 rounded border-slate-300 text-primary focus:ring-primary"
                  />
                  <FiStar className="h-4 w-4 text-amber-500" />
                  Pin as Featured Position on Careers
                </label>

                <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-semibold text-slate-800">
                  <input
                    type="checkbox"
                    name="freshers_allowed"
                    defaultChecked={Boolean(record.freshers_allowed)}
                    className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
                  />
                  Encourage Freshers to Apply
                </label>
              </div>
            </section>

            {/* Role Context & Responsibilities */}
            <section className="rounded-xl border border-slate-200 bg-slate-50/60 p-5">
              <h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-secondary">
                2. Role Context, Responsibilities & Skills
              </h3>
              <div className="space-y-4">
                <FormField
                  label="Role Summary / Context"
                  name="description"
                  multiline
                  rows={4}
                  defaultValue={record.description}
                  placeholder="Describe the role mission, operational environment, and reporting structure..."
                  maxLength={12000}
                  required
                />
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <FormField
                    label="Key Responsibilities (one bullet per line)"
                    name="responsibilities"
                    multiline
                    rows={5}
                    defaultValue={record.responsibilities?.join("\n")}
                    placeholder={"Supervise daily guard shifts\nMaintain incident & visitor logs"}
                    maxLength={30000}
                  />
                  <FormField
                    label="Skills & Core Competencies (one per line)"
                    name="skills"
                    multiline
                    rows={5}
                    defaultValue={record.skills?.join("\n")}
                    placeholder={"Access Control\nCCTV Monitoring\nEmergency Response"}
                    maxLength={30000}
                  />
                </div>
              </div>
            </section>

            {/* Eligibility & Requirements */}
            <section className="rounded-xl border border-slate-200 bg-slate-50/60 p-5">
              <h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-secondary">
                3. Candidate Eligibility & Requirements
              </h3>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField
                  label="Minimum Age (Optional)"
                  name="age_min"
                  type="number"
                  min={0}
                  max={100}
                  step={1}
                  defaultValue={record.age_min ?? ""}
                  placeholder="e.g. 21"
                />
                <FormField
                  label="Maximum Age (Optional)"
                  name="age_max"
                  type="number"
                  min={0}
                  max={100}
                  step={1}
                  defaultValue={record.age_max ?? ""}
                  placeholder="e.g. 45"
                />
                {JOB_DETAIL_LISTS.slice(0, 3).map(([key, label]) => (
                  <FormField
                    key={key}
                    label={`${label} (one per line)`}
                    name={key}
                    multiline
                    rows={3}
                    defaultValue={record[key]?.join("\n")}
                    maxLength={30000}
                  />
                ))}
                <FormField
                  label="Additional / Physical Requirements (one per line)"
                  name="requirements"
                  multiline
                  rows={3}
                  defaultValue={record.requirements?.join("\n")}
                  placeholder={"Minimum height 5'6\"\nClean background verification"}
                  maxLength={30000}
                />
              </div>
            </section>

            {/* Benefits */}
            <section className="rounded-xl border border-slate-200 bg-slate-50/60 p-5">
              <h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-secondary">
                4. Compensation & Other Benefits
              </h3>
              <FormField
                label="Perks, Allowances & Benefits (one per line)"
                name="benefits"
                multiline
                rows={4}
                defaultValue={record.benefits?.join("\n")}
                placeholder={"Two festival bonuses\nFree dormitory accommodation\nMedical & uniform allowance"}
                maxLength={30000}
              />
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
              className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
            >
              Cancel
            </button>
            {!record.id && status !== "draft" && (
              <button
                type="submit"
                value="draft"
                disabled={busy}
                className="rounded-xl border border-slate-300 bg-slate-100 px-5 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-200 disabled:opacity-50"
              >
                Save as Draft
              </button>
            )}
            <button
              type="submit"
              value="save"
              disabled={busy}
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-2.5 text-sm font-bold text-white shadow-md transition hover:bg-secondary disabled:opacity-60"
            >
              <FiSave className="h-4 w-4" />
              {busy
                ? "Saving..."
                : status === "published"
                ? "Publish Position"
                : status === "draft"
                ? "Save Draft"
                : "Save Changes"}
            </button>
          </div>
        </form>
      )}
    </Dialog>
  );
}

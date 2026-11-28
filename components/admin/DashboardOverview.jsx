import {
  FiArrowRight,
  FiBriefcase,
  FiCheckCircle,
  FiGlobe,
  FiInbox,
  FiStar,
  FiUsers,
} from "react-icons/fi";

const STATUS_STYLES = {
  published: "bg-emerald-50 text-emerald-700 border-emerald-200",
  draft: "bg-amber-50 text-amber-700 border-amber-200",
  closed: "bg-slate-100 text-slate-700 border-slate-200",
  archived: "bg-red-50 text-red-700 border-red-200",
  new: "bg-blue-50 text-secondary border-blue-200",
  reviewing: "bg-amber-50 text-amber-700 border-amber-200",
  shortlisted: "bg-purple-50 text-purple-700 border-purple-200",
  interview: "bg-indigo-50 text-indigo-700 border-indigo-200",
  hired: "bg-emerald-50 text-emerald-700 border-emerald-200",
  rejected: "bg-rose-50 text-rose-700 border-rose-200",
};

export function StatusBadge({ value }) {
  const style = STATUS_STYLES[value] || "bg-slate-100 text-slate-700 border-slate-200";
  const label = value === "archived" ? "In Trash" : value;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${style}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {label}
    </span>
  );
}

const PIPELINE_STAGES = [
  { key: "new", label: "New", color: "bg-secondary" },
  { key: "reviewing", label: "Reviewing", color: "bg-amber-500" },
  { key: "shortlisted", label: "Shortlisted", color: "bg-purple-500" },
  { key: "interview", label: "Interview", color: "bg-indigo-500" },
  { key: "hired", label: "Hired", color: "bg-emerald-500" },
  { key: "rejected", label: "Rejected", color: "bg-rose-400" },
];

export default function DashboardOverview({
  data,
  onNavigate,
  onFilterApplications,
  onEdit,
  onReview,
}) {
  const { stats } = data;
  const kpis = [
    {
      label: "Active Positions",
      value: stats.jobs,
      sub: `${stats.drafts} drafts · ${stats.closed} closed`,
      icon: FiBriefcase,
      accent: "bg-secondary/10 text-secondary",
      onClick: () => onNavigate("jobs"),
    },
    {
      label: "Live on Careers",
      value: stats.live,
      sub: "Accepting applications now",
      icon: FiGlobe,
      accent: "bg-emerald-100 text-emerald-700",
      onClick: () => onNavigate("jobs"),
    },
    {
      label: "Total Applications",
      value: stats.applications,
      sub: `${stats.shortlisted} in shortlist/interview`,
      icon: FiUsers,
      accent: "bg-primary/15 text-primary",
      onClick: () => onNavigate("applications"),
    },
    {
      label: "Awaiting Review",
      value: stats.new,
      sub: `${stats.hired} candidates hired`,
      icon: FiInbox,
      accent: "bg-purple-100 text-purple-700",
      onClick: () => onFilterApplications("new"),
    },
  ];

  const totalApps = Math.max(1, stats.applications || 0);

  return (
    <div className="space-y-8">
      {/* KPI Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map(({ label, value, sub, icon: Icon, accent, onClick }) => (
          <button
            key={label}
            type="button"
            onClick={onClick}
            className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-xs transition hover:-translate-y-0.5 hover:border-secondary/40 hover:shadow-md"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                {label}
              </span>
              <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${accent}`}>
                <Icon className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-4">
              <strong className="text-3xl font-extrabold text-slate-900">
                {value ?? 0}
              </strong>
              <p className="mt-1 text-xs text-slate-500">{sub}</p>
            </div>
          </button>
        ))}
      </div>

      {/* Candidate Pipeline Bar */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold tracking-normal text-slate-900">
              Candidate Pipeline Overview
            </h2>
            <p className="text-xs text-slate-500">
              Click any stage to filter candidates in that stage
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
            <FiCheckCircle className="h-4 w-4" /> {stats.hired} Hired
          </span>
        </div>

        <div className="mt-4 flex h-3 w-full overflow-hidden rounded-full bg-slate-100">
          {stats.applications > 0 ? (
            PIPELINE_STAGES.map(({ key, color }) => {
              const count = stats.pipeline?.[key] || 0;
              if (!count) return null;
              return (
                <div
                  key={key}
                  style={{ width: `${(count / totalApps) * 100}%` }}
                  className={`${color} transition-all`}
                  title={`${key}: ${count}`}
                />
              );
            })
          ) : (
            <div className="w-full bg-slate-100" />
          )}
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
          {PIPELINE_STAGES.map(({ key, label, color }) => {
            const count = stats.pipeline?.[key] ?? 0;
            return (
              <button
                key={key}
                type="button"
                onClick={() => onFilterApplications(key)}
                className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-left transition hover:border-secondary hover:bg-white"
              >
                <span className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                  <span className={`h-2.5 w-2.5 rounded-full ${color}`} />
                  {label}
                </span>
                <strong className="text-sm font-bold text-slate-900">{count}</strong>
              </button>
            );
          })}
        </div>
      </section>

      {/* Recent Positions & Latest Applications */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold tracking-normal text-slate-900">
              Recent Job Positions
            </h2>
            <button
              type="button"
              onClick={() => onNavigate("jobs")}
              className="inline-flex items-center gap-1 text-xs font-bold text-secondary hover:text-primary"
            >
              Manage all <FiArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {data.jobs.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-500">
              No job positions created yet. Click &ldquo;Post a Job&rdquo; to publish your first opening.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {data.jobs.map((job) => (
                <div
                  key={job.id}
                  className="flex items-center justify-between gap-4 py-3.5"
                >
                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={() => onEdit(job)}
                      className="flex items-center gap-1.5 text-left text-sm font-bold text-slate-900 hover:text-secondary"
                    >
                      {job.featured && (
                        <FiStar className="h-3.5 w-3.5 shrink-0 fill-amber-400 text-amber-500" />
                      )}
                      <span className="truncate">{job.title}</span>
                    </button>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {job.department} · {job.location} ·{" "}
                      <span className="font-semibold text-slate-700">
                        {job.application_count} applied
                      </span>
                      {job.new_application_count > 0 && (
                        <span className="ml-1 font-bold text-secondary">
                          ({job.new_application_count} new)
                        </span>
                      )}
                    </p>
                  </div>
                  <StatusBadge value={job.status} />
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold tracking-normal text-slate-900">
              Latest Candidate Submissions
            </h2>
            <button
              type="button"
              onClick={() => onNavigate("applications")}
              className="inline-flex items-center gap-1 text-xs font-bold text-secondary hover:text-primary"
            >
              View all <FiArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {data.applications.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-500">
              No candidate applications received yet.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {data.applications.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-4 py-3.5"
                >
                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={() => onReview(item.id)}
                      className="truncate text-left text-sm font-bold text-slate-900 hover:text-secondary"
                    >
                      {item.full_name}
                    </button>
                    <p className="mt-0.5 truncate text-xs text-slate-500">
                      {item.job_title} ·{" "}
                      {new Date(item.created_at).toLocaleDateString("en-GB")}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {item.rating && (
                      <span className="inline-flex items-center gap-0.5 text-xs font-bold text-amber-600">
                        <FiStar className="h-3 w-3 fill-amber-400" /> {item.rating}
                      </span>
                    )}
                    <StatusBadge value={item.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

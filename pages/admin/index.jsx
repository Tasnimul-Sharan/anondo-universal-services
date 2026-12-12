import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/router";
import Head from "next/head";
import Link from "next/link";
import {
  FiChevronLeft,
  FiChevronRight,
  FiDownload,
  FiExternalLink,
  FiPlus,
  FiRefreshCw,
  FiSearch,
  FiTrash2,
  FiX,
} from "react-icons/fi";
import AdminShell from "@/components/admin/AdminShell";
import DashboardOverview from "@/components/admin/DashboardOverview";
import RecordsTable from "@/components/admin/RecordsTable";
import PasswordChangeDialog from "@/components/admin/PasswordChangeDialog";
import TeamManager from "@/components/admin/TeamManager";
import JobEditor from "@/components/recruitment/JobEditor";
import ApplicationReview from "@/components/recruitment/ApplicationReview";
import Dialog from "@/components/recruitment/Dialog";
import { apiRequest } from "@/lib/recruitment/client";
import { notifyJobsChanged } from "@/lib/recruitment/events";
import { APPLICATION_STATUSES } from "@/lib/recruitment/validation.mjs";
import { siteConfig } from "@/data/siteConfig";

const VIEW_HEADERS = {
  overview: ["Executive Overview", "Live recruitment metrics, pipeline stages, and recent activity"],
  jobs: ["Job Positions", "Create, edit, feature, and smoothly reorder positions"],
  applications: ["Candidate Applications", "Search, filter, evaluate CVs, and export candidate lists"],
  team: ["Administrator Team", "Manage staff accounts with recruitment dashboard access"],
  trash: ["Trash & Recovery", "Restore archived positions or permanently purge records & CVs"],
};

export default function AdminDashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [authError, setAuthError] = useState("");
  const [view, setView] = useState("overview");
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [jobFilter, setJobFilter] = useState(null);
  const [jobCounts, setJobCounts] = useState([]);
  const [allPositionsTotal, setAllPositionsTotal] = useState(0);
  const [items, setItems] = useState([]);
  const [overview, setOverview] = useState(null);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [revision, setRevision] = useState(0);

  const [editing, setEditing] = useState(null);
  const [reviewing, setReviewing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [deleteError, setDeleteError] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [cleanupPending, setCleanupPending] = useState(0);

  const [moveError, setMoveError] = useState("");
  const [moving, setMoving] = useState(false);
  const pendingMove = useRef(null);
  const currentJobsList = useRef(null);

  const permanent = deleting?.status === "archived";

  useEffect(() => {
    let active = true;
    apiRequest("/api/admin/auth/status")
      .then((data) => {
        if (!active) return;
        if (data.setupRequired || !data.user) {
          router.replace("/admin/login");
          return;
        }
        setUser(data.user);
      })
      .catch((err) => {
        if (active) setAuthError(err.message);
      });
    return () => {
      active = false;
    };
  }, [router]);

  useEffect(() => {
    if (!user || view === "team") {
      if (view === "team") setLoading(false);
      return undefined;
    }

    const controller = new AbortController();
    setLoading(true);
    setError("");

    const query = new URLSearchParams({ page: String(page) });
    const endpoint =
      view === "overview"
        ? "overview"
        : view === "applications"
        ? "applications"
        : "jobs";

    if (status) query.set("status", status);
    if (view === "trash") query.set("trash", "true");
    if ((view === "jobs" || view === "applications") && search.trim()) {
      query.set("search", search.trim());
    }
    if (view === "applications" && jobFilter) {
      query.set("job_id", jobFilter.id);
    }

    async function loadList(quiet = false) {
      try {
        if (view === "jobs" && pendingMove.current) {
          await pendingMove.current.catch(() => {});
        }
        if (controller.signal.aborted) return;

        const data = await apiRequest(`/api/admin/${endpoint}?${query}`, {
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;

        if (view === "overview") {
          setOverview(data);
        } else {
          const lastPage = Math.max(1, Math.ceil(data.total / 20));
          if (page > lastPage) {
            setPage(lastPage);
            return;
          }
          setItems(data[endpoint] || []);
          setTotal(data.total || 0);
          if (view === "applications") {
            setJobCounts(data.jobCounts || []);
            setAllPositionsTotal(data.allPositionsTotal ?? data.total ?? 0);
          }
          if (view === "trash") {
            setCleanupPending(data.cleanupPending || 0);
          }
        }
      } catch (err) {
        if (controller.signal.aborted) return;
        if (err.status === 401) {
          router.replace("/admin/login");
          return;
        }
        if (quiet) {
          setMoveError("Could not verify latest order. Click Refresh to sync.");
        } else {
          setError(err.message);
        }
      } finally {
        if (!quiet && !controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    currentJobsList.current = view === "jobs" ? loadList : null;
    const timer = setTimeout(loadList, search ? 220 : 0);
    return () => {
      currentJobsList.current = null;
      clearTimeout(timer);
      controller.abort();
    };
  }, [user, view, page, status, search, jobFilter, revision, router]);

  function navigate(nextView) {
    setMoveError("");
    setView(nextView);
    setPage(1);
    setStatus("");
    setSearch("");
    setJobFilter(null);
    setItems([]);
    setError("");
    setNotice("");
  }

  function refreshed() {
    setRevision((v) => v + 1);
  }

  async function moveJob(job, direction, neighborId) {
    const list = currentJobsList.current;
    if (!list || pendingMove.current || moving || busy || status || search.trim()) {
      return;
    }
    const from = items.findIndex((item) => item.id === job.id);
    if (from < 0) return;
    const to = from + (direction === "up" ? -1 : 1);
    const snapshot = items;

    if (neighborId && items[to]) {
      const next = items.slice();
      [next[from], next[to]] = [next[to], next[from]];
      setItems(next);
    }

    setMoving(true);
    setMoveError("");
    const save = apiRequest("/api/admin/jobs/reorder", {
      method: "POST",
      body: JSON.stringify({ id: job.id, direction, neighborId }),
    });
    pendingMove.current = save;

    try {
      await save;
      if (!neighborId && currentJobsList.current === list) {
        await list(true);
      }
    } catch (err) {
      if (currentJobsList.current === list) {
        if (neighborId) setItems(snapshot);
        setMoveError(err.message);
        await list(true);
      }
    } finally {
      pendingMove.current = null;
      setMoving(false);
    }
  }

  async function duplicateJob(job) {
    setBusy(true);
    setError("");
    try {
      const full = job.description
        ? job
        : (await apiRequest(`/api/admin/jobs/${job.id}`)).job;
      setEditing({
        ...full,
        id: undefined,
        title: `${full.title} (Copy)`,
        status: "draft",
        featured: false,
        published_date: null,
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function removeJob() {
    setBusy(true);
    setDeleteError("");
    try {
      const result = await apiRequest(
        `/api/admin/jobs/${deleting.id}${permanent ? "?permanent=true" : ""}`,
        {
          method: "DELETE",
          ...(permanent ? { body: JSON.stringify({ confirmation }) } : {}),
        }
      );
      notifyJobsChanged();
      setDeleting(null);
      setNotice(
        permanent
          ? result.cleanup?.pending === 0
            ? "Position, applications, and CV files permanently purged."
            : "Position and applications deleted. CV cleanup queued in Trash."
          : "Position moved to Trash and hidden from public Careers."
      );
      refreshed();
    } catch (err) {
      setDeleteError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function restoreJob(job) {
    setBusy(true);
    setError("");
    try {
      const full = job.description
        ? job
        : (await apiRequest(`/api/admin/jobs/${job.id}`)).job;
      await apiRequest(`/api/admin/jobs/${job.id}`, {
        method: "PATCH",
        body: JSON.stringify({ ...full, status: "draft" }),
      });
      notifyJobsChanged();
      setNotice("Position restored as a draft. Review and publish it from Positions.");
      refreshed();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function retryCleanup() {
    setBusy(true);
    setError("");
    try {
      const result = await apiRequest("/api/admin/cv-cleanup", { method: "POST" });
      setNotice(
        result.pending
          ? `${result.pending} CV assets remain queued. Retry shortly.`
          : "All queued CV files have been permanently removed."
      );
      refreshed();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    try {
      await apiRequest("/api/admin/auth/logout", { method: "POST" });
    } finally {
      setUser(null);
      router.replace("/admin/login");
    }
  }

  function exportCsvUrl() {
    const q = new URLSearchParams({ export: "csv" });
    if (status) q.set("status", status);
    if (search.trim()) q.set("search", search.trim());
    if (jobFilter) q.set("job_id", jobFilter.id);
    return `/api/admin/applications?${q.toString()}`;
  }

  const navBadges = overview
    ? {
        applications: overview.stats.new || 0,
        trash: overview.stats.trash || 0,
      }
    : {};

  return (
    <div>
      <Head>
        <title>Administration | {siteConfig.companyName}</title>
        <meta name="robots" content="noindex,nofollow" />
      </Head>

      {!user ? (
        <main className="flex min-h-dvh flex-col items-center justify-center bg-slate-50 px-6 text-center">
          {authError ? (
            <div className="max-w-md rounded-2xl border border-red-200 bg-white p-6 shadow-sm">
              <p className="text-sm font-semibold text-red-700">{authError}</p>
              <Link
                href="/admin/login"
                className="mt-4 inline-flex rounded-xl bg-secondary px-5 py-2.5 text-sm font-bold text-white"
              >
                Go to Sign In
              </Link>
            </div>
          ) : (
            <p className="text-sm font-medium text-slate-500">
              Loading AUSL Administration...
            </p>
          )}
        </main>
      ) : (
        <AdminShell
          user={user}
          view={view}
          badges={navBadges}
          onNavigate={navigate}
          onSignOut={logout}
          onPasswordChange={() => setChangingPassword(true)}
        >
          {/* Page Header */}
          <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                {VIEW_HEADERS[view][0]}
              </h1>
              <p className="mt-1 text-sm text-slate-500">{VIEW_HEADERS[view][1]}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                href="/career-opportunities"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
              >
                <FiExternalLink className="h-4 w-4" /> View Careers
              </Link>
              <button
                type="button"
                onClick={() => setEditing({})}
                className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-secondary"
              >
                <FiPlus className="h-4 w-4" /> Post a Job
              </button>
            </div>
          </div>

          {notice && (
            <div
              role="status"
              className="mb-6 flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
            >
              <span>{notice}</span>
              <button
                type="button"
                onClick={() => setNotice("")}
                className="text-emerald-700 hover:text-emerald-950"
              >
                <FiX className="h-4 w-4" />
              </button>
            </div>
          )}

          {view === "trash" && cleanupPending > 0 && (
            <div
              role="status"
              className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
            >
              <span>
                <strong>{cleanupPending}</strong> CV document(s) queued for Cloudinary deletion.
              </span>
              <button
                type="button"
                disabled={busy}
                onClick={retryCleanup}
                className="rounded-lg bg-amber-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-amber-700"
              >
                {busy ? "Cleaning..." : "Retry CV Cleanup"}
              </button>
            </div>
          )}

          {/* Per-Position Applicant Breakdown inside Applications */}
          {view === "applications" && jobCounts.length > 0 && (
            <div className="mb-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Applicants by Position{status ? ` (${status})` : ""}
                </span>
                {jobFilter && (
                  <button
                    type="button"
                    onClick={() => {
                      setJobFilter(null);
                      setPage(1);
                    }}
                    className="inline-flex items-center gap-1 text-xs font-bold text-secondary hover:underline"
                  >
                    <FiX className="h-3.5 w-3.5" /> Show all positions ({allPositionsTotal})
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setJobFilter(null);
                    setPage(1);
                  }}
                  className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                    !jobFilter
                      ? "border-secondary bg-secondary text-white shadow-xs"
                      : "border-slate-200 bg-slate-50 text-slate-700 hover:border-secondary hover:bg-white"
                  }`}
                >
                  <span>All Positions</span>
                  <span
                    className={`rounded-full px-2 py-0.5 font-bold ${
                      !jobFilter ? "bg-white text-secondary" : "bg-slate-200/80 text-slate-800"
                    }`}
                  >
                    {allPositionsTotal}
                  </span>
                </button>
                {jobCounts.map((job) => {
                  const active = jobFilter?.id === job.id;
                  return (
                    <button
                      key={job.id}
                      type="button"
                      onClick={() => {
                        setJobFilter(active ? null : { id: job.id, title: job.title });
                        setPage(1);
                      }}
                      className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                        active
                          ? "border-secondary bg-secondary text-white shadow-xs"
                          : "border-slate-200 bg-slate-50 text-slate-700 hover:border-secondary hover:bg-white"
                      }`}
                    >
                      <span className="max-w-[240px] truncate">{job.title}</span>
                      <span
                        className={`rounded-full px-2 py-0.5 font-bold ${
                          active ? "bg-white text-secondary" : "bg-secondary/10 text-secondary"
                        }`}
                      >
                        {job.count}
                      </span>
                      {!status && job.new_count > 0 && (
                        <span
                          className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                            active ? "bg-white/20 text-white" : "bg-primary/15 text-primary"
                          }`}
                        >
                          +{job.new_count} new
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Filter & Search Toolbar for Jobs / Applications / Trash */}
          {["jobs", "applications", "trash"].includes(view) && (
            <div className="mb-5 flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              {["jobs", "applications"].includes(view) && (
                <div className="relative min-w-[220px] flex-1">
                  <FiSearch className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setPage(1);
                    }}
                    placeholder={
                      view === "jobs"
                        ? "Search title, department, location..."
                        : "Search candidate name, email, phone, or role..."
                    }
                    aria-label="Search records"
                    className="w-full rounded-xl border border-slate-300 bg-slate-50/70 py-2 pl-10 pr-3.5 text-sm text-slate-900 focus:border-secondary focus:bg-white focus:outline-none"
                  />
                </div>
              )}

              {view === "applications" && jobCounts.length > 0 && (
                <select
                  value={jobFilter?.id || ""}
                  onChange={(e) => {
                    const selected = jobCounts.find((j) => j.id === e.target.value);
                    setJobFilter(selected ? { id: selected.id, title: selected.title } : null);
                    setPage(1);
                  }}
                  aria-label="Filter by position"
                  className="max-w-[260px] rounded-xl border border-slate-300 bg-slate-50/70 px-3.5 py-2 text-sm font-medium text-slate-800 focus:border-secondary focus:bg-white focus:outline-none"
                >
                  <option value="">All Positions ({allPositionsTotal})</option>
                  {jobCounts.map((job) => (
                    <option key={job.id} value={job.id}>
                      {job.title} ({job.count})
                    </option>
                  ))}
                </select>
              )}

              {["jobs", "applications"].includes(view) && (
                <select
                  value={status}
                  onChange={(e) => {
                    setStatus(e.target.value);
                    setPage(1);
                  }}
                  aria-label="Filter by status"
                  className="rounded-xl border border-slate-300 bg-slate-50/70 px-3.5 py-2 text-sm font-medium capitalize text-slate-800 focus:border-secondary focus:bg-white focus:outline-none"
                >
                  <option value="">All Statuses</option>
                  {(view === "jobs"
                    ? ["published", "draft", "closed"]
                    : APPLICATION_STATUSES
                  ).map((s) => (
                    <option key={s} value={s}>
                      {s[0].toUpperCase() + s.slice(1)}
                    </option>
                  ))}
                </select>
              )}

              {jobFilter && (
                <button
                  type="button"
                  onClick={() => {
                    setJobFilter(null);
                    setPage(1);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-secondary/10 px-3 py-2 text-xs font-bold text-secondary hover:bg-secondary/20"
                >
                  Role: {jobFilter.title} <FiX className="h-3.5 w-3.5" />
                </button>
              )}

              <div className="ml-auto flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-500">
                  {loading ? "Syncing..." : `${total} record${total === 1 ? "" : "s"}`}
                </span>

                {view === "applications" && total > 0 && (
                  <a
                    href={exportCsvUrl()}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-100"
                  >
                    <FiDownload className="h-3.5 w-3.5 text-secondary" /> Export CSV
                  </a>
                )}

                <button
                  type="button"
                  disabled={loading}
                  onClick={refreshed}
                  title="Refresh"
                  aria-label="Refresh"
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-50"
                >
                  <FiRefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
                </button>
              </div>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mb-6 flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
            >
              <span>{error}</span>
              <button
                type="button"
                onClick={refreshed}
                className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white"
              >
                Retry
              </button>
            </div>
          )}

          {view === "jobs" && moveError && (
            <div
              role="alert"
              className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              {moveError}
            </div>
          )}

          {/* Main View Body */}
          {view === "team" ? (
            <TeamManager currentUser={user} />
          ) : loading ? (
            <div className="rounded-2xl border border-slate-200 bg-white py-16 text-center text-sm text-slate-500">
              Loading workspace records...
            </div>
          ) : (
            !error &&
            (view === "overview" ? (
              overview && (
                <DashboardOverview
                  data={overview}
                  onNavigate={navigate}
                  onFilterApplications={(stage) => {
                    navigate("applications");
                    setStatus(stage);
                  }}
                  onEdit={setEditing}
                  onReview={setReviewing}
                />
              )
            ) : (
              <RecordsTable
                items={items}
                view={view}
                onEdit={setEditing}
                onDuplicate={view === "jobs" ? duplicateJob : null}
                onDelete={(job) => {
                  setDeleting(job);
                  setDeleteError("");
                  setConfirmation("");
                }}
                onRestore={restoreJob}
                onReview={setReviewing}
                onApplications={(job) => {
                  navigate("applications");
                  setJobFilter(job);
                }}
                busy={busy}
                onMove={view === "jobs" ? moveJob : null}
                moving={moving}
                offset={(page - 1) * 20}
                total={total}
                filtered={Boolean(status || search.trim())}
              />
            ))
          )}

          {/* Pagination */}
          {!["overview", "team"].includes(view) && total > 20 && !loading && !error && (
            <div className="mt-6 flex items-center justify-center gap-3">
              <button
                type="button"
                disabled={page === 1}
                onClick={() => setPage(page - 1)}
                aria-label="Previous page"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-40"
              >
                <FiChevronLeft className="h-4 w-4" />
              </button>
              <span className="text-xs font-bold text-slate-700">
                Page {page} of {Math.ceil(total / 20)}
              </span>
              <button
                type="button"
                disabled={page * 20 >= total}
                onClick={() => setPage(page + 1)}
                aria-label="Next page"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-40"
              >
                <FiChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* Modals */}
          {editing && (
            <JobEditor
              job={editing}
              onClose={() => setEditing(null)}
              onSaved={(savedJob) => {
                setEditing(null);
                navigate("jobs");
                setNotice(
                  savedJob.status === "published"
                    ? "Job published and now live on the AUSL Careers page."
                    : savedJob.status === "draft"
                    ? "Draft saved privately."
                    : "Position updated."
                );
                refreshed();
              }}
            />
          )}

          {reviewing && (
            <ApplicationReview
              id={reviewing}
              onClose={() => setReviewing(null)}
              onSaved={refreshed}
            />
          )}

          {changingPassword && (
            <PasswordChangeDialog
              onClose={() => setChangingPassword(false)}
              onSaved={() => {
                setChangingPassword(false);
                setNotice("Administrator password updated.");
              }}
            />
          )}

          {deleting && (
            <Dialog
              title={
                permanent
                  ? "Permanently Purge Position?"
                  : "Move Position to Trash?"
              }
              onClose={() => setDeleting(null)}
              busy={busy}
              size="sm"
            >
              <p className="font-bold text-slate-900">{deleting.title}</p>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {permanent
                  ? "This permanently deletes the position, all associated candidate applications, and their uploaded CV files from Cloudinary. This action cannot be undone."
                  : "This hides the position from public Careers and moves it to Trash. Candidate applications and CVs remain safely preserved, and you can restore the position anytime."}
              </p>

              {permanent && (
                <label className="mt-4 block text-xs font-bold text-slate-700">
                  Type the exact position title to confirm:
                  <input
                    type="text"
                    value={confirmation}
                    onChange={(e) => setConfirmation(e.target.value)}
                    disabled={busy}
                    autoComplete="off"
                    className="mt-1.5 block w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-normal text-slate-900 focus:border-red-500 focus:outline-none"
                  />
                </label>
              )}

              {deleteError && (
                <p
                  role="alert"
                  className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700"
                >
                  {deleteError}
                </p>
              )}

              <div className="mt-6 flex justify-end gap-3 border-t border-slate-200 pt-4">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setDeleting(null)}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={busy || (permanent && confirmation !== deleting.title)}
                  onClick={removeJob}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-5 py-2 text-sm font-bold text-white hover:bg-red-700 disabled:opacity-40"
                >
                  <FiTrash2 className="h-4 w-4" />
                  {busy
                    ? "Processing..."
                    : permanent
                    ? "Permanently Delete"
                    : "Move to Trash"}
                </button>
              </div>
            </Dialog>
          )}
        </AdminShell>
      )}
    </div>
  );
}

AdminDashboardPage.adminPage = true;

"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  FiArrowRight,
  FiAward,
  FiBookmark,
  FiBriefcase,
  FiCalendar,
  FiCheckCircle,
  FiClock,
  FiChevronLeft,
  FiChevronRight,
  FiMapPin,
  FiSearch,
  FiShield,
  FiStar,
  FiTrendingUp,
  FiUsers,
  FiX,
} from "react-icons/fi";
import ApplicationForm from "./recruitment/ApplicationForm";
import { apiRequest } from "@/lib/recruitment/client";
import { daysUntilDeadline, formatJobDate } from "@/lib/recruitment/job-details.mjs";

const PAGE_SIZE = 6;
const STORAGE_PREFIX = "ausl:saved-job:";

const PILLARS = [
  {
    icon: FiShield,
    title: "2+ Acre Training Academy",
    description:
      "World-class residential academy in Purbachal led by retired military and law enforcement specialists.",
  },
  {
    icon: FiTrendingUp,
    title: "Structured Career Growth",
    description:
      "Clear promotion pathways across field command, corporate operations, surveillance, and management.",
  },
  {
    icon: FiAward,
    title: "Timely Pay & Welfare",
    description:
      "Guaranteed on-time compensation, festival bonuses, accommodation support, and performance recognition.",
  },
  {
    icon: FiUsers,
    title: "Prestigious Assignments",
    description:
      "Protect leading banks, embassies, corporate headquarters, industrial plants, and VIPs across Bangladesh.",
  },
];

const HIRING_STEPS = [
  { step: "01", title: "Apply Online", detail: "Submit your profile & CV in under 3 minutes." },
  { step: "02", title: "HR Screening", detail: "Credentials, background, and role alignment review." },
  { step: "03", title: "Interview & Vetting", detail: "Competency interview & physical/technical check." },
  { step: "04", title: "Academy & Onboarding", detail: "Induction at AUSL and deployment to your unit." },
];

export default function CareerPageSection() {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("");
  const [type, setType] = useState("");
  const [workplace, setWorkplace] = useState("");
  const [sortBy, setSortBy] = useState("featured");
  const [savedOnly, setSavedOnly] = useState(false);
  const [savedIds, setSavedIds] = useState([]);
  const [page, setPage] = useState(1);
  const [selectedJob, setSelectedJob] = useState(null);
  const requestRef = useRef(null);

  const loadJobs = useCallback(async (background = false) => {
    requestRef.current?.abort();
    const controller = new AbortController();
    requestRef.current = controller;
    if (!background) setLoading(true);

    try {
      const data = await apiRequest("/api/recruitment/jobs", {
        signal: controller.signal,
      });
      if (!controller.signal.aborted) {
        const list = data.jobs || [];
        setJobs(list);
        setError("");
        setDepartment((prev) =>
          list.some((j) => j.department === prev) ? prev : ""
        );
        setType((prev) => (list.some((j) => j.type === prev) ? prev : ""));
        setWorkplace((prev) =>
          list.some((j) => j.workplace === prev) ? prev : ""
        );
      }
    } catch (err) {
      if (!controller.signal.aborted && !background) {
        setError(err.message);
      }
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    loadJobs();
    const refresh = () => {
      if (!document.hidden) loadJobs(true);
    };
    const onStorage = (event) => {
      if (event.key === "recruitment:jobs-changed") refresh();
    };
    window.addEventListener("focus", refresh);
    window.addEventListener("storage", onStorage);
    window.addEventListener("recruitment:jobs-changed", refresh);
    document.addEventListener("visibilitychange", refresh);
    const interval = setInterval(refresh, 30000);
    return () => {
      requestRef.current?.abort();
      clearInterval(interval);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("recruitment:jobs-changed", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [loadJobs]);

  const syncSaved = useCallback(() => {
    try {
      const ids = jobs
        .filter((job) => localStorage.getItem(`${STORAGE_PREFIX}${job.id}`) === "true")
        .map((job) => job.id);
      setSavedIds(ids);
    } catch {
      setSavedIds([]);
    }
  }, [jobs]);

  useEffect(() => {
    syncSaved();
    window.addEventListener("storage", syncSaved);
    return () => window.removeEventListener("storage", syncSaved);
  }, [syncSaved]);

  function toggleBookmark(jobId) {
    try {
      const key = `${STORAGE_PREFIX}${jobId}`;
      if (savedIds.includes(jobId)) {
        localStorage.removeItem(key);
      } else {
        localStorage.setItem(key, "true");
      }
      syncSaved();
    } catch {
      // Ignore storage access restrictions.
    }
  }

  const departments = useMemo(
    () => [...new Set(jobs.map((j) => j.department).filter(Boolean))],
    [jobs]
  );
  const types = useMemo(
    () => [...new Set(jobs.map((j) => j.type).filter(Boolean))],
    [jobs]
  );
  const workplaces = useMemo(
    () => [...new Set(jobs.map((j) => j.workplace).filter(Boolean))],
    [jobs]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const result = jobs.filter((job) => {
      if (savedOnly && !savedIds.includes(job.id)) return false;
      if (department && job.department !== department) return false;
      if (type && job.type !== type) return false;
      if (workplace && job.workplace !== workplace) return false;
      if (!q) return true;
      const haystack = [
        job.title,
        job.department,
        job.location,
        job.description,
        job.workplace,
        ...(job.skills || []),
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });

    if (sortBy === "deadline") {
      return [...result].sort((a, b) => {
        if (!a.deadline && !b.deadline) return 0;
        if (!a.deadline) return 1;
        if (!b.deadline) return -1;
        return a.deadline.localeCompare(b.deadline);
      });
    }
    return result;
  }, [jobs, savedOnly, savedIds, department, type, workplace, search, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const activePage = Math.min(page, totalPages);
  const visibleJobs = filtered.slice(
    (activePage - 1) * PAGE_SIZE,
    activePage * PAGE_SIZE
  );

  const hasFilters = Boolean(search || department || type || workplace || savedOnly);

  function clearFilters() {
    setSearch("");
    setDepartment("");
    setType("");
    setWorkplace("");
    setSavedOnly(false);
    setPage(1);
  }

  return (
    <div className="bg-slate-50">
      {/* Why Join AUSL */}
      <section className="border-b border-slate-200 bg-white py-16">
        <div className="custom-container mx-auto">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full bg-primary/15 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-primary">
              <FiBriefcase className="h-3.5 w-3.5" /> Build Discipline & Purpose
            </span>
            <h2 className="mt-4 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Why Build Your Career at AUSL?
            </h2>
            <p className="mt-3 text-base leading-relaxed text-slate-600">
              Join one of Bangladesh&apos;s fastest-growing security, training, and corporate
              protection organizations where integrity, skill, and leadership are rewarded.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {PILLARS.map(({ icon: Icon, title, description }) => (
              <div
                key={title}
                className="group rounded-2xl border border-slate-200 bg-slate-50/60 p-6 transition duration-300 hover:-translate-y-1 hover:border-primary/40 hover:bg-white hover:shadow-lg"
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-secondary text-white shadow-sm transition group-hover:bg-primary">
                  <Icon className="h-6 w-6" />
                </span>
                <h3 className="mt-4 text-lg font-bold tracking-normal text-slate-900">
                  {title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Open Positions */}
      <section id="open-positions" className="py-16 sm:py-20">
        <div className="custom-container mx-auto">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-secondary">
                Open Opportunities
              </span>
              <h2 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">
                Current Job Openings
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setSavedOnly((v) => !v);
                  setPage(1);
                }}
                aria-pressed={savedOnly}
                className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${
                  savedOnly
                    ? "border-secondary bg-secondary text-white shadow-sm"
                    : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                }`}
              >
                <FiBookmark className="h-4 w-4" />
                Saved Jobs
                <span
                  className={`rounded-full px-2 py-0.5 text-xs ${
                    savedOnly ? "bg-white/20 text-white" : "bg-slate-100 text-slate-700"
                  }`}
                >
                  {savedIds.length}
                </span>
              </button>
            </div>
          </div>

          {/* Filter Console */}
          <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
              <div className="relative lg:col-span-4">
                <FiSearch className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search role, skill, or location..."
                  aria-label="Search positions"
                  className="w-full rounded-xl border border-slate-300 bg-slate-50/60 py-2.5 pl-10 pr-4 text-sm text-slate-900 transition focus:border-secondary focus:bg-white focus:outline-none focus:ring-2 focus:ring-secondary/20"
                />
              </div>

              <div className="lg:col-span-3">
                <select
                  value={department}
                  onChange={(e) => {
                    setDepartment(e.target.value);
                    setPage(1);
                  }}
                  aria-label="Filter by department"
                  className="w-full rounded-xl border border-slate-300 bg-slate-50/60 px-3.5 py-2.5 text-sm text-slate-800 focus:border-secondary focus:bg-white focus:outline-none"
                >
                  <option value="">All Departments</option>
                  {departments.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <div className="lg:col-span-2">
                <select
                  value={type}
                  onChange={(e) => {
                    setType(e.target.value);
                    setPage(1);
                  }}
                  aria-label="Filter by job type"
                  className="w-full rounded-xl border border-slate-300 bg-slate-50/60 px-3.5 py-2.5 text-sm text-slate-800 focus:border-secondary focus:bg-white focus:outline-none"
                >
                  <option value="">All Job Types</option>
                  {types.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div className="lg:col-span-3">
                <div className="flex gap-2">
                  {workplaces.length > 0 && (
                    <select
                      value={workplace}
                      onChange={(e) => {
                        setWorkplace(e.target.value);
                        setPage(1);
                      }}
                      aria-label="Filter by workplace"
                      className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-slate-50/60 px-3 py-2.5 text-sm text-slate-800 focus:border-secondary focus:bg-white focus:outline-none"
                    >
                      <option value="">All Workplaces</option>
                      {workplaces.map((w) => (
                        <option key={w} value={w}>
                          {w}
                        </option>
                      ))}
                    </select>
                  )}
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    aria-label="Sort positions"
                    className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-slate-50/60 px-3 py-2.5 text-sm text-slate-800 focus:border-secondary focus:bg-white focus:outline-none"
                  >
                    <option value="featured">Latest & Featured</option>
                    <option value="deadline">Closing Soon</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Quick Department Pills & Result Summary */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-slate-500">
                  {loading
                    ? "Checking open positions..."
                    : `${filtered.length} ${
                        filtered.length === 1 ? "position" : "positions"
                      } available`}
                </span>
                {hasFilters && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                  >
                    <FiX className="h-3.5 w-3.5" /> Reset filters
                  </button>
                )}
              </div>
              {departments.length > 1 && (
                <div className="flex flex-wrap gap-1.5">
                  {departments.slice(0, 5).map((dept) => (
                    <button
                      key={dept}
                      type="button"
                      onClick={() => {
                        setDepartment(department === dept ? "" : dept);
                        setPage(1);
                      }}
                      className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                        department === dept
                          ? "bg-secondary text-white"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      {dept}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Job List */}
          <div className="mt-8">
            {loading ? (
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                {[1, 2, 3, 4].map((n) => (
                  <div
                    key={n}
                    className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white p-6"
                  >
                    <div className="h-5 w-32 rounded bg-slate-200" />
                    <div className="mt-4 h-7 w-3/4 rounded bg-slate-200" />
                    <div className="mt-4 h-16 w-full rounded bg-slate-100" />
                  </div>
                ))}
              </div>
            ) : error ? (
              <div
                role="alert"
                className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center text-red-700"
              >
                <p className="font-semibold">{error}</p>
                <button
                  type="button"
                  onClick={() => loadJobs()}
                  className="mt-4 rounded-xl bg-red-600 px-5 py-2 text-sm font-semibold text-white hover:bg-red-700"
                >
                  Try Again
                </button>
              </div>
            ) : visibleJobs.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center shadow-xs">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                  <FiBriefcase className="h-7 w-7" />
                </div>
                <h3 className="mt-4 text-xl font-bold tracking-normal text-slate-900">
                  {jobs.length
                    ? "No matching positions found"
                    : "No open positions at the moment"}
                </h3>
                <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
                  {jobs.length
                    ? "Try adjusting your search keywords or clearing active filters to view all available openings."
                    : "We regularly post opportunities across security operations, training, and corporate teams. Please check back soon."}
                </p>
                {hasFilters && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="mt-5 rounded-xl bg-secondary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary"
                  >
                    Show All Positions
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                {visibleJobs.map((job) => {
                  const isSaved = savedIds.includes(job.id);
                  const remaining = daysUntilDeadline(job.deadline);
                  const urgent = remaining !== null && remaining >= 0 && remaining <= 7;

                  return (
                    <article
                      key={job.id}
                      className={`group relative flex flex-col justify-between rounded-2xl border bg-white p-6 shadow-xs transition duration-300 hover:-translate-y-0.5 hover:shadow-lg ${
                        job.featured
                          ? "border-primary/50 ring-1 ring-primary/15"
                          : "border-slate-200 hover:border-secondary/40"
                      }`}
                    >
                      <div>
                        {/* Card Top Badges */}
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex flex-wrap items-center gap-2">
                            {job.featured && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-800">
                                <FiStar className="h-3 w-3 fill-amber-500 text-amber-600" />
                                Featured
                              </span>
                            )}
                            <span className="rounded-full bg-secondary/10 px-3 py-1 text-xs font-semibold text-secondary">
                              {job.department}
                            </span>
                            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                              {job.type}
                            </span>
                            {job.freshers_allowed && (
                              <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                                Freshers Welcome
                              </span>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => toggleBookmark(job.id)}
                            aria-label={isSaved ? `Remove ${job.title} from saved` : `Save ${job.title}`}
                            title={isSaved ? "Saved on this browser" : "Save position"}
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition ${
                              isSaved
                                ? "border-primary bg-primary/10 text-primary"
                                : "border-slate-200 text-slate-400 hover:border-slate-300 hover:text-slate-700"
                            }`}
                          >
                            <FiBookmark
                              className={`h-4 w-4 ${isSaved ? "fill-primary" : ""}`}
                            />
                          </button>
                        </div>

                        {/* Title */}
                        <h3 className="mt-4 text-xl font-bold tracking-normal text-slate-900">
                          <Link
                            href={`/career-opportunities/${job.id}`}
                            className="transition hover:text-secondary"
                          >
                            {job.title}
                          </Link>
                        </h3>

                        {/* Meta Facts */}
                        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium text-slate-600 sm:text-sm">
                          <span className="inline-flex items-center gap-1.5">
                            <FiMapPin className="h-4 w-4 text-primary" />
                            {job.location}
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <FiClock className="h-4 w-4 text-secondary" />
                            Exp: {job.experience}
                          </span>
                          {job.vacancy != null && (
                            <span className="inline-flex items-center gap-1.5">
                              <FiUsers className="h-4 w-4 text-slate-400" />
                              Vacancy: {job.vacancy}
                            </span>
                          )}
                        </div>

                        {/* Salary & Workplace */}
                        <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs">
                          <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-semibold text-slate-700">
                            Salary: {job.salary || "Negotiable"}
                          </span>
                          {job.workplace && (
                            <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-slate-600">
                              {job.workplace}
                            </span>
                          )}
                          <span
                            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-semibold ${
                              urgent
                                ? "bg-red-50 text-red-700"
                                : "bg-blue-50 text-secondary"
                            }`}
                          >
                            <FiCalendar className="h-3.5 w-3.5" />
                            {job.deadline
                              ? urgent
                                ? remaining === 0
                                  ? "Closes Today"
                                  : `${remaining}d left (${formatJobDate(job.deadline)})`
                                : `Deadline: ${formatJobDate(job.deadline)}`
                              : "Open until filled"}
                          </span>
                        </div>

                        {/* Excerpt */}
                        <p className="mt-4 line-clamp-3 text-sm leading-relaxed text-slate-600">
                          {job.description}
                        </p>

                        {/* Skills preview */}
                        {job.skills?.length > 0 && (
                          <div className="mt-4 flex flex-wrap gap-1.5">
                            {job.skills.slice(0, 4).map((skill, idx) => (
                              <span
                                key={idx}
                                className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs text-slate-600"
                              >
                                {skill}
                              </span>
                            ))}
                            {job.skills.length > 4 && (
                              <span className="px-1 py-0.5 text-xs text-slate-400">
                                +{job.skills.length - 4} more
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Card Actions */}
                      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                        <Link
                          href={`/career-opportunities/${job.id}`}
                          className="inline-flex items-center gap-1.5 text-sm font-semibold text-secondary transition hover:text-primary"
                        >
                          View Full Circular <FiArrowRight className="h-4 w-4" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => setSelectedJob(job)}
                          className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-secondary"
                        >
                          Apply Now <FiArrowRight className="h-4 w-4" />
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="mt-10 flex items-center justify-center gap-3">
                <button
                  type="button"
                  disabled={activePage === 1}
                  onClick={() => setPage(activePage - 1)}
                  aria-label="Previous page"
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <FiChevronLeft className="h-5 w-5" />
                </button>
                <span className="text-sm font-semibold text-slate-700">
                  Page {activePage} of {totalPages}
                </span>
                <button
                  type="button"
                  disabled={activePage === totalPages}
                  onClick={() => setPage(activePage + 1)}
                  aria-label="Next page"
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <FiChevronRight className="h-5 w-5" />
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Recruitment Journey */}
      <section className="border-t border-slate-200 bg-secondary py-16 text-white">
        <div className="custom-container mx-auto">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-xs font-bold uppercase tracking-widest text-primary">
              Transparent & Merit-Based
            </span>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-white">
              Our 4-Step Hiring Process
            </h2>
            <p className="mt-3 text-sm text-blue-100 sm:text-base">
              Every candidate goes through a fair, disciplined evaluation designed to uphold
              AUSL&apos;s reputation for excellence.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {HIRING_STEPS.map(({ step, title, detail }) => (
              <div
                key={step}
                className="rounded-2xl border border-white/15 bg-white/10 p-6 backdrop-blur-xs"
              >
                <span className="inline-block rounded-lg bg-primary px-3 py-1 text-xs font-extrabold text-white">
                  STEP {step}
                </span>
                <h3 className="mt-4 text-lg font-bold tracking-normal text-white">
                  {title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-blue-100">{detail}</p>
              </div>
            ))}
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-3 text-xs text-blue-100 sm:text-sm">
            <FiCheckCircle className="h-4 w-4 text-primary" />
            <span>
              AUSL is an equal-opportunity employer and never charges recruitment or application
              fees from candidates.
            </span>
          </div>
        </div>
      </section>

      {selectedJob && (
        <ApplicationForm job={selectedJob} onClose={() => setSelectedJob(null)} />
      )}
    </div>
  );
}

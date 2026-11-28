import { useEffect, useId, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  FaFacebookF,
  FaLinkedinIn,
  FaWhatsapp,
} from "react-icons/fa";
import {
  FiArrowLeft,
  FiArrowRight,
  FiBookmark,
  FiBriefcase,
  FiCalendar,
  FiCheckCircle,
  FiClock,
  FiDollarSign,
  FiLink,
  FiMail,
  FiMapPin,
  FiPhoneCall,
  FiPrinter,
  FiShield,
  FiStar,
  FiUsers,
} from "react-icons/fi";
import ApplicationForm from "./ApplicationForm";
import {
  daysUntilDeadline,
  formatJobAge,
  formatJobDate,
  JOB_COMPANY_NAME,
} from "@/lib/recruitment/job-details.mjs";
import { isJobOpen } from "@/lib/recruitment/validation.mjs";
import { siteConfig } from "@/data/siteConfig";

const STORAGE_PREFIX = "ausl:saved-job:";

const TABS = [
  ["all", "All Details"],
  ["responsibilities", "Role & Responsibilities"],
  ["requirements", "Eligibility & Requirements"],
  ["benefits", "Salary & Benefits"],
];

function BulletList({ items }) {
  if (!items?.length) return null;
  return (
    <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-slate-700 sm:text-base">
      {items.map((item, idx) => (
        <li key={idx} className="flex items-start gap-2.5">
          <FiCheckCircle className="mt-1 h-4 w-4 shrink-0 text-primary" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

export default function JobDetails({ job, available = true }) {
  const [activeTab, setActiveTab] = useState("all");
  const [saved, setSaved] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [shareUrl, setShareUrl] = useState("");
  const [applying, setApplying] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const contentId = useId();

  const open = available && isJobOpen({ ...job, status: "published" }, now);
  const remaining = daysUntilDeadline(job.deadline, now);

  useEffect(() => {
    try {
      setSaved(localStorage.getItem(`${STORAGE_PREFIX}${job.id}`) === "true");
    } catch {
      // Ignore private browsing restrictions.
    }
    setShareUrl(`${window.location.origin}/career-opportunities/${job.id}`);
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, [job.id]);

  useEffect(() => {
    if (!open) setApplying(false);
  }, [open]);

  function toggleSaved() {
    try {
      const key = `${STORAGE_PREFIX}${job.id}`;
      if (saved) localStorage.removeItem(key);
      else localStorage.setItem(key, "true");
      setSaved(!saved);
      setFeedback(
        saved
          ? "Removed from saved positions on this browser."
          : "Saved to your browser bookmarks."
      );
    } catch {
      setFeedback("Unable to save job in this browser mode.");
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setFeedback("Shareable job circular link copied!");
    } catch {
      setFeedback("Copy the URL directly from your browser address bar.");
    }
  }

  const showSection = (key) => activeTab === "all" || activeTab === key;

  const summaryItems = [
    { icon: FiUsers, label: "Vacancy", value: job.vacancy ?? "Not specified" },
    { icon: FiBriefcase, label: "Employment Type", value: job.type },
    { icon: FiClock, label: "Experience", value: job.experience },
    { icon: FiMapPin, label: "Job Location", value: job.location },
    { icon: FiDollarSign, label: "Salary", value: job.salary || "Negotiable" },
    { icon: FiShield, label: "Age Requirement", value: formatJobAge(job) },
    ...(job.workplace
      ? [{ icon: FiBriefcase, label: "Workplace", value: job.workplace }]
      : []),
    {
      icon: FiCalendar,
      label: "Published On",
      value: formatJobDate(job.published_date || job.created_at),
    },
    {
      icon: FiCalendar,
      label: "Application Deadline",
      value: job.deadline ? formatJobDate(job.deadline) : "Open until filled",
    },
  ];

  return (
    <section className="bg-slate-50 pt-32 pb-24 lg:pt-44">
      <div className="custom-container mx-auto">
        {/* Top Breadcrumb */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 print:hidden">
          <Link
            href="/career-opportunities"
            className="inline-flex items-center gap-2 text-sm font-semibold text-secondary transition hover:text-primary"
          >
            <FiArrowLeft className="h-4 w-4" /> All Career Opportunities
          </Link>
          <div className="text-xs font-medium text-slate-500">
            Careers / {job.department} / <span className="text-slate-800">{job.title}</span>
          </div>
        </div>

        {/* Header Banner Card */}
        <header className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-start">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-3.5">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white p-1">
                  <Image
                    src="/anondo-universal-services-logo.jpg"
                    width={64}
                    height={64}
                    alt={JOB_COMPANY_NAME}
                    className="h-full w-full object-contain"
                  />
                </div>
                <div>
                  <p className="text-sm font-bold text-secondary sm:text-base">
                    {JOB_COMPANY_NAME}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-secondary/10 px-2.5 py-0.5 text-xs font-semibold text-secondary">
                      {job.department}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                      {job.type}
                    </span>
                    {job.featured && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800">
                        <FiStar className="h-3 w-3 fill-amber-500" /> Featured
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl lg:text-4xl">
                {job.title}
              </h1>

              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <FiMapPin className="h-4 w-4 text-primary" /> {job.location}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <FiDollarSign className="h-4 w-4 text-emerald-600" />{" "}
                  {job.salary || "Negotiable"}
                </span>
                <span className="inline-flex items-center gap-1.5 font-medium text-slate-800">
                  <FiCalendar className="h-4 w-4 text-secondary" />
                  Deadline:{" "}
                  <strong>
                    {job.deadline ? formatJobDate(job.deadline) : "Open until filled"}
                  </strong>
                  {remaining !== null && remaining >= 0 && remaining <= 7 && (
                    <span className="ml-1 rounded-full bg-red-100 px-2 py-0.5 text-xs font-bold text-red-700">
                      {remaining === 0 ? "Closes today" : `${remaining}d left`}
                    </span>
                  )}
                </span>
              </div>
            </div>

            {/* Header Actions */}
            <div className="flex flex-col items-stretch gap-3 sm:flex-row lg:flex-col lg:items-end print:hidden">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  disabled={!open}
                  onClick={() => setApplying(true)}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-bold text-white shadow-md transition hover:bg-secondary disabled:cursor-not-allowed disabled:bg-slate-300"
                >
                  {open ? "Apply For This Position" : "Applications Closed"}
                  <FiArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={toggleSaved}
                  aria-pressed={saved}
                  className={`inline-flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition ${
                    saved
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  <FiBookmark className={`h-4 w-4 ${saved ? "fill-primary" : ""}`} />
                  {saved ? "Saved" : "Save"}
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  title="Print or save PDF circular"
                  aria-label="Print circular"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
                >
                  <FiPrinter className="h-4 w-4" />
                </button>
              </div>

              {/* Share Bar */}
              <div className="flex items-center gap-2 pt-1 text-xs text-slate-500">
                <span className="font-medium">Share:</span>
                <button
                  type="button"
                  onClick={copyLink}
                  aria-label="Copy job link"
                  title="Copy job link"
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-600 transition hover:border-secondary hover:text-secondary"
                >
                  <FiLink className="h-3.5 w-3.5" />
                </button>
                {shareUrl && (
                  <>
                    <a
                      href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
                        shareUrl
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Share on Facebook"
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-600 transition hover:border-secondary hover:text-secondary"
                    >
                      <FaFacebookF className="h-3.5 w-3.5" />
                    </a>
                    <a
                      href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(
                        shareUrl
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Share on LinkedIn"
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-600 transition hover:border-secondary hover:text-secondary"
                    >
                      <FaLinkedinIn className="h-3.5 w-3.5" />
                    </a>
                    <a
                      href={`https://wa.me/?text=${encodeURIComponent(
                        `${job.title} at ${JOB_COMPANY_NAME} - ${shareUrl}`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Share on WhatsApp"
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-600 transition hover:border-emerald-600 hover:text-emerald-600"
                    >
                      <FaWhatsapp className="h-3.5 w-3.5" />
                    </a>
                  </>
                )}
              </div>
            </div>
          </div>

          {feedback && (
            <p
              role="status"
              className="mt-4 rounded-lg bg-secondary/10 px-3.5 py-2 text-xs font-semibold text-secondary"
            >
              {feedback}
            </p>
          )}

          {/* Section Filter Tabs */}
          <nav
            aria-label="Job circular sections"
            className="mt-6 flex flex-wrap gap-2 border-t border-slate-100 pt-5 print:hidden"
          >
            {TABS.map(([key, label]) => (
              <button
                key={key}
                type="button"
                aria-pressed={activeTab === key}
                aria-controls={contentId}
                onClick={() => setActiveTab(key)}
                className={`rounded-xl px-4 py-2 text-xs font-bold transition sm:text-sm ${
                  activeTab === key
                    ? "bg-secondary text-white shadow-xs"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {label}
              </button>
            ))}
          </nav>
        </header>

        {/* Two-Column Content */}
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left Main Column */}
          <div id={contentId} className="space-y-6 lg:col-span-8">
            {showSection("responsibilities") && (
              <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
                <h2 className="text-xl font-bold tracking-normal text-secondary sm:text-2xl">
                  Role Context & Responsibilities
                </h2>
                <p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-slate-700 sm:text-base">
                  {job.description}
                </p>

                {job.responsibilities?.length > 0 && (
                  <div className="mt-6 border-t border-slate-100 pt-6">
                    <h3 className="text-base font-bold tracking-normal text-slate-900 sm:text-lg">
                      Key Responsibilities
                    </h3>
                    <BulletList items={job.responsibilities} />
                  </div>
                )}

                {job.skills?.length > 0 && (
                  <div className="mt-6 border-t border-slate-100 pt-6">
                    <h3 className="text-base font-bold tracking-normal text-slate-900 sm:text-lg">
                      Skills & Core Competencies
                    </h3>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {job.skills.map((skill, idx) => (
                        <span
                          key={idx}
                          className="rounded-lg border border-secondary/20 bg-secondary/5 px-3 py-1.5 text-xs font-semibold text-secondary sm:text-sm"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </section>
            )}

            {showSection("requirements") && (
              <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
                <h2 className="text-xl font-bold tracking-normal text-secondary sm:text-2xl">
                  Eligibility & Candidate Requirements
                </h2>

                {job.education?.length > 0 && (
                  <div className="mt-5">
                    <h3 className="text-base font-bold tracking-normal text-slate-900">
                      Educational Qualifications
                    </h3>
                    <BulletList items={job.education} />
                  </div>
                )}

                {job.preferred_institutions?.length > 0 && (
                  <div className="mt-6 border-t border-slate-100 pt-5">
                    <h3 className="text-base font-bold tracking-normal text-slate-900">
                      Preferred Background / Institutions
                    </h3>
                    <BulletList items={job.preferred_institutions} />
                  </div>
                )}

                <div className="mt-6 border-t border-slate-100 pt-5">
                  <h3 className="text-base font-bold tracking-normal text-slate-900">
                    Experience Requirement
                  </h3>
                  <BulletList items={[job.experience]} />
                  {job.experience_industries?.length > 0 && (
                    <div className="mt-4">
                      <p className="text-sm font-medium text-slate-600">
                        Relevant sectors / operational areas:
                      </p>
                      <BulletList items={job.experience_industries} />
                    </div>
                  )}
                  {job.freshers_allowed && (
                    <div className="mt-4 inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-800">
                      <FiCheckCircle className="h-4 w-4 text-emerald-600" />
                      Dedicated freshers with strong discipline and aptitude are encouraged to apply.
                    </div>
                  )}
                </div>

                {(job.requirements?.length > 0 ||
                  job.age_min != null ||
                  job.age_max != null) && (
                  <div className="mt-6 border-t border-slate-100 pt-5">
                    <h3 className="text-base font-bold tracking-normal text-slate-900">
                      Additional Requirements
                    </h3>
                    <BulletList
                      items={[
                        ...(job.age_min != null || job.age_max != null
                          ? [`Age range: ${formatJobAge(job)}`]
                          : []),
                        ...(job.requirements || []),
                      ]}
                    />
                  </div>
                )}
              </section>
            )}

            {showSection("benefits") && (
              <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
                <h2 className="text-xl font-bold tracking-normal text-secondary sm:text-2xl">
                  Compensation, Workplace & Benefits
                </h2>

                <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="rounded-xl bg-slate-50 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Monthly Salary
                    </p>
                    <p className="mt-1 text-base font-bold text-slate-900">
                      {job.salary || "Negotiable"}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Employment Status
                    </p>
                    <p className="mt-1 text-base font-bold text-slate-900">{job.type}</p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Workplace
                    </p>
                    <p className="mt-1 text-base font-bold text-slate-900">
                      {job.workplace || "On-site"}
                    </p>
                  </div>
                </div>

                {job.benefits?.length > 0 && (
                  <div className="mt-6 border-t border-slate-100 pt-5">
                    <h3 className="text-base font-bold tracking-normal text-slate-900">
                      Other Benefits & Perks
                    </h3>
                    <BulletList items={job.benefits} />
                  </div>
                )}
              </section>
            )}

            {/* Bottom Apply Banner */}
            <div className="flex flex-col items-start justify-between gap-4 rounded-2xl bg-secondary p-6 text-white sm:flex-row sm:items-center sm:p-8 print:hidden">
              <div>
                <h3 className="text-xl font-bold tracking-normal text-white">
                  {open
                    ? "Ready to join Anondo Universal Services Limited?"
                    : "This position is currently closed"}
                </h3>
                <p className="mt-1 text-sm text-blue-100">
                  {open
                    ? "Prepare your updated CV (PDF/DOC/DOCX) and complete the online application."
                    : "Explore other open positions on our careers portal."}
                </p>
              </div>
              <button
                type="button"
                disabled={!open}
                onClick={() => setApplying(true)}
                className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-bold text-white shadow-md transition hover:bg-white hover:text-secondary disabled:cursor-not-allowed disabled:opacity-50"
              >
                {open ? "Apply Now" : "Closed"} <FiArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Right Sticky Sidebar */}
          <aside className="space-y-6 lg:col-span-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:sticky lg:top-28">
              <h3 className="border-b border-slate-100 pb-3 text-base font-bold tracking-normal text-slate-900">
                Position Summary
              </h3>
              <dl className="mt-4 space-y-3.5">
                {summaryItems.map(({ icon: Icon, label, value }) => (
                  <div key={label} className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-secondary">
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <dt className="text-xs font-medium text-slate-500">{label}</dt>
                      <dd className="text-sm font-semibold text-slate-900">{value}</dd>
                    </div>
                  </div>
                ))}
              </dl>

              <div className="mt-6 border-t border-slate-100 pt-5 print:hidden">
                <button
                  type="button"
                  disabled={!open}
                  onClick={() => setApplying(true)}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3 text-sm font-bold text-white shadow-sm transition hover:bg-secondary disabled:cursor-not-allowed disabled:bg-slate-300"
                >
                  {open ? "Submit Online Application" : "Applications Closed"}
                  <FiArrowRight className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-6 rounded-xl bg-slate-50 p-4 text-xs text-slate-600">
                <p className="font-bold text-slate-800">Recruitment Helpdesk</p>
                <p className="mt-1 leading-relaxed">{siteConfig.contact.address}</p>
                <div className="mt-2.5 space-y-1.5">
                  <a
                    href={siteConfig.contact.phoneHref}
                    className="flex items-center gap-2 font-medium text-secondary hover:text-primary"
                  >
                    <FiPhoneCall className="h-3.5 w-3.5" /> {siteConfig.contact.phone}
                  </a>
                  <a
                    href={siteConfig.contact.emailHref}
                    className="flex items-center gap-2 break-all font-medium text-secondary hover:text-primary"
                  >
                    <FiMail className="h-3.5 w-3.5 shrink-0" /> {siteConfig.contact.email}
                  </a>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>

      {applying && open && (
        <ApplicationForm job={job} onClose={() => setApplying(false)} />
      )}
    </section>
  );
}

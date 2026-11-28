import { useEffect, useState } from "react";
import Head from "next/head";
import Link from "next/link";
import JobDetails from "@/components/recruitment/JobDetails";
import { database } from "@/lib/recruitment/server.mjs";
import { UUID_PATTERN } from "@/lib/recruitment/validation.mjs";
import { JOB_COMPANY_NAME } from "@/lib/recruitment/job-details.mjs";

export default function JobDetailsPage({ initialJob, loadError = false }) {
  const [job, setJob] = useState(initialJob);
  const [available, setAvailable] = useState(true);

  useEffect(() => {
    setJob(initialJob);
    setAvailable(true);
    if (!initialJob) return undefined;

    const controller = new AbortController();
    async function refresh() {
      if (document.hidden) return;
      try {
        const res = await fetch(`/api/recruitment/jobs/${initialJob.id}`, {
          signal: controller.signal,
        });
        if (res.status === 404) {
          setAvailable(false);
          return;
        }
        if (res.ok) {
          const data = await res.json();
          setJob(data.job);
          setAvailable(true);
        }
      } catch {
        // Keep last valid state on transient network failure.
      }
    }

    const timer = setInterval(refresh, 30000);
    window.addEventListener("focus", refresh);
    return () => {
      controller.abort();
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, [initialJob]);

  if (loadError || !job) {
    return (
      <main className="mx-auto max-w-2xl px-6 pt-44 pb-28 text-center">
        <Head>
          <title>Position Unavailable | {JOB_COMPANY_NAME}</title>
          <meta name="robots" content="noindex" />
        </Head>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">
          Position Currently Unavailable
        </h1>
        <p className="mt-4 text-slate-600">
          We could not load this job circular right now. Please try again shortly or browse
          our active openings.
        </p>
        <Link
          href="/career-opportunities"
          className="mt-6 inline-flex items-center justify-center rounded-xl bg-secondary px-6 py-3 text-sm font-bold text-white hover:bg-primary"
        >
          View All Career Opportunities
        </Link>
      </main>
    );
  }

  const url = `https://www.anondouniversalserviceslimited.com/career-opportunities/${job.id}`;

  return (
    <>
      <Head>
        <title>
          {job.title} | Careers at {JOB_COMPANY_NAME}
        </title>
        <meta name="description" content={job.description.slice(0, 160)} />
        <link rel="canonical" href={url} />
        <meta property="og:title" content={`${job.title} | ${JOB_COMPANY_NAME}`} />
        <meta property="og:description" content={job.description.slice(0, 160)} />
        <meta property="og:url" content={url} />
        <meta
          property="og:image"
          content="https://www.anondouniversalserviceslimited.com/anondo-universal-services-logo.jpg"
        />
      </Head>
      <JobDetails key={job.id} job={job} available={available} />
    </>
  );
}

export async function getServerSideProps({ params, res }) {
  res.setHeader("Cache-Control", "no-store");
  if (!UUID_PATTERN.test(params?.id || "")) {
    return { notFound: true };
  }
  try {
    const { rows } = await database().query(
      `SELECT
         id, title, department, location, type, experience, salary, deadline,
         description, responsibilities, requirements, created_at,
         vacancy, age_min, age_max, education, preferred_institutions,
         experience_industries, freshers_allowed, skills, benefits, workplace,
         published_date, featured
       FROM public.recruitment_open_jobs
       WHERE id = $1
       LIMIT 1`,
      [params.id]
    );
    if (!rows.length) {
      return { notFound: true };
    }
    return { props: { initialJob: JSON.parse(JSON.stringify(rows[0])) } };
  } catch {
    res.statusCode = 503;
    return { props: { initialJob: null, loadError: true } };
  }
}

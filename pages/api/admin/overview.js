import { apiHandler, database, requireAdmin } from "../../../lib/recruitment/server.mjs";

export default apiHandler(["GET"], async (req, res) => {
  const db = database();
  await requireAdmin(req, db);

  const [jobStats, appStats, recentJobs, recentApps] = await Promise.all([
    db.query(`
      SELECT
        COUNT(*) FILTER (WHERE status <> 'archived')::int AS jobs,
        COUNT(*) FILTER (
          WHERE status = 'published'
            AND (deadline IS NULL OR deadline >= (now() AT TIME ZONE 'Asia/Dhaka')::date)
        )::int AS live,
        COUNT(*) FILTER (WHERE status = 'draft')::int AS drafts,
        COUNT(*) FILTER (WHERE status = 'closed')::int AS closed,
        COUNT(*) FILTER (WHERE status = 'archived')::int AS trash
      FROM public.recruitment_jobs
    `),
    db.query(`
      SELECT
        COUNT(*)::int AS total,
        COUNT(*) FILTER (WHERE status = 'new')::int AS new,
        COUNT(*) FILTER (WHERE status = 'reviewing')::int AS reviewing,
        COUNT(*) FILTER (WHERE status = 'shortlisted')::int AS shortlisted,
        COUNT(*) FILTER (WHERE status = 'interview')::int AS interview,
        COUNT(*) FILTER (WHERE status = 'hired')::int AS hired,
        COUNT(*) FILTER (WHERE status = 'rejected')::int AS rejected
      FROM public.recruitment_applications
    `),
    db.query(`
      SELECT
        j.id, j.title, j.department, j.location, j.type, j.status, j.deadline,
        j.featured, j.created_at,
        COALESCE(a.app_count, 0)::int AS application_count,
        COALESCE(a.new_count, 0)::int AS new_application_count
      FROM public.recruitment_admin_jobs j
      LEFT JOIN LATERAL (
        SELECT
          COUNT(*) AS app_count,
          COUNT(*) FILTER (WHERE status = 'new') AS new_count
        FROM public.recruitment_applications
        WHERE job_id = j.id
      ) a ON true
      ORDER BY j.admin_sort_time DESC, j.admin_sort_id DESC
      LIMIT 6
    `),
    db.query(`
      SELECT
        a.id, a.full_name, a.email, a.phone, a.status, a.rating, a.created_at,
        j.title AS job_title, j.department AS job_department
      FROM public.recruitment_applications a
      INNER JOIN public.recruitment_jobs j ON j.id = a.job_id
      ORDER BY a.created_at DESC
      LIMIT 6
    `),
  ]);

  const js = jobStats.rows[0] || {};
  const as = appStats.rows[0] || {};

  res.status(200).json({
    stats: {
      jobs: js.jobs ?? 0,
      live: js.live ?? 0,
      drafts: js.drafts ?? 0,
      closed: js.closed ?? 0,
      trash: js.trash ?? 0,
      applications: as.total ?? 0,
      new: as.new ?? 0,
      shortlisted: (as.shortlisted ?? 0) + (as.interview ?? 0),
      hired: as.hired ?? 0,
      pipeline: {
        new: as.new ?? 0,
        reviewing: as.reviewing ?? 0,
        shortlisted: as.shortlisted ?? 0,
        interview: as.interview ?? 0,
        hired: as.hired ?? 0,
        rejected: as.rejected ?? 0,
      },
    },
    jobs: recentJobs.rows,
    applications: recentApps.rows,
  });
});

import {
  apiHandler,
  database,
  pagination,
  requireAdmin,
} from "../../../../lib/recruitment/server.mjs";
import {
  isJobOpen,
  JOB_STATUSES,
  RequestError,
  validateJob,
} from "../../../../lib/recruitment/validation.mjs";

export default apiHandler(["GET", "POST"], async (req, res) => {
  const db = database();
  const user = await requireAdmin(req, db);

  if (req.method === "POST") {
    const job = validateJob({
      ...req.body,
      status: req.body?.status || "published",
    });
    if (job.status === "published" && !isJobOpen(job)) {
      throw new RequestError(
        "Choose a current or future deadline before publishing."
      );
    }

    const { rows } = await db.query(
      `INSERT INTO public.recruitment_jobs (
         title, department, location, type, experience, salary, deadline,
         description, responsibilities, requirements, vacancy, age_min, age_max,
         education, preferred_institutions, experience_industries,
         freshers_allowed, skills, benefits, workplace, published_date,
         featured, status, created_by
       ) VALUES (
         $1, $2, $3, $4, $5, $6, $7,
         $8, $9::jsonb, $10::jsonb, $11, $12, $13,
         $14::jsonb, $15::jsonb, $16::jsonb,
         $17, $18::jsonb, $19::jsonb, $20, $21,
         $22, $23, $24
       )
       RETURNING *`,
      [
        job.title,
        job.department,
        job.location,
        job.type,
        job.experience,
        job.salary,
        job.deadline,
        job.description,
        JSON.stringify(job.responsibilities),
        JSON.stringify(job.requirements),
        job.vacancy,
        job.age_min,
        job.age_max,
        JSON.stringify(job.education),
        JSON.stringify(job.preferred_institutions),
        JSON.stringify(job.experience_industries),
        job.freshers_allowed,
        JSON.stringify(job.skills),
        JSON.stringify(job.benefits),
        job.workplace,
        job.published_date,
        job.featured,
        job.status,
        user.id,
      ]
    );
    return res.status(201).json({ job: rows[0] });
  }

  const { page, limit, offset } = pagination(req.query);
  const trash = req.query.trash === "true";
  if (
    !trash &&
    req.query.status &&
    (!JOB_STATUSES.includes(req.query.status) || req.query.status === "archived")
  ) {
    throw new RequestError("Invalid job status.");
  }

  const search =
    typeof req.query.search === "string"
      ? req.query.search.trim().slice(0, 160)
      : "";

  const conditions = [];
  const values = [];

  if (trash) {
    conditions.push("j.status = 'archived'");
  } else if (req.query.status) {
    values.push(req.query.status);
    conditions.push(`j.status = $${values.length}`);
  }

  if (search) {
    const escaped = `%${search.replace(/[%_\\]/g, "\\$&")}%`;
    values.push(escaped);
    conditions.push(
      `(j.title ILIKE $${values.length} ESCAPE '\\' OR j.department ILIKE $${values.length} ESCAPE '\\' OR j.location ILIKE $${values.length} ESCAPE '\\')`
    );
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  const sourceRelation = trash
    ? "public.recruitment_jobs j"
    : "public.recruitment_admin_jobs j";
  const orderClause = trash
    ? "ORDER BY j.updated_at DESC, j.id DESC"
    : "ORDER BY j.admin_sort_time DESC, j.admin_sort_id DESC";

  const countRes = await db.query(
    `SELECT COUNT(*)::int AS total FROM ${sourceRelation} ${whereClause}`,
    values
  );
  const total = countRes.rows[0]?.total ?? 0;

  const listValues = [...values, limit, offset];
  const rowsRes = await db.query(
    `SELECT
       j.*,
       COALESCE(a.app_count, 0)::int AS application_count,
       COALESCE(a.new_count, 0)::int AS new_application_count
     FROM ${sourceRelation}
     LEFT JOIN LATERAL (
       SELECT
         COUNT(*) AS app_count,
         COUNT(*) FILTER (WHERE status = 'new') AS new_count
       FROM public.recruitment_applications
       WHERE job_id = j.id
     ) a ON true
     ${whereClause}
     ${orderClause}
     LIMIT $${listValues.length - 1} OFFSET $${listValues.length}`,
    listValues
  );

  let cleanupPending = 0;
  if (trash) {
    const cleanupRes = await db.query(
      "SELECT COUNT(*)::int AS count FROM public.recruitment_cv_deletions"
    );
    cleanupPending = cleanupRes.rows[0]?.count ?? 0;
  }

  res.status(200).json({
    jobs: rowsRes.rows,
    total,
    page,
    cleanupPending,
  });
});

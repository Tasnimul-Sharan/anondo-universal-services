import {
  apiHandler,
  database,
  pagination,
  requireAdmin,
} from "../../../../lib/recruitment/server.mjs";
import {
  APPLICATION_STATUSES,
  RequestError,
  validId,
} from "../../../../lib/recruitment/validation.mjs";

function csvCell(value) {
  const str = String(value ?? "").replace(/\r?\n/g, " ");
  if (/[",]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export default apiHandler(["GET"], async (req, res) => {
  const db = database();
  await requireAdmin(req, db);

  const conditions = [];
  const values = [];

  if (req.query.job_id) {
    values.push(validId(req.query.job_id));
    conditions.push(`a.job_id = $${values.length}`);
  }
  if (req.query.status) {
    if (!APPLICATION_STATUSES.includes(req.query.status)) {
      throw new RequestError("Invalid application status.");
    }
    values.push(req.query.status);
    conditions.push(`a.status = $${values.length}`);
  }
  const search =
    typeof req.query.search === "string"
      ? req.query.search.trim().slice(0, 160)
      : "";
  if (search) {
    const escaped = `%${search.replace(/[%_\\]/g, "\\$&")}%`;
    values.push(escaped);
    conditions.push(
      `(a.full_name ILIKE $${values.length} ESCAPE '\\' OR a.email ILIKE $${values.length} ESCAPE '\\' OR a.phone ILIKE $${values.length} ESCAPE '\\' OR j.title ILIKE $${values.length} ESCAPE '\\')`
    );
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

  if (req.query.export === "csv") {
    const { rows } = await db.query(
      `SELECT
         a.full_name, a.email, a.phone, a.address, a.current_company,
         a.expected_salary, a.availability, a.status, a.rating, a.created_at,
         j.title AS job_title, j.department AS job_department
       FROM public.recruitment_applications a
       INNER JOIN public.recruitment_jobs j ON j.id = a.job_id
       ${whereClause}
       ORDER BY a.created_at DESC
       LIMIT 1000`,
      values
    );
    const headers = [
      "Candidate Name",
      "Email",
      "Phone",
      "Position",
      "Department",
      "Status",
      "Rating",
      "Current Company",
      "Expected Salary",
      "Availability",
      "Address",
      "Applied At",
    ];
    const lines = [
      headers.join(","),
      ...rows.map((r) =>
        [
          r.full_name,
          r.email,
          r.phone,
          r.job_title,
          r.job_department,
          r.status,
          r.rating ?? "",
          r.current_company,
          r.expected_salary,
          r.availability,
          r.address,
          r.created_at,
        ]
          .map(csvCell)
          .join(",")
      ),
    ];
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="ausl-applications-${new Date().toISOString().slice(0, 10)}.csv"`
    );
    return res.status(200).send(lines.join("\n"));
  }

  const { page, limit, offset } = pagination(req.query);

  const breakdownValues = [];
  let statusJoinFilter = "";
  if (req.query.status) {
    breakdownValues.push(req.query.status);
    statusJoinFilter = "AND a.status = $1";
  }

  const [countRes, listRes, breakdownRes] = await Promise.all([
    db.query(
      `SELECT COUNT(*)::int AS total
       FROM public.recruitment_applications a
       INNER JOIN public.recruitment_jobs j ON j.id = a.job_id
       ${whereClause}`,
      values
    ),
    db.query(
      `SELECT
         a.id, a.full_name, a.email, a.phone, a.status, a.rating,
         a.expected_salary, a.availability, a.created_at, a.job_id,
         j.title AS job_title, j.department AS job_department
       FROM public.recruitment_applications a
       INNER JOIN public.recruitment_jobs j ON j.id = a.job_id
       ${whereClause}
       ORDER BY a.created_at DESC
       LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
      [...values, limit, offset]
    ),
    db.query(
      `SELECT
         j.id,
         j.title,
         j.department,
         j.status,
         COUNT(a.id)::int AS count,
         COUNT(a.id) FILTER (WHERE a.status = 'new')::int AS new_count
       FROM public.recruitment_jobs j
       LEFT JOIN public.recruitment_admin_job_order o ON o.job_id = j.id
       LEFT JOIN public.recruitment_applications a
         ON a.job_id = j.id ${statusJoinFilter}
       WHERE j.status <> 'archived'
          OR EXISTS (SELECT 1 FROM public.recruitment_applications a2 WHERE a2.job_id = j.id)
       GROUP BY j.id, j.title, j.department, j.status, o.slot_time, o.slot_id, j.created_at
       ORDER BY COUNT(a.id) DESC, COALESCE(o.slot_time, j.created_at) DESC`,
      breakdownValues
    ),
  ]);

  const total = countRes.rows[0]?.total ?? 0;
  const jobCounts = breakdownRes.rows;
  const allPositionsTotal = jobCounts.reduce((sum, item) => sum + (item.count || 0), 0);

  res.status(200).json({
    applications: listRes.rows,
    total,
    page,
    jobCounts,
    allPositionsTotal,
  });
});

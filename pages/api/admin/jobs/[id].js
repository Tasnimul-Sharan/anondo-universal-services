import { cleanupCVs } from "../../../../lib/recruitment/cv-cleanup.mjs";
import { apiHandler, database, requireAdmin } from "../../../../lib/recruitment/server.mjs";
import {
  isJobOpen,
  RequestError,
  validateJob,
  validId,
} from "../../../../lib/recruitment/validation.mjs";

export default apiHandler(["GET", "PATCH", "DELETE"], async (req, res) => {
  const db = database();
  await requireAdmin(req, db);
  const id = validId(req.query.id);

  if (req.method === "GET") {
    const { rows } = await db.query(
      "SELECT * FROM public.recruitment_jobs WHERE id = $1 LIMIT 1",
      [id]
    );
    if (!rows.length) throw new RequestError("Job not found.", 404);
    return res.status(200).json({ job: rows[0] });
  }

  if (req.method === "DELETE" && req.query.permanent === "true") {
    if (typeof req.body?.confirmation !== "string") {
      throw new RequestError("Type the job title to confirm permanent deletion.");
    }
    try {
      await db.query(
        "SELECT public.recruitment_permanently_delete_job($1, $2)",
        [id, req.body.confirmation]
      );
    } catch (error) {
      if (error?.code === "P0002") throw new RequestError("Job not found.", 404);
      if (error?.code === "23514") {
        throw new RequestError(
          "Only jobs in Trash can be permanently deleted.",
          409
        );
      }
      if (error?.code === "22023") {
        throw new RequestError("Type the exact job title to confirm.");
      }
      throw error;
    }

    let cleanup;
    try {
      cleanup = await cleanupCVs(db);
    } catch {
      cleanup = { pending: null };
    }
    return res.status(200).json({ deleted: true, cleanup });
  }

  if (req.method === "DELETE") {
    const { rows } = await db.query(
      "UPDATE public.recruitment_jobs SET status = 'archived' WHERE id = $1 RETURNING *",
      [id]
    );
    if (!rows.length) throw new RequestError("Job not found.", 404);
    return res.status(200).json({ job: rows[0] });
  }

  const job = validateJob(req.body);
  if (job.status === "published" && !isJobOpen(job)) {
    throw new RequestError(
      "Choose a current or future deadline before publishing."
    );
  }

  const { rows } = await db.query(
    `UPDATE public.recruitment_jobs SET
       title = $1,
       department = $2,
       location = $3,
       type = $4,
       experience = $5,
       salary = $6,
       deadline = $7,
       description = $8,
       responsibilities = $9::jsonb,
       requirements = $10::jsonb,
       vacancy = $11,
       age_min = $12,
       age_max = $13,
       education = $14::jsonb,
       preferred_institutions = $15::jsonb,
       experience_industries = $16::jsonb,
       freshers_allowed = $17,
       skills = $18::jsonb,
       benefits = $19::jsonb,
       workplace = $20,
       published_date = $21,
       featured = $22,
       status = $23
     WHERE id = $24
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
      id,
    ]
  );

  if (!rows.length) throw new RequestError("Job not found.", 404);
  res.status(200).json({ job: rows[0] });
});

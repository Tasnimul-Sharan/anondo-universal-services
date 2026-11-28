import { apiHandler, database, requireAdmin } from "../../../../../lib/recruitment/server.mjs";
import {
  RequestError,
  validateApplicationReview,
  validId,
} from "../../../../../lib/recruitment/validation.mjs";

export default apiHandler(["GET", "PATCH"], async (req, res) => {
  const db = database();
  await requireAdmin(req, db);
  const id = validId(req.query.id);

  if (req.method === "PATCH") {
    const review = validateApplicationReview(req.body);
    const updated = await db.query(
      `UPDATE public.recruitment_applications
       SET status = $1, notes = $2, rating = $3
       WHERE id = $4
       RETURNING id`,
      [review.status, review.notes, review.rating, id]
    );
    if (!updated.rows.length) {
      throw new RequestError("Application not found.", 404);
    }
  }

  const { rows } = await db.query(
    `SELECT
       a.*,
       j.title AS job_title,
       j.department AS job_department,
       j.location AS job_location,
       j.type AS job_type
     FROM public.recruitment_applications a
     INNER JOIN public.recruitment_jobs j ON j.id = a.job_id
     WHERE a.id = $1
     LIMIT 1`,
    [id]
  );

  if (!rows.length) {
    throw new RequestError("Application not found.", 404);
  }
  res.status(200).json({ application: rows[0] });
});

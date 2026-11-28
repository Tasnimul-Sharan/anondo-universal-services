import { apiHandler, database } from "../../../../lib/recruitment/server.mjs";
import { RequestError, validId } from "../../../../lib/recruitment/validation.mjs";

export default apiHandler(["GET"], async (req, res) => {
  const id = validId(req.query.id);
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
    [id]
  );
  if (!rows.length) {
    throw new RequestError("This position is no longer available.", 404);
  }
  res.status(200).json({ job: rows[0] });
});

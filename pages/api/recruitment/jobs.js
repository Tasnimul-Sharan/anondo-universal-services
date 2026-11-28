import { apiHandler, database } from "../../../lib/recruitment/server.mjs";

export default apiHandler(["GET"], async (_req, res) => {
  const { rows } = await database().query(
    `SELECT
       id, title, department, location, type, experience, salary, deadline,
       description, vacancy, workplace, freshers_allowed, skills,
       published_date, featured, created_at
     FROM public.recruitment_open_jobs
     ORDER BY featured DESC, COALESCE(published_date, (created_at AT TIME ZONE 'Asia/Dhaka')::date) DESC, created_at DESC
     LIMIT 100`
  );
  res.status(200).json({ jobs: rows });
});

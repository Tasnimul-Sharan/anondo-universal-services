import { apiHandler, database, requireAdmin } from "../../../../lib/recruitment/server.mjs";

export default apiHandler(["GET"], async (req, res) => {
  const db = database();
  const countRes = await db.query(
    "SELECT COUNT(*)::int AS count FROM public.recruitment_admins"
  );
  const setupRequired = (countRes.rows[0]?.count ?? 0) === 0;

  let user = null;
  if (!setupRequired) {
    try {
      user = await requireAdmin(req, db);
    } catch {
      user = null;
    }
  }

  res.status(200).json({ setupRequired, user });
});

import {
  apiHandler,
  database,
  mediaStore,
  requireAdmin,
} from "../../../../../lib/recruitment/server.mjs";
import { RequestError, validId } from "../../../../../lib/recruitment/validation.mjs";

export default apiHandler(["GET"], async (req, res) => {
  const db = database();
  await requireAdmin(req, db);
  const id = validId(req.query.id);

  const { rows } = await db.query(
    "SELECT cv_public_id, cv_name FROM public.recruitment_applications WHERE id = $1 LIMIT 1",
    [id]
  );
  if (!rows.length) {
    throw new RequestError("Application not found.", 404);
  }

  const url = mediaStore().utils.private_download_url(rows[0].cv_public_id, "", {
    resource_type: "raw",
    type: "authenticated",
    attachment: true,
    expires_at: Math.floor(Date.now() / 1000) + 300,
  });

  res.status(200).json({ url, name: rows[0].cv_name, expires_in: 300 });
});

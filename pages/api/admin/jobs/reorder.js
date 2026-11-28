import { apiHandler, database, requireAdmin } from "../../../../lib/recruitment/server.mjs";
import { RequestError, validId } from "../../../../lib/recruitment/validation.mjs";

export default apiHandler(["POST"], async (req, res) => {
  const db = database();
  await requireAdmin(req, db);

  const { id, direction, neighborId } = req.body || {};
  if (!["up", "down"].includes(direction)) {
    throw new RequestError("Invalid move direction.");
  }

  try {
    await db.query("SELECT public.recruitment_move_admin_job($1, $2, $3)", [
      validId(id),
      direction,
      neighborId == null ? null : validId(neighborId),
    ]);
  } catch (error) {
    if (error?.code === "P0002") {
      throw new RequestError(
        "The job list has changed. Check the refreshed order and try again.",
        409
      );
    }
    throw error;
  }

  res.status(200).json({ moved: true });
});

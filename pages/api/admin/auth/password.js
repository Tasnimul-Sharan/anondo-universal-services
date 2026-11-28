import {
  hashPassword,
  validatePasswordStrength,
  verifyPassword,
} from "../../../../lib/recruitment/auth.mjs";
import { apiHandler, database, requireAdmin } from "../../../../lib/recruitment/server.mjs";
import { RequestError } from "../../../../lib/recruitment/validation.mjs";

export default apiHandler(["POST"], async (req, res) => {
  const db = database();
  const user = await requireAdmin(req, db);
  const { currentPassword, newPassword, confirmPassword } = req.body || {};

  if (!currentPassword || typeof currentPassword !== "string") {
    throw new RequestError("Enter your current password.");
  }
  validatePasswordStrength(newPassword, "New password");
  if (newPassword !== confirmPassword) {
    throw new RequestError("New passwords do not match.");
  }
  if (newPassword === currentPassword) {
    throw new RequestError("Choose a different new password.");
  }

  const { rows } = await db.query(
    "SELECT password_hash FROM public.recruitment_admins WHERE id = $1 LIMIT 1",
    [user.id]
  );
  if (!rows.length || !(await verifyPassword(currentPassword, rows[0].password_hash))) {
    throw new RequestError("Current password could not be verified.", 401);
  }

  const nextHash = await hashPassword(newPassword);
  await db.query(
    "UPDATE public.recruitment_admins SET password_hash = $1 WHERE id = $2",
    [nextHash, user.id]
  );
  // Revoke other active sessions for this user while preserving the current session.
  await db.query(
    "DELETE FROM public.recruitment_admin_sessions WHERE admin_id = $1 AND id <> $2",
    [user.id, user.session_id]
  );

  res.status(200).json({ ok: true });
});

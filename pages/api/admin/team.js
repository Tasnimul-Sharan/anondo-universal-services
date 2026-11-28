import { hashPassword } from "../../../lib/recruitment/auth.mjs";
import { apiHandler, database, requireAdmin } from "../../../lib/recruitment/server.mjs";
import { RequestError, textField, validId } from "../../../lib/recruitment/validation.mjs";

export default apiHandler(["GET", "POST", "DELETE"], async (req, res) => {
  const db = database();
  const actor = await requireAdmin(req, db);

  if (req.method === "GET") {
    const { rows } = await db.query(
      `SELECT id, email, full_name, role, last_login_at, created_at
       FROM public.recruitment_admins
       ORDER BY created_at ASC`
    );
    return res.status(200).json({ admins: rows });
  }

  if (req.method === "POST") {
    const fullName = textField(req.body, "full_name", "Full name", 120, true);
    const email = textField(req.body, "email", "Email address", 254, true).toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new RequestError("Enter a valid email address.");
    }
    const role = req.body?.role === "owner" ? "owner" : "admin";
    if (role === "owner" && actor.role !== "owner") {
      throw new RequestError("Only an owner administrator can grant owner privileges.", 403);
    }
    const passwordHash = await hashPassword(req.body?.password);

    try {
      const { rows } = await db.query(
        `INSERT INTO public.recruitment_admins (email, full_name, password_hash, role)
         VALUES ($1, $2, $3, $4)
         RETURNING id, email, full_name, role, last_login_at, created_at`,
        [email, fullName, passwordHash, role]
      );
      return res.status(201).json({ admin: rows[0] });
    } catch (error) {
      if (error?.code === "23505") {
        throw new RequestError("An administrator with this email already exists.", 409);
      }
      throw error;
    }
  }

  const targetId = validId(req.query.id);
  if (targetId === actor.id) {
    throw new RequestError("You cannot remove your own active administrator account.");
  }
  const countRes = await db.query(
    "SELECT COUNT(*)::int AS count FROM public.recruitment_admins"
  );
  if ((countRes.rows[0]?.count ?? 0) <= 1) {
    throw new RequestError("At least one administrator account must remain active.");
  }
  const deleted = await db.query(
    "DELETE FROM public.recruitment_admins WHERE id = $1 RETURNING id",
    [targetId]
  );
  if (!deleted.rows.length) {
    throw new RequestError("Administrator account not found.", 404);
  }
  res.status(200).json({ deleted: true });
});

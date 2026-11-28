import {
  buildSessionCookie,
  generateSessionToken,
  hashSessionToken,
  SESSION_DURATION_SECONDS,
  verifyPassword,
} from "../../../../lib/recruitment/auth.mjs";
import {
  apiHandler,
  clientIpHash,
  database,
  enforceRateLimit,
} from "../../../../lib/recruitment/server.mjs";
import { RequestError, textField } from "../../../../lib/recruitment/validation.mjs";

export default apiHandler(["POST"], async (req, res) => {
  const db = database();
  await enforceRateLimit(req, db, {
    scope: "admin-login",
    maxHits: 10,
    windowSeconds: 900,
  });

  const email = textField(req.body, "email", "Email address", 254, true).toLowerCase();
  const password = typeof req.body?.password === "string" ? req.body.password : "";
  if (!password) {
    throw new RequestError("Enter your password.");
  }

  const { rows } = await db.query(
    `SELECT id, email, full_name, role, password_hash, created_at
     FROM public.recruitment_admins
     WHERE email = $1
     LIMIT 1`,
    [email]
  );

  const admin = rows[0];
  const valid = admin ? await verifyPassword(password, admin.password_hash) : false;
  if (!valid) {
    throw new RequestError("Invalid email address or password.", 401);
  }

  const token = generateSessionToken();
  const tokenHash = hashSessionToken(token);
  const userAgent = String(req.headers["user-agent"] || "").slice(0, 300);

  await db.query("DELETE FROM public.recruitment_admin_sessions WHERE expires_at <= now()");
  await db.query(
    `INSERT INTO public.recruitment_admin_sessions (admin_id, token_hash, ip_hash, user_agent, expires_at)
     VALUES ($1, $2, $3, $4, now() + make_interval(secs => $5))`,
    [admin.id, tokenHash, clientIpHash(req, "session"), userAgent, SESSION_DURATION_SECONDS]
  );
  await db.query(
    "UPDATE public.recruitment_admins SET last_login_at = now() WHERE id = $1",
    [admin.id]
  );

  res.setHeader("Set-Cookie", buildSessionCookie(token));
  res.status(200).json({
    user: {
      id: admin.id,
      email: admin.email,
      full_name: admin.full_name,
      role: admin.role,
      created_at: admin.created_at,
    },
  });
});

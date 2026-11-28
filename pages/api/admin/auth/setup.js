import {
  buildSessionCookie,
  generateSessionToken,
  hashPassword,
  hashSessionToken,
  SESSION_DURATION_SECONDS,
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
    scope: "admin-setup",
    maxHits: 10,
    windowSeconds: 900,
  });

  const fullName = textField(req.body, "full_name", "Full name", 120, true);
  const email = textField(req.body, "email", "Email address", 254, true).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new RequestError("Enter a valid email address.");
  }
  const password = req.body?.password;
  const confirm = req.body?.confirm;
  if (password !== confirm) {
    throw new RequestError("Passwords do not match.");
  }
  const passwordHash = await hashPassword(password);

  const client = await db.connect();
  try {
    await client.query("BEGIN");
    await client.query("LOCK TABLE public.recruitment_admins IN EXCLUSIVE MODE");
    const existing = await client.query(
      "SELECT COUNT(*)::int AS count FROM public.recruitment_admins"
    );
    if ((existing.rows[0]?.count ?? 0) > 0) {
      throw new RequestError(
        "Administrator setup has already been completed. Sign in with your account.",
        403
      );
    }

    const adminRes = await client.query(
      `INSERT INTO public.recruitment_admins (email, full_name, password_hash, role, last_login_at)
       VALUES ($1, $2, $3, 'owner', now())
       RETURNING id, email, full_name, role, created_at`,
      [email, fullName, passwordHash]
    );
    const user = adminRes.rows[0];

    const token = generateSessionToken();
    const tokenHash = hashSessionToken(token);
    const userAgent = String(req.headers["user-agent"] || "").slice(0, 300);

    await client.query(
      `INSERT INTO public.recruitment_admin_sessions (admin_id, token_hash, ip_hash, user_agent, expires_at)
       VALUES ($1, $2, $3, $4, now() + make_interval(secs => $5))`,
      [user.id, tokenHash, clientIpHash(req, "session"), userAgent, SESSION_DURATION_SECONDS]
    );

    await client.query("COMMIT");
    res.setHeader("Set-Cookie", buildSessionCookie(token));
    res.status(201).json({ user });
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    client.release();
  }
});

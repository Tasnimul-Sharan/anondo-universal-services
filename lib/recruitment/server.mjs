import { v2 as cloudinary } from "cloudinary";
import { createHmac } from "node:crypto";
import { database } from "./db.mjs";
import { extractSessionToken, hashSessionToken } from "./auth.mjs";
import { RequestError } from "./validation.mjs";

export { database } from "./db.mjs";

export const CV_UPLOAD_PREFIX = "recruitment/ausl/cvs";

export function mediaStore() {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } =
    process.env;
  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
    throw new RequestError(
      "CV uploads are not configured yet. Please try again later.",
      503
    );
  }
  cloudinary.config({
    cloud_name: CLOUDINARY_CLOUD_NAME,
    api_key: CLOUDINARY_API_KEY,
    api_secret: CLOUDINARY_API_SECRET,
    secure: true,
  });
  return cloudinary;
}

export function clientIpHash(req, scope = "default") {
  const secret =
    process.env.CLOUDINARY_API_SECRET ||
    process.env.DATABASE_URL ||
    "ausl-rate-limit";
  const ip = process.env.VERCEL
    ? String(req.headers?.["x-vercel-forwarded-for"] || req.socket?.remoteAddress || "unknown")
        .split(",")[0]
        .trim()
    : req.socket?.remoteAddress || "unknown";
  return createHmac("sha256", secret).update(`${scope}:${ip}`).digest("hex");
}

export async function enforceRateLimit(
  req,
  db,
  { scope = "apply", maxHits = 10, windowSeconds = 3600 } = {}
) {
  const bucket = clientIpHash(req, scope);
  const { rows } = await db.query(
    "SELECT public.recruitment_take_rate_limit($1, $2, $3) AS allowed",
    [bucket, maxHits, windowSeconds]
  );
  if (!rows[0]?.allowed) {
    throw new RequestError(
      "Too many attempts from your network. Please wait and try again later.",
      429
    );
  }
}

export async function requireAdmin(req, db = database()) {
  const rawToken = extractSessionToken(req);
  if (!rawToken) {
    throw new RequestError("Please sign in to continue.", 401);
  }
  const tokenHash = hashSessionToken(rawToken);
  const { rows } = await db.query(
    `SELECT
       a.id,
       a.email,
       a.full_name,
       a.role,
       a.created_at,
       s.id AS session_id
     FROM public.recruitment_admin_sessions s
     INNER JOIN public.recruitment_admins a ON a.id = s.admin_id
     WHERE s.token_hash = $1
       AND s.expires_at > now()
     LIMIT 1`,
    [tokenHash]
  );
  if (!rows.length) {
    throw new RequestError(
      "Your session has expired or is invalid. Please sign in again.",
      401
    );
  }
  return rows[0];
}

export function apiHandler(methods, handler) {
  return async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");
    if (!methods.includes(req.method)) {
      res.setHeader("Allow", methods.join(", "));
      return res.status(405).json({ error: "Method not allowed." });
    }
    try {
      await handler(req, res);
    } catch (error) {
      if (error instanceof RequestError) {
        return res.status(error.status).json({ error: error.message });
      }
      if (error?.code === "42P01" || error?.code === "42883") {
        return res.status(503).json({
          error:
            "Recruitment database schema is not initialized yet. Run `npm run db:migrate`.",
        });
      }
      console.error(
        "Recruitment request failed:",
        error?.code || error?.name || "unknown"
      );
      return res.status(500).json({
        error: "We could not complete this request. Please try again.",
      });
    }
  };
}

export function pagination(query, pageSize = 20) {
  const page = Math.max(
    1,
    Math.min(100000, Number.parseInt(query?.page, 10) || 1)
  );
  return { page, limit: pageSize, offset: (page - 1) * pageSize };
}

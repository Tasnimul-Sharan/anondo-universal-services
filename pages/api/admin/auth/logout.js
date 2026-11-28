import {
  clearSessionCookie,
  extractSessionToken,
  hashSessionToken,
} from "../../../../lib/recruitment/auth.mjs";
import { apiHandler, database } from "../../../../lib/recruitment/server.mjs";

export default apiHandler(["POST"], async (req, res) => {
  const rawToken = extractSessionToken(req);
  if (rawToken) {
    try {
      await database().query(
        "DELETE FROM public.recruitment_admin_sessions WHERE token_hash = $1",
        [hashSessionToken(rawToken)]
      );
    } catch {
      // Always clear cookie even if session cleanup fails.
    }
  }
  res.setHeader("Set-Cookie", clearSessionCookie());
  res.status(200).json({ ok: true });
});

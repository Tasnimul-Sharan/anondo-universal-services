import { mediaStore } from "./server.mjs";

export async function cleanupCVs(db) {
  const { rows } = await db.query(
    `SELECT public_id
     FROM public.recruitment_cv_deletions
     ORDER BY created_at ASC
     LIMIT 20`
  );
  let cleaned = 0;
  if (rows.length) {
    const media = mediaStore();
    for (const item of rows) {
      try {
        const result = await media.uploader.destroy(item.public_id, {
          resource_type: "raw",
          type: "authenticated",
          invalidate: true,
        });
        if (!["ok", "not found"].includes(result.result)) continue;
        await db.query(
          "DELETE FROM public.recruitment_cv_deletions WHERE public_id = $1",
          [item.public_id]
        );
        cleaned++;
      } catch {
        // Retain failed asset IDs in queue for subsequent admin retry.
      }
    }
  }
  const pendingResult = await db.query(
    "SELECT COUNT(*)::int AS count FROM public.recruitment_cv_deletions"
  );
  return { cleaned, pending: pendingResult.rows[0]?.count ?? 0 };
}

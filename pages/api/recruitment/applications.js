import { randomUUID } from "node:crypto";
import {
  apiHandler,
  CV_UPLOAD_PREFIX,
  database,
  enforceRateLimit,
  mediaStore,
} from "../../../lib/recruitment/server.mjs";
import {
  isJobOpen,
  MAX_CV_BYTES,
  RequestError,
  validateApplication,
} from "../../../lib/recruitment/validation.mjs";
import {
  cleanTemporaryFiles,
  parseApplication,
  validateCv,
} from "../../../lib/recruitment/upload.mjs";

export const config = { api: { bodyParser: false } };

export default apiHandler(["POST"], async (req, res) => {
  if (!req.headers["content-type"]?.startsWith("multipart/form-data")) {
    throw new RequestError("Submit the application form with your CV.");
  }
  if (Number(req.headers["content-length"]) > MAX_CV_BYTES + 64 * 1024) {
    throw new RequestError("Your CV must be 3 MB or smaller.", 413);
  }

  const db = database();
  const media = mediaStore();
  await enforceRateLimit(req, db, {
    scope: "apply",
    maxHits: 10,
    windowSeconds: 3600,
  });

  const temporaryFiles = [];
  let uploadedId;
  let saved = false;

  try {
    const { input, cv } = await parseApplication(req, temporaryFiles);
    const application = validateApplication(input);
    const extension = await validateCv(cv);

    const jobResult = await db.query(
      "SELECT id, status, deadline FROM public.recruitment_jobs WHERE id = $1 LIMIT 1",
      [application.job_id]
    );
    if (!isJobOpen(jobResult.rows[0])) {
      throw new RequestError(
        "This position is no longer accepting applications.",
        409
      );
    }

    const dupResult = await db.query(
      "SELECT id FROM public.recruitment_applications WHERE job_id = $1 AND email = $2 LIMIT 1",
      [application.job_id, application.email]
    );
    if (dupResult.rows.length) {
      throw new RequestError(
        "An application for this position has already been received with this email.",
        409
      );
    }

    const id = randomUUID();
    uploadedId = `${CV_UPLOAD_PREFIX}/${id}.${extension}`;
    const upload = await media.uploader.upload(cv.filepath, {
      public_id: uploadedId,
      resource_type: "raw",
      type: "authenticated",
      overwrite: false,
    });

    const safeCvName = (cv.originalFilename || `cv.${extension}`)
      .replace(/[\x00-\x1f]/g, "")
      .slice(0, 200);

    try {
      await db.query(
        `INSERT INTO public.recruitment_applications (
           id, job_id, full_name, email, phone, address, education, experience,
           current_company, expected_salary, availability, portfolio_url,
           cover_letter, consent_at, cv_url, cv_public_id, cv_name, cv_bytes
         ) VALUES (
           $1, $2, $3, $4, $5, $6, $7, $8,
           $9, $10, $11, $12,
           $13, $14, $15, $16, $17, $18
         )`,
        [
          id,
          application.job_id,
          application.full_name,
          application.email,
          application.phone,
          application.address,
          application.education,
          application.experience,
          application.current_company,
          application.expected_salary,
          application.availability,
          application.portfolio_url,
          application.cover_letter,
          application.consent_at,
          upload.secure_url,
          upload.public_id,
          safeCvName,
          cv.size,
        ]
      );
    } catch (error) {
      if (error?.code === "23505") {
        throw new RequestError(
          "An application for this position has already been received with this email.",
          409
        );
      }
      if (error?.code === "P0001") {
        throw new RequestError(
          "This position is no longer accepting applications.",
          409
        );
      }
      throw error;
    }

    saved = true;
    res.status(201).json({
      id,
      message: "Your application has been received successfully.",
    });
  } finally {
    await cleanTemporaryFiles(temporaryFiles);
    if (uploadedId && !saved) {
      try {
        const retained = await db.query(
          "SELECT id FROM public.recruitment_applications WHERE cv_public_id = $1 LIMIT 1",
          [uploadedId]
        );
        if (!retained.rows.length) {
          await media.uploader.destroy(uploadedId, {
            resource_type: "raw",
            type: "authenticated",
          });
        }
      } catch {
        console.error(
          "Recruitment CV cleanup failed; check orphaned authenticated assets."
        );
      }
    }
  }
});

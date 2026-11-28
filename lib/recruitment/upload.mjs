import formidable from "formidable";
import { fileTypeFromBuffer } from "file-type";
import { readFile, stat, unlink } from "node:fs/promises";
import { MAX_CV_BYTES, RequestError } from "./validation.mjs";

export async function parseApplication(req, temporaryFiles) {
  const form = formidable({
    maxFileSize: MAX_CV_BYTES,
    maxTotalFileSize: MAX_CV_BYTES,
    maxFiles: 1,
    maxFields: 24,
    maxFieldsSize: 32 * 1024,
    allowEmptyFiles: false,
  });
  form.on("fileBegin", (_name, file) => temporaryFiles.push(file.filepath));
  let fields, files;
  try {
    [fields, files] = await form.parse(req);
  } catch {
    throw new RequestError(
      "Upload one PDF, DOC or DOCX CV up to 3 MB, and complete all required fields."
    );
  }
  const input = {};
  for (const [key, values] of Object.entries(fields)) {
    if (values.length !== 1) throw new RequestError("Invalid form submission.");
    input[key] = values[0];
  }
  const cv = files.cv?.[0];
  if (!cv || Object.keys(files).length !== 1) {
    throw new RequestError("Please attach your CV document.");
  }
  return { input, cv };
}

export async function validateCv(file) {
  if (!file.size || file.size > MAX_CV_BYTES) {
    throw new RequestError("Your CV must be 3 MB or smaller.");
  }
  const extension = file.originalFilename?.split(".").pop()?.toLowerCase();
  if (!["pdf", "doc", "docx"].includes(extension)) {
    throw new RequestError("Upload a valid PDF, DOC or DOCX document.");
  }
  let contents;
  try {
    const details = await stat(file.filepath);
    if (!details.isFile() || !details.size || details.size > MAX_CV_BYTES) {
      throw new RequestError("Your CV must be 3 MB or smaller.");
    }
    contents = await readFile(file.filepath);
  } catch (error) {
    if (error instanceof RequestError) throw error;
    console.error("Recruitment CV temp file read failed:", error?.code || error?.name);
    throw new RequestError(
      "We could not process your CV right now. Please try again shortly.",
      503
    );
  }
  if (!contents.length || contents.length > MAX_CV_BYTES) {
    throw new RequestError("Your CV must be 3 MB or smaller.");
  }
  let detected;
  try {
    detected = await fileTypeFromBuffer(contents);
  } catch (error) {
    console.error("Recruitment CV signature check failed:", error?.code || error?.name);
    throw new RequestError(
      "This CV could not be read. Upload a valid PDF, DOC or DOCX document."
    );
  }
  const valid =
    (extension === "pdf" && detected?.ext === "pdf") ||
    (extension === "docx" && detected?.ext === "docx") ||
    (extension === "doc" && detected?.ext === "cfb");
  if (!valid) {
    throw new RequestError("Upload a valid PDF, DOC or DOCX document.");
  }
  return extension;
}

export async function cleanTemporaryFiles(paths) {
  await Promise.all(paths.map((filePath) => unlink(filePath).catch(() => {})));
}

import { JOB_DETAIL_LISTS } from "./job-details.mjs";

export const JOB_TYPES = ["Full-time", "Part-time", "Contract", "Internship"];
export const JOB_STATUSES = ["draft", "published", "closed", "archived"];
export const APPLICATION_STATUSES = [
  "new",
  "reviewing",
  "shortlisted",
  "interview",
  "hired",
  "rejected",
];
export const MAX_CV_BYTES = 3 * 1024 * 1024;
export const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export class RequestError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

export function textField(input, key, label, max, required = true) {
  const value = input?.[key];
  if (value != null && typeof value !== "string") {
    throw new RequestError(`${label} is invalid.`);
  }
  const text = (value || "").trim();
  if (required && !text) throw new RequestError(`${label} is required.`);
  if (text.length > max) {
    throw new RequestError(`${label} must be ${max} characters or less.`);
  }
  return text;
}

export function validId(id) {
  if (typeof id !== "string" || !UUID_PATTERN.test(id)) {
    throw new RequestError("Invalid record ID.");
  }
  return id;
}

function validDateString(value, label) {
  if (!value) return null;
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
    !Number.isFinite(Date.parse(value)) ||
    new Date(value).toISOString().slice(0, 10) !== value
  ) {
    throw new RequestError(`Select a valid ${label.toLowerCase()}.`);
  }
  return value;
}

export function validateJob(input) {
  if (!input || typeof input !== "object") {
    throw new RequestError("Invalid job payload.");
  }
  const job = {};
  for (const [key, label, max, required] of [
    ["title", "Job title", 160, true],
    ["department", "Department", 100, true],
    ["location", "Location", 160, true],
    ["experience", "Experience", 160, true],
    ["salary", "Salary", 160, false],
    ["description", "Description", 12000, true],
  ]) {
    job[key] = textField(input, key, label, max, required);
  }

  if (!JOB_TYPES.includes(input.type)) {
    throw new RequestError("Select a valid job type.");
  }
  if (!JOB_STATUSES.includes(input.status)) {
    throw new RequestError("Select a valid job status.");
  }
  job.type = input.type;
  job.status = input.status;
  job.deadline = validDateString(
    textField(input, "deadline", "Deadline", 10, false),
    "Deadline"
  );

  for (const key of ["responsibilities", "requirements"]) {
    if (
      !Array.isArray(input[key]) ||
      input[key].length > 30 ||
      input[key].some((item) => typeof item !== "string" || item.length > 1000)
    ) {
      throw new RequestError(
        `Provide up to 30 ${key}, each under 1,000 characters.`
      );
    }
    job[key] = input[key].map((item) => item.trim()).filter(Boolean);
  }

  for (const [key, label] of JOB_DETAIL_LISTS) {
    if (!Object.hasOwn(input, key)) {
      job[key] = [];
      continue;
    }
    if (
      !Array.isArray(input[key]) ||
      input[key].length > 30 ||
      input[key].some((item) => typeof item !== "string" || item.length > 1000)
    ) {
      throw new RequestError(
        `Provide up to 30 items for ${label.toLowerCase()}, each under 1,000 characters.`
      );
    }
    job[key] = input[key].map((item) => item.trim()).filter(Boolean);
  }

  for (const [key, label, min, max] of [
    ["vacancy", "Vacancy", 1, 100000],
    ["age_min", "Minimum age", 0, 100],
    ["age_max", "Maximum age", 0, 100],
  ]) {
    if (!Object.hasOwn(input, key)) {
      job[key] = null;
      continue;
    }
    const value = input[key];
    if (value === "" || value == null) {
      job[key] = null;
      continue;
    }
    if (
      !["number", "string"].includes(typeof value) ||
      !/^\d+$/.test(String(value)) ||
      !Number.isSafeInteger(Number(value)) ||
      Number(value) < min ||
      Number(value) > max
    ) {
      throw new RequestError(
        `${label} must be a whole number between ${min} and ${max}.`
      );
    }
    job[key] = Number(value);
  }

  if (job.age_min != null && job.age_max != null && job.age_min > job.age_max) {
    throw new RequestError("Maximum age must not be less than minimum age.");
  }

  job.workplace = Object.hasOwn(input, "workplace")
    ? textField(input, "workplace", "Workplace", 160, false)
    : "";

  if (Object.hasOwn(input, "freshers_allowed")) {
    if (typeof input.freshers_allowed !== "boolean") {
      throw new RequestError("Select a valid freshers preference.");
    }
    job.freshers_allowed = input.freshers_allowed;
  } else {
    job.freshers_allowed = false;
  }

  if (Object.hasOwn(input, "featured")) {
    if (typeof input.featured !== "boolean") {
      throw new RequestError("Select a valid featured preference.");
    }
    job.featured = input.featured;
  } else {
    job.featured = false;
  }

  job.published_date = Object.hasOwn(input, "published_date")
    ? validDateString(
        textField(input, "published_date", "Published date", 10, false),
        "Published date"
      )
    : null;

  return job;
}

export function validateApplication(input) {
  if (input?.website) {
    throw new RequestError("Unable to submit this application.");
  }
  const application = { job_id: validId(input?.job_id) };
  for (const [key, label, max, required] of [
    ["full_name", "Full name", 160, true],
    ["email", "Email", 254, true],
    ["phone", "Phone number", 30, true],
    ["address", "Address", 500, true],
    ["education", "Education", 1500, true],
    ["experience", "Work experience", 5000, true],
    ["current_company", "Current company", 160, false],
    ["expected_salary", "Expected salary", 100, false],
    ["availability", "Availability", 160, true],
    ["portfolio_url", "Portfolio URL", 500, false],
    ["cover_letter", "Cover letter", 8000, false],
  ]) {
    application[key] = textField(input, key, label, max, required);
  }
  application.email = application.email.toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(application.email)) {
    throw new RequestError("Enter a valid email address.");
  }
  if (!/^[+\d\s().-]{7,30}$/.test(application.phone)) {
    throw new RequestError("Enter a valid phone number.");
  }
  if (application.portfolio_url) {
    try {
      const url = new URL(application.portfolio_url);
      if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) {
        throw new Error();
      }
    } catch {
      throw new RequestError("Enter an https:// or http:// portfolio URL.");
    }
  }
  if (input.consent !== "true") {
    throw new RequestError("Please agree to the privacy policy before applying.");
  }
  application.consent_at = new Date().toISOString();
  return application;
}

export function validateApplicationReview(input) {
  if (!APPLICATION_STATUSES.includes(input?.status)) {
    throw new RequestError("Invalid application status.");
  }
  const notes = typeof input?.notes === "string" ? input.notes : "";
  if (notes.length > 10000) {
    throw new RequestError("Notes must be under 10,000 characters.");
  }
  let rating = null;
  if (input?.rating !== undefined && input?.rating !== null && input?.rating !== "") {
    const parsed = Number(input.rating);
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > 5) {
      throw new RequestError("Rating must be between 1 and 5.");
    }
    rating = parsed;
  }
  return { status: input.status, notes: notes.trim(), rating };
}

export function isJobOpen(job, now = new Date()) {
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
  const deadline =
    job?.deadline instanceof Date
      ? job.deadline.toISOString().slice(0, 10)
      : job?.deadline;
  return job?.status === "published" && (!deadline || deadline >= today);
}

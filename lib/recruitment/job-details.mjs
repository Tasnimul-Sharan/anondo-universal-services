export const JOB_COMPANY_NAME = "Anondo Universal Services Limited";
export const JOB_COMPANY_SHORT = "AUSL";

export const JOB_DETAIL_LISTS = [
  ["education", "Educational qualifications"],
  ["preferred_institutions", "Preferred institutions / backgrounds"],
  ["experience_industries", "Relevant experience sectors"],
  ["skills", "Skills & core competencies"],
  ["benefits", "Compensation & benefits"],
];

export const WORKPLACE_OPTIONS = [
  "Corporate Head Office",
  "Client Site / Field Deployment",
  "Purbachal Training Academy",
  "Hybrid",
  "Work from home",
];

export const DEPARTMENT_SUGGESTIONS = [
  "Security Operations",
  "Training Academy",
  "Corporate & VIP Protection",
  "Surveillance & Control Room",
  "Sales & Marketing",
  "Human Resources & Admin",
  "Accounts & Finance",
  "Logistics & Support",
];

export function formatJobDate(value) {
  if (!value) return "Not specified";
  const raw = value instanceof Date ? value.toISOString() : String(value);
  const date = new Date(raw.length === 10 ? `${raw}T00:00:00+06:00` : raw);
  if (!Number.isFinite(date.getTime())) return "Not specified";
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Dhaka",
  }).format(date);
}

export function formatJobAge(job) {
  if (job?.age_min != null && job?.age_max != null) {
    return `${job.age_min} – ${job.age_max} years`;
  }
  if (job?.age_min != null) return `${job.age_min}+ years`;
  if (job?.age_max != null) return `Up to ${job.age_max} years`;
  return "Not specified";
}

export function daysUntilDeadline(deadline, now = new Date()) {
  if (!deadline) return null;
  const raw = deadline instanceof Date ? deadline.toISOString().slice(0, 10) : String(deadline).slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return null;
  const todayStr = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
  const targetMs = Date.parse(`${raw}T00:00:00+06:00`);
  const todayMs = Date.parse(`${todayStr}T00:00:00+06:00`);
  if (!Number.isFinite(targetMs) || !Number.isFinite(todayMs)) return null;
  return Math.round((targetMs - todayMs) / 86400000);
}

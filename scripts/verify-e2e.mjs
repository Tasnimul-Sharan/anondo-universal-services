import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");

function loadEnv(filename) {
  const full = path.join(rootDir, filename);
  if (!existsSync(full)) return;
  for (const raw of readFileSync(full, "utf8").split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq === -1) continue;
    const k = line.slice(0, eq).trim();
    let v = line.slice(eq + 1).trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
      v = v.slice(1, -1);
    }
    if (!process.env[k]) process.env[k] = v;
  }
}

loadEnv(".env");
loadEnv(".env.local");

const baseUrl = process.env.VERIFY_BASE_URL || "http://127.0.0.1:3099";
const rawDbUrl = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
const dbUrl = rawDbUrl.includes("uselibpqcompat=")
  ? rawDbUrl
  : rawDbUrl.replace(/([?&])sslmode=(prefer|require|verify-ca)(?=&|$)/, "$1sslmode=verify-full");

const testEmail = "e2e-verify@ausl.test";
const testPassword = "AuslVerify#2026!Secure";

let sessionCookie = "";

async function request(pathname, options = {}) {
  const headers = new Headers(options.headers || {});
  if (sessionCookie) headers.set("Cookie", sessionCookie);
  if (options.json) {
    headers.set("Content-Type", "application/json");
  }
  const res = await fetch(`${baseUrl}${pathname}`, {
    method: options.method || "GET",
    headers,
    body: options.json ? JSON.stringify(options.json) : options.body,
    redirect: "manual",
  });
  const setCookie = res.headers.get("set-cookie");
  if (setCookie) {
    sessionCookie = setCookie.split(";")[0];
  }
  const contentType = res.headers.get("content-type") || "";
  const data = contentType.includes("application/json")
    ? await res.json()
    : await res.text();
  return { status: res.status, headers: res.headers, data };
}

const db = new pg.Client({ connectionString: dbUrl });
await db.connect();

try {
  console.log(`1. Checking public pages & redirects on ${baseUrl}...`);
  const careerPage = await request("/career-opportunities");
  assert.equal(careerPage.status, 200);
  assert.match(careerPage.data, /Career Opportunities/);

  const redirectRes = await request("/careers");
  assert.ok([307, 308].includes(redirectRes.status));

  const privacyPage = await request("/privacy-policy");
  assert.equal(privacyPage.status, 200);

  console.log("2. Testing Neon Postgres Admin Auth (Setup -> Lock -> Logout -> Login)...");
  const initialStatus = await request("/api/admin/auth/status");
  assert.equal(initialStatus.status, 200);
  assert.equal(initialStatus.data.setupRequired, true);

  const setupRes = await request("/api/admin/auth/setup", {
    method: "POST",
    json: {
      full_name: "AUSL E2E Verifier",
      email: testEmail,
      password: testPassword,
      confirm: testPassword,
    },
  });
  assert.equal(setupRes.status, 201, JSON.stringify(setupRes.data));
  assert.equal(setupRes.data.user.email, testEmail);
  assert.ok(sessionCookie.startsWith("ausl_admin_session="));

  const secondSetup = await request("/api/admin/auth/setup", {
    method: "POST",
    json: {
      full_name: "Attacker",
      email: "attacker@ausl.test",
      password: testPassword,
      confirm: testPassword,
    },
  });
  assert.equal(secondSetup.status, 403, "Second public setup must be locked");

  await request("/api/admin/auth/logout", { method: "POST" });
  sessionCookie = "";

  const badLogin = await request("/api/admin/auth/login", {
    method: "POST",
    json: { email: testEmail, password: "WrongPassword12345" },
  });
  assert.equal(badLogin.status, 401);

  const goodLogin = await request("/api/admin/auth/login", {
    method: "POST",
    json: { email: testEmail, password: testPassword },
  });
  assert.equal(goodLogin.status, 200);
  assert.equal(goodLogin.data.user.role, "owner");

  console.log("3. Testing Job Creation (Published & Draft), SSR Circular, and Reordering...");
  const job1Res = await request("/api/admin/jobs", {
    method: "POST",
    json: {
      title: "E2E Corporate Security Supervisor",
      department: "Security Operations",
      location: "Motijheel, Dhaka",
      type: "Full-time",
      experience: "3+ years",
      salary: "35,000 BDT",
      deadline: "2027-12-31",
      description: "Supervise corporate security deployments across Dhaka.",
      responsibilities: ["Inspect guard posts", "Coordinate CCTV control room"],
      requirements: ["Minimum 3 years security leadership"],
      education: ["Bachelor's degree in any discipline"],
      skills: ["CCTV Surveillance", "Incident Response"],
      benefits: ["Festival Bonus: 2", "Medical Allowance"],
      vacancy: 4,
      age_min: 25,
      age_max: 45,
      workplace: "Corporate Head Office",
      freshers_allowed: false,
      featured: true,
      status: "published",
    },
  });
  assert.equal(job1Res.status, 201, JSON.stringify(job1Res.data));
  const pubJob = job1Res.data.job;

  const job2Res = await request("/api/admin/jobs", {
    method: "POST",
    json: {
      title: "E2E Academy Drill Instructor",
      department: "Training Academy",
      location: "Purbachal, Dhaka",
      type: "Full-time",
      experience: "5+ years",
      description: "Lead physical conditioning at Purbachal Academy.",
      responsibilities: ["Parade drills"],
      requirements: ["Retired NCO"],
      status: "draft",
    },
  });
  assert.equal(job2Res.status, 201);
  const draftJob = job2Res.data.job;

  const publicJobs = await request("/api/recruitment/jobs");
  assert.equal(publicJobs.status, 200);
  assert.equal(publicJobs.data.jobs.some((j) => j.id === pubJob.id), true);
  assert.equal(publicJobs.data.jobs.some((j) => j.id === draftJob.id), false);

  const ssrPublished = await request(`/career-opportunities/${pubJob.id}`);
  assert.equal(ssrPublished.status, 200);
  assert.match(ssrPublished.data, /E2E Corporate Security Supervisor/);

  const ssrDraft = await request(`/career-opportunities/${draftJob.id}`);
  assert.equal(ssrDraft.status, 404);

  const adminListBefore = await request("/api/admin/jobs");
  const topId = adminListBefore.data.jobs[0].id;
  const secondId = adminListBefore.data.jobs[1].id;
  const reorderRes = await request("/api/admin/jobs/reorder", {
    method: "POST",
    json: { id: topId, direction: "down", neighborId: secondId },
  });
  assert.equal(reorderRes.status, 200);
  const adminListAfter = await request("/api/admin/jobs");
  assert.equal(adminListAfter.data.jobs[0].id, secondId);
  assert.equal(adminListAfter.data.jobs[1].id, topId);

  console.log("4. Testing Live Application + Cloudinary Authenticated CV Upload & Signed Download...");
  const pdfContent = Buffer.from(
    "%PDF-1.7\n1 0 obj << /Type /Catalog >> endobj\n%%EOF\n" + "AUSL-E2E ".repeat(40)
  );
  const form = new FormData();
  form.set("job_id", pubJob.id);
  form.set("full_name", "Md. E2E Candidate");
  form.set("email", "candidate-e2e@ausl.test");
  form.set("phone", "+8801711223344");
  form.set("address", "Uttara, Dhaka");
  form.set("education", "BSS Honours");
  form.set("experience", "4 years corporate security supervision");
  form.set("availability", "Immediate");
  form.set("consent", "true");
  form.set("cv", new Blob([pdfContent], { type: "application/pdf" }), "candidate-cv.pdf");

  const applyRes = await fetch(`${baseUrl}/api/recruitment/applications`, {
    method: "POST",
    body: form,
  });
  const applyBody = await applyRes.json();
  assert.equal(applyRes.status, 201, JSON.stringify(applyBody));
  const appId = applyBody.id;

  // Duplicate check
  const dupForm = new FormData();
  for (const [k, v] of form.entries()) dupForm.set(k, v);
  const dupRes = await fetch(`${baseUrl}/api/recruitment/applications`, {
    method: "POST",
    body: dupForm,
  });
  assert.equal(dupRes.status, 409);

  // Admin review + rating + signed CV download + CSV export
  const reviewPatch = await request(`/api/admin/applications/${appId}`, {
    method: "PATCH",
    json: { status: "shortlisted", rating: 5, notes: "Excellent E2E test candidate." },
  });
  assert.equal(reviewPatch.status, 200);
  assert.equal(reviewPatch.data.application.status, "shortlisted");
  assert.equal(reviewPatch.data.application.rating, 5);
  assert.ok(reviewPatch.data.application.cv_url.includes("/authenticated/"));

  const signedCv = await request(`/api/admin/applications/${appId}/cv`);
  assert.equal(signedCv.status, 200);
  assert.ok(signedCv.data.url.includes("signature="));

  const csvExport = await request("/api/admin/applications?export=csv");
  assert.equal(csvExport.status, 200);
  assert.match(csvExport.data, /Md\. E2E Candidate/);

  const overview = await request("/api/admin/overview");
  assert.equal(overview.status, 200);
  assert.ok(overview.data.stats.applications >= 1);

  console.log("5. Testing Soft Trash + Transactional Permanent Purge + Cloudinary CV Cleanup...");
  for (const job of [pubJob, draftJob]) {
    const trashRes = await request(`/api/admin/jobs/${job.id}`, { method: "DELETE" });
    assert.equal(trashRes.status, 200);
    assert.equal(trashRes.data.job.status, "archived");

    const purgeRes = await request(`/api/admin/jobs/${job.id}?permanent=true`, {
      method: "DELETE",
      json: { confirmation: job.title },
    });
    assert.equal(purgeRes.status, 200, JSON.stringify(purgeRes.data));
    assert.equal(purgeRes.data.cleanup.pending, 0, "Cloudinary CV asset must be deleted cleanly");
  }

  console.log("6. Cleaning temporary E2E admin & rate-limit fixtures from Neon Postgres...");
  await db.query("DELETE FROM public.recruitment_admins WHERE email = $1", [testEmail]);
  await db.query("DELETE FROM public.recruitment_rate_limits");

  const finalCheck = await request("/api/admin/auth/status");
  assert.equal(finalCheck.data.setupRequired, true);
  console.log("ALL END-TO-END CHECKS PASSED SUCCESSFULLY!");
} finally {
  await db.end();
}

import test from "node:test";
import assert from "node:assert/strict";
import {
  isJobOpen,
  validateApplication,
  validateApplicationReview,
  validateJob,
  validId,
} from "../../lib/recruitment/validation.mjs";
import {
  daysUntilDeadline,
  formatJobAge,
  formatJobDate,
} from "../../lib/recruitment/job-details.mjs";
import {
  extractSessionToken,
  hashPassword,
  hashSessionToken,
  SESSION_COOKIE_NAME,
  verifyPassword,
} from "../../lib/recruitment/auth.mjs";

test("job validation enforces required fields, age bounds, and detail arrays", () => {
  const valid = validateJob({
    title: "Security Operations Supervisor",
    department: "Security Operations",
    location: "Motijheel, Dhaka",
    type: "Full-time",
    experience: "3+ years",
    salary: "30,000 - 40,000 BDT",
    deadline: "2027-12-31",
    description: "Lead corporate guard deployments.",
    responsibilities: ["Supervise shifts", "  "],
    requirements: ["Ex-military preferred"],
    education: ["Bachelor degree"],
    skills: ["CCTV", "Access Control"],
    benefits: ["2 Festival Bonuses"],
    vacancy: "5",
    age_min: "24",
    age_max: "45",
    workplace: "Corporate Head Office",
    freshers_allowed: false,
    featured: true,
    status: "published",
  });

  assert.equal(valid.vacancy, 5);
  assert.equal(valid.age_min, 24);
  assert.equal(valid.age_max, 45);
  assert.equal(valid.featured, true);
  assert.deepEqual(valid.responsibilities, ["Supervise shifts"]);

  assert.throws(
    () =>
      validateJob({
        ...valid,
        age_min: 45,
        age_max: 25,
      }),
    /Maximum age/
  );
});

test("application and review validation enforce email, phone, consent, honeypot, and rating", () => {
  const jobId = "11111111-1111-4111-8111-111111111111";
  assert.equal(validId(jobId), jobId);
  assert.throws(() => validId("not-a-uuid"), /Invalid record ID/);

  const app = validateApplication({
    job_id: jobId,
    full_name: "Md. Karim",
    email: "KARIM@Example.com",
    phone: "+880 1711-000000",
    address: "Dhaka",
    education: "BSS",
    experience: "2 years corporate security",
    availability: "Immediate",
    portfolio_url: "https://linkedin.com/in/karim",
    consent: "true",
  });
  assert.equal(app.email, "karim@example.com");

  assert.throws(
    () =>
      validateApplication({
        ...app,
        consent: "true",
        website: "spam-bot",
      }),
    /Unable to submit/
  );

  const review = validateApplicationReview({
    status: "shortlisted",
    notes: "  Strong leadership background  ",
    rating: "5",
  });
  assert.equal(review.rating, 5);
  assert.equal(review.notes, "Strong leadership background");
});

test("password scrypt hashing, session token extraction, and date helpers work accurately", async () => {
  const hash = await hashPassword("VerySecurePassword#2026");
  assert.equal(await verifyPassword("VerySecurePassword#2026", hash), true);
  assert.equal(await verifyPassword("WrongPassword#2026", hash), false);
  await assert.rejects(() => hashPassword("short"), /at least 12 characters/);

  const cookieReq = {
    headers: {
      cookie: `other=1; ${SESSION_COOKIE_NAME}=tok_abc123; theme=light`,
    },
  };
  assert.equal(extractSessionToken(cookieReq), "tok_abc123");
  assert.equal(hashSessionToken("tok_abc123").length, 64);

  assert.equal(formatJobAge({ age_min: 22, age_max: 38 }), "22 – 38 years");
  assert.match(formatJobDate("2026-12-15"), /15 Dec 2026/);
  assert.equal(
    isJobOpen(
      { status: "published", deadline: "2026-12-01" },
      new Date("2026-11-28T10:00:00+06:00")
    ),
    true
  );
  assert.equal(
    daysUntilDeadline("2026-12-01", new Date("2026-11-28T10:00:00+06:00")),
    3
  );
});

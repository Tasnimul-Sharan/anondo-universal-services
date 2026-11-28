import test from "node:test";
import assert from "node:assert/strict";
import { setTestDb } from "../../lib/recruitment/db.mjs";
import openJobsHandler from "../../pages/api/recruitment/jobs.js";
import adminJobsHandler from "../../pages/api/admin/jobs/index.js";
import overviewHandler from "../../pages/api/admin/overview.js";

function createRes() {
  return {
    headers: {},
    code: 200,
    body: null,
    setHeader(k, v) {
      this.headers[k] = v;
    },
    status(c) {
      this.code = c;
      return this;
    },
    json(b) {
      this.body = b;
      return this;
    },
  };
}

test("API handlers enforce HTTP methods, no-store headers, and admin session protection", async (t) => {
  setTestDb({
    async query(sql) {
      if (sql.includes("FROM public.recruitment_open_jobs")) {
        return {
          rows: [
            {
              id: "11111111-1111-4111-8111-111111111111",
              title: "Chief Security Officer",
              department: "Security Operations",
              location: "Dhaka",
              type: "Full-time",
            },
          ],
        };
      }
      if (sql.includes("FROM public.recruitment_admin_sessions")) {
        return { rows: [] };
      }
      return { rows: [] };
    },
  });
  t.after(() => setTestDb(null));

  const wrongMethod = createRes();
  await openJobsHandler({ method: "DELETE", headers: {}, query: {} }, wrongMethod);
  assert.equal(wrongMethod.code, 405);
  assert.equal(wrongMethod.headers["Cache-Control"], "no-store");

  const pubRes = createRes();
  await openJobsHandler({ method: "GET", headers: {}, query: {} }, pubRes);
  assert.equal(pubRes.code, 200);
  assert.equal(pubRes.body.jobs.length, 1);

  const unauthJobs = createRes();
  await adminJobsHandler({ method: "GET", headers: {}, query: {} }, unauthJobs);
  assert.equal(unauthJobs.code, 401);

  const invalidBearer = createRes();
  await overviewHandler(
    { method: "GET", headers: { authorization: "Bearer expired-token" }, query: {} },
    invalidBearer
  );
  assert.equal(invalidBearer.code, 401);
});

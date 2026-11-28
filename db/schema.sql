-- Anondo Universal Services Limited (AUSL)
-- Lakebase Postgres (Neon) Schema for Career Portal & Recruitment Administration
-- Safe and idempotent: run via `npm run db:migrate` using DATABASE_URL_UNPOOLED.

BEGIN;

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS public.recruitment_admins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE CHECK (email = lower(email)),
  full_name text NOT NULL DEFAULT '',
  password_hash text NOT NULL,
  role text NOT NULL DEFAULT 'admin' CHECK (role IN ('owner', 'admin')),
  last_login_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.recruitment_admin_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id uuid NOT NULL REFERENCES public.recruitment_admins(id) ON DELETE CASCADE,
  token_hash text NOT NULL UNIQUE,
  ip_hash text NOT NULL DEFAULT '',
  user_agent text NOT NULL DEFAULT '',
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS recruitment_admin_sessions_admin_idx
  ON public.recruitment_admin_sessions(admin_id);
CREATE INDEX IF NOT EXISTS recruitment_admin_sessions_expires_idx
  ON public.recruitment_admin_sessions(expires_at);

CREATE TABLE IF NOT EXISTS public.recruitment_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  department text NOT NULL,
  location text NOT NULL,
  type text NOT NULL CHECK (type IN ('Full-time', 'Part-time', 'Contract', 'Internship')),
  experience text NOT NULL,
  salary text NOT NULL DEFAULT '',
  deadline date,
  description text NOT NULL,
  responsibilities jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(responsibilities) = 'array'),
  requirements jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(requirements) = 'array'),
  vacancy integer CHECK (vacancy BETWEEN 1 AND 100000),
  age_min integer CHECK (age_min BETWEEN 0 AND 100),
  age_max integer CHECK (age_max BETWEEN 0 AND 100),
  education jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(education) = 'array'),
  preferred_institutions jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(preferred_institutions) = 'array'),
  experience_industries jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(experience_industries) = 'array'),
  freshers_allowed boolean NOT NULL DEFAULT false,
  skills jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(skills) = 'array'),
  benefits jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(benefits) = 'array'),
  workplace text NOT NULL DEFAULT '',
  published_date date,
  featured boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'closed', 'archived')),
  created_by uuid REFERENCES public.recruitment_admins(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT recruitment_jobs_age_range_check CHECK (age_min IS NULL OR age_max IS NULL OR age_min <= age_max)
);

CREATE INDEX IF NOT EXISTS recruitment_jobs_status_idx
  ON public.recruitment_jobs(status, featured DESC, created_at DESC);

CREATE TABLE IF NOT EXISTS public.recruitment_admin_job_order (
  job_id uuid PRIMARY KEY REFERENCES public.recruitment_jobs(id) ON DELETE CASCADE,
  slot_time timestamptz NOT NULL,
  slot_id uuid NOT NULL
);

CREATE TABLE IF NOT EXISTS public.recruitment_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id uuid NOT NULL REFERENCES public.recruitment_jobs(id) ON DELETE RESTRICT,
  full_name text NOT NULL,
  email text NOT NULL CHECK (email = lower(email)),
  phone text NOT NULL,
  address text NOT NULL,
  education text NOT NULL,
  experience text NOT NULL,
  current_company text NOT NULL DEFAULT '',
  expected_salary text NOT NULL DEFAULT '',
  availability text NOT NULL,
  portfolio_url text NOT NULL DEFAULT '',
  cover_letter text NOT NULL DEFAULT '',
  consent_at timestamptz NOT NULL,
  cv_url text NOT NULL,
  cv_public_id text NOT NULL UNIQUE,
  cv_name text NOT NULL,
  cv_bytes integer NOT NULL CHECK (cv_bytes > 0 AND cv_bytes <= 3145728),
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'reviewing', 'shortlisted', 'interview', 'hired', 'rejected')),
  rating smallint CHECK (rating IS NULL OR (rating BETWEEN 1 AND 5)),
  notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(job_id, email)
);

CREATE INDEX IF NOT EXISTS recruitment_applications_job_idx
  ON public.recruitment_applications(job_id, created_at DESC);
CREATE INDEX IF NOT EXISTS recruitment_applications_status_idx
  ON public.recruitment_applications(status, created_at DESC);

CREATE TABLE IF NOT EXISTS public.recruitment_cv_deletions (
  public_id text PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.recruitment_rate_limits (
  bucket text PRIMARY KEY,
  attempts integer NOT NULL,
  expires_at timestamptz NOT NULL
);

CREATE INDEX IF NOT EXISTS recruitment_rate_limits_expires_idx
  ON public.recruitment_rate_limits(expires_at);

-- Views
CREATE OR REPLACE VIEW public.recruitment_open_jobs AS
SELECT
  id, title, department, location, type, experience, salary, deadline,
  description, responsibilities, requirements, created_at,
  vacancy, age_min, age_max, education, preferred_institutions,
  experience_industries, freshers_allowed, skills, benefits, workplace,
  published_date, featured
FROM public.recruitment_jobs
WHERE status = 'published'
  AND (deadline IS NULL OR deadline >= (now() AT TIME ZONE 'Asia/Dhaka')::date);

CREATE OR REPLACE VIEW public.recruitment_admin_jobs AS
SELECT
  j.*,
  COALESCE(o.slot_time, j.created_at) AS admin_sort_time,
  COALESCE(o.slot_id, j.id) AS admin_sort_id
FROM public.recruitment_jobs j
LEFT JOIN public.recruitment_admin_job_order o ON o.job_id = j.id
WHERE j.status <> 'archived';

-- Triggers & Functions
CREATE OR REPLACE FUNCTION public.recruitment_touch_updated_at()
RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS recruitment_admins_updated ON public.recruitment_admins;
CREATE TRIGGER recruitment_admins_updated
  BEFORE UPDATE ON public.recruitment_admins
  FOR EACH ROW EXECUTE FUNCTION public.recruitment_touch_updated_at();

DROP TRIGGER IF EXISTS recruitment_jobs_updated ON public.recruitment_jobs;
CREATE TRIGGER recruitment_jobs_updated
  BEFORE UPDATE ON public.recruitment_jobs
  FOR EACH ROW EXECUTE FUNCTION public.recruitment_touch_updated_at();

DROP TRIGGER IF EXISTS recruitment_applications_updated ON public.recruitment_applications;
CREATE TRIGGER recruitment_applications_updated
  BEFORE UPDATE ON public.recruitment_applications
  FOR EACH ROW EXECUTE FUNCTION public.recruitment_touch_updated_at();

CREATE OR REPLACE FUNCTION public.recruitment_set_published_date()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.status = 'published' AND NEW.published_date IS NULL THEN
    NEW.published_date := (now() AT TIME ZONE 'Asia/Dhaka')::date;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS recruitment_jobs_published_date ON public.recruitment_jobs;
CREATE TRIGGER recruitment_jobs_published_date
  BEFORE INSERT OR UPDATE ON public.recruitment_jobs
  FOR EACH ROW EXECUTE FUNCTION public.recruitment_set_published_date();

CREATE OR REPLACE FUNCTION public.recruitment_require_open_job()
RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
DECLARE
  selected_job public.recruitment_jobs;
BEGIN
  SELECT * INTO selected_job FROM public.recruitment_jobs WHERE id = NEW.job_id FOR SHARE;
  IF NOT FOUND OR selected_job.status <> 'published' OR
     (selected_job.deadline IS NOT NULL AND selected_job.deadline < (now() AT TIME ZONE 'Asia/Dhaka')::date) THEN
    RAISE EXCEPTION 'Job is not accepting applications' USING ERRCODE = 'P0001';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS recruitment_application_open_job ON public.recruitment_applications;
CREATE TRIGGER recruitment_application_open_job
  BEFORE INSERT ON public.recruitment_applications
  FOR EACH ROW EXECUTE FUNCTION public.recruitment_require_open_job();

CREATE OR REPLACE FUNCTION public.recruitment_take_rate_limit(
  bucket_key text,
  max_hits integer DEFAULT 10,
  window_seconds integer DEFAULT 3600
) RETURNS boolean LANGUAGE plpgsql SET search_path = '' AS $$
DECLARE
  hits integer;
BEGIN
  DELETE FROM public.recruitment_rate_limits WHERE expires_at < now();
  INSERT INTO public.recruitment_rate_limits(bucket, attempts, expires_at)
  VALUES (bucket_key, 1, now() + make_interval(secs => window_seconds))
  ON CONFLICT (bucket) DO UPDATE
    SET attempts = public.recruitment_rate_limits.attempts + 1
  RETURNING attempts INTO hits;
  RETURN hits <= max_hits;
END;
$$;

CREATE OR REPLACE FUNCTION public.recruitment_move_admin_job(
  target_id uuid,
  direction text,
  expected_neighbor uuid DEFAULT NULL
) RETURNS void LANGUAGE plpgsql SET search_path = '' AS $$
DECLARE
  neighbor uuid;
BEGIN
  IF direction IS NULL OR direction NOT IN ('up', 'down') THEN
    RAISE EXCEPTION 'Invalid move direction' USING ERRCODE = '22023';
  END IF;

  LOCK TABLE public.recruitment_jobs IN SHARE MODE;
  LOCK TABLE public.recruitment_admin_job_order IN SHARE ROW EXCLUSIVE MODE;

  SELECT CASE WHEN direction = 'up' THEN prev_id ELSE next_id END INTO neighbor
  FROM (
    SELECT id, lag(id) OVER w AS prev_id, lead(id) OVER w AS next_id
    FROM public.recruitment_admin_jobs
    WINDOW w AS (ORDER BY admin_sort_time DESC, admin_sort_id DESC)
  ) ordered
  WHERE id = target_id;

  IF NOT FOUND OR neighbor IS NULL OR
     (expected_neighbor IS NOT NULL AND neighbor <> expected_neighbor) THEN
    RAISE EXCEPTION 'No matching adjacent job' USING ERRCODE = 'P0002';
  END IF;

  INSERT INTO public.recruitment_admin_job_order(job_id, slot_time, slot_id)
  SELECT CASE WHEN id = target_id THEN neighbor ELSE target_id END, admin_sort_time, admin_sort_id
  FROM public.recruitment_admin_jobs
  WHERE id IN (target_id, neighbor)
  ON CONFLICT (job_id) DO UPDATE
    SET slot_time = EXCLUDED.slot_time, slot_id = EXCLUDED.slot_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.recruitment_permanently_delete_job(
  target_id uuid,
  confirmation text
) RETURNS integer LANGUAGE plpgsql SET search_path = '' AS $$
DECLARE
  selected_job public.recruitment_jobs;
  removed integer;
BEGIN
  SELECT * INTO selected_job FROM public.recruitment_jobs WHERE id = target_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Job not found' USING ERRCODE = 'P0002';
  END IF;
  IF selected_job.status <> 'archived' THEN
    RAISE EXCEPTION 'Only jobs in Trash can be permanently deleted' USING ERRCODE = '23514';
  END IF;
  IF confirmation IS DISTINCT FROM selected_job.title THEN
    RAISE EXCEPTION 'Type the exact job title to confirm' USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.recruitment_cv_deletions(public_id)
    SELECT cv_public_id FROM public.recruitment_applications WHERE job_id = target_id
    ON CONFLICT DO NOTHING;

  DELETE FROM public.recruitment_applications WHERE job_id = target_id;
  GET DIAGNOSTICS removed = ROW_COUNT;
  DELETE FROM public.recruitment_jobs WHERE id = target_id;
  RETURN removed;
END;
$$;

COMMIT;

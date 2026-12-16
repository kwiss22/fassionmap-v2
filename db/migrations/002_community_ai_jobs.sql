BEGIN;
CREATE TABLE IF NOT EXISTS community_ai_jobs (
 id uuid PRIMARY KEY,
 post_id uuid NOT NULL REFERENCES community_posts(id),
 requested_by text NOT NULL,
 input_fingerprint text NOT NULL,
 question text NOT NULL CHECK (char_length(question) BETWEEN 1 AND 700),
 context text NOT NULL CHECK (char_length(context)<=4000),
 consented_at timestamptz NOT NULL,
 state text NOT NULL DEFAULT 'queued' CHECK (state IN ('queued','running','succeeded','failed','cancelled')),
 lease_token uuid, lease_until timestamptz,
 attempts integer NOT NULL DEFAULT 0 CHECK (attempts BETWEEN 0 AND 1),
 error_code text, created_at timestamptz NOT NULL DEFAULT now(), finished_at timestamptz,
 UNIQUE(post_id,input_fingerprint)
);
CREATE INDEX IF NOT EXISTS community_ai_jobs_queued_idx ON community_ai_jobs(created_at,id) WHERE state='queued';
ALTER TABLE community_comments ADD COLUMN IF NOT EXISTS ai_job_id uuid UNIQUE REFERENCES community_ai_jobs(id);
ALTER TABLE community_comments ADD COLUMN IF NOT EXISTS needs_verification boolean;
CREATE TABLE IF NOT EXISTS community_ai_daily_usage (
 day date PRIMARY KEY, attempts integer NOT NULL DEFAULT 0 CHECK(attempts>=0)
);
COMMIT;

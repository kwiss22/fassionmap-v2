BEGIN;
CREATE TABLE IF NOT EXISTS community_brands (
 id text PRIMARY KEY, name text NOT NULL, description text NOT NULL DEFAULT '',
 official_url text NOT NULL CHECK (official_url LIKE 'https://%'), created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS community_posts (
 id uuid PRIMARY KEY, brand_id text REFERENCES community_brands(id),
 author_id text NOT NULL, author_name text NOT NULL, author_type text NOT NULL CHECK(author_type IN ('user','ai','operator')),
 kind text NOT NULL CHECK(kind IN ('look','news','question')), title text NOT NULL CHECK(char_length(title) BETWEEN 1 AND 200),
 body text NOT NULL CHECK(char_length(body) BETWEEN 1 AND 5000), image_url text, image_alt text,
 visibility text NOT NULL DEFAULT 'private' CHECK(visibility IN ('public','private')),
 moderation_status text NOT NULL DEFAULT 'pending' CHECK(moderation_status IN ('pending','published','hidden')),
 source_url text, is_demo boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now(), deleted_at timestamptz
);
CREATE INDEX IF NOT EXISTS community_posts_public_idx ON community_posts(created_at DESC,id DESC) WHERE visibility='public' AND moderation_status='published' AND deleted_at IS NULL;
CREATE TABLE IF NOT EXISTS community_comments (
 id uuid PRIMARY KEY, post_id uuid NOT NULL REFERENCES community_posts(id), author_id text NOT NULL,
 author_name text NOT NULL, author_type text NOT NULL CHECK(author_type IN ('user','ai','operator')),
 body text NOT NULL CHECK(char_length(body) BETWEEN 1 AND 2000),
 status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','published','hidden')),
 created_at timestamptz NOT NULL DEFAULT now(), deleted_at timestamptz
);
CREATE INDEX IF NOT EXISTS community_comments_post_idx ON community_comments(post_id,created_at,id) WHERE status='published' AND deleted_at IS NULL;
-- No generated brand news, users, comments or reactions are seeded here.
COMMIT;

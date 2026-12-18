BEGIN;
CREATE TABLE IF NOT EXISTS community_merchants (
 id text PRIMARY KEY, name text NOT NULL, original_host text NOT NULL,
 network_code text NOT NULL, affiliate_approved boolean NOT NULL DEFAULT false, deeplink_allowed boolean NOT NULL DEFAULT false
);
CREATE TABLE IF NOT EXISTS community_catalog (
 id uuid PRIMARY KEY, brand_id text REFERENCES community_brands(id), merchant_id text NOT NULL REFERENCES community_merchants(id),
 name text NOT NULL CHECK(char_length(name) BETWEEN 1 AND 200), description text NOT NULL DEFAULT '',
 original_url text NOT NULL UNIQUE, affiliate_url text, image_url text, image_rights_confirmed boolean NOT NULL DEFAULT false,
 price numeric(14,2), currency text NOT NULL DEFAULT 'KRW', price_checked_at timestamptz,
 status text NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','published','hidden')),
 reviewed_at timestamptz, created_at timestamptz NOT NULL DEFAULT now(),
 CHECK(price IS NULL OR (price>=0 AND price_checked_at IS NOT NULL)),
 CHECK(status<>'published' OR reviewed_at IS NOT NULL),
 CHECK(image_url IS NULL OR image_rights_confirmed=true)
);
CREATE INDEX IF NOT EXISTS community_catalog_public_idx ON community_catalog(reviewed_at DESC,id) WHERE status='published';
CREATE TABLE IF NOT EXISTS community_catalog_clicks (product_id uuid NOT NULL REFERENCES community_catalog(id),day date NOT NULL,clicks integer NOT NULL DEFAULT 0,PRIMARY KEY(product_id,day));
CREATE TABLE IF NOT EXISTS community_agent_requests (
 id uuid PRIMARY KEY, guest_id uuid NOT NULL, fingerprint text NOT NULL,
 state text NOT NULL CHECK(state IN ('running','done','failed')), result jsonb,
 created_at timestamptz NOT NULL DEFAULT now(), expires_at timestamptz NOT NULL DEFAULT(now()+interval '24 hours')
);
CREATE INDEX IF NOT EXISTS community_agent_guest_idx ON community_agent_requests(guest_id,created_at);
CREATE TABLE IF NOT EXISTS community_agent_network_usage(subject text NOT NULL,day date NOT NULL,attempts integer NOT NULL DEFAULT 0,PRIMARY KEY(subject,day));
COMMIT;

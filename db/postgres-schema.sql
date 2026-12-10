-- Apply to a NEW, dedicated database using a migration/admin role.
-- Create the restricted LOGIN role arofine_runtime
-- separately with a generated password. Never commit its password or use postgres
-- as the Vercel application role. This schema is not exposed through the Data API.
CREATE SCHEMA IF NOT EXISTS arofine;
REVOKE ALL ON SCHEMA arofine FROM PUBLIC, anon, authenticated;
SET search_path TO arofine;

CREATE TABLE IF NOT EXISTS products (
  id text PRIMARY KEY, name text NOT NULL, category text NOT NULL,
  description text NOT NULL, price_m integer NOT NULL, price_l integer NOT NULL,
  active integer NOT NULL DEFAULT 1, is_demo integer NOT NULL DEFAULT 1,
  image_crop text NOT NULL DEFAULT 'coffee', image_url text NOT NULL DEFAULT '',
  sort_order integer NOT NULL DEFAULT 0, version integer NOT NULL DEFAULT 1,
  updated_at text NOT NULL, extras_json text NOT NULL DEFAULT '[]',
  available_sizes_json text NOT NULL DEFAULT '["M","L"]'
);
CREATE TABLE IF NOT EXISTS settings (key text PRIMARY KEY, value text NOT NULL);
CREATE TABLE IF NOT EXISTS site_content (
  id text PRIMARY KEY, draft_json text NOT NULL, published_json text NOT NULL,
  version integer NOT NULL DEFAULT 1, published_version integer NOT NULL DEFAULT 0,
  updated_by text NOT NULL, updated_at text NOT NULL, published_at text
);
CREATE TABLE IF NOT EXISTS media (
  id text PRIMARY KEY, object_key text NOT NULL UNIQUE, filename text NOT NULL,
  mime text NOT NULL, size integer NOT NULL, owner_id text NOT NULL, created_at text NOT NULL
);
CREATE TABLE IF NOT EXISTS media_objects (object_key text PRIMARY KEY, body bytea NOT NULL);
CREATE TABLE IF NOT EXISTS orders (
  id text PRIMARY KEY, code text NOT NULL UNIQUE, owner_id text NOT NULL,
  idempotency_key text NOT NULL, request_hash text NOT NULL,
  status text NOT NULL DEFAULT 'pending', last_event_id text NOT NULL DEFAULT '',
  customer_name text NOT NULL, phone text NOT NULL, address text NOT NULL,
  fulfillment text NOT NULL, note text NOT NULL, items_json text NOT NULL,
  subtotal integer NOT NULL, shipping_fee integer NOT NULL, total integer NOT NULL,
  is_demo integer NOT NULL, version integer NOT NULL DEFAULT 1,
  created_at text NOT NULL, updated_at text NOT NULL, requested_time text NOT NULL DEFAULT '',
  payment_method text NOT NULL DEFAULT 'cod', channel text NOT NULL DEFAULT 'web',
  UNIQUE(owner_id,idempotency_key)
);
CREATE INDEX IF NOT EXISTS orders_created ON orders(created_at);
CREATE INDEX IF NOT EXISTS orders_owner_created ON orders(owner_id,created_at);
CREATE TABLE IF NOT EXISTS order_events (
  id text PRIMARY KEY, order_id text NOT NULL REFERENCES orders(id), actor_id text NOT NULL,
  from_status text NOT NULL, to_status text NOT NULL, created_at text NOT NULL
);
CREATE INDEX IF NOT EXISTS events_order ON order_events(order_id,created_at);
CREATE TABLE IF NOT EXISTS rate_limits (key text PRIMARY KEY, count integer NOT NULL, expires_at bigint NOT NULL);
CREATE INDEX IF NOT EXISTS rate_expiry ON rate_limits(expires_at);
CREATE TABLE IF NOT EXISTS admin_accounts (
  id text PRIMARY KEY CHECK (id='owner'), password_hash text NOT NULL, version integer NOT NULL DEFAULT 1, created_at text NOT NULL
);
CREATE TABLE IF NOT EXISTS admin_sessions (
  token_hash text PRIMARY KEY, account_id text NOT NULL REFERENCES admin_accounts(id), account_version integer NOT NULL, expires_at bigint NOT NULL
);
CREATE INDEX IF NOT EXISTS admin_session_expiry ON admin_sessions(expires_at);

GRANT USAGE ON SCHEMA arofine TO arofine_runtime;
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['products','settings','site_content','media','media_objects','orders','order_events','rate_limits','admin_accounts','admin_sessions']
  LOOP
    EXECUTE format('ALTER TABLE arofine.%I ENABLE ROW LEVEL SECURITY',t);
    EXECUTE format('GRANT SELECT,INSERT,UPDATE,DELETE ON arofine.%I TO arofine_runtime',t);
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='arofine' AND tablename=t AND policyname='server_runtime') THEN
      EXECUTE format('CREATE POLICY server_runtime ON arofine.%I FOR ALL TO arofine_runtime USING (true) WITH CHECK (true)',t);
    END IF;
  END LOOP;
END $$;

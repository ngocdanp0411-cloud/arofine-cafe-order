-- Optional HTTPS transport for deployments without a directly reachable pooler.
-- Credentials are provisioned into Vault separately; never commit secret values.
CREATE TABLE IF NOT EXISTS arofine.gateway_configuration (id integer PRIMARY KEY CHECK(id=1), key_hash text NOT NULL);
ALTER TABLE arofine.gateway_configuration ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON arofine.gateway_configuration FROM PUBLIC,anon,authenticated,arofine_runtime;

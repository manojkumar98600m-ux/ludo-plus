CREATE TABLE IF NOT EXISTS l2_users (
 id BIGSERIAL PRIMARY KEY,
 email TEXT NOT NULL UNIQUE,
 password_hash TEXT NOT NULL,
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS l2_messages (
 id BIGSERIAL PRIMARY KEY,
 user_id BIGINT NOT NULL REFERENCES l2_users(id) ON DELETE CASCADE,
 role TEXT NOT NULL CHECK (role IN ('user','assistant')),
 content TEXT NOT NULL CHECK (length(content) <= 8000),
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS l2_messages_user_created_idx ON l2_messages(user_id, created_at DESC);

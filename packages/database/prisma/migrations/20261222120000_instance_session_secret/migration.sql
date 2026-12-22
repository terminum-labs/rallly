ALTER TABLE "instance_settings"
    ADD COLUMN "session_secret" TEXT,
    ADD COLUMN "public_origin" TEXT,
    ADD COLUMN "deployment_config" TEXT,
    ADD COLUMN "setup_code_hash" TEXT,
    ADD COLUMN "setup_code_expires_at" TIMESTAMP(3),
    ADD COLUMN "owner_claimed_at" TIMESTAMP(3);

CREATE TABLE "stored_media" (
    "key" TEXT NOT NULL,
    "content_type" TEXT NOT NULL,
    "data" BYTEA NOT NULL,
    CONSTRAINT "stored_media_pkey" PRIMARY KEY ("key")
);

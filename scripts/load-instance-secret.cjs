const { createHash, randomBytes } = require("node:crypto");
const { Client } = require("pg");

async function loadInstanceSettings(connectionString, legacySecret, legacyOrigin) {
  const candidate = legacySecret ?? randomBytes(32).toString("hex");
  if (candidate.length < 32) {
    throw new Error("SECRET_PASSWORD must contain at least 32 characters");
  }

  const client = new Client({ connectionString });
  try {
    await client.connect();
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(47050001)");
    const code = randomBytes(24).toString("base64url");
    const hash = createHash("sha256").update(code).digest("hex");
    const { rows: [settings] } = await client.query(
      `UPDATE instance_settings
       SET session_secret = COALESCE(session_secret, $1),
           owner_claimed_at = COALESCE(owner_claimed_at, CASE WHEN EXISTS
             (SELECT 1 FROM users WHERE anonymous = false) THEN CURRENT_TIMESTAMP END)
       WHERE id = 1
       RETURNING session_secret, owner_claimed_at, public_origin, deployment_config`,
      [candidate],
    );
    if (settings.owner_claimed_at) {
      if (!settings.public_origin && legacyOrigin) {
        const url = new URL(legacyOrigin);
        if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) {
          throw new Error("Invalid public origin");
        }
        await client.query("UPDATE instance_settings SET public_origin = $1 WHERE id = 1", [url.origin]);
        settings.public_origin = url.origin;
      }
    } else {
      await client.query(
        `UPDATE instance_settings SET setup_code_hash = $1,
           setup_code_expires_at = CURRENT_TIMESTAMP + INTERVAL '24 hours'
         WHERE id = 1`,
        [hash],
      );
      settings.setupCode = code;
    }
    await client.query("COMMIT");
    return settings;
  } finally {
    await client.end();
  }
}

module.exports = { loadInstanceSettings };

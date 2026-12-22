async function start() {
  if (
    process.env.TERMINUM_DEPLOYMENT === "true" &&
    process.env.MAINTENANCE_MODE !== "true"
  ) {
    const { loadInstanceSettings } = require("./load-instance-secret.cjs");
    const settings = await loadInstanceSettings(
      process.env.DATABASE_URL,
      process.env.SECRET_PASSWORD,
      process.env.NEXT_PUBLIC_BASE_URL,
    );
    process.env.SECRET_PASSWORD = settings.session_secret;
    if (settings.public_origin) {
      process.env.RALLLY_PUBLIC_ORIGIN = settings.public_origin;
    }
    if (settings.setupCode) {
      process.env.RALLLY_OWNER_SETUP_PENDING = "true";
      console.log("Open /api/setup-owner to claim Rallly.");
      console.log(`Rallly setup code: ${settings.setupCode}`);
    }
    if (settings.deployment_config) {
      const { decrypt } = require("./deployment-encryption.mts");
      const config = JSON.parse(
        decrypt(settings.deployment_config, settings.session_secret),
      );
      for (const name of [
        "SMTP_HOST",
        "SMTP_PORT",
        "SMTP_SECURE",
        "SMTP_USER",
        "SMTP_PWD",
        "SUPPORT_EMAIL",
        "NOREPLY_EMAIL",
        "S3_BUCKET_NAME",
        "S3_REGION",
        "S3_ENDPOINT",
        "S3_ACCESS_KEY_ID",
        "S3_SECRET_ACCESS_KEY",
      ]) {
        const value = config[name];
        if (typeof value === "string" && value.length > 0) {
          process.env[name] = value;
        }
      }
    }
  }
  require("./apps/web/server.js");
}

start().catch(() => {
  console.error("Rallly startup failed.");
  process.exitCode = 1;
});

# Terminum deployment

Build with the repository root as context and `apps/web/Dockerfile` as the Dockerfile. Run one web container at 1 CPU / 512 MiB, with a separate PostgreSQL database and no application data volume. Configure `/api/status` as the HTTP probe.

Build with `--build-arg TERMINUM_DEPLOYMENT=true`. The only required runtime environment variable for that image is the attached `DATABASE_URL`. The platform may override `PORT` (default 3000). On first startup the image stores a generated session and application encryption secret in PostgreSQL. Upgrading an existing installation may require supplying its previous `SECRET_PASSWORD` and `NEXT_PUBLIC_BASE_URL` on the first boot to preserve sessions, integrations, and its public origin. Restrict access to the database and its backups as you would restrict access to the old environment secret.

Open the deployed HTTPS URL to claim the owner account using the setup code printed on service stdout. Keep access to the logs restricted to operators. Only the hash is retained in PostgreSQL; the code expires after 24 hours or on use and rotates if the app restarts before it is claimed. The claim saves the browser's Origin, creates a personal workspace, and takes the new owner to ordinary password login. Existing owners are not reset.

## What is absent or disabled

| Feature | Reason and user impact |
|---|---|
| Bundled PostgreSQL, Traefik, Garage and their persistent volumes | The platform supplies PostgreSQL and HTTPS. Avatars and branding default to PostgreSQL; an administrator can configure an S3-compatible backend from Deployment settings. |
| Public account registration | Closed in the Terminum preset. Intended for one organizer and guests with an invitation link, not an open sign-up instance. |
| Email OTP, verification and password recovery without a mail provider | The owner chooses a password during claim. Authorized space admins can copy a member invitation link if a seat is available. The default unlicensed instance has one seat, occupied by the owner. The recipient still needs to sign in with the invited email address. Notification emails require a mail provider. |
| Background email queue when email is not configured | No separate worker is run. With optional email configured, a sleeping replica cannot guarantee scheduled delivery. |
| Rallly update check | The platform controls image updates. |

The table describes deployment choices. Separately, this branch deletes the Stripe operator commands for checkout expiry, portal configuration cleanup, API poll add-on pricing, pending proration invoices, repricing, subscription data sync, payment-method sync and space subscription sync. The self-hosted edition does not operate a Stripe billing account. The shared billing runtime, SSO and optional SMTP remain. Retain the generated secrets across redeploys.

Control Panel → Settings → Deployment stores the public origin and encrypted SMTP and S3 settings in PostgreSQL. Restart the web container to apply edits. Editing other settings does not require re-entering stored passwords.

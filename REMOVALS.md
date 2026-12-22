# Terminum deployment

Build with the repository root as context and `apps/web/Dockerfile` as the Dockerfile. Run one web container at 1 CPU / 512 MiB, with a separate PostgreSQL database and no application data volume. Configure `/api/status` as the HTTP probe.

The platform supplies `TERMINUM_DEPLOYMENT=true`, `PORT=8080`, the public HTTPS origin as `NEXT_PUBLIC_BASE_URL`, the attached `DATABASE_URL`, and durable deployment secrets `SECRET_PASSWORD` (at least 32 characters) and `TERMINUM_OWNER_PASSWORD` (32–72 characters). The owner is provisioned before serving, with a personal workspace and ordinary password login as `owner@example.invalid`. The platform must hand off that login securely: this image does not implement the Terminum deploy button or handoff. This recipe only initializes an empty database. It does not reset or change a password on app restart.

## What is absent or disabled

| Feature | Reason and user impact |
|---|---|
| Bundled PostgreSQL, Traefik, Garage and their persistent volumes | The platform supplies PostgreSQL and HTTPS. No S3-compatible storage is included, so image uploads that use it, such as avatars and branding, are unavailable by default. |
| Public account registration | Closed in the Terminum preset. Intended for one organizer and guests with an invitation link, not an open sign-up instance. |
| Email OTP, verification and password recovery without a mail provider | The owner uses a generated credential instead. Invitations and notification emails are not delivered without configuring a provider; share poll links directly. A mail provider can be configured later. |
| Background email queue when email is not configured | No separate worker is run. With optional email configured, a sleeping replica cannot guarantee scheduled delivery. |
| Rallly update check | The platform controls image updates. |

The table describes deployment choices. Separately, this branch deletes the Stripe operator commands for checkout expiry, portal configuration cleanup, API poll add-on pricing, pending proration invoices, repricing, subscription data sync, payment-method sync and space subscription sync. The self-hosted edition does not operate a Stripe billing account. The shared billing runtime, SSO and optional SMTP remain. Retain the generated secrets across redeploys.

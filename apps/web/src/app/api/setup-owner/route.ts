import { z } from "zod";
import { claimOwner } from "@/features/auth/mutations";

const schema = z.object({
  code: z.string().regex(/^[A-Za-z0-9_-]{32}$/),
  email: z.email().max(254),
  password: z.string().min(12).max(72),
});

const originSchema = z
  .url({ protocol: /^https?$/ })
  .refine((value) => new URL(value).origin === value);

function setupForm(message = "", status = 200) {
  return new Response(
    `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Claim Rallly</title>
    <main><h1>Claim Rallly</h1><p>Get the setup code from the service logs.</p>
    <p role="status">${message}</p>
    <form method="post" action="/api/setup-owner">
      <p><label>Setup code <input name="code" type="password" required autocomplete="off"></label></p>
      <p><label>Email <input name="email" type="email" required autocomplete="username"></label></p>
      <p><label>Password <input name="password" type="password" minlength="12" maxlength="72" required autocomplete="new-password"></label></p>
      <button type="submit">Claim owner account</button>
    </form></main></html>`,
    {
      status,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
        "Content-Security-Policy":
          "default-src 'none'; frame-ancestors 'none'; form-action 'self'; base-uri 'none'",
      },
    },
  );
}

export function GET() {
  if (process.env.RALLLY_OWNER_SETUP_PENDING !== "true") {
    return new Response(null, { status: 404 });
  }
  return setupForm();
}

export async function POST(request: Request) {
  if (process.env.RALLLY_OWNER_SETUP_PENDING !== "true") {
    return new Response(null, { status: 404 });
  }
  const origin = originSchema.safeParse(request.headers.get("origin"));
  if (
    !origin.success ||
    request.headers.get("sec-fetch-site") === "cross-site"
  ) {
    return setupForm("Open the setup page and submit the form there.", 400);
  }
  if (
    !request.headers
      .get("content-type")
      ?.startsWith("application/x-www-form-urlencoded")
  ) {
    return new Response(null, { status: 415 });
  }
  const length = Number(request.headers.get("content-length"));
  if (!Number.isSafeInteger(length) || length < 1 || length > 4096) {
    return new Response(null, { status: 413 });
  }
  const body = new URLSearchParams(await request.text());
  const input = schema.safeParse(Object.fromEntries(body));
  if (!input.success) {
    return setupForm("Enter a valid code, email and password.", 400);
  }
  if (!(await claimOwner({ ...input.data, origin: origin.data }))) {
    return setupForm("The setup code is not valid or has expired.", 403);
  }

  process.env.RALLLY_PUBLIC_ORIGIN = origin.data;
  delete process.env.RALLLY_OWNER_SETUP_PENDING;
  return new Response(null, {
    status: 303,
    headers: {
      Location: new URL("/login", origin.data).href,
      "Cache-Control": "no-store",
    },
  });
}

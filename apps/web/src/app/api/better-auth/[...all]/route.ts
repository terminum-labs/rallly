import { toNextJsHandler } from "better-auth/next-js";
import { getAuthLib } from "@/lib/auth";
import { withPostHog } from "@/lib/posthog";

async function handleAuth(request: Request) {
  if (process.env.RALLLY_OWNER_SETUP_PENDING === "true") {
    return new Response(null, { status: 503 });
  }
  const handlers = toNextJsHandler(getAuthLib());
  return request.method === "POST"
    ? handlers.POST(request)
    : handlers.GET(request);
}

export const POST = withPostHog(handleAuth);
export const GET = withPostHog(handleAuth);

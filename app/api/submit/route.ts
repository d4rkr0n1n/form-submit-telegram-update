import { MAX_MESSAGE, MAX_NAME } from "@/app/limits";

const TIMEOUT_MS = 10_000;

function fail(error: string, status: number) {
  return Response.json({ error }, { status });
}

/** Checks a form submission and forwards it to the n8n webhook. */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return fail("That didn't look like a form submission.", 400);
  }

  const { name, message, website } = (body ?? {}) as Record<string, unknown>;

  // Hidden field that people never see. If it is filled in, it's a bot:
  // pretend it worked and send nothing.
  if (website) return Response.json({ ok: true });

  if (typeof name !== "string" || typeof message !== "string") {
    return fail("Name and message have to be text.", 400);
  }
  const cleanName = name.trim() || "anon";
  const cleanMessage = message.trim();
  if (!cleanMessage) return fail("Write a message first.", 400);
  if (cleanName.length > MAX_NAME || cleanMessage.length > MAX_MESSAGE) {
    return fail("That's too long. Trim it a bit.", 400);
  }

  const url = process.env.N8N_WEBHOOK_URL;
  if (!url) {
    console.error("N8N_WEBHOOK_URL is not set");
    return fail("The form isn't set up yet.", 500);
  }

  const headers = new Headers({ "Content-Type": "application/json" });
  const authHeader = process.env.N8N_WEBHOOK_AUTH_HEADER;
  const authValue = process.env.N8N_WEBHOOK_AUTH_VALUE;

  try {
    if (authHeader && authValue) headers.set(authHeader, authValue);
    const response = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify({
        name: cleanName,
        message: cleanMessage,
        submittedAt: new Date().toISOString(),
      }),
      redirect: "error",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) {
      console.error(`n8n webhook answered ${response.status}`);
      return fail("Couldn't send that. Try again in a bit.", 502);
    }
  } catch (error) {
    // Log only the error type: the full error can contain the URL or header.
    console.error(
      "n8n webhook request failed:",
      error instanceof Error ? error.name : "unknown error",
    );
    return fail("Couldn't send that. Try again in a bit.", 502);
  }

  return Response.json({ ok: true });
}

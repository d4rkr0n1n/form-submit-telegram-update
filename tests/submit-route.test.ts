import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/submit/route";
import { MAX_MESSAGE, MAX_NAME } from "@/app/limits";

// Never a real address: fetch is replaced below, so nothing leaves the machine.
const WEBHOOK = "https://n8n.invalid/webhook/secret-path";

const fetchMock = vi.fn<typeof fetch>();

function submit(body: unknown) {
  return POST(
    new Request("http://localhost/api/submit", {
      method: "POST",
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );
}

/** The options of the one request that was sent to the webhook. */
function sentRequest() {
  expect(fetchMock).toHaveBeenCalledOnce();
  const [url, init] = fetchMock.mock.calls[0];
  return {
    url,
    init,
    headers: new Headers(init?.headers),
    body: JSON.parse(String(init?.body)),
  };
}

beforeEach(() => {
  fetchMock.mockReset();
  fetchMock.mockImplementation(async () => new Response(null, { status: 200 }));
  vi.stubGlobal("fetch", fetchMock);
  vi.stubEnv("N8N_WEBHOOK_URL", WEBHOOK);
  vi.stubEnv("N8N_WEBHOOK_AUTH_HEADER", "");
  vi.stubEnv("N8N_WEBHOOK_AUTH_VALUE", "");
});

describe("forwarding to n8n", () => {
  it("sends the fields the n8n workflow reads, trimmed", async () => {
    const response = await submit({ name: "  sam ", message: " hi\n" });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
    const { url, init, headers, body } = sentRequest();
    expect(url).toBe(WEBHOOK);
    expect(init?.method).toBe("POST");
    expect(init?.redirect).toBe("error");
    expect(init?.signal).toBeInstanceOf(AbortSignal);
    expect(headers.get("content-type")).toBe("application/json");
    expect(body).toEqual({
      name: "sam",
      message: "hi",
      submittedAt: expect.any(String),
    });
    expect(new Date(body.submittedAt).toISOString()).toBe(body.submittedAt);
  });

  it("uses anon when the name is blank", async () => {
    await submit({ name: "   ", message: "hi" });
    expect(sentRequest().body.name).toBe("anon");
  });

  it("accepts text exactly at the limits", async () => {
    const response = await submit({
      name: "n".repeat(MAX_NAME),
      message: "m".repeat(MAX_MESSAGE),
    });
    expect(response.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it("sends the auth header when both settings are filled in", async () => {
    vi.stubEnv("N8N_WEBHOOK_AUTH_HEADER", "X-Yap-Key");
    vi.stubEnv("N8N_WEBHOOK_AUTH_VALUE", "hunter2");
    await submit({ name: "sam", message: "hi" });
    expect(sentRequest().headers.get("x-yap-key")).toBe("hunter2");
  });

  it("leaves the auth header out when only its name is set", async () => {
    vi.stubEnv("N8N_WEBHOOK_AUTH_HEADER", "X-Yap-Key");
    await submit({ name: "sam", message: "hi" });
    expect(sentRequest().headers.has("x-yap-key")).toBe(false);
  });
});

describe("rejecting bad submissions", () => {
  it.each([
    ["broken JSON", "{nope"],
    ["null", null],
    ["a missing name", { message: "hi" }],
    ["a missing message", { name: "sam" }],
    ["a message that isn't text", { name: "sam", message: 42 }],
    ["a blank message", { name: "sam", message: "  \n " }],
    ["a long name", { name: "n".repeat(MAX_NAME + 1), message: "hi" }],
    ["a long message", { name: "sam", message: "m".repeat(MAX_MESSAGE + 1) }],
  ])("answers 400 to %s and sends nothing", async (_label, body) => {
    const response = await submit(body);
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: expect.any(String) });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("tells bots ok but sends nothing", async () => {
    const response = await submit({
      name: "bot",
      message: "buy now",
      website: "https://spam.invalid",
    });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("when n8n can't be used", () => {
  it("answers 500 when the webhook address isn't set", async () => {
    vi.stubEnv("N8N_WEBHOOK_URL", "");
    vi.spyOn(console, "error").mockImplementation(() => {});
    const response = await submit({ name: "sam", message: "hi" });
    expect(response.status).toBe(500);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("answers 502 and logs the status when n8n refuses", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    fetchMock.mockImplementation(async () => new Response(null, { status: 404 }));
    const response = await submit({ name: "sam", message: "hi" });
    expect(response.status).toBe(502);
    expect(log).toHaveBeenCalledExactlyOnceWith("n8n webhook answered 404");
  });

  it("answers 502 without leaking the address or auth value", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubEnv("N8N_WEBHOOK_AUTH_HEADER", "X-Yap-Key");
    vi.stubEnv("N8N_WEBHOOK_AUTH_VALUE", "hunter2");
    fetchMock.mockRejectedValue(new TypeError(`failed: ${WEBHOOK} hunter2`));

    const response = await submit({ name: "sam", message: "hi" });

    expect(response.status).toBe(502);
    expect(log).toHaveBeenCalledExactlyOnceWith(
      "n8n webhook request failed:",
      "TypeError",
    );
    const answer = await response.text();
    expect(answer).not.toContain(WEBHOOK);
    expect(answer).not.toContain("hunter2");
  });
});

"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { MAX_MESSAGE, MAX_NAME } from "./limits";

type Yap = { id: number; name: string; message: string };

type Status =
  | { kind: "idle" | "sending" | "sent" }
  | { kind: "error"; text: string };

const starter: Yap[] = [
  { id: 0, name: "maya", message: "hii do you do custom stickers??" },
];

const field =
  "w-full rounded-2xl bg-blush px-4 py-3 text-base text-cobalt placeholder:text-cobalt/80";

/** Posts to /api/submit, then shows a preview bubble once it was accepted. */
export function YapForm() {
  const [yaps, setYaps] = useState(starter);
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const chat = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chat.current?.scrollTo({ top: chat.current.scrollHeight });
  }, [yaps]);

  /** Drops the last result once the person starts typing again. */
  function clearResult() {
    if (status.kind === "sent" || status.kind === "error") {
      setStatus({ kind: "idle" });
    }
  }

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status.kind === "sending") return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const name = String(data.get("name")).trim() || "anon";
    const message = String(data.get("message")).trim();
    if (!message) {
      setStatus({ kind: "error", text: "Write a message first." });
      return;
    }

    setStatus({ kind: "sending" });
    try {
      const response = await fetch("/api/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, message, website: data.get("website") }),
      });
      if (!response.ok) {
        const result = await response.json().catch(() => null);
        setStatus({
          kind: "error",
          text: result?.error ?? "Couldn't send that. Try again in a bit.",
        });
        return;
      }
    } catch {
      setStatus({
        kind: "error",
        text: "Couldn't reach the server. Check your connection and try again.",
      });
      return;
    }

    setStatus({ kind: "sent" });
    setYaps((current) => [...current, { id: current.length, name, message }]);
    form.reset();
  }

  return (
    <div
      id="try"
      className="grid scroll-mt-6 overflow-hidden rounded-4xl md:grid-cols-2"
    >
      <form
        onSubmit={send}
        onChange={clearResult}
        className="flex flex-col gap-4 bg-cobalt p-6 text-blush [--focus-ring:var(--color-blush)] sm:p-10"
      >
        <h2 className="font-display text-3xl">your form</h2>
        <label className="flex flex-col gap-1.5 font-medium">
          name
          <input
            name="name"
            maxLength={MAX_NAME}
            readOnly={status.kind === "sending"}
            autoComplete="off"
            placeholder="bestie"
            className={field}
          />
        </label>
        <label className="flex flex-col gap-1.5 font-medium">
          message
          <textarea
            name="message"
            required
            maxLength={MAX_MESSAGE}
            readOnly={status.kind === "sending"}
            rows={3}
            placeholder="spill"
            className={`${field} resize-none`}
          />
        </label>
        <div hidden>
          <input
            name="website"
            tabIndex={-1}
            autoComplete="off"
            aria-label="Leave this empty"
          />
        </div>
        <button
          type="submit"
          disabled={status.kind === "sending"}
          className="cursor-pointer rounded-full bg-tangerine px-6 py-3 text-lg font-bold text-[#10155c] transition-transform active:scale-95 disabled:cursor-wait disabled:opacity-70"
        >
          {status.kind === "sending" ? "sending..." : "send it"}
        </button>
        <div role="status" className="min-h-12">
          {status.kind === "sent" && <p>Sent. It&rsquo;s on its way to Telegram.</p>}
          {status.kind === "error" && (
            <p className="rounded-2xl bg-blush px-4 py-3 font-bold text-cobalt">
              {status.text}
            </p>
          )}
        </div>
      </form>

      <div className="flex flex-col bg-blush p-6 text-cobalt sm:p-10">
        <h2 className="font-display text-3xl">your Telegram</h2>
        <div
          ref={chat}
          role="log"
          aria-label="Message preview"
          tabIndex={0}
          className="mt-4 flex h-72 flex-col gap-3 overflow-y-auto md:h-0 md:grow"
        >
          {yaps.map((yap) => (
            <div
              key={yap.id}
              className="bubble-in max-w-[90%] shrink-0 self-start rounded-3xl rounded-bl-md bg-pink px-4 py-3 wrap-anywhere"
            >
              <p className="font-bold">new one from {yap.name}</p>
              <p className="whitespace-pre-wrap">{yap.message}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

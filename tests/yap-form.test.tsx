// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MAX_MESSAGE, MAX_NAME } from "@/app/limits";
import { YapForm } from "@/app/yap-form";

const fetchMock = vi.fn<typeof fetch>();

const nameField = () => screen.getByLabelText<HTMLInputElement>("name");
const messageField = () => screen.getByLabelText<HTMLTextAreaElement>("message");
const button = () => screen.getByRole<HTMLButtonElement>("button");
const preview = () => within(screen.getByRole("log"));

function fillAndSend(name: string, message: string) {
  fireEvent.change(nameField(), { target: { value: name } });
  fireEvent.change(messageField(), { target: { value: message } });
  fireEvent.submit(button().form!);
}

beforeEach(() => {
  fetchMock.mockReset();
  fetchMock.mockImplementation(async () => Response.json({ ok: true }));
  vi.stubGlobal("fetch", fetchMock);
  // jsdom has no layout, so it doesn't provide scrollTo on elements.
  Element.prototype.scrollTo = vi.fn();
  render(<YapForm />);
});

afterEach(cleanup);

describe("YapForm", () => {
  it("uses the shared limits and keeps the spam trap hidden", () => {
    expect(nameField().maxLength).toBe(MAX_NAME);
    expect(messageField().maxLength).toBe(MAX_MESSAGE);
    const trap = document.querySelector('input[name="website"]');
    expect(trap?.closest("[hidden]")).not.toBeNull();
  });

  it("sends the message, previews it and clears the form", async () => {
    fillAndSend(" sam ", " hi there ");

    await screen.findByText(/^Sent\./);
    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/submit");
    expect(JSON.parse(String(init?.body))).toEqual({
      name: "sam",
      message: "hi there",
      website: "",
    });
    expect(preview().getByText("new one from sam")).toBeTruthy();
    expect(preview().getByText("hi there")).toBeTruthy();
    expect(messageField().value).toBe("");
  });

  it("previews a nameless message as anon", async () => {
    fillAndSend("", "hi");
    expect(await preview().findByText("new one from anon")).toBeTruthy();
  });

  it("asks for a message instead of sending a blank one", () => {
    fillAndSend("sam", "   ");
    expect(screen.getByText("Write a message first.")).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("ignores a second submit while the first is sending", async () => {
    let finish!: (response: Response) => void;
    fetchMock.mockImplementation(
      () => new Promise<Response>((resolve) => (finish = resolve)),
    );
    fillAndSend("sam", "hi");
    expect(button().disabled).toBe(true);
    fireEvent.submit(button().form!);
    expect(fetchMock).toHaveBeenCalledOnce();

    finish(Response.json({ ok: true }));
    await screen.findByText(/^Sent\./);
    expect(button().disabled).toBe(false);
  });

  it("shows the server's error, keeps the text and adds no preview", async () => {
    fetchMock.mockImplementation(async () =>
      Response.json({ error: "Too long, bestie." }, { status: 400 }),
    );
    fillAndSend("sam", "hi");

    await screen.findByText("Too long, bestie.");
    expect(messageField().value).toBe("hi");
    expect(preview().queryByText("new one from sam")).toBeNull();

    fireEvent.change(messageField(), { target: { value: "hi again" } });
    expect(screen.queryByText("Too long, bestie.")).toBeNull();
  });

  it("shows a general error when the answer isn't JSON", async () => {
    fetchMock.mockImplementation(
      async () => new Response("<h1>oops</h1>", { status: 500 }),
    );
    fillAndSend("sam", "hi");
    expect(await screen.findByText(/^Couldn't send that/)).toBeTruthy();
  });

  it("says so when the server can't be reached", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
    fillAndSend("sam", "hi");
    expect(await screen.findByText(/^Couldn't reach the server/)).toBeTruthy();
    expect(messageField().value).toBe("hi");
  });
});

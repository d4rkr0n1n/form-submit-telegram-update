import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";

// next/font only works inside a Next.js build.
vi.mock("next/font/google", () => ({
  Bagel_Fat_One: () => ({ variable: "" }),
  Onest: () => ({ variable: "" }),
}));

const asset = (name: string) =>
  readFileSync(new URL(`../app/${name}`, import.meta.url));

/** Width and height from a PNG header. */
function pngSize(png: Buffer) {
  expect(png.toString("latin1", 1, 4)).toBe("PNG");
  return [png.readUInt32BE(16), png.readUInt32BE(20)];
}

async function loadMetadata() {
  return (await import("@/app/layout")).metadata;
}

beforeEach(() => {
  vi.resetModules();
  vi.stubEnv("PAGES_ORIGIN", "");
});

describe("link preview", () => {
  it("uses the same text everywhere and one absolute site address", async () => {
    const { title, description, alternates, openGraph, twitter, metadataBase } =
      await loadMetadata();
    expect(title).toBeTruthy();
    expect(description).toBeTruthy();
    expect(openGraph).toMatchObject({ title, description, type: "website" });
    expect(twitter).toMatchObject({
      title,
      description,
      card: "summary_large_image",
    });
    expect(openGraph?.url).toBe(alternates?.canonical);
    expect(new URL(String(openGraph?.url)).protocol).toBe("https:");
    expect(new URL(String(openGraph?.url)).href).toBe(String(metadataBase));
  });

  it("takes the image address from PAGES_ORIGIN but keeps the main link", async () => {
    const main = await loadMetadata();
    vi.resetModules();
    vi.stubEnv("PAGES_ORIGIN", "https://someone.github.io");
    const pages = await loadMetadata();
    expect(String(pages.metadataBase)).toBe("https://someone.github.io/");
    expect(pages.alternates?.canonical).toBe(main.alternates?.canonical);
  });

  it("has a full-size share image with alt text", () => {
    expect(pngSize(asset("opengraph-image.png"))).toEqual([1200, 630]);
    expect(asset("opengraph-image.alt.txt").toString().trim()).not.toBe("");
  });
});

describe("icons", () => {
  it("has an Apple icon at 180 by 180", () => {
    expect(pngSize(asset("apple-icon.png"))).toEqual([180, 180]);
  });

  it("has 16, 32 and 48 pixel images in favicon.ico", () => {
    const ico = asset("favicon.ico");
    const count = ico.readUInt16LE(4);
    const sizes = Array.from({ length: count }, (_, i) => ico[6 + 16 * i]);
    expect(sizes).toEqual([16, 32, 48]);
  });
});

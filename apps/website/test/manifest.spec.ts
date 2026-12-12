import { afterEach, describe, expect, it, mock } from "bun:test";

mock.module("../src/window", () => ({ setLoadingStatus: () => {} }));

const { getManifest } = await import("../src/manifest");

const originalFetch = globalThis.fetch;

const mockFetch = (res: Response) => {
  globalThis.fetch = mock(async () => res) as unknown as typeof fetch;
};

afterEach(() => {
  globalThis.fetch = originalFetch;
});

describe("getManifest", () => {
  it("returns the manifest on success", async () => {
    const manifest = { version: "1", files: [], watch: { enable: false } };
    mockFetch(Response.json(manifest));
    expect(await getManifest()).toEqual(manifest);
  });

  it("throws the error and details sent by the server", async () => {
    mockFetch(
      Response.json({ error: "Failed to load manifest", details: "ENOENT" }, { status: 500 }),
    );
    await expect(getManifest()).rejects.toThrow("Failed to load manifest : ENOENT");
  });

  it("falls back to the HTTP status when the body has no error", async () => {
    mockFetch(new Response("Bad Gateway", { status: 502 }));
    await expect(getManifest()).rejects.toThrow("HTTP Error 502");
  });
});

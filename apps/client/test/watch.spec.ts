import { afterEach, expect, it, mock, spyOn, vi } from "bun:test";
import { watch as fsWatch } from "fs";

const originalWatch = fsWatch;

mock.module("../src/server", () => ({ MANIFEST: {} }));

afterEach(() => {
  vi.useRealTimers();
  mock.restore();
  mock.module("fs", () => ({ watch: originalWatch }));
});

it("reloads once per folder after 100 ms without changes in that folder", async () => {
  vi.useFakeTimers();
  const changes = new Map<string, () => void>();
  mock.module("fs", () => ({
    watch: (dir: string, _options: unknown, listener: () => void) => changes.set(dir, listener),
  }));
  const { startWatch } = await import("../src/watch");
  const publish = mock(() => 1);
  const server: Pick<Bun.Server<unknown>, "url" | "publish"> = {
    url: new URL("http://localhost"),
    publish,
  };
  spyOn(Bun, "serve").mockReturnValue(server as Bun.Server<unknown>);

  startWatch("client", undefined, "server");
  const clientChange = changes.get("client")!;
  const serverChange = changes.get("server")!;

  // Start after the old watcher's initial 100 ms guard.
  vi.advanceTimersByTime(200);
  clientChange();
  vi.advanceTimersByTime(25);
  serverChange();
  vi.advanceTimersByTime(25);
  clientChange();
  vi.advanceTimersByTime(25);
  serverChange();

  // The client is due 75 ms after the last server change, then the server 25 ms later.
  vi.advanceTimersByTime(74);
  expect(publish).not.toHaveBeenCalled();

  vi.advanceTimersByTime(1);
  expect(publish).toHaveBeenCalledTimes(1);
  expect(publish).toHaveBeenCalledWith("watch", "update");
  vi.advanceTimersByTime(24);
  expect(publish).toHaveBeenCalledTimes(1);
  vi.advanceTimersByTime(1);
  expect(publish).toHaveBeenCalledTimes(2);
});

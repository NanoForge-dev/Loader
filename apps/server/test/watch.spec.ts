import { afterEach, expect, it, mock, vi } from "bun:test";
import { watch as fsWatch } from "fs";

const originalWatch = fsWatch;

afterEach(() => {
  vi.useRealTimers();
  mock.restore();
  mock.module("fs", () => ({ watch: originalWatch }));
});

it("restarts once after the last change of a long burst", async () => {
  vi.useFakeTimers();
  const watch = mock((_dir: string, _options: unknown, _listener: () => void) => {});
  mock.module("fs", () => ({ watch }));
  const { startWatch } = await import("../src/watch");
  const restart = mock(async () => {});

  startWatch("game", restart);
  const change = watch.mock.calls[0]![2];
  change();
  vi.advanceTimersByTime(75);
  change();
  vi.advanceTimersByTime(75);
  change();
  vi.advanceTimersByTime(99);
  expect(restart).not.toHaveBeenCalled();

  vi.advanceTimersByTime(1);
  expect(restart).toHaveBeenCalledTimes(1);
  change();
  vi.advanceTimersByTime(100);
  expect(restart).toHaveBeenCalledTimes(2);
});

import { expect, it } from "bun:test";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline";

it("passes the current assets to main on each watch restart", async () => {
  const dir = mkdtempSync(join(tmpdir(), "loader game "));
  const main = join(dir, "main.js");
  const source = `
    exports.main = async ({ files }) => {
      process.on("disconnect", () => process.exit(0));
      console.log("files=" + JSON.stringify([...files.keys()]));
    };
  `;
  writeFileSync(main, source);
  writeFileSync(join(dir, "old.txt"), "");

  const server = spawn(
    process.execPath,
    [join(import.meta.dir, "../src/server.ts"), "--dir", dir, "--watch"],
    { timeout: 4000 },
  );
  const output = createInterface({ input: server.stdout })[Symbol.asyncIterator]();
  const nextFiles = async () => {
    while (true) {
      const { value: line, done } = await output.next();
      if (done) throw new Error("Server stopped before running main");
      if (line.startsWith("files=")) return JSON.parse(line.slice(6));
    }
  };

  try {
    expect(await nextFiles()).toEqual(["/old.txt"]);
    // Wait out the watcher's 100 ms throttle before each change.
    await Bun.sleep(150);
    renameSync(join(dir, "old.txt"), join(dir, "new asset.txt"));
    expect(await nextFiles()).toEqual(["/new asset.txt"]);

    await Bun.sleep(150);
    const warning = once(server.stderr, "data");
    rmSync(main);
    expect(String((await warning)[0])).toContain("No main.js found");
    writeFileSync(main, source);
    expect(await nextFiles()).toEqual(["/new asset.txt"]);
  } finally {
    server.kill();
    rmSync(dir, { recursive: true, force: true });
  }
});

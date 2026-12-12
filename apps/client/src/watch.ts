import { watch } from "fs";

import { MANIFEST } from "./server";

export const startWatch = (gameDir: string, port?: string, serverGameDir?: string) => {
  const server = Bun.serve({
    port: port ?? 0,
    fetch(req, server) {
      server.upgrade(req);
    },
    websocket: {
      message(ws) {
        ws.send("not allowed");
      },
      open(ws) {
        ws.subscribe("watch");
      },
      close(ws) {
        ws.unsubscribe("watch");
      },
    },
  });

  MANIFEST.watch = {
    enable: true,
    url: server.url.toString(),
  };

  const watchDir = (dir: string, source: string) => {
    let timer: ReturnType<typeof setTimeout>;
    watch(dir, { recursive: true }, () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        server.publish("watch", "update");
        console.log(`[Watcher] Game ${source} triggered an updated`);
      }, 100);
    });
  };

  watchDir(gameDir, "client");
  if (serverGameDir) watchDir(serverGameDir, "server");

  console.log(`Watcher started on url ${server.url.toString()}`);
};

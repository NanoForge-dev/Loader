import { watch } from "fs";

export const startWatch = (gameDir: string, runWorker: () => boolean) => {
  let lastCall = 0;

  const restart = () => {
    lastCall = Date.now();
    if (runWorker()) {
      watcher.unref();
    } else {
      // Without a worker, stay alive and accept even an immediate rebuild.
      lastCall = 0;
      watcher.ref();
    }
  };

  const watcher = watch(gameDir, { recursive: true }, () => {
    if (lastCall + 100 > Date.now()) return;
    console.log(`[Watcher] Game server triggered an updated`);
    restart();
  });

  console.log(`Watcher started`);
  restart();
};

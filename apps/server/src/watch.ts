import { watch } from "fs";

export const startWatch = (gameDir: string, onWatch: () => Promise<void>) => {
  let timer: ReturnType<typeof setTimeout>;

  watch(gameDir, { recursive: true, persistent: false }, () => {
    clearTimeout(timer);
    timer = setTimeout(async () => {
      console.log(`[Watcher] Game server triggered an updated`);
      await onWatch();
    }, 100);
    timer.unref();
  });

  console.log(`Watcher started`);
};

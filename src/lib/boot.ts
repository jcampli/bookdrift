import { ready } from "./db";
import { seedIfNeeded } from "./seed";

const globalBoot = globalThis as unknown as { bookdriftBoot?: Promise<void> };

export async function ensureReady(): Promise<void> {
  if (!globalBoot.bookdriftBoot) {
    globalBoot.bookdriftBoot = (async () => {
      await ready();
      await seedIfNeeded();
    })().catch((error: unknown) => {
      globalBoot.bookdriftBoot = undefined;
      throw error;
    });
  }
  await globalBoot.bookdriftBoot;
}

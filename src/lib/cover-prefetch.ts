import { proxiedCoverUrl, shelfCoverUrl } from "@/lib/cover-url";

const pending = new Map<string, Promise<void>>();
const background = new Set<AbortController>();
let paused = false;
let resumeWaiters: Array<() => void> = [];

export function pauseCoverPrefetch(): void {
  paused = true;
  for (const controller of background) controller.abort();
  background.clear();
}

export function resumeCoverPrefetch(): void {
  paused = false;
  const waiters = resumeWaiters;
  resumeWaiters = [];
  for (const resume of waiters) resume();
}

function waitIfPaused(): Promise<void> {
  if (!paused) return Promise.resolve();
  return new Promise((resolve) => {
    resumeWaiters.push(resolve);
  });
}

function isDirect(src: string): boolean {
  return !src || src.startsWith("data:") || src.startsWith("blob:") || src.startsWith("/");
}

function warmUrl(src: string): string {
  if (isDirect(src) || src.startsWith("/api/cover")) return src;
  return proxiedCoverUrl(shelfCoverUrl(src), "shelf");
}

export function prefetchCoverCors(src: string, backgroundFetch = false): Promise<void> {
  if (!src || typeof fetch === "undefined") return Promise.resolve();
  const url = warmUrl(src);
  if (!url || url.startsWith("data:") || url.startsWith("blob:")) return Promise.resolve();
  const existing = pending.get(url);
  if (existing) return existing;
  const controller = backgroundFetch ? new AbortController() : null;
  if (controller) background.add(controller);
  const task = fetch(url, { credentials: "omit", signal: controller?.signal })
    .then((response) => response.arrayBuffer())
    .then(() => undefined)
    .catch(() => undefined)
    .finally(() => {
      pending.delete(url);
      if (controller) background.delete(controller);
    });
  pending.set(url, task);
  return task;
}

export function prefetchCoverBlobs(srcs: string[]): void {
  const unique = [...new Set(srcs.filter((src) => src && !src.startsWith("data:") && !src.startsWith("blob:")))];
  let index = 0;
  const run = async () => {
    while (index < unique.length) {
      await waitIfPaused();
      const src = unique[index];
      index += 1;
      await prefetchCoverCors(src, true);
    }
  };
  void Promise.all([run(), run(), run()]);
}

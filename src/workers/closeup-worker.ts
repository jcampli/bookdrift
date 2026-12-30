import { rememberCoverBitmap, renderCloseup, warmCloseupPaint, warmCloseupPlate, type CloseupBook, type CloseupView } from "@/lib/book-closeup-render";

type CloseupRequest = {
  id: number;
  book: CloseupBook;
  view: CloseupView;
  quality?: "shelf" | "close";
  warm?: boolean;
  cover?: ImageBitmap;
};

const worker = self as unknown as {
  onmessage: ((event: MessageEvent<CloseupRequest>) => void) | null;
  postMessage: (message: unknown, transfer?: Transferable[]) => void;
};

let warmStarted = false;

function warmInBackground() {
  if (warmStarted) return;
  warmStarted = true;
  void warmCloseupPlate("edge")
    .then(() => warmCloseupPlate("paperback"))
    .then(() => warmCloseupPaint())
    .catch(() => undefined);
}

const queue: CloseupRequest[] = [];
let busy = false;

async function runJob(job: CloseupRequest) {
  const { id, book, view, quality, cover } = job;
  const canvas = new OffscreenCanvas(1, 1);
  try {
    if (cover) rememberCoverBitmap(book, cover);
    await renderCloseup(canvas, book, view, quality === "shelf" ? "shelf" : "close");
    const blobTask = canvas.convertToBlob({ type: "image/webp", quality: 0.84 }).catch(() => null);
    const bitmap = canvas.transferToImageBitmap();
    worker.postMessage({ id, bitmap }, [bitmap]);
    const blob = await blobTask;
    if (blob) worker.postMessage({ id, blob, cache: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Close-up failed";
    worker.postMessage({ id, error: message });
  }
}

async function pump() {
  if (busy) return;
  busy = true;
  while (queue.length) {
    const shelfIndex = queue.findIndex((job) => job.quality === "shelf");
    const job = shelfIndex >= 0 ? queue.splice(shelfIndex, 1)[0] : queue.shift();
    if (job) await runJob(job);
  }
  busy = false;
}

worker.onmessage = (event: MessageEvent<CloseupRequest>) => {
  if (event.data.warm) {
    warmInBackground();
    return;
  }
  queue.push(event.data);
  void pump();
};

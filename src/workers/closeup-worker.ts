import { renderCloseup, type CloseupBook, type CloseupView } from "@/lib/book-closeup-render";

type CloseupRequest = {
  id: number;
  book: CloseupBook;
  view: CloseupView;
};

const worker = self as unknown as {
  onmessage: ((event: MessageEvent<CloseupRequest>) => void) | null;
  postMessage: (message: unknown, transfer?: Transferable[]) => void;
};

worker.onmessage = (event: MessageEvent<CloseupRequest>) => {
  const { id, book, view } = event.data;
  const canvas = new OffscreenCanvas(1, 1);
  void renderCloseup(canvas, book, view)
    .then(() => {
      const bitmap = canvas.transferToImageBitmap();
      worker.postMessage({ id, bitmap }, [bitmap]);
    })
    .catch((error: unknown) => {
      const message = error instanceof Error ? error.message : "Close-up failed";
      worker.postMessage({ id, error: message });
    });
};

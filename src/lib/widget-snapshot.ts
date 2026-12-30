import type { BookView } from "./library";

export type WidgetBook = {
  itemId: string;
  title: string;
  author: string;
  coverUrl: string;
  progress: number;
};

export type WidgetSnapshot = {
  updatedAt: string;
  current: WidgetBook | null;
  shelf: WidgetBook[];
};

export function widgetSnapshotFromBooks(books: BookView[]): WidgetSnapshot {
  const reading = books.filter((book) => book.status === "reading");
  const mapped = reading.map((book) => ({
    itemId: book.itemId,
    title: book.title,
    author: book.authors.join(", "),
    coverUrl: book.coverUrl,
    progress: Math.max(0, Math.min(100, Math.round(book.progressPercent))),
  }));
  return {
    updatedAt: new Date().toISOString(),
    current: mapped[0] ?? null,
    shelf: mapped.slice(0, 4),
  };
}

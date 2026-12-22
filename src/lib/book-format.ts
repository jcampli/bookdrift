export const BOOK_FORMATS = ["hardcover", "paperback", "kindle", "audiobook", "special_edition"] as const;
export type BookFormat = (typeof BOOK_FORMATS)[number];

export function isBookFormat(value: string): value is BookFormat {
  return (BOOK_FORMATS as readonly string[]).includes(value);
}

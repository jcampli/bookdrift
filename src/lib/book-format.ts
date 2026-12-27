export const BOOK_FORMATS = ["hardcover", "paperback", "kindle", "audiobook", "special_edition"] as const;
export type BookFormat = (typeof BOOK_FORMATS)[number];

export function isBookFormat(value: string): value is BookFormat {
  return (BOOK_FORMATS as readonly string[]).includes(value);
}

export function formatLabel(format: string): string {
  if (format === "kindle") return "Kindle / E-book";
  if (format === "audiobook") return "Audiobook";
  if (format === "paperback") return "Paperback";
  if (format === "special_edition") return "Special Edition";
  return "Hardcover";
}

export function formatGroup(format: string): "kindle" | "physical" | "audio" {
  if (format === "kindle") return "kindle";
  if (format === "audiobook") return "audio";
  return "physical";
}

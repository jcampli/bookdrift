export type CloseupView = "edge" | "spine" | "ribbon" | "ereader";

export function defaultCloseupView(book: { format: string }): CloseupView {
  if (book.format === "kindle") return "ereader";
  return "edge";
}

export function closeupViews(book: { format: string }): { id: CloseupView; label: string }[] {
  if (book.format === "kindle") return [{ id: "ereader", label: "E-reader" }];
  return [
    { id: "edge", label: "Cover & edges" },
    { id: "spine", label: "Spine" },
  ];
}

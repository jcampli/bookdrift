import { formatLabel } from "@/lib/book-format";

export function FormatBadge({ format }: { format: string }) {
  return <span className={`badge format-badge format-${format}`}>{formatLabel(format)}</span>;
}

export function kindleLookupUrl(title: string, authors: string[], asin?: string | null): string {
  const cleanAsin = (asin ?? "").trim().toUpperCase();
  if (/^[A-Z0-9]{10}$/.test(cleanAsin)) return `https://www.amazon.com/dp/${cleanAsin}`;
  const query = `${title} ${authors[0] ?? ""}`.trim();
  return `https://www.amazon.com/s?k=${encodeURIComponent(query)}&i=digital-text`;
}

export function openInKindle(title: string, authors: string[], asin?: string | null): void {
  const url = kindleLookupUrl(title, authors, asin);
  const cleanAsin = (asin ?? "").trim().toUpperCase();
  const mobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
  if (mobile && /^[A-Z0-9]{10}$/.test(cleanAsin)) {
    const started = Date.now();
    window.location.href = `kindle://book?action=open&asin=${cleanAsin}`;
    window.setTimeout(() => {
      if (Date.now() - started < 1600 && document.visibilityState === "visible") window.location.assign(url);
    }, 900);
    return;
  }
  const opened = window.open(url, "_blank", "noopener,noreferrer");
  if (!opened) window.location.assign(url);
}

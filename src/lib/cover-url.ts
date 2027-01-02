const OPEN_LIBRARY = "covers.openlibrary.org";
const GOOGLE_HOSTS = new Set(["books.google.com", "books.googleusercontent.com"]);

export type CoverSize = "shelf" | "close";

function isLocalCover(url: string): boolean {
  return !url || url.startsWith("data:") || url.startsWith("blob:") || url.startsWith("/");
}

function hostOf(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return "";
  }
}

export function shelfCoverUrl(url: string): string {
  if (isLocalCover(url)) return url;
  const host = hostOf(url);
  if (host === OPEN_LIBRARY) {
    if (/-[SML]\.jpg(?:$|\?)/i.test(url)) return url.replace(/-[SML]\.jpg/i, "-M.jpg");
    return url.replace(/\.jpg(?:$|\?)/i, "-M.jpg");
  }
  if (GOOGLE_HOSTS.has(host)) {
    let next = url.replace(/([?&])zoom=\d+/i, "$1zoom=1");
    if (/[?&]fife=/i.test(next)) next = next.replace(/fife=w\d+/i, "fife=w240");
    else next += `${next.includes("?") ? "&" : "?"}fife=w240`;
    return next;
  }
  return url;
}

export function closeupCoverUrl(url: string): string {
  if (isLocalCover(url)) return url;
  const host = hostOf(url);
  if (host === OPEN_LIBRARY) {
    if (/-[SML]\.jpg(?:$|\?)/i.test(url)) return url.replace(/-[SML]\.jpg/i, "-L.jpg");
    return url.replace(/\.jpg(?:$|\?)/i, "-L.jpg");
  }
  if (GOOGLE_HOSTS.has(host)) {
    let next = url.replace(/([?&])zoom=\d+/i, "$1zoom=2");
    if (/[?&]fife=/i.test(next)) next = next.replace(/fife=w\d+/i, "fife=w800");
    else next += `${next.includes("?") ? "&" : "?"}fife=w800`;
    return next;
  }
  return url;
}

export function coverNeedsProxy(url: string): boolean {
  return GOOGLE_HOSTS.has(hostOf(url));
}

export function proxiedCoverUrl(url: string, size: CoverSize): string {
  return `/api/cover.webp?size=${size}&url=${encodeURIComponent(url)}`;
}

export function shelfCoverSrc(url: string): string {
  return shelfCoverUrl(url);
}

export function canvasCoverSrc(url: string, size: CoverSize = "close"): string {
  if (isLocalCover(url)) return url;
  const sized = size === "shelf" ? shelfCoverUrl(url) : closeupCoverUrl(url);
  if (coverNeedsProxy(sized)) return proxiedCoverUrl(sized, size);
  return sized;
}

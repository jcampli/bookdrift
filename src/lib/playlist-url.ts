export type PlaylistProvider = "spotify" | "apple_music";

export type ParsedPlaylist = {
  provider: PlaylistProvider;
  url: string;
  embedUrl: string;
  openUrl: string;
  kind: string;
  id: string;
};

const SPOTIFY_TYPES = new Set(["playlist", "album", "track"]);
const APPLE_TYPES = new Set(["playlist", "album", "song", "station"]);

function fail(message: string): never {
  const error = new Error(message);
  (error as Error & { status: number }).status = 400;
  throw error;
}

function parseUrl(raw: string): URL {
  const trimmed = raw.trim();
  if (!trimmed) fail("Paste a Spotify or Apple Music link.");
  try {
    return new URL(trimmed);
  } catch {
    fail("Paste a full Spotify or Apple Music link.");
  }
}

function assertHttp(url: URL): void {
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    fail("Playlist links must start with https.");
  }
  if (url.username || url.password) fail("Playlist links cannot include credentials.");
}

export function parsePlaylistUrl(raw: string): ParsedPlaylist {
  const url = parseUrl(raw);
  assertHttp(url);
  const host = url.hostname.toLowerCase();
  if (host === "open.spotify.com") return parseSpotify(url);
  if (host === "music.apple.com" || host === "embed.music.apple.com") return parseApple(url);
  fail("Only open.spotify.com and music.apple.com links can be attached.");
}

function parseSpotify(url: URL): ParsedPlaylist {
  const parts = url.pathname.split("/").filter(Boolean);
  let index = 0;
  if (parts[index]?.toLowerCase().startsWith("intl-")) index += 1;
  if (parts[index] === "embed") index += 1;
  const kind = parts[index] ?? "";
  const id = parts[index + 1] ?? "";
  if (!SPOTIFY_TYPES.has(kind) || !/^[A-Za-z0-9]{10,32}$/.test(id)) {
    fail("Use a Spotify playlist, album, or track link.");
  }
  const canonical = `https://open.spotify.com/${kind}/${id}`;
  return {
    provider: "spotify",
    url: canonical,
    embedUrl: `https://open.spotify.com/embed/${kind}/${id}?utm_source=generator&theme=0`,
    openUrl: canonical,
    kind,
    id,
  };
}

function appleIdOk(kind: string, id: string): boolean {
  if (kind === "playlist") return /^pl\.[A-Za-z0-9-]+$/.test(id);
  if (kind === "station") return /^ra\.[A-Za-z0-9.-]+$/.test(id);
  return /^\d{5,20}$/.test(id);
}

function parseApple(url: URL): ParsedPlaylist {
  const parts = url.pathname.split("/").filter(Boolean);
  if (parts.length < 3) fail("Use an Apple Music playlist, album, song, or station link.");
  const country = parts[0] ?? "";
  const kind = parts[1] ?? "";
  const id = parts[parts.length - 1] ?? "";
  if (!/^[a-z]{2}$/i.test(country) || !APPLE_TYPES.has(kind) || !appleIdOk(kind, id)) {
    fail("Use an Apple Music playlist, album, song, or station link.");
  }
  const path = `/${parts.map((part) => encodeURIComponent(decodeURIComponent(part))).join("/")}`;
  const search = url.searchParams.toString() ? `?${url.searchParams.toString()}` : "";
  const openUrl = `https://music.apple.com${path}${search}`;
  return {
    provider: "apple_music",
    url: openUrl,
    embedUrl: `https://embed.music.apple.com${path}${search}`,
    openUrl,
    kind,
    id,
  };
}

export function isSafeEmbedUrl(raw: string): boolean {
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:") return false;
    if (url.hostname === "open.spotify.com") return url.pathname.startsWith("/embed/");
    return url.hostname === "embed.music.apple.com";
  } catch {
    return false;
  }
}

export function providerLabel(provider: PlaylistProvider): string {
  return provider === "spotify" ? "Spotify" : "Apple Music";
}

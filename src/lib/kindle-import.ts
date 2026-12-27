import { parseCsv } from "./csv";

export type KindleClip = {
  title: string;
  authors: string[];
  kind: "highlight" | "note";
  text: string;
  page: number | null;
  location: string;
};

export type KindleLibraryBook = {
  title: string;
  authors: string[];
  asin: string | null;
  purchasedAt: string | null;
};

export type KindleParseResult = {
  source: "clippings" | "notebook-html" | "notebook-csv" | "library-csv";
  books: KindleLibraryBook[];
  clips: KindleClip[];
  skipped: number;
};

function stripBom(text: string): string {
  return text.replace(/^\uFEFF/, "").replace(/^\uFFFE/, "");
}

function normalizeSpace(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

function splitAuthors(value: string): string[] {
  return value
    .split(/\s*(?:,|;| and | & )\s*/i)
    .map((part) => part.trim())
    .filter(Boolean);
}

function parseTitleAuthor(line: string): { title: string; authors: string[] } {
  const trimmed = normalizeSpace(line);
  const match = trimmed.match(/^(.*)\(([^()]*)\)\s*$/);
  if (!match) return { title: trimmed, authors: [] };
  return { title: normalizeSpace(match[1] ?? ""), authors: splitAuthors(match[2] ?? "") };
}

function pageFrom(meta: string): number | null {
  const match = meta.match(/page\s+(\d+)/i);
  if (!match) return null;
  const page = Number(match[1]);
  return Number.isFinite(page) && page > 0 ? page : null;
}

function locationFrom(meta: string): string {
  const match = meta.match(/location\s+([0-9]+(?:\s*-\s*[0-9]+)?)/i);
  return match ? match[1].replace(/\s+/g, "") : "";
}

function clipKey(clip: KindleClip): string {
  return `${clip.title.toLowerCase()}|${clip.kind}|${normalizeSpace(clip.text).toLowerCase()}`;
}

export function dedupeClips(clips: KindleClip[]): KindleClip[] {
  const kept: KindleClip[] = [];
  for (const clip of clips) {
    const text = normalizeSpace(clip.text);
    if (!text) continue;
    const next = { ...clip, text };
    const index = kept.findIndex((item) => {
      if (item.title.toLowerCase() !== next.title.toLowerCase() || item.kind !== next.kind) return false;
      const a = item.text.toLowerCase();
      const b = next.text.toLowerCase();
      return a === b || a.includes(b) || b.includes(a);
    });
    if (index < 0) {
      kept.push(next);
      continue;
    }
    if (next.text.length > kept[index].text.length) kept[index] = next;
  }
  const seen = new Set<string>();
  return kept.filter((clip) => {
    const key = clipKey(clip);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function parseMyClippings(text: string): KindleParseResult {
  const input = stripBom(text).replace(/\r\n/g, "\n");
  const blocks = input.split(/\n==========\s*\n?/);
  const clips: KindleClip[] = [];
  const books = new Map<string, KindleLibraryBook>();
  let skipped = 0;

  for (const block of blocks) {
    const lines = block.split("\n").map((line) => line.trimEnd());
    const content = lines.filter((line, index) => index > 0 || line.trim());
    if (content.length < 2) {
      if (block.trim()) skipped += 1;
      continue;
    }
    const heading = content.find((line) => line.trim()) ?? "";
    const metaIndex = content.findIndex((line) => line.trim().startsWith("-"));
    if (!heading || metaIndex < 0) {
      skipped += 1;
      continue;
    }
    const meta = content[metaIndex] ?? "";
    const body = content.slice(metaIndex + 1).join("\n").trim();
    const parsed = parseTitleAuthor(heading);
    if (!parsed.title) {
      skipped += 1;
      continue;
    }
    const bookKey = parsed.title.toLowerCase();
    if (!books.has(bookKey)) {
      books.set(bookKey, { title: parsed.title, authors: parsed.authors, asin: null, purchasedAt: null });
    }
    const lower = meta.toLowerCase();
    if (lower.includes("bookmark")) {
      skipped += 1;
      continue;
    }
    if (!body) {
      skipped += 1;
      continue;
    }
    const kind = lower.includes("note") ? "note" : "highlight";
    clips.push({
      title: parsed.title,
      authors: parsed.authors.length ? parsed.authors : books.get(bookKey)?.authors ?? [],
      kind,
      text: body,
      page: pageFrom(meta),
      location: locationFrom(meta),
    });
  }

  return { source: "clippings", books: [...books.values()], clips: dedupeClips(clips), skipped };
}

function decodeEntities(value: string): string {
  return value
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)));
}

function textOf(html: string): string {
  return normalizeSpace(decodeEntities(html.replace(/<[^>]+>/g, " ")));
}

export function parseNotebookHtml(html: string): KindleParseResult {
  const input = stripBom(html);
  const books: KindleLibraryBook[] = [];
  const clips: KindleClip[] = [];
  const sections = input.split(/<div[^>]*class="[^"]*bookTitle[^"]*"[^>]*>/i);
  const chunks = sections.length > 1 ? sections.slice(1) : [input];

  for (const chunk of chunks) {
    const titleMatch = chunk.match(/^([\s\S]*?)<\/div>/i) ?? chunk.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
    const title = textOf(titleMatch?.[1] ?? "");
    const authorMatch = chunk.match(/class="[^"]*authors[^"]*"[^>]*>([\s\S]*?)<\/(?:div|p|h2)>/i);
    const authors = splitAuthors(textOf(authorMatch?.[1] ?? "").replace(/^by\s+/i, ""));
    if (!title) continue;
    books.push({ title, authors, asin: null, purchasedAt: null });

    const noteBlocks = [...chunk.matchAll(/class="[^"]*noteText[^"]*"[^>]*>([\s\S]*?)<\/div>/gi)];
    const headings = [...chunk.matchAll(/class="[^"]*(?:noteHeading|sectionHeading)[^"]*"[^>]*>([\s\S]*?)<\/div>/gi)].map((match) => textOf(match[1] ?? ""));
    noteBlocks.forEach((match, index) => {
      const text = textOf(match[1] ?? "");
      if (!text) return;
      const heading = headings[index] ?? headings[headings.length - 1] ?? "";
      clips.push({
        title,
        authors,
        kind: /note/i.test(heading) && !/highlight/i.test(heading) ? "note" : "highlight",
        text,
        page: pageFrom(heading),
        location: locationFrom(heading),
      });
    });
  }

  if (!books.length) {
    const title = textOf(input.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "");
    if (title) books.push({ title, authors: [], asin: null, purchasedAt: null });
  }

  return { source: "notebook-html", books, clips: dedupeClips(clips), skipped: 0 };
}

function headerIndex(headers: string[], names: string[]): number {
  const normalized = headers.map((header) => header.trim().toLowerCase().replace(/[_-]+/g, " "));
  for (const name of names) {
    const index = normalized.indexOf(name.toLowerCase());
    if (index >= 0) return index;
  }
  return -1;
}

function cell(row: string[], index: number): string {
  if (index < 0) return "";
  return (row[index] ?? "").trim();
}

export function parseNotebookCsv(text: string): KindleParseResult {
  const rows = parseCsv(stripBom(text));
  if (rows.length < 2) return { source: "notebook-csv", books: [], clips: [], skipped: 0 };
  const headers = rows[0] ?? [];
  const titleI = headerIndex(headers, ["title", "book title", "book"]);
  const authorI = headerIndex(headers, ["author", "authors"]);
  const highlightI = headerIndex(headers, ["highlight", "highlight text", "annotation"]);
  const noteI = headerIndex(headers, ["note", "note text", "notes"]);
  const pageI = headerIndex(headers, ["page", "page number"]);
  const locationI = headerIndex(headers, ["location", "loc"]);
  const books = new Map<string, KindleLibraryBook>();
  const clips: KindleClip[] = [];
  let skipped = 0;

  for (const row of rows.slice(1)) {
    const title = cell(row, titleI);
    if (!title) {
      skipped += 1;
      continue;
    }
    const authors = splitAuthors(cell(row, authorI));
    const key = title.toLowerCase();
    if (!books.has(key)) books.set(key, { title, authors, asin: null, purchasedAt: null });
    const highlight = cell(row, highlightI);
    const note = cell(row, noteI);
    const pageRaw = Number(cell(row, pageI));
    const page = Number.isFinite(pageRaw) && pageRaw > 0 ? pageRaw : null;
    const location = cell(row, locationI);
    if (highlight) clips.push({ title, authors, kind: "highlight", text: highlight, page, location });
    if (note) clips.push({ title, authors, kind: "note", text: note, page, location });
    if (!highlight && !note) skipped += 1;
  }

  return { source: "notebook-csv", books: [...books.values()], clips: dedupeClips(clips), skipped };
}

export function parseAmazonLibraryCsv(text: string): KindleParseResult {
  const rows = parseCsv(stripBom(text));
  if (rows.length < 2) return { source: "library-csv", books: [], clips: [], skipped: 0 };
  const headers = rows[0] ?? [];
  const titleI = headerIndex(headers, ["product name", "title", "book title", "name"]);
  const authorI = headerIndex(headers, ["author", "authors", "author name"]);
  const asinI = headerIndex(headers, ["asin", "asin/isbn", "product asin"]);
  const dateI = headerIndex(headers, ["order date", "purchase date", "purchased", "acquired date", "date"]);
  const books: KindleLibraryBook[] = [];
  let skipped = 0;
  const seen = new Set<string>();

  for (const row of rows.slice(1)) {
    const title = cell(row, titleI);
    if (!title) {
      skipped += 1;
      continue;
    }
    const asinRaw = cell(row, asinI).toUpperCase();
    const asin = /^[A-Z0-9]{10}$/.test(asinRaw) ? asinRaw : null;
    const key = asin ?? title.toLowerCase();
    if (seen.has(key)) {
      skipped += 1;
      continue;
    }
    seen.add(key);
    books.push({
      title,
      authors: splitAuthors(cell(row, authorI)),
      asin,
      purchasedAt: cell(row, dateI) || null,
    });
  }

  return { source: "library-csv", books, clips: [], skipped };
}

export function detectKindleSource(filename: string, text: string): KindleParseResult["source"] | null {
  const name = filename.toLowerCase();
  const sample = stripBom(text).slice(0, 4000);
  if (sample.includes("==========") && /your highlight|your note|your bookmark/i.test(sample)) return "clippings";
  if (name.endsWith(".txt") && sample.includes("==========")) return "clippings";
  if (name.endsWith(".html") || name.endsWith(".htm") || /class="[^"]*noteText/i.test(sample) || /class="[^"]*bookTitle/i.test(sample)) {
    return "notebook-html";
  }
  if (name.endsWith(".csv") || sample.includes(",")) {
    const headers = (parseCsv(sample)[0] ?? []).map((header) => header.trim().toLowerCase());
    const joined = headers.join("|");
    if (joined.includes("highlight") || joined.includes("note text") || (joined.includes("location") && joined.includes("title"))) {
      return "notebook-csv";
    }
    if (joined.includes("asin") || joined.includes("product name") || joined.includes("purchase date") || joined.includes("order date")) {
      return "library-csv";
    }
    if ((joined.includes("title") || joined.includes("product name")) && (joined.includes("author") || joined.includes("authors"))) {
      return "library-csv";
    }
  }
  return null;
}

export function parseKindleFile(filename: string, text: string): KindleParseResult {
  const source = detectKindleSource(filename, text);
  if (source === "clippings") return parseMyClippings(text);
  if (source === "notebook-html") return parseNotebookHtml(text);
  if (source === "notebook-csv") return parseNotebookCsv(text);
  if (source === "library-csv") return parseAmazonLibraryCsv(text);
  const error = new Error("That file is not a Kindle clippings, notebook, or library export.");
  (error as Error & { status: number }).status = 400;
  throw error;
}

export function decodeKindleUpload(buffer: Buffer): string {
  if (buffer.length >= 2 && buffer[0] === 0xff && buffer[1] === 0xfe) return buffer.toString("utf16le");
  if (buffer.length >= 2 && buffer[0] === 0xfe && buffer[1] === 0xff) {
    const swapped = Buffer.alloc(buffer.length - 2);
    for (let i = 2; i + 1 < buffer.length; i += 2) {
      swapped[i - 2] = buffer[i + 1] ?? 0;
      swapped[i - 1] = buffer[i] ?? 0;
    }
    return swapped.toString("utf16le");
  }
  return buffer.toString("utf8");
}

import { localCatalogSearch, searchBooks, type SearchHit } from "./search";

export type ShelfMatch = {
  title: string;
  authors: string[];
  hit: SearchHit | null;
};

function openaiKey(): string {
  return process.env.OPENAI_API_KEY?.trim() ?? "";
}

export function shelfScanConfigured(): boolean {
  return openaiKey().length > 0;
}

export async function matchTitles(lines: { title: string; authors?: string[] }[]): Promise<ShelfMatch[]> {
  const matches: ShelfMatch[] = [];
  for (const line of lines.slice(0, 16)) {
    const title = line.title.trim().slice(0, 120);
    if (title.length < 2) continue;
    const query = [title, line.authors?.[0]].filter(Boolean).join(" ");
    const local = await localCatalogSearch(title);
    const remote = local.length ? [] : await searchBooks(query);
    const hit = local[0] ?? remote[0] ?? null;
    matches.push({
      title: hit?.title ?? title,
      authors: hit?.authors?.length ? hit.authors : line.authors ?? [],
      hit,
    });
  }
  return matches;
}

export async function recognizeShelf(imageDataUrl: string): Promise<{ title: string; authors: string[] }[]> {
  const key = openaiKey();
  if (!key) return [];
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      temperature: 0,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "user",
          content: [
            {
              type: "text",
              text: "Read the visible book spines in this bookshelf photo. Return JSON {\"books\":[{\"title\":\"...\",\"author\":\"...\"}]} with one entry per readable book. Use the printed title and author. Skip unreadable spines.",
            },
            { type: "image_url", image_url: { url: imageDataUrl } },
          ],
        },
      ],
    }),
  });
  if (!response.ok) {
    const error = new Error("Could not read that shelf photo.");
    (error as Error & { status: number }).status = 502;
    throw error;
  }
  const payload = (await response.json()) as { choices?: { message?: { content?: string } }[] };
  const content = payload.choices?.[0]?.message?.content ?? "{}";
  try {
    const parsed = JSON.parse(content) as { books?: { title?: string; author?: string }[] };
    return (parsed.books ?? [])
      .map((book) => ({ title: (book.title ?? "").trim(), authors: book.author?.trim() ? [book.author.trim()] : [] }))
      .filter((book) => book.title.length > 1)
      .slice(0, 16);
  } catch {
    return [];
  }
}

export function parseImageDataUrl(value: string): string | null {
  const match = value.match(/^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!match) return null;
  const bytes = Math.floor((match[2].length * 3) / 4);
  if (bytes < 32 || bytes > 4_500_000) return null;
  return `data:${match[1] === "image/jpg" ? "image/jpeg" : match[1]};base64,${match[2]}`;
}

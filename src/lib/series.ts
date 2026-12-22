import { parseJson, query } from "./db";
import { listLibrary, type BookView } from "./library";

export type SeriesGroup = {
  name: string;
  total: number;
  owned: number;
  finished: number;
  missing: number[];
  books: BookView[];
};

export async function seriesProgress(userId: string): Promise<SeriesGroup[]> {
  const books = (await listLibrary(userId)).filter((book) => book.seriesName);
  const groups = new Map<string, BookView[]>();
  for (const book of books) {
    const list = groups.get(book.seriesName) ?? [];
    list.push(book);
    groups.set(book.seriesName, list);
  }
  return [...groups.entries()].map(([name, items]) => {
    const total = Math.max(...items.map((book) => book.seriesTotal ?? 0), items.length);
    const ownedNumbers = new Set(items.filter((book) => book.owned || book.loved).map((book) => book.seriesNumber).filter((value): value is number => Boolean(value)));
    const missing = [];
    for (let n = 1; n <= total; n += 1) if (!ownedNumbers.has(n)) missing.push(n);
    return {
      name,
      total,
      owned: ownedNumbers.size,
      finished: items.filter((book) => book.status === "finished").length,
      missing,
      books: items.sort((a, b) => (a.seriesNumber ?? 99) - (b.seriesNumber ?? 99)),
    };
  }).sort((a, b) => a.name.localeCompare(b.name));
}

export async function seriesAlerts(userId: string) {
  const series = await seriesProgress(userId);
  const names = series.map((item) => item.name.toLowerCase());
  const authors = new Set((await listLibrary(userId)).flatMap((book) => book.authors.map((author) => author.toLowerCase())));
  const releases = await query<{ id: string; title: string; authors: string; series: string; release_date: string }>(
    "SELECT id, title, authors, series, release_date FROM releases ORDER BY release_date",
  );
  return releases.filter((release) => {
    const releaseAuthors = parseJson<string[]>(release.authors, []);
    const seriesHit = release.series && names.includes(release.series.toLowerCase());
    const authorHit = releaseAuthors.some((author) => authors.has(author.toLowerCase()));
    return seriesHit || authorHit;
  }).slice(0, 8).map((release) => ({
    id: release.id,
    title: release.title,
    series: release.series,
    releaseDate: release.release_date,
    authors: parseJson<string[]>(release.authors, []),
  }));
}

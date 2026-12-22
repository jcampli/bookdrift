import { listLibrary, type BookView } from "./library";
import { parseJson, query } from "./db";

export type Recommendation = {
  workId: string;
  title: string;
  authors: string[];
  coverUrl: string;
  subjects: string[];
  score: number;
  reason: string;
};

export interface Recommender {
  recommend(userId: string, limit?: number): Promise<Recommendation[]>;
}

type Candidate = {
  id: string;
  title: string;
  authors: string;
  subjects: string;
  cover_url: string | null;
};

function tokens(book: BookView): { authors: Set<string>; subjects: Set<string> } {
  return {
    authors: new Set(book.authors.map((author) => author.toLowerCase())),
    subjects: new Set(book.subjects.map((subject) => subject.toLowerCase())),
  };
}

export class ShelfRecommender implements Recommender {
  async recommend(userId: string, limit = 12): Promise<Recommendation[]> {
    const shelf = await listLibrary(userId);
    const owned = new Set(shelf.map((book) => book.workId));
    const loved = shelf.filter((book) => (book.rating ?? 0) >= 4 || book.status === "finished");
    const source = loved.length ? loved : shelf;

    const candidates = await query<Candidate>(
      `SELECT works.id, works.title, works.authors, works.subjects,
              (SELECT cover_url FROM editions WHERE editions.work_id = works.id LIMIT 1) AS cover_url
       FROM works`,
    );

    const scored: Recommendation[] = [];
    for (const candidate of candidates) {
      if (owned.has(candidate.id)) continue;
      const authors = parseJson<string[]>(candidate.authors, []);
      const subjects = parseJson<string[]>(candidate.subjects, []);
      let score = 0;
      let reason = "A well-kept title from the Bookdrift catalog.";
      for (const book of source) {
        const mine = tokens(book);
        const sharedAuthor = authors.find((author) => mine.authors.has(author.toLowerCase()));
        const sharedSubjects = subjects.filter((subject) => mine.subjects.has(subject.toLowerCase()));
        if (sharedAuthor) {
          const weight = (book.rating ?? 3) + 2;
          if (weight > score) {
            score = weight + 3;
            reason = book.rating
              ? `Because you rated ${book.title} ${book.rating}★ and both are by ${sharedAuthor}.`
              : `Because ${book.title} is on your shelf and both are by ${sharedAuthor}.`;
          }
        } else if (sharedSubjects.length) {
          const weight = (book.rating ?? 3) + sharedSubjects.length;
          if (weight > score) {
            score = weight;
            reason = book.rating
              ? `Because you rated ${book.title} ${book.rating}★ and both sit with ${sharedSubjects[0]}.`
              : `Because ${book.title} is on your shelf and shares ${sharedSubjects[0]}.`;
          }
        }
      }
      if (score <= 0) continue;
      scored.push({
        workId: candidate.id,
        title: candidate.title,
        authors,
        coverUrl: candidate.cover_url ?? "",
        subjects,
        score,
        reason,
      });
    }

    scored.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title));
    return scored.slice(0, limit);
  }
}

export const recommender: Recommender = new ShelfRecommender();

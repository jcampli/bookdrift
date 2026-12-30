export type RatingScale = "half" | "decimal";

export function isRatingScale(value: string | null | undefined): value is RatingScale {
  return value === "half" || value === "decimal";
}

export function normalizeRatingScale(value: string | null | undefined): RatingScale {
  return value === "decimal" ? "decimal" : "half";
}

/** Stored ratings stay on the 0.5–5 star scale. Decimal mode shows that value doubled, from 1.0 to 10.0. */
export function displayRating(stars: number, scale: RatingScale): number {
  if (scale === "decimal") return Math.round(stars * 2 * 10) / 10;
  return Math.round(stars * 2) / 2;
}

export function formatRating(stars: number | null | undefined, scale: RatingScale): string {
  if (stars == null || !Number.isFinite(stars) || stars <= 0) return "";
  const shown = displayRating(stars, scale);
  return scale === "decimal" ? shown.toFixed(1) : String(shown);
}

export function storedFromDisplay(value: number, scale: RatingScale): number {
  const stars = scale === "decimal" ? value / 2 : value;
  return Math.round(stars * 20) / 20;
}

export function validStoredRating(stars: number): boolean {
  if (!Number.isFinite(stars) || stars < 0.5 || stars > 5) return false;
  return Math.abs(stars * 20 - Math.round(stars * 20)) < 1e-6;
}

/** Imports may arrive as 1–5 stars or 1–10 points. Values above 5 are treated as the 10-point scale. */
export function starsFromImport(raw: number): number | null {
  if (!Number.isFinite(raw) || raw <= 0) return null;
  const stars = raw > 5 && raw <= 10 ? raw / 2 : raw;
  if (stars < 0.5 || stars > 5) return null;
  return Math.round(stars * 20) / 20;
}

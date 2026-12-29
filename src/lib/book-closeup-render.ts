import { EDGE_COLORS } from "@/lib/flair";

export type CloseupView = "edge" | "spine" | "ribbon" | "ereader";

export type CloseupBook = {
  title: string;
  authors: string[];
  format: string;
  isbn13: string | null;
  coverUrl: string;
  customCoverImage: string;
  customSpineImage: string;
  customEdgesImage: string;
  sprayedEdge: string;
  sprayedEdgeColor: string;
  palette: string[];
  editionTag: string;
};

type Point = [number, number];
type Quad = [Point, Point, Point, Point];

const PLATES: Record<string, { src: string; pages?: string; quad: Quad; spine?: Quad }> = {
  edge: {
    src: "/realistic/closeup-edge.webp",
    pages: "/realistic/closeup-edge-pages.png",
    quad: [[168.6, 147.0], [650.2, 217.2], [649.6, 1043.2], [171.5, 929.8]],
  },
  spine: {
    src: "/realistic/closeup-spine.webp",
    pages: "/realistic/closeup-spine-pages.png",
    quad: [[222.1, 217.6], [709.4, 165.4], [700.5, 911.9], [225.6, 1010.6]],
    spine: [[159.7, 201.2], [215.0, 193.1], [217.0, 1025.0], [163.7, 979.6]],
  },
  ribbon: {
    src: "/realistic/closeup-ribbon.webp",
    pages: "/realistic/closeup-ribbon-pages.png",
    quad: [[167.4, 168.0], [608.3, 263.9], [577.7, 1010.5], [179.6, 859.0]],
  },
  paperback: {
    src: "/realistic/closeup-paperback.webp",
    pages: "/realistic/closeup-paperback-pages.png",
    quad: [[168.8, 150.0], [646.5, 215.9], [640.5, 1043.2], [171.5, 929.8]],
  },
  "paperback-spine": {
    src: "/realistic/closeup-paperback-spine.webp",
    pages: "/realistic/closeup-paperback-spine-pages.png",
    quad: [[222.1, 217.6], [709.4, 165.4], [700.5, 911.9], [225.6, 1010.6]],
    spine: [[159.7, 211.4], [215.0, 204.3], [217.0, 1026.0], [163.7, 979.8]],
  },
  ereader: {
    src: "/realistic/ereader-stand.webp",
    quad: [[175, 70], [552, 74], [516, 620], [132, 600]],
  },
};

const imageCache = new Map<string, Promise<HTMLImageElement | null>>();

function loadImage(src: string): Promise<HTMLImageElement | null> {
  const cached = imageCache.get(src);
  if (cached) return cached;
  const pending = new Promise<HTMLImageElement | null>((resolve) => {
    const image = new Image();
    image.decoding = "async";
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = src;
  });
  imageCache.set(src, pending);
  return pending;
}

function proxied(url: string): string {
  if (!url || url.startsWith("data:") || url.startsWith("/") || url.startsWith("blob:")) return url;
  return `/api/cover?url=${encodeURIComponent(url)}`;
}

function googleCover(isbn: string, zoom: number): string {
  return `https://books.google.com/books/content?vid=ISBN${isbn}&printsec=frontcover&img=1&zoom=${zoom}&fife=w1600`;
}

function upgradeCover(url: string): string {
  if (url.includes("covers.openlibrary.org")) return url.replace(/-[SM]\.jpg/i, "-L.jpg");
  if (url.includes("books.google.com") && !url.includes("fife=")) return `${url}&fife=w1400`;
  return url;
}

function coverStats(image: HTMLImageElement): { chroma: number; lum: number; variance: number } {
  const canvas = document.createElement("canvas");
  canvas.width = 32;
  canvas.height = 32;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return { chroma: 40, lum: 180, variance: 800 };
  ctx.drawImage(image, 0, 0, 32, 32);
  const data = ctx.getImageData(0, 0, 32, 32).data;
  let chroma = 0;
  let lum = 0;
  const count = data.length / 4;
  const samples: number[] = [];
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const value = (r + g + b) / 3;
    chroma += Math.max(r, g, b) - Math.min(r, g, b);
    lum += value;
    samples.push(value);
  }
  const mean = lum / count;
  const variance = samples.reduce((sum, value) => sum + (value - mean) ** 2, 0) / count;
  return { chroma: chroma / count, lum: mean, variance };
}

function looksLikePlaceholder(image: HTMLImageElement): boolean {
  if (image.naturalWidth < 120 || image.naturalHeight < 120) return true;
  const { chroma, lum, variance } = coverStats(image);
  if (chroma < 8 && lum > 232) return true;
  // Google's grey "no cover" card is large, flat, and low-contrast.
  return chroma < 24 && lum > 120 && lum < 200 && variance < 220;
}

function coverDistance(a: HTMLImageElement, b: HTMLImageElement): number {
  const canvas = document.createElement("canvas");
  canvas.width = 24;
  canvas.height = 36;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return 999;
  ctx.drawImage(a, 0, 0, 24, 36);
  const left = ctx.getImageData(0, 0, 24, 36).data;
  ctx.drawImage(b, 0, 0, 24, 36);
  const right = ctx.getImageData(0, 0, 24, 36).data;
  let total = 0;
  for (let i = 0; i < left.length; i += 4) {
    total += Math.abs(left[i] - right[i]) + Math.abs(left[i + 1] - right[i + 1]) + Math.abs(left[i + 2] - right[i + 2]);
  }
  return total / (left.length / 4);
}

async function siblingIsbns(isbn: string): Promise<string[]> {
  try {
    const response = await fetch(`https://openlibrary.org/search.json?isbn=${encodeURIComponent(isbn)}&fields=isbn&limit=1`);
    if (!response.ok) return [];
    const data = await response.json() as { docs?: { isbn?: string[] }[] };
    const found = data.docs?.[0]?.isbn ?? [];
    const unique: string[] = [];
    for (const value of found) {
      const digits = value.replace(/[^0-9Xx]/g, "");
      if (digits.length === 13 && digits !== isbn && !unique.includes(digits)) unique.push(digits);
      if (unique.length >= 16) break;
    }
    return unique;
  } catch {
    return [];
  }
}

export async function loadCloseupCover(book: CloseupBook): Promise<HTMLImageElement | null> {
  const candidates: { url: string; rejectPlaceholder: boolean }[] = [];
  if (book.customCoverImage) candidates.push({ url: book.customCoverImage, rejectPlaceholder: false });
  if (book.isbn13) {
    candidates.push({ url: googleCover(book.isbn13, 1), rejectPlaceholder: true });
    candidates.push({ url: googleCover(book.isbn13, 2), rejectPlaceholder: true });
    candidates.push({ url: googleCover(book.isbn13, 3), rejectPlaceholder: true });
    candidates.push({ url: `https://covers.openlibrary.org/b/isbn/${book.isbn13}-L.jpg`, rejectPlaceholder: true });
    candidates.push({ url: `https://covers.openlibrary.org/b/isbn/${book.isbn13}.jpg`, rejectPlaceholder: true });
  }
  if (book.coverUrl) {
    const upgraded = upgradeCover(book.coverUrl);
    candidates.push({ url: upgraded, rejectPlaceholder: true });
    if (upgraded.includes("covers.openlibrary.org")) {
      candidates.push({ url: upgraded.replace(/-[A-Z]\.jpg$/i, ".jpg"), rejectPlaceholder: false });
    }
  }

  let best: HTMLImageElement | null = null;
  let fallback: HTMLImageElement | null = null;
  for (const candidate of candidates) {
    const image = await loadImage(proxied(candidate.url));
    if (!image) continue;
    if (candidate.rejectPlaceholder && looksLikePlaceholder(image)) {
      fallback ??= image;
      continue;
    }
    if (!best || image.naturalWidth * image.naturalHeight > best.naturalWidth * best.naturalHeight) best = image;
  }
  const chosen = best ?? fallback;
  if (!chosen || !book.isbn13 || Math.max(chosen.naturalWidth, chosen.naturalHeight) >= 900) return chosen;

  const siblings = await siblingIsbns(book.isbn13);
  let sharper = chosen;
  for (const isbn of siblings) {
    const image = await loadImage(proxied(googleCover(isbn, 1)));
    if (!image || looksLikePlaceholder(image)) continue;
    if (Math.max(image.naturalWidth, image.naturalHeight) <= Math.max(sharper.naturalWidth, sharper.naturalHeight)) continue;
    if (coverDistance(chosen, image) > 42) continue;
    sharper = image;
    if (Math.max(sharper.naturalWidth, sharper.naturalHeight) >= 1200) break;
  }
  return sharper;
}

function solve(src: Point[], dst: Point[]): number[] {
  const a: number[][] = [];
  const b: number[] = [];
  for (let i = 0; i < 4; i += 1) {
    const [x, y] = src[i];
    const [u, v] = dst[i];
    a.push([x, y, 1, 0, 0, 0, -u * x, -u * y]);
    a.push([0, 0, 0, x, y, 1, -v * x, -v * y]);
    b.push(u, v);
  }
  for (let col = 0; col < 8; col += 1) {
    let pivot = col;
    for (let row = col + 1; row < 8; row += 1) {
      if (Math.abs(a[row][col]) > Math.abs(a[pivot][col])) pivot = row;
    }
    [a[col], a[pivot]] = [a[pivot], a[col]];
    [b[col], b[pivot]] = [b[pivot], b[col]];
    const div = a[col][col] || 1e-8;
    for (let row = 0; row < 8; row += 1) {
      if (row === col) continue;
      const factor = a[row][col] / div;
      for (let k = col; k < 8; k += 1) a[row][k] -= factor * a[col][k];
      b[row] -= factor * b[col];
    }
  }
  return b.map((value, index) => value / (a[index][index] || 1e-8));
}

function mapPoint(h: number[], x: number, y: number): Point {
  const w = h[6] * x + h[7] * y + 1;
  return [(h[0] * x + h[1] * y + h[2]) / w, (h[3] * x + h[4] * y + h[5]) / w];
}

function sample(data: Uint8ClampedArray, width: number, height: number, x: number, y: number): [number, number, number] {
  const x0 = Math.max(0, Math.min(width - 1, Math.floor(x)));
  const y0 = Math.max(0, Math.min(height - 1, Math.floor(y)));
  const x1 = Math.max(0, Math.min(width - 1, x0 + 1));
  const y1 = Math.max(0, Math.min(height - 1, y0 + 1));
  const wx = x - Math.floor(x);
  const wy = y - Math.floor(y);
  const i00 = (y0 * width + x0) * 4;
  const i10 = (y0 * width + x1) * 4;
  const i01 = (y1 * width + x0) * 4;
  const i11 = (y1 * width + x1) * 4;
  const out: [number, number, number] = [0, 0, 0];
  for (let c = 0; c < 3; c += 1) {
    const top = data[i00 + c] * (1 - wx) + data[i10 + c] * wx;
    const bot = data[i01 + c] * (1 - wx) + data[i11 + c] * wx;
    out[c] = top * (1 - wy) + bot * wy;
  }
  return out;
}

function imageData(image: HTMLImageElement | HTMLCanvasElement): ImageData {
  const canvas = document.createElement("canvas");
  canvas.width = "naturalWidth" in image ? image.naturalWidth : image.width;
  canvas.height = "naturalHeight" in image ? image.naturalHeight : image.height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Canvas unavailable");
  ctx.drawImage(image, 0, 0);
  return ctx.getImageData(0, 0, canvas.width, canvas.height);
}

function blurLum(lum: Float32Array, width: number, height: number): Float32Array {
  const tmp = new Float32Array(lum.length);
  const out = new Float32Array(lum.length);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const left = lum[y * width + Math.max(0, x - 1)];
      const mid = lum[y * width + x];
      const right = lum[y * width + Math.min(width - 1, x + 1)];
      tmp[y * width + x] = (left + mid + right) / 3;
    }
  }
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const up = tmp[Math.max(0, y - 1) * width + x];
      const mid = tmp[y * width + x];
      const down = tmp[Math.min(height - 1, y + 1) * width + x];
      out[y * width + x] = (up + mid + down) / 3;
    }
  }
  return out;
}

function luminance(rgb: [number, number, number]): number {
  return rgb[0] * 0.3 + rgb[1] * 0.59 + rgb[2] * 0.11;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  const value = clean.length === 3 ? clean.split("").map((ch) => ch + ch).join("") : clean;
  const n = Number.parseInt(value, 16);
  if (!Number.isFinite(n)) return [201, 162, 39];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxWidth: number, lineHeight: number) {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  const start = y - ((lines.length - 1) * lineHeight) / 2;
  lines.slice(0, 5).forEach((item, index) => ctx.fillText(item, x, start + index * lineHeight));
}

async function clothCover(book: CloseupBook): Promise<HTMLCanvasElement> {
  const canvas = document.createElement("canvas");
  canvas.width = 900;
  canvas.height = 1350;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  const base = hexToRgb(book.palette[0] || "#2c463c");
  const linen = await loadImage("/realistic/book-linen.webp");
  if (linen) {
    ctx.drawImage(linen, 0, 0, canvas.width, canvas.height);
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
    let mean = 0;
    for (let i = 0; i < pixels.data.length; i += 4) mean += (pixels.data[i] + pixels.data[i + 1] + pixels.data[i + 2]) / 3;
    mean /= pixels.data.length / 4;
    for (let i = 0; i < pixels.data.length; i += 4) {
      const lum = (pixels.data[i] + pixels.data[i + 1] + pixels.data[i + 2]) / 3;
      const shade = 0.62 + 0.48 * (lum / Math.max(mean, 1));
      pixels.data[i] = clamp(base[0] * shade, 0, 255);
      pixels.data[i + 1] = clamp(base[1] * shade, 0, 255);
      pixels.data[i + 2] = clamp(base[2] * shade, 0, 255);
    }
    ctx.putImageData(pixels, 0, 0);
  } else {
    ctx.fillStyle = book.palette[0] || "#2c463c";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.strokeStyle = "rgba(232, 206, 140, 0.92)";
  ctx.lineWidth = 4;
  ctx.strokeRect(78, 96, 744, 1158);
  ctx.strokeRect(92, 110, 716, 1130);
  ctx.fillStyle = "#f0d78c";
  ctx.textAlign = "center";
  ctx.font = "600 54px Georgia, serif";
  wrapText(ctx, book.title, 450, 560, 640, 64);
  ctx.font = "32px Georgia, serif";
  ctx.fillStyle = "#e7d3a1";
  wrapText(ctx, book.authors.join(", ") || "Unknown author", 450, 760, 620, 40);
  return canvas;
}

function spineArt(book: CloseupBook, tint: [number, number, number]): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = 260;
  canvas.height = 1500;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  ctx.fillStyle = `rgb(${tint[0] | 0}, ${tint[1] | 0}, ${tint[2] | 0})`;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.save();
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = luminance(tint) > 150 ? "#2a2118" : "#f3e2b0";
  ctx.textAlign = "center";
  ctx.font = "600 72px Georgia, serif";
  ctx.fillText(book.title.slice(0, 42), 0, 10, 1280);
  ctx.font = "42px Georgia, serif";
  ctx.fillText((book.authors[0] || "").slice(0, 36), 0, 68, 1180);
  ctx.restore();
  return canvas;
}

function mixStops(stops: [number, number, number][], t: number): [number, number, number] {
  const scaled = clamp(t, 0, 0.999) * (stops.length - 1);
  const i = Math.floor(scaled);
  const f = scaled - i;
  const a = stops[i];
  const b = stops[Math.min(stops.length - 1, i + 1)];
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
}

function marbleColor(u: number, v: number, stops: [number, number, number][]): [number, number, number] {
  const x = u * 864;
  const y = v * 1152;
  let n = Math.sin(x * 0.085 + Math.sin(y * 0.038) * 2.4);
  n += 0.55 * Math.sin(y * 0.072 + x * 0.018);
  n += 0.28 * Math.sin(x * 0.21 - y * 0.046 + 0.8);
  n += 0.12 * Math.sin(x * 0.47 + y * 0.11);
  let t = clamp((n + 1.55) / 3.1, 0, 1);
  t = clamp((t - 0.34) / 0.62, 0, 1) ** 0.92;
  return mixStops(stops, t);
}

function edgeColor(
  book: CloseupBook,
  x: number,
  y: number,
  width: number,
  height: number,
  pu: number,
  pv: number,
  floral: ImageData | null,
): [number, number, number] | null {
  const edge = book.sprayedEdge;
  if (!edge || edge === "none") return null;
  if (edge === "custom") return hexToRgb(book.sprayedEdgeColor || "#c9a227");
  if (edge === "marble" || edge === "marbled-gold") {
    const stops: [number, number, number][] = edge === "marble"
      ? [[236, 226, 208], [168, 158, 146], [92, 88, 84], [48, 46, 44]]
      : [[236, 226, 208], [214, 186, 112], [176, 142, 62], [92, 78, 48]];
    return marbleColor(x / Math.max(width - 1, 1), y / Math.max(height - 1, 1), stops);
  }
  if (edge === "gold") {
    const shimmer = 0.5 + 0.5 * Math.sin(pv * 26 + pu * 3);
    const lift = 0.9 + 0.16 * shimmer;
    return [Math.min(255, 222 * lift * 1.04), 176 * lift, 74 * lift];
  }
  if (floral && (edge.includes("floral") || edge.includes("botanical") || edge.includes("rose"))) {
    const u = ((pu * 1.15) % 1 + 1) % 1;
    const v = ((pv * 2.4) % 1 + 1) % 1;
    return sample(floral.data, floral.width, floral.height, u * (floral.width - 1), v * (floral.height - 1));
  }
  const stops = (EDGE_COLORS[edge] || EDGE_COLORS.gold).map(hexToRgb);
  const mixed = mixStops(stops, pv);
  if (edge.includes("star") || edge === "galaxy") {
    const spark = Math.sin((x / width) * 48.2 + (y / height) * 17.7) * Math.sin((y / height) * 61.3);
    if (spark > 0.82) return [240, 226, 184];
  }
  return mixed;
}

function plateKey(book: CloseupBook, view: CloseupView): string {
  if (book.format === "kindle" || view === "ereader") return "ereader";
  const paperback = book.format === "paperback" || book.format === "audiobook";
  if (view === "spine") return paperback ? "paperback-spine" : "spine";
  if (view === "ribbon" && !paperback) return "ribbon";
  return paperback ? "paperback" : "edge";
}

export function defaultCloseupView(book: CloseupBook): CloseupView {
  if (book.format === "kindle") return "ereader";
  const special = book.format === "special_edition" || (book.editionTag && book.editionTag !== "standard");
  if (special && book.format !== "paperback" && book.format !== "audiobook") return "ribbon";
  return "edge";
}

export function closeupViews(book: CloseupBook): { id: CloseupView; label: string }[] {
  if (book.format === "kindle") return [{ id: "ereader", label: "E-reader" }];
  const views: { id: CloseupView; label: string }[] = [
    { id: "edge", label: "Cover & edges" },
    { id: "spine", label: "Spine" },
  ];
  if (book.format === "special_edition" || book.format === "hardcover" || (book.sprayedEdge && book.sprayedEdge !== "none")) {
    views.push({ id: "ribbon", label: "Fore-edge" });
  }
  return views;
}

export async function renderCloseup(canvas: HTMLCanvasElement, book: CloseupBook, view: CloseupView): Promise<void> {
  const key = plateKey(book, view);
  const plateInfo = PLATES[key];
  const wantsFloral = Boolean(book.sprayedEdge && /floral|botanical|rose/.test(book.sprayedEdge) && !book.customEdgesImage);
  const [plateImage, pageImage, coverImage, spineImage, edgeImage, floralImage] = await Promise.all([
    loadImage(plateInfo.src),
    plateInfo.pages ? loadImage(plateInfo.pages) : Promise.resolve(null),
    loadCloseupCover(book),
    book.customSpineImage ? loadImage(proxied(book.customSpineImage)) : Promise.resolve(null),
    book.customEdgesImage ? loadImage(proxied(book.customEdgesImage)) : Promise.resolve(null),
    wantsFloral ? loadImage("/realistic/sprayed-floral.webp") : Promise.resolve(null),
  ]);
  if (!plateImage) return;

  const plate = imageData(plateImage);
  const width = plate.width;
  const height = plate.height;
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const coverSource = coverImage ?? await clothCover(book);
  const cover = imageData(coverSource);
  const pages = pageImage ? imageData(pageImage) : null;
  const spinePhoto = spineImage ? imageData(spineImage) : null;
  const edgePhoto = edgeImage ? imageData(edgeImage) : null;
  const floral = floralImage ? imageData(floralImage) : null;

  const lum = new Float32Array(width * height);
  for (let i = 0, p = 0; i < plate.data.length; i += 4, p += 1) {
    lum[p] = plate.data[i] * 0.3 + plate.data[i + 1] * 0.59 + plate.data[i + 2] * 0.11;
  }
  const soft = blurLum(lum, width, height);

  const out = ctx.createImageData(width, height);
  const quad = plateInfo.quad;
  const toCover = solve(quad, [[0, 0], [cover.width - 1, 0], [cover.width - 1, cover.height - 1], [0, cover.height - 1]]);
  const toUnit = solve(quad, [[0, 0], [1, 0], [1, 1], [0, 1]]);

  let coverLum = 0;
  let coverCount = 0;
  let borderR = 0;
  let borderG = 0;
  let borderB = 0;
  let borderCount = 0;
  const coverWeight = new Float32Array(width * height);

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const p = y * width + x;
      if (plate.data[p * 4 + 3] < 16) continue;
      const [u, v] = mapPoint(toUnit, x + 0.5, y + 0.5);
      const inset = Math.min(u, 1 - u, v, 1 - v);
      const weight = clamp(inset / 0.004 + 0.5, 0, 1);
      if (weight <= 0) continue;
      coverWeight[p] = weight;
      if (weight < 0.5) continue;
      coverLum += soft[p];
      coverCount += 1;
      if (u < 0.06 || u > 0.94 || v < 0.05 || v > 0.95) {
        const [sx, sy] = mapPoint(toCover, x + 0.5, y + 0.5);
        const rgb = sample(cover.data, cover.width, cover.height, sx, sy);
        borderR += rgb[0];
        borderG += rgb[1];
        borderB += rgb[2];
        borderCount += 1;
      }
    }
  }

  const coverMean = coverCount ? coverLum / coverCount : 180;
  const tint: [number, number, number] = borderCount
    ? [borderR / borderCount, borderG / borderCount, borderB / borderCount]
    : hexToRgb(book.palette[0] || "#6d6258");

  let boardLum = 0;
  let boardCount = 0;
  let pageLum = 0;
  let pageCount = 0;
  for (let p = 0; p < width * height; p += 1) {
    if (plate.data[p * 4 + 3] < 16) continue;
    const page = pages ? pages.data[p * 4] > 36 : false;
    if (page && coverWeight[p] < 0.5) {
      pageLum += lum[p];
      pageCount += 1;
    } else if (coverWeight[p] < 0.5) {
      boardLum += lum[p];
      boardCount += 1;
    }
  }
  const boardMean = boardCount ? boardLum / boardCount : 170;
  const pageMean = pageCount ? pageLum / pageCount : 210;

  const spineQuad = plateInfo.spine;
  const generatedSpine = spineQuad ? spineArt(book, tint) : null;
  const spineSource = spinePhoto ?? (generatedSpine ? imageData(generatedSpine) : null);
  const toSpine = spineQuad && spineSource
    ? solve(spineQuad, [[0, 0], [spineSource.width - 1, 0], [spineSource.width - 1, spineSource.height - 1], [0, spineSource.height - 1]])
    : null;
  const spineUnit = spineQuad ? solve(spineQuad, [[0, 0], [1, 0], [1, 1], [0, 1]]) : null;
  const ereader = key === "ereader";
  const lift = luminance(tint) < 52 ? 0.22 : 0.08;

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const p = y * width + x;
      const i = p * 4;
      const alpha = plate.data[i + 3];
      out.data[i + 3] = alpha;
      if (alpha < 8) continue;

      const grain = lum[p] - soft[p];
      const warm = plate.data[i] - plate.data[i + 2];
      const pageMask = pages ? pages.data[i] : 0;
      const page = !ereader && pageMask > 36 && coverWeight[p] < 0.5;
      const ribbon = key === "ribbon" && y > height * 0.78 && x > width * 0.58 && warm > 12 && lum[p] > 110 && lum[p] < 230 && !page;

      let r = plate.data[i];
      let g = plate.data[i + 1];
      let b = plate.data[i + 2];

      if (!ereader && !page && !ribbon && coverWeight[p] < 0.5) {
        const shade = clamp(lum[p] / Math.max(boardMean, 1), 0.35, 1.45);
        r = tint[0] * (lift + (1 - lift) * shade) + grain * 0.55;
        g = tint[1] * (lift + (1 - lift) * shade) + grain * 0.55;
        b = tint[2] * (lift + (1 - lift) * shade) + grain * 0.55;
        const highlight = clamp((lum[p] - (boardMean + 26)) / 36, 0, 1) * 0.35;
        r = r * (1 - highlight) + clamp(r + 28, 0, 255) * highlight;
        g = g * (1 - highlight) + clamp(g + 28, 0, 255) * highlight;
        b = b * (1 - highlight) + clamp(b + 28, 0, 255) * highlight;
      }

      if (page) {
        const shade = clamp(0.74 + 0.3 * (lum[p] / Math.max(pageMean, 1)), 0.68, 1.05);
        let painted: [number, number, number] | null = null;
        const [u, v] = mapPoint(toUnit, x + 0.5, y + 0.5);
        const head = v < 0.015;
        const pu = head ? clamp(u, 0, 1) : clamp((u - 1) / 0.22, 0, 1);
        const pv = head ? clamp(-v / 0.08, 0, 1) : clamp(v, 0, 1);
        if (edgePhoto) {
          painted = sample(edgePhoto.data, edgePhoto.width, edgePhoto.height, pu * (edgePhoto.width - 1), pv * (edgePhoto.height - 1));
        } else {
          painted = edgeColor(book, x, y, width, height, pu, pv, floral);
        }
        if (painted) {
          const weight = pageMask / 255;
          const pr = painted[0] * shade;
          const pg = painted[1] * shade;
          const pb = painted[2] * shade;
          r = (pr * 0.82 + plate.data[i] * 0.18 + grain * 0.62) * weight + r * (1 - weight);
          g = (pg * 0.82 + plate.data[i + 1] * 0.18 + grain * 0.62) * weight + g * (1 - weight);
          b = (pb * 0.82 + plate.data[i + 2] * 0.18 + grain * 0.62) * weight + b * (1 - weight);
        } else {
          r = plate.data[i];
          g = plate.data[i + 1];
          b = plate.data[i + 2];
        }
      }

      if (ribbon) {
        r = plate.data[i];
        g = plate.data[i + 1];
        b = plate.data[i + 2];
      }

      if (spineUnit && toSpine && spineSource && coverWeight[p] < 0.5) {
        const [su, sv] = mapPoint(spineUnit, x + 0.5, y + 0.5);
        const inset = Math.min(su, 1 - su, sv, 1 - sv);
        const weight = clamp(inset / 0.01 + 0.5, 0, 1);
        if (weight > 0) {
          const [sx, sy] = mapPoint(toSpine, x + 0.5, y + 0.5);
          const rgb = sample(spineSource.data, spineSource.width, spineSource.height, sx, sy);
          const factor = clamp(soft[p] / Math.max(boardMean, 1), 0.62, 1.18);
          r = r * (1 - weight) + (rgb[0] * factor + grain * 0.4) * weight;
          g = g * (1 - weight) + (rgb[1] * factor + grain * 0.4) * weight;
          b = b * (1 - weight) + (rgb[2] * factor + grain * 0.4) * weight;
        }
      }

      if (coverWeight[p] > 0) {
        const [sx, sy] = mapPoint(toCover, x + 0.5, y + 0.5);
        const rgb = sample(cover.data, cover.width, cover.height, sx, sy);
        const factor = clamp(soft[p] / Math.max(coverMean, 1), 0.84, 1.1);
        let ar = rgb[0] * factor + grain * 0.42;
        let ag = rgb[1] * factor + grain * 0.42;
        let ab = rgb[2] * factor + grain * 0.42;
        ar = ar * 0.96 + plate.data[i] * 0.04;
        ag = ag * 0.96 + plate.data[i + 1] * 0.04;
        ab = ab * 0.96 + plate.data[i + 2] * 0.04;
        if (ereader) {
          const grey = ar * 0.3 + ag * 0.59 + ab * 0.11;
          ar = (ar * 0.74 + grey * 0.26) * 0.97 + 6;
          ag = (ag * 0.74 + grey * 0.26) * 0.97 + 6;
          ab = (ab * 0.74 + grey * 0.26) * 0.97 + 6;
        }
        const weight = coverWeight[p];
        r = r * (1 - weight) + ar * weight;
        g = g * (1 - weight) + ag * weight;
        b = b * (1 - weight) + ab * weight;
      }

      out.data[i] = clamp(r, 0, 255);
      out.data[i + 1] = clamp(g, 0, 255);
      out.data[i + 2] = clamp(b, 0, 255);
    }
  }

  ctx.putImageData(out, 0, 0);
}

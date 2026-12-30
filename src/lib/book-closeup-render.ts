import { EDGE_COLORS } from "@/lib/flair";
import { canvasCoverSrc, closeupCoverUrl, shelfCoverUrl } from "@/lib/cover-url";
import type { CloseupView } from "@/lib/closeup-view";

export type { CloseupView };
export { closeupViews, defaultCloseupView } from "@/lib/closeup-view";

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

const PLATES: Record<string, { src: string; pages?: string; quad: Quad; spine?: Quad; paintCover?: boolean; authoredW: number }> = {
  edge: {
    src: "/realistic/closeup-edge-phone.webp",
    pages: "/realistic/closeup-edge-phone-pages.png",
    quad: [[168.6, 147.0], [650.2, 217.2], [649.6, 1043.2], [171.5, 929.8]],
    authoredW: 864,
  },
  spine: {
    src: "/realistic/closeup-spine-phone.webp",
    pages: "/realistic/closeup-spine-phone-pages.png",
    quad: [[222.1, 217.6], [709.4, 165.4], [700.5, 911.9], [225.6, 1010.6]],
    spine: [[159.7, 201.2], [215.0, 193.1], [217.0, 1025.0], [163.7, 979.6]],
    authoredW: 864,
  },
  ribbon: {
    src: "/realistic/closeup-ribbon-phone.webp",
    pages: "/realistic/closeup-ribbon-phone-pages.png",
    quad: [[167.4, 168.0], [608.3, 263.9], [577.7, 1010.5], [179.6, 859.0]],
    authoredW: 864,
  },
  foreedge: {
    src: "/realistic/closeup-foreedge.webp",
    pages: "/realistic/closeup-foreedge-pages.png",
    quad: [[176.0, 148.0], [248.0, 156.0], [228.0, 978.0], [166.0, 992.0]],
    paintCover: false,
    authoredW: 864,
  },
  paperback: {
    src: "/realistic/closeup-paperback-phone.webp",
    pages: "/realistic/closeup-paperback-phone-pages.png",
    quad: [[172.0, 158.0], [646.0, 217.0], [646.0, 1006.0], [174.0, 898.0]],
    authoredW: 864,
  },
  "paperback-spine": {
    src: "/realistic/closeup-paperback-spine-phone.webp",
    pages: "/realistic/closeup-paperback-spine-phone-pages.png",
    quad: [[222.1, 217.6], [709.4, 165.4], [700.5, 911.9], [225.6, 1010.6]],
    spine: [[159.7, 211.4], [215.0, 204.3], [217.0, 1026.0], [163.7, 979.8]],
    authoredW: 864,
  },
  ereader: {
    src: "/realistic/ereader-stand-phone.webp",
    quad: [[175, 70], [552, 74], [516, 620], [132, 600]],
    authoredW: 646,
  },
};

function scaleQuad(quad: Quad, scale: number): Quad {
  return quad.map(([x, y]) => [x * scale, y * scale]) as Quad;
}

const imageCache = new Map<string, Promise<HTMLImageElement | null>>();

type RasterImage = HTMLImageElement & { bitmap?: ImageBitmap };

function rasterSource(image: HTMLImageElement): CanvasImageSource {
  return (image as RasterImage).bitmap ?? image;
}

function makeCanvas(): HTMLCanvasElement {
  if (typeof document !== "undefined") return document.createElement("canvas");
  return new OffscreenCanvas(1, 1) as unknown as HTMLCanvasElement;
}

type PlateGeom = {
  coverWeight: Float32Array;
  coverMean: number;
  boardMean: number;
  pageMean: number;
  headMinX: number;
  headMaxX: number;
  headMinY: number;
  headMaxY: number;
  foreMinX: number;
  foreMaxX: number;
  foreMinY: number;
  foreMaxY: number;
  crop: { minX: number; minY: number; maxX: number; maxY: number } | null;
};

type DecodedPlate = {
  plate: ImageData;
  pages: ImageData | null;
  lum: Float32Array;
  soft: Float32Array;
  geom: PlateGeom;
};

const plateCache = new Map<string, Promise<DecodedPlate | null>>();

async function decodedPlate(key: string, src: string, pagesSrc?: string): Promise<DecodedPlate | null> {
  const cached = plateCache.get(key);
  if (cached) return cached;
  const pending = decodePlate(key, src, pagesSrc);
  plateCache.set(key, pending);
  return pending;
}

async function decodePlate(_key: string, src: string, pagesSrc?: string): Promise<DecodedPlate | null> {
  const [plateImage, pageImage] = await Promise.all([
    loadPlateImage(src),
    pagesSrc ? loadPlateImage(pagesSrc) : Promise.resolve(null),
  ]);
  if (!plateImage) return null;
  const plate = await imageData(plateImage, 420);
  const pages = pageImage ? await imageData(pageImage, plate.width) : null;
  const lum = new Float32Array(plate.width * plate.height);
  for (let i = 0, p = 0; i < plate.data.length; i += 4, p += 1) {
    lum[p] = plate.data[i] * 0.3 + plate.data[i + 1] * 0.59 + plate.data[i + 2] * 0.11;
    if (p > 0 && p % (plate.width * 24) === 0) await yieldToMain();
  }
  const decoded = { plate, pages, lum, soft: await blurLum(lum, plate.width, plate.height), geom: null as unknown as PlateGeom };
  decoded.geom = computePlateGeom(_key, decoded);
  return decoded;
}

function computePlateGeom(key: string, decoded: Omit<DecodedPlate, "geom">): PlateGeom {
  const plateInfo = PLATES[key];
  const { plate, pages, lum, soft } = decoded;
  const width = plate.width;
  const height = plate.height;
  const plateScale = width / plateInfo.authoredW;
  const quad = scaleQuad(plateInfo.quad, plateScale);
  const toUnit = solve(quad, [[0, 0], [1, 0], [1, 1], [0, 1]]);
  const coverWeight = new Float32Array(width * height);
  let coverLum = 0;
  let coverCount = 0;
  let minX = width;
  let minY = height;
  let maxX = 0;
  let maxY = 0;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const p = y * width + x;
      if (plate.data[p * 4 + 3] < 12) continue;
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
      if (plate.data[p * 4 + 3] < 16) continue;
      const [u, v] = mapPoint(toUnit, x + 0.5, y + 0.5);
      const inset = Math.min(u, 1 - u, v, 1 - v);
      const weight = clamp(inset / 0.004 + 0.5, 0, 1);
      if (weight <= 0) continue;
      coverWeight[p] = weight;
      if (weight < 0.5) continue;
      coverLum += soft[p];
      coverCount += 1;
    }
  }
  let boardLum = 0;
  let boardCount = 0;
  let pageLum = 0;
  let pageCount = 0;
  for (let p = 0; p < width * height; p += 1) {
    if (plate.data[p * 4 + 3] < 16) continue;
    const page = pages ? pages.data[p * 4] > 36 : false;
    if (page && (key === "foreedge" || coverWeight[p] < 0.5)) {
      pageLum += lum[p];
      pageCount += 1;
    } else if (coverWeight[p] < 0.5) {
      boardLum += lum[p];
      boardCount += 1;
    }
  }
  let clothLum = 0;
  let clothCount = 0;
  if (key === "foreedge") {
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const p = y * width + x;
        if (plate.data[p * 4 + 3] < 16) continue;
        if (pages && pages.data[p * 4] > 36) continue;
        const warm = plate.data[p * 4] - plate.data[p * 4 + 2];
        if (y > height * 0.8 && warm > 24) continue;
        clothLum += lum[p];
        clothCount += 1;
      }
    }
  }
  let headMinX = width;
  let headMaxX = 0;
  let headMinY = height;
  let headMaxY = 0;
  let foreMinX = width;
  let foreMaxX = 0;
  let foreMinY = height;
  let foreMaxY = 0;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const p = y * width + x;
      if (plate.data[p * 4 + 3] < 16) continue;
      const pageMask = pages ? pages.data[p * 4] : 0;
      const warm = plate.data[p * 4] - plate.data[p * 4 + 2];
      const photoPage = coverWeight[p] < 0.5 && lum[p] > 222 && warm > 5 && warm < 24;
      if (pageMask <= 36 && !photoPage) continue;
      if (key === "foreedge" && coverWeight[p] >= 0.5 && pageMask <= 36) continue;
      const [, v] = mapPoint(toUnit, x + 0.5, y + 0.5);
      const headBand = key === "foreedge" ? y < 188 : v < 0.035;
      if (headBand) {
        headMinX = Math.min(headMinX, x);
        headMaxX = Math.max(headMaxX, x);
        headMinY = Math.min(headMinY, y);
        headMaxY = Math.max(headMaxY, y);
      } else {
        foreMinX = Math.min(foreMinX, x);
        foreMaxX = Math.max(foreMaxX, x);
        foreMinY = Math.min(foreMinY, y);
        foreMaxY = Math.max(foreMaxY, y);
      }
    }
  }
  const pad = 8;
  const crop = maxX > minX && maxY > minY
    ? {
      minX: Math.max(0, minX - pad),
      minY: Math.max(0, minY - pad),
      maxX: Math.min(width - 1, maxX + pad),
      maxY: Math.min(height - 1, maxY + pad),
    }
    : null;
  return {
    coverWeight,
    coverMean: coverCount ? coverLum / coverCount : 180,
    boardMean: key === "foreedge" ? (clothCount ? clothLum / clothCount : 150) : (boardCount ? boardLum / boardCount : 170),
    pageMean: pageCount ? pageLum / pageCount : 210,
    headMinX,
    headMaxX,
    headMinY,
    headMaxY,
    foreMinX,
    foreMaxX,
    foreMinY,
    foreMaxY,
    crop,
  };
}

export function warmCloseupPlate(key: "edge" | "paperback"): Promise<unknown> {
  const plate = PLATES[key];
  return decodedPlate(key, plate.src, plate.pages);
}

export async function warmCloseupPaint(): Promise<void> {
  const canvas = new OffscreenCanvas(1, 1);
  await renderCloseup(canvas, {
    title: "Warm",
    authors: ["Bookdrift"],
    format: "hardcover",
    isbn13: null,
    coverUrl: "",
    customCoverImage: "",
    customSpineImage: "",
    customEdgesImage: "",
    sprayedEdge: "",
    sprayedEdgeColor: "",
    palette: ["#6d6258", "#f4efe6"],
    editionTag: "standard",
  }, "edge", "shelf");
}

export function warmCloseupPlates(): Promise<unknown> {
  return warmCloseupPlate("edge").then(() => warmCloseupPlate("paperback"));
}

function loadPlateImage(src: string): Promise<HTMLImageElement | null> {
  if (typeof createImageBitmap !== "function") return loadImage(src);
  const cached = imageCache.get(src);
  if (cached) return cached;
  const pending = fetch(src).then(async (response) => {
    if (!response.ok) return null;
    const bitmap = await createImageBitmap(await response.blob(), { resizeWidth: 420, resizeQuality: "medium" });
    return {
      bitmap,
      naturalWidth: bitmap.width,
      naturalHeight: bitmap.height,
      width: bitmap.width,
      height: bitmap.height,
    } as RasterImage;
  }).catch(() => loadImage(src));
  imageCache.set(src, pending);
  return pending;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  const cached = imageCache.get(src);
  if (cached) return cached;
  const pending = typeof Image === "undefined"
    ? fetch(src, { mode: "cors", credentials: "omit" }).then(async (response) => {
      if (!response.ok && response.type !== "opaque") return null;
      const bitmap = await createImageBitmap(await response.blob());
      const image = {
        bitmap,
        naturalWidth: bitmap.width,
        naturalHeight: bitmap.height,
        width: bitmap.width,
        height: bitmap.height,
      } as RasterImage;
      return image;
    }).catch(() => null)
    : new Promise<HTMLImageElement | null>((resolve) => {
      const image = new Image();
      image.decoding = "async";
      if (/^https?:/i.test(src)) image.crossOrigin = "anonymous";
      image.onload = () => {
        if (!image.decode) {
          resolve(image);
          return;
        }
        image.decode().then(() => resolve(image)).catch(() => resolve(image));
      };
      image.onerror = () => resolve(null);
      image.src = src;
    });
  imageCache.set(src, pending);
  return pending;
}

async function loadCoverImage(url: string, size: "shelf" | "close" = "close"): Promise<HTMLImageElement | null> {
  if (!url) return null;
  if (url.startsWith("data:") || url.startsWith("/") || url.startsWith("blob:")) return loadImage(url);
  const sized = size === "shelf" ? shelfCoverUrl(url) : closeupCoverUrl(url);
  const proxied = await loadImage(`/api/cover.webp?size=${size}&url=${encodeURIComponent(sized)}`);
  if (proxied) return proxied;
  return loadImage(canvasCoverSrc(url, size));
}

function coverStats(image: HTMLImageElement): { chroma: number; lum: number; variance: number } {
  const canvas = makeCanvas();
  canvas.width = 32;
  canvas.height = 32;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return { chroma: 40, lum: 180, variance: 800 };
  ctx.drawImage(rasterSource(image), 0, 0, 32, 32);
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
  const canvas = makeCanvas();
  canvas.width = 24;
  canvas.height = 36;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return 999;
  ctx.drawImage(rasterSource(a), 0, 0, 24, 36);
  const left = ctx.getImageData(0, 0, 24, 36).data;
  ctx.drawImage(rasterSource(b), 0, 0, 24, 36);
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

const handedCovers = new Map<string, HTMLImageElement>();

export function rememberCoverBitmap(book: CloseupBook, bitmap: ImageBitmap): void {
  const key = book.customCoverImage || book.coverUrl || book.isbn13 || book.title;
  handedCovers.set(key, {
    bitmap,
    naturalWidth: bitmap.width,
    naturalHeight: bitmap.height,
    width: bitmap.width,
    height: bitmap.height,
  } as RasterImage);
}

export async function loadCloseupCover(book: CloseupBook, quality: "shelf" | "close" = "close"): Promise<HTMLImageElement | null> {
  const handed = handedCovers.get(book.customCoverImage || book.coverUrl || book.isbn13 || book.title);
  if (handed && quality === "shelf") return handed;
  const candidates: { url: string; rejectPlaceholder: boolean }[] = [];
  if (book.customCoverImage) candidates.push({ url: book.customCoverImage, rejectPlaceholder: false });
  if (book.coverUrl) candidates.push({ url: book.coverUrl, rejectPlaceholder: true });
  if (book.isbn13) {
    const size = quality === "shelf" ? "M" : "L";
    candidates.push({ url: `https://covers.openlibrary.org/b/isbn/${book.isbn13}-${size}.jpg`, rejectPlaceholder: true });
  }

  let fallback: HTMLImageElement | null = null;
  for (const candidate of candidates) {
    const image = await loadCoverImage(candidate.url, candidate.url.startsWith("data:") || candidate.url.startsWith("/") ? "close" : quality);
    if (!image) continue;
    if (candidate.rejectPlaceholder && looksLikePlaceholder(image)) {
      fallback ??= image;
      continue;
    }
    return image;
  }
  return fallback;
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

const mappedPoint: Point = [0, 0];

function mapPoint(h: number[], x: number, y: number): Point {
  const w = h[6] * x + h[7] * y + 1;
  mappedPoint[0] = (h[0] * x + h[1] * y + h[2]) / w;
  mappedPoint[1] = (h[3] * x + h[4] * y + h[5]) / w;
  return mappedPoint;
}

function sampleCover(
  image: ImageData,
  pu: number,
  pv: number,
  faceW: number,
  faceH: number,
): [number, number, number] {
  const texAspect = image.width / Math.max(image.height, 1);
  const faceAspect = Math.max(faceW, 1) / Math.max(faceH, 1);
  let u = clamp(pu, 0, 1);
  let v = clamp(pv, 0, 1);
  if (texAspect > faceAspect) {
    const visible = faceAspect / texAspect;
    u = (1 - visible) * 0.5 + u * visible;
  } else if (texAspect < faceAspect) {
    const visible = texAspect / faceAspect;
    v = (1 - visible) * 0.42 + v * visible;
  }
  return sample(image.data, image.width, image.height, u * (image.width - 1), v * (image.height - 1));
}

const sampled: [number, number, number] = [0, 0, 0];

function sample(data: Uint8ClampedArray, width: number, height: number, x: number, y: number): [number, number, number] {
  const x0 = Math.max(0, Math.min(width - 1, Math.floor(x)));
  const y0 = Math.max(0, Math.min(height - 1, Math.floor(y)));
  const i00 = (y0 * width + x0) * 4;
  sampled[0] = data[i00];
  sampled[1] = data[i00 + 1];
  sampled[2] = data[i00 + 2];
  return sampled;
}

function yieldToMain() {
  // The close-up renderer runs in a worker. Yielding there only slows the photo.
  if (typeof document === "undefined") return Promise.resolve();
  return new Promise<void>((resolve) => {
    const channel = new MessageChannel();
    channel.port1.onmessage = () => resolve();
    channel.port2.postMessage(0);
  });
}

async function imageData(image: HTMLImageElement | HTMLCanvasElement, maxWidth?: number): Promise<ImageData> {
  await yieldToMain();
  const sourceW = "naturalWidth" in image ? image.naturalWidth : image.width;
  const sourceH = "naturalHeight" in image ? image.naturalHeight : image.height;
  const scale = maxWidth && sourceW > maxWidth ? maxWidth / sourceW : 1;
  const canvas = makeCanvas();
  canvas.width = Math.max(1, Math.round(sourceW * scale));
  canvas.height = Math.max(1, Math.round(sourceH * scale));
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Canvas unavailable");
  ctx.drawImage("naturalWidth" in image ? rasterSource(image) : image, 0, 0, canvas.width, canvas.height);
  return ctx.getImageData(0, 0, canvas.width, canvas.height);
}

async function blurLum(lum: Float32Array, width: number, height: number): Promise<Float32Array> {
  const tmp = new Float32Array(lum.length);
  const out = new Float32Array(lum.length);
  for (let y = 0; y < height; y += 1) {
    if (y > 0 && y % 24 === 0) await yieldToMain();
    for (let x = 0; x < width; x += 1) {
      const left = lum[y * width + Math.max(0, x - 1)];
      const mid = lum[y * width + x];
      const right = lum[y * width + Math.min(width - 1, x + 1)];
      tmp[y * width + x] = (left + mid + right) / 3;
    }
  }
  for (let y = 0; y < height; y += 1) {
    if (y > 0 && y % 24 === 0) await yieldToMain();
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
  const canvas = makeCanvas();
  canvas.width = 400;
  canvas.height = 600;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  const base = hexToRgb(book.palette[0] || "#2c463c");
  const linen = await loadImage("/realistic/book-linen.webp");
  if (linen) {
    ctx.drawImage(rasterSource(linen), 0, 0, canvas.width, canvas.height);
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
  ctx.strokeRect(34, 42, 332, 516);
  ctx.strokeRect(42, 50, 316, 500);
  ctx.fillStyle = "#f0d78c";
  ctx.textAlign = "center";
  ctx.font = "600 28px Georgia, serif";
  wrapText(ctx, book.title, 200, 250, 280, 34);
  ctx.font = "18px Georgia, serif";
  ctx.fillStyle = "#e7d3a1";
  wrapText(ctx, book.authors.join(", ") || "Unknown author", 200, 340, 270, 24);
  return canvas;
}

function spineArt(book: CloseupBook, tint: [number, number, number]): HTMLCanvasElement {
  const canvas = makeCanvas();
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

function marbleColor(pu: number, pv: number, stops: [number, number, number][]): [number, number, number] {
  // Keep veins broad and faint so a narrow page face stays paper, not a stretched stripe.
  const x = pu * 90;
  const y = pv * 280;
  let n = Math.sin(x * 0.07 + Math.sin(y * 0.02) * 1.4);
  n += 0.35 * Math.sin(y * 0.035 + x * 0.02);
  n += 0.12 * Math.sin(x * 0.09 - y * 0.025 + 0.8);
  const t = clamp((n + 1.4) / 2.8, 0, 1);
  const vein = clamp((t - 0.64) / 0.3, 0, 1) ** 1.35;
  return mixStops(stops, vein * 0.34);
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
  faceW: number,
  faceH: number,
): [number, number, number] | null {
  const edge = book.sprayedEdge;
  if (!edge || edge === "none") return null;
  if (edge === "custom") return hexToRgb(book.sprayedEdgeColor || "#c9a227");
  if (edge === "marble" || edge === "marbled-gold") {
    const stops: [number, number, number][] = edge === "marble"
      ? [[236, 228, 214], [222, 212, 196], [204, 194, 178], [184, 174, 160]]
      : [[236, 226, 206], [222, 198, 140], [196, 164, 88], [158, 126, 64]];
    return marbleColor(pu, pv, stops);
  }
  if (edge === "gold") {
    const shimmer = 0.5 + 0.5 * Math.sin(pv * 18 + pu * 2.2);
    const lift = 0.92 + 0.14 * shimmer;
    return [Math.min(255, 226 * lift), 184 * lift, 82 * lift];
  }
  if (floral && (edge.includes("floral") || edge.includes("botanical") || edge.includes("rose"))) {
    return sampleCover(floral, pu, pv, faceW, faceH);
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
  if (view === "ribbon" && !paperback) return "foreedge";
  return paperback ? "paperback" : "edge";
}

export async function renderCloseup(canvas: HTMLCanvasElement | OffscreenCanvas, book: CloseupBook, view: CloseupView, quality: "shelf" | "close" = "close"): Promise<void> {
  const key = plateKey(book, view);
  const plateInfo = PLATES[key];
  const wantsFloral = Boolean(book.sprayedEdge && /floral|botanical|rose/.test(book.sprayedEdge) && !book.customEdgesImage);
  const [decoded, coverImage, spineImage, edgeImage, floralImage] = await Promise.all([
    decodedPlate(key, plateInfo.src, plateInfo.pages),
    loadCloseupCover(book, quality),
    book.customSpineImage ? loadCoverImage(book.customSpineImage) : Promise.resolve(null),
    book.customEdgesImage ? loadCoverImage(book.customEdgesImage) : Promise.resolve(null),
    wantsFloral ? loadImage("/realistic/sprayed-floral.webp") : Promise.resolve(null),
  ]);
  if (!decoded) return;

  const { plate, pages, lum, soft, geom } = decoded;
  const width = plate.width;
  const height = plate.height;
  const crop = geom.crop ?? { minX: 0, minY: 0, maxX: width - 1, maxY: height - 1 };
  const originX = crop.minX;
  const originY = crop.minY;
  const outW = crop.maxX - crop.minX + 1;
  const outH = crop.maxY - crop.minY + 1;
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const coverSource = coverImage ?? await clothCover(book);
  const cover = await imageData(coverSource, 420);
  const spinePhoto = spineImage ? await imageData(spineImage) : null;
  const edgePhoto = edgeImage ? await imageData(edgeImage) : null;
  const floral = floralImage ? await imageData(floralImage) : null;

  const out = ctx.createImageData(outW, outH);
  const plateScale = width / plateInfo.authoredW;
  const quad = scaleQuad(plateInfo.quad, plateScale);
  const toCover = solve(quad, [[0, 0], [cover.width - 1, 0], [cover.width - 1, cover.height - 1], [0, cover.height - 1]]);
  const toUnit = solve(quad, [[0, 0], [1, 0], [1, 1], [0, 1]]);
  const { coverWeight, coverMean, boardMean, pageMean } = geom;

  let borderR = 0;
  let borderG = 0;
  let borderB = 0;
  let borderCount = 0;
  for (let y = 0; y < height; y += 4) {
    for (let x = 0; x < width; x += 4) {
      const p = y * width + x;
      if (coverWeight[p] < 0.5) continue;
      const [u, v] = mapPoint(toUnit, x + 0.5, y + 0.5);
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

  const tint: [number, number, number] = borderCount
    ? [borderR / borderCount, borderG / borderCount, borderB / borderCount]
    : hexToRgb(book.palette[0] || "#6d6258");

  const spineQuad = plateInfo.spine ? scaleQuad(plateInfo.spine, plateScale) : undefined;
  const generatedSpine = spineQuad ? spineArt(book, tint) : null;
  const spineSource = spinePhoto ?? (generatedSpine ? await imageData(generatedSpine) : null);
  const toSpine = spineQuad && spineSource
    ? solve(spineQuad, [[0, 0], [spineSource.width - 1, 0], [spineSource.width - 1, spineSource.height - 1], [0, spineSource.height - 1]])
    : null;
  const spineUnit = spineQuad ? solve(spineQuad, [[0, 0], [1, 0], [1, 1], [0, 1]]) : null;
  const ereader = key === "ereader";
  const paintCover = plateInfo.paintCover !== false;
  const lift = luminance(tint) < 52 ? 0.22 : 0.08;

  const { headMinX, headMaxX, headMinY, headMaxY, foreMinX, foreMaxX, foreMinY, foreMaxY } = geom;

  for (let y = originY; y < originY + outH; y += 1) {
    for (let x = originX; x < originX + outW; x += 1) {
      const p = y * width + x;
      const i = p * 4;
      const o = ((y - originY) * outW + (x - originX)) * 4;
      const alpha = plate.data[i + 3];
      out.data[o + 3] = alpha;
      if (alpha < 8) continue;

      const grain = lum[p] - soft[p];
      const warm = plate.data[i] - plate.data[i + 2];
      const pageMask = pages ? pages.data[i] : 0;
      const [pageU, pageV] = mapPoint(toUnit, x + 0.5, y + 0.5);
      const outsideCover = pageU < -0.01 || pageU > 1.01 || pageV < -0.01 || pageV > 1.02;
      const photoPage = !pages && outsideCover && coverWeight[p] < 0.5 && lum[p] > 222 && warm > 5 && warm < 24;
      const ribbon = (key === "ribbon" || key === "foreedge") && pageMask <= 36 && y > height * 0.76 && warm > 10 && lum[p] > 88 && lum[p] < 232 && (key !== "foreedge" || x < width * 0.54);
      const page = !ereader && !ribbon && (pageMask > 36 || photoPage) && (key === "foreedge" || coverWeight[p] < 0.5);
      const paperLike = key === "foreedge" && warm > 12 && lum[p] > 108 && lum[p] < 236;

      let r = plate.data[i];
      let g = plate.data[i + 1];
      let b = plate.data[i + 2];

      if (key === "foreedge" && !page) {
        // The photographed ribbon is a muted cream silk. A high warmth cutoff painted it as cloth.
        const silk = y > height * 0.76 && warm > 10 && lum[p] > 88 && lum[p] < 232;
        if (silk) {
          r = plate.data[i];
          g = plate.data[i + 1];
          b = plate.data[i + 2];
        } else {
          const clothShade = clamp(lum[p] / Math.max(boardMean, 1), 0.46, 1.26);
          r = tint[0] * clothShade * 0.92 + plate.data[i] * 0.08 + grain * 0.2;
          g = tint[1] * clothShade * 0.92 + plate.data[i + 1] * 0.08 + grain * 0.2;
          b = tint[2] * clothShade * 0.92 + plate.data[i + 2] * 0.08 + grain * 0.2;
        }
      } else if (!ereader && !page && !ribbon && !paperLike && (coverWeight[p] < 0.5 || !paintCover)) {
        const boardLum = key === "foreedge" ? soft[p] : lum[p];
        const shade = clamp(boardLum / Math.max(boardMean, 1), 0.42, 1.28);
        const boardGrain = key === "foreedge" ? grain * 0.18 : grain * 0.55;
        r = tint[0] * (lift + (1 - lift) * shade) + boardGrain;
        g = tint[1] * (lift + (1 - lift) * shade) + boardGrain;
        b = tint[2] * (lift + (1 - lift) * shade) + boardGrain;
        const highlight = clamp((boardLum - (boardMean + 26)) / 36, 0, 1) * (key === "foreedge" ? 0.16 : 0.35);
        r = r * (1 - highlight) + clamp(r + 28, 0, 255) * highlight;
        g = g * (1 - highlight) + clamp(g + 28, 0, 255) * highlight;
        b = b * (1 - highlight) + clamp(b + 28, 0, 255) * highlight;
      }

      if (page) {
        const head = key === "foreedge" ? y < 188 : pageV < 0.035;
        const pu = head
          ? clamp((x - headMinX) / Math.max(1, headMaxX - headMinX), 0, 1)
          : clamp((x - foreMinX) / Math.max(1, foreMaxX - foreMinX), 0, 1);
        const pv = head
          ? clamp((y - headMinY) / Math.max(1, headMaxY - headMinY), 0, 1)
          : clamp((y - foreMinY) / Math.max(1, foreMaxY - foreMinY), 0, 1);
        const faceW = head ? Math.max(1, headMaxX - headMinX) : Math.max(1, foreMaxX - foreMinX);
        const faceH = head ? Math.max(1, headMaxY - headMinY) : Math.max(1, foreMaxY - foreMinY);
        const rawLine = lum[p] / Math.max(soft[p], 1);
        const line = clamp(1 + (rawLine - 1) * 1.35, 0.68, 1.32);
        const shade = clamp(lum[p] / Math.max(pageMean, 1), 0.62, 1.28);
        const weight = pageMask > 36 ? pageMask / 255 : 0.96;
        let painted: [number, number, number] | null = null;
        if (edgePhoto) {
          painted = head
            ? sampleCover(edgePhoto, pv, pu, faceH, faceW)
            : sampleCover(edgePhoto, pu, pv, faceW, faceH);
        } else if (book.sprayedEdge === "gold" || book.sprayedEdge === "emerald" || book.sprayedEdge === "marbled-gold") {
          // Color the photographed page block. A stretched gilt photo brought its own seams with it.
          const ridge = clamp(lum[p] / Math.max(pageMean, 1), 0.5, 1.32);
          const lineLift = clamp(1 + (lum[p] - soft[p]) / 26, 0.8, 1.26);
          let base: [number, number, number] = book.sprayedEdge === "emerald" ? [42, 132, 82] : [224, 178, 70];
          if (book.sprayedEdge === "marbled-gold") {
            const vein = marbleColor(pu, pv, [[232, 210, 146], [206, 168, 78], [164, 126, 52], [118, 90, 40]]);
            base = [base[0] * 0.8 + vein[0] * 0.2, base[1] * 0.8 + vein[1] * 0.2, base[2] * 0.8 + vein[2] * 0.2];
          }
          painted = [base[0] * ridge * lineLift, base[1] * ridge * lineLift, base[2] * ridge * lineLift];
        } else if (floral && /floral|botanical|rose/.test(book.sprayedEdge)) {
          // Sample a tall slice so a narrow fore-edge keeps the motif, then let photographed page lines show through.
          const motif = head
            ? sampleCover(floral, 0.28 + pv * 0.44, pu, faceH, faceW)
            : sampleCover(floral, 0.28 + pu * 0.44, pv, faceW, faceH);
          const paper = clamp(lum[p] / Math.max(pageMean, 1), 0.58, 1.24);
          painted = [motif[0] * paper, motif[1] * paper, motif[2] * paper];
        } else {
          painted = edgeColor(book, x, y, width, height, pu, pv, floral, faceW, faceH);
        }
        if (!painted) {
          // Plain edges keep the photographed cream paper and its page lines.
          r = plate.data[i];
          g = plate.data[i + 1];
          b = plate.data[i + 2];
        } else if (book.sprayedEdge === "marble") {
          // Marble stays a faint vein over the photo so a narrow edge cannot smear into stripes.
          r = (plate.data[i] * 0.84 + painted[0] * shade * 0.16) * weight + r * (1 - weight);
          g = (plate.data[i + 1] * 0.84 + painted[1] * shade * 0.16) * weight + g * (1 - weight);
          b = (plate.data[i + 2] * 0.84 + painted[2] * shade * 0.16) * weight + b * (1 - weight);
        } else if (book.sprayedEdge === "gold" || book.sprayedEdge === "marbled-gold" || book.sprayedEdge === "emerald") {
          // Photographed gilt grain, lit by the plate's own page ridges and a directional sheen.
          const ridge = clamp(lum[p] / Math.max(pageMean, 1), 0.48, 1.38);
          const axis = head ? pv : pu;
          const sheen = Math.max(0, 1 - Math.abs(axis - 0.28) / 0.36) ** 0.95;
          const glint = Math.max(0, 1 - Math.abs(axis - 0.56) / 0.045) ** 2;
          const spark = clamp((lum[p] - soft[p] - 0.8) / 7, 0, 1);
          const spec = sheen * 52 + glint * 28 + spark * 22;
          const pr = Math.min(255, painted[0] * ridge * 0.92 + spec);
          const pg = Math.min(255, painted[1] * ridge * 0.9 + spec * 0.78);
          const pb = Math.min(255, painted[2] * ridge * 0.82 + spec * 0.28);
          r = pr * weight + r * (1 - weight);
          g = pg * weight + g * (1 - weight);
          b = pb * weight + b * (1 - weight);
        } else {
          // Solid and patterned sprays keep the photographed page lines.
          const pr = painted[0] * shade * line;
          const pg = painted[1] * shade * line;
          const pb = painted[2] * shade * line;
          r = pr * weight + r * (1 - weight);
          g = pg * weight + g * (1 - weight);
          b = pb * weight + b * (1 - weight);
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

      if (paintCover && coverWeight[p] > 0 && !page) {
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

      out.data[o] = clamp(r, 0, 255);
      out.data[o + 1] = clamp(g, 0, 255);
      out.data[o + 2] = clamp(b, 0, 255);
    }
  }

  ctx.putImageData(out, 0, 0);
}

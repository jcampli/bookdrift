import {
  BarcodeFormat,
  BinaryBitmap,
  DecodeHintType,
  HybridBinarizer,
  MultiFormatReader,
  RGBLuminanceSource,
} from "@zxing/library";

export type BarcodeRaster = {
  data: Uint8ClampedArray | Uint8Array;
  width: number;
  height: number;
};

const FORMATS = [
  BarcodeFormat.EAN_13,
  BarcodeFormat.EAN_8,
  BarcodeFormat.UPC_A,
  BarcodeFormat.UPC_E,
  BarcodeFormat.CODE_128,
];

function hints(harder: boolean): Map<DecodeHintType, unknown> {
  const map = new Map<DecodeHintType, unknown>();
  map.set(DecodeHintType.POSSIBLE_FORMATS, FORMATS);
  if (harder) map.set(DecodeHintType.TRY_HARDER, true);
  return map;
}

function luminanceFromRgba(data: Uint8ClampedArray | Uint8Array, width: number, height: number): Uint8ClampedArray {
  const luminances = new Uint8ClampedArray(width * height);
  for (let i = 0, p = 0; i < luminances.length; i += 1, p += 4) {
    const r = data[p] ?? 0;
    const g = data[p + 1] ?? 0;
    const b = data[p + 2] ?? 0;
    luminances[i] = (r + g * 2 + b) / 4;
  }
  return luminances;
}

function decodeLuminance(luminances: Uint8ClampedArray, width: number, height: number, harder: boolean): string | null {
  if (width < 16 || height < 8) return null;
  try {
    const reader = new MultiFormatReader();
    const source = new RGBLuminanceSource(luminances, width, height);
    const bitmap = new BinaryBitmap(new HybridBinarizer(source));
    const result = reader.decode(bitmap, hints(harder));
    return normalizeBarcode(result.getText());
  } catch {
    return null;
  }
}

export function normalizeBarcode(raw: string): string | null {
  const digits = raw.replace(/[^0-9Xx]/g, "").toUpperCase();
  if (!digits) return null;
  if (digits.length >= 13 && (digits.startsWith("978") || digits.startsWith("979"))) return digits.slice(0, 13);
  if (digits.length === 13 || digits.length === 12 || digits.length === 10 || digits.length === 8) return digits;
  if (digits.length > 13) return digits.slice(0, 13);
  return digits;
}

function rotateRaster(raster: BarcodeRaster, turns: number): BarcodeRaster {
  const steps = ((turns % 4) + 4) % 4;
  if (steps === 0) return raster;
  const { width, height, data } = raster;
  const nextWidth = steps % 2 === 0 ? width : height;
  const nextHeight = steps % 2 === 0 ? height : width;
  const next = new Uint8ClampedArray(nextWidth * nextHeight * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const src = (y * width + x) * 4;
      let nx = x;
      let ny = y;
      if (steps === 1) {
        nx = height - 1 - y;
        ny = x;
      } else if (steps === 2) {
        nx = width - 1 - x;
        ny = height - 1 - y;
      } else {
        nx = y;
        ny = width - 1 - x;
      }
      const dest = (ny * nextWidth + nx) * 4;
      next[dest] = data[src] ?? 0;
      next[dest + 1] = data[src + 1] ?? 0;
      next[dest + 2] = data[src + 2] ?? 0;
      next[dest + 3] = data[src + 3] ?? 255;
    }
  }
  return { data: next, width: nextWidth, height: nextHeight };
}

function scaleRaster(raster: BarcodeRaster, maxSide: number): BarcodeRaster {
  const longest = Math.max(raster.width, raster.height);
  if (longest <= maxSide) return raster;
  const scale = maxSide / longest;
  const width = Math.max(1, Math.round(raster.width * scale));
  const height = Math.max(1, Math.round(raster.height * scale));
  const next = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    const srcY = Math.min(raster.height - 1, Math.floor(y / scale));
    for (let x = 0; x < width; x += 1) {
      const srcX = Math.min(raster.width - 1, Math.floor(x / scale));
      const src = (srcY * raster.width + srcX) * 4;
      const dest = (y * width + x) * 4;
      next[dest] = raster.data[src] ?? 0;
      next[dest + 1] = raster.data[src + 1] ?? 0;
      next[dest + 2] = raster.data[src + 2] ?? 0;
      next[dest + 3] = raster.data[src + 3] ?? 255;
    }
  }
  return { data: next, width, height };
}

function contrastRaster(raster: BarcodeRaster): BarcodeRaster {
  let min = 255;
  let max = 0;
  for (let i = 0; i < raster.data.length; i += 4) {
    const y = ((raster.data[i] ?? 0) + (raster.data[i + 1] ?? 0) * 2 + (raster.data[i + 2] ?? 0)) / 4;
    if (y < min) min = y;
    if (y > max) max = y;
  }
  const span = Math.max(1, max - min);
  const next = new Uint8ClampedArray(raster.data.length);
  for (let i = 0; i < raster.data.length; i += 4) {
    for (let c = 0; c < 3; c += 1) {
      next[i + c] = Math.round((((raster.data[i + c] ?? 0) - min) * 255) / span);
    }
    next[i + 3] = raster.data[i + 3] ?? 255;
  }
  return { data: next, width: raster.width, height: raster.height };
}

function invertRaster(raster: BarcodeRaster): BarcodeRaster {
  const next = new Uint8ClampedArray(raster.data.length);
  for (let i = 0; i < raster.data.length; i += 4) {
    next[i] = 255 - (raster.data[i] ?? 0);
    next[i + 1] = 255 - (raster.data[i + 1] ?? 0);
    next[i + 2] = 255 - (raster.data[i + 2] ?? 0);
    next[i + 3] = raster.data[i + 3] ?? 255;
  }
  return { data: next, width: raster.width, height: raster.height };
}

function decodeRaster(raster: BarcodeRaster, harder: boolean): string | null {
  return decodeLuminance(luminanceFromRgba(raster.data, raster.width, raster.height), raster.width, raster.height, harder);
}

function decodeWithRotations(raster: BarcodeRaster, harder: boolean): string | null {
  for (const turns of [0, 1, 3, 2]) {
    const found = decodeRaster(turns === 0 ? raster : rotateRaster(raster, turns), harder);
    if (found) return found;
  }
  return null;
}

/** Core decoder used by photo upload, library picks, live frames, and the shutter snap. */
export function decodeBarcodeFromRgba(
  data: Uint8ClampedArray | Uint8Array,
  width: number,
  height: number,
  thorough = true,
): string | null {
  const original: BarcodeRaster = { data, width, height };
  const quick = decodeWithRotations(scaleRaster(original, thorough ? 1280 : 720), thorough);
  if (quick || !thorough) return quick;

  const variants = [
    scaleRaster(original, 800),
    scaleRaster(original, 480),
    contrastRaster(scaleRaster(original, 960)),
    invertRaster(scaleRaster(original, 960)),
  ];
  for (const variant of variants) {
    const found = decodeWithRotations(variant, true);
    if (found) return found;
  }
  return null;
}

async function rasterFromBlob(blob: Blob): Promise<BarcodeRaster> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(blob, { imageOrientation: "from-image" });
      const canvas = document.createElement("canvas");
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) throw new Error("Could not read that photo.");
      ctx.drawImage(bitmap, 0, 0);
      bitmap.close();
      const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
      return { data: image.data, width: image.width, height: image.height };
    } catch {
      // Fall through to an HTML image element for older Safari builds.
    }
  }

  const url = URL.createObjectURL(blob);
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error("Could not read that photo."));
      element.src = url;
    });
    const canvas = document.createElement("canvas");
    canvas.width = image.naturalWidth || image.width;
    canvas.height = image.naturalHeight || image.height;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) throw new Error("Could not read that photo.");
    ctx.drawImage(image, 0, 0);
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
    return { data: pixels.data, width: pixels.width, height: pixels.height };
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Photo-upload path: rasterize the chosen image, then run the shared decoder. */
export async function decodeBarcodeFromPhoto(blob: Blob): Promise<string | null> {
  const raster = await rasterFromBlob(blob);
  return decodeBarcodeFromRgba(raster.data, raster.width, raster.height, true);
}

export function rasterFromVideo(video: HTMLVideoElement, maxSide = 1280): BarcodeRaster | null {
  const width = video.videoWidth;
  const height = video.videoHeight;
  if (!width || !height) return null;
  const scale = Math.min(1, maxSide / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
  return { data: image.data, width: image.width, height: image.height };
}

export function decodeBarcodeFromVideo(video: HTMLVideoElement, thorough = false): string | null {
  const raster = rasterFromVideo(video, thorough ? 1600 : 720);
  if (!raster) return null;
  return decodeBarcodeFromRgba(raster.data, raster.width, raster.height, thorough);
}

import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { decodeBarcodeFromRgba, normalizeBarcode } from "../src/lib/barcode-decode";

const ISBN13 = "9781635575637";

const L = [
  "0001101", "0011001", "0010011", "0111101", "0100011",
  "0110001", "0101111", "0111011", "0110111", "0001011",
];
const G = [
  "0100111", "0110011", "0011011", "0100001", "0011101",
  "0111001", "0000101", "0010001", "0001001", "0010111",
];
const R = [
  "1110010", "1100110", "1101100", "1000010", "1011100",
  "1001110", "1010000", "1000100", "1001000", "1110100",
];
const PARITY = [
  "LLLLLL", "LLGLGG", "LLGGLG", "LLGGGL", "LGLLGG",
  "LGGLLG", "LGGGLL", "LGLGLG", "LGLGGL", "LGGLGL",
];

function ean13Modules(isbn: string): string {
  const digits = isbn.split("").map(Number);
  const parity = PARITY[digits[0] ?? 0] ?? "LLLLLL";
  let bits = "101";
  for (let i = 1; i <= 6; i += 1) {
    const digit = digits[i] ?? 0;
    bits += (parity[i - 1] === "G" ? G : L)[digit];
  }
  bits += "01010";
  for (let i = 7; i <= 12; i += 1) bits += R[digits[i] ?? 0];
  bits += "101";
  return bits;
}

function renderBarcode(isbn: string, moduleWidth = 3, height = 140, quiet = 12): { rgba: Buffer; width: number; height: number } {
  const bits = ean13Modules(isbn);
  const width = (bits.length + quiet * 2) * moduleWidth;
  const rgba = Buffer.alloc(width * height * 4, 255);
  for (let y = 16; y < height - 16; y += 1) {
    for (let i = 0; i < bits.length; i += 1) {
      if (bits[i] !== "1") continue;
      for (let x = 0; x < moduleWidth; x += 1) {
        const px = (quiet + i) * moduleWidth + x;
        const offset = (y * width + px) * 4;
        rgba[offset] = 0;
        rgba[offset + 1] = 0;
        rgba[offset + 2] = 0;
        rgba[offset + 3] = 255;
      }
    }
  }
  return { rgba, width, height };
}

async function decodeImage(file: Buffer): Promise<string | null> {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return decodeBarcodeFromRgba(data, info.width, info.height, true);
}

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

async function main() {
  const outDir = path.join("/tmp", "bookdrift-isbn-barcode");
  await mkdir(outDir, { recursive: true });

  const rendered = renderBarcode(ISBN13);
  const png = await sharp(rendered.rgba, { raw: { width: rendered.width, height: rendered.height, channels: 4 } }).png().toBuffer();
  const jpeg = await sharp(png).jpeg({ quality: 82 }).toBuffer();
  const rotated = await sharp(png).rotate(90).png().toBuffer();
  await writeFile(path.join(outDir, "isbn13.png"), png);
  await writeFile(path.join(outDir, "isbn13.jpg"), jpeg);
  await writeFile(path.join(outDir, "isbn13-rotated.png"), rotated);

  const pngCode = await decodeImage(png);
  const jpegCode = await decodeImage(jpeg);
  const rotatedCode = await decodeImage(rotated);

  assert(pngCode === ISBN13, `PNG decode failed: ${pngCode}`);
  assert(jpegCode === ISBN13, `JPEG decode failed: ${jpegCode}`);
  assert(rotatedCode === ISBN13, `Rotated decode failed: ${rotatedCode}`);
  assert(normalizeBarcode("978-1-63557-563-7") === ISBN13, "normalizeBarcode should keep ISBN-13 digits");

  const base = process.env.BASE_URL;
  let lookupTitle = "";
  if (base) {
    const stamp = Date.now().toString(36);
    const signup = await fetch(`${base}/api/auth/signup`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: base, "sec-fetch-site": "same-origin" },
      body: JSON.stringify({
        email: `isbn${stamp}@bookdrift.test`,
        username: `isbn${stamp}`.slice(0, 20),
        password: "password12",
        displayName: "ISBN Reader",
        acceptedTerms: true,
      }),
    });
    assert(signup.ok, `signup failed: ${signup.status}`);
    const cookie = (signup.headers.getSetCookie?.() ?? []).map((item) => item.split(";")[0]).join("; ");
    const lookup = await fetch(`${base}/api/isbn?isbn=${encodeURIComponent(pngCode)}`, {
      headers: { cookie, origin: base, "sec-fetch-site": "same-origin" },
    });
    const body = await lookup.json() as { hit?: { title?: string; isbn13?: string | null }; error?: string };
    assert(lookup.ok, `ISBN lookup failed: ${lookup.status} ${body.error ?? ""}`);
    assert(body.hit?.title, "ISBN lookup returned no title");
    lookupTitle = body.hit.title;
  }

  console.log(JSON.stringify({
    ok: true,
    isbn: ISBN13,
    png: pngCode,
    jpeg: jpegCode,
    rotated: rotatedCode,
    lookupTitle: lookupTitle || null,
    files: outDir,
  }, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

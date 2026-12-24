export type CopyPhotoKind = "spine" | "edges" | "cover";

export async function compressBookPhoto(file: File, kind: CopyPhotoKind): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const maxWidth = kind === "cover" ? 480 : 240;
  const maxHeight = 720;
  const scale = Math.min(1, maxWidth / bitmap.width, maxHeight / bitmap.height);
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Could not prepare that photo.");
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const encode = (type: string, quality: number) => canvas.toDataURL(type, quality);
  let type = "image/webp";
  let quality = 0.82;
  let data = encode(type, quality);
  if (!data.startsWith("data:image/webp")) {
    type = "image/jpeg";
    data = encode(type, quality);
  }
  while (data.length > 110_000 && quality > 0.42) {
    quality -= 0.08;
    data = encode(type, quality);
  }
  return data;
}

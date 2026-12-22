export const SHELF_SHAPES = [
  { id: "classic", name: "Classic Bookcase" },
  { id: "arched", name: "Arched Alcove" },
  { id: "cube", name: "Modern Cube" },
  { id: "ladder", name: "Leaning Ladder" },
  { id: "floating", name: "Floating Shelves" },
] as const;

export type ShelfShape = (typeof SHELF_SHAPES)[number]["id"];

export type ShelfSurfaceId = "top" | "row0" | "row1" | "ledge";

export type ShelfGeometry = {
  shape: ShelfShape;
  top: number;
  row0: number;
  row1: number;
  ledge: number;
  hangY: number;
  caseTop: number;
  caseBottom: number;
};

const SHAPES = new Set<string>(SHELF_SHAPES.map((item) => item.id));

export function isShelfShape(value: string): value is ShelfShape {
  return SHAPES.has(value);
}

export function shelfShape(value: string | undefined | null): ShelfShape {
  return value && isShelfShape(value) ? value : "classic";
}

export function shelfGeometry(shape: string | undefined | null): ShelfGeometry {
  const id = shelfShape(shape);
  if (id === "arched") {
    return { shape: id, top: 188, row0: 312, row1: 424, ledge: 538, hangY: 198, caseTop: 118, caseBottom: 550 };
  }
  if (id === "cube") {
    return { shape: id, top: 168, row0: 292, row1: 410, ledge: 538, hangY: 186, caseTop: 154, caseBottom: 550 };
  }
  if (id === "ladder") {
    return { shape: id, top: 176, row0: 286, row1: 408, ledge: 538, hangY: 168, caseTop: 150, caseBottom: 552 };
  }
  if (id === "floating") {
    return { shape: id, top: 176, row0: 298, row1: 414, ledge: 538, hangY: 190, caseTop: 168, caseBottom: 550 };
  }
  return { shape: "classic", top: 166, row0: 298, row1: 414, ledge: 538, hangY: 190, caseTop: 154, caseBottom: 550 };
}

export function shelfSurfaces(shape: string | undefined | null): { id: ShelfSurfaceId; y: number }[] {
  const geom = shelfGeometry(shape);
  return [
    { id: "top", y: geom.top },
    { id: "row0", y: geom.row0 },
    { id: "row1", y: geom.row1 },
    { id: "ledge", y: geom.ledge },
  ];
}

export function shelfBaseY(shape: string | undefined | null, kind: string, rowIndex: number): number {
  const geom = shelfGeometry(shape);
  if (kind === "ledge") return geom.ledge;
  return rowIndex === 0 ? geom.row0 : geom.row1;
}

export function rowSlotX(shape: string | undefined | null, rowIndex: number, slot: number): number {
  const id = shelfShape(shape);
  if (id === "ladder") {
    if (rowIndex === 0) return 84 + slot * 28;
    return 52 + slot * 36;
  }
  if (id === "cube") {
    if (slot < 3) return 24 + slot * 36;
    return 158 + (slot - 3) * 42;
  }
  if (id === "arched") return 34 + slot * 40;
  if (id === "floating") return 24 + slot * 43;
  return 22 + slot * 44;
}

export function ledgeSlotX(shape: string | undefined | null, slot: number): number {
  const id = shelfShape(shape);
  if (id === "ladder") return 48 + slot * 74;
  if (id === "cube") return 42 + slot * 82;
  if (id === "arched") return 46 + slot * 76;
  if (id === "floating") return 40 + slot * 80;
  return 42 + slot * 82;
}

export function rowSlotWidth(shape: string | undefined | null, rowIndex = 0): number {
  const id = shelfShape(shape);
  if (id === "ladder") return rowIndex === 0 ? 26 : 32;
  if (id === "arched") return 36;
  if (id === "cube") return 34;
  return 40;
}

export function ledgeSlotWidth(shape: string | undefined | null): number {
  return shelfShape(shape) === "ladder" ? 70 : 78;
}

export function shelfSnapSlots(shape: string | undefined | null): number[] {
  const id = shelfShape(shape);
  if (id === "ladder") return [70, 104, 138, 172, 206, 240, 274, 308];
  if (id === "cube") return [41, 77, 113, 175, 217, 259, 301, 343];
  if (id === "arched") return [52, 92, 132, 172, 212, 252, 292, 332];
  return [42, 86, 130, 174, 218, 262, 306, 350];
}

export function shelfXBounds(shape: string | undefined | null, y: number): { min: number; max: number } {
  if (shelfShape(shape) !== "ladder") return { min: 24, max: 360 };
  const t = Math.min(1, Math.max(0, (y - 160) / 390));
  return { min: 78 - t * 50, max: 312 + t * 50 };
}

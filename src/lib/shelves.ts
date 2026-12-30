import { asInt, newId, nowIso, parseJson, query, queryOne } from "./db";
import { refreshUnlocks } from "./milestones";
import { ownedPackItems, assertCanAddRoom } from "./billing-state";
import { packIdForItem } from "./decor-packs";
import { ARTS, RUGS, templateById, TRINKETS, WINDOWS } from "./rooms";
import { sanitizeDecorLayout, type DecorLayout } from "./decor-layout";
import { isEreaderCase, sanitizeEreaderStickers } from "./ereader";
import { isShelfShape, shelfShape } from "./shelf-geometry";
import { isDisplayMode, type DisplayMode } from "./flair";
import { planShelfInsert } from "./shelf-insert";

export type ShelfView = {
  id: string;
  name: string;
  kind: string;
  slotCount: number;
  sortOrder: number;
};

export type RoomView = {
  id: string;
  name: string;
  templateId: string;
  wall: string;
  windowView: string;
  lighting: string;
  shelfStyle: string;
  shelfShape: string;
  rug: string;
  lamp: string;
  plants: string;
  art: string;
  gallery: { id: string; art: string; photo?: string }[];
  fairyLights: boolean;
  trinkets: string[];
  decorLayout: DecorLayout;
  ereaderCase: string;
  ereaderStickers: string[];
  shelves: ShelfView[];
};

const WINDOW_IDS = new Set(WINDOWS.map((item) => item.id));
const RUG_IDS = new Set(RUGS.map((item) => item.id));
const ART_IDS = new Set(ARTS.map((item) => item.id).filter((id) => id !== "none"));
const TRINKET_IDS = new Set(TRINKETS.map((item) => item.id));

function packItemAllowed(itemId: string, owned: Set<string>): boolean {
  return !packIdForItem(itemId) || owned.has(itemId);
}

export function sanitizeGallery(value: unknown, fallbackArt = "none"): { id: string; art: string; photo?: string }[] {
  const raw = Array.isArray(value) ? value : [];
  const frames: { id: string; art: string; photo?: string }[] = [];
  for (const item of raw.slice(0, 4)) {
    if (!item || typeof item !== "object") continue;
    const record = item as Record<string, unknown>;
    const art = typeof record.art === "string" ? record.art.slice(0, 40) : "";
    const photo = typeof record.photo === "string" && record.photo.startsWith("data:image/") && record.photo.length < 180000 ? record.photo : undefined;
    if (!photo && (!art || art === "none" || !ART_IDS.has(art))) continue;
    const id = frames.length === 0 ? "art" : `frame-${frames.length + 1}`;
    frames.push({ id, art: photo ? "photo" : art, ...(photo ? { photo } : {}) });
  }
  if (!frames.length && fallbackArt && fallbackArt !== "none") frames.push({ id: "art", art: fallbackArt });
  return frames;
}

export async function createRoomFromTemplate(userId: string, name: string, templateId: string): Promise<string> {
  await assertCanAddRoom(userId);
  const template = templateById(templateId);
  const roomId = newId();
  const count = await queryOne<{ n: number }>("SELECT COUNT(*) AS n FROM rooms WHERE user_id = ?", [userId]);
  await query(
    `INSERT INTO rooms (id, user_id, name, template_id, wall, window_view, lighting, shelf_style, rug, lamp, plants, art, trinkets, sort_order, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      roomId,
      userId,
      name.slice(0, 40),
      template.id,
      template.wall,
      template.windowView,
      template.lighting,
      template.shelfStyle,
      template.rug,
      template.lamp,
      template.plants,
      template.art,
      JSON.stringify(template.trinkets ?? []),
      asInt(count?.n),
      nowIso(),
    ],
  );
  const shelves = [
    { name: "Display ledge", kind: "ledge", slots: 4 },
    { name: "Upper row", kind: "row", slots: 8 },
    { name: "Lower row", kind: "row", slots: 8 },
  ];
  for (const [index, shelf] of shelves.entries()) {
    await query(
      "INSERT INTO shelves (id, room_id, name, kind, slot_count, sort_order) VALUES (?, ?, ?, ?, ?, ?)",
      [newId(), roomId, shelf.name, shelf.kind, shelf.slots, index],
    );
  }
  return roomId;
}

export async function listRooms(userId: string): Promise<RoomView[]> {
  const rooms = await query<{
    id: string;
    name: string;
    template_id: string;
    wall: string;
    window_view: string;
    lighting: string;
    shelf_style: string;
    shelf_shape?: string;
    rug: string;
    lamp: string;
    plants: string;
    art: string;
    gallery?: string;
    fairy_lights?: number;
    trinkets: string;
    decor_layout?: string;
    ereader_case?: string;
    ereader_stickers?: string;
  }>("SELECT * FROM rooms WHERE user_id = ? ORDER BY sort_order, created_at", [userId]);

  const result: RoomView[] = [];
  for (const room of rooms) {
    const shelves = await query<{ id: string; name: string; kind: string; slot_count: number; sort_order: number }>(
      "SELECT id, name, kind, slot_count, sort_order FROM shelves WHERE room_id = ? ORDER BY sort_order",
      [room.id],
    );
    result.push({
      id: room.id,
      name: room.name,
      templateId: room.template_id,
      wall: room.wall,
      windowView: room.window_view,
      lighting: room.lighting,
      shelfStyle: room.shelf_style,
      shelfShape: shelfShape(room.shelf_shape),
      rug: room.rug,
      lamp: room.lamp,
      plants: room.plants,
      art: room.art,
      gallery: sanitizeGallery(parseJson<unknown>(room.gallery ?? "[]", []), room.art),
      fairyLights: asInt(room.fairy_lights) === 1,
      trinkets: parseJson<string[]>(room.trinkets, []),
      decorLayout: sanitizeDecorLayout(parseJson<unknown>(room.decor_layout ?? "{}", {})),
      ereaderCase: isEreaderCase(room.ereader_case ?? "") ? room.ereader_case ?? "black" : "black",
      ereaderStickers: sanitizeEreaderStickers(parseJson<unknown>(room.ereader_stickers ?? "[]", [])),
      shelves: shelves.map((shelf) => ({
        id: shelf.id,
        name: shelf.name,
        kind: shelf.kind,
        slotCount: asInt(shelf.slot_count),
        sortOrder: asInt(shelf.sort_order),
      })),
    });
  }
  return result;
}

export async function updateRoom(userId: string, roomId: string, patch: Record<string, unknown>): Promise<void> {
  const room = await queryOne<{ id: string }>("SELECT id FROM rooms WHERE id = ? AND user_id = ?", [roomId, userId]);
  if (!room) {
    const error = new Error("Room not found");
    (error as Error & { status: number }).status = 404;
    throw error;
  }
  const fields: Record<string, string> = {
    name: "name",
    wall: "wall",
    windowView: "window_view",
    lighting: "lighting",
    shelfStyle: "shelf_style",
    shelfShape: "shelf_shape",
    rug: "rug",
    lamp: "lamp",
    plants: "plants",
    art: "art",
    templateId: "template_id",
  };
  const packItems = await ownedPackItems(userId);
  for (const [key, column] of Object.entries(fields)) {
    const value = patch[key];
    if (typeof value === "string") {
      if (key === "shelfShape" && !isShelfShape(value)) continue;
      if (key === "windowView" && !WINDOW_IDS.has(value)) continue;
      if (key === "rug" && !RUG_IDS.has(value)) continue;
      if (key === "art" && value !== "none" && !ART_IDS.has(value)) continue;
      if ((key === "windowView" || key === "rug" || key === "art") && !packItemAllowed(value, packItems)) continue;
      await query(`UPDATE rooms SET ${column} = ? WHERE id = ? AND user_id = ?`, [value.slice(0, 40), roomId, userId]);
    }
  }
  if (Array.isArray(patch.trinkets)) {
    const unlocked = await query<{ trinket_id: string }>("SELECT trinket_id FROM unlocks WHERE user_id = ?", [userId]);
    const allowed = new Set([...TRINKETS.filter((item) => item.core).map((item) => item.id), ...unlocked.map((item) => item.trinket_id), ...packItems]);
    const next = patch.trinkets.filter((id) => typeof id === "string" && TRINKET_IDS.has(id) && allowed.has(id)).slice(0, 48);
    await query("UPDATE rooms SET trinkets = ? WHERE id = ? AND user_id = ?", [JSON.stringify(next), roomId, userId]);
  }
  if ("decorLayout" in patch) {
    const layout = sanitizeDecorLayout(patch.decorLayout);
    await query("UPDATE rooms SET decor_layout = ? WHERE id = ? AND user_id = ?", [JSON.stringify(layout), roomId, userId]);
  }
  if ("fairyLights" in patch) {
    await query("UPDATE rooms SET fairy_lights = ? WHERE id = ? AND user_id = ?", [patch.fairyLights ? 1 : 0, roomId, userId]);
  }
  if (typeof patch.ereaderCase === "string" && isEreaderCase(patch.ereaderCase)) {
    await query("UPDATE rooms SET ereader_case = ? WHERE id = ? AND user_id = ?", [patch.ereaderCase, roomId, userId]);
  }
  if ("ereaderStickers" in patch) {
    await query("UPDATE rooms SET ereader_stickers = ? WHERE id = ? AND user_id = ?", [JSON.stringify(sanitizeEreaderStickers(patch.ereaderStickers)), roomId, userId]);
  }
  if ("gallery" in patch) {
    const gallery = sanitizeGallery(patch.gallery).filter((frame) => frame.art === "photo" || packItemAllowed(frame.art, packItems));
    await query("UPDATE rooms SET gallery = ?, art = ? WHERE id = ? AND user_id = ?", [JSON.stringify(gallery), gallery[0]?.art === "photo" ? "botanical" : gallery[0]?.art ?? "none", roomId, userId]);
  }
}

export async function placeBook(userId: string, itemId: string, shelfId: string, slotIndex: number, faceOut: boolean, displayMode?: DisplayMode): Promise<void> {
  const item = await queryOne<{ id: string; owned: number; loved: number }>(
    "SELECT id, owned, loved FROM library_items WHERE id = ? AND user_id = ?",
    [itemId, userId],
  );
  const shelf = await queryOne<{ id: string; slot_count: number; kind: string; room_id: string }>(
    `SELECT shelves.id, shelves.slot_count, shelves.kind, shelves.room_id
     FROM shelves JOIN rooms ON rooms.id = shelves.room_id
     WHERE shelves.id = ? AND rooms.user_id = ?`,
    [shelfId, userId],
  );
  if (!item || !shelf) {
    const error = new Error("Cannot place that book");
    (error as Error & { status: number }).status = 404;
    throw error;
  }
  if (asInt(item.owned) !== 1 && asInt(item.loved) !== 1) {
    const error = new Error("Only owned or loved books go on the bookshelf.");
    (error as Error & { status: number }).status = 400;
    throw error;
  }
  if (slotIndex < 0 || slotIndex >= asInt(shelf.slot_count)) {
    const error = new Error("That slot is off the shelf");
    (error as Error & { status: number }).status = 400;
    throw error;
  }
  const current = await queryOne<{ id: string; shelf_id: string; slot_index: number; face_out: number; display_mode: string | null; stacked: number; stack_ids: string }>(
    "SELECT id, shelf_id, slot_index, face_out, display_mode, stacked, stack_ids FROM placements WHERE library_item_id = ?",
    [itemId],
  );

  const requested = displayMode && isDisplayMode(displayMode) ? displayMode : undefined;
  const kept = current
    ? current.display_mode === "edges"
      ? "edges"
      : current.display_mode === "face" || asInt(current.face_out) === 1
        ? "face"
        : "spine"
    : undefined;
  const mode: DisplayMode = requested ?? kept ?? (faceOut || shelf.kind === "ledge" ? "face" : "spine");
  const face = mode === "face" ? 1 : 0;
  const occupied = await query<{ library_item_id: string; slot_index: number }>(
    "SELECT library_item_id, slot_index FROM placements WHERE shelf_id = ?",
    [shelfId],
  );
  const moves = planShelfInsert({
    slotCount: asInt(shelf.slot_count),
    occupied: occupied.map((row) => ({ itemId: row.library_item_id, slotIndex: asInt(row.slot_index) })),
    movingId: itemId,
    targetSlot: slotIndex,
  });
  const movingIds = [...new Set(moves.map((move) => move.itemId))];
  const saved = movingIds.length
    ? await query<{ library_item_id: string; face_out: number; display_mode: string | null; stacked: number; stack_ids: string }>(
      `SELECT library_item_id, face_out, display_mode, stacked, stack_ids FROM placements WHERE library_item_id IN (${movingIds.map(() => "?").join(",")})`,
      movingIds,
    )
    : [];
  const savedById = new Map(saved.map((row) => [row.library_item_id, row]));
  if (current) await query("DELETE FROM placements WHERE library_item_id = ?", [itemId]);
  for (const move of moves) {
    await query("DELETE FROM placements WHERE library_item_id = ?", [move.itemId]);
  }
  for (const move of moves) {
    if (move.slotIndex == null) continue;
    const previous = savedById.get(move.itemId);
    const nextMode = move.itemId === itemId
      ? mode
      : previous?.display_mode === "edges" || previous?.display_mode === "face" || previous?.display_mode === "spine"
        ? previous.display_mode
        : previous && asInt(previous.face_out) === 1 ? "face" : "spine";
    const stacked = move.itemId === itemId ? 0 : asInt(previous?.stacked);
    const stackIds = move.itemId === itemId ? "[]" : previous?.stack_ids || "[]";
    await query(
      "INSERT INTO placements (id, user_id, library_item_id, shelf_id, slot_index, face_out, display_mode, stacked, stack_ids) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
      [newId(), userId, move.itemId, shelfId, move.slotIndex, nextMode === "face" ? 1 : 0, nextMode, stacked, stackIds],
    );
  }
  if (!moves.length && current) {
    await query("UPDATE placements SET shelf_id = ?, slot_index = ?, face_out = ?, display_mode = ?, stacked = 0, stack_ids = '[]' WHERE id = ?", [
      shelfId,
      slotIndex,
      face,
      mode,
      current.id,
    ]);
  }
  await refreshUnlocks(userId);
}

export type PlacementSnapshot = {
  itemId: string;
  shelfId: string | null;
  slotIndex: number | null;
  displayMode: DisplayMode;
  stacked: boolean;
  stackIds: string[];
};

export async function restorePlacements(userId: string, snapshots: PlacementSnapshot[]): Promise<void> {
  const ids = [...new Set(snapshots.map((item) => item.itemId))];
  for (const itemId of ids) {
    await query("DELETE FROM placements WHERE user_id = ? AND library_item_id = ?", [userId, itemId]);
  }
  for (const snapshot of snapshots) {
    if (!snapshot.shelfId || snapshot.slotIndex == null) continue;
    const shelf = await queryOne<{ id: string }>(
      `SELECT shelves.id FROM shelves JOIN rooms ON rooms.id = shelves.room_id WHERE shelves.id = ? AND rooms.user_id = ?`,
      [snapshot.shelfId, userId],
    );
    if (!shelf) continue;
    const mode = isDisplayMode(snapshot.displayMode) ? snapshot.displayMode : "spine";
    await query(
      "INSERT INTO placements (id, user_id, library_item_id, shelf_id, slot_index, face_out, display_mode, stacked, stack_ids) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
      [newId(), userId, snapshot.itemId, snapshot.shelfId, snapshot.slotIndex, mode === "face" ? 1 : 0, mode, snapshot.stacked ? 1 : 0, JSON.stringify(snapshot.stackIds ?? [])],
    );
  }
}

export async function setDisplayMode(userId: string, itemId: string, displayMode: string): Promise<void> {
  if (!isDisplayMode(displayMode)) {
    const error = new Error("Choose Spine, Face Out, or Edges Out.");
    (error as Error & { status: number }).status = 400;
    throw error;
  }
  const placement = await queryOne<{ id: string }>(
    "SELECT id FROM placements WHERE user_id = ? AND library_item_id = ?",
    [userId, itemId],
  );
  if (!placement) {
    const error = new Error("Place the book on a shelf before turning it.");
    (error as Error & { status: number }).status = 400;
    throw error;
  }
  await query(
    "UPDATE placements SET display_mode = ?, face_out = ?, stacked = 0, stack_ids = '[]' WHERE id = ?",
    [displayMode, displayMode === "face" ? 1 : 0, placement.id],
  );
}

export type ShelfPlacementNotice = {
  placed: boolean;
  roomId: string | null;
  roomName: string | null;
  shelfLabel: string | null;
  message: string;
};

export async function shelveOwnedBook(userId: string, itemId: string, roomId?: string | null): Promise<ShelfPlacementNotice> {
  const existing = await queryOne<{ shelf_id: string; room_id: string; room_name: string; kind: string; sort_order: number }>(
    `SELECT placements.shelf_id, rooms.id AS room_id, rooms.name AS room_name, shelves.kind, shelves.sort_order
     FROM placements
     JOIN shelves ON shelves.id = placements.shelf_id
     JOIN rooms ON rooms.id = shelves.room_id
     WHERE placements.library_item_id = ? AND placements.user_id = ?`,
    [itemId, userId],
  );
  if (existing) {
    const shelfLabel = existing.kind === "ledge" ? "Display ledge" : `Shelf ${existing.sort_order === 1 ? 1 : 2}`;
    return {
      placed: true,
      roomId: existing.room_id,
      roomName: existing.room_name,
      shelfLabel,
      message: `Already on ${existing.room_name} — ${shelfLabel}`,
    };
  }

  const rooms = await query<{ id: string; name: string }>(
    "SELECT id, name FROM rooms WHERE user_id = ? ORDER BY sort_order, created_at",
    [userId],
  );
  const room = rooms.find((item) => item.id === roomId) ?? rooms[0];
  if (!room) {
    return { placed: false, roomId: null, roomName: null, shelfLabel: null, message: "Saved to Unplaced Books" };
  }
  const slot = await firstOpenSlot(userId, room.id);
  if (!slot) {
    return { placed: false, roomId: room.id, roomName: room.name, shelfLabel: null, message: "Saved to Unplaced Books" };
  }
  await placeBook(userId, itemId, slot.shelfId, slot.slotIndex, slot.faceOut);
  const shelf = await queryOne<{ kind: string; sort_order: number }>("SELECT kind, sort_order FROM shelves WHERE id = ?", [slot.shelfId]);
  const shelfLabel = shelf?.kind === "ledge" ? "Display ledge" : `Shelf ${shelf?.sort_order === 1 ? 1 : 2}`;
  return {
    placed: true,
    roomId: room.id,
    roomName: room.name,
    shelfLabel,
    message: `Added to ${room.name} — ${shelfLabel}`,
  };
}

export async function firstOpenSlot(userId: string, roomId: string): Promise<{ shelfId: string; slotIndex: number; faceOut: boolean } | null> {
  const shelves = await query<{ id: string; kind: string; slot_count: number }>(
    `SELECT shelves.id, shelves.kind, shelves.slot_count
     FROM shelves JOIN rooms ON rooms.id = shelves.room_id
     WHERE shelves.room_id = ? AND rooms.user_id = ?
     ORDER BY CASE WHEN shelves.kind = 'row' THEN 0 ELSE 1 END, shelves.sort_order`,
    [roomId, userId],
  );
  for (const shelf of shelves) {
    const taken = new Set(
      (await query<{ slot_index: number }>("SELECT slot_index FROM placements WHERE shelf_id = ?", [shelf.id])).map((row) => asInt(row.slot_index)),
    );
    for (let slot = 0; slot < asInt(shelf.slot_count); slot += 1) {
      if (!taken.has(slot)) return { shelfId: shelf.id, slotIndex: slot, faceOut: shelf.kind === "ledge" };
    }
  }
  return null;
}

export async function deleteRoom(userId: string, roomId: string): Promise<void> {
  const room = await queryOne<{ id: string }>("SELECT id FROM rooms WHERE id = ? AND user_id = ?", [roomId, userId]);
  if (!room) {
    const error = new Error("Room not found");
    (error as Error & { status: number }).status = 404;
    throw error;
  }
  const count = await queryOne<{ n: number }>("SELECT COUNT(*) AS n FROM rooms WHERE user_id = ?", [userId]);
  if (asInt(count?.n) <= 1) {
    const error = new Error("Keep at least one room.");
    (error as Error & { status: number }).status = 400;
    throw error;
  }
  const shelves = await query<{ id: string }>("SELECT id FROM shelves WHERE room_id = ?", [roomId]);
  for (const shelf of shelves) {
    const placed = await query<{ library_item_id: string }>("SELECT library_item_id FROM placements WHERE shelf_id = ?", [shelf.id]);
    for (const row of placed) await unplaceBook(userId, row.library_item_id);
    await query("DELETE FROM placements WHERE shelf_id = ?", [shelf.id]);
  }
  await query("DELETE FROM room_likes WHERE room_id = ?", [roomId]);
  await query("DELETE FROM room_bookmarks WHERE room_id = ?", [roomId]);
  await query("DELETE FROM shelves WHERE room_id = ?", [roomId]);
  await query("DELETE FROM rooms WHERE id = ? AND user_id = ?", [roomId, userId]);
}

export async function unplaceBook(userId: string, itemId: string): Promise<void> {
  const stacked = await query<{ id: string; stack_ids: string }>(
    "SELECT id, stack_ids FROM placements WHERE user_id = ? AND stacked = 1",
    [userId],
  );
  for (const row of stacked) {
    const ids = parseJson<string[]>(row.stack_ids, []);
    if (ids.includes(itemId)) {
      await query("UPDATE placements SET stack_ids = ? WHERE id = ?", [JSON.stringify(ids.filter((id) => id !== itemId)), row.id]);
    }
  }
  await query("DELETE FROM placements WHERE user_id = ? AND library_item_id = ?", [userId, itemId]);
}

export async function stackBooks(userId: string, itemId: string, companionIds: string[], stacked = companionIds.length > 0): Promise<void> {
  const placement = await queryOne<{ id: string; shelf_id: string }>(
    "SELECT id, shelf_id FROM placements WHERE user_id = ? AND library_item_id = ?",
    [userId, itemId],
  );
  if (!placement) {
    const error = new Error("Place the book on a shelf before stacking it.");
    (error as Error & { status: number }).status = 400;
    throw error;
  }
  const shelf = await queryOne<{ kind: string }>("SELECT kind FROM shelves WHERE id = ?", [placement.shelf_id]);
  if (shelf?.kind !== "row") {
    const error = new Error("Stacks sit on the long shelves.");
    (error as Error & { status: number }).status = 400;
    throw error;
  }
  const unique = stacked ? [...new Set(companionIds.filter((id) => id && id !== itemId))].slice(0, 3) : [];
  for (const companionId of unique) {
    const item = await queryOne<{ id: string; owned: number; loved: number }>(
      "SELECT id, owned, loved FROM library_items WHERE id = ? AND user_id = ?",
      [companionId, userId],
    );
    if (!item || (asInt(item.owned) !== 1 && asInt(item.loved) !== 1)) {
      const error = new Error("Only owned or loved books can join a stack.");
      (error as Error & { status: number }).status = 400;
      throw error;
    }
    await unplaceBook(userId, companionId);
  }
  await query("UPDATE placements SET stacked = ?, stack_ids = ?, face_out = 0, display_mode = 'spine' WHERE id = ?", [
    stacked ? 1 : 0,
    JSON.stringify(unique),
    placement.id,
  ]);
}

export async function autoArrange(userId: string, roomId: string): Promise<number> {
  const room = await queryOne<{ id: string }>("SELECT id FROM rooms WHERE id = ? AND user_id = ?", [roomId, userId]);
  if (!room) {
    const error = new Error("Room not found");
    (error as Error & { status: number }).status = 404;
    throw error;
  }
  const shelves = await query<{ id: string; kind: string; slot_count: number }>(
    "SELECT id, kind, slot_count FROM shelves WHERE room_id = ? ORDER BY sort_order",
    [roomId],
  );
  const unplaced = await query<{ id: string; rating: number | null }>(
    `SELECT library_items.id, library_items.rating
     FROM library_items
     LEFT JOIN placements ON placements.library_item_id = library_items.id
     WHERE library_items.user_id = ? AND placements.id IS NULL AND (library_items.owned = 1 OR library_items.loved = 1)
     ORDER BY COALESCE(library_items.rating, 0) DESC, library_items.created_at`,
    [userId],
  );
  let placed = 0;
  let cursor = 0;
  for (const shelf of shelves) {
    const taken = new Set(
      (await query<{ slot_index: number }>("SELECT slot_index FROM placements WHERE shelf_id = ?", [shelf.id])).map((row) =>
        asInt(row.slot_index),
      ),
    );
    for (let slot = 0; slot < asInt(shelf.slot_count) && cursor < unplaced.length; slot += 1) {
      if (taken.has(slot)) continue;
      const book = unplaced[cursor];
      cursor += 1;
      if (!book) break;
      await placeBook(userId, book.id, shelf.id, slot, shelf.kind === "ledge");
      placed += 1;
    }
  }
  return placed;
}

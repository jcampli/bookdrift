import { asInt, newId, nowIso, parseJson, query, queryOne } from "./db";
import { refreshUnlocks } from "./milestones";
import { ownedPackItems, assertCanAddRoom } from "./billing-state";
import { templateById, TRINKETS } from "./rooms";
import { sanitizeDecorLayout, type DecorLayout } from "./decor-layout";
import { isShelfShape, shelfShape } from "./shelf-geometry";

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
  trinkets: string[];
  decorLayout: DecorLayout;
  shelves: ShelfView[];
};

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
    trinkets: string;
    decor_layout?: string;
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
      trinkets: parseJson<string[]>(room.trinkets, []),
      decorLayout: sanitizeDecorLayout(parseJson<unknown>(room.decor_layout ?? "{}", {})),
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
  for (const [key, column] of Object.entries(fields)) {
    const value = patch[key];
    if (typeof value === "string") {
      if (key === "shelfShape" && !isShelfShape(value)) continue;
      await query(`UPDATE rooms SET ${column} = ? WHERE id = ? AND user_id = ?`, [value.slice(0, 40), roomId, userId]);
    }
  }
  if (Array.isArray(patch.trinkets)) {
    const unlocked = await query<{ trinket_id: string }>("SELECT trinket_id FROM unlocks WHERE user_id = ?", [userId]);
    const packItems = await ownedPackItems(userId);
    const allowed = new Set([...TRINKETS.filter((item) => item.core).map((item) => item.id), ...unlocked.map((item) => item.trinket_id), ...packItems]);
    const next = patch.trinkets.filter((id) => allowed.has(id)).slice(0, 20);
    await query("UPDATE rooms SET trinkets = ? WHERE id = ? AND user_id = ?", [JSON.stringify(next), roomId, userId]);
  }
  if ("decorLayout" in patch) {
    const layout = sanitizeDecorLayout(patch.decorLayout);
    await query("UPDATE rooms SET decor_layout = ? WHERE id = ? AND user_id = ?", [JSON.stringify(layout), roomId, userId]);
  }
}

export async function placeBook(userId: string, itemId: string, shelfId: string, slotIndex: number, faceOut: boolean): Promise<void> {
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
  const occupant = await queryOne<{ id: string; library_item_id: string }>(
    "SELECT id, library_item_id FROM placements WHERE shelf_id = ? AND slot_index = ?",
    [shelfId, slotIndex],
  );
  const current = await queryOne<{ id: string; shelf_id: string; slot_index: number }>(
    "SELECT id, shelf_id, slot_index FROM placements WHERE library_item_id = ?",
    [itemId],
  );

  const face = faceOut || shelf.kind === "ledge" ? 1 : 0;
  if (occupant && occupant.library_item_id !== itemId) {
    if (current) {
      await query("DELETE FROM placements WHERE id = ? OR id = ?", [current.id, occupant.id]);
      await query(
        "INSERT INTO placements (id, user_id, library_item_id, shelf_id, slot_index, face_out) VALUES (?, ?, ?, ?, ?, ?)",
        [newId(), userId, itemId, shelfId, slotIndex, face],
      );
      await query(
        "INSERT INTO placements (id, user_id, library_item_id, shelf_id, slot_index, face_out) VALUES (?, ?, ?, ?, ?, ?)",
        [newId(), userId, occupant.library_item_id, current.shelf_id, current.slot_index, 0],
      );
    } else {
      await query("DELETE FROM placements WHERE id = ?", [occupant.id]);
      await query(
        "INSERT INTO placements (id, user_id, library_item_id, shelf_id, slot_index, face_out) VALUES (?, ?, ?, ?, ?, ?)",
        [newId(), userId, itemId, shelfId, slotIndex, face],
      );
    }
  } else if (current) {
    await query("UPDATE placements SET shelf_id = ?, slot_index = ?, face_out = ? WHERE id = ?", [
      shelfId,
      slotIndex,
      faceOut || shelf.kind === "ledge" ? 1 : 0,
      current.id,
    ]);
  } else {
    await query(
      "INSERT INTO placements (id, user_id, library_item_id, shelf_id, slot_index, face_out) VALUES (?, ?, ?, ?, ?, ?)",
      [newId(), userId, itemId, shelfId, slotIndex, faceOut || shelf.kind === "ledge" ? 1 : 0],
    );
  }
  await refreshUnlocks(userId);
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

export async function stackBooks(userId: string, itemId: string, companionIds: string[]): Promise<void> {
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
  const unique = [...new Set(companionIds.filter((id) => id && id !== itemId))].slice(0, 2);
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
  await query("UPDATE placements SET stacked = ?, stack_ids = ?, face_out = 0 WHERE id = ?", [
    unique.length ? 1 : 0,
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

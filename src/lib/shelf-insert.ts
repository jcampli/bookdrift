export type ShelfOccupant = {
  itemId: string;
  slotIndex: number;
};

export type ShelfMove = {
  itemId: string;
  slotIndex: number | null;
};

/** Open a gap at the target slot. A full shelf pushes the nearer edge book into the tray. */
export function planShelfInsert(input: {
  slotCount: number;
  occupied: ShelfOccupant[];
  movingId: string;
  targetSlot: number;
}): ShelfMove[] {
  const slotCount = Math.max(0, Math.floor(input.slotCount));
  const target = Math.max(0, Math.min(slotCount - 1, Math.floor(input.targetSlot)));
  if (slotCount <= 0) return [];

  const bySlot = new Map<number, string>();
  for (const item of input.occupied) {
    if (item.itemId === input.movingId) continue;
    if (item.slotIndex < 0 || item.slotIndex >= slotCount) continue;
    bySlot.set(item.slotIndex, item.itemId);
  }

  if (!bySlot.has(target)) return [{ itemId: input.movingId, slotIndex: target }];

  let empty: number | null = null;
  let best = Infinity;
  for (let slot = 0; slot < slotCount; slot += 1) {
    if (bySlot.has(slot)) continue;
    const dist = Math.abs(slot - target);
    if (dist < best || (dist === best && empty != null && slot > empty)) {
      best = dist;
      empty = slot;
    }
  }

  const moves: ShelfMove[] = [];
  if (empty != null) {
    if (empty > target) {
      for (let slot = empty; slot > target; slot -= 1) {
        const id = bySlot.get(slot - 1);
        if (id) moves.push({ itemId: id, slotIndex: slot });
      }
    } else {
      for (let slot = empty; slot < target; slot += 1) {
        const id = bySlot.get(slot + 1);
        if (id) moves.push({ itemId: id, slotIndex: slot });
      }
    }
    moves.push({ itemId: input.movingId, slotIndex: target });
    return moves;
  }

  const pushRight = target <= (slotCount - 1) / 2;
  if (pushRight) {
    const overflow = bySlot.get(slotCount - 1);
    if (overflow) moves.push({ itemId: overflow, slotIndex: null });
    for (let slot = slotCount - 1; slot > target; slot -= 1) {
      const id = bySlot.get(slot - 1);
      if (id) moves.push({ itemId: id, slotIndex: slot });
    }
  } else {
    const overflow = bySlot.get(0);
    if (overflow) moves.push({ itemId: overflow, slotIndex: null });
    for (let slot = 0; slot < target; slot += 1) {
      const id = bySlot.get(slot + 1);
      if (id) moves.push({ itemId: id, slotIndex: slot });
    }
  }
  moves.push({ itemId: input.movingId, slotIndex: target });
  return moves;
}

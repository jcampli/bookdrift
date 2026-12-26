/** Inner bookshelf scene, kept stable so existing saved layouts still line up. */
export const ROOM_INNER_WIDTH = 390;
export const ROOM_INNER_HEIGHT = 640;

/** Extra wall and floor around the bookcase so a reading room can open up. */
export const ROOM_ORIGIN_X = 96;
export const ROOM_ORIGIN_Y = 32;
export const ROOM_WIDTH = ROOM_INNER_WIDTH + ROOM_ORIGIN_X * 2;
export const ROOM_FLOOR_DEPTH = 216;
export const ROOM_HEIGHT = ROOM_INNER_HEIGHT + ROOM_ORIGIN_Y + ROOM_FLOOR_DEPTH;

export const FLOOR_Y = 548;
export const FLOOR_BOTTOM = ROOM_HEIGHT - ROOM_ORIGIN_Y;
export const ROOM_MIN_X = -ROOM_ORIGIN_X;
export const ROOM_MAX_X = ROOM_INNER_WIDTH + ROOM_ORIGIN_X;
export const ROOM_MIN_Y = -ROOM_ORIGIN_Y;
export const ROOM_MAX_Y = FLOOR_BOTTOM;

export function toRoomLocal(x: number, y: number): { x: number; y: number } {
  return { x: x - ROOM_ORIGIN_X, y: y - ROOM_ORIGIN_Y };
}

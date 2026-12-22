export type RoomTemplate = {
  id: string;
  name: string;
  blurb: string;
  wall: string;
  windowView: string;
  lighting: string;
  shelfStyle: string;
  rug: string;
  lamp: string;
  plants: string;
  art: string;
};

export const TEMPLATES: RoomTemplate[] = [
  { id: "sunlit-loft", name: "Sunlit Gallery Loft", blurb: "High windows, pale plaster, oak ledges.", wall: "plaster", windowView: "city", lighting: "day", shelfStyle: "oak", rug: "wool", lamp: "brass", plants: "olive", art: "abstract" },
  { id: "minimal-studio", name: "Minimalist Studio", blurb: "White walls, black steel, one careful object.", wall: "gallery", windowView: "none", lighting: "day", shelfStyle: "steel", rug: "none", lamp: "none", plants: "snake", art: "none" },
  { id: "birch-alcove", name: "Birch & Linen Alcove", blurb: "Soft linen, birch shelves, garden light.", wall: "linen", windowView: "garden", lighting: "golden", shelfStyle: "birch", rug: "linen", lamp: "paper", plants: "fern", art: "botanical" },
  { id: "evening-corner", name: "Evening Reading Corner", blurb: "Ink walls, walnut, a lamp for late pages.", wall: "ink", windowView: "sea", lighting: "evening", shelfStyle: "walnut", rug: "kilim", lamp: "ceramic", plants: "olive", art: "portrait" },
];

export const WALLS = [
  { id: "plaster", name: "Warm plaster", color: "#efe6d6" },
  { id: "gallery", name: "Gallery white", color: "#f7f5f1" },
  { id: "linen", name: "Linen", color: "#e7e0d2" },
  { id: "sage", name: "Sage wash", color: "#d5ddd2" },
  { id: "clay", name: "Clay", color: "#e4cfc0" },
  { id: "ink", name: "Ink", color: "#2a3036" },
];

export const WINDOWS = [
  { id: "city", name: "City roofs" },
  { id: "garden", name: "Garden" },
  { id: "sea", name: "Sea line" },
  { id: "none", name: "No window" },
];

export const LIGHTING = [
  { id: "day", name: "Day" },
  { id: "golden", name: "Golden hour" },
  { id: "evening", name: "Evening" },
];

export const SHELVES = [
  { id: "oak", name: "Oak", color: "#c4a574", edge: "#8d7048" },
  { id: "walnut", name: "Walnut", color: "#6d4c3d", edge: "#3f2a22" },
  { id: "birch", name: "Birch", color: "#e4d3b0", edge: "#b79b72" },
  { id: "lacquer", name: "White lacquer", color: "#f4f1ea", edge: "#d5d0c6" },
  { id: "steel", name: "Black steel", color: "#2c3136", edge: "#1a1d20" },
];

export const RUGS = [
  { id: "none", name: "Bare floor" },
  { id: "wool", name: "Wool" },
  { id: "linen", name: "Linen runner" },
  { id: "kilim", name: "Kilim" },
];

export const LAMPS = [
  { id: "none", name: "No lamp" },
  { id: "brass", name: "Brass arc" },
  { id: "paper", name: "Paper lantern" },
  { id: "ceramic", name: "Ceramic lamp" },
];

export const PLANTS = [
  { id: "none", name: "No plant" },
  { id: "olive", name: "Olive" },
  { id: "fern", name: "Fern" },
  { id: "snake", name: "Snake plant" },
];

export const ARTS = [
  { id: "none", name: "Bare wall" },
  { id: "abstract", name: "Abstract" },
  { id: "botanical", name: "Botanical" },
  { id: "portrait", name: "Portrait study" },
];

export type Trinket = {
  id: string;
  name: string;
  blurb: string;
  core: boolean;
  unlock?: string;
};

export const TRINKETS: Trinket[] = [
  { id: "vase", name: "Stone vase", blurb: "A quiet cylinder for the ledge.", core: true },
  { id: "candle", name: "Beeswax candle", blurb: "Unlit, for the evening shelf.", core: true },
  { id: "bust", name: "Small bust", blurb: "A plaster head, gallery scale.", core: true },
  { id: "bowl", name: "Shallow bowl", blurb: "For keys, or nothing at all.", core: true },
  { id: "clock", name: "Desk clock", blurb: "Brass, no ticking drawn.", core: true },
  { id: "first-spine", name: "Brass bookend", blurb: "Unlocked when you place a first book.", core: false, unlock: "Place your first book" },
  { id: "five-read", name: "Reading ribbon", blurb: "Unlocked after five finished books.", core: false, unlock: "Finish 5 books" },
  { id: "ten-read", name: "Laurel pin", blurb: "Unlocked after ten finished books.", core: false, unlock: "Finish 10 books" },
  { id: "five-star", name: "Gold star dish", blurb: "Unlocked when you give a book five stars.", core: false, unlock: "Rate a book 5 stars" },
  { id: "watcher", name: "Date card", blurb: "Unlocked when you watch a release.", core: false, unlock: "Watch a release" },
  { id: "importer", name: "Archive box", blurb: "Unlocked after a CSV import.", core: false, unlock: "Import a library" },
  { id: "winter", name: "Winter sprig", blurb: "A seasonal sprig for December through February.", core: false, unlock: "Seasonal: winter" },
  { id: "spring", name: "Blossom cup", blurb: "A seasonal cup for March through May.", core: false, unlock: "Seasonal: spring" },
  { id: "summer", name: "Shell dish", blurb: "A seasonal shell for June through August.", core: false, unlock: "Seasonal: summer" },
  { id: "autumn", name: "Acorn weight", blurb: "A seasonal weight for September through November.", core: false, unlock: "Seasonal: autumn" },
];

export function templateById(id: string): RoomTemplate {
  return TEMPLATES.find((item) => item.id === id) ?? TEMPLATES[0];
}

export function wallColor(id: string): string {
  return WALLS.find((item) => item.id === id)?.color ?? "#efe6d6";
}

export function shelfTone(id: string): { color: string; edge: string } {
  return SHELVES.find((item) => item.id === id) ?? SHELVES[0];
}

export const REALISTIC_BASE = "/realistic";

export const WOOD_TEXTURES: Record<string, string> = {
  walnut: `${REALISTIC_BASE}/wood-walnut.webp`,
  oak: `${REALISTIC_BASE}/wood-oak.webp`,
  espresso: `${REALISTIC_BASE}/wood-mahogany.webp`,
  lacquer: `${REALISTIC_BASE}/wood-cream.webp`,
  birch: `${REALISTIC_BASE}/wood-cream.webp`,
};

export const WALL_PLASTER = `${REALISTIC_BASE}/wall-plaster.webp`;
export const FLOOR_HARDWOOD = `${REALISTIC_BASE}/floor-hardwood.webp`;
export type RealisticCutout = {
  src: string;
  width: number;
  height: number;
};

const CUTOUTS: Record<string, RealisticCutout> = {
  mug: { src: `${REALISTIC_BASE}/trinket-mug.webp`, width: 36, height: 32 },
  candle: { src: `${REALISTIC_BASE}/trinket-candle.webp`, width: 26, height: 36 },
  snowglobe: { src: `${REALISTIC_BASE}/trinket-snowglobe.webp`, width: 28, height: 38 },
  "glow-snowglobe": { src: `${REALISTIC_BASE}/trinket-snowglobe.webp`, width: 30, height: 40 },
  bookends: { src: `${REALISTIC_BASE}/trinket-bookends.webp`, width: 50, height: 40 },
  "first-spine": { src: `${REALISTIC_BASE}/trinket-bookends.webp`, width: 44, height: 36 },
  stack: { src: `${REALISTIC_BASE}/trinket-stack.webp`, width: 48, height: 34 },
  cat: { src: `${REALISTIC_BASE}/trinket-cat.webp`, width: 46, height: 35 },
  hourglass: { src: `${REALISTIC_BASE}/trinket-hourglass.webp`, width: 22, height: 40 },
  clock: { src: `${REALISTIC_BASE}/trinket-clock.webp`, width: 26, height: 40 },
  "ereader-stand": { src: `${REALISTIC_BASE}/ereader-stand.webp`, width: 64, height: 88 },
  globe: { src: `${REALISTIC_BASE}/trinket-globe.webp`, width: 28, height: 44 },
  bust: { src: `${REALISTIC_BASE}/trinket-bust.webp`, width: 26, height: 44 },
  vinyl: { src: `${REALISTIC_BASE}/trinket-vinyl.webp`, width: 64, height: 36 },
  garland: { src: `${REALISTIC_BASE}/hang-garland.webp`, width: 268, height: 48 },
  "pine-garland": { src: `${REALISTIC_BASE}/hang-garland.webp`, width: 268, height: 48 },
  "maple-garland": { src: `${REALISTIC_BASE}/autumn-garland.webp`, width: 268, height: 52 },
  "hearth-wreath": { src: `${REALISTIC_BASE}/winter-wreath.webp`, width: 42, height: 44 },
  "cocoa-mug": { src: `${REALISTIC_BASE}/winter-cocoa.webp`, width: 36, height: 40 },
  "twinkle-lights": { src: `${REALISTIC_BASE}/winter-tree.webp`, width: 28, height: 56 },
  "crystal-snow-lantern": { src: `${REALISTIC_BASE}/winter-lantern.webp`, width: 34, height: 42 },
  "velvet-pumpkins": { src: `${REALISTIC_BASE}/halloween-pumpkins.webp`, width: 62, height: 36 },
  "black-tapers": { src: `${REALISTIC_BASE}/halloween-tapers.webp`, width: 22, height: 46 },
  "raven-bookends": { src: `${REALISTIC_BASE}/halloween-ravens.webp`, width: 46, height: 42 },
  "cobweb-lantern": { src: `${REALISTIC_BASE}/halloween-lantern.webp`, width: 22, height: 46 },
  "cider-mug": { src: `${REALISTIC_BASE}/autumn-cider.webp`, width: 38, height: 38 },
  "acorn-lamp": { src: `${REALISTIC_BASE}/autumn-acorn-lamp.webp`, width: 24, height: 48 },
  "blossom-branch": { src: `${REALISTIC_BASE}/spring-blossom.webp`, width: 40, height: 44 },
  "pastel-vase": { src: `${REALISTIC_BASE}/spring-vase.webp`, width: 40, height: 42 },
  "botanical-press": { src: `${REALISTIC_BASE}/spring-press.webp`, width: 52, height: 42 },
  monstera: { src: `${REALISTIC_BASE}/plant-monstera.webp`, width: 78, height: 90 },
  pothos: { src: `${REALISTIC_BASE}/plant-pothos.webp`, width: 72, height: 96 },
  succulent: { src: `${REALISTIC_BASE}/plant-succulent.webp`, width: 52, height: 68 },
  dried: { src: `${REALISTIC_BASE}/plant-dried.webp`, width: 52, height: 100 },
  "shelf-pearls": { src: `${REALISTIC_BASE}/plant-pearls.webp`, width: 32, height: 50 },
  "shelf-fern": { src: `${REALISTIC_BASE}/plant-fern.webp`, width: 42, height: 44 },
  "shelf-pothos": { src: `${REALISTIC_BASE}/plant-pothos.webp`, width: 40, height: 54 },
  "shelf-succulent": { src: `${REALISTIC_BASE}/plant-succulent.webp`, width: 34, height: 44 },
  brass: { src: `${REALISTIC_BASE}/lamp-brass.webp`, width: 74, height: 122 },
  ceramic: { src: `${REALISTIC_BASE}/lamp-ceramic.webp`, width: 50, height: 84 },
  paper: { src: `${REALISTIC_BASE}/lamp-paper.webp`, width: 44, height: 110 },
  wool: { src: `${REALISTIC_BASE}/rug-wool.webp`, width: 352, height: 132 },
  kilim: { src: `${REALISTIC_BASE}/rug-kilim.webp`, width: 356, height: 140 },
  linen: { src: `${REALISTIC_BASE}/rug-linen.webp`, width: 348, height: 148 },
  "sage-plush": { src: `${REALISTIC_BASE}/rug-sage.webp`, width: 356, height: 148 },
  botanical: { src: `${REALISTIC_BASE}/art-botanical.webp`, width: 76, height: 100 },
  starry: { src: `${REALISTIC_BASE}/art-starry.webp`, width: 80, height: 98 },
  library: { src: `${REALISTIC_BASE}/art-library.webp`, width: 74, height: 100 },
  moon: { src: `${REALISTIC_BASE}/art-moon.webp`, width: 70, height: 100 },
  dog: { src: `${REALISTIC_BASE}/trinket-dog.webp`, width: 50, height: 38 },
  corgi: { src: `${REALISTIC_BASE}/trinket-corgi.webp`, width: 28, height: 38 },
  "sleeping-dog": { src: `${REALISTIC_BASE}/pet-sleeping-dog.webp`, width: 84, height: 50 },
  "sleeping-cat": { src: `${REALISTIC_BASE}/pet-sleeping-cat.webp`, width: 78, height: 50 },
  "crimson-gold-rug": { src: `${REALISTIC_BASE}/rug-crimson-gold.webp`, width: 356, height: 140 },
  "midnight-star-rug": { src: `${REALISTIC_BASE}/rug-midnight-star.webp`, width: 356, height: 148 },
  "obsidian-gold-rug": { src: `${REALISTIC_BASE}/rug-obsidian-gold.webp`, width: 356, height: 140 },
  "iron-wolf-banner": { src: `${REALISTIC_BASE}/art-iron-wolf-banner.webp`, width: 74, height: 100 },
  "three-stars-peak": { src: `${REALISTIC_BASE}/art-three-stars-peak.webp`, width: 74, height: 100 },
  "storm-wings-crest": { src: `${REALISTIC_BASE}/art-storm-wings.webp`, width: 74, height: 100 },
  "iron-wolf-bust": { src: `${REALISTIC_BASE}/iron-wolf-bust.webp`, width: 28, height: 48 },
  "gold-blade-bookends": { src: `${REALISTIC_BASE}/gold-blade-bookends.webp`, width: 54, height: 40 },
  "gilded-laurel": { src: `${REALISTIC_BASE}/gilded-laurel.webp`, width: 42, height: 36 },
  "mars-amber-lantern": { src: `${REALISTIC_BASE}/mars-amber-lantern.webp`, width: 26, height: 50 },
  "silver-crescent-crown": { src: `${REALISTIC_BASE}/silver-crescent-crown.webp`, width: 46, height: 28 },
  "thorny-rose-vine": { src: `${REALISTIC_BASE}/thorny-rose-vine.webp`, width: 78, height: 32 },
  "starlight-orbs": { src: `${REALISTIC_BASE}/starlight-orbs.webp`, width: 30, height: 44 },
  "celestial-astrolabe": { src: `${REALISTIC_BASE}/celestial-astrolabe.webp`, width: 32, height: 48 },
  "twin-dragon-bookends": { src: `${REALISTIC_BASE}/twin-dragon-bookends.webp`, width: 56, height: 42 },
  "riders-steel-dagger": { src: `${REALISTIC_BASE}/riders-steel-dagger.webp`, width: 40, height: 46 },
  "charred-battle-codex": { src: `${REALISTIC_BASE}/charred-battle-codex.webp`, width: 36, height: 40 },
  "stormglass-lantern": { src: `${REALISTIC_BASE}/stormglass-lantern.webp`, width: 26, height: 50 },
  "gilded-relic-harp": { src: `${REALISTIC_BASE}/gilded-relic-harp.png`, width: 26, height: 54 },
  "gilded-court-mask": { src: `${REALISTIC_BASE}/gilded-court-mask.png`, width: 46, height: 42 },
  "gilded-relic-crown": { src: `${REALISTIC_BASE}/gilded-relic-crown.png`, width: 48, height: 32 },
  "starlight-cauldron": { src: `${REALISTIC_BASE}/starlight-cauldron.png`, width: 30, height: 54 },
  "starstone-shadow-dagger": { src: `${REALISTIC_BASE}/starstone-shadow-dagger.png`, width: 20, height: 54 },
  "painted-drawer-chest": { src: `${REALISTIC_BASE}/painted-drawer-chest.png`, width: 42, height: 46 },
  "cloaked-tea-reader": { src: `${REALISTIC_BASE}/cloaked-tea-reader.png`, width: 32, height: 54 },
  "art-starlit-wings": { src: `${REALISTIC_BASE}/art-starlit-wings.png`, width: 74, height: 100 },
  "art-starlight-peak-crest": { src: `${REALISTIC_BASE}/art-starlight-peak-crest.png`, width: 74, height: 100 },
  "art-shadow-carver": { src: `${REALISTIC_BASE}/art-shadow-carver.png`, width: 74, height: 100 },
  "curved-slingblade": { src: `${REALISTIC_BASE}/curved-slingblade.png`, width: 62, height: 43 },
  "howling-wolf-emblem": { src: `${REALISTIC_BASE}/howling-wolf-emblem.png`, width: 30, height: 50 },
  "martian-house-crests": { src: `${REALISTIC_BASE}/martian-house-crests.png`, width: 40, height: 52 },
  "art-house-standards": { src: `${REALISTIC_BASE}/art-house-standards.png`, width: 74, height: 100 },
  "obsidian-bat-wings": { src: `${REALISTIC_BASE}/obsidian-bat-wings.png`, width: 46, height: 70 },
  "forest-gold-stag": { src: `${REALISTIC_BASE}/rug-forest-gold-stag.webp`, width: 356, height: 140 },
  "hearth-patchwork": { src: `${REALISTIC_BASE}/rug-hearth-patchwork.webp`, width: 356, height: 148 },
  "scarlet-gold-house": { src: `${REALISTIC_BASE}/rug-scarlet-gold-house.webp`, width: 356, height: 140 },
  "terracotta-desert": { src: `${REALISTIC_BASE}/rug-terracotta-desert.webp`, width: 356, height: 140 },
  "midnight-city-velvet": { src: `${REALISTIC_BASE}/rug-midnight-city-velvet.webp`, width: 356, height: 148 },
  "gilded-crimson-masquerade": { src: `${REALISTIC_BASE}/rug-gilded-crimson-masquerade.webp`, width: 356, height: 136 },
  "heart-arena": { src: `${REALISTIC_BASE}/rug-heart-arena.webp`, width: 356, height: 148 },
  "art-silver-stag-crest": { src: `${REALISTIC_BASE}/art-silver-stag-crest.png`, width: 74, height: 100 },
  "art-misty-hills-map": { src: `${REALISTIC_BASE}/art-misty-hills-map.png`, width: 74, height: 100 },
  "art-enchanted-castle-towers": { src: `${REALISTIC_BASE}/art-enchanted-castle-towers.png`, width: 74, height: 100 },
  "art-desert-horizon-moons": { src: `${REALISTIC_BASE}/art-desert-horizon-moons.png`, width: 74, height: 100 },
  "art-eight-pointed-star": { src: `${REALISTIC_BASE}/art-eight-pointed-star.png`, width: 74, height: 100 },
  "art-midnight-carnival-lanterns": { src: `${REALISTIC_BASE}/art-midnight-carnival-lanterns.png`, width: 74, height: 100 },
  "art-neon-achievement": { src: `${REALISTIC_BASE}/art-neon-achievement.png`, width: 74, height: 100 },
  "silver-stag-statue": { src: `${REALISTIC_BASE}/silver-stag-statue.png`, width: 39, height: 62 },
  "obsidian-wyvern": { src: `${REALISTIC_BASE}/obsidian-wyvern.png`, width: 47, height: 46 },
  "flaming-gold-greatsword": { src: `${REALISTIC_BASE}/flaming-gold-greatsword.png`, width: 23, height: 64 },
  "emerald-sovereign-amulet": { src: `${REALISTIC_BASE}/emerald-sovereign-amulet.png`, width: 35, height: 52 },
  "golden-ring-velvet": { src: `${REALISTIC_BASE}/golden-ring-velvet.png`, width: 39, height: 28 },
  "elven-leaf-brooch": { src: `${REALISTIC_BASE}/elven-leaf-brooch.png`, width: 22, height: 50 },
  "wizard-lantern-staff": { src: `${REALISTIC_BASE}/wizard-lantern-staff.png`, width: 30, height: 56 },
  "hearth-pipe-mug": { src: `${REALISTIC_BASE}/hearth-pipe-mug.png`, width: 52, height: 28 },
  "snowy-owl-spellbooks": { src: `${REALISTIC_BASE}/snowy-owl-spellbooks.png`, width: 39, height: 56 },
  "floating-candle-trio": { src: `${REALISTIC_BASE}/floating-candle-trio.png`, width: 32, height: 50 },
  "glowing-potion-vials": { src: `${REALISTIC_BASE}/glowing-potion-vials.png`, width: 50, height: 36 },
  "brass-spectacles-quill": { src: `${REALISTIC_BASE}/brass-spectacles-quill.png`, width: 35, height: 28 },
  "ivory-desert-blade": { src: `${REALISTIC_BASE}/ivory-desert-blade.png`, width: 49, height: 36 },
  "luminous-spice-vial": { src: `${REALISTIC_BASE}/luminous-spice-vial.png`, width: 28, height: 50 },
  "sand-beast-bookends": { src: `${REALISTIC_BASE}/sand-beast-bookends.png`, width: 51, height: 40 },
  "brass-desert-compass": { src: `${REALISTIC_BASE}/brass-desert-compass.png`, width: 32, height: 50 },
  "eight-pointed-star-relic": { src: `${REALISTIC_BASE}/eight-pointed-star-relic.png`, width: 37, height: 46 },
  "ivory-signal-horn": { src: `${REALISTIC_BASE}/ivory-signal-horn.png`, width: 48, height: 32 },
  "obsidian-shadow-wolf": { src: `${REALISTIC_BASE}/obsidian-shadow-wolf.png`, width: 35, height: 56 },
  "neon-gold-glass-lantern": { src: `${REALISTIC_BASE}/neon-gold-glass-lantern.png`, width: 27, height: 56 },
  "crimson-rose-bell-jar": { src: `${REALISTIC_BASE}/crimson-rose-bell-jar.png`, width: 42, height: 52 },
  "brass-skeleton-keys": { src: `${REALISTIC_BASE}/brass-skeleton-keys.png`, width: 33, height: 48 },
  "gold-pocket-watch": { src: `${REALISTIC_BASE}/gold-pocket-watch.png`, width: 39, height: 50 },
  "feathered-masquerade-mask": { src: `${REALISTIC_BASE}/feathered-masquerade-mask.png`, width: 43, height: 50 },
  "crowned-show-cat": { src: `${REALISTIC_BASE}/crowned-show-cat.png`, width: 40, height: 58 },
  "glowing-loot-chest": { src: `${REALISTIC_BASE}/glowing-loot-chest.png`, width: 46, height: 34 },
  "enchanted-iron-gauntlet": { src: `${REALISTIC_BASE}/enchanted-iron-gauntlet.png`, width: 22, height: 56 },
  "goblin-brew-bomb": { src: `${REALISTIC_BASE}/goblin-brew-bomb.png`, width: 33, height: 48 },
  "royal-blue-silver-stag": { src: `${REALISTIC_BASE}/rug-royal-blue-silver-stag.webp`, width: 356, height: 140 },
  "art-charging-buck-crest": { src: `${REALISTIC_BASE}/art-charging-buck-crest.png`, width: 74, height: 100 },
  "grey-wolf-companion": { src: `${REALISTIC_BASE}/grey-wolf-companion.png`, width: 41, height: 58 },
  "poison-vials-dagger": { src: `${REALISTIC_BASE}/poison-vials-dagger.png`, width: 52, height: 32 },
  "stone-dragon-relic": { src: `${REALISTIC_BASE}/stone-dragon-relic.png`, width: 47, height: 40 },
  "jester-bells-crown": { src: `${REALISTIC_BASE}/jester-bells-crown.png`, width: 62, height: 36 },
};

export function woodTexture(style: string): string | null {
  return WOOD_TEXTURES[style] ?? null;
}

/** Floor pets are drawn at living-room scale; shelf versions stay figurine-sized. */
const FLOOR_PETS: Record<string, { width: number; height: number }> = {
  dog: { width: 128, height: 97 },
  corgi: { width: 74, height: 100 },
  cat: { width: 94, height: 71 },
  "sleeping-dog": { width: 188, height: 112 },
  "sleeping-cat": { width: 130, height: 83 },
};

export const BOOK_PHOTOS = {
  leather: `${REALISTIC_BASE}/book-leather.webp`,
  linen: `${REALISTIC_BASE}/book-linen.webp`,
  paper: `${REALISTIC_BASE}/book-paper-edges.webp`,
  floral: `${REALISTIC_BASE}/sprayed-floral.webp`,
  celestial: `${REALISTIC_BASE}/sprayed-celestial.webp`,
  gilded: `${REALISTIC_BASE}/sprayed-gilded.webp`,
} as const;

export function isRoomPet(id: string): boolean {
  return id in FLOOR_PETS;
}

export function realisticCutout(id: string, surface?: string): RealisticCutout | null {
  const cutout = CUTOUTS[id];
  if (!cutout) return null;
  const floor = surface === "floor" ? FLOOR_PETS[id] : undefined;
  return floor ? { ...cutout, width: floor.width, height: floor.height } : cutout;
}

export function contactShadow(lighting: string): string {
  if (lighting === "night" || lighting === "evening") return "rgba(0,0,0,0.42)";
  if (lighting === "golden") return "rgba(70,32,10,0.34)";
  return "rgba(28,16,8,0.28)";
}

export function lampGlowPoint(kind: string, pos: { x: number; y: number }): { x: number; y: number } {
  if (kind === "brass") return { x: pos.x + 16, y: pos.y - 98 };
  if (kind === "ceramic") return { x: pos.x, y: pos.y - 62 };
  if (kind === "paper") return { x: pos.x, y: pos.y - 78 };
  if (kind === "fairy") return { x: pos.x, y: pos.y + 4 };
  if (kind === "none") return { x: pos.x, y: pos.y };
  return { x: pos.x, y: pos.y - 70 };
}

export function candleGlowPoint(id: string, pos: { x: number; y: number }): { x: number; y: number } {
  if (id === "candle") return { x: pos.x, y: pos.y - 30 };
  if (id === "acorn-lamp") return { x: pos.x, y: pos.y - 34 };
  return { x: pos.x + 8.5, y: pos.y - 20 };
}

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
  trinkets: string[];
};

export const TEMPLATES: RoomTemplate[] = [
  { id: "sunlit-loft", name: "Sunlit Gallery Loft", blurb: "High windows, pale plaster, oak ledges.", wall: "plaster", windowView: "golden-hour", lighting: "golden", shelfStyle: "oak", rug: "wool", lamp: "brass", plants: "monstera", art: "botanical", trinkets: ["stack", "mug", "candle", "bookends", "hourglass", "cat"] },
  { id: "minimal-studio", name: "Minimalist Studio", blurb: "White walls, black steel, one careful object.", wall: "gallery", windowView: "none", lighting: "day", shelfStyle: "steel", rug: "none", lamp: "ceramic", plants: "succulent", art: "abstract", trinkets: ["clock", "stack"] },
  { id: "birch-alcove", name: "Birch & Linen Alcove", blurb: "Soft linen, birch shelves, garden light.", wall: "linen", windowView: "morning-garden", lighting: "golden", shelfStyle: "birch", rug: "linen", lamp: "ceramic", plants: "pothos", art: "literary", trinkets: ["mug", "candle", "stack", "bookends"] },
  { id: "evening-corner", name: "Evening Reading Corner", blurb: "Ink walls, walnut, a lamp for late pages.", wall: "ink", windowView: "rainy-twilight", lighting: "evening", shelfStyle: "walnut", rug: "wool", lamp: "brass", plants: "dried", art: "starry", trinkets: ["candle", "bookends", "stack", "hourglass", "mug"] },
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
  { id: "default", name: "Ambient sky" },
  { id: "rainy-city", name: "Rainy City Night" },
  { id: "snowy-cabin", name: "Snowy Pine Cabin" },
  { id: "autumn-woods", name: "Golden Autumn Woods" },
  { id: "coastal-sunset", name: "Coastal Sunset" },
  { id: "starry-meadow", name: "Starry Night Meadow" },
  { id: "crimson-mars-sky", name: "Crimson Mars Sky", pack: "pack_iron_wolf" },
  { id: "starfall-mountain", name: "Starfall Mountain Night", pack: "pack_starlit_court" },
  { id: "lightning-cliffside", name: "Lightning Cliffside Storm", pack: "pack_storm_scales" },
  { id: "golden-hour", name: "Golden hour" },
  { id: "rainy-twilight", name: "Rainy twilight" },
  { id: "morning-garden", name: "Morning garden" },
  { id: "city-dusk", name: "City dusk" },
  { id: "none", name: "No window" },
];

export const WINDOW_SCENES: Record<string, string> = {
  "rainy-city": "/realistic/window-rainy-city.webp",
  "snowy-cabin": "/realistic/window-snowy-cabin.webp",
  "autumn-woods": "/realistic/window-autumn-woods.webp",
  "coastal-sunset": "/realistic/window-coastal-sunset.webp",
  "starry-meadow": "/realistic/window-starry-meadow.webp",
  "crimson-mars-sky": "/realistic/window-crimson-mars.webp",
  "starfall-mountain": "/realistic/window-starfall-mountain.webp",
  "lightning-cliffside": "/realistic/window-lightning-cliffside.webp",
};

export const LIGHTING = [
  { id: "day", name: "Day" },
  { id: "golden", name: "Golden hour" },
  { id: "night", name: "Night" },
];

export const SHELVES = [
  { id: "oak", name: "Honey Oak", color: "#c4a574", edge: "#8d7048", grain: "#a98452", recess: "#6d5334" },
  { id: "walnut", name: "Walnut", color: "#6d4c3d", edge: "#3f2a22", grain: "#4a3228", recess: "#2a1c16" },
  { id: "espresso", name: "Espresso", color: "#3b2a24", edge: "#241814", grain: "#2a1c18", recess: "#160f0c" },
  { id: "lacquer", name: "Gallery White", color: "#f4f1ea", edge: "#d5d0c6", grain: "#e7e1d6", recess: "#cfc8bc" },
  { id: "birch", name: "Birch", color: "#e4d3b0", edge: "#b79b72", grain: "#d2be96", recess: "#a89068" },
  { id: "steel", name: "Black steel", color: "#2c3136", edge: "#1a1d20", grain: "#3a4148", recess: "#14171a" },
];

export const RUGS = [
  { id: "none", name: "Bare floor" },
  { id: "wool", name: "Wool" },
  { id: "linen", name: "Linen runner" },
  { id: "kilim", name: "Kilim" },
  { id: "sage-plush", name: "Sage Moroccan Rug" },
  { id: "crimson-gold-rug", name: "Crimson & Gold Sovereign Rug", pack: "pack_iron_wolf" },
  { id: "midnight-star-rug", name: "Midnight Velvet Star Rug", pack: "pack_starlit_court" },
  { id: "obsidian-gold-rug", name: "Obsidian & Gold Crest Rug", pack: "pack_storm_scales" },
];

export const LAMPS = [
  { id: "none", name: "No lamp" },
  { id: "brass", name: "Brass arc lamp" },
  { id: "ceramic", name: "Ceramic table lamp" },
  { id: "fairy", name: "Fairy lights" },
  { id: "paper", name: "Paper lantern" },
];

export const PLANTS = [
  { id: "none", name: "No plant" },
  { id: "monstera", name: "Monstera" },
  { id: "pothos", name: "Trailing pothos" },
  { id: "succulent", name: "Terracotta succulent" },
  { id: "dried", name: "Dried stems" },
];

export const ARTS = [
  { id: "none", name: "Bare wall" },
  { id: "botanical", name: "Botanical print" },
  { id: "abstract", name: "Abstract canvas" },
  { id: "coastal", name: "Coastal landscape" },
  { id: "starry", name: "Starry night" },
  { id: "literary", name: "Literary poster" },
  { id: "library", name: "Candlelit library" },
  { id: "moon", name: "Moon phases" },
  { id: "iron-wolf-banner", name: "Howling Iron Wolf Banner", pack: "pack_iron_wolf" },
  { id: "three-stars-peak", name: "Three Stars & Peak Print", pack: "pack_starlit_court" },
  { id: "art-starlit-wings", name: "Starlit Wings Print", pack: "pack_starlit_court" },
  { id: "art-starlight-peak-crest", name: "Starlight Peak Crest", pack: "pack_starlit_court" },
  { id: "art-shadow-carver", name: "Shadow Carver Print", pack: "pack_starlit_court" },
  { id: "art-house-standards", name: "House Standards Wall Print", pack: "pack_iron_wolf" },
  { id: "storm-wings-crest", name: "Storm & Wings Crest", pack: "pack_storm_scales" },
];

export type Trinket = {
  id: string;
  name: string;
  blurb: string;
  core: boolean;
  unlock?: string;
};

export const TRINKETS: Trinket[] = [
  { id: "stack", name: "Vintage book stack", blurb: "Three cloth spines and a silk bookmark.", core: true },
  { id: "mug", name: "Ceramic mug", blurb: "A warm cup with a curl of steam.", core: true },
  { id: "hourglass", name: "Hourglass", blurb: "Brass fittings and a slow fall of sand.", core: true },
  { id: "bookends", name: "Brass bookends", blurb: "A pair of weighted ends for the row.", core: true },
  { id: "globe", name: "Antique Globe", blurb: "A brass globe on a walnut stand.", core: true },
  { id: "vinyl", name: "Walnut Turntable", blurb: "A walnut deck with a quiet LP.", core: true },
  { id: "candle", name: "Glow candle", blurb: "A short candle with a soft halo.", core: true },
  { id: "garland", name: "Evergreen garland", blurb: "A winter garland for the top shelf.", core: true },
  { id: "snowglobe", name: "Snow globe", blurb: "A glass globe with a quiet flurry.", core: true },
  { id: "cat", name: "Cat figurine", blurb: "A small cat keeping the ledge.", core: true },
  { id: "dog", name: "Golden Retriever", blurb: "A sitting golden retriever for the shelf or floor.", core: true },
  { id: "corgi", name: "Pembroke Corgi", blurb: "A sitting corgi for the shelf or floor.", core: true },
  { id: "sleeping-dog", name: "Sleeping Golden Retriever", blurb: "A curled-up retriever asleep on the rug.", core: true },
  { id: "sleeping-cat", name: "Sleeping Orange Tabby", blurb: "A curled-up tabby asleep on the rug.", core: true },
  { id: "vase", name: "Stone vase", blurb: "A quiet cylinder for the ledge.", core: true },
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
  { id: "pine-garland", name: "Pine garland", blurb: "Evergreen boughs for the top shelf.", core: false, unlock: "Winter & Christmas Cozy Pack" },
  { id: "glow-snowglobe", name: "Glowing snow globe", blurb: "A lit globe with a quiet flurry.", core: false, unlock: "Winter & Christmas Cozy Pack" },
  { id: "hearth-wreath", name: "Hearth wreath", blurb: "A crackling wreath for the ledge.", core: false, unlock: "Winter & Christmas Cozy Pack" },
  { id: "cocoa-mug", name: "Hot cocoa mug", blurb: "A steaming mug of cocoa.", core: false, unlock: "Winter & Christmas Cozy Pack" },
  { id: "twinkle-lights", name: "Frosted Mini Spruce", blurb: "A frosted tabletop spruce with warm lights.", core: false, unlock: "Winter & Christmas Cozy Pack" },
  { id: "velvet-pumpkins", name: "Velvet pumpkins", blurb: "A pair of velvet pumpkins.", core: false, unlock: "Spooky Halloween Pack" },
  { id: "black-tapers", name: "Black tapers", blurb: "Flickering black candles.", core: false, unlock: "Spooky Halloween Pack" },
  { id: "raven-bookends", name: "Raven bookends", blurb: "Gothic raven ends for the row.", core: false, unlock: "Spooky Halloween Pack" },
  { id: "harvest-moon", name: "Harvest moon window", blurb: "An autumn moon in the window.", core: false, unlock: "Spooky Halloween Pack" },
  { id: "cobweb-lantern", name: "Cobweb lantern", blurb: "A lantern hung with cobwebs.", core: false, unlock: "Spooky Halloween Pack" },
  { id: "maple-garland", name: "Maple garland", blurb: "Amber maple leaves along the shelf.", core: false, unlock: "Autumn Harvest Pack" },
  { id: "cider-mug", name: "Spiced cider mug", blurb: "A warm mug of cider.", core: false, unlock: "Autumn Harvest Pack" },
  { id: "knit-throw", name: "Knit reading throw", blurb: "A folded throw for the ledge.", core: false, unlock: "Autumn Harvest Pack" },
  { id: "acorn-lamp", name: "Golden acorn lamp", blurb: "A small lamp with an acorn glow.", core: false, unlock: "Autumn Harvest Pack" },
  { id: "blossom-branch", name: "Cherry blossom branch", blurb: "Blossoms standing in a ceramic pitcher.", core: false, unlock: "Spring Bloom Pack" },
  { id: "pastel-vase", name: "Pastel ceramic vase", blurb: "A soft vase for the ledge.", core: false, unlock: "Spring Bloom Pack" },
  { id: "garden-window", name: "Sunlit garden window", blurb: "Garden light for the room.", core: false, unlock: "Spring Bloom Pack" },
  { id: "botanical-press", name: "Botanical press frame", blurb: "Pressed leaves in a small frame.", core: false, unlock: "Spring Bloom Pack" },
  { id: "iron-wolf-bust", name: "Iron Wolf Bust", blurb: "A sculpted dark iron and brushed gold howling wolf.", core: false, unlock: "Iron Wolf Pack" },
  { id: "gold-blade-bookends", name: "Curved Gold Blade Bookends", blurb: "Sleek curved golden crescent-blade bookends.", core: false, unlock: "Iron Wolf Pack" },
  { id: "gilded-laurel", name: "Gilded Laurel Crown", blurb: "A metallic gold laurel wreath for the shelf.", core: false, unlock: "Iron Wolf Pack" },
  { id: "mars-amber-lantern", name: "Mars Amber Lantern", blurb: "A warm glowing crimson-amber metal lantern.", core: false, unlock: "Iron Wolf Pack" },
  { id: "curved-slingblade", name: "Curved Slingblade", blurb: "A sculpted dark-iron and gold crescent war-scythe on an obsidian stand.", core: false, unlock: "Iron Wolf Pack" },
  { id: "howling-wolf-emblem", name: "Howling Wolf Emblem", blurb: "An antique-iron and crimson enamel wolf shield on a brass easel.", core: false, unlock: "Iron Wolf Pack" },
  { id: "martian-house-crests", name: "Martian House Crests Display", blurb: "Bronze-and-gold house sigil medallions on a tiered walnut stand.", core: false, unlock: "Iron Wolf Pack" },
  { id: "silver-crescent-crown", name: "Silver Crescent Crown", blurb: "A delicate filigree silver moon-and-star crown.", core: false, unlock: "Starlit Court Pack" },
  { id: "thorny-rose-vine", name: "Thorny Rose Vine", blurb: "A draping emerald vine with crimson and midnight roses.", core: false, unlock: "Starlit Court Pack" },
  { id: "starlight-orbs", name: "Floating Starlight Orbs", blurb: "A jar of softly glowing celestial light orbs.", core: false, unlock: "Starlit Court Pack" },
  { id: "celestial-astrolabe", name: "Celestial Astrolabe", blurb: "An antique silver-and-midnight brass astrolabe.", core: false, unlock: "Starlit Court Pack" },
  { id: "gilded-relic-harp", name: "Gilded Relic Harp", blurb: "An ornate carved antique-gold miniature harp on a pedestal.", core: false, unlock: "Starlit Court Pack" },
  { id: "gilded-court-mask", name: "Gilded Court Mask", blurb: "A sculpted gold filigree court mask with flame crests.", core: false, unlock: "Starlit Court Pack" },
  { id: "gilded-relic-crown", name: "Gilded Relic Crown", blurb: "An ornate pointed gold filigree royal crown with baroque arches.", core: false, unlock: "Starlit Court Pack" },
  { id: "starlight-cauldron", name: "Ancient Starlight Cauldron", blurb: "A dark iron cauldron with a celestial ring and glowing starlight mist.", core: false, unlock: "Starlit Court Pack" },
  { id: "starstone-shadow-dagger", name: "Starstone Shadow Dagger", blurb: "A dark-obsidian dagger with a glowing sapphire and silver runes.", core: false, unlock: "Starlit Court Pack" },
  { id: "painted-drawer-chest", name: "Painted Three-Drawer Chest", blurb: "A miniature wooden chest with painted wildflowers, flames, and starry night.", core: false, unlock: "Starlit Court Pack" },
  { id: "cloaked-tea-reader", name: "Cloaked Tea Reader", blurb: "A hooded cloaked shelf-sitter figure with a gold book and teacup.", core: false, unlock: "Starlit Court Pack" },
  { id: "obsidian-bat-wings", name: "Obsidian Bat-Wings Sculpture", blurb: "Sculpted matte-obsidian bat wings on a basalt pedestal with three silver stars.", core: false, unlock: "Starlit Court Pack" },
  { id: "twin-dragon-bookends", name: "Twin Dragon Bookends", blurb: "Sculpted black-obsidian and burnished-gold dragons.", core: false, unlock: "Storm & Scales Pack" },
  { id: "riders-steel-dagger", name: "Rider's Steel Dagger", blurb: "An ornate dark-hilted ceremonial dagger on a stand.", core: false, unlock: "Storm & Scales Pack" },
  { id: "charred-battle-codex", name: "Charred Battle Codex", blurb: "A weathered leather war grimoire with a gold clasp.", core: false, unlock: "Storm & Scales Pack" },
  { id: "stormglass-lantern", name: "Stormglass Lantern", blurb: "An iron lantern lit by flickering blue-gold lightning.", core: false, unlock: "Storm & Scales Pack" },
  { id: "golden-wax-seal", name: "Golden wax seal", blurb: "A rare seal for finishing a bingo line.", core: false, unlock: "Complete a Reading Bingo line" },
  { id: "crystal-snow-lantern", name: "Crystal snow lantern", blurb: "A glass lantern lit by a finished bingo line.", core: false, unlock: "Complete a Reading Bingo line" },
  { id: "shelf-pearls", name: "String of Pearls", blurb: "A trailing shelf plant in speckled ceramic.", core: true },
  { id: "shelf-fern", name: "Brass Potted Fern", blurb: "A miniature fern in a brass planter.", core: true },
  { id: "shelf-pothos", name: "Shelf pothos", blurb: "Trailing pothos for a wooden shelf.", core: true },
  { id: "shelf-succulent", name: "Shelf succulent", blurb: "A terracotta succulent for the shelf.", core: true },
];

export const SHELF_PLANTS = TRINKETS.filter((item) => item.id.startsWith("shelf-"));

export const PACK_TRINKET_IDS = TRINKETS.filter((item) => item.unlock?.includes("Pack")).map((item) => item.id);

export function templateById(id: string): RoomTemplate {
  return TEMPLATES.find((item) => item.id === id) ?? TEMPLATES[0];
}

export function wallColor(id: string): string {
  return WALLS.find((item) => item.id === id)?.color ?? "#efe6d6";
}

export function shelfTone(id: string): { color: string; edge: string; grain: string; recess: string } {
  return SHELVES.find((item) => item.id === id) ?? SHELVES[0];
}

export function lightingMode(id: string): "day" | "golden" | "night" {
  if (id === "golden") return "golden";
  if (id === "night" || id === "evening") return "night";
  return "day";
}

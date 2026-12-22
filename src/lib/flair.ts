export const SPRAYED_EDGES = [
  { id: "none", name: "None" },
  { id: "gold", name: "Gilded Gold" },
  { id: "crimson-ombre", name: "Crimson Ombre" },
  { id: "starry", name: "Starry Midnight" },
  { id: "floral", name: "Floral Stencil" },
  { id: "gothic-roses", name: "Gothic Roses" },
  { id: "dragon-scales", name: "Dragon Scales" },
  { id: "marbled-gold", name: "Marbled Gold" },
  { id: "watercolor-sunset", name: "Watercolor Sunset" },
  { id: "botanical-vines", name: "Botanical Vines" },
  { id: "custom", name: "Custom color" },
  { id: "botanical", name: "Botanical Floral" },
  { id: "galaxy", name: "Starry Galaxy" },
  { id: "marble", name: "Marbled Ink" },
  { id: "crimson", name: "Crimson Velvet" },
  { id: "emerald", name: "Emerald Foil" },
] as const;

export const FEATURED_SPRAYED_EDGES = SPRAYED_EDGES.filter((edge) => !["botanical", "galaxy", "marble", "crimson", "emerald"].includes(edge.id));

export const EDITION_TAGS = [
  { id: "standard", name: "Standard" },
  { id: "special_edition", name: "Special Edition" },
  { id: "fairyloot", name: "FairyLoot" },
  { id: "illumicrate", name: "Illumicrate" },
  { id: "owlcrate", name: "OwlCrate" },
  { id: "signed", name: "Signed" },
  { id: "numbered", name: "Numbered" },
  { id: "collectors_foil", name: "Collector's Foil" },
] as const;

export const DISPLAY_MODES = [
  { id: "spine", name: "Spine" },
  { id: "face", name: "Face Out" },
  { id: "edges", name: "Edges Out" },
] as const;

export type DisplayMode = (typeof DISPLAY_MODES)[number]["id"];

export const PAGE_TABS = [
  { id: "none", name: "None" },
  { id: "pastel", name: "Pastel" },
  { id: "earth", name: "Earth Tone" },
  { id: "autumn", name: "Autumn" },
  { id: "berry", name: "Berry" },
] as const;

export const TROPES = [
  "Cozy",
  "Atmospheric",
  "Slow Burn",
  "Enemies to Lovers",
  "Found Family",
  "Plot Twist",
  "Tearjerker",
  "Fast-Paced",
  "Dark Academia",
  "Speculative",
] as const;

export const EDGE_COLORS: Record<string, string[]> = {
  none: ["#f3ead8", "#e7dcc6"],
  gold: ["#f0d78c", "#c9a227", "#f7e7b0"],
  "crimson-ombre": ["#6d2430", "#c45c68", "#f0c2b8"],
  starry: ["#1c2744", "#6b4c9a", "#f0e2b8"],
  floral: ["#f4efe4", "#c76b7a", "#7d9a62"],
  "gothic-roses": ["#2a1218", "#8c2f3a", "#d7a0a8"],
  "dragon-scales": ["#1f4a3a", "#c9a227", "#3d9a6e"],
  "marbled-gold": ["#efe6d6", "#c9a227", "#8d8478"],
  "watercolor-sunset": ["#f0c27a", "#e07a5f", "#6b4c9a"],
  "botanical-vines": ["#dce8c8", "#3f6b45", "#c76b7a"],
  custom: ["#c9a227", "#f7e7b0"],
  botanical: ["#dce8c8", "#7d9a62", "#f4efe4", "#c76b7a"],
  galaxy: ["#1c2744", "#6b4c9a", "#f0e2b8", "#2a3d6b"],
  marble: ["#efe6d6", "#2a3036", "#c4b6a4", "#8d8478"],
  crimson: ["#8c2f3a", "#c45c68", "#6d2430"],
  emerald: ["#1f6b4a", "#3d9a6e", "#d4c07a"],
};

export const TAB_COLORS: Record<string, string[]> = {
  pastel: ["#f3c6d4", "#c9dff0", "#f6e3a8", "#d7c8ef"],
  earth: ["#c4a574", "#8d7048", "#d9cbb3", "#6f675e"],
  autumn: ["#c46a32", "#8c4a32", "#e0b15a", "#6d4c3d"],
  berry: ["#8c3a5a", "#c45c78", "#5c2e4a", "#e7b7c2"],
};

const EDGE_ALIASES: Record<string, string> = {
  botanical: "floral",
  galaxy: "starry",
  marble: "marbled-gold",
  crimson: "crimson-ombre",
  emerald: "dragon-scales",
};

export function edgePattern(kind: string): string {
  return EDGE_ALIASES[kind] ?? kind;
}

export function edgeFill(kind: string, custom = ""): string {
  if (kind === "custom" && /^#[0-9a-fA-F]{6}$/.test(custom)) return custom;
  return EDGE_COLORS[kind]?.[0] ?? EDGE_COLORS[edgePattern(kind)]?.[0] ?? "#f3ead8";
}

export function isSprayedEdge(value: string): boolean {
  return SPRAYED_EDGES.some((item) => item.id === value);
}

export function isEditionTag(value: string): boolean {
  return EDITION_TAGS.some((item) => item.id === value);
}

export function isDisplayMode(value: string): value is DisplayMode {
  return DISPLAY_MODES.some((item) => item.id === value);
}

export function resolveDisplayMode(displayMode: string | null | undefined, faceOut: boolean): DisplayMode {
  if (displayMode === "edges") return "edges";
  if (displayMode === "face") return "face";
  if (faceOut && (displayMode == null || displayMode === "" || displayMode === "spine")) return "face";
  return "spine";
}

export function isPageTabs(value: string): boolean {
  return PAGE_TABS.some((item) => item.id === value);
}

export function cleanEdgeColor(value: string): string {
  return /^#[0-9a-fA-F]{6}$/.test(value) ? value.toLowerCase() : "";
}

export function cleanTropes(values: string[]): string[] {
  const allowed = new Set<string>(TROPES);
  return [...new Set(values.filter((value) => allowed.has(value)))].slice(0, 8);
}

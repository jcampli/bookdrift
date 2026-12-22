export const SPRAYED_EDGES = [
  { id: "none", name: "None" },
  { id: "gold", name: "Gold Gilded" },
  { id: "botanical", name: "Botanical Floral" },
  { id: "galaxy", name: "Starry Galaxy" },
  { id: "marble", name: "Marbled Ink" },
  { id: "crimson", name: "Crimson Velvet" },
  { id: "emerald", name: "Emerald Foil" },
] as const;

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

export function isSprayedEdge(value: string): boolean {
  return SPRAYED_EDGES.some((item) => item.id === value);
}

export function isPageTabs(value: string): boolean {
  return PAGE_TABS.some((item) => item.id === value);
}

export function cleanTropes(values: string[]): string[] {
  const allowed = new Set<string>(TROPES);
  return [...new Set(values.filter((value) => allowed.has(value)))].slice(0, 8);
}

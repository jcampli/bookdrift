"use client";

import { memo, type MutableRefObject, type PointerEvent as ReactPointerEvent } from "react";
import type { BookView } from "@/lib/library";
import { TAB_COLORS, edgeFill, edgePattern } from "@/lib/flair";
import { hashString, readableInk, spineWidth } from "@/lib/palette";
import { lightingMode } from "@/lib/room-types";

export const STACK_LAYER = 13;

export function stackTop(base: number, layers: number): number {
  return base - layers * STACK_LAYER;
}

type DragState = { id: string; x: number; y: number; shelfId: string; slot: number; moved: boolean; dropOnly?: boolean };

type ShelfBookProps = {
  uid: string;
  book: BookView;
  x: number;
  slotWidth?: number;
  base?: number;
  y?: number;
  width?: number;
  height?: number;
  selected: boolean;
  activeId?: string | null;
  lighting?: string;
  interactive?: boolean;
  moveMode?: boolean;
  onSelect: (book: BookView) => void;
  drag: MutableRefObject<DragState | null>;
  shelfId: string;
  slot: number;
  companions?: BookView[];
  lean?: number;
};

const SPINE_FONTS = [
  "Georgia, serif",
  "Palatino Linotype, Palatino, serif",
  "Times New Roman, Times, serif",
  "Garamond, Georgia, serif",
];

function photoClipId(uid: string, itemId: string, kind: string): string {
  return `${uid}-${kind}-${itemId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
}

function sameBookArt(prev: BookView, next: BookView): boolean {
  return prev.itemId === next.itemId
    && prev.title === next.title
    && prev.coverUrl === next.coverUrl
    && prev.customSpineImage === next.customSpineImage
    && prev.customEdgesImage === next.customEdgesImage
    && prev.customCoverImage === next.customCoverImage
    && prev.sprayedEdge === next.sprayedEdge
    && prev.sprayedEdgeColor === next.sprayedEdgeColor
    && prev.pageTabs === next.pageTabs
    && prev.favoriteSeal === next.favoriteSeal
    && prev.format === next.format
    && prev.editionTag === next.editionTag
    && prev.pageCount === next.pageCount
    && prev.publisher === next.publisher
    && (prev.palette[0] ?? "") === (next.palette[0] ?? "");
}

function sameShelfBook(prev: ShelfBookProps, next: ShelfBookProps): boolean {
  if (!sameBookArt(prev.book, next.book)) return false;
  if ((prev.companions?.length ?? 0) !== (next.companions?.length ?? 0)) return false;
  if (prev.companions && next.companions) {
    for (let index = 0; index < prev.companions.length; index += 1) {
      if (!sameBookArt(prev.companions[index], next.companions[index])) return false;
    }
  }
  return prev.uid === next.uid
    && prev.x === next.x
    && prev.slotWidth === next.slotWidth
    && prev.base === next.base
    && prev.y === next.y
    && prev.width === next.width
    && prev.height === next.height
    && prev.selected === next.selected
    && prev.activeId === next.activeId
    && prev.lighting === next.lighting
    && prev.interactive === next.interactive
    && prev.moveMode === next.moveMode
    && prev.onSelect === next.onSelect
    && prev.drag === next.drag
    && prev.shelfId === next.shelfId
    && prev.slot === next.slot
    && prev.lean === next.lean;
}

function isSpecial(book: BookView): boolean {
  return book.format === "special_edition" || (Boolean(book.editionTag) && book.editionTag !== "standard");
}

function spineMaterial(book: BookView): "cloth" | "linen" | "matte" | "leather" | "foil" {
  const hash = hashString(book.title + book.itemId);
  if (isSpecial(book)) return hash % 2 === 0 ? "foil" : "leather";
  if (book.format === "paperback" || book.format === "audiobook" || book.format === "kindle") return "matte";
  return hash % 2 === 0 ? "cloth" : "linen";
}

export function shelfBookMetrics(book: BookView) {
  const hash = hashString(book.title + book.itemId);
  let width = Math.max(13, Math.min(30, spineWidth(book.pageCount) * 0.66));
  let height = 74 + (hash % 14);
  if (book.format === "hardcover" || book.format === "special_edition") {
    width += 1.4;
    height += 3;
  } else if (book.format === "paperback") {
    width -= 0.6;
    height -= 3;
  }
  if (isSpecial(book)) height += 1;
  return {
    width: Math.max(12, Math.min(32, width)),
    height: Math.max(68, Math.min(94, height)),
    material: spineMaterial(book),
    hash,
  };
}

function lightBits(lighting?: string) {
  const mode = lightingMode(lighting ?? "day");
  if (mode === "night") {
    return { shadow: "rgba(2,4,10,0.72)", wall: "rgba(2,4,10,0.50)", rim: "rgba(255,214,160,0.26)", lift: 0.78 };
  }
  if (mode === "golden") {
    return { shadow: "rgba(42,20,6,0.58)", wall: "rgba(54,24,8,0.40)", rim: "rgba(255,214,140,0.48)", lift: 1 };
  }
  return { shadow: "rgba(24,12,6,0.50)", wall: "rgba(24,12,6,0.34)", rim: "rgba(255,248,232,0.38)", lift: 1 };
}

function shade(hex: string, factor: number): string {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return hex;
  const mix = (channel: number) => Math.max(0, Math.min(255, Math.round(channel * factor)));
  const r = mix(parseInt(clean.slice(0, 2), 16));
  const g = mix(parseInt(clean.slice(2, 4), 16));
  const b = mix(parseInt(clean.slice(4, 6), 16));
  return `#${[r, g, b].map((value) => value.toString(16).padStart(2, "0")).join("")}`;
}

function bindingColor(book: BookView): string {
  const base = book.palette[0] ?? "#6d4c3d";
  return shade(base, isSpecial(book) ? 0.62 : 0.72);
}

function beginDrag(
  event: ReactPointerEvent<SVGGElement>,
  book: BookView,
  props: Pick<ShelfBookProps, "interactive" | "moveMode" | "activeId" | "drag" | "onSelect" | "shelfId" | "slot">,
) {
  if (!props.interactive) return;
  event.stopPropagation();
  event.currentTarget.ownerSVGElement?.setPointerCapture(event.pointerId);
  if (props.moveMode && props.activeId && props.activeId !== book.itemId) {
    props.drag.current = { id: book.itemId, x: event.clientX, y: event.clientY, shelfId: props.shelfId, slot: props.slot, moved: false, dropOnly: true };
    return;
  }
  props.drag.current = { id: book.itemId, x: event.clientX, y: event.clientY, shelfId: props.shelfId, slot: props.slot, moved: false };
  props.onSelect(book);
}

function textureId(uid: string, material: string): string {
  if (material === "linen") return `${uid}-linen`;
  if (material === "matte") return `${uid}-papergrain`;
  if (material === "leather") return `${uid}-leather`;
  if (material === "foil") return `${uid}-cloth`;
  return `${uid}-cloth`;
}

function fitSpineTitle(title: string, height: number, width: number): { text: string; size: number } {
  const usable = Math.max(28, height - 26);
  const sizes = width < 15 ? [6.4, 5.9, 5.4, 5] : [7.4, 6.8, 6.3, 5.8, 5.4];
  for (const size of sizes) {
    const max = Math.floor(usable / (size * 0.47));
    if (title.length <= max) return { text: title, size };
  }
  const size = sizes[sizes.length - 1];
  const max = Math.max(8, Math.floor(usable / (size * 0.47)));
  if (title.length <= max) return { text: title, size };
  return { text: `${title.slice(0, max - 1)}…`, size };
}

function fitStackTitle(title: string, width: number): string {
  const max = Math.max(7, Math.floor((width - 12) / 2.85));
  if (title.length <= max) return title;
  return title.slice(0, max);
}

function starMark(cx: number, cy: number, r: number): string {
  return `M${cx} ${cy - r} L${cx + r * 0.28} ${cy - r * 0.28} L${cx + r} ${cy} L${cx + r * 0.28} ${cy + r * 0.28} L${cx} ${cy + r} L${cx - r * 0.28} ${cy + r * 0.28} L${cx - r} ${cy} L${cx - r * 0.28} ${cy - r * 0.28} Z`;
}

function PaperLeaves({ uid, x, y, w, h, seed, across = false }: { uid: string; x: number; y: number; w: number; h: number; seed: number; across?: boolean }) {
  const span = across ? h : w;
  const groups = Math.max(3, Math.round(span / (across ? 1.7 : 4.4)));
  const groupSize = span / groups;
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} fill={`url(#${uid}-paper-tone)`} />
      <rect x={x} y={y} width={w} height={h} fill={`url(#${uid}-fiber)`} opacity="0.95" />
      {Array.from({ length: groups }).map((_, index) => {
        const warm = ((seed + index * 5) % 4) - 1.5;
        if (across) {
          const gy = y + index * groupSize;
          return (
            <g key={index}>
              <rect x={x} y={gy} width={w} height={groupSize} fill={warm > 0 ? "rgba(255,248,236,0.16)" : "rgba(122,88,52,0.08)"} />
              <rect x={x} y={gy} width={w} height={Math.min(0.85, groupSize * 0.34)} fill="rgba(74,50,28,0.34)" />
              <path d={`M${x + 0.2} ${gy + groupSize * 0.42} H${x + w - 0.2}`} stroke="rgba(120,88,54,0.2)" strokeWidth="0.28" />
              <path d={`M${x + 0.2} ${gy + groupSize * 0.7} H${x + w - 0.2}`} stroke="rgba(255,248,236,0.28)" strokeWidth="0.24" />
            </g>
          );
        }
        const gx = x + index * groupSize;
        const deckle = ((seed + index * 3) % 5) * 0.08;
        return (
          <g key={index}>
            <rect x={gx} y={y} width={groupSize + 0.15} height={h} fill={warm > 0 ? "rgba(255,248,236,0.18)" : "rgba(118,84,48,0.09)"} />
            <rect x={gx} y={y} width={Math.min(1.05, groupSize * 0.28)} height={h} fill="rgba(68,46,26,0.38)" />
            <path d={`M${gx + groupSize * 0.4} ${y + 0.3} V${y + h - 0.3}`} stroke="rgba(124,90,54,0.22)" strokeWidth="0.3" />
            <path d={`M${gx + groupSize * 0.68 + deckle} ${y + 0.4} V${y + h - 0.4}`} stroke="rgba(255,248,236,0.32)" strokeWidth="0.26" />
          </g>
        );
      })}
      <rect x={x} y={y} width={w} height={Math.min(4.2, h * 0.1)} fill="rgba(78,54,30,0.18)" />
      <rect x={x} y={y + h - Math.min(4.6, h * 0.11)} width={w} height={Math.min(4.6, h * 0.11)} fill="rgba(70,46,26,0.22)" />
      {!across && <path d={`M${x} ${y + 0.6} Q${x + w * 0.28} ${y - 0.4} ${x + w * 0.55} ${y + 0.7} T${x + w} ${y + 0.4}`} fill="none" stroke="rgba(255,250,240,0.55)" strokeWidth="0.7" />}
    </g>
  );
}

function SprayedArt({ book, uid, x, y, w, h }: { book: BookView; uid: string; x: number; y: number; w: number; h: number }) {
  const pattern = edgePattern(book.sprayedEdge);
  const paint = edgeFill(book.sprayedEdge, book.sprayedEdgeColor);
  const wash = pattern === "gold" ? `url(#${uid}-gold-foil)` : pattern === "crimson-ombre" || pattern === "crimson" ? `url(#${uid}-edge-crimson)` : pattern === "watercolor-sunset" ? `url(#${uid}-edge-sunset)` : pattern === "starry" ? `url(#${uid}-edge-starry)` : pattern === "gothic-roses" ? "#2a1218" : pattern === "floral" || pattern === "botanical-vines" ? "#f3ead8" : pattern === "dragon-scales" ? "#1c4638" : pattern === "marbled-gold" ? "#f0e6d4" : paint;
  const narrow = w < 11;
  const short = h < 16;
  const clipId = photoClipId(uid, `${book.itemId}-${Math.round(x)}-${Math.round(y)}`, "spray");
  const washOpacity = pattern === "gold" ? 0.94 : pattern === "floral" || pattern === "botanical-vines" || pattern === "marbled-gold" ? 0.62 : pattern === "custom" ? 0.74 : 0.88;
  const bloom = pattern === "gothic-roses" ? "#d7a0a8" : "#c76b7a";
  const vine = pattern === "gothic-roses" ? "#8c2f3a" : "#3f6b45";
  return (
    <g>
      <clipPath id={clipId}>
        <rect x={x} y={y} width={w} height={h} />
      </clipPath>
      <g clipPath={`url(#${clipId})`}>
        <rect x={x} y={y} width={w} height={h} fill={wash} opacity={washOpacity} />
        {pattern === "gold" && (
          <g>
            <rect x={x + w * 0.16} y={y} width={Math.max(1.6, w * 0.14)} height={h} fill="#fff8dc" opacity="0.5" />
            <rect x={x + w * 0.7} y={y} width={Math.max(1, w * 0.08)} height={h} fill="#7a5414" opacity="0.28" />
            <path d={`M${x + 0.8} ${y + h * 0.12} H${x + w - 0.8}`} stroke="#fff6d0" strokeWidth="0.55" opacity="0.55" />
            <path d={`M${x + 0.8} ${y + h * 0.86} H${x + w - 0.8}`} stroke="#6e4c12" strokeWidth="0.5" opacity="0.4" />
          </g>
        )}
        {pattern === "starry" && !short && (
          <g>
            <circle cx={x + w * 0.38} cy={y + h * 0.16} r={Math.min(narrow ? 2.4 : 5.2, w * 0.28)} fill="#f6e7b0" />
            <circle cx={x + w * 0.5} cy={y + h * 0.145} r={Math.min(narrow ? 1.8 : 4.1, w * 0.22)} fill="#1a2238" />
            {!narrow && (
              <>
                <circle cx={x + w * 0.72} cy={y + h * 0.3} r="2.1" fill="#f4efe4" opacity="0.9" />
                <circle cx={x + w * 0.78} cy={y + h * 0.29} r="1.6" fill="#243056" />
                <path d={`M${x + w * 0.18} ${y + h * 0.4} L${x + w * 0.4} ${y + h * 0.34} L${x + w * 0.62} ${y + h * 0.46} L${x + w * 0.34} ${y + h * 0.56}`} fill="none" stroke="#f0e2b8" strokeWidth="0.7" />
                <path d={`M${x + w * 0.28} ${y + h * 0.7} L${x + w * 0.5} ${y + h * 0.64} L${x + w * 0.74} ${y + h * 0.76} L${x + w * 0.46} ${y + h * 0.86}`} fill="none" stroke="#f0e2b8" strokeWidth="0.6" opacity="0.85" />
              </>
            )}
            {[[0.2, 0.48], [0.62, 0.52], [0.8, 0.42], [0.3, 0.78], [0.55, 0.88], [0.74, 0.7], [0.42, 0.64]].map(([px, py], index) => (
              <path key={index} d={starMark(x + w * px, y + h * py, index % 2 ? 1.15 : 1.8)} fill={index % 3 === 0 ? "#f3e0a0" : "#f7f1e6"} />
            ))}
          </g>
        )}
        {(pattern === "floral" || pattern === "botanical-vines" || pattern === "gothic-roses") && !short && (
          <g>
            <path d={`M${x + w * 0.5} ${y + 1.2} C${x + w * 0.12} ${y + h * 0.18}, ${x + w * 0.9} ${y + h * 0.34}, ${x + w * 0.42} ${y + h * 0.52} S${x + w * 0.86} ${y + h * 0.78}, ${x + w * 0.48} ${y + h - 1.2}`} stroke={vine} strokeWidth={narrow ? 0.8 : 1.35} fill="none" />
            {!narrow && (
              <>
                <ellipse cx={x + w * 0.28} cy={y + h * 0.24} rx="3.1" ry="1.6" fill="#6f9458" transform={`rotate(-32 ${x + w * 0.28} ${y + h * 0.24})`} />
                <ellipse cx={x + w * 0.72} cy={y + h * 0.4} rx="3.2" ry="1.6" fill="#5f8a52" transform={`rotate(28 ${x + w * 0.72} ${y + h * 0.4})`} />
                <ellipse cx={x + w * 0.3} cy={y + h * 0.66} rx="2.8" ry="1.5" fill="#7d9a62" transform={`rotate(-18 ${x + w * 0.3} ${y + h * 0.66})`} />
                <circle cx={x + w * 0.4} cy={y + h * 0.34} r="2.5" fill={bloom} />
                <circle cx={x + w * 0.4} cy={y + h * 0.34} r="1.1" fill={pattern === "gothic-roses" ? "#6d2430" : "#f4d2c8"} />
                <circle cx={x + w * 0.62} cy={y + h * 0.58} r="2.7" fill={pattern === "gothic-roses" ? "#8c2f3a" : bloom} />
                <circle cx={x + w * 0.62} cy={y + h * 0.58} r="1.15" fill="#f6e2c8" />
                <circle cx={x + w * 0.46} cy={y + h * 0.8} r="2.2" fill={bloom} />
              </>
            )}
          </g>
        )}
        {pattern === "dragon-scales" && Array.from({ length: short ? 2 : narrow ? 7 : 11 }).map((_, index) => {
          const rowY = y + 3 + index * ((h - 6) / (short ? 2 : narrow ? 7 : 11));
          const shift = index % 2 ? w * 0.18 : 0;
          return <path key={index} d={`M${x + 0.3 + shift} ${rowY} q${w * 0.22} ${Math.min(4.2, h * 0.06)} ${w * 0.42} 0 q${w * 0.22} ${Math.min(4.2, h * 0.06)} ${w * 0.4} 0`} stroke="#e6c98a" strokeWidth="0.8" fill="none" opacity="0.92" />;
        })}
        {pattern === "marbled-gold" && (
          <g>
            <path d={`M${x + 0.6} ${y + 2} C${x + w} ${y + h * 0.18}, ${x} ${y + h * 0.4}, ${x + w - 0.6} ${y + h * 0.58} S${x + 0.4} ${y + h * 0.82}, ${x + w * 0.5} ${y + h}`} stroke="#c9a227" strokeWidth={narrow ? 0.8 : 1.3} fill="none" />
            <path d={`M${x + w - 0.6} ${y + 5} C${x} ${y + h * 0.28}, ${x + w} ${y + h * 0.52}, ${x + 0.8} ${y + h * 0.78}`} stroke="#6f675e" strokeWidth="0.8" fill="none" opacity="0.85" />
            {!narrow && <path d={`M${x + w * 0.2} ${y + 1} C${x + w * 0.8} ${y + h * 0.22}, ${x + w * 0.1} ${y + h * 0.48}, ${x + w * 0.7} ${y + h * 0.9}`} stroke="#efe2b0" strokeWidth="0.7" fill="none" opacity="0.8" />}
          </g>
        )}
        {(pattern === "watercolor-sunset" || pattern === "crimson-ombre") && !short && (
          <g opacity="0.55">
            <ellipse cx={x + w * 0.35} cy={y + h * 0.22} rx={w * 0.55} ry={h * 0.12} fill={pattern === "crimson-ombre" ? "#f6d2c8" : "#f6d48a"} />
            <ellipse cx={x + w * 0.7} cy={y + h * 0.58} rx={w * 0.5} ry={h * 0.14} fill={pattern === "crimson-ombre" ? "#a33d4c" : "#d46858"} />
            <ellipse cx={x + w * 0.4} cy={y + h * 0.84} rx={w * 0.52} ry={h * 0.12} fill={pattern === "crimson-ombre" ? "#5c1c28" : "#5c3d86"} />
          </g>
        )}
        {pattern === "crimson-ombre" && !narrow && !short && (
          <path d={`M${x + w * 0.5} ${y + h * 0.18} C${x + w * 0.22} ${y + h * 0.32}, ${x + w * 0.78} ${y + h * 0.48}, ${x + w * 0.46} ${y + h * 0.7}`} stroke="#f6ddd4" strokeWidth="0.7" fill="none" opacity="0.55" />
        )}
        <rect x={x} y={y} width={w} height={h} fill={`url(#${uid}-signatures)`} opacity={pattern === "gold" ? 0.22 : 0.34} />
        <rect x={x} y={y} width={w} height={h} fill={`url(#${uid}-fiber)`} opacity="0.28" />
      </g>
    </g>
  );
}

export const SpineBook = memo(function SpineBook(props: ShelfBookProps & { base: number }) {
  const { uid, book, x, slotWidth = 40, base, selected, lighting, lean = 0 } = props;
  const metrics = shelfBookMetrics(book);
  const width = Math.min(metrics.width, Math.max(12, slotWidth - 3));
  const height = metrics.height;
  const material = metrics.material;
  const y = base - height;
  const left = x + (slotWidth - width) / 2;
  const fill = book.palette[0] ?? "#6d4c3d";
  const special = isSpecial(book);
  const foil = material === "foil" || special;
  const ink = foil ? "#f3ddb0" : readableInk(fill);
  const spinePhoto = book.customSpineImage || "";
  const clipId = photoClipId(uid, book.itemId, "spine");
  const light = lightBits(lighting);
  const font = SPINE_FONTS[metrics.hash % SPINE_FONTS.length];
  const fitted = fitSpineTitle(book.title, height, width);
  const hardcover = book.format === "hardcover" || book.format === "special_edition" || special;
  return (
    <g onPointerDown={(event) => beginDrag(event, book, props)} transform={lean ? `rotate(${lean} ${left + width / 2} ${base})` : undefined}>
      <ellipse cx={left + width / 2 + 1.2} cy={base + 1.2} rx={width * 0.58} ry="2.1" fill={light.shadow} />
      <rect x={left + 1.6} y={y + 2.4} width={width} height={height - 1} rx="1.6" fill={light.wall} />
      {hardcover && <rect x={left - 0.4} y={y - 1.1} width={width + 0.8} height="2.2" rx="0.4" fill={fill} opacity="0.92" />}
      <PaperLeaves uid={uid} x={left + 0.6} y={y - 1.7} w={width - 1.2} h={2.5} seed={metrics.hash} across />
      {book.sprayedEdge !== "none" && <rect x={left + 0.8} y={y - 1.7} width={width - 1.6} height="1.1" fill={edgeFill(book.sprayedEdge, book.sprayedEdgeColor)} opacity="0.55" />}
      <rect x={left + 1.1} y={y - 0.15} width={width - 2.2} height="1.2" fill={special ? "#c4a46a" : "#d9c7a4"} />
      {spinePhoto ? (
        <>
          <clipPath id={clipId}>
            <rect x={left} y={y} width={width} height={height} rx="1.5" />
          </clipPath>
          <image data-copy-photo="spine" href={spinePhoto} x={left} y={y} width={width} height={height} preserveAspectRatio="xMidYMid slice" clipPath={`url(#${clipId})`} />
        </>
      ) : (
        <rect x={left} y={y} width={width} height={height} rx="1.5" fill={fill} />
      )}
      <rect x={left} y={y} width={width} height={height} rx="1.5" fill={`url(#${textureId(uid, material)})`} opacity={material === "matte" ? 0.7 : 0.82} />
      <rect x={left} y={y} width={width} height={height} rx="1.5" fill={`url(#${uid}-weave)`} opacity={material === "leather" ? 0.18 : 0.34} />
      <rect x={left} y={y} width={width} height={height} rx="1.5" fill={`url(#${uid}-spine-curve)`} />
      <rect x={left} y={y} width={width} height={height} rx="1.5" fill={`url(#${uid}-spine-crown)`} />
      <rect x={left + 0.4} y={y + 1.2} width="1.1" height={height - 2.4} fill="rgba(18,10,6,0.38)" />
      <rect x={left + width - 1.5} y={y + 1.2} width="1.1" height={height - 2.4} fill="rgba(18,10,6,0.34)" />
      <rect x={left + 1.7} y={y + 2} width="1.3" height={height - 4} fill={light.rim} opacity={light.lift} />
      <rect x={left + 1.2} y={y + 1.4} width={width - 2.4} height="2.6" fill="rgba(255,244,220,0.22)" />
      <rect x={left + 1.2} y={y + height - 3.8} width={width - 2.4} height="2.4" fill="rgba(40,24,12,0.22)" />
      {hardcover && <rect x={left + 2} y={y + 6.2} width={width - 4} height="0.55" fill={foil ? "#f0d78c" : "rgba(255,236,200,0.28)"} />}
      {book.format === "paperback" && <rect x={left + width * 0.62} y={y + 3} width="0.6" height={height - 6} fill="rgba(20,12,8,0.16)" />}
      {foil && (
        <>
          <rect x={left + 2.2} y={y + 9} width={width - 4.4} height="0.7" fill="#e6c98a" opacity="0.9" />
          <rect x={left + 2.2} y={y + height - 12} width={width - 4.4} height="0.7" fill="#e6c98a" opacity="0.85" />
          <path d={`M${left + width / 2} ${y + 14} l1.3 1.6 -1.3 1.6 -1.3 -1.6 Z`} fill="#f3e0a0" opacity="0.85" />
          <rect x={left + 1.4} y={y + 7} width={width - 2.8} height={height - 16} fill={`url(#${uid}-foil-sheen)`} opacity="0.5" />
        </>
      )}
      {(hardcover || material === "leather" || special) && [0.2, 0.38, 0.56, 0.74].map((stop) => (
        <g key={stop}>
          <ellipse cx={left + width / 2} cy={y + height * stop} rx={Math.max(2.6, width * 0.36)} ry="1.55" fill="rgba(16,8,4,0.32)" />
          <ellipse cx={left + width / 2} cy={y + height * stop - 0.55} rx={Math.max(2.2, width * 0.3)} ry="0.7" fill="rgba(255,236,200,0.28)" />
        </g>
      ))}
      {!spinePhoto && (
        <text
          transform={`rotate(-90 ${left + width / 2} ${y + height / 2 + 1})`}
          x={left + width / 2}
          y={y + height / 2 + 1}
          textAnchor="middle"
          dominantBaseline="middle"
          fill={ink}
          fontSize={Math.min(fitted.size, Math.max(5, width - 6))}
          fontFamily={font}
          letterSpacing="0.12"
        >
          {fitted.text}
        </text>
      )}
      <circle cx={left + width / 2} cy={y + height - 5.2} r="1.15" fill={foil ? "#e6c98a" : "rgba(255,244,226,0.55)"} />
      {book.pageTabs !== "none" && (TAB_COLORS[book.pageTabs] ?? []).slice(0, 3).map((color, index) => (
        <rect key={color} x={left + width - 0.4} y={y + 14 + index * 9} width="3.4" height="6" rx="0.6" fill={color} />
      ))}
      {book.favoriteSeal && (
        <g>
          <circle cx={left + width / 2} cy={y + 8} r="4.4" fill="#c9a227" />
          <text x={left + width / 2} y={y + 10.2} textAnchor="middle" fontSize="5.5" fill="#6d4c12">★</text>
        </g>
      )}
      {selected && <rect x={left - 1} y={y - 2} width={width + 2} height={height + 3} rx="2" fill="none" stroke="#8c4a32" strokeWidth="1.4" />}
    </g>
  );
}, sameShelfBook);

export const FaceBook = memo(function FaceBook(props: ShelfBookProps & { y: number; width: number; height: number }) {
  const { uid, book, x, y, width, height, selected, lighting } = props;
  const edge = Math.max(7, Math.round(width * 0.15));
  const cover = book.customCoverImage || book.coverUrl;
  const light = lightBits(lighting);
  const hardcover = book.format !== "paperback";
  const clipId = photoClipId(uid, book.itemId, "face");
  return (
    <g onPointerDown={(event) => beginDrag(event, book, props)}>
      <ellipse cx={x + width / 2 + 3} cy={y + height + 2.4} rx={width * 0.46} ry="2.8" fill={light.shadow} />
      <rect x={x + 3.5} y={y + 3} width={width + edge} height={height} rx="1" fill={light.wall} />
      <polygon points={`${x + width - 0.4},${y + 1.2} ${x + width + edge},${y + 3.4} ${x + width + edge},${y + height + 1.2} ${x + width - 0.4},${y + height}`} fill={`url(#${uid}-paper-tone)`} />
      <PaperLeaves uid={uid} x={x + width} y={y + 3} w={edge} h={height - 3} seed={hashString(book.itemId)} />
      {book.sprayedEdge !== "none" && <SprayedArt book={book} uid={uid} x={x + width + 0.3} y={y + 4} w={Math.max(3.5, edge - 0.8)} h={height - 6} />}
      <rect x={x + width} y={y + 3} width="1.3" height={height - 3} fill="rgba(28,16,10,0.28)" />
      <PaperLeaves uid={uid} x={x + 1} y={y - 1.7} w={width - 1} h={2.3} seed={hashString(book.title)} across />
      {book.sprayedEdge !== "none" && <rect x={x + 1.2} y={y - 1.6} width={width - 1.4} height="0.9" fill={edgeFill(book.sprayedEdge, book.sprayedEdgeColor)} opacity="0.5" />}
      <clipPath id={clipId}>
        <rect x={x} y={y} width={width} height={height} rx={hardcover ? 0.8 : 0.4} />
      </clipPath>
      {cover ? (
        <image data-copy-photo={book.customCoverImage ? "cover" : undefined} href={cover} x={x} y={y} width={width} height={height} preserveAspectRatio="xMidYMid slice" clipPath={`url(#${clipId})`} />
      ) : (
        <rect x={x} y={y} width={width} height={height} fill={book.palette[0]} />
      )}
      {!cover && <rect x={x} y={y} width={width} height={height} fill={`url(#${textureId(uid, spineMaterial(book))})`} opacity="0.35" />}
      <rect x={x} y={y} width={width} height={height} fill={`url(#${uid}-sheen)`} opacity={book.format === "paperback" ? 0.45 : 0.8} />
      <rect x={x} y={y} width="2.4" height={height} fill="rgba(28,16,10,0.34)" />
      <rect x={x + 2.4} y={y + 1} width="1" height={height - 2} fill="rgba(255,244,226,0.22)" />
      <rect x={x + width - 1.1} y={y} width="1.1" height={height} fill="rgba(28,16,10,0.18)" />
      {hardcover && <rect x={x} y={y} width={width} height="1.1" fill="rgba(255,246,230,0.18)" />}
      {book.pageTabs !== "none" && (TAB_COLORS[book.pageTabs] ?? []).slice(0, 3).map((color, index) => (
        <rect key={color} x={x + width + 1.2} y={y + 16 + index * 11} width="5" height="7" rx="0.8" fill={color} />
      ))}
      {book.favoriteSeal && (
        <g>
          <circle cx={x + width - 11} cy={y + 12} r="7" fill="#c9a227" />
          <text x={x + width - 11} y={y + 14.6} textAnchor="middle" fontSize="7.5" fill="#6d4c12">★</text>
        </g>
      )}
      {selected && <rect x={x - 1} y={y - 2} width={width + edge + 2} height={height + 4} fill="none" stroke="#8c4a32" strokeWidth="1.5" />}
    </g>
  );
}, sameShelfBook);

export const BookStack = memo(function BookStack(props: ShelfBookProps & { base: number }) {
  const { uid, book, companions = [], x, slotWidth = 40, base, selected, lighting } = props;
  const layers = [book, ...companions].slice(0, 4);
  const top = stackTop(base, layers.length);
  const light = lightBits(lighting);
  return (
    <g onPointerDown={(event) => beginDrag(event, book, props)}>
      <ellipse cx={x + slotWidth / 2} cy={base + 1.1} rx={slotWidth * 0.46} ry="2.3" fill={light.shadow} />
      {layers.map((layer, index) => {
        const hash = hashString(layer.itemId);
        const shift = ((hash % 5) - 2) * 0.7;
        const y = base - (index + 1) * STACK_LAYER;
        const fill = layer.palette[0] ?? "#6d4c3d";
        const material = spineMaterial(layer);
        const left = x + 1.2 + shift;
        const width = slotWidth - 4.5;
        const title = fitStackTitle(layer.title, width);
        return (
          <g key={layer.itemId}>
            <rect x={left + 1.1} y={y + 1.6} width={width} height={STACK_LAYER - 0.6} rx="1" fill={light.wall} />
            <rect x={left - 0.3} y={y} width={width + 0.6} height="1.7" fill={shade(fill, 0.78)} />
            <rect x={left} y={y + 1.4} width={width} height={STACK_LAYER - 2.8} rx="0.7" fill={fill} />
            <rect x={left} y={y + 1.4} width={width} height={STACK_LAYER - 2.8} fill={`url(#${textureId(uid, material)})`} opacity="0.42" />
            <rect x={left} y={y + 1.4} width={width} height={STACK_LAYER - 2.8} fill={`url(#${uid}-stack-curve)`} />
            <rect x={left + 0.5} y={y + 2.1} width="1.1" height={STACK_LAYER - 4.2} fill="rgba(18,10,6,0.28)" />
            <PaperLeaves uid={uid} x={left + width - 7.2} y={y + 2.3} w={6.2} h={STACK_LAYER - 4.6} seed={hash} />
            {layer.sprayedEdge !== "none" && <SprayedArt book={layer} uid={uid} x={left + width - 7.1} y={y + 2.4} w={6} h={STACK_LAYER - 4.8} />}
            <rect x={left + width - 7.2} y={y + 2.3} width="1" height={STACK_LAYER - 4.6} fill="rgba(28,16,10,0.28)" />
            <rect x={left} y={y + STACK_LAYER - 1.8} width={width} height="1.5" fill={shade(fill, 0.7)} />
            <rect x={left} y={y + STACK_LAYER - 1.5} width={width} height="1.5" fill="rgba(18,10,6,0.30)" />
            {title && (
              <text x={left + 3.2} y={y + 8.8} fontSize="5.5" fill={readableInk(fill)} fontFamily={SPINE_FONTS[hash % SPINE_FONTS.length]}>
                {title}
              </text>
            )}
          </g>
        );
      })}
      {selected && <rect x={x} y={top - 2} width={slotWidth} height={base - top + 3} fill="none" stroke="#8c4a32" strokeWidth="1.4" />}
    </g>
  );
}, sameShelfBook);

export const EdgesBook = memo(function EdgesBook(props: ShelfBookProps & { base: number }) {
  const { uid, book, x, slotWidth = 40, base, selected, lighting } = props;
  const width = Math.min(38, Math.max(26, slotWidth - 2));
  const height = book.format === "paperback" ? 78 : 86;
  const left = x + (slotWidth - width) / 2;
  const y = base - height;
  const board = bindingColor(book);
  const sprayed = book.sprayedEdge !== "none";
  const light = lightBits(lighting);
  const seed = hashString(book.itemId + book.title);
  const boardW = book.format === "paperback" ? 3.4 : 4.6;
  const pageX = left + boardW;
  const pageW = width - boardW * 2;
  const pageY = y + 3.6;
  const pageH = height - 7.2;
  return (
    <g onPointerDown={(event) => beginDrag(event, book, props)}>
      <ellipse cx={left + width / 2 + 0.8} cy={base + 1.3} rx={width * 0.54} ry="2.3" fill={light.shadow} />
      <rect x={left + 2} y={y + 2.4} width={width} height={height - 1} rx="1" fill={light.wall} />
      <rect x={left} y={y} width={width} height={height} rx="1.1" fill={board} />
      <rect x={left} y={y} width={width} height={height} rx="1.1" fill={`url(#${textureId(uid, spineMaterial(book))})`} opacity="0.46" />
      <rect x={left} y={y} width={boardW} height={height} fill={`url(#${uid}-board-edge)`} />
      <rect x={left + width - boardW} y={y} width={boardW} height={height} fill={`url(#${uid}-board-edge)`} />
      <rect x={left} y={y} width={width} height="3.4" fill={shade(board, 1.12)} />
      <rect x={left} y={y + height - 3.4} width={width} height="3.4" fill={shade(board, 0.72)} />
      <PaperLeaves uid={uid} x={pageX} y={pageY} w={pageW} h={pageH} seed={seed} />
      {book.customEdgesImage ? (
        <>
          <clipPath id={photoClipId(uid, book.itemId, "edges")}>
            <rect x={pageX} y={pageY} width={pageW} height={pageH} />
          </clipPath>
          <image data-copy-photo="edges" href={book.customEdgesImage} x={pageX} y={pageY} width={pageW} height={pageH} preserveAspectRatio="xMidYMid slice" clipPath={`url(#${photoClipId(uid, book.itemId, "edges")})`} />
        </>
      ) : sprayed ? (
        <SprayedArt book={book} uid={uid} x={pageX} y={pageY} w={pageW} h={pageH} />
      ) : null}
      <rect x={pageX} y={pageY} width="3.2" height={pageH} fill="rgba(22,12,8,0.5)" />
      <rect x={pageX + pageW - 2.8} y={pageY} width="2.8" height={pageH} fill="rgba(22,12,8,0.4)" />
      <rect x={pageX} y={pageY} width={pageW} height="3.4" fill="rgba(22,12,8,0.34)" />
      <rect x={pageX} y={pageY + pageH - 3.2} width={pageW} height="3.2" fill="rgba(22,12,8,0.3)" />
      <rect x={left} y={y} width={boardW} height={height} fill="rgba(255,236,200,0.08)" />
      <rect x={left + width - boardW} y={y} width={boardW} height={height} fill="rgba(12,8,4,0.16)" />
      <path d={`M${pageX} ${pageY + 0.4} Q${pageX + pageW * 0.3} ${pageY - 0.3} ${pageX + pageW * 0.55} ${pageY + 0.5} T${pageX + pageW} ${pageY + 0.3}`} fill="none" stroke="rgba(255,248,236,0.35)" strokeWidth="0.6" />
      <rect x={left + 0.6} y={y + 0.5} width={width - 1.2} height="1.1" fill={light.rim} opacity="0.7" />
      {isSpecial(book) && <rect x={left + boardW} y={y + height - 2.6} width={width - boardW * 2} height="1.1" fill="#d4af37" opacity="0.9" />}
      {selected && <rect x={left - 1} y={y - 1} width={width + 2} height={height + 2} rx="1.4" fill="none" stroke="#8c4a32" strokeWidth="1.4" />}
    </g>
  );
}, sameShelfBook);

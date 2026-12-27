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
    && prev.slot === next.slot;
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

export const SpineBook = memo(function SpineBook(props: ShelfBookProps & { base: number }) {
  const { uid, book, x, slotWidth = 40, base, selected, lighting } = props;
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
    <g onPointerDown={(event) => beginDrag(event, book, props)}>
      <ellipse cx={left + width / 2 + 1.2} cy={base + 1.2} rx={width * 0.58} ry="2.1" fill={light.shadow} />
      <rect x={left + 1.6} y={y + 2.4} width={width} height={height - 1} rx="1.6" fill={light.wall} />
      {hardcover && <rect x={left - 0.4} y={y - 1.1} width={width + 0.8} height="2.2" rx="0.4" fill={fill} opacity="0.92" />}
      <rect x={left + 0.6} y={y - 1.6} width={width - 1.2} height="2.4" rx="0.4" fill="#e7dcc6" />
      <rect x={left + 0.8} y={y - 1.3} width={width - 1.6} height="1.5" fill={`url(#${uid}-pages-across)`} opacity="0.9" />
      <rect x={left + 1.1} y={y - 0.2} width={width - 2.2} height="1.3" fill={special ? "#c4a46a" : "#d9c7a4"} />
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
      <rect x={left} y={y} width={width} height={height} rx="1.5" fill={`url(#${textureId(uid, material)})`} opacity={material === "matte" ? 0.55 : 0.42} />
      <rect x={left} y={y} width={width} height={height} rx="1.5" fill={`url(#${uid}-spine-curve)`} />
      <rect x={left} y={y} width={width} height={height} rx="1.5" fill={`url(#${uid}-spine-crown)`} />
      <rect x={left + 0.4} y={y + 1.2} width="1.1" height={height - 2.4} fill="rgba(18,10,6,0.38)" />
      <rect x={left + width - 1.5} y={y + 1.2} width="1.1" height={height - 2.4} fill="rgba(18,10,6,0.34)" />
      <rect x={left + 1.7} y={y + 2} width="1.3" height={height - 4} fill={light.rim} opacity={light.lift} />
      {book.format === "paperback" && <rect x={left + width * 0.62} y={y + 3} width="0.6" height={height - 6} fill="rgba(20,12,8,0.16)" />}
      {foil && (
        <>
          <rect x={left + 2.2} y={y + 9} width={width - 4.4} height="0.7" fill="#e6c98a" opacity="0.85" />
          <rect x={left + 2.2} y={y + height - 12} width={width - 4.4} height="0.7" fill="#e6c98a" opacity="0.8" />
          <rect x={left + 1.4} y={y + 7} width={width - 2.8} height={height - 16} fill={`url(#${uid}-foil-sheen)`} opacity="0.45" />
        </>
      )}
      {(material === "leather" || special) && [0.22, 0.4, 0.58, 0.76].map((stop) => (
        <ellipse key={stop} cx={left + width / 2} cy={y + height * stop} rx={Math.max(2.2, width * 0.28)} ry="1.15" fill="rgba(20,10,6,0.22)" />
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
      {book.sprayedEdge !== "none" && <rect x={left + 1.2} y={y} width={width - 2.4} height="1.6" fill={edgeFill(book.sprayedEdge, book.sprayedEdgeColor)} opacity="0.9" />}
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
  const edge = Math.max(5, Math.round(width * 0.12));
  const cover = book.customCoverImage || book.coverUrl;
  const light = lightBits(lighting);
  const hardcover = book.format !== "paperback";
  const clipId = photoClipId(uid, book.itemId, "face");
  return (
    <g onPointerDown={(event) => beginDrag(event, book, props)}>
      <ellipse cx={x + width / 2 + 3} cy={y + height + 2.4} rx={width * 0.46} ry="2.8" fill={light.shadow} />
      <rect x={x + 3.5} y={y + 3} width={width + edge} height={height} rx="1" fill={light.wall} />
      <polygon points={`${x + width - 0.4},${y + 1.2} ${x + width + edge},${y + 3.4} ${x + width + edge},${y + height + 1.2} ${x + width - 0.4},${y + height}`} fill={`url(#${uid}-page-block)`} />
      <polygon points={`${x + width - 0.4},${y + 1.2} ${x + width + edge},${y + 3.4} ${x + width + edge},${y + height + 1.2} ${x + width - 0.4},${y + height}`} fill={`url(#${uid}-pages)`} opacity="0.7" />
      {book.sprayedEdge !== "none" && (
        <>
          <polygon points={`${x + width - 0.4},${y + 1.2} ${x + width + edge},${y + 3.4} ${x + width + edge},${y + height + 1.2} ${x + width - 0.4},${y + height}`} fill={edgeFill(book.sprayedEdge, book.sprayedEdgeColor)} opacity="0.82" />
          <SprayedMarks book={book} x={x + width + 0.6} y={y + 8} w={Math.max(3.5, edge - 1.5)} h={height - 12} />
        </>
      )}
      <rect x={x + 1} y={y - 1.6} width={width - 1} height="2.2" fill="#efe4cf" />
      <rect x={x + 1.2} y={y - 1.4} width={width - 1.4} height="1.5" fill={`url(#${uid}-pages-across)`} />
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
            <rect x={left + width - 7} y={y + 2.4} width="5.8" height={STACK_LAYER - 4.8} fill="#f3ead8" />
            {layer.sprayedEdge !== "none" && <rect x={left + width - 7} y={y + 2.4} width="5.8" height={STACK_LAYER - 4.8} fill={edgeFill(layer.sprayedEdge, layer.sprayedEdgeColor)} opacity="0.7" />}
            <rect x={left + width - 7} y={y + 2.4} width="5.8" height={STACK_LAYER - 4.8} fill={`url(#${uid}-pages)`} opacity="0.62" />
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

function SprayedMarks({ book, x, y, w, h }: { book: BookView; x: number; y: number; w: number; h: number }) {
  const pattern = edgePattern(book.sprayedEdge);
  if (pattern === "starry") {
    return (
      <g>
        {[[0.22, 0.16], [0.68, 0.28], [0.38, 0.46], [0.74, 0.64], [0.28, 0.8], [0.55, 0.9]].map(([px, py], index) => (
          <circle key={index} cx={x + w * px} cy={y + h * py} r={index % 2 ? 1.1 : 1.6} fill="#f7f1e6" opacity="0.9" />
        ))}
      </g>
    );
  }
  if (pattern === "floral" || pattern === "gothic-roses" || pattern === "botanical-vines") {
    const petal = pattern === "gothic-roses" ? "#d7a0a8" : pattern === "botanical-vines" ? "#3f6b45" : "#c76b7a";
    return (
      <g>
        <path d={`M${x + w * 0.5} ${y + 2} C${x + w * 0.2} ${y + h * 0.3}, ${x + w * 0.8} ${y + h * 0.55}, ${x + w * 0.45} ${y + h - 2}`} stroke={pattern === "botanical-vines" ? "#3f6b45" : "#7d9a62"} strokeWidth="1" fill="none" />
        <circle cx={x + w * 0.35} cy={y + h * 0.28} r="2.4" fill={petal} />
        <circle cx={x + w * 0.68} cy={y + h * 0.58} r="2.5" fill={petal} />
        <circle cx={x + w * 0.4} cy={y + h * 0.78} r="2.1" fill={petal} />
      </g>
    );
  }
  if (pattern === "dragon-scales") {
    return (
      <g>
        {Array.from({ length: 6 }).map((_, index) => (
          <path key={index} d={`M${x} ${y + 5 + index * (h / 6)} q${w / 2} ${h / 12} ${w} 0`} stroke="#e6c98a" strokeWidth="0.7" fill="none" />
        ))}
      </g>
    );
  }
  if (pattern === "marbled-gold") {
    return <path d={`M${x + 1} ${y + 4} C${x + w} ${y + h * 0.25}, ${x} ${y + h * 0.5}, ${x + w - 1} ${y + h * 0.72} S${x + 1} ${y + h - 3}, ${x + w * 0.6} ${y + h}`} stroke="#c9a227" strokeWidth="1.1" fill="none" />;
  }
  return null;
}

export const EdgesBook = memo(function EdgesBook(props: ShelfBookProps & { base: number }) {
  const { uid, book, x, slotWidth = 40, base, selected, lighting } = props;
  const width = Math.min(38, Math.max(26, slotWidth - 2));
  const height = book.format === "paperback" ? 78 : 86;
  const left = x + (slotWidth - width) / 2;
  const y = base - height;
  const board = bindingColor(book);
  const sprayed = book.sprayedEdge !== "none";
  const pattern = edgePattern(book.sprayedEdge);
  const paint = sprayed ? edgeFill(book.sprayedEdge, book.sprayedEdgeColor) : "#f3ead8";
  const fill = pattern === "gold" ? `url(#${uid}-edge-gold)` : pattern === "crimson-ombre" ? `url(#${uid}-edge-crimson)` : pattern === "watercolor-sunset" ? `url(#${uid}-edge-sunset)` : paint;
  const light = lightBits(lighting);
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
      <rect x={pageX} y={pageY} width={pageW} height={pageH} fill={`url(#${uid}-page-block)`} />
      <rect x={pageX} y={pageY} width={pageW} height={pageH} fill={`url(#${uid}-papergrain)`} opacity="0.55" />
      {book.customEdgesImage ? (
        <>
          <clipPath id={photoClipId(uid, book.itemId, "edges")}>
            <rect x={pageX} y={pageY} width={pageW} height={pageH} />
          </clipPath>
          <image data-copy-photo="edges" href={book.customEdgesImage} x={pageX} y={pageY} width={pageW} height={pageH} preserveAspectRatio="xMidYMid slice" clipPath={`url(#${photoClipId(uid, book.itemId, "edges")})`} />
        </>
      ) : sprayed ? (
        <>
          <rect x={pageX} y={pageY} width={pageW} height={pageH} fill={fill} opacity="0.78" />
          <SprayedMarks book={book} x={pageX + 1} y={pageY + 2} w={pageW - 2} h={pageH - 4} />
        </>
      ) : null}
      <rect x={pageX} y={pageY} width={pageW} height={pageH} fill={`url(#${uid}-pages)`} opacity={sprayed ? 0.68 : 0.86} />
      <rect x={pageX} y={pageY} width="2.1" height={pageH} fill="rgba(28,16,10,0.34)" />
      <rect x={pageX + pageW - 1.8} y={pageY} width="1.8" height={pageH} fill="rgba(28,16,10,0.22)" />
      <rect x={pageX} y={pageY} width={pageW} height="2.4" fill="rgba(28,16,10,0.22)" />
      <rect x={pageX} y={pageY + pageH - 2.2} width={pageW} height="2.2" fill="rgba(28,16,10,0.18)" />
      <rect x={left + 0.6} y={y + 0.5} width={width - 1.2} height="1.1" fill={light.rim} opacity="0.7" />
      {isSpecial(book) && <rect x={left + boardW} y={y + height - 2.6} width={width - boardW * 2} height="1.1" fill="#d4af37" opacity="0.9" />}
      {selected && <rect x={left - 1} y={y - 1} width={width + 2} height={height + 2} rx="1.4" fill="none" stroke="#8c4a32" strokeWidth="1.4" />}
    </g>
  );
}, sameShelfBook);

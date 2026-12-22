"use client";

import { contactShadow, lightingTint, realisticCutout } from "@/lib/realistic";

export function RealisticImg({
  src,
  x,
  y,
  width,
  height,
  lighting,
  shadow = true,
}: {
  src: string;
  x: number;
  y: number;
  width: number;
  height: number;
  lighting: string;
  shadow?: boolean;
}) {
  const pad = 12;
  return (
    <g>
      {shadow && (
        <ellipse
          cx={x + width / 2}
          cy={y + height - 1}
          rx={Math.max(8, width * 0.4)}
          ry={Math.max(2.6, Math.min(7, height * 0.06))}
          fill={contactShadow(lighting)}
        />
      )}
      <foreignObject x={x - pad} y={y - pad} width={width + pad * 2} height={height + pad * 2} pointerEvents="none">
        <div
          // foreignObject needs an XHTML root so the photo stays aligned with the SVG room.
          {...{ xmlns: "http://www.w3.org/1999/xhtml" }}
          style={{ width: "100%", height: "100%", pointerEvents: "none", padding: pad, boxSizing: "border-box" }}
        >
          <img
            src={src}
            alt=""
            draggable={false}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "contain",
              objectPosition: "center bottom",
              pointerEvents: "none",
              filter: lightingTint(lighting),
              userSelect: "none",
            }}
          />
        </div>
      </foreignObject>
    </g>
  );
}

export function RealisticCutout({
  id,
  x,
  y,
  lighting,
  anchor = "bottom",
  align = "center",
  shadow = true,
}: {
  id: string;
  x: number;
  y: number;
  lighting: string;
  anchor?: "bottom" | "center" | "top";
  align?: "left" | "center";
  shadow?: boolean;
}) {
  const cutout = realisticCutout(id);
  if (!cutout) return null;
  const left = align === "center" ? x - cutout.width / 2 : x;
  const top = anchor === "bottom" ? y - cutout.height : anchor === "center" ? y - cutout.height / 2 : y;
  return (
    <RealisticImg
      src={cutout.src}
      x={left}
      y={top}
      width={cutout.width}
      height={cutout.height}
      lighting={lighting}
      shadow={shadow}
    />
  );
}

export function RealisticThumb({ id }: { id: string }) {
  const cutout = realisticCutout(id);
  if (!cutout) return null;
  return (
    <div className="decor-thumb-photo">
      <img src={cutout.src} alt="" draggable={false} />
    </div>
  );
}

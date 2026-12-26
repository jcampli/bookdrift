"use client";

import { memo } from "react";
import { contactShadow, realisticCutout } from "@/lib/realistic";

export const RealisticImg = memo(function RealisticImg({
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
      <foreignObject x={x} y={y} width={width} height={height} pointerEvents="none">
        <div
          // foreignObject needs an XHTML root so the photo stays aligned with the SVG room.
          {...{ xmlns: "http://www.w3.org/1999/xhtml" }}
          style={{ width: "100%", height: "100%", pointerEvents: "none" }}
        >
          <img
            src={src}
            alt=""
            draggable={false}
            decoding="async"
            style={{
              width: "100%",
              height: "100%",
              objectFit: "contain",
              objectPosition: "center bottom",
              pointerEvents: "none",
              userSelect: "none",
            }}
          />
        </div>
      </foreignObject>
    </g>
  );
});

export const RealisticCutout = memo(function RealisticCutout({
  id,
  x,
  y,
  lighting,
  anchor = "bottom",
  align = "center",
  shadow = true,
  surface,
}: {
  id: string;
  x: number;
  y: number;
  lighting: string;
  anchor?: "bottom" | "center" | "top";
  align?: "left" | "center";
  shadow?: boolean;
  surface?: string;
}) {
  const cutout = realisticCutout(id, surface);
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
});

export const RealisticThumb = memo(function RealisticThumb({ id }: { id: string }) {
  const cutout = realisticCutout(id);
  if (!cutout) return null;
  return (
    <div className="decor-thumb-photo">
      <img src={cutout.src} alt="" draggable={false} decoding="async" />
    </div>
  );
});

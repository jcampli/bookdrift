"use client";

import { memo } from "react";
import { contactShadow, isRoomPet, realisticCutout } from "@/lib/realistic";

export const RealisticImg = memo(function RealisticImg({
  src,
  x,
  y,
  width,
  height,
  lighting,
  shadow = true,
  soft = false,
}: {
  src: string;
  x: number;
  y: number;
  width: number;
  height: number;
  lighting: string;
  shadow?: boolean;
  soft?: boolean;
}) {
  return (
    <g>
      {shadow && (
        <>
          <ellipse
            cx={x + width / 2}
            cy={y + height - (soft ? 1.4 : 1)}
            rx={Math.max(soft ? 10 : 8, width * (soft ? 0.36 : 0.4))}
            ry={Math.max(soft ? 1.8 : 2.6, Math.min(soft ? 4.2 : 7, height * (soft ? 0.035 : 0.06)))}
            fill={contactShadow(lighting)}
            opacity={soft ? 0.55 : 1}
          />
          {soft && (
            <ellipse
              cx={x + width / 2}
              cy={y + height - 0.6}
              rx={Math.max(8, width * 0.24)}
              ry={Math.max(1.2, Math.min(2.4, height * 0.022))}
              fill={contactShadow(lighting)}
              opacity={0.38}
            />
          )}
        </>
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
      soft={isRoomPet(id)}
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

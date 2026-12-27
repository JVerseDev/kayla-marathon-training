import { useLayoutEffect, useRef, type CSSProperties } from "react";
import type { PetLook } from "./compose";
import type { AnimId } from "./motion";
import { itemStrip, petStrip, portrait, type Strip } from "./render";
import { artCrop } from "./species";
import { cx } from "../cx";

export interface Crop {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Plays a strip of frames at a whole-number scale, so every pixel stays square. Another strip, or another `take`, starts from its first frame. */
export function PixelStrip({ strip, scale = 4, crop, still, take, label, className, style }: { strip: Strip; scale?: number; crop?: Crop; still?: boolean; take?: number; label?: string; className?: string; style?: CSSProperties }) {
  const c = crop ?? { x: 0, y: 0, w: strip.w, h: strip.h };
  const animate = !still && strip.n > 1;
  const el = useRef<HTMLSpanElement>(null);
  // Swapping the picture doesn't restart a CSS animation by itself.
  useLayoutEffect(() => {
    el.current?.getAnimations?.().forEach((a) => (a.currentTime = 0));
  }, [strip.url, take, animate]);
  return (
    <span
      ref={el}
      className={cx("px-art", animate && "px-art--play", className)}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      style={
        {
          width: c.w * scale,
          height: c.h * scale,
          backgroundImage: `url(${strip.url})`,
          backgroundSize: `${strip.w * strip.n * scale}px ${strip.h * scale}px`,
          backgroundPositionY: -c.y * scale,
          "--px-x": `${-c.x * scale}px`,
          "--px-strip": `${-strip.w * strip.n * scale}px`,
          animationDuration: animate ? `${strip.n * strip.ms}ms` : undefined,
          animationTimingFunction: animate ? `steps(${strip.n})` : undefined,
          ...style,
        } as CSSProperties
      }
    />
  );
}

/** The pet, in any pose. */
export function PixelSprite({ look, anim = "idle", ...rest }: { look: PetLook; anim?: AnimId; scale?: number; crop?: Crop; still?: boolean; take?: number; label?: string; className?: string; style?: CSSProperties }) {
  return <PixelStrip strip={petStrip(look, anim)} {...rest} />;
}

/** All of the egg or the pet in a small square, hat and ears included. */
export function PetPortrait({ look, anim = "idle", size = 56 }: { look: PetLook; anim?: AnimId; size?: number }) {
  const { x, y, n } = portrait(look, anim);
  return <PixelSprite look={look} anim={anim} scale={size / n} crop={artCrop(x, y, n, n)} />;
}

/** Food, coins, hearts and other 16×16 art. */
export function PixelItem({ id, scale = 2, ...rest }: { id: string; scale?: number; label?: string; className?: string; style?: CSSProperties }) {
  return <PixelStrip strip={itemStrip(id)} scale={scale} {...rest} />;
}

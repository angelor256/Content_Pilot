import { cssFontFamily } from "@/lib/brand/constants";
import type { DesignDocument } from "@/lib/studio/document";
import { cn } from "@/lib/cn";

/**
 * Lightweight, read-only rendering of a design document with plain HTML/CSS (no canvas, no JS).
 * Everything is sized in container-width units so it scales to any thumbnail size.
 * Text wrapping is approximate; the editor (Konva) is the source of truth.
 */
export function DocumentPreview({
  doc,
  width,
  height,
  imageUrls = {},
  className,
  label,
}: {
  doc: DesignDocument;
  width: number;
  height: number;
  imageUrls?: Record<string, string>;
  className?: string;
  label?: string;
}) {
  const cq = (n: number) => `${(n / width) * 100}cqw`;
  return (
    <div
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cn("relative w-full overflow-hidden [container-type:inline-size]", className)}
      style={{ aspectRatio: `${width} / ${height}`, background: doc.background }}
    >
      {doc.elements.map((el) => {
        if (el.hidden) return null;
        const box: React.CSSProperties = {
          position: "absolute",
          left: `${(el.x / width) * 100}%`,
          top: `${(el.y / height) * 100}%`,
          width: `${(el.width / width) * 100}%`,
          height: `${(el.height / height) * 100}%`,
          opacity: el.opacity,
          transform: el.rotation ? `rotate(${el.rotation}deg)` : undefined,
          transformOrigin: "0 0",
        };
        if (el.type === "text") {
          return (
            <div
              key={el.id}
              style={{
                ...box,
                height: "auto",
                color: el.fill,
                fontFamily: cssFontFamily(el.fontFamily),
                fontSize: cq(el.fontSize),
                fontWeight: el.bold ? 700 : 400,
                fontStyle: el.italic ? "italic" : "normal",
                textAlign: el.align,
                lineHeight: el.lineHeight,
                letterSpacing: cq(el.letterSpacing),
                textTransform: el.uppercase ? "uppercase" : "none",
                whiteSpace: "pre-wrap",
                overflowWrap: "anywhere",
              }}
            >
              {el.text}
            </div>
          );
        }
        if (el.type === "image") {
          const src = imageUrls[el.path];
          return (
            <div key={el.id} style={{ ...box, borderRadius: cq(el.cornerRadius), overflow: "hidden", background: src ? undefined : "#EAE7E1" }}>
              {src && (
                // eslint-disable-next-line @next/next/no-img-element -- signed Storage URL, thumbnails only
                <img src={src} alt="" loading="lazy" style={{ width: "100%", height: "100%", objectFit: el.fit }} />
              )}
            </div>
          );
        }
        return (
          <div
            key={el.id}
            style={{
              ...box,
              background: el.fill ?? "transparent",
              border: el.stroke && el.strokeWidth ? `${cq(el.strokeWidth)} solid ${el.stroke}` : undefined,
              boxSizing: "border-box",
              borderRadius: el.type === "ellipse" ? "50%" : cq(el.cornerRadius),
            }}
          />
        );
      })}
    </div>
  );
}

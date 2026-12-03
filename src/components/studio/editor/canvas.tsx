"use client";

import Konva from "konva";
import { forwardRef, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from "react";
import { Ellipse, Image as KImage, Layer, Rect, Stage, Text, Transformer } from "react-konva";
import { cssFontFamily } from "@/lib/brand/constants";
import type { DesignDocument, DesignElement, ImageElement, ShapeElement, TextElement } from "@/lib/studio/document";

export interface CanvasHandle {
  /** Renders the design at its real pixel size (selection handles hidden). */
  toDataURL: (mime: "image/png" | "image/jpeg") => string;
}

export type Patch = Partial<DesignElement>;

interface Props {
  doc: DesignDocument;
  width: number;
  height: number;
  zoom: number;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  /** Called once per finished gesture (drag end, resize end, text edit commit). */
  onPatch: (id: string, patch: Patch) => void;
  /** Silent height sync for auto-sized text (no undo entry). */
  onMeasure: (id: string, height: number) => void;
  imageUrls: Record<string, string>;
}

/** Loads an image with CORS enabled so the canvas can be exported. */
function useImage(url: string | undefined) {
  const [state, setState] = useState<{ url?: string; img?: HTMLImageElement; failed?: boolean }>({});
  useEffect(() => {
    if (!url) return;
    let alive = true;
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.onload = () => alive && setState({ url, img });
    img.onerror = () => alive && setState({ url, failed: true });
    img.src = url;
    return () => {
      alive = false;
    };
  }, [url]);
  return state.url === url ? state : {};
}

const fontStyle = (t: TextElement) => (t.italic && t.bold ? "italic bold" : t.bold ? "bold" : t.italic ? "italic" : "normal");

interface NodeProps<T> {
  el: T;
  draggable: boolean;
  onSelect: () => void;
  onPatch: (patch: Patch) => void;
}

/** Common drag handler: commit position when the gesture ends. */
const dragEnd = (onPatch: (p: Patch) => void) => (e: Konva.KonvaEventObject<DragEvent>) =>
  onPatch({ x: Math.round(e.target.x()), y: Math.round(e.target.y()) });

/** Converts a Transformer gesture into plain width/height/rotation and resets Konva's scale. */
function commitTransform(node: Konva.Node, onPatch: (p: Patch) => void, textLike: boolean) {
  const sx = node.scaleX();
  const sy = node.scaleY();
  node.scaleX(1);
  node.scaleY(1);
  const patch: Patch = {
    x: Math.round(node.x()),
    y: Math.round(node.y()),
    rotation: Math.round(node.rotation() * 10) / 10,
    width: Math.max(8, Math.round(node.width() * sx)),
  };
  if (!textLike) (patch as { height: number }).height = Math.max(8, Math.round(node.height() * sy));
  onPatch(patch);
}

function TextNode({ el, draggable, onSelect, onPatch, onMeasure, fontTick, hidden }: NodeProps<TextElement> & { onMeasure: (h: number) => void; fontTick: number; hidden: boolean }) {
  const ref = useRef<Konva.Text>(null);
  useLayoutEffect(() => {
    const h = ref.current?.height();
    if (h && Math.abs(h - el.height) > 1) onMeasure(Math.round(h));
  });
  return (
    <Text
      key={fontTick}
      ref={ref}
      id={el.id}
      x={el.x}
      y={el.y}
      width={el.width}
      rotation={el.rotation}
      opacity={el.opacity}
      visible={!el.hidden && !hidden}
      text={el.uppercase ? el.text.toUpperCase() : el.text}
      fontFamily={cssFontFamily(el.fontFamily)}
      fontSize={el.fontSize}
      fontStyle={fontStyle(el)}
      align={el.align}
      lineHeight={el.lineHeight}
      letterSpacing={el.letterSpacing}
      fill={el.fill}
      draggable={draggable}
      onClick={onSelect}
      onTap={onSelect}
      onDragStart={onSelect}
      onDragEnd={dragEnd(onPatch)}
      onTransformEnd={(e) => commitTransform(e.target, onPatch, true)}
    />
  );
}

function ShapeNode({ el, draggable, onSelect, onPatch }: NodeProps<ShapeElement>) {
  const common = {
    id: el.id,
    rotation: el.rotation,
    opacity: el.opacity,
    visible: !el.hidden,
    fill: el.fill ?? undefined,
    stroke: el.stroke ?? undefined,
    strokeWidth: el.stroke ? el.strokeWidth : 0,
    draggable,
    onClick: onSelect,
    onTap: onSelect,
    onDragStart: onSelect,
    onDragEnd: dragEnd(onPatch),
    onTransformEnd: (e: Konva.KonvaEventObject<Event>) => commitTransform(e.target, onPatch, false),
  };
  if (el.type === "ellipse") {
    // Konva ellipses are centered; the document stores the top-left corner like every other layer.
    return (
      <Ellipse
        {...common}
        x={el.x + el.width / 2}
        y={el.y + el.height / 2}
        radiusX={el.width / 2}
        radiusY={el.height / 2}
        offsetX={0}
        onDragEnd={(e) => onPatch({ x: Math.round(e.target.x() - el.width / 2), y: Math.round(e.target.y() - el.height / 2) })}
        onTransformEnd={(e) => {
          const n = e.target as Konva.Ellipse;
          const w = Math.max(8, Math.round(n.radiusX() * 2 * n.scaleX()));
          const h = Math.max(8, Math.round(n.radiusY() * 2 * n.scaleY()));
          const cx = n.x();
          const cy = n.y();
          n.scaleX(1);
          n.scaleY(1);
          onPatch({ width: w, height: h, x: Math.round(cx - w / 2), y: Math.round(cy - h / 2), rotation: Math.round(n.rotation() * 10) / 10 });
        }}
      />
    );
  }
  return <Rect {...common} x={el.x} y={el.y} width={el.width} height={el.height} cornerRadius={el.cornerRadius} />;
}

function ImageNode({ el, url, draggable, onSelect, onPatch }: NodeProps<ImageElement> & { url?: string }) {
  const { img, failed } = useImage(url);
  const common = {
    id: el.id,
    x: el.x,
    y: el.y,
    width: el.width,
    height: el.height,
    rotation: el.rotation,
    opacity: el.opacity,
    visible: !el.hidden,
    draggable,
    onClick: onSelect,
    onTap: onSelect,
    onDragStart: onSelect,
    onDragEnd: dragEnd(onPatch),
    onTransformEnd: (e: Konva.KonvaEventObject<Event>) => commitTransform(e.target, onPatch, false),
  };
  if (!img) {
    return <Rect {...common} fill="#EAE7E1" stroke={failed || !url ? "#E58C80" : "#D8D3CA"} strokeWidth={2} dash={[10, 8]} />;
  }
  // Cover crops the overflow, contain letterboxes via a cropless fit.
  const iw = img.naturalWidth;
  const ih = img.naturalHeight;
  const target = el.width / el.height;
  const source = iw / ih;
  let crop = { x: 0, y: 0, width: iw, height: ih };
  if (el.fit === "cover") {
    if (source > target) {
      const w = ih * target;
      crop = { x: (iw - w) / 2, y: 0, width: w, height: ih };
    } else {
      const h = iw / target;
      crop = { x: 0, y: (ih - h) / 2, width: iw, height: h };
    }
  }
  const containBox =
    el.fit === "contain"
      ? source > target
        ? { w: el.width, h: el.width / source }
        : { w: el.height * source, h: el.height }
      : null;
  if (containBox) {
    return (
      <KImage
        {...common}
        image={img}
        // Keep the selection box at the layer bounds while drawing the image centered inside it.
        width={el.width}
        height={el.height}
        sceneFunc={(ctx, shape) => {
          const x = (el.width - containBox.w) / 2;
          const y = (el.height - containBox.h) / 2;
          ctx.drawImage(img, x, y, containBox.w, containBox.h);
          ctx.beginPath();
          ctx.rect(0, 0, el.width, el.height);
          ctx.closePath();
          ctx.fillStrokeShape(shape);
        }}
      />
    );
  }
  return (
    <KImage
      {...common}
      image={img}
      crop={crop}
      sceneFunc={
        el.cornerRadius
          ? (ctx, shape) => {
              const r = Math.min(el.cornerRadius, el.width / 2, el.height / 2);
              ctx.beginPath();
              ctx.roundRect(0, 0, el.width, el.height, r);
              ctx.closePath();
              ctx.clip();
              ctx.drawImage(img, crop.x, crop.y, crop.width, crop.height, 0, 0, el.width, el.height);
              ctx.fillStrokeShape(shape);
            }
          : undefined
      }
    />
  );
}

export const EditorCanvas = forwardRef<CanvasHandle, Props>(function EditorCanvas(
  { doc, width, height, zoom, selectedId, onSelect, onPatch, onMeasure, imageUrls },
  ref,
) {
  const stageRef = useRef<Konva.Stage>(null);
  const trRef = useRef<Konva.Transformer>(null);
  const [fontTick, setFontTick] = useState(0);
  const [editing, setEditing] = useState<string | null>(null);

  // Canvas text needs the web fonts to be ready; redraw once they are.
  const fontKey = [...new Set(doc.elements.filter((e): e is TextElement => e.type === "text").map((e) => `${e.bold ? 700 : 400} ${e.italic ? "italic" : "normal"} ${e.fontFamily}`))].sort().join("|");
  useEffect(() => {
    if (!fontKey || !document.fonts) return;
    let alive = true;
    Promise.all(
      fontKey.split("|").map((k) => {
        const [w, style, ...fam] = k.split(" ");
        return document.fonts.load(`${style} ${w} 40px ${cssFontFamily(fam.join(" "))}`).catch(() => []);
      }),
    ).then(() => alive && setFontTick((t) => t + 1));
    return () => {
      alive = false;
    };
  }, [fontKey]);

  const selected = doc.elements.find((e) => e.id === selectedId);

  // Attach the transformer to the selected node.
  useEffect(() => {
    const tr = trRef.current;
    const stage = stageRef.current;
    if (!tr || !stage) return;
    const node = selected && !selected.locked && !selected.hidden && editing !== selected.id ? stage.findOne(`#${selected.id}`) : null;
    tr.nodes(node ? [node] : []);
    tr.getLayer()?.batchDraw();
  }, [selected, editing, fontTick, doc]);

  useImperativeHandle(ref, () => ({
    toDataURL(mime) {
      const stage = stageRef.current!;
      const tr = trRef.current;
      const was = tr?.visible();
      tr?.visible(false);
      try {
        return stage.toDataURL({ mimeType: mime, quality: 0.92, pixelRatio: 1 / zoom });
      } finally {
        tr?.visible(was ?? true);
      }
    },
  }));

  const startEdit = useCallback((el: TextElement) => {
    if (!el.locked) setEditing(el.id);
  }, []);

  const editingEl = doc.elements.find((e): e is TextElement => e.type === "text" && e.id === editing);

  return (
    <div className="relative" style={{ width: width * zoom, height: height * zoom }}>
      <Stage
        ref={stageRef}
        width={width * zoom}
        height={height * zoom}
        scaleX={zoom}
        scaleY={zoom}
        onMouseDown={(e) => e.target === e.target.getStage() && onSelect(null)}
        onTouchStart={(e) => e.target === e.target.getStage() && onSelect(null)}
      >
        <Layer>
          <Rect x={0} y={0} width={width} height={height} fill={doc.background} onMouseDown={() => onSelect(null)} onTap={() => onSelect(null)} />
          {doc.elements.map((el) => {
            const props = {
              draggable: !el.locked && editing !== el.id,
              onSelect: () => onSelect(el.id),
              onPatch: (p: Patch) => onPatch(el.id, p),
            };
            if (el.type === "text") {
              return <TextNode key={el.id} el={el} {...props} fontTick={fontTick} hidden={editing === el.id} onMeasure={(h) => onMeasure(el.id, h)} />;
            }
            if (el.type === "image") return <ImageNode key={el.id} el={el} url={imageUrls[el.path]} {...props} />;
            return <ShapeNode key={el.id} el={el} {...props} />;
          })}
          <Transformer
            ref={trRef}
            rotateEnabled
            keepRatio={false}
            rotationSnaps={[0, 45, 90, 135, 180, 225, 270, 315]}
            rotationSnapTolerance={4}
            anchorSize={zoom < 0.5 ? 18 : 12}
            anchorCornerRadius={3}
            borderStroke="#E58C80"
            anchorStroke="#E58C80"
            anchorFill="#fff"
            enabledAnchors={
              selected?.type === "text"
                ? ["middle-left", "middle-right"]
                : ["top-left", "top-center", "top-right", "middle-left", "middle-right", "bottom-left", "bottom-center", "bottom-right"]
            }
            boundBoxFunc={(oldBox, newBox) => (Math.abs(newBox.width) < 8 || Math.abs(newBox.height) < 8 ? oldBox : newBox)}
          />
        </Layer>
      </Stage>

      {/* Double-click (or double-tap) a text layer to edit it in place. */}
      <DoubleClickBridge stageRef={stageRef} doc={doc} onEdit={startEdit} />

      {editingEl && (
        <TextEditor
          el={editingEl}
          zoom={zoom}
          onDone={(text) => {
            setEditing(null);
            if (text !== editingEl.text) onPatch(editingEl.id, { text });
          }}
        />
      )}
    </div>
  );
});

/** Wires dblclick / dbltap on the stage to the text editor, finding the text layer under the pointer. */
function DoubleClickBridge({ stageRef, doc, onEdit }: { stageRef: React.RefObject<Konva.Stage | null>; doc: DesignDocument; onEdit: (el: TextElement) => void }) {
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const handler = (e: Konva.KonvaEventObject<Event>) => {
      const id = e.target.id();
      const el = doc.elements.find((x) => x.id === id);
      if (el?.type === "text") onEdit(el);
    };
    stage.on("dblclick dbltap", handler);
    return () => {
      stage.off("dblclick dbltap", handler);
    };
  }, [stageRef, doc, onEdit]);
  return null;
}

function TextEditor({ el, zoom, onDone }: { el: TextElement; zoom: number; onDone: (text: string) => void }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const [value, setValue] = useState(el.text);
  const done = useRef(false);
  useEffect(() => {
    ref.current?.focus();
    ref.current?.select();
  }, []);
  const finish = (text: string) => {
    if (done.current) return;
    done.current = true;
    onDone(text);
  };
  return (
    <textarea
      ref={ref}
      aria-label="Edit text"
      value={value}
      onChange={(e) => setValue(e.target.value)}
      onBlur={() => finish(value)}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === "Escape" || (e.key === "Enter" && (e.metaKey || e.ctrlKey))) {
          e.preventDefault();
          finish(value);
        }
      }}
      className="absolute m-0 resize-none overflow-hidden border-0 bg-transparent p-0 outline-2 outline-dashed outline-coral"
      style={{
        left: el.x * zoom,
        top: el.y * zoom,
        width: el.width * zoom,
        minHeight: el.height * zoom,
        height: Math.max(el.height * zoom, 24),
        color: el.fill,
        fontFamily: cssFontFamily(el.fontFamily),
        fontSize: el.fontSize * zoom,
        fontWeight: el.bold ? 700 : 400,
        fontStyle: el.italic ? "italic" : "normal",
        lineHeight: el.lineHeight,
        letterSpacing: el.letterSpacing * zoom,
        textAlign: el.align,
        textTransform: el.uppercase ? "uppercase" : "none",
        transform: `rotate(${el.rotation}deg)`,
        transformOrigin: "0 0",
        opacity: el.opacity,
      }}
    />
  );
}

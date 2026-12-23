"use client";
import Konva from "konva";
import { forwardRef, memo, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import { Circle, Group, Image as KImage, Layer, Line, Rect, Shape, Stage, Text, Transformer } from "react-konva";
import { BLUR_MAX, blurredCanvas } from "@/lib/blur";
import { coverCrop, freeCrop, photoArea, roundRectPath, traceClip, traceShape, clamp, type CropHandle } from "@/lib/geometry";
import { loadElement } from "@/lib/images";
import { edgedCanvas, sidesKey } from "@/lib/edges";
import { drawDoodle } from "@/lib/doodles";
import { TEXTURE_TILE, textureTile } from "@/lib/textures";
import type { Background, EdgeEffect, EditorObject, ImageObject, PageDesign, RuntimeImage, ShapeObject, TextObject } from "@/lib/types";

type Variant = "preview" | "original";

export interface PageCanvasProps {
  design: PageDesign;
  width: number;
  height: number;
  images: Record<string, RuntimeImage>;
  variant?: Variant;
  interactive?: boolean;
  selectedId?: string | null;
  /** multi-selection; when given it replaces selectedId for the transformer */
  selectedIds?: string[];
  cropId?: string | null;
  /** crop mode with handles on the frame edges (no fixed proportions) */
  cropFree?: boolean;
  hiddenTextId?: string | null;
  showPlaceholders?: boolean;
  /** additive = Shift / Ctrl / Cmd held (add to or remove from the selection) */
  onSelect?: (id: string | null, additive?: boolean) => void;
  /** drag-box selection on the empty page */
  onSelectMany?: (ids: string[], additive: boolean) => void;
  onChange?: (id: string, patch: Partial<EditorObject>) => void;
  /** several objects moved / resized together (one undo step) */
  onChangeMany?: (patches: Record<string, Partial<EditorObject>>) => void;
  onTextDblClick?: (id: string) => void;
  onImageDblClick?: (id: string) => void;
  onReady?: () => void;
}

export interface PageCanvasHandle {
  stage: () => Konva.Stage | null;
}

// ---------------------------------------------------------------- image hook
function useElement(url: string | undefined) {
  const [state, setState] = useState<{ url: string; el: HTMLImageElement | null } | null>(null);
  useEffect(() => {
    let alive = true;
    if (!url) return;
    loadElement(url)
      .then((el) => alive && setState({ url, el }))
      .catch(() => alive && setState({ url, el: null }));
    return () => {
      alive = false;
    };
  }, [url]);
  return url && state?.url === url ? state.el : null;
}

const urlFor = (img: RuntimeImage | undefined, v: Variant) => (img ? (v === "original" ? img.originalUrl : img.previewUrl) : undefined);

// ---------------------------------------------------------------- background
function BackgroundNode({ bg, W, H, images, variant }: { bg: Background; W: number; H: number; images: Record<string, RuntimeImage>; variant: Variant }) {
  const bgImg = bg.type === "image" ? images[bg.imageId] : undefined;
  const el = useElement(urlFor(bgImg, variant));
  const unit = Math.min(W, H);
  if (bg.type === "color") return <Rect width={W} height={H} fill={bg.color} listening={false} />;
  if (bg.type === "gradient") {
    const a = (bg.angle * Math.PI) / 180;
    const dx = (Math.cos(a) * W) / 2, dy = (Math.sin(a) * H) / 2;
    return (
      <Rect
        width={W}
        height={H}
        listening={false}
        fillLinearGradientStartPoint={{ x: W / 2 - dx, y: H / 2 - dy }}
        fillLinearGradientEndPoint={{ x: W / 2 + dx, y: H / 2 + dy }}
        fillLinearGradientColorStops={[0, bg.from, 1, bg.to]}
      />
    );
  }
  if (bg.type === "texture") {
    const tile = typeof document !== "undefined" ? textureTile(bg.texture, bg.color, bg.ink) : undefined;
    const s = unit / (TEXTURE_TILE * 7);
    return <Rect width={W} height={H} listening={false} fill={bg.color} fillPatternImage={tile as unknown as HTMLImageElement} fillPatternScale={{ x: s, y: s }} fillPatternRepeat="repeat" />;
  }
  if (bg.type === "image" && el && bgImg) {
    const c = coverCrop(el.naturalWidth, el.naturalHeight, W, H, { zoom: 1, fx: 0.5, fy: 0.5 });
    return (
      <>
        <Rect width={W} height={H} fill="#fff" listening={false} />
        <KImage image={el} width={W} height={H} crop={c} opacity={bg.opacity} listening={false} />
      </>
    );
  }
  return <Rect width={W} height={H} fill="#fff" listening={false} />;
}

// ---------------------------------------------------------------- painted edge, blur
/**
 * A photo that is blurred and / or has painted edges (brush strokes / fade). The finished bitmap is
 * built at the real pixel scale of whatever canvas draws it (screen, retina or
 * a 300-DPI export), and cached until the size, crop or effect changes.
 */
function EffectPhoto({ el, crop, x, y, w, h, edge, blur, fill }: {
  el: HTMLImageElement | null;
  crop: { x: number; y: number; width: number; height: number } | null;
  x: number; y: number; w: number; h: number;
  edge: EdgeEffect | null;
  /** blur radius in page px, 0 = sharp */
  blur: number;
  fill: string | null;
}) {
  const cache = useRef<{ key: string; c: HTMLCanvasElement } | null>(null);
  return (
    <Shape
      x={x}
      y={y}
      width={w}
      height={h}
      sceneFunc={(kctx) => {
        const ctx = (kctx as unknown as { _context: CanvasRenderingContext2D })._context;
        const t = ctx.getTransform();
        const s = Math.max(Math.hypot(t.a, t.b), Math.hypot(t.c, t.d), 0.01);
        let cw = Math.max(1, Math.round(w * s)), ch = Math.max(1, Math.round(h * s));
        const cap = Math.sqrt(40e6 / (cw * ch)); // keep huge exports within canvas limits
        if (cap < 1) { cw = Math.round(cw * cap); ch = Math.round(ch * cap); }
        const key = [cw, ch, el?.src, crop?.x, crop?.y, crop?.width, crop?.height, edge?.kind, edge?.size, sidesKey(edge?.sides), edge?.seed, blur, fill].join("|");
        if (cache.current?.key !== key) {
          if (cache.current) cache.current.c.width = cache.current.c.height = 0;
          const soft = blur > 0 && el && crop ? blurredCanvas(el, crop, cw, ch, (blur * cw) / w) : null;
          const area = soft ? { x: 0, y: 0, width: soft.width, height: soft.height } : crop;
          cache.current = { key, c: soft && !edge ? soft : edgedCanvas(soft ?? el, area, fill, cw, ch, edge!) };
        }
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(cache.current.c, 0, 0, w, h);
      }}
      hitFunc={(ctx, shape) => {
        ctx.beginPath();
        ctx.rect(0, 0, w, h);
        ctx.closePath();
        ctx.fillStrokeShape(shape);
      }}
    />
  );
}

// ---------------------------------------------------------------- image node
const ImageNode = memo(function ImageNode({
  o, W, H, img, variant, showPlaceholder, ghost = false,
}: { o: ImageObject; W: number; H: number; img?: RuntimeImage; variant: Variant; showPlaceholder: boolean; ghost?: boolean }) {
  const el = useElement(urlFor(img, variant));
  const unit = Math.min(W, H);
  const w = o.w * W, h = o.h * H;
  const edge = o.edge ?? null;
  const blur = (o.blur ?? 0) * BLUR_MAX * unit;
  // a painted edge replaces frames, mats and the hard-edged shadow
  const sw = edge ? 0 : o.strokeWidth * unit;
  const m = edge ? null : o.matte;
  // photo box (inside the matte)
  const { x: px, y: py, w: pw, h: ph } = photoArea(o, W, H);
  const r = o.radius * unit;
  const outerShape = m ? (o.shape === "torn" ? "torn" : "rect") : o.shape;
  const outerR = m ? Math.min(r, unit * 0.01) : r;

  const crop = el ? coverCrop(el.naturalWidth, el.naturalHeight, pw, ph, o.crop) : null;

  return (
    <>
      {o.shadow && !edge && (
        <Shape
          listening={false}
          sceneFunc={(ctx, shape) => {
            ctx.beginPath();
            traceClip(ctx, outerShape, 0, 0, w, h, outerR);
            ctx.fillStrokeShape(shape);
          }}
          fill="rgba(0,0,0,0.25)"
          shadowColor="#000"
          shadowBlur={unit * 0.03}
          shadowOffsetY={unit * 0.008}
          shadowOpacity={0.35}
        />
      )}
      {ghost && el && crop && (
        // crop mode: the hidden part of the photo, faded, so you can see what you are cropping
        <KImage
          name="ui"
          image={el}
          x={px - crop.x * (pw / crop.width)}
          y={py - crop.y * (ph / crop.height)}
          width={el.naturalWidth * (pw / crop.width)}
          height={el.naturalHeight * (ph / crop.height)}
          opacity={0.3}
          listening={false}
        />
      )}
      {m && (
        <Shape
          sceneFunc={(ctx, shape) => {
            ctx.beginPath();
            traceClip(ctx, outerShape, 0, 0, w, h, outerR);
            ctx.fillStrokeShape(shape);
          }}
          fill={m.color}
        />
      )}
      <Group
        clipFunc={(ctx) => {
          ctx.beginPath();
          traceClip(ctx as unknown as CanvasRenderingContext2D, o.shape, px, py, pw, ph, r);
        }}
      >
        {edge ? (
          <>
            <EffectPhoto el={el} crop={crop} x={px} y={py} w={pw} h={ph} edge={edge} blur={blur} fill={showPlaceholder ? "#e7e2da" : null} />
            {!el && showPlaceholder && (
              <Text x={px} y={py} width={pw} height={ph} align="center" verticalAlign="middle" text={"＋\nגררו תמונה"} fontFamily="Heebo" fontSize={Math.max(9, Math.min(pw, ph) * 0.1)} fill="#9a9086" />
            )}
          </>
        ) : el && crop && blur > 0 ? (
          <EffectPhoto el={el} crop={crop} x={px} y={py} w={pw} h={ph} edge={null} blur={blur} fill={null} />
        ) : el && crop ? (
          <KImage image={el} x={px} y={py} width={pw} height={ph} crop={crop} />
        ) : (
          <>
            <Rect x={px} y={py} width={pw} height={ph} fill={showPlaceholder ? "#e7e2da" : "rgba(0,0,0,0)"} />
            {showPlaceholder && (
              <Text
                x={px}
                y={py}
                width={pw}
                height={ph}
                align="center"
                verticalAlign="middle"
                text={"＋\nגררו תמונה"}
                fontFamily="Heebo"
                fontSize={Math.max(9, Math.min(pw, ph) * 0.1)}
                fill="#9a9086"
              />
            )}
          </>
        )}
      </Group>
      {sw > 0 && (
        <Shape
          listening={false}
          sceneFunc={(ctx, shape) => {
            ctx.beginPath();
            const inset = m ? 0 : sw / 2;
            traceClip(ctx, m ? outerShape : o.shape, inset + (m ? 0 : px), inset + (m ? 0 : py), (m ? w : pw) - inset * 2, (m ? h : ph) - inset * 2, Math.max(0, (m ? outerR : r) - inset));
            ctx.fillStrokeShape(shape);
          }}
          stroke={o.stroke}
          strokeWidth={sw}
        />
      )}
      {!edge && o.innerStroke && o.innerStroke.width > 0 && (
        <Shape
          listening={false}
          sceneFunc={(ctx, shape) => {
            const g = sw + o.innerStroke!.gap * unit;
            ctx.beginPath();
            traceClip(ctx, o.shape, px + g, py + g, pw - g * 2, ph - g * 2, Math.max(0, r - g));
            ctx.fillStrokeShape(shape);
          }}
          stroke={o.innerStroke.color}
          strokeWidth={o.innerStroke.width * unit}
        />
      )}
    </>
  );
});

// ---------------------------------------------------------------- text node
function TextNode({ o, W, H, hidden }: { o: TextObject; W: number; H: number; hidden: boolean }) {
  const unit = Math.min(W, H);
  const w = o.w * W, h = o.h * H;
  return (
    <>
      {o.background && <Rect width={w} height={h} fill={o.background} cornerRadius={unit * 0.006} />}
      <Text
        width={w}
        height={h}
        text={o.text}
        fontFamily={`"${o.fontFamily}"`}
        fontSize={o.fontSize * unit}
        fontStyle={o.fontStyle}
        fill={o.color}
        align={o.align}
        verticalAlign="middle"
        letterSpacing={o.letterSpacing * (unit / 600)}
        lineHeight={o.lineHeight}
        padding={o.background ? unit * 0.01 : 0}
        direction="rtl"
        wrap="word"
        opacity={hidden ? 0 : 1}
      />
    </>
  );
}

// ---------------------------------------------------------------- shape node
function ShapeNode({ o, W, H }: { o: ShapeObject; W: number; H: number }) {
  const unit = Math.min(W, H);
  const w = o.w * W, h = o.h * H;
  if (o.kind === "doodle") {
    return (
      <Shape
        width={w}
        height={h}
        sceneFunc={(ctx) => {
          drawDoodle(ctx._context, o.doodle ?? "hearts:0", o.doodleStyle ?? "line", w, h, o.stroke || "#3a3430", o.fill, Math.max(0.6, o.strokeWidth * unit));
        }}
        hitFunc={(ctx, shape) => {
          ctx.beginPath();
          ctx.rect(0, 0, w, h);
          ctx.closePath();
          ctx.fillStrokeShape(shape);
        }}
      />
    );
  }
  if (o.kind === "sprockets") {
    return (
      <Shape
        width={w}
        height={h}
        sceneFunc={(ctx, shape) => {
          const c = ctx._context;
          c.fillStyle = o.fill;
          c.fillRect(0, 0, w, h);
          c.fillStyle = o.stroke || "#fff";
          const hole = h * 0.06, gap = hole * 1.6;
          for (let x = gap / 2; x < w; x += hole + gap) {
            c.beginPath();
            roundRectPath(c, x, h * 0.03, hole, hole * 0.8, hole * 0.2);
            c.fill();
            c.beginPath();
            roundRectPath(c, x, h - h * 0.03 - hole * 0.8, hole, hole * 0.8, hole * 0.2);
            c.fill();
          }
          ctx.fillStrokeShape(shape);
        }}
      />
    );
  }
  return (
    <Shape
      width={w}
      height={h}
      sceneFunc={(ctx, shape) => {
        ctx.beginPath();
        const mode = traceShape(ctx, o.kind, w, h, (o.radius ?? 0) * unit);
        const c = ctx._context;
        if ((mode === "fill" || mode === "both") && o.fill && o.fill !== "transparent") {
          c.fillStyle = o.fill;
          c.fill();
        }
        if ((mode === "stroke" || mode === "both") && o.stroke && o.stroke !== "transparent" && o.strokeWidth > 0) {
          c.strokeStyle = o.stroke;
          c.lineWidth = Math.max(0.5, o.strokeWidth * unit);
          c.lineCap = "round";
          c.lineJoin = "round";
          if (o.dash) {
            const d = Math.max(2, c.lineWidth * 4);
            c.lineCap = "butt";
            c.setLineDash([d, d * 0.75]);
          }
          c.stroke();
          c.setLineDash([]);
        }
        // hit region
        ctx.fillStrokeShape(shape);
      }}
      hitFunc={(ctx, shape) => {
        ctx.beginPath();
        ctx.rect(0, 0, w, Math.max(h, 8));
        ctx.closePath();
        ctx.fillStrokeShape(shape);
      }}
    />
  );
}

// ---------------------------------------------------------------- pan handle
/** Round "move photo" grip in the middle of a selected photo. */
function PanHandle({ x, y, rotation, onStart }: { x: number; y: number; rotation: number; onStart: (evt: MouseEvent | TouchEvent) => void }) {
  const [hover, setHover] = useState(false);
  const start = (e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
    e.cancelBubble = true; // don't start moving the frame itself
    e.target.getStage()?.container().style.setProperty("cursor", "grabbing");
    onStart(e.evt);
  };
  return (
    <Group
      x={x}
      y={y}
      rotation={rotation}
      name="pan-handle"
      onMouseDown={start}
      onTouchStart={start}
      onMouseEnter={(e) => {
        setHover(true);
        e.target.getStage()?.container().style.setProperty("cursor", "grab");
      }}
      onMouseLeave={(e) => {
        setHover(false);
        e.target.getStage()?.container().style.removeProperty("cursor");
      }}
    >
      <Circle radius={17} fill={hover ? "#c96f53" : "rgba(255,255,255,0.92)"} stroke="#c96f53" strokeWidth={1.5} shadowColor="#000" shadowBlur={6} shadowOpacity={0.25} />
      <Shape
        listening={false}
        stroke={hover ? "#fff" : "#c96f53"}
        strokeWidth={1.6}
        lineCap="round"
        lineJoin="round"
        sceneFunc={(ctx, shape) => {
          // four-way arrow
          const a = 9, b = 3.5;
          ctx.beginPath();
          ctx.moveTo(-a, 0); ctx.lineTo(a, 0);
          ctx.moveTo(0, -a); ctx.lineTo(0, a);
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const tx = dx * a, ty = dy * a;
            ctx.moveTo(tx - dx * b + dy * b, ty - dy * b + dx * b);
            ctx.lineTo(tx, ty);
            ctx.lineTo(tx - dx * b - dy * b, ty - dy * b - dx * b);
          }
          ctx.strokeShape(shape);
        }}
      />
    </Group>
  );
}

// ---------------------------------------------------------------- free-crop handles
const CROP_HANDLES: (CropHandle & { cursor: string })[] = [
  { x: -1, y: -1, cursor: "nwse-resize" },
  { x: 0, y: -1, cursor: "ns-resize" },
  { x: 1, y: -1, cursor: "nesw-resize" },
  { x: 1, y: 0, cursor: "ew-resize" },
  { x: 1, y: 1, cursor: "nwse-resize" },
  { x: 0, y: 1, cursor: "ns-resize" },
  { x: -1, y: 1, cursor: "nesw-resize" },
  { x: -1, y: 0, cursor: "ew-resize" },
];

/** Crop marks on the edges and corners of the photo; drawn above everything else on the page. */
function CropHandles({ o, W, H, onStart }: { o: ImageObject; W: number; H: number; onStart: (h: CropHandle, evt: MouseEvent | TouchEvent) => void }) {
  const a = photoArea(o, W, H);
  // the marks lie inside the frame, so they can be reached on a photo that fills the page
  const T = 5, L = Math.max(8, Math.min(22, a.w / 4, a.h / 4)), HIT = Math.min(22, L + 4);
  const cursor = (e: Konva.KonvaEventObject<unknown>, c: string | null) => {
    const style = e.target.getStage()?.container().style;
    if (c) style?.setProperty("cursor", c);
    else style?.removeProperty("cursor");
  };
  return (
    <Group name="ui" x={(o.x + o.w / 2) * W} y={(o.y + o.h / 2) * H} offsetX={(o.w * W) / 2} offsetY={(o.h * H) / 2} rotation={o.rotation}>
      <Rect x={a.x} y={a.y} width={a.w} height={a.h} stroke="#231f1b" strokeWidth={1} listening={false} />
      {CROP_HANDLES.map((hd) => {
        const start = (e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
          e.cancelBubble = true;
          onStart({ x: hd.x, y: hd.y }, e.evt);
        };
        return (
          <Group
            key={`${hd.x},${hd.y}`}
            // origin = the point on the frame; the mark is drawn from it inwards
            x={a.x + ((hd.x + 1) / 2) * a.w}
            y={a.y + ((hd.y + 1) / 2) * a.h}
            onMouseDown={start}
            onTouchStart={start}
            onMouseEnter={(e) => cursor(e, hd.cursor)}
            onMouseLeave={(e) => cursor(e, null)}
          >
            <Shape
              fill="#231f1b"
              stroke="#ffffff"
              strokeWidth={1.5}
              sceneFunc={(ctx, shape) => {
                ctx.beginPath();
                if (hd.x !== 0 && hd.y !== 0) {
                  const sx = -hd.x, sy = -hd.y;
                  ctx.moveTo(0, 0);
                  ctx.lineTo(sx * L, 0);
                  ctx.lineTo(sx * L, sy * T);
                  ctx.lineTo(sx * T, sy * T);
                  ctx.lineTo(sx * T, sy * L);
                  ctx.lineTo(0, sy * L);
                  ctx.closePath();
                } else if (hd.x === 0) ctx.rect(-L / 2, hd.y < 0 ? 0 : -T, L, T);
                else ctx.rect(hd.x < 0 ? 0 : -T, -L / 2, T, L);
                ctx.fillStrokeShape(shape);
              }}
              hitFunc={(ctx, shape) => {
                // generous target: inside the frame and a little outside it
                const at = (d: number) => (d === 0 ? -HIT / 2 - 4 : d < 0 ? -8 : -HIT);
                ctx.beginPath();
                ctx.rect(at(hd.x), at(hd.y), HIT + 8, HIT + 8);
                ctx.closePath();
                ctx.fillStrokeShape(shape);
              }}
            />
          </Group>
        );
      })}
    </Group>
  );
}

// ---------------------------------------------------------------- main
const SNAP = 6;

export const PageCanvas = forwardRef<PageCanvasHandle, PageCanvasProps>(function PageCanvas(
  {
    design, width: W, height: H, images, variant = "preview", interactive = false, selectedId = null, selectedIds: selectedIdsProp, cropId = null, cropFree = false,
    hiddenTextId = null, showPlaceholders = true, onSelect, onSelectMany, onChange, onChangeMany, onTextDblClick, onImageDblClick, onReady,
  },
  ref,
) {
  const stageRef = useRef<Konva.Stage>(null);
  const trRef = useRef<Konva.Transformer>(null);
  const layerRef = useRef<Konva.Layer>(null);
  const [guides, setGuides] = useState<{ v: number[]; h: number[] }>({ v: [], h: [] });
  const [marquee, setMarquee] = useState<{ x0: number; y0: number; x1: number; y1: number } | null>(null);
  const selectedIds = useMemo(() => selectedIdsProp ?? (selectedId ? [selectedId] : []), [selectedIdsProp, selectedId]);
  const multi = selectedIds.length > 1;
  useImperativeHandle(ref, () => ({ stage: () => stageRef.current }));

  // redraw once web fonts are ready
  useEffect(() => {
    const redraw = () => layerRef.current?.batchDraw();
    document.fonts?.ready.then(redraw);
    document.fonts?.addEventListener?.("loadingdone", redraw);
    return () => document.fonts?.removeEventListener?.("loadingdone", redraw);
  }, []);

  // make sure every font used on the page is loaded, then redraw
  const fontKeys = useMemo(
    () =>
      Array.from(
        new Set(
          design.objects
            .filter((o): o is TextObject => o.type === "text")
            .map((o) => `${o.fontStyle.includes("italic") ? "italic " : ""}${o.fontStyle.includes("bold") ? "700 " : "400 "}24px "${o.fontFamily}"`),
        ),
      ),
    [design],
  );
  const fontsReady = useMemo(
    () => Promise.allSettled(fontKeys.map((f) => document.fonts?.load(f, "דוגמא אבג"))),
    [fontKeys],
  );
  useEffect(() => {
    fontsReady.then(() => layerRef.current?.batchDraw());
  }, [fontsReady]);

  // report when every needed image element is loaded
  const neededUrls = useMemo(() => {
    const ids = design.objects.filter((o): o is ImageObject => o.type === "image" && !!o.imageId).map((o) => o.imageId!);
    if (design.background.type === "image") ids.push(design.background.imageId);
    return ids.map((id) => urlFor(images[id], variant)).filter(Boolean) as string[];
  }, [design, images, variant]);
  useEffect(() => {
    if (!onReady) return;
    let alive = true;
    Promise.allSettled(neededUrls.map(loadElement))
      .then(() => fontsReady)
      .then(() => document.fonts?.ready)
      .then(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))
      .then(() => alive && onReady());
    return () => {
      alive = false;
    };
  }, [neededUrls, onReady, fontsReady]);

  // attach transformer
  useEffect(() => {
    const tr = trRef.current;
    if (!tr) return;
    const nodes = cropId
      ? []
      : selectedIds.flatMap((id) => {
          const obj = design.objects.find((o) => o.id === id);
          const node = obj && !obj.locked ? stageRef.current?.findOne(`#${id}`) : null;
          return node ? [node] : [];
        });
    tr.nodes(nodes);
    tr.getLayer()?.batchDraw();
  }, [selectedIds, cropId, design]);

  const toRel = (o: EditorObject, node: Konva.Node): Partial<EditorObject> => {
    const w = (o.w * W * node.scaleX()) / W;
    const h = (o.h * H * node.scaleY()) / H;
    return { x: node.x() / W - w / 2, y: node.y() / H - h / 2, w, h, rotation: node.rotation() };
  };

  /** Read back position / size of every node attached to the transformer. */
  const commitNodes = (nodes: Konva.Node[], resized: boolean) => {
    const patches: Record<string, Partial<EditorObject>> = {};
    for (const node of nodes) {
      const o = design.objects.find((x) => x.id === node.id());
      if (!o) continue;
      const patch = toRel(o, node);
      if (resized) {
        const sx = Math.abs(node.scaleX()), sy = Math.abs(node.scaleY());
        node.scale({ x: 1, y: 1 });
        if (o.type === "text" && Math.abs(sx - sy) < 0.02 && sy !== 1) {
          // proportional (corner) resize of a text box also scales the font
          (patch as Partial<TextObject>).fontSize = o.fontSize * sy;
        }
      }
      patches[o.id] = patch;
    }
    const ids = Object.keys(patches);
    if (ids.length === 1) onChange?.(ids[0], patches[ids[0]]);
    else if (ids.length > 1) onChangeMany?.(patches);
  };

  // ------------- drag-box (marquee) selection on the empty page
  const startMarquee = (e: Konva.KonvaEventObject<MouseEvent>) => {
    const stage = stageRef.current;
    const p = stage?.getPointerPosition();
    if (!stage || !p) return;
    const additive = e.evt.shiftKey || e.evt.ctrlKey || e.evt.metaKey;
    const box = { x0: p.x, y0: p.y, x1: p.x, y1: p.y };
    setMarquee(box);
    const rect = stage.container().getBoundingClientRect();
    const move = (ev: MouseEvent) => {
      box.x1 = clamp(ev.clientX - rect.left, 0, W);
      box.y1 = clamp(ev.clientY - rect.top, 0, H);
      setMarquee({ ...box });
    };
    const up = () => {
      window.removeEventListener("mousemove", move);
      window.removeEventListener("mouseup", up);
      setMarquee(null);
      const x0 = Math.min(box.x0, box.x1) / W, x1 = Math.max(box.x0, box.x1) / W;
      const y0 = Math.min(box.y0, box.y1) / H, y1 = Math.max(box.y0, box.y1) / H;
      if ((x1 - x0) * W < 4 && (y1 - y0) * H < 4) {
        if (!additive) onSelect?.(null);
        return;
      }
      const hit = design.objects
        .filter((o) => !o.locked && o.x < x1 && o.x + o.w > x0 && o.y < y1 && o.y + o.h > y0)
        .map((o) => o.id);
      onSelectMany?.(hit, additive);
    };
    window.addEventListener("mousemove", move);
    window.addEventListener("mouseup", up);
  };

  // ------------- snapping while dragging
  const handleDragMove = (o: EditorObject, node: Konva.Node) => {
    if (multi) return; // the transformer moves the whole group – no snapping
    const w = o.w * W, h = o.h * H;
    let cx = node.x(), cy = node.y();
    const vTargets = [0, W / 2, W];
    const hTargets = [0, H / 2, H];
    for (const other of design.objects) {
      if (other.id === o.id || other.rotation) continue;
      vTargets.push(other.x * W, (other.x + other.w / 2) * W, (other.x + other.w) * W);
      hTargets.push(other.y * H, (other.y + other.h / 2) * H, (other.y + other.h) * H);
    }
    const gv: number[] = [], gh: number[] = [];
    let bestX = SNAP + 1, dxFix = 0;
    for (const edge of [cx - w / 2, cx, cx + w / 2])
      for (const t of vTargets) {
        const d = Math.abs(edge - t);
        if (d < bestX) {
          bestX = d;
          dxFix = t - edge;
          gv[0] = t;
        }
      }
    let bestY = SNAP + 1, dyFix = 0;
    for (const edge of [cy - h / 2, cy, cy + h / 2])
      for (const t of hTargets) {
        const d = Math.abs(edge - t);
        if (d < bestY) {
          bestY = d;
          dyFix = t - edge;
          gh[0] = t;
        }
      }
    if (bestX <= SNAP) cx += dxFix;
    if (bestY <= SNAP) cy += dyFix;
    node.position({ x: cx, y: cy });
    setGuides({ v: bestX <= SNAP ? gv : [], h: bestY <= SNAP ? gh : [] });
  };

  // ------------- crop-by-dragging
  const cropDrag = useRef<{ x: number; y: number; fx: number; fy: number } | null>(null);
  /** Drag the photo inside its frame (changes the crop focus, not the frame). */
  const startCropDrag = (o: ImageObject, evt: MouseEvent | TouchEvent) => {
    const pt = (ev: MouseEvent | TouchEvent) => ("touches" in ev ? ev.touches[0] ?? ev.changedTouches[0] : ev);
    const p0 = pt(evt);
    if (!p0) return;
    cropDrag.current = { x: p0.clientX, y: p0.clientY, fx: o.crop.fx, fy: o.crop.fy };
    const move = (ev: PointerEvent) => {
      const img = o.imageId ? images[o.imageId] : undefined;
      if (!cropDrag.current || !img) return;
      const c = coverCrop(img.width, img.height, o.w * W, o.h * H, o.crop);
      const pxPerSrc = (o.w * W) / c.width;
      const rad = (-o.rotation * Math.PI) / 180;
      const dx0 = ev.clientX - cropDrag.current.x, dy0 = ev.clientY - cropDrag.current.y;
      const dx = dx0 * Math.cos(rad) - dy0 * Math.sin(rad);
      const dy = dx0 * Math.sin(rad) + dy0 * Math.cos(rad);
      onChange?.(o.id, {
        crop: {
          ...o.crop,
          // keep the focus inside the range that actually moves the photo, so the next drag responds at once
          fx: clamp(cropDrag.current.fx - dx / pxPerSrc / img.width, c.width / 2 / img.width, 1 - c.width / 2 / img.width),
          fy: clamp(cropDrag.current.fy - dy / pxPerSrc / img.height, c.height / 2 / img.height, 1 - c.height / 2 / img.height),
        },
      } as Partial<ImageObject>);
    };
    const up = () => {
      cropDrag.current = null;
      stageRef.current?.container().style.removeProperty("cursor");
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  /** Drag an edge or a corner of the frame over the photo. */
  const startFreeCrop = (o: ImageObject, handle: CropHandle, evt: MouseEvent | TouchEvent) => {
    const img = o.imageId ? images[o.imageId] : undefined;
    const p0 = "touches" in evt ? evt.touches[0] : evt;
    if (!img || !p0) return;
    const { clientX, clientY } = p0;
    const move = (ev: PointerEvent) => onChange?.(o.id, freeCrop(o, W, H, img.width, img.height, handle, ev.clientX - clientX, ev.clientY - clientY) as Partial<ImageObject>);
    const up = () => {
      stageRef.current?.container().style.removeProperty("cursor");
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };
  const freeCropObj = interactive && cropFree && cropId ? design.objects.find((o): o is ImageObject => o.id === cropId && o.type === "image" && !!o.imageId) : undefined;

  return (
    <Stage
      ref={stageRef}
      width={W}
      height={H}
      onMouseDown={(e) => {
        if (!interactive) return;
        // the background is not listening, so an empty spot hits the stage itself
        if (e.target === e.target.getStage()) startMarquee(e as Konva.KonvaEventObject<MouseEvent>);
      }}
      onTouchStart={(e) => {
        if (!interactive) return;
        if (e.target === e.target.getStage()) onSelect?.(null);
      }}
      onWheel={(e) => {
        // mouse wheel over the selected photo zooms it inside its frame
        if (!interactive) return;
        let node: Konva.Node | null = e.target;
        while (node && node.name() !== "obj") node = node.getParent();
        const o = node && design.objects.find((x) => x.id === node!.id());
        if (!o || o.type !== "image" || !o.imageId || o.locked || (o.id !== selectedId && o.id !== cropId)) return;
        e.evt.preventDefault();
        const zoom = clamp(o.crop.zoom * (e.evt.deltaY < 0 ? 1.08 : 1 / 1.08), 1, Math.max(4, o.crop.zoom));
        onChange?.(o.id, { crop: { ...o.crop, zoom } } as Partial<ImageObject>);
      }}
    >
      <Layer ref={layerRef}>
        <Group name="page-bg">
          <BackgroundNode bg={design.background} W={W} H={H} images={images} variant={variant} />
        </Group>
        {design.objects.map((o) => {
          const w = o.w * W, h = o.h * H;
          const inCrop = cropId === o.id;
          return (
            <Group
              key={o.id}
              id={o.id}
              name="obj"
              x={(o.x + o.w / 2) * W}
              y={(o.y + o.h / 2) * H}
              offsetX={w / 2}
              offsetY={h / 2}
              rotation={o.rotation}
              opacity={o.opacity}
              listening={interactive}
              draggable={interactive && !o.locked && !inCrop}
              onMouseDown={(e) => {
                if (!interactive) return;
                e.cancelBubble = true; // no drag-box from on top of an object
                onSelect?.(o.id, e.evt.shiftKey || e.evt.ctrlKey || e.evt.metaKey);
                if (inCrop && o.type === "image") startCropDrag(o, e.evt);
              }}
              onTouchStart={() => interactive && onSelect?.(o.id)}
              onDblClick={() => {
                if (o.type === "text") onTextDblClick?.(o.id);
                if (o.type === "image") onImageDblClick?.(o.id);
              }}
              onDblTap={() => {
                if (o.type === "text") onTextDblClick?.(o.id);
                if (o.type === "image") onImageDblClick?.(o.id);
              }}
              onDragMove={(e) => handleDragMove(o, e.target)}
              onDragEnd={(e) => {
                setGuides({ v: [], h: [] });
                const group = trRef.current?.nodes() ?? [];
                // a group move fires dragend on every node; the patches are identical and merge into one undo step
                if (multi && group.some((n) => n.id() === o.id)) commitNodes(group, false);
                else onChange?.(o.id, toRel(o, e.target));
              }}
            >
              {o.type === "image" && (
                <ImageNode o={o} W={W} H={H} img={o.imageId ? images[o.imageId] : undefined} variant={variant} showPlaceholder={showPlaceholders} ghost={interactive && inCrop} />
              )}
              {o.type === "text" && <TextNode o={o} W={W} H={H} hidden={hiddenTextId === o.id} />}
              {o.type === "shape" && (
                <Group x={o.flipX ? w : 0} scaleX={o.flipX ? -1 : 1}>
                  <ShapeNode o={o} W={W} H={H} />
                </Group>
              )}
              {interactive && inCrop && (
                <Rect name="ui" width={w} height={h} stroke="#c96f53" strokeWidth={2} dash={[6, 4]} listening={false} />
              )}
              {interactive && o.type === "image" && o.imageId && !multi && selectedIds[0] === o.id && !inCrop && !o.locked && (
                <PanHandle x={w / 2} y={h / 2} rotation={-o.rotation} onStart={(evt) => startCropDrag(o, evt)} />
              )}
            </Group>
          );
        })}
        {interactive && (
          <>
            {marquee && (
              <Rect
                x={Math.min(marquee.x0, marquee.x1)}
                y={Math.min(marquee.y0, marquee.y1)}
                width={Math.abs(marquee.x1 - marquee.x0)}
                height={Math.abs(marquee.y1 - marquee.y0)}
                fill="rgba(201,111,83,0.08)"
                stroke="#c96f53"
                strokeWidth={1}
                dash={[4, 3]}
                listening={false}
              />
            )}
            {guides.v.map((x, i) => (
              <Line key={`v${i}`} points={[x, 0, x, H]} stroke="#e0533d" strokeWidth={1} dash={[4, 4]} listening={false} />
            ))}
            {guides.h.map((y, i) => (
              <Line key={`h${i}`} points={[0, y, W, y]} stroke="#e0533d" strokeWidth={1} dash={[4, 4]} listening={false} />
            ))}
            {freeCropObj && <CropHandles o={freeCropObj} W={W} H={H} onStart={(h, evt) => startFreeCrop(freeCropObj, h, evt)} />}
            <Transformer
              ref={trRef}
              rotationSnaps={[0, 45, 90, 135, 180, 225, 270, 315]}
              rotationSnapTolerance={4}
              anchorSize={9}
              anchorCornerRadius={2}
              borderStroke="#c96f53"
              anchorStroke="#c96f53"
              anchorFill="#fff"
              keepRatio={false}
              ignoreStroke
              boundBoxFunc={(oldBox, newBox) => (newBox.width < 12 || newBox.height < 12 ? oldBox : newBox)}
              onTransformEnd={() => commitNodes(trRef.current?.nodes() ?? [], true)}
            />
          </>
        )}
      </Layer>
    </Stage>
  );
});

/**
 * Annotate PDF — real PDF annotations, written in the browser.
 *
 * Unlike Edit PDF, which draws into the page, everything here is a standard
 * annotation object (Highlight, Underline, StrikeOut, Text, Ink, Square). They
 * show up in Acrobat's and Preview's comment lists, can be edited or deleted
 * later, and carry their own appearance stream so every viewer draws them the
 * same way.
 *
 * Coordinates: the UI works in *display* points — the page as shown, after any
 * /Rotate, origin top-left, 1 unit = 1 PDF point. pdf.js's viewport at scale 1
 * converts between that and the page's own user space, so rotated pages need no
 * special cases here.
 */
import {
  PDFHexString, PDFString, PDFRef,
  pushGraphicsState, popGraphicsState, setGraphicsState,
  setFillingRgbColor, setStrokingRgbColor, setLineWidth, setLineCap, setLineJoin,
  moveTo, lineTo, closePath, fill, stroke, rectangle, LineCapStyle, LineJoinStyle,
  type PDFOperator,
} from 'pdf-lib';
import { getPdfJs, readFileAsArrayBuffer, loadPdf } from './pdf-engine';
import { msg } from '@/i18n/format';

export type AnnotKind = 'highlight' | 'underline' | 'strikeout' | 'comment' | 'ink' | 'box';
export type RGB = [number, number, number];

/** A rectangle in display points, origin top-left. */
export interface DRect { x: number; y: number; w: number; h: number }
export interface DPoint { x: number; y: number }

export interface AnnotSpec {
  /** 1-based page number. */
  page: number;
  kind: AnnotKind;
  color: RGB;
  /** Text-markup lines (highlight / underline / strikeout) or the box. */
  rects?: DRect[];
  /** Where a comment's note icon sits (its top-left corner). */
  point?: DPoint;
  /** A comment's text. */
  text?: string;
  /** Pen strokes. */
  strokes?: DPoint[][];
  /** Shown as the annotation's author in PDF viewers. */
  author?: string;
}

/** One run of text on a page, in display points. */
export interface TextRun {
  str: string;
  x: number;
  y: number;
  w: number;
  h: number;
  /** Reads left-to-right on screen — only then can a run be split by character. */
  horizontal: boolean;
}

/** The pieces of a pdf.js page we use: its text and its scale-1 viewport. */
interface PdfJsPageLike {
  getViewport(o: { scale: number }): {
    width: number; height: number;
    convertToViewportPoint(x: number, y: number): number[];
    convertToPdfPoint(x: number, y: number): number[];
  };
  getTextContent(): Promise<{ items: unknown[] }>;
}

/** Every text run on one page, positioned in display points. */
export async function getPageTextRuns(file: File, pageNumber: number): Promise<TextRun[]> {
  const pdfjsLib = await getPdfJs();
  const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(await readFileAsArrayBuffer(file)) }).promise;
  try {
    const page = await pdf.getPage(pageNumber) as unknown as PdfJsPageLike;
    const vp = page.getViewport({ scale: 1 });
    const content = await page.getTextContent();
    const runs: TextRun[] = [];
    for (const raw of content.items) {
      const it = raw as { str?: string; transform?: number[]; width?: number };
      if (!it.str || !it.str.trim() || !it.transform) continue;
      const [a, b, c, d, e, f] = it.transform;
      const size = Math.hypot(c, d) || Math.hypot(a, b);
      const len = Math.hypot(a, b) || 1;
      const ux = a / len, uy = b / len;          // along the baseline
      const vx = -uy, vy = ux;                     // up from the baseline
      const width = it.width ?? 0;
      if (!size || !width) continue;
      // Ascent ~0.8 of the font size above the baseline, descent ~0.2 below.
      const corners = [
        [e - vx * 0.2 * size, f - vy * 0.2 * size],
        [e - vx * 0.2 * size + ux * width, f - vy * 0.2 * size + uy * width],
        [e + vx * 0.8 * size, f + vy * 0.8 * size],
        [e + vx * 0.8 * size + ux * width, f + vy * 0.8 * size + uy * width],
      ].map(([x, y]) => vp.convertToViewportPoint(x, y));
      const xs = corners.map(p => p[0]);
      const ys = corners.map(p => p[1]);
      const [sx, sy] = vp.convertToViewportPoint(e, f);
      const [tx, ty] = vp.convertToViewportPoint(e + ux, f + uy);
      runs.push({
        str: it.str,
        x: Math.min(...xs),
        y: Math.min(...ys),
        w: Math.max(...xs) - Math.min(...xs),
        h: Math.max(...ys) - Math.min(...ys),
        horizontal: tx - sx > 0 && Math.abs(ty - sy) < 0.1 * Math.abs(tx - sx),
      });
    }
    return runs;
  } finally {
    void pdf.cleanup();
  }
}

/** Shared canvas context for measuring text; null outside a browser. */
let measureCtx: CanvasRenderingContext2D | null | undefined;
function measureWidth(text: string): number {
  if (measureCtx === undefined) {
    measureCtx = typeof document !== 'undefined' ? document.createElement('canvas').getContext('2d') : null;
    if (measureCtx) measureCtx.font = '100px Helvetica, Arial, sans-serif';
  }
  return measureCtx ? measureCtx.measureText(text).width : text.length;
}

/** x of every character boundary in a run: edges[i] is where character i starts. */
function charEdges(r: TextRun): number[] {
  const total = measureWidth(r.str) || r.str.length;
  const edges: number[] = [];
  for (let i = 0; i <= r.str.length; i++) edges.push(r.x + (measureWidth(r.str.slice(0, i)) / total) * r.w);
  return edges;
}

/**
 * Turn a drag from `from` to `to` into one rectangle per text line, the way a
 * text selection works: the first line starts where the drag began, the last
 * ends where it stopped, and lines in between are taken whole. Runs are split
 * by character (estimated from the run's width), so a highlight covers the
 * words dragged over, not the whole run. Returns [] when no text is under the
 * drag — the caller then marks the dragged area instead (scanned pages).
 *
 * Character positions are estimated from proportional font metrics (a canvas
 * measure when one is available), and the selection snaps out to whole words,
 * the way PDF readers select text.
 */
export function selectTextLines(runs: TextRun[], from: DPoint, to: DPoint): DRect[] {
  const [start, end] = from.y <= to.y ? [from, to] : [to, from];
  const top = start.y, bottom = end.y;

  // Group runs into lines by their vertical centre.
  const lines: { cy: number; h: number; runs: TextRun[] }[] = [];
  for (const r of [...runs].sort((p, q) => (p.y + p.h / 2) - (q.y + q.h / 2) || p.x - q.x)) {
    const cy = r.y + r.h / 2;
    const line = lines.find(l => Math.abs(l.cy - cy) < Math.max(l.h, r.h) * 0.5);
    if (line) { line.runs.push(r); line.h = Math.max(line.h, r.h); }
    else lines.push({ cy, h: r.h, runs: [r] });
  }

  // Lines the drag touches vertically. A drag within one line's height still
  // picks that line even if it never crosses its centre.
  const hit = lines.filter(l => l.cy + l.h / 2 >= top && l.cy - l.h / 2 <= bottom);
  if (hit.length === 0) return [];
  hit.sort((p, q) => p.cy - q.cy);

  const out: DRect[] = [];
  hit.forEach((line, i) => {
    const single = hit.length === 1;
    const fromX = single ? Math.min(start.x, end.x) : i === 0 ? start.x : -Infinity;
    const toX = single ? Math.max(start.x, end.x) : i === hit.length - 1 ? end.x : Infinity;
    let left = Infinity, right = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const r of line.runs) {
      let l = r.x, rr = r.x + r.w;
      if (r.horizontal && r.str.length > 0) {
        if (toX < r.x || fromX > r.x + r.w) continue;
        const edges = charEdges(r);
        let i0 = 0, i1 = r.str.length;
        if (fromX > r.x) { while (i0 < r.str.length && edges[i0 + 1] <= fromX) i0++; }
        if (toX < r.x + r.w) { while (i1 > 0 && edges[i1 - 1] >= toX) i1--; }
        // Snap out to whole words.
        while (i0 > 0 && !/\s/.test(r.str[i0 - 1])) i0--;
        while (i1 < r.str.length && !/\s/.test(r.str[i1])) i1++;
        while (i0 < i1 && /\s/.test(r.str[i0])) i0++;
        while (i1 > i0 && /\s/.test(r.str[i1 - 1])) i1--;
        if (i1 <= i0) continue;
        l = edges[i0]; rr = edges[i1];
      } else if (toX < r.x || fromX > r.x + r.w) {
        continue;
      }
      if (rr - l < 0.5) continue;
      left = Math.min(left, l); right = Math.max(right, rr);
      y0 = Math.min(y0, r.y); y1 = Math.max(y1, r.y + r.h);
    }
    if (right > left) out.push({ x: left, y: y0, w: right - left, h: y1 - y0 });
  });
  return out;
}

const pdfDate = (d: Date) => {
  const p = (n: number) => String(n).padStart(2, '0');
  return `D:${d.getUTCFullYear()}${p(d.getUTCMonth() + 1)}${p(d.getUTCDate())}${p(d.getUTCHours())}${p(d.getUTCMinutes())}${p(d.getUTCSeconds())}Z`;
};

/** Write the annotations into the PDF and return the new file. */
export async function annotatePdf(file: File, specs: AnnotSpec[]): Promise<Blob> {
  if (specs.length === 0) throw new Error(msg('Add at least one annotation first.'));
  const bytes = await readFileAsArrayBuffer(file);
  const doc = await loadPdf(bytes);
  const pdfjsLib = await getPdfJs();
  const jsDoc = await pdfjsLib.getDocument({ data: new Uint8Array(bytes.slice(0)) }).promise;
  const now = pdfDate(new Date());
  const ctx = doc.context;

  try {
    const viewports = new Map<number, ReturnType<PdfJsPageLike['getViewport']>>();
    const viewportOf = async (n: number) => {
      if (!viewports.has(n)) viewports.set(n, ((await jsDoc.getPage(n)) as unknown as PdfJsPageLike).getViewport({ scale: 1 }));
      return viewports.get(n)!;
    };

    for (const [index, spec] of specs.entries()) {
      if (spec.page < 1 || spec.page > doc.getPageCount()) continue;
      const page = doc.getPage(spec.page - 1);
      const vp = await viewportOf(spec.page);
      const user = (p: DPoint): [number, number] => {
        const [x, y] = vp.convertToPdfPoint(p.x, p.y);
        return [x, y];
      };
      const [r, g, b] = spec.color;
      const base: Record<string, unknown> = {
        Type: 'Annot',
        C: [r, g, b],
        M: PDFString.of(now),
        CreationDate: PDFString.of(now),
        NM: PDFString.of(`slatepdf-${Date.now().toString(36)}-${index}`),
        P: page.ref,
        F: 4, // print
      };
      if (spec.author?.trim()) base.T = PDFHexString.fromText(spec.author.trim());

      const bbox = (pts: [number, number][], pad: number) => {
        const xs = pts.map(p => p[0]);
        const ys = pts.map(p => p[1]);
        return [Math.min(...xs) - pad, Math.min(...ys) - pad, Math.max(...xs) + pad, Math.max(...ys) + pad];
      };
      const appearance = (box: number[], ops: PDFOperator[], resources?: Record<string, unknown>): PDFRef =>
        ctx.register(ctx.formXObject(ops, { BBox: box, Resources: (resources ?? {}) as never }));

      let annot: Record<string, unknown> | null = null;

      if ((spec.kind === 'highlight' || spec.kind === 'underline' || spec.kind === 'strikeout') && spec.rects?.length) {
        // Corners per line in the order Acrobat expects: top-left, top-right,
        // bottom-left, bottom-right — relative to the text, so it also holds
        // on rotated pages.
        const quads = spec.rects.map(q => [
          user({ x: q.x, y: q.y }), user({ x: q.x + q.w, y: q.y }),
          user({ x: q.x, y: q.y + q.h }), user({ x: q.x + q.w, y: q.y + q.h }),
        ]);
        const rect = bbox(quads.flat(), 1);
        const ops: PDFOperator[] = [pushGraphicsState()];
        let resources: Record<string, unknown> | undefined;
        if (spec.kind === 'highlight') {
          resources = { ExtGState: { GS0: { Type: 'ExtGState', CA: 0.45, ca: 0.45, BM: 'Multiply' } } };
          ops.push(setGraphicsState('GS0'), setFillingRgbColor(r, g, b));
          for (const [tl, tr, bl, br] of quads) {
            ops.push(moveTo(...tl), lineTo(...tr), lineTo(...br), lineTo(...bl), closePath());
          }
          ops.push(fill());
        } else {
          ops.push(setStrokingRgbColor(r, g, b), setLineCap(LineCapStyle.Butt));
          for (const [tl, tr, bl, br] of quads) {
            const height = Math.hypot(tl[0] - bl[0], tl[1] - bl[1]);
            const t = spec.kind === 'underline' ? 0.1 : 0.5; // fraction up from the bottom edge
            const from: [number, number] = [bl[0] + (tl[0] - bl[0]) * t, bl[1] + (tl[1] - bl[1]) * t];
            const to: [number, number] = [br[0] + (tr[0] - br[0]) * t, br[1] + (tr[1] - br[1]) * t];
            ops.push(setLineWidth(Math.max(1, height * 0.07)), moveTo(...from), lineTo(...to), stroke());
          }
        }
        ops.push(popGraphicsState());
        annot = {
          ...base,
          Subtype: spec.kind === 'highlight' ? 'Highlight' : spec.kind === 'underline' ? 'Underline' : 'StrikeOut',
          Rect: rect,
          QuadPoints: quads.flat().flat(),
          AP: { N: appearance(rect, ops, resources) },
        };
      } else if (spec.kind === 'box' && spec.rects?.[0]) {
        const q = spec.rects[0];
        const corners = [user({ x: q.x, y: q.y }), user({ x: q.x + q.w, y: q.y + q.h })];
        const width = 2;
        const rect = bbox(corners, 0);
        const ops = [
          pushGraphicsState(), setStrokingRgbColor(r, g, b), setLineWidth(width),
          rectangle(rect[0] + width / 2, rect[1] + width / 2, rect[2] - rect[0] - width, rect[3] - rect[1] - width),
          stroke(), popGraphicsState(),
        ];
        annot = { ...base, Subtype: 'Square', Rect: rect, BS: { W: width, S: 'S' }, AP: { N: appearance(rect, ops) } };
      } else if (spec.kind === 'ink' && spec.strokes?.some(s => s.length > 1)) {
        const width = 2;
        const strokes = spec.strokes.filter(s => s.length > 1).map(s => s.map(user));
        const rect = bbox(strokes.flat(), width);
        const ops: PDFOperator[] = [
          pushGraphicsState(), setStrokingRgbColor(r, g, b), setLineWidth(width),
          setLineCap(LineCapStyle.Round), setLineJoin(LineJoinStyle.Round),
        ];
        for (const s of strokes) {
          ops.push(moveTo(...s[0]));
          for (const p of s.slice(1)) ops.push(lineTo(...p));
          ops.push(stroke());
        }
        ops.push(popGraphicsState());
        annot = {
          ...base, Subtype: 'Ink', Rect: rect, InkList: strokes.map(s => s.flat()),
          BS: { W: width, S: 'S' }, AP: { N: appearance(rect, ops) },
        };
      } else if (spec.kind === 'comment' && spec.point && spec.text?.trim()) {
        const [x, y] = user(spec.point);
        const size = 20;
        const rect = [x, y - size, x + size, y];
        // A note icon: a filled square with three text lines.
        const ops = [
          pushGraphicsState(), setFillingRgbColor(r, g, b), setStrokingRgbColor(0.25, 0.25, 0.25), setLineWidth(1),
          rectangle(x + 0.5, y - size + 0.5, size - 1, size - 1), fill(),
          rectangle(x + 0.5, y - size + 0.5, size - 1, size - 1), stroke(),
          setLineWidth(1.2),
          moveTo(x + 4, y - 6), lineTo(x + 16, y - 6),
          moveTo(x + 4, y - 10), lineTo(x + 16, y - 10),
          moveTo(x + 4, y - 14), lineTo(x + 12, y - 14), stroke(),
          popGraphicsState(),
        ];
        annot = {
          ...base, Subtype: 'Text', Rect: rect, Name: 'Comment', Open: false,
          Contents: PDFHexString.fromText(spec.text.trim()),
          F: 4 | 8 | 16, // print, no zoom, no rotate — a note icon stays the same size and upright
          AP: { N: appearance(rect, ops) },
        };
      }

      if (annot) page.node.addAnnot(ctx.register(ctx.obj(annot as never)));
    }
  } finally {
    void jsDoc.cleanup();
  }

  const out = await doc.save();
  return new Blob([out as unknown as BlobPart], { type: 'application/pdf' });
}

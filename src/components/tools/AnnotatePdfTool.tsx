'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import { Highlighter, Underline, Strikethrough, MessageSquare, PenLine, Square, Undo2 } from 'lucide-react';
import ToolPage from '@/components/ToolPage';
import { renderPdfPreviews, getPdfPageCount, type PagePreview } from '@/lib/pdf-engine';
import {
  annotatePdf, getPageTextRuns, selectTextLines,
  type AnnotKind, type AnnotSpec, type DPoint, type DRect, type RGB, type TextRun,
} from '@/lib/annotate';
import { useT } from '@/i18n/I18nProvider';

type Placed = AnnotSpec & { id: number };

const COLORS: { rgb: RGB; css: string }[] = [
  { rgb: [1, 0.85, 0], css: '#ffd900' },
  { rgb: [0.35, 0.85, 0.35], css: '#59d959' },
  { rgb: [0.3, 0.6, 1], css: '#4d99ff' },
  { rgb: [1, 0.45, 0.75], css: '#ff73bf' },
  { rgb: [0.9, 0.1, 0.1], css: '#e61a1a' },
];

const css = (c: RGB) => `rgb(${Math.round(c[0] * 255)},${Math.round(c[1] * 255)},${Math.round(c[2] * 255)})`;

/** Add real, editable PDF annotations — highlights, comments, drawings — in the browser. */
export default function AnnotatePdfTool() {
  const t = useT();
  const [file, setFile] = useState<File | null>(null);
  const [previews, setPreviews] = useState<PagePreview[] | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [renderFailed, setRenderFailed] = useState(false);
  const [selectedPage, setSelectedPage] = useState(1);
  const [kind, setKind] = useState<AnnotKind>('highlight');
  const [color, setColor] = useState<RGB>(COLORS[0].rgb);
  const [author, setAuthor] = useState('');
  const [commentText, setCommentText] = useState('');
  const [annots, setAnnots] = useState<Placed[]>([]);
  const [nextId, setNextId] = useState(1);
  const [hint, setHint] = useState<string | null>(null);
  const [runs, setRuns] = useState<Record<number, TextRun[]>>({});
  /** The mark being drawn right now, shown live on the page. */
  const [draft, setDraft] = useState<Omit<Placed, 'id'> | null>(null);
  const dragFrom = useRef<DPoint | null>(null);
  const stroke = useRef<DPoint[]>([]);

  const handleFilesSelected = useCallback(async (files: File[]) => {
    if (!files[0]) return;
    setFile(files[0]);
    setAnnots([]);
    setNextId(1);
    setSelectedPage(1);
    setRuns({});
    setRenderFailed(false);
    try {
      const [pages, count] = await Promise.all([
        renderPdfPreviews(files[0], { scale: 1.5, maxPages: 20 }),
        getPdfPageCount(files[0]),
      ]);
      setPreviews(pages);
      setPageCount(count);
    } catch {
      setPreviews(null);
      setPageCount(0);
      setRenderFailed(true);
    }
  }, []);

  // Text positions for the page in view, so text marks can snap to words.
  useEffect(() => {
    if (!file || runs[selectedPage]) return;
    let cancelled = false;
    getPageTextRuns(file, selectedPage)
      .then(r => { if (!cancelled) setRuns(prev => ({ ...prev, [selectedPage]: r })); })
      .catch(() => { if (!cancelled) setRuns(prev => ({ ...prev, [selectedPage]: [] })); });
    return () => { cancelled = true; };
  }, [file, selectedPage, runs]);

  const current = previews?.find(p => p.page === selectedPage) ?? previews?.[0] ?? null;

  const toolLabel: Record<AnnotKind, string> = {
    highlight: t('Highlight'),
    underline: t('Underline'),
    strikeout: t('Strikethrough'),
    comment: t('Comment'),
    ink: t('Pen'),
    box: t('Box'),
  };
  const toolIcon: Record<AnnotKind, typeof Highlighter> = {
    highlight: Highlighter, underline: Underline, strikeout: Strikethrough,
    comment: MessageSquare, ink: PenLine, box: Square,
  };

  const point = (e: React.PointerEvent<HTMLDivElement>): DPoint | null => {
    if (!current) return null;
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(current.pointWidth, ((e.clientX - rect.left) / rect.width) * current.pointWidth)),
      y: Math.max(0, Math.min(current.pointHeight, ((e.clientY - rect.top) / rect.height) * current.pointHeight)),
    };
  };

  const dragRect = (a: DPoint, b: DPoint): DRect => ({
    x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(a.x - b.x), h: Math.abs(a.y - b.y),
  });

  /** What a text tool would mark for a drag from `a` to `b`. */
  const textRects = (a: DPoint, b: DPoint): DRect[] => {
    const onText = selectTextLines(runs[selectedPage] ?? [], a, b);
    if (onText.length > 0) return onText;
    // No text under the drag (a scan, an image): a highlight marks the area itself.
    const area = dragRect(a, b);
    return kind === 'highlight' && area.w > 3 && area.h > 3 ? [area] : [];
  };

  const add = (spec: Omit<Placed, 'id'>) => {
    setAnnots(prev => [...prev, { ...spec, id: nextId }]);
    setNextId(id => id + 1);
  };

  const onDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const p = point(e);
    if (!p || !current) return;
    setHint(null);
    if (kind === 'comment') {
      if (!commentText.trim()) { setHint(t('Type your comment first, then click where it goes.')); return; }
      add({ page: current.page, kind, color, point: p, text: commentText.trim(), author });
      setCommentText('');
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    dragFrom.current = p;
    stroke.current = [p];
  };

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const from = dragFrom.current;
    const p = point(e);
    if (!from || !p || !current) return;
    if (kind === 'ink') {
      stroke.current.push(p);
      setDraft({ page: current.page, kind, color, strokes: [[...stroke.current]], author });
    } else if (kind === 'box') {
      setDraft({ page: current.page, kind, color, rects: [dragRect(from, p)], author });
    } else {
      setDraft({ page: current.page, kind, color, rects: textRects(from, p), author });
    }
  };

  const onUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const from = dragFrom.current;
    dragFrom.current = null;
    setDraft(null);
    const p = point(e);
    if (!from || !p || !current) return;
    if (kind === 'ink') {
      if (stroke.current.length > 1) add({ page: current.page, kind, color, strokes: [stroke.current], author });
    } else if (kind === 'box') {
      const r = dragRect(from, p);
      if (r.w > 3 && r.h > 3) add({ page: current.page, kind, color, rects: [r], author });
    } else {
      const rects = textRects(from, p);
      if (rects.length > 0) add({ page: current.page, kind, color, rects, author });
      else setHint(t('Drag across the text you want to mark.'));
    }
    stroke.current = [];
  };

  const shown = [...annots.filter(a => a.page === current?.page), ...(draft && draft.page === current?.page ? [{ ...draft, id: -1 }] : [])];

  return (
    <ToolPage
      slug="annotate-pdf"
      accept=".pdf"
      multiple={false}
      processLabel={t('Save Annotated PDF')}
      onFilesSelected={handleFilesSelected}
      workspace={current ? (
        <div>
              <div>
            <p className="text-sm font-medium text-foreground mb-1">
              {kind === 'comment'
                ? t('Click the page to place the comment.')
                : kind === 'ink'
                  ? t('Draw on the page.')
                  : kind === 'box'
                    ? t('Drag on the page to draw a box.')
                    : t('Drag across text to mark it.')}
            </p>
            {hint && <p className="text-xs text-destructive mb-1" role="status">{hint}</p>}
            {previews !== null && previews.length > 1 && (
              <div className="flex flex-wrap items-center gap-1.5 mb-2">
                <span className="text-xs text-muted-foreground mr-1">{t('Page')}</span>
                {previews.map(p => (
                  <button
                    key={p.page}
                    type="button"
                    onClick={() => setSelectedPage(p.page)}
                    className={`px-2 py-1 rounded-md text-xs font-medium border ${selectedPage === p.page ? 'bg-primary text-white border-primary' : 'border-border text-foreground hover:bg-gray-50'}`}
                  >
                    {p.page}
                  </button>
                ))}
              </div>
            )}
            <div
              className={`relative border border-border rounded-lg overflow-hidden bg-white select-none touch-none ${kind === 'comment' ? 'cursor-copy' : 'cursor-crosshair'}`}
              onPointerDown={onDown}
              onPointerMove={onMove}
              onPointerUp={onUp}
              onPointerCancel={() => { dragFrom.current = null; setDraft(null); }}
              data-testid="annotate-surface"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={current.url} alt={t('Page {page}', { page: current.page })} draggable={false} className="block w-full h-auto" />
              <svg
                className="absolute inset-0 w-full h-full pointer-events-none"
                viewBox={`0 0 ${current.pointWidth} ${current.pointHeight}`}
                preserveAspectRatio="none"
              >
                {shown.map(a => {
                  const c = css(a.color);
                  if (a.kind === 'highlight') return a.rects?.map((r, i) => <rect key={`${a.id}-${i}`} x={r.x} y={r.y} width={r.w} height={r.h} fill={c} fillOpacity={0.45} style={{ mixBlendMode: 'multiply' }} />);
                  if (a.kind === 'underline' || a.kind === 'strikeout') {
                    return a.rects?.map((r, i) => {
                      const y = a.kind === 'underline' ? r.y + r.h * 0.9 : r.y + r.h / 2;
                      return <line key={`${a.id}-${i}`} x1={r.x} x2={r.x + r.w} y1={y} y2={y} stroke={c} strokeWidth={Math.max(1, r.h * 0.07)} />;
                    });
                  }
                  if (a.kind === 'box' && a.rects?.[0]) {
                    const r = a.rects[0];
                    return <rect key={a.id} x={r.x} y={r.y} width={r.w} height={r.h} fill="none" stroke={c} strokeWidth={2} />;
                  }
                  if (a.kind === 'ink') {
                    return a.strokes?.map((s, i) => <polyline key={`${a.id}-${i}`} points={s.map(p => `${p.x},${p.y}`).join(' ')} fill="none" stroke={c} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />);
                  }
                  if (a.kind === 'comment' && a.point) {
                    return (
                      <g key={a.id}>
                        <rect x={a.point.x} y={a.point.y} width={20} height={20} fill={c} stroke="#404040" />
                        <path d={`M${a.point.x + 4} ${a.point.y + 6}h12M${a.point.x + 4} ${a.point.y + 10}h12M${a.point.x + 4} ${a.point.y + 14}h8`} stroke="#404040" strokeWidth={1.2} />
                      </g>
                    );
                  }
                  return null;
                })}
              </svg>
            </div>
            {pageCount > (previews?.length ?? 0) && (
              <p className="text-xs text-muted-foreground mt-2">{t('Only the first 20 pages are shown.')}</p>
            )}
          </div>
        </div>
      ) : null}
      options={
        <div className="space-y-4">
          <p className="text-xs text-muted-foreground">{t('Annotations are saved as real PDF comments, so they can be edited or removed later in any PDF reader.')}</p>
          {renderFailed && <p className="text-xs text-muted-foreground">{t('Could not render a preview of this PDF.')}</p>}
          {current && (
            <>
              <div>
                <p className="text-sm font-medium text-foreground mb-2">{t('Tool')}</p>
                <div className="grid grid-cols-3 gap-1.5">
                  {(Object.keys(toolLabel) as AnnotKind[]).map(k => {
                    const Icon = toolIcon[k];
                    return (
                      <button
                        key={k}
                        type="button"
                        onClick={() => { setKind(k); setHint(null); }}
                        aria-pressed={kind === k}
                        className={`flex flex-col items-center gap-1 px-1.5 py-2 rounded-lg text-xs font-medium border ${kind === k ? 'bg-primary text-white border-primary' : 'border-border text-foreground hover:bg-gray-50'}`}
                      >
                        <Icon className="w-4 h-4" /> {toolLabel[k]}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="text-sm font-medium text-foreground mb-2">{t('Colour')}</p>
                <div className="flex gap-2">
                  {COLORS.map(c => (
                    <button
                      key={c.css}
                      type="button"
                      onClick={() => setColor(c.rgb)}
                      aria-label={c.css}
                      aria-pressed={color === c.rgb}
                      className={`w-8 h-8 rounded-full border-2 ${color === c.rgb ? 'border-foreground scale-110' : 'border-white shadow'} transition-transform`}
                      style={{ backgroundColor: c.css }}
                    />
                  ))}
                </div>
              </div>

              {kind === 'comment' && (
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">{t('Comment text')}</label>
                  <textarea
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    rows={3}
                    placeholder={t('Type your comment, then click the page where it belongs.')}
                    className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-foreground mb-2">{t('Your name (optional)')}</label>
                <input
                  type="text"
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                  placeholder={t('Shown as the author in PDF readers')}
                  className="w-full px-4 py-2.5 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <p className="text-sm font-medium text-foreground">{t('Annotations')}</p>
                  {annots.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setAnnots(prev => prev.slice(0, -1))}
                      className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
                    >
                      <Undo2 className="w-3.5 h-3.5" /> {t('Undo')}
                    </button>
                  )}
                </div>
                {annots.length === 0 ? (
                  <p className="text-xs text-muted-foreground">{t('No annotations yet — mark the page above to add one.')}</p>
                ) : (
                  <ul className="space-y-1.5">
                    {annots.map(a => (
                      <li key={a.id} className="flex items-center justify-between gap-2 text-xs">
                        <span className="min-w-0 truncate text-foreground inline-flex items-center gap-1.5">
                          <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: css(a.color) }} />
                          {toolLabel[a.kind]} · {t('Page {page}', { page: a.page })}{a.text ? ` · “${a.text}”` : ''}
                        </span>
                        <button
                          type="button"
                          onClick={() => setAnnots(prev => prev.filter(x => x.id !== a.id))}
                          className="shrink-0 text-muted-foreground hover:text-destructive"
                        >
                          {t('Remove')}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </>
          )}
        </div>
      }
      onProcess={async (files) => {
        if (annots.length === 0) throw new Error(t('Add at least one annotation first.'));
        return annotatePdf(files[0], annots.map(a => ({ page: a.page, kind: a.kind, color: a.color, rects: a.rects, point: a.point, text: a.text, strokes: a.strokes, author: a.author })));
      }}
    />
  );
}

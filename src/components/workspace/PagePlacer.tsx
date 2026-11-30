'use client';

import { useState, useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight, MoveDiagonal } from 'lucide-react';
import { renderPdfPreviews, type PagePreview } from '@/lib/pdf-engine';
import { useT } from '@/i18n/I18nProvider';
import { Loading } from './shared';

/** Where an image sits on a page, in PDF points from the page's bottom-left. */
export interface Box {
  x: number;
  y: number;
  width: number;
}

/** An image ready to be placed: a URL to show and its width / height ratio. */
export interface PlacedImage {
  url: string;
  aspect: number;
}

/**
 * Render the document's pages for placing something on them. Pass
 * `enabled: false` to skip the work until a panel actually needs the pages.
 */
export function usePagePreviews(file: File, enabled = true) {
  const [previews, setPreviews] = useState<PagePreview[]>([]);
  const [loading, setLoading] = useState(true);
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const rendered = await renderPdfPreviews(file, { scale: 1.6 });
        if (cancelled) return;
        setPreviews(rendered);
        setCurrent(c => Math.min(c, rendered.length - 1));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [file, enabled]);

  return { previews, loading, current, setCurrent, page: previews[current] as PagePreview | undefined };
}

/**
 * A page preview with an image on it that can be dragged to move, resized from
 * its corner (keeping its proportions), or jumped to wherever the page is
 * clicked. Used by Sign and by the image Stamp.
 */
export function PagePlacer({
  previews, loading, current, setCurrent, image, box, onBoxChange, imageAlt, imageOpacity = 1,
}: {
  previews: PagePreview[];
  loading: boolean;
  current: number;
  setCurrent: (update: (c: number) => number) => void;
  image: PlacedImage | null;
  box: Box | null;
  onBoxChange: (box: Box) => void;
  imageAlt: string;
  /** Shown on the preview so it matches what will be stamped. */
  imageOpacity?: number;
}) {
  const t = useT();
  const surface = useRef<HTMLDivElement>(null);
  const drag = useRef<{ kind: 'move' | 'resize'; x: number; y: number; box: Box } | null>(null);
  /**
   * When the last drag ended. Releasing the mouse after a drag also fires a
   * click on the page, which would otherwise re-centre the image under the
   * cursor and undo the move or resize the user just made.
   */
  const dragEndedAt = useRef(0);

  const page = previews[current];
  const height = image && box ? box.width / image.aspect : 0;

  const startDrag = (e: React.PointerEvent, mode: 'move' | 'resize') => {
    if (!box) return;
    e.preventDefault();
    e.stopPropagation();
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    drag.current = { kind: mode, x: e.clientX, y: e.clientY, box: { ...box } };
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const active = drag.current;
    if (!active || !page || !surface.current) return;
    const rect = surface.current.getBoundingClientRect();
    const dx = ((e.clientX - active.x) / rect.width) * page.pointWidth;
    const dy = ((e.clientY - active.y) / rect.height) * page.pointHeight;

    if (active.kind === 'move') {
      onBoxChange({ ...active.box, x: active.box.x + dx, y: active.box.y - dy });
    } else {
      // Grow from the top-left corner: the bottom edge moves down with the
      // handle, so y (measured from the page bottom) drops by the extra height.
      const width = Math.max(24, active.box.width + dx);
      const grow = image ? (width - active.box.width) / image.aspect : 0;
      onBoxChange({ ...active.box, width, y: active.box.y - grow });
    }
  };

  const onPointerUp = () => {
    if (drag.current) dragEndedAt.current = performance.now();
    drag.current = null;
  };

  const placeAt = (e: React.MouseEvent) => {
    if (!image || !page || !box || !surface.current || drag.current) return;
    if (performance.now() - dragEndedAt.current < 400) return;
    const rect = surface.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * page.pointWidth - box.width / 2;
    const y = page.pointHeight - ((e.clientY - rect.top) / rect.height) * page.pointHeight - (box.width / image.aspect) / 2;
    onBoxChange({ x, y, width: box.width });
  };

  return (
    <div className="flex flex-col min-h-0">
      {previews.length > 1 && (
        <div className="flex items-center justify-center gap-2 py-2 border-b border-border shrink-0">
          <button
            onClick={() => setCurrent(c => Math.max(0, c - 1))}
            disabled={current === 0}
            className="w-7 h-7 rounded-md border border-border flex items-center justify-center hover:bg-muted disabled:opacity-40 transition-colors"
            aria-label={t('Previous page')}
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <span className="text-xs text-muted-foreground tabular-nums">{t('Page {n} of {total}', { n: current + 1, total: previews.length })}</span>
          <button
            onClick={() => setCurrent(c => Math.min(previews.length - 1, c + 1))}
            disabled={current >= previews.length - 1}
            className="w-7 h-7 rounded-md border border-border flex items-center justify-center hover:bg-muted disabled:opacity-40 transition-colors"
            aria-label={t('Next page')}
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <div className="flex-1 min-h-0 overflow-auto bg-gray-200/70 p-6 flex justify-center">
        {loading ? (
          <Loading message={t('Rendering the document…')} />
        ) : page ? (
          <div
            ref={surface}
            onClick={placeAt}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            className={`relative inline-block self-start shadow-xl max-w-full ${image ? 'cursor-crosshair' : ''}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={page.url} alt={t('Page {n}', { n: current + 1 })} draggable={false} className="block max-w-full h-auto select-none" />

            {image && box && (
              <div
                onPointerDown={(e) => startDrag(e, 'move')}
                className="absolute cursor-move ring-2 ring-primary/70 touch-none"
                style={{
                  left: `${(box.x / page.pointWidth) * 100}%`,
                  top: `${((page.pointHeight - box.y - height) / page.pointHeight) * 100}%`,
                  width: `${(box.width / page.pointWidth) * 100}%`,
                  height: `${(height / page.pointHeight) * 100}%`,
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={image.url} alt={imageAlt} draggable={false} className="w-full h-full select-none" style={{ opacity: imageOpacity }} />
                <span
                  onPointerDown={(e) => startDrag(e, 'resize')}
                  className="absolute -right-2.5 -bottom-2.5 w-6 h-6 rounded-md bg-primary text-white flex items-center justify-center cursor-nwse-resize touch-none"
                >
                  <MoveDiagonal className="w-3.5 h-3.5" />
                </span>
              </div>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}

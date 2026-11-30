'use client';

import { useState, useRef, useCallback } from 'react';
import { Dancing_Script } from 'next/font/google';
import { PenLine, Type as TypeIcon, Eraser } from 'lucide-react';
import { friendlyError } from '@/lib/errors';
import { trimCanvas, renderTextSignature } from '@/lib/signature-render';
import { stampImage } from '@/lib/workspace';
import { msg } from '@/i18n/format';
import { useT } from '@/i18n/I18nProvider';
import { PanelHeader, ApplyButton, inputClass, type PanelProps } from './shared';
import { PagePlacer, usePagePreviews, type Box } from './PagePlacer';

/** The handwriting face a typed name is turned into when the user asks for it. */
const handwriting = Dancing_Script({ weight: '600', subsets: ['latin'], display: 'swap' });

const TYPED_FONT = 'Georgia, "Times New Roman", serif';
const INK = '#111827';

type Kind = 'draw' | 'type';

/**
 * Sign where you want to sign.
 *
 * Drawn and typed signatures both become the same transparent PNG, so the
 * stamp in the document is the pixels shown in the preview — and it is placed
 * by dragging it, not by guessing where whitespace is.
 */
export default function SignPanel({ file, busy, apply }: PanelProps) {
  const t = useT();
  const { previews, loading, current, setCurrent, page } = usePagePreviews(file);

  const [kind, setKind] = useState<Kind>('draw');
  const [name, setName] = useState('');
  const [handwritten, setHandwritten] = useState<boolean | null>(null);
  const [stamp, setStamp] = useState<{ url: string; aspect: number } | null>(null);
  /** Only set once the signature has been moved — until then the default stands. */
  const [moved, setMoved] = useState<Box | null>(null);
  const [error, setError] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const hasDrawn = useRef(false);

  // Where the signature sits. Deriving the default rather than storing it means
  // the signature is always placed, even if it was built before the page had
  // finished rendering — there is no state in which it exists but has nowhere
  // to go.
  const box = !stamp || !page
    ? null
    : moved ?? {
      width: Math.min(180, page.pointWidth * 0.35),
      x: page.pointWidth - Math.min(180, page.pointWidth * 0.35) - 48,
      y: 56,
    };

  // --- drawing pad ---------------------------------------------------------
  const padPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const padDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const ctx = canvasRef.current!.getContext('2d')!;
    const p = padPoint(e);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    drawing.current = true;
    hasDrawn.current = true;
  };

  const padMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current) return;
    const ctx = canvasRef.current!.getContext('2d')!;
    const p = padPoint(e);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
  };

  const padUp = () => { drawing.current = false; };

  const clearPad = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.getContext('2d')!.clearRect(0, 0, canvas.width, canvas.height);
    hasDrawn.current = false;
    setStamp(null);
    setMoved(null);
  };

  // --- building the stamp --------------------------------------------------
  const build = useCallback(async () => {
    setError(null);
    try {
      let canvas: HTMLCanvasElement | null;
      if (kind === 'draw') {
        if (!canvasRef.current || !hasDrawn.current) throw new Error(msg('Draw your signature first.'));
        canvas = trimCanvas(canvasRef.current, 6);
      } else {
        if (!name.trim()) throw new Error(msg('Type your name first.'));
        if (handwritten === null) throw new Error(msg('Choose whether it should be handwritten.'));
        canvas = await renderTextSignature(name, {
          fontFamily: handwritten ? handwriting.style.fontFamily : TYPED_FONT,
          color: INK,
        });
      }
      if (!canvas || canvas.width === 0) throw new Error(msg('There is nothing to place yet.'));

      setStamp({ url: canvas.toDataURL('image/png'), aspect: canvas.width / canvas.height });
      setMoved(null);
    } catch (err) {
      setError(friendlyError(err));
    }
  }, [kind, name, handwritten]);

  const run = async () => {
    if (!stamp || !box || !page) return;
    setError(null);
    const png = new Uint8Array(await (await fetch(stamp.url)).arrayBuffer());
    await apply(
      () => stampImage(file, png, {
        pageIndex: current,
        x: box.x,
        y: box.y,
        width: box.width,
        height: box.width / stamp.aspect,
      }),
      t('Signed page {n}', { n: current + 1 }),
    );
    clearPad();
  };

  return (
    <>
      <PanelHeader
        title={t('Sign')}
        hint={t('Draw or type a signature, then drag it where it belongs.')}
        action={
          <ApplyButton onClick={run} disabled={!stamp || !box} busy={busy}>
            {t('Place signature')}
          </ApplyButton>
        }
      />

      <div className="flex-1 min-h-0 grid lg:grid-cols-[22rem_1fr] overflow-hidden">
        {/* Make the signature */}
        <div className="border-b lg:border-b-0 lg:border-r border-border p-4 space-y-3 overflow-y-auto">
          <div className="flex gap-1.5">
            {([['draw', t('Draw'), PenLine], ['type', t('Type'), TypeIcon]] as const).map(([value, label, Icon]) => (
              <button
                key={value}
                onClick={() => { setKind(value); setStamp(null); setMoved(null); }}
                className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-[13px] font-medium border transition-colors ${
                  kind === value ? 'bg-foreground text-white border-foreground' : 'border-border hover:bg-muted'
                }`}
              >
                <Icon className="w-3.5 h-3.5" /> {label}
              </button>
            ))}
          </div>

          {kind === 'draw' ? (
            <div>
              <canvas
                ref={canvasRef}
                width={640}
                height={220}
                onPointerDown={padDown}
                onPointerMove={padMove}
                onPointerUp={padUp}
                onPointerLeave={padUp}
                className="w-full h-40 bg-white border border-border rounded-xl touch-none cursor-crosshair"
              />
              <button
                onClick={clearPad}
                className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[12px] font-medium border border-border hover:bg-muted transition-colors"
              >
                <Eraser className="w-3 h-3" /> {t('Clear')}
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <input
                value={name}
                onChange={(e) => { setName(e.target.value); setStamp(null); }}
                placeholder={t('Your name')}
                className={inputClass}
                aria-label={t('Signature name')}
              />
              <div>
                <p className="text-[12px] font-medium text-foreground mb-1.5">{t('Should it be handwritten?')}</p>
                <div className="flex gap-1.5">
                  {([[true, t('Yes, handwrite it')], [false, t('No, keep it typed')]] as const).map(([value, label]) => (
                    <button
                      key={String(value)}
                      onClick={() => { setHandwritten(value); setStamp(null); }}
                      className={`flex-1 px-3 py-1.5 rounded-lg text-[12px] font-medium border transition-colors ${
                        handwritten === value ? 'bg-foreground text-white border-foreground' : 'border-border hover:bg-muted'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              {name.trim() && (
                <p
                  className="px-3 py-4 bg-white border border-border rounded-xl text-center text-2xl truncate"
                  style={{ fontFamily: handwritten ? handwriting.style.fontFamily : TYPED_FONT, color: INK }}
                >
                  {name}
                </p>
              )}
            </div>
          )}

          <button
            onClick={build}
            className="w-full px-3 py-2 rounded-lg text-[13px] font-medium border border-border hover:bg-muted transition-colors"
          >
            {stamp ? t('Rebuild signature') : t('Put it on the page')}
          </button>

          {error && <p className="text-[12px] text-destructive">{t(error)}</p>}
          {stamp && (
            <p className="text-[11px] text-muted-foreground leading-snug">
              {t('Click the page to move it there, drag it to nudge, or pull the corner to resize. It goes on page {n}.', { n: current + 1 })}
            </p>
          )}
        </div>

        {/* Place it */}
        <PagePlacer
          previews={previews}
          loading={loading}
          current={current}
          setCurrent={setCurrent}
          image={stamp}
          box={box}
          onBoxChange={setMoved}
          imageAlt={t('Signature')}
        />
      </div>
    </>
  );
}

'use client';

import { useState, useRef } from 'react';
import { Droplets, Hash, ImagePlus } from 'lucide-react';
import {
  addWatermarkToFile, addPageNumbersToFile, type PageNumberFormat,
} from '@/lib/pdf-engine';
import { stampImage } from '@/lib/workspace';
import { friendlyError } from '@/lib/errors';
import { msg } from '@/i18n/format';
import { useT } from '@/i18n/I18nProvider';
import { PanelHeader, ApplyButton, Field, inputClass, type PanelProps } from './shared';
import { PagePlacer, usePagePreviews, type Box } from './PagePlacer';

type Mode = 'watermark' | 'numbers' | 'image';
type Scope = 'page' | 'all';

/** Image types a browser can draw and we can turn into PNG/JPEG for the PDF. */
const IMAGE_ACCEPT = 'image/png,image/jpeg,image/webp,image/gif,image/svg+xml';
/** Longest side kept in the PDF. Plenty for a stamp, and keeps the file small. */
const MAX_SIDE = 2000;

interface StampImage {
  url: string;
  aspect: number;
  /** PNG or JPEG bytes, ready for pdf-lib. */
  bytes: Uint8Array;
}

/**
 * Turn whatever image the user picked into PNG or JPEG bytes pdf-lib can embed.
 * A JPEG that is already small enough is kept byte for byte; everything else is
 * drawn to a canvas (capped at MAX_SIDE) and saved as PNG, which keeps
 * transparency — except a large JPEG photo, which stays JPEG to stay small.
 */
async function prepareImage(picked: File): Promise<StampImage> {
  const src = URL.createObjectURL(picked);
  try {
    const img = new Image();
    img.decoding = 'async';
    img.src = src;
    await img.decode();

    // SVGs without a width/height report 0 — give them a sensible canvas.
    let w = img.naturalWidth || 600;
    let h = img.naturalHeight || (img.naturalWidth ? img.naturalWidth : 600);
    const isJpeg = picked.type === 'image/jpeg' || /\.jpe?g$/i.test(picked.name);

    if (isJpeg && Math.max(w, h) <= MAX_SIDE) {
      const bytes = new Uint8Array(await picked.arrayBuffer());
      return { url: URL.createObjectURL(picked), aspect: w / h, bytes };
    }

    const scale = Math.min(1, MAX_SIDE / Math.max(w, h));
    w = Math.max(1, Math.round(w * scale));
    h = Math.max(1, Math.round(h * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    canvas.getContext('2d')!.drawImage(img, 0, 0, w, h);

    const type = isJpeg ? 'image/jpeg' : 'image/png';
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, type, 0.92));
    if (!blob) throw new Error('canvas export failed');
    return { url: URL.createObjectURL(blob), aspect: w / h, bytes: new Uint8Array(await blob.arrayBuffer()) };
  } finally {
    URL.revokeObjectURL(src);
  }
}

const POSITIONS = [
  'bottom-center', 'bottom-left', 'bottom-right',
  'top-center', 'top-left', 'top-right',
] as const;

const POSITION_LABELS: Record<(typeof POSITIONS)[number], string> = {
  'bottom-center': msg('bottom center'),
  'bottom-left': msg('bottom left'),
  'bottom-right': msg('bottom right'),
  'top-center': msg('top center'),
  'top-left': msg('top left'),
  'top-right': msg('top right'),
};

const FORMATS: { value: PageNumberFormat; label: string }[] = [
  { value: 'n', label: '1' },
  { value: 'page-n', label: msg('Page 1') },
  { value: 'n-of-m', label: msg('1 of 10') },
];

/** Marks on the pages: a watermark, page numbers, or an image placed by hand. */
export default function StampPanel({ file, busy, apply }: PanelProps) {
  const t = useT();
  const [mode, setMode] = useState<Mode>('watermark');

  // --- image stamp ---------------------------------------------------------
  const { previews, loading, current, setCurrent, page } = usePagePreviews(file, mode === 'image');
  const [image, setImage] = useState<StampImage | null>(null);
  const [moved, setMoved] = useState<Box | null>(null);
  const [imageOpacity, setImageOpacity] = useState(1);
  const [scope, setScope] = useState<Scope>('page');
  const [imageError, setImageError] = useState<string | null>(null);
  const picker = useRef<HTMLInputElement>(null);

  // Until the image is moved it sits centred near the top of the page — where
  // the preview opens, so it is in view straight away — at a size that fits.
  const box: Box | null = !image || !page
    ? null
    : moved ?? (() => {
      const width = Math.min(200, page.pointWidth * 0.4, (page.pointHeight * 0.3) * image.aspect);
      const top = page.pointHeight * 0.08;
      return { width, x: (page.pointWidth - width) / 2, y: page.pointHeight - top - width / image.aspect };
    })();

  const onPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files?.[0];
    e.target.value = '';
    if (!picked) return;
    setImageError(null);
    try {
      const prepared = await prepareImage(picked);
      if (image) URL.revokeObjectURL(image.url);
      setImage(prepared);
      setMoved(null);
    } catch {
      setImageError(msg('That image could not be read. Try a PNG or JPG file.'));
    }
  };

  const [text, setText] = useState(() => t('CONFIDENTIAL'));
  const [fontSize, setFontSize] = useState(50);
  const [opacity, setOpacity] = useState(0.3);
  const [rotation, setRotation] = useState(-45);

  const [position, setPosition] = useState<(typeof POSITIONS)[number]>('bottom-center');
  const [start, setStart] = useState(1);
  const [format, setFormat] = useState<PageNumberFormat>('n');

  const run = () => {
    if (mode === 'image') {
      if (!image || !box) return;
      const at = { pageIndex: current, x: box.x, y: box.y, width: box.width, height: box.width / image.aspect };
      return apply(
        () => stampImage(file, image.bytes, at, { opacity: imageOpacity, allPages: scope === 'all' }),
        scope === 'all' ? t('Stamped an image on every page') : t('Stamped an image on page {n}', { n: current + 1 }),
      ).catch(err => setImageError(friendlyError(err)));
    }
    if (mode === 'watermark') {
      return apply(
        () => addWatermarkToFile(file, text, { fontSize, opacity, rotation }),
        t('Watermarked “{text}”', { text }),
      );
    }
    return apply(
      () => addPageNumbersToFile(file, position, start, format),
      t('Added page numbers'),
    );
  };

  const modeSwitch = (
    <div className="flex gap-1.5">
      {([['watermark', t('Watermark'), Droplets], ['numbers', t('Page numbers'), Hash], ['image', t('Image'), ImagePlus]] as const).map(([value, label, Icon]) => (
        <button
          key={value}
          onClick={() => setMode(value)}
          className={`flex-1 min-w-0 inline-flex flex-col items-center justify-center gap-1 px-2 py-2 rounded-lg text-[12px] font-medium leading-tight border transition-colors ${
            mode === value ? 'bg-foreground text-white border-foreground' : 'border-border hover:bg-muted'
          }`}
        >
          <Icon className="w-4 h-4" /> {label}
        </button>
      ))}
    </div>
  );

  return (
    <>
      <PanelHeader
        title={t('Stamp')}
        hint={mode === 'image'
          ? t('Upload a logo, seal or stamp, then drag it where it belongs.')
          : t('Put a watermark or page numbers on every page.')}
        action={
          <ApplyButton
            onClick={run}
            disabled={(mode === 'watermark' && !text.trim()) || (mode === 'image' && (!image || !box))}
            busy={busy}
          >
            {mode === 'watermark' ? t('Add watermark') : mode === 'numbers' ? t('Add page numbers') : t('Place image')}
          </ApplyButton>
        }
      />

      {mode === 'image' ? (
        <div className="flex-1 min-h-0 grid lg:grid-cols-[22rem_1fr] overflow-hidden">
          <div className="border-b lg:border-b-0 lg:border-r border-border p-4 space-y-4 overflow-y-auto">
            {modeSwitch}

            <input ref={picker} type="file" accept={IMAGE_ACCEPT} onChange={onPick} className="hidden" />
            {image ? (
              <div className="flex items-center gap-3 p-3 bg-white border border-border rounded-xl">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={image.url} alt={t('Image')} className="w-14 h-14 object-contain bg-[repeating-conic-gradient(#f4f4f5_0_25%,#fff_0_50%)] bg-[length:12px_12px] rounded-md border border-border" />
                <button
                  onClick={() => picker.current?.click()}
                  className="px-3 py-1.5 rounded-lg text-[12px] font-medium border border-border hover:bg-muted transition-colors"
                >
                  {t('Change image')}
                </button>
              </div>
            ) : (
              <button
                onClick={() => picker.current?.click()}
                className="w-full flex flex-col items-center gap-2 px-4 py-6 rounded-xl border-2 border-dashed border-border hover:border-foreground/40 hover:bg-muted/50 transition-colors"
              >
                <ImagePlus className="w-6 h-6 text-muted-foreground" />
                <span className="text-[13px] font-semibold text-foreground">{t('Choose an image')}</span>
                <span className="text-[11px] text-muted-foreground">{t('PNG, JPG, WebP, GIF or SVG. It stays on this device.')}</span>
              </button>
            )}

            {image && (
              <>
                <Field label={t('Opacity')}>
                  <input
                    type="range" min={0.1} max={1} step={0.05} value={imageOpacity}
                    onChange={(e) => setImageOpacity(Number(e.target.value))}
                    className="w-full accent-foreground"
                  />
                </Field>
                <div>
                  <p className="text-[12px] font-medium text-foreground mb-1.5">{t('Put it on')}</p>
                  <div className="flex gap-1.5">
                    {([['page', t('This page')], ['all', t('Every page')]] as const).map(([value, label]) => (
                      <button
                        key={value}
                        onClick={() => setScope(value)}
                        className={`flex-1 px-3 py-1.5 rounded-lg text-[12px] font-medium border transition-colors ${
                          scope === value ? 'bg-foreground text-white border-foreground' : 'border-border hover:bg-muted'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
                <p className="text-[11px] text-muted-foreground leading-snug">
                  {scope === 'all'
                    ? t('Click the page to move it there, drag it to nudge, or pull the corner to resize. It goes on every page, in the same spot.')
                    : t('Click the page to move it there, drag it to nudge, or pull the corner to resize. It goes on page {n}.', { n: current + 1 })}
                </p>
              </>
            )}
            {imageError && <p className="text-[12px] text-destructive">{t(imageError)}</p>}
          </div>

          <PagePlacer
            previews={previews}
            loading={loading}
            current={current}
            setCurrent={setCurrent}
            image={image ? { url: image.url, aspect: image.aspect } : null}
            box={box}
            onBoxChange={setMoved}
            imageAlt={t('Image')}
            imageOpacity={imageOpacity}
          />
        </div>
      ) : (
      <div className="flex-1 min-h-0 overflow-auto p-6">
        <div className="max-w-lg space-y-5">
          {modeSwitch}

          {mode === 'watermark' ? (
            <div className="space-y-4">
              <Field label={t('Watermark text')}>
                <input value={text} onChange={(e) => setText(e.target.value)} className={inputClass} />
              </Field>
              <div className="grid grid-cols-3 gap-3">
                <Field label={t('Size')}>
                  <input
                    type="number" min={8} max={200} value={fontSize}
                    onChange={(e) => setFontSize(Math.min(200, Math.max(8, Number(e.target.value) || 50)))}
                    className={inputClass}
                  />
                </Field>
                <Field label={t('Opacity')}>
                  <input
                    type="number" min={0.05} max={1} step={0.05} value={opacity}
                    onChange={(e) => setOpacity(Math.min(1, Math.max(0.05, Number(e.target.value) || 0.3)))}
                    className={inputClass}
                  />
                </Field>
                <Field label={t('Angle')}>
                  <input
                    type="number" min={-90} max={90} value={rotation}
                    onChange={(e) => setRotation(Math.min(90, Math.max(-90, Number(e.target.value) || 0)))}
                    className={inputClass}
                  />
                </Field>
              </div>
              <div className="bg-gray-100 rounded-xl h-40 flex items-center justify-center overflow-hidden">
                <span
                  className="font-bold text-gray-500 whitespace-nowrap"
                  style={{
                    opacity,
                    fontSize: Math.max(12, fontSize * 0.5),
                    transform: `rotate(${rotation}deg)`,
                  }}
                >
                  {text || t('CONFIDENTIAL')}
                </span>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <Field label={t('Position')}>
                <select
                  value={position}
                  onChange={(e) => setPosition(e.target.value as (typeof POSITIONS)[number])}
                  className={inputClass}
                >
                  {POSITIONS.map(p => (
                    <option key={p} value={p}>{t(POSITION_LABELS[p])}</option>
                  ))}
                </select>
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label={t('Start at')}>
                  <input
                    type="number" min={0} value={start}
                    onChange={(e) => setStart(Math.max(0, Number(e.target.value) || 1))}
                    className={inputClass}
                  />
                </Field>
                <Field label={t('Style')}>
                  <select
                    value={format}
                    onChange={(e) => setFormat(e.target.value as PageNumberFormat)}
                    className={inputClass}
                  >
                    {FORMATS.map(f => <option key={f.value} value={f.value}>{t(f.label)}</option>)}
                  </select>
                </Field>
              </div>
            </div>
          )}
        </div>
      </div>
      )}
    </>
  );
}

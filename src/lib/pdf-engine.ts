/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import { PDFDocument, PDFDict, PDFName, PDFRef, PDFArray, PDFString, PDFTextField, PDFCheckBox, PDFDropdown, PDFRadioGroup, PDFButton, degrees, rgb, StandardFonts, type PDFFont } from 'pdf-lib';
import { saveAs } from 'file-saver';
import { SITE_NAME, SITE_SLUG } from './site';
import { SERVICE_BUSY_MESSAGE } from './errors';
import { msg } from '@/i18n/format';
import { needsUnicodeFallback, isRenderable, unsupportedCharacters, embedUnicodeFallback } from './unicode-font';

export function getOutputFilename(slug: string, ext: string, seq?: number): string {
  const now = new Date();
  const date = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const label = slug.replace(/-/g, '_');
  // seq keeps multi-file outputs (page images, batches) from colliding on one name
  return `${SITE_SLUG}_${label}_${date}${seq !== undefined ? `_${seq}` : ''}${ext}`;
}

export async function readFileAsArrayBuffer(file: File): Promise<ArrayBuffer> {
  return file.arrayBuffer();
}

/**
 * True when the PDF carries the standard security handler's `/Encrypt` entry
 * — whether or not a password is actually needed to open it. An owner-
 * password-only file (the common "no printing/copying" case) is still
 * encrypted by this definition, which is exactly what callers need to know:
 * pdf-lib can parse an encrypted file's structure (object numbers, page
 * count, trailer) without a password, but it has no decryption code at all —
 * `ignoreEncryption` only suppresses the error it would otherwise throw.
 * Every string and content stream it then reads or copies is still raw
 * ciphertext, so anything built from it (merged, split, rotated,
 * watermarked...) comes out corrupted while silently "succeeding".
 */
function isEncryptedBytes(bytes: Uint8Array): boolean {
  const marker = [0x2f, 0x45, 0x6e, 0x63, 0x72, 0x79, 0x70, 0x74]; // "/Encrypt"
  outer: for (let i = bytes.length - 1; i >= marker.length - 1; i--) {
    if (bytes[i] !== marker[marker.length - 1]) continue;
    for (let j = 0; j < marker.length; j++) {
      if (bytes[i - marker.length + 1 + j] !== marker[j]) continue outer;
    }
    return true;
  }
  return false;
}

export async function loadPdf(data: ArrayBuffer): Promise<PDFDocument> {
  // Refusing here, once, protects every caller (merge/split/rotate/watermark/
  // compress/repair/edit/...) instead of each one silently corrupting its
  // output on encrypted input.
  if (isEncryptedBytes(new Uint8Array(data))) {
    throw new OpenPasswordRequiredError(
      'This PDF is password protected, so it can’t be read for editing. Remove the password with Unlock PDF first, then bring the result back here.',
    );
  }
  try {
    return await PDFDocument.load(data, { ignoreEncryption: true });
  } catch (err: any) {
    console.error(err);
    throw new Error(msg('This file could not be read as a PDF. It may be corrupted or not a valid PDF.'));
  }
}

function toBlob(bytes: Uint8Array): Blob {
  return new Blob([bytes as any], { type: 'application/pdf' });
}

// Single shared pdf.js loader. The worker ships bundled with the app (no CDN),
// so every tool works offline, in Electron, and can never hit an API/worker
// version mismatch. The legacy build is used because the modern one requires
// bleeding-edge JS features (e.g. Map.getOrInsertComputed) that many otherwise
// current browsers don't have yet.
export async function getPdfJs() {
  const pdfjsLib = await import('pdfjs-dist/legacy/build/pdf.mjs');
  if (!pdfjsLib.GlobalWorkerOptions.workerSrc && !pdfjsLib.GlobalWorkerOptions.workerPort) {
    pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
      'pdfjs-dist/legacy/build/pdf.worker.min.mjs',
      import.meta.url,
    ).toString();
  }
  return pdfjsLib;
}

// Browsers cap canvas dimensions (~16k px) and large canvases exhaust memory.
// Clamp the render scale so no side exceeds maxDim.
function safeScale(baseWidth: number, baseHeight: number, desiredScale: number, maxDim = 8000): number {
  const largest = Math.max(baseWidth, baseHeight) * desiredScale;
  return largest > maxDim ? desiredScale * (maxDim / largest) : desiredScale;
}

function canvasToJpgBytes(canvas: HTMLCanvasElement, quality: number): Uint8Array<ArrayBuffer> {
  const dataUrl = canvas.toDataURL('image/jpeg', quality);
  return Uint8Array.from(atob(dataUrl.split(',')[1]), c => c.charCodeAt(0));
}

/**
 * Parse a user-facing page spec like "1, 3, 5-8" into a sorted, deduplicated
 * list of page numbers. Throws a clear error when the spec references pages
 * outside 1..totalPages, so tools fail with a readable message instead of a
 * cryptic pdf-lib index error.
 */
export function parsePageSpec(input: string, totalPages: number): number[] {
  const pages = new Set<number>();
  const invalid: string[] = [];
  for (const rawPart of input.split(',')) {
    const part = rawPart.trim();
    if (!part) continue;
    const m = part.match(/^(\d+)\s*-\s*(\d+)$/);
    if (m) {
      const start = parseInt(m[1], 10);
      const end = parseInt(m[2], 10);
      if (start < 1 || end > totalPages || start > end) { invalid.push(part); continue; }
      for (let p = start; p <= end; p++) pages.add(p);
    } else if (/^\d+$/.test(part)) {
      const n = parseInt(part, 10);
      if (n < 1 || n > totalPages) { invalid.push(part); continue; }
      pages.add(n);
    } else {
      invalid.push(part);
    }
  }
  if (invalid.length > 0) {
    throw new Error(`Invalid page reference${invalid.length > 1 ? 's' : ''}: ${invalid.join(', ')}. This document has ${totalPages} page${totalPages === 1 ? '' : 's'}.`);
  }
  return Array.from(pages).sort((a, b) => a - b);
}

function assertValidPageNumbers(pageNumbers: number[], totalPages: number, what = 'page') {
  const bad = pageNumbers.filter(n => !Number.isInteger(n) || n < 1 || n > totalPages);
  if (bad.length > 0) {
    throw new Error(`Invalid ${what} number${bad.length > 1 ? 's' : ''}: ${bad.join(', ')}. This document has ${totalPages} page${totalPages === 1 ? '' : 's'}.`);
  }
}

export async function mergePdfs(files: File[]): Promise<Blob> {
  if (files.length < 2) throw new Error(msg('Select at least 2 PDF files to merge.'));
  const merged = await PDFDocument.create();
  for (const file of files) {
    const buf = await readFileAsArrayBuffer(file);
    let doc: PDFDocument;
    try {
      doc = await loadPdf(buf);
    } catch {
      throw new Error(`"${file.name}" could not be read. It may be corrupted or not a valid PDF.`);
    }
    const pages = await merged.copyPages(doc, doc.getPageIndices());
    pages.forEach(p => merged.addPage(p));
  }
  return toBlob(await merged.save({ useObjectStreams: true }));
}

export async function splitPdf(file: File, ranges: { start: number; end: number }[]): Promise<Blob[]> {
  const buf = await readFileAsArrayBuffer(file);
  const src = await loadPdf(buf);
  const total = src.getPageCount();
  for (const range of ranges) {
    if (range.start < 1 || range.end > total || range.start > range.end) {
      throw new Error(`Invalid range ${range.start}-${range.end}. This document has ${total} page${total === 1 ? '' : 's'}.`);
    }
  }
  const results: Blob[] = [];
  for (const range of ranges) {
    const newDoc = await PDFDocument.create();
    const indices = Array.from({ length: range.end - range.start + 1 }, (_, i) => range.start - 1 + i);
    const pages = await newDoc.copyPages(src, indices);
    pages.forEach(p => newDoc.addPage(p));
    results.push(toBlob(await newDoc.save({ useObjectStreams: true })));
  }
  return results;
}

export async function removePagesFromFile(file: File, pageNumbers: number[]): Promise<Blob> {
  const buf = await readFileAsArrayBuffer(file);
  const src = await loadPdf(buf);
  const total = src.getPageCount();
  assertValidPageNumbers(pageNumbers, total);
  const keepIndices = Array.from({ length: total }, (_, i) => i).filter(i => !pageNumbers.includes(i + 1));
  if (keepIndices.length === 0) throw new Error(msg('Cannot remove every page — the PDF would be empty.'));
  const newDoc = await PDFDocument.create();
  const pages = await newDoc.copyPages(src, keepIndices);
  pages.forEach(p => newDoc.addPage(p));
  return toBlob(await newDoc.save({ useObjectStreams: true }));
}

export async function extractPages(file: File, pageNumbers: number[]): Promise<Blob> {
  const buf = await readFileAsArrayBuffer(file);
  const src = await loadPdf(buf);
  assertValidPageNumbers(pageNumbers, src.getPageCount());
  const newDoc = await PDFDocument.create();
  const indices = pageNumbers.map(n => n - 1);
  const pages = await newDoc.copyPages(src, indices);
  pages.forEach(p => newDoc.addPage(p));
  return toBlob(await newDoc.save({ useObjectStreams: true }));
}

export async function reorderPages(file: File, newOrder: number[]): Promise<Blob> {
  const buf = await readFileAsArrayBuffer(file);
  const src = await loadPdf(buf);
  assertValidPageNumbers(newOrder, src.getPageCount());
  const newDoc = await PDFDocument.create();
  const indices = newOrder.map(n => n - 1);
  const pages = await newDoc.copyPages(src, indices);
  pages.forEach(p => newDoc.addPage(p));
  return toBlob(await newDoc.save({ useObjectStreams: true }));
}

export async function rotatePages(file: File, pageNumbers: number[], angle: 90 | 180 | 270 | -90 | -180 | -270): Promise<Blob> {
  const buf = await readFileAsArrayBuffer(file);
  const src = await loadPdf(buf);
  assertValidPageNumbers(pageNumbers, src.getPageCount());
  for (const num of pageNumbers) {
    const page = src.getPage(num - 1);
    const current = page.getRotation().angle;
    // PDF viewers only accept rotations of 0/90/180/270 — normalize.
    const normalized = ((current + angle) % 360 + 360) % 360;
    page.setRotation(degrees(normalized));
  }
  return toBlob(await src.save({ useObjectStreams: true }));
}

export interface OptimizeResult {
  blob: Blob;
  originalSize: number;
  optimizedSize: number;
  savedBytes: number;
  savedPercent: number;
  metadataStripped: boolean;
}

/**
 * Lossless optimization: rebuilds the file with compressed object streams
 * (also discarding orphaned objects, old incremental-save revisions and, when
 * requested, document metadata). Text stays selectable and images untouched.
 * If the rebuilt file is not smaller, the original is returned unchanged.
 */
export async function optimizePdf(file: File, options?: { stripMetadata?: boolean }): Promise<OptimizeResult> {
  const buf = await readFileAsArrayBuffer(file);
  const src = await loadPdf(buf);

  const stripMetadata = options?.stripMetadata ?? false;
  if (stripMetadata) {
    src.setTitle('');
    src.setAuthor('');
    src.setSubject('');
    src.setKeywords([]);
    src.setCreator('');
    src.setProducer('');
  }

  const optimized = await src.save({ useObjectStreams: true, addDefaultPage: false });
  const useOptimized = optimized.byteLength < file.size;
  const blob = useOptimized ? toBlob(optimized) : new Blob([buf], { type: 'application/pdf' });

  return {
    blob,
    originalSize: file.size,
    optimizedSize: blob.size,
    savedBytes: Math.max(0, file.size - blob.size),
    savedPercent: file.size > 0 ? Math.max(0, Math.round((1 - blob.size / file.size) * 100)) : 0,
    metadataStripped: stripMetadata,
  };
}

export async function compressPdf(file: File): Promise<Blob> {
  return (await optimizePdf(file)).blob;
}

export interface RepairResult {
  blob: Blob;
  pages: number;
  mode: 'structure' | 'rebuild';
  message: string;
}

/**
 * Repair a damaged PDF. First tries a structural repair: pdf-lib re-parses the
 * document and writes a brand-new file with a fresh cross-reference table,
 * object numbering and trailer — this fixes the most common corruption
 * (truncated xref, broken offsets, bad incremental saves) while keeping all
 * content intact. If parsing fails entirely, falls back to pdf.js (which has a
 * far more tolerant parser), re-rendering each page and rebuilding the PDF
 * with an invisible text layer so text stays selectable.
 */
/**
 * A structural repair can "succeed" — pdf-lib parses a page count and writes a
 * clean file — while every page's content stream is actually empty or garbage,
 * which is exactly the kind of damage a truncated/corrupted file has. Confirm
 * each page has more than a trivial number of drawing operators before
 * trusting the fast path; if any page looks blank, the slower rasterize
 * fallback below is the one actually built to recover damaged content.
 */
async function pagesLookIntact(bytes: Uint8Array, expectedPages: number): Promise<boolean> {
  let pdf;
  try {
    const pdfjsLib = await getPdfJs();
    // Copy: pdf.js transfers the buffer to its worker, which detaches the
    // caller's copy — the same bytes are blobbed into the download afterwards.
    pdf = await pdfjsLib.getDocument({ data: bytes.slice(), stopAtErrors: false }).promise;
    if (pdf.numPages !== expectedPages) return false;
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const ops = await page.getOperatorList();
      if (!ops || ops.fnArray.length <= 2) return false;
    }
    return true;
  } catch {
    return false;
  } finally {
    void pdf?.cleanup();
  }
}

export async function repairPdf(file: File, onProgress?: (msg: string) => void): Promise<RepairResult> {
  const buf = await readFileAsArrayBuffer(file);
  if (isEncryptedBytes(new Uint8Array(buf))) {
    throw new OpenPasswordRequiredError(
      'This PDF is password protected, so its contents can’t be read to check or repair. Remove the password with Unlock PDF first, then bring the result back here.',
    );
  }

  try {
    onProgress?.(msg('Attempting structural repair...'));
    const src = await PDFDocument.load(buf, { ignoreEncryption: true, throwOnInvalidObject: false });
    const pageCount = src.getPageCount();
    if (pageCount === 0) throw new Error('no pages');
    const bytes = await src.save({ useObjectStreams: true, addDefaultPage: false });
    onProgress?.(msg('Verifying the repaired pages...'));
    if (!(await pagesLookIntact(bytes, pageCount))) throw new Error('repaired pages are empty or unreadable');
    return {
      blob: toBlob(bytes),
      pages: pageCount,
      mode: 'structure',
      message: msg('Rebuilt the PDF structure (cross-reference table, object numbering and trailer). All content preserved.'),
    };
  } catch {
    // fall through to full rebuild
  }

  onProgress?.(msg('Structure unreadable — rebuilding page by page...'));
  const pdfjsLib = await getPdfJs();
  const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(buf), stopAtErrors: false }).promise;
  const rebuilt = await PDFDocument.create();
  const font = await rebuilt.embedFont(StandardFonts.Helvetica);
  const unicodeFont = await embedUnicodeFallback(rebuilt);

  for (let i = 1; i <= pdf.numPages; i++) {
    onProgress?.(`Recovering page ${i} of ${pdf.numPages}...`);
    const page = await pdf.getPage(i);
    const baseVp = page.getViewport({ scale: 1 });
    const scale = safeScale(baseVp.width, baseVp.height, 2);
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);
    const ctx = canvas.getContext('2d')!;
    await page.render({ canvasContext: ctx, viewport, canvas }).promise;

    const img = await rebuilt.embedJpg(canvasToJpgBytes(canvas, 0.92));
    const pdfPage = rebuilt.addPage([baseVp.width, baseVp.height]);
    pdfPage.drawImage(img, { x: 0, y: 0, width: baseVp.width, height: baseVp.height });
    await drawInvisibleTextLayer(pdfPage, page, baseVp, font, unicodeFont);
  }
  void pdf.cleanup();

  return {
    blob: toBlob(await rebuilt.save()),
    pages: pdf.numPages,
    mode: 'rebuild',
    message: `The file was too damaged for structural repair, so all ${pdf.numPages} page${pdf.numPages === 1 ? '' : 's'} were recovered and rebuilt into a fresh PDF with a searchable text layer.`,
  };
}

/**
 * Overlay the page's real text (from pdf.js) as invisible glyphs so
 * rasterized pages stay selectable and searchable. Prefers the bundled
 * Unicode fallback font for a run it can render in full — Helvetica alone
 * would otherwise silently blank out anything outside Latin-1 (Cyrillic,
 * Greek, Vietnamese, Polish/Turkish letters, smart punctuation...).
 */
async function drawInvisibleTextLayer(pdfPage: any, pdfjsPage: any, baseVp: any, font: any, unicodeFont: any = null) {
  try {
    const content = await pdfjsPage.getTextContent();
    for (const item of content.items) {
      if (!('str' in item) || !item.str.trim()) continue;
      const tx = (item as any).transform;
      const fontSize = Math.abs(tx[3]) || Math.abs(tx[0]) || 10;
      const x = tx[4];
      const y = tx[5];
      const raw = item.str;
      const useUnicode = unicodeFont && needsUnicodeFallback(raw) && isRenderable(raw);
      const clean = useUnicode ? raw : raw.replace(/[^\x20-\x7E\xA0-\xFF]/g, ' ');
      if (!clean.trim()) continue;
      try {
        pdfPage.drawText(clean, { x, y, size: fontSize, font: useUnicode ? unicodeFont : font, opacity: 0 });
      } catch { /* skip glyphs neither font can encode */ }
    }
  } catch { /* text layer is best-effort */ }
}

export interface CompressResult {
  blob: Blob;
  originalSize: number;
  compressedSize: number;
  targetSize: number;
  achieved: boolean;
  quality: number;
  pages: number;
}

export async function compressToTargetSize(file: File, targetBytes: number, onProgress?: (msg: string) => void): Promise<CompressResult> {
  const pdfjsLib = await getPdfJs();

  const originalSize = file.size;
  const buf = await readFileAsArrayBuffer(file);
  if (isEncryptedBytes(new Uint8Array(buf))) {
    throw new OpenPasswordRequiredError(
      'This PDF is password protected, so it can’t be read to compress. Remove the password with Unlock PDF first, then bring the result back here.',
    );
  }
  // Copy for pdf.js: it transfers the buffer to its worker, which would
  // detach `buf` — and `buf` is blobbed untouched below when no compression
  // is needed (target >= original size).
  const pdfDoc = await pdfjsLib.getDocument({ data: new Uint8Array(buf.slice(0)) }).promise;
  const numPages = pdfDoc.numPages;

  try {
    if (targetBytes >= originalSize) {
      return { blob: new Blob([buf], { type: 'application/pdf' }), originalSize, compressedSize: originalSize, targetSize: targetBytes, achieved: true, quality: 1, pages: numPages };
    }

    // Pass 1 — lossless: rebuild with compressed object streams. If this alone
    // hits the target the text stays fully selectable and nothing is rasterized.
    try {
      onProgress?.(msg('Trying lossless compression...'));
      const lossless = await optimizePdf(file);
      if (lossless.blob.size <= targetBytes) {
        return { blob: lossless.blob, originalSize, compressedSize: lossless.blob.size, targetSize: targetBytes, achieved: true, quality: 1, pages: numPages };
      }
    } catch { /* corrupted structure — continue with raster pipeline */ }

    async function renderAndBuild(scale: number): Promise<Blob> {
      const doc = await PDFDocument.create();
      const font = await doc.embedFont(StandardFonts.Helvetica);
      const unicodeFont = await embedUnicodeFallback(doc);
      for (let i = 1; i <= numPages; i++) {
        const page = await pdfDoc.getPage(i);
        const baseVp = page.getViewport({ scale: 1 });
        const clamped = safeScale(baseVp.width, baseVp.height, scale, 4000);
        const viewport = page.getViewport({ scale: clamped });
        const canvas = document.createElement('canvas');
        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);
        const ctx = canvas.getContext('2d')!;
        await page.render({ canvasContext: ctx, viewport, canvas }).promise;
        const img = await doc.embedJpg(canvasToJpgBytes(canvas, qualityForScale(scale)));
        // Page keeps its original size in points — only the raster resolution changes.
        const pdfPage = doc.addPage([baseVp.width, baseVp.height]);
        pdfPage.drawImage(img, { x: 0, y: 0, width: baseVp.width, height: baseVp.height });
        await drawInvisibleTextLayer(pdfPage, page, baseVp, font, unicodeFont);
      }
      return toBlob(await doc.save());
    }

    function qualityForScale(scale: number): number {
      if (scale >= 2) return 0.92;
      if (scale >= 1.5) return 0.85;
      if (scale >= 1.2) return 0.75;
      if (scale >= 1) return 0.65;
      if (scale >= 0.8) return 0.55;
      if (scale >= 0.6) return 0.45;
      return 0.35;
    }

    const scales = [2, 1.8, 1.6, 1.4, 1.2, 1, 0.9, 0.8, 0.7, 0.6, 0.5, 0.4];

    for (const scale of scales) {
      onProgress?.(`Trying quality level ${Math.round(qualityForScale(scale) * 100)}%...`);
      const blob = await renderAndBuild(scale);
      if (blob.size <= targetBytes) {
        return { blob, originalSize, compressedSize: blob.size, targetSize: targetBytes, achieved: true, quality: qualityForScale(scale), pages: numPages };
      }
    }

    const finalBlob = await renderAndBuild(0.4);
    return { blob: finalBlob, originalSize, compressedSize: finalBlob.size, targetSize: targetBytes, achieved: finalBlob.size <= targetBytes, quality: 0.35, pages: numPages };
  } finally {
    void pdfDoc.cleanup();
  }
}

/**
 * A page as the reader sees it.
 *
 * /Rotate means the page's own coordinates are not the ones on screen: a
 * landscape-looking A4 page is still 595 by 842 underneath. Anything positioned
 * the way a person would describe it — "bottom centre", "across the middle" —
 * has to be worked out in display space and mapped back.
 */
export function displayFrame(page: import('pdf-lib').PDFPage) {
  const { width, height } = page.getSize();
  const turn = ((page.getRotation().angle % 360) + 360) % 360;
  const swapped = turn === 90 || turn === 270;
  return {
    turn,
    width: swapped ? height : width,
    height: swapped ? width : height,
    /** Display point (origin bottom-left, y up) to the page's own coordinates. */
    toUser(u: number, v: number): [number, number] {
      if (turn === 90) return [width - v, u];
      if (turn === 180) return [width - u, height - v];
      if (turn === 270) return [v, height - u];
      return [u, v];
    },
  };
}

export type PageNumberFormat = 'n' | 'page-n' | 'n-of-m';

export async function addPageNumbersToFile(
  file: File,
  position: 'bottom-center' | 'bottom-left' | 'bottom-right' | 'top-center' | 'top-left' | 'top-right',
  startNum: number = 1,
  format: PageNumberFormat = 'n',
): Promise<Blob> {
  const buf = await readFileAsArrayBuffer(file);
  const src = await loadPdf(buf);
  const font = await src.embedFont(StandardFonts.Helvetica);
  const total = src.getPageCount();

  for (let i = 0; i < total; i++) {
    const page = src.getPage(i);
    const frame = displayFrame(page);
    const n = startNum + i;
    const text = format === 'page-n' ? `Page ${n}` : format === 'n-of-m' ? `${n} of ${startNum + total - 1}` : `${n}`;
    const fontSize = 12;
    const textWidth = font.widthOfTextAtSize(text, fontSize);

    // "Bottom right" means the corner the reader sees, not the corner the page
    // structure calls bottom right.
    let u: number;
    if (position.includes('left')) u = 40;
    else if (position.includes('right')) u = frame.width - textWidth - 40;
    else u = (frame.width - textWidth) / 2;
    const v = position.includes('top') ? frame.height - 40 : 30;

    const [x, y] = frame.toUser(u, v);
    page.drawText(text, { x, y, size: fontSize, font, color: rgb(0, 0, 0), rotate: degrees(frame.turn) });
  }

  return toBlob(await src.save());
}

export async function addWatermarkToFile(file: File, text: string, options?: { fontSize?: number; opacity?: number; rotation?: number }): Promise<Blob> {
  // Helvetica only encodes WinAnsi/Latin-1 — CJK, Cyrillic, Arabic or even a
  // curly apostrophe/em-dash from autocorrect would otherwise throw and fail
  // the whole watermark instead of just this one run of text.
  if (!isRenderable(text)) {
    const bad = unsupportedCharacters(text).slice(0, 5).join(' ');
    throw new Error(`This watermark text contains characters this app can't render yet (${bad}). Try different text — Latin, Cyrillic, Greek, Vietnamese and most accented languages all work.`);
  }
  const buf = await readFileAsArrayBuffer(file);
  const src = await loadPdf(buf);
  const font = needsUnicodeFallback(text) ? await embedUnicodeFallback(src, true) : await src.embedFont(StandardFonts.HelveticaBold);

  const fontSize = options?.fontSize || 50;
  const opacity = options?.opacity || 0.3;
  const rotation = options?.rotation || -45;

  for (let i = 0; i < src.getPageCount(); i++) {
    const page = src.getPage(i);
    const frame = displayFrame(page);
    const textWidth = font.widthOfTextAtSize(text, fontSize);
    const textHeight = font.heightAtSize(fontSize);

    // pdf-lib rotates around the text origin (baseline start), so compute the
    // origin that puts the rotated text's center at the center of the page as
    // it is displayed, then turn it by the page's own rotation as well so the
    // angle is the one the reader sees.
    const rad = (rotation * Math.PI) / 180;
    const u = frame.width / 2 - (textWidth / 2) * Math.cos(rad) + (textHeight / 2) * Math.sin(rad);
    const v = frame.height / 2 - (textWidth / 2) * Math.sin(rad) - (textHeight / 2) * Math.cos(rad);
    const [x, y] = frame.toUser(u, v);

    page.drawText(text, {
      x,
      y,
      size: fontSize,
      font,
      color: rgb(0.5, 0.5, 0.5),
      opacity,
      rotate: degrees(rotation + frame.turn),
    });
  }

  return toBlob(await src.save());
}

export async function cropPdf(file: File, margins: { top: number; bottom: number; left: number; right: number }): Promise<Blob> {
  const buf = await readFileAsArrayBuffer(file);
  const src = await loadPdf(buf);

  for (let i = 0; i < src.getPageCount(); i++) {
    const page = src.getPage(i);
    const { width, height } = page.getSize();
    const frame = displayFrame(page);

    // The margins are the ones the reader would point at, so on a rotated page
    // they have to be turned to match the page's own edges.
    const edges = frame.turn === 90
      ? { left: margins.bottom, right: margins.top, bottom: margins.right, top: margins.left }
      : frame.turn === 180
        ? { left: margins.right, right: margins.left, bottom: margins.top, top: margins.bottom }
        : frame.turn === 270
          ? { left: margins.top, right: margins.bottom, bottom: margins.left, top: margins.right }
          : margins;

    const boxWidth = width - edges.left - edges.right;
    const boxHeight = height - edges.top - edges.bottom;
    if (boxWidth <= 1 || boxHeight <= 1) {
      throw new Error(`Those margins would leave nothing of page ${i + 1}.`);
    }
    page.setMediaBox(edges.left, edges.bottom, boxWidth, boxHeight);
    page.setCropBox(edges.left, edges.bottom, boxWidth, boxHeight);
  }

  return toBlob(await src.save());
}

/**
 * Thrown when a PDF cannot be opened at all without a document-open password.
 *
 * This is the one lock that genuinely cannot be lifted without the password —
 * the file's contents are encrypted, so there is nothing to read until the
 * right key is supplied. It is distinct from the far more common owner
 * (permissions) password, which only restricts printing/copying/editing and
 * leaves the file openable by anyone; that one is removed here with no password
 * at all.
 */
export class OpenPasswordRequiredError extends Error {
  constructor(message = 'This PDF needs a password to open. Enter it to remove it.') {
    super(message);
    this.name = 'OpenPasswordRequiredError';
  }
}

/**
 * Remove protection from a PDF.
 *
 * The password argument defaults to empty, which is all that is needed for the
 * usual case: a file that opens fine but is restricted from being printed,
 * copied or edited. Those restrictions are set by an owner password the reader
 * is not expected to have, so stripping them requires no password — the file is
 * simply rebuilt without them. A password is only needed when the file will not
 * open without one, and that case raises OpenPasswordRequiredError so the caller
 * can ask for it.
 */
export async function unlockPdf(file: File, password: string = ''): Promise<Blob> {
  const buf = await readFileAsArrayBuffer(file);

  // Nothing to strip: don't pay the cost of rasterizing a file that was never
  // encrypted in the first place — that would only throw away its vector
  // text, embedded fonts and links for no reason.
  if (!isEncryptedBytes(new Uint8Array(buf))) {
    return new Blob([buf], { type: 'application/pdf' });
  }

  const pdfjsLib = await getPdfJs();
  let pdf;
  try {
    pdf = await pdfjsLib.getDocument({ data: new Uint8Array(buf), password }).promise;
  } catch (err: any) {
    // pdf.js code 1 = a password is required, 2 = the one given was wrong.
    // Either way the caller should keep asking, so both raise the same error.
    if (err?.name === 'PasswordException') {
      if (err.code === 2 || password) {
        throw new OpenPasswordRequiredError('That password did not open the file. Check it and try again.');
      }
      throw new OpenPasswordRequiredError();
    }
    if (/password/i.test(err?.message || '')) throw new OpenPasswordRequiredError();
    throw err;
  }
  const unlocked = await PDFDocument.create();
  const font = await unlocked.embedFont(StandardFonts.Helvetica);
  const unicodeFont = await embedUnicodeFallback(unlocked);

  try {
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const baseVp = page.getViewport({ scale: 1 });
      const scale = safeScale(baseVp.width, baseVp.height, 2, 4000);
      const viewport = page.getViewport({ scale });
      const canvas = document.createElement('canvas');
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      const ctx = canvas.getContext('2d')!;
      await page.render({ canvasContext: ctx, viewport, canvas }).promise;

      const img = await unlocked.embedJpg(canvasToJpgBytes(canvas, 0.92));
      // Keep the page at its original size in points (not the render-pixel size).
      const pdfPage = unlocked.addPage([baseVp.width, baseVp.height]);
      pdfPage.drawImage(img, { x: 0, y: 0, width: baseVp.width, height: baseVp.height });
      // Preserve the document's real text so the unlocked copy stays searchable.
      await drawInvisibleTextLayer(pdfPage, page, baseVp, font, unicodeFont);
    }
  } finally {
    void pdf.cleanup();
  }

  return toBlob(await unlocked.save());
}

export async function isPdfPasswordProtected(file: File): Promise<boolean> {
  const buf = await readFileAsArrayBuffer(file);
  return isEncryptedBytes(new Uint8Array(buf));
}

/** A random password strong enough to stand in as an owner password no one is expected to type. */
function randomPassword(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  return btoa(String.fromCharCode(...bytes)).replace(/[+/=]/g, '');
}

export async function protectPdf(file: File, userPassword: string, ownerPassword?: string, permissions?: { allowPrinting?: boolean; allowModifying?: boolean; allowCopying?: boolean; allowAnnotating?: boolean; allowFillingForms?: boolean; allowExtraction?: boolean; allowAssembly?: boolean }): Promise<Blob> {
  const buf = await readFileAsArrayBuffer(file);
  if (isEncryptedBytes(new Uint8Array(buf))) {
    throw new OpenPasswordRequiredError(
      'This PDF is already password protected. Remove the existing password with Unlock PDF first, then protect it with the new one.',
    );
  }

  const { encryptPDF } = await import('@pdfsmaller/pdf-encrypt-lite');
  const pdfBytes = new Uint8Array(buf);
  // Callers never supply their own owner password today, so this used to be
  // derived from the user password with a fixed suffix — guessable by anyone
  // who knew the convention, which defeated the point of the permission
  // restrictions below. A random one can't be guessed at all.
  const autoOwner = ownerPassword || randomPassword();
  const options: any = {
    ownerPassword: autoOwner,
  };
  if (permissions) {
    if (permissions.allowPrinting !== undefined) options.allowPrinting = permissions.allowPrinting;
    if (permissions.allowModifying !== undefined) options.allowModifying = permissions.allowModifying;
    if (permissions.allowCopying !== undefined) options.allowCopying = permissions.allowCopying;
    if (permissions.allowAnnotating !== undefined) options.allowAnnotating = permissions.allowAnnotating;
    if (permissions.allowFillingForms !== undefined) options.allowFillingForms = permissions.allowFillingForms;
    if (permissions.allowExtraction !== undefined) options.allowExtraction = permissions.allowExtraction;
    if (permissions.allowAssembly !== undefined) options.allowAssembly = permissions.allowAssembly;
  }
  const encrypted = await encryptPDF(pdfBytes, userPassword, options);
  return new Blob([new Uint8Array(encrypted)], { type: 'application/pdf' });
}

export interface JpgToPdfOptions {
  /** Paper size; 'original' sizes each page to its image. Defaults to 'a4'. */
  pageSize?: 'a4' | 'a4-landscape' | 'letter' | 'letter-landscape' | 'legal' | 'original';
  /** Blank border around the image. Defaults to 'small' (24pt, the old behaviour). */
  margin?: 'none' | 'small' | 'large';
  /** Allow small images to be enlarged to fill the page. Defaults to false. */
  enlarge?: boolean;
}

const PAPER_SIZES = {
  a4: { w: 595.28, h: 841.89 },
  'a4-landscape': { w: 841.89, h: 595.28 },
  letter: { w: 612, h: 792 },
  'letter-landscape': { w: 792, h: 612 },
  legal: { w: 612, h: 1008 },
} as const;

const JPG_MARGINS = { none: 0, small: 24, large: 48 } as const;

export async function jpgToPdf(files: File[], options: JpgToPdfOptions = {}): Promise<Blob> {
  if (files.length === 0) throw new Error(msg('Select at least one image.'));
  const pageSize = options.pageSize ?? 'a4';
  const margin = JPG_MARGINS[options.margin ?? 'small'];
  const merged = await PDFDocument.create();
  for (const file of files) {
    const buf = await readFileAsArrayBuffer(file);
    let image;
    try {
      if (file.type === 'image/jpeg' || file.type === 'image/jpg') {
        image = await merged.embedJpg(buf);
      } else {
        // Everything else (PNG, WebP, GIF, BMP…) goes through the browser
        // decoder first: it applies EXIF orientation and, crucially, rejects
        // malformed files cleanly — pdf-lib's PNG decoder can hang on them.
        image = await merged.embedPng(await transcodeImageToPng(file));
      }
    } catch {
      throw new Error(`"${file.name}" could not be read as an image. It may be corrupted or in an unsupported format.`);
    }
    let pw: number;
    let ph: number;
    if (pageSize === 'original') {
      // Match the image's aspect ratio, capped so absurdly large phone photos
      // don't produce towering non-standard pages (same cap as Scan).
      const cap = 2000;
      const scale = Math.min(1, cap / Math.max(image.width, image.height));
      pw = Math.max(1, image.width * scale);
      ph = Math.max(1, image.height * scale);
    } else {
      pw = PAPER_SIZES[pageSize].w;
      ph = PAPER_SIZES[pageSize].h;
    }
    // Fit inside the printable area, scaled down only — unless `enlarge`
    // lets a small image grow to fill the page.
    const maxW = pw - margin * 2;
    const maxH = ph - margin * 2;
    const scale = Math.min(maxW / image.width, maxH / image.height, options.enlarge ? Infinity : 1);
    const w = image.width * scale;
    const h = image.height * scale;
    const page = merged.addPage([pw, ph]);
    page.drawImage(image, { x: (pw - w) / 2, y: (ph - h) / 2, width: w, height: h });
  }
  return toBlob(await merged.save());
}

export interface ScanPdfOptions {
  pageSize?: 'a4' | 'a4-landscape' | 'letter' | 'letter-landscape' | 'legal' | 'original';
  /** Document title written into the PDF's properties. */
  title?: string;
  /**
   * Recognise the text on every page (Tesseract, on this device) and lay it
   * over the image as an invisible layer, so the PDF is searchable and its
   * text can be selected and copied.
   */
  ocrLanguages?: string[];
  /**
   * Per page: text the user corrected in the text editor. When present for
   * a page it replaces Tesseract's reading for that page, so the exported
   * PDF searches and copies with the corrected words. Edited text has no
   * word boxes, so it is laid out as plain lines across the page.
   */
  ocrTexts?: (string | null)[];
  onProgress?: (message: string) => void;
  /**
   * Per page: place it on an A4 sheet edge to edge, ignoring `pageSize` and
   * the margin — for ID-card pages, whose image is already laid out on A4 so
   * the card prints at its real 85.6 mm width.
   */
  realSizeA4?: boolean[];
}

/**
 * Turn scanned page images (JPEG per page) into a single PDF. Each image gets
 * its own page, centred and scaled to fit the requested paper size. `original`
 * sizes the page to the image's aspect ratio instead of a fixed paper size.
 */
export async function scannedPagesToPdf(images: Blob[], options: ScanPdfOptions = {}): Promise<Blob> {
  if (images.length === 0) throw new Error(msg('Add at least one page to convert.'));
  const sizes = {
    a4: { w: 595.28, h: 841.89 },
    'a4-landscape': { w: 841.89, h: 595.28 },
    letter: { w: 612, h: 792 },
    'letter-landscape': { w: 792, h: 612 },
    legal: { w: 612, h: 1008 },
  } as const;
  const MARGIN = 24;
  const merged = await PDFDocument.create();
  if (options.title) merged.setTitle(options.title);

  const languages = options.ocrLanguages?.filter(Boolean) ?? [];
  const editedTexts = options.ocrTexts ?? [];
  // Tesseract is only needed for pages without a corrected text.
  const needWorker = languages.length > 0 && editedTexts.some(t => t == null);
  let worker: Awaited<ReturnType<typeof import('tesseract.js')['createWorker']>> | null = null;
  let font: PDFFont | null = null;
  let unicodeFont: PDFFont | null = null;
  if (languages.length > 0) {
    options.onProgress?.(msg('Loading text recognition…'));
    font = await merged.embedFont(StandardFonts.Helvetica);
    unicodeFont = await embedUnicodeFallback(merged);
    if (needWorker) {
      const Tesseract = await import('tesseract.js');
      worker = await Tesseract.createWorker(languages.join('+'));
      // Silence Tesseract's internal diagnostics ("Line cannot be recognized!!").
      await worker.setParameters({ debug_file: '/dev/null' } as Partial<Tesseract.WorkerParams>).catch(() => undefined);
    }
  }

  try {
    for (let n = 0; n < images.length; n++) {
      const image = images[n];
      options.onProgress?.(worker ? `Recognizing text on page ${n + 1} of ${images.length}…` : `Adding page ${n + 1} of ${images.length}…`);
      const buf = await image.arrayBuffer();
      let img;
      try {
        img = await merged.embedJpg(buf);
      } catch {
        throw new Error(msg('A scanned page could not be read as an image. Try scanning again.'));
      }
      let pw: number;
      let ph: number;
      const realSize = !!options.realSizeA4?.[n];
      if (realSize) {
        pw = sizes.a4.w;
        ph = sizes.a4.h;
      } else if (options.pageSize && options.pageSize !== 'original') {
        const size = sizes[options.pageSize];
        pw = size.w;
        ph = size.h;
      } else {
        // Match the image's aspect ratio, capped so absurdly large phone photos
        // don't produce towering non-standard pages.
        const cap = 2000;
        const scale = Math.min(1, cap / Math.max(img.width, img.height));
        pw = Math.max(1, img.width * scale);
        ph = Math.max(1, img.height * scale);
      }
      const margin = realSize ? 0 : MARGIN;
      const maxW = pw - margin * 2;
      const maxH = ph - margin * 2;
      const scale = Math.min(maxW / img.width, maxH / img.height);
      const w = img.width * scale;
      const h = img.height * scale;
      const x0 = (pw - w) / 2;
      const y0 = (ph - h) / 2;
      const page = merged.addPage([pw, ph]);
      page.drawImage(img, { x: x0, y: y0, width: w, height: h });

      const edited = editedTexts[n];
      if (font && unicodeFont && edited != null) {
        // Text the user corrected in the editor: lay it over the page as
        // invisible lines, so search and copy use the corrected words.
        // There are no word boxes for edited text, so lines stack top-down.
        const lines = edited.split('\n').map(l => l.trim()).filter(Boolean);
        const lineH = Math.min(14, h / Math.max(1, lines.length));
        lines.forEach((raw, li) => {
          const clean = isRenderable(raw) ? raw : raw.replace(/[^\x20-\x7E\xA0-\xFF]/g, '');
          if (!clean.trim()) return;
          try {
            page.drawText(clean, {
              x: x0 + 4,
              y: y0 + h - (li + 1) * lineH,
              size: Math.max(4, lineH * 0.8),
              font: needsUnicodeFallback(clean) ? unicodeFont : font,
              color: rgb(0, 0, 0),
              opacity: 0.01,
            });
          } catch { /* skip words neither font can encode */ }
        });
      } else if (worker && font && unicodeFont) {
        const { data } = await worker.recognize(image, {}, { blocks: true });
        // Image pixels → page points; PDF y runs bottom-up.
        const kx = w / img.width;
        const ky = h / img.height;
        const blocks = (data as any).blocks || [];
        for (const block of blocks) {
          for (const paragraph of block.paragraphs || []) {
            for (const line of paragraph.lines || []) {
              for (const word of line.words || []) {
                const raw = (word.text || '').trim();
                if (!raw) continue;
                // Paper texture, folds and edges read as stray "|" or "~": drop
                // low-confidence words and lone symbols so search stays clean.
                const conf = typeof word.confidence === 'number' ? word.confidence : 100;
                if (conf < 35 || (!/[\p{L}\p{N}]/u.test(raw) && (raw.length <= 2 || conf < 80))) continue;
                const text = isRenderable(raw) ? raw : raw.replace(/[^\x20-\x7E\xA0-\xFF]/g, '');
                if (!text.trim()) continue;
                const bh = (word.bbox.y1 - word.bbox.y0) * ky;
                try {
                  page.drawText(text, {
                    x: x0 + word.bbox.x0 * kx,
                    y: y0 + h - word.bbox.y1 * ky,
                    size: Math.max(4, Math.min(bh * 0.9, 60)),
                    font: needsUnicodeFallback(text) ? unicodeFont : font,
                    color: rgb(0, 0, 0),
                    opacity: 0.01,
                  });
                } catch { /* skip words neither font can encode */ }
              }
            }
          }
        }
      }
    }
  } finally {
    await worker?.terminate();
  }
  options.onProgress?.(msg('Saving PDF…'));
  return toBlob(await merged.save());
}

async function transcodeImageToPng(file: File): Promise<Uint8Array> {
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement('canvas');
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0);
  bitmap.close();
  const dataUrl = canvas.toDataURL('image/png');
  return Uint8Array.from(atob(dataUrl.split(',')[1]), c => c.charCodeAt(0));
}

/** Same re-encode, from raw bytes rather than a File — for images already unpacked from a document. */
async function transcodeImageBytesToPng(bytes: Uint8Array, mime: string): Promise<Uint8Array> {
  return transcodeImageToPng(new File([bytes as unknown as BlobPart], 'image', { type: mime }));
}

export async function pdfToImages(
  file: File,
  options?: { format?: 'jpeg' | 'png'; quality?: number; scale?: number },
): Promise<Blob[]> {
  const pdfjsLib = await getPdfJs();
  const format = options?.format ?? 'jpeg';
  const quality = options?.quality ?? 0.95;
  const desiredScale = options?.scale ?? 2;

  const buf = await readFileAsArrayBuffer(file);
  const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise;
  const results: Blob[] = [];

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const baseVp = page.getViewport({ scale: 1 });
    const scale = safeScale(baseVp.width, baseVp.height, desiredScale);
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);
    const ctx = canvas.getContext('2d')!;
    await page.render({ canvasContext: ctx, viewport, canvas }).promise;
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((b) => b ? resolve(b) : reject(new Error(`Failed to render page ${i} as an image.`)), `image/${format}`, quality);
    });
    results.push(blob);
  }
  return results;
}

export async function htmlToPdf(html: string): Promise<Blob> {
  const { PDFDocument, rgb, StandardFonts } = await import('pdf-lib');

  const A4_W = 595.28;
  const A4_H = 841.89;
  const ML = 54, MR = 54, MT = 60, MB = 60;
  const USABLE_W = A4_W - ML - MR;
  const LH = 14;

  const pdf = await PDFDocument.create();
  let page = pdf.addPage([A4_W, A4_H]);
  let cursorY = A4_H - MT;

  const fRegular = await pdf.embedFont(StandardFonts.Helvetica);
  const fBold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const fItalic = await pdf.embedFont(StandardFonts.HelveticaOblique);
  const fBoldItalic = await pdf.embedFont(StandardFonts.HelveticaBoldOblique);
  const fCourier = await pdf.embedFont(StandardFonts.Courier);

  // A Unicode fallback is only embedded (and only costs file size) when the
  // source actually contains something the standard fonts can't encode.
  const mayNeedUnicode = needsUnicodeFallback(html);
  const fUnicodeRegular = mayNeedUnicode ? await embedUnicodeFallback(pdf, false) : null;
  const fUnicodeBold = mayNeedUnicode ? await embedUnicodeFallback(pdf, true) : null;
  let hadUnsupportedText = false;

  // WinAnsi-and-beyond sanitize: keeps anything the standard fonts or the
  // Unicode fallback can draw; only a truly unsupported character (CJK,
  // Arabic, Hebrew, Devanagari, Thai...) becomes a visible '?' rather than
  // silently vanishing the way it used to.
  function san(text: string): string {
    return text
      .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, ' ')
      .replace(/[\u{1F000}-\u{1FFFF}]/gu, '?')
      .replace(/[\u{2600}-\u{27BF}]/gu, '-')
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/[\u201c\u201d]/g, '"')
      .replace(/[\u2013\u2014]/g, '-')
      .replace(/\u2026/g, '...')
      .replace(/[\u2022\u2023]/g, '\u2022')
      // `.` (without the `s` flag) never matches line terminators, so
      // newlines survive untouched for the line-splitting logic below.
      .replace(/./gu, c => {
        if (isRenderable(c)) return c;
        hadUnsupportedText = true;
        return '?';
      });
  }

  // The standard font for this run, or the matching-weight Unicode fallback
  // when the run needs it and one was embedded.
  function fontFor(text: string, bold: boolean, base: PDFFont): PDFFont {
    if (!mayNeedUnicode || !needsUnicodeFallback(text)) return base;
    return (bold ? fUnicodeBold : fUnicodeRegular) ?? base;
  }

  function checkPage(needed: number) {
    if (cursorY - needed < MB) {
      page = pdf.addPage([A4_W, A4_H]);
      cursorY = A4_H - MT;
    }
  }

  function wrapText(text: string, f: any, size: number, maxW: number): string[] {
    if (!text) return [''];
    const words = text.split(/\s+/);
    const lines: string[] = [];
    let current = '';
    for (const word of words) {
      const test = current ? current + ' ' + word : word;
      if (f.widthOfTextAtSize(test, size) > maxW && current) {
        lines.push(current);
        current = word;
      } else {
        current = test;
      }
    }
    if (current) lines.push(current);
    return lines.length ? lines : [''];
  }

  function drawLine(text: string, fontSize: number, isBold: boolean, isItalic: boolean, indent: number = 0, useCourier: boolean = false) {
    const clean = san(text);
    const base = useCourier ? fCourier : isBold && isItalic ? fBoldItalic : isBold ? fBold : isItalic ? fItalic : fRegular;
    const f = useCourier ? base : fontFor(clean, isBold, base);
    // Scale line height with the font so wrapped headings don't overlap.
    const lh = Math.max(LH, fontSize * 1.25);
    const lines = wrapText(clean, f, fontSize, USABLE_W - indent);
    for (const line of lines) {
      checkPage(lh);
      page.drawText(line, { x: ML + indent, y: cursorY, size: fontSize, font: f, color: rgb(0.1, 0.1, 0.1) });
      cursorY -= lh;
    }
  }

  function processTable(tableEl: HTMLElement) {
    const rows = tableEl.querySelectorAll(':scope > tbody > tr, :scope > tr, :scope > thead > tr');
    if (rows.length === 0) return;

    const allRows: string[][] = [];
    rows.forEach(tr => {
      const cells = tr.querySelectorAll(':scope > td, :scope > th');
      const row: string[] = [];
      cells.forEach(td => row.push(san(td.textContent?.trim() || '')));
      allRows.push(row);
    });

    const maxCols = Math.max(...allRows.map(r => r.length));
    const colW = USABLE_W / maxCols;
    const cellLineH = 11;

    for (let ri = 0; ri < allRows.length; ri++) {
      const row = allRows[ri];
      const isHeader = ri === 0;
      const baseCellFont = isHeader ? fBold : fRegular;

      // Wrap every cell first so the row grows to fit its tallest cell —
      // multi-line content must not be silently truncated.
      const wrapped: string[][] = [];
      const cellFonts: PDFFont[] = [];
      let maxLines = 1;
      for (let c = 0; c < maxCols; c++) {
        const cellFont = fontFor(row[c] || '', isHeader, baseCellFont);
        cellFonts.push(cellFont);
        const lines = wrapText(row[c] || '', cellFont, 9, colW - 6);
        wrapped.push(lines);
        maxLines = Math.max(maxLines, lines.length);
      }
      const rowH = maxLines * cellLineH + 7;
      checkPage(rowH);

      for (let c = 0; c < maxCols; c++) {
        const x = ML + c * colW;

        if (isHeader) {
          page.drawRectangle({ x, y: cursorY - (rowH - 15), width: colW, height: rowH, color: rgb(0.9, 0.92, 0.96) });
        } else if (ri % 2 === 0) {
          page.drawRectangle({ x, y: cursorY - (rowH - 15), width: colW, height: rowH, color: rgb(0.97, 0.97, 0.97) });
        }
        page.drawRectangle({ x, y: cursorY - (rowH - 15), width: colW, height: rowH, borderColor: rgb(0.8, 0.8, 0.8), borderWidth: 0.5 });

        const lines = wrapped[c];
        for (let li = 0; li < lines.length; li++) {
          page.drawText(lines[li], { x: x + 3, y: cursorY + 2 - li * cellLineH, size: 9, font: cellFonts[c], color: isHeader ? rgb(0.15, 0.25, 0.5) : rgb(0.1, 0.1, 0.1) });
        }
      }
      cursorY -= rowH;
    }
  }

  function getInlineText(el: HTMLElement, forceBold = false, forceItalic = false): { text: string; bold: boolean; italic: boolean }[] {
    const frags: { text: string; bold: boolean; italic: boolean }[] = [];
    for (const child of el.childNodes) {
      if (child.nodeType === Node.TEXT_NODE) {
        const t = child.textContent || '';
        if (t) frags.push({ text: t, bold: forceBold, italic: forceItalic });
      } else if (child.nodeType === Node.ELEMENT_NODE) {
        const childEl = child as HTMLElement;
        const tag = childEl.tagName.toLowerCase();
        const b = forceBold || tag === 'strong' || tag === 'b';
        const it = forceItalic || tag === 'em' || tag === 'i';
        if (tag === 'br') {
          frags.push({ text: '\n', bold: false, italic: false });
        } else {
          frags.push(...getInlineText(childEl, b, it));
        }
      }
    }
    return frags;
  }

  // Draw mixed-style inline content word by word, so each word keeps its own
  // bold/italic font instead of the whole line inheriting the last fragment's style.
  function drawInline(el: HTMLElement, indent: number = 0) {
    const frags = getInlineText(el);
    const size = 11;
    const maxW = USABLE_W - indent;

    type Token = { text: string; f: any };
    const standardFontFor = (bold: boolean, italic: boolean) =>
      bold && italic ? fBoldItalic : bold ? fBold : italic ? fItalic : fRegular;

    let line: Token[] = [];
    let lineW = 0;

    const flushLine = () => {
      if (line.length === 0) return;
      checkPage(LH);
      let x = ML + indent;
      for (const tok of line) {
        page.drawText(tok.text, { x, y: cursorY, size, font: tok.f, color: rgb(0.1, 0.1, 0.1) });
        x += tok.f.widthOfTextAtSize(tok.text + ' ', size);
      }
      cursorY -= LH;
      line = [];
      lineW = 0;
    };

    for (const frag of frags) {
      const base = standardFontFor(frag.bold, frag.italic);
      const parts = san(frag.text).split('\n');
      for (let pi = 0; pi < parts.length; pi++) {
        if (pi > 0) flushLine();
        for (const word of parts[pi].split(/\s+/)) {
          if (!word) continue;
          const f = fontFor(word, frag.bold, base);
          const w = f.widthOfTextAtSize(word + ' ', size);
          if (lineW + w > maxW && line.length > 0) flushLine();
          line.push({ text: word, f });
          lineW += w;
        }
      }
    }
    flushLine();
  }

  async function processNode(node: HTMLElement | ChildNode, indent: number = 0) {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = node.textContent || '';
      if (text.trim()) drawLine(text, 11, false, false, indent);
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const el = node as HTMLElement;
    const tag = el.tagName.toLowerCase();

    switch (tag) {
      case 'h1': checkPage(28); cursorY -= 8; drawLine(el.textContent || '', 22, true, false, indent); cursorY -= 4; break;
      case 'h2': checkPage(24); cursorY -= 6; drawLine(el.textContent || '', 18, true, false, indent); cursorY -= 3; break;
      case 'h3': checkPage(20); cursorY -= 4; drawLine(el.textContent || '', 15, true, false, indent); cursorY -= 2; break;
      case 'h4': case 'h5': case 'h6': checkPage(18); cursorY -= 3; drawLine(el.textContent || '', 13, true, false, indent); cursorY -= 2; break;
      case 'p': case 'div': checkPage(LH); cursorY -= 4; drawInline(el, indent); cursorY -= 2; break;
      case 'strong': case 'b': drawInline(el, indent); break;
      case 'em': case 'i': drawInline(el, indent); break;
      case 'br': checkPage(LH); cursorY -= LH; break;
      case 'ul': case 'ol':
        cursorY -= 3;
        const items = el.querySelectorAll(':scope > li');
        items.forEach((li, idx) => {
          const bullet = tag === 'ol' ? `${idx + 1}. ` : '\u2022 ';
          checkPage(LH);
          const liText = san(li.textContent || '');
          const f = fontFor(liText, false, fRegular);
          page.drawText(bullet, { x: ML + indent, y: cursorY, size: 11, font: fRegular, color: rgb(0.1, 0.1, 0.1) });
          const lines = wrapText(liText, f, 11, USABLE_W - indent - 16);
          for (const line of lines) {
            checkPage(LH);
            page.drawText(line, { x: ML + indent + 16, y: cursorY, size: 11, font: f, color: rgb(0.1, 0.1, 0.1) });
            cursorY -= LH;
          }
        });
        cursorY -= 2;
        break;
      case 'table': cursorY -= 4; processTable(el); cursorY -= 4; break;
      case 'blockquote': cursorY -= 3; drawInline(el, indent + 20); cursorY -= 3; break;
      case 'pre': case 'code':
        cursorY -= 3;
        const codeText = san(el.textContent || '');
        const codeLines = codeText.split('\n');
        for (const cl of codeLines) {
          checkPage(LH);
          page.drawText(cl.substring(0, 90), { x: ML + indent + 10, y: cursorY, size: 9, font: fCourier, color: rgb(0.15, 0.15, 0.15) });
          cursorY -= LH;
        }
        cursorY -= 3;
        break;
      case 'hr':
        checkPage(10); cursorY -= 5;
        page.drawLine({ start: { x: ML + indent, y: cursorY }, end: { x: A4_W - MR, y: cursorY }, thickness: 1, color: rgb(0.7, 0.7, 0.7) });
        cursorY -= 8;
        break;
      case 'img': {
        const src = el.getAttribute('src');
        if (src && src.startsWith('data:image/')) {
          try {
            const [header, data] = src.split(',');
            const mime = header.match(/data:(image\/\w+)/)?.[1];
            const imgBytes = Uint8Array.from(atob(data), c => c.charCodeAt(0));
            let img;
            if (mime === 'image/png') img = await pdf.embedPng(imgBytes);
            else if (mime === 'image/jpeg' || mime === 'image/jpg') img = await pdf.embedJpg(imgBytes);
            else if (mime) {
              // GIF, BMP and other formats mammoth can emit from a .docx: let
              // the browser decode it and re-embed as PNG rather than
              // silently dropping the picture.
              try { img = await pdf.embedPng(await transcodeImageBytesToPng(imgBytes, mime)); }
              catch { /* genuinely undecodable (WMF/EMF/SVG) or corrupt — skip */ }
            }
            if (img) {
              const scale = Math.min(USABLE_W / img.width, 200 / img.height, 1);
              const w = img.width * scale;
              const h = img.height * scale;
              checkPage(h);
              page.drawImage(img, { x: ML + indent, y: cursorY - h, width: w, height: h });
              cursorY -= h + 4;
            }
          } catch { /* skip broken images */ }
        }
        break;
      }
      default:
        // Process children for unknown tags
        for (const child of el.childNodes) await processNode(child, indent);
    }
  }

  // Parse and process
  const parser = new DOMParser();
  const doc = parser.parseFromString(`<div>${html}</div>`, 'text/html');
  const container = doc.body.firstChild as HTMLElement;
  for (const child of container.childNodes) await processNode(child);

  if (hadUnsupportedText) {
    console.warn('htmlToPdf: some characters (e.g. CJK, Arabic, Hebrew, Devanagari or Thai script) could not be rendered and were replaced with "?".');
  }

  const bytes = await pdf.save();
  return new Blob([bytes as unknown as BlobPart], { type: 'application/pdf' });
}

/**
 * Design-faithful HTML → PDF. The HTML is first RENDERED by the browser in a
 * hidden sandboxed iframe (full CSS layout, colors, fonts, backgrounds), then
 * that rendered design is rasterized with html2canvas and paginated into A4
 * pages. This preserves the page's visual design exactly; use htmlToPdf for
 * a text-reflow conversion with selectable text instead.
 */
export async function htmlToPdfVisual(
  html: string,
  onProgress?: (msg: string) => void,
  options?: { orientation?: 'portrait' | 'landscape' },
): Promise<Blob> {
  const html2canvas = (await import('html2canvas')).default;

  const isLandscape = options?.orientation === 'landscape';
  const A4_W = isLandscape ? 841.89 : 595.28;
  const A4_H = isLandscape ? 595.28 : 841.89;
  const MARGIN = 24; // slim print margin in points
  const printableW = A4_W - MARGIN * 2;
  const printableH = A4_H - MARGIN * 2;
  // Lay out at A4 width in CSS pixels (96 dpi) so the design paginates like print.
  const CSS_WIDTH = Math.round((printableW / 72) * 96); // ≈ 730px

  onProgress?.(msg('Rendering HTML design...'));

  // Sandbox without allow-scripts: the document lays out with full CSS but
  // cannot run JS; allow-same-origin lets html2canvas read the DOM.
  const iframe = document.createElement('iframe');
  iframe.setAttribute('sandbox', 'allow-same-origin');
  iframe.style.cssText = `position:fixed;left:-10000px;top:0;width:${CSS_WIDTH}px;height:1000px;border:0;visibility:hidden;`;
  const isFullDoc = /<html[\s>]/i.test(html);
  iframe.srcdoc = isFullDoc
    ? html
    : `<!doctype html><html><head><meta charset="utf-8"></head><body style="margin:0;background:#fff;font-family:system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif;line-height:1.5;color:#111">${html}</body></html>`;

  document.body.appendChild(iframe);

  // html2canvas measures font baselines in THIS document using a 1x1 inline
  // <img>. Tailwind's preflight sets img{display:block}, which corrupts that
  // measurement and shifts every drawn glyph downward — restore the default
  // for the measurement image only, for the duration of the capture.
  const metricsFix = document.createElement('style');
  metricsFix.textContent = 'img[width="1"][height="1"]{display:inline !important;}';
  document.head.appendChild(metricsFix);

  try {
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Timed out rendering the HTML.')), 20000);
      iframe.onload = () => { clearTimeout(timer); resolve(); };
    });

    const idoc = iframe.contentDocument;
    if (!idoc || !idoc.body) throw new Error(msg('Could not render the HTML content.'));

    // Wait for fonts and images inside the frame so the capture is complete.
    try { await (idoc as any).fonts?.ready; } catch { /* older browsers */ }
    const images = Array.from(idoc.images || []);
    await Promise.all(images.map(img => img.complete ? Promise.resolve() : new Promise<void>(res => {
      img.onload = () => res();
      img.onerror = () => res();
      setTimeout(() => res(), 8000);
    })));

    const contentHeight = Math.max(idoc.body.scrollHeight, idoc.documentElement?.scrollHeight || 0, 1);
    iframe.style.height = `${contentHeight}px`;

    onProgress?.(msg('Capturing the rendered design...'));
    // Cap capture scale so very long documents don't exhaust canvas memory.
    const pageHeightPx = CSS_WIDTH * (printableH / printableW);
    const scale = Math.min(2, 16000 / Math.max(contentHeight, 1));
    const canvas = await html2canvas(idoc.body, {
      width: CSS_WIDTH,
      windowWidth: CSS_WIDTH,
      height: contentHeight,
      scale,
      backgroundColor: '#ffffff',
      useCORS: true,
      logging: false,
    });

    onProgress?.(msg('Building PDF pages...'));
    const pdf = await PDFDocument.create();
    const sliceHeightPx = Math.floor(pageHeightPx * scale);
    const totalPages = Math.max(1, Math.ceil(canvas.height / sliceHeightPx));

    for (let p = 0; p < totalPages; p++) {
      const sliceY = p * sliceHeightPx;
      const sliceH = Math.min(sliceHeightPx, canvas.height - sliceY);
      if (sliceH <= 0) break;

      const slice = document.createElement('canvas');
      slice.width = canvas.width;
      slice.height = sliceH;
      const sctx = slice.getContext('2d')!;
      sctx.fillStyle = '#ffffff';
      sctx.fillRect(0, 0, slice.width, slice.height);
      sctx.drawImage(canvas, 0, sliceY, canvas.width, sliceH, 0, 0, canvas.width, sliceH);

      const img = await pdf.embedJpg(canvasToJpgBytes(slice, 0.92));
      const drawnH = (sliceH / (pageHeightPx * scale)) * printableH;
      const page = pdf.addPage([A4_W, A4_H]);
      page.drawImage(img, {
        x: MARGIN,
        y: A4_H - MARGIN - drawnH,
        width: printableW,
        height: drawnH,
      });
    }

    return toBlob(await pdf.save());
  } finally {
    iframe.remove();
    metricsFix.remove();
  }
}

export async function wordToPdf(file: File): Promise<Blob> {
  const { default: mammoth } = await import('mammoth');
  const buf = await readFileAsArrayBuffer(file);
  const result = await mammoth.convertToHtml({ arrayBuffer: buf });
  const html = result.value;
  return htmlToPdf(`<div style="font-family: Georgia, 'Times New Roman', serif; font-size: 12pt; line-height: 1.8; color: #222; max-width: 700px; margin: 0 auto;">${html}</div>`);
}

/**
 * True redaction. Simply drawing a black rectangle leaves the original text in
 * the file (selectable, copyable — a classic redaction failure). Instead, each
 * page that has redactions is re-rendered with the black boxes burned in and
 * replaced by that raster, so the content underneath is permanently destroyed.
 * Pages without redactions are kept untouched (vector text intact).
 */
export async function redactPdf(file: File, redactions: { x: number; y: number; width: number; height: number; pageIndex: number }[]): Promise<Blob> {
  if (redactions.length === 0) throw new Error(msg('No redaction areas specified.'));
  const buf = await readFileAsArrayBuffer(file);
  const src = await loadPdf(buf);
  const total = src.getPageCount();
  const bad = redactions.filter(r => r.pageIndex < 0 || r.pageIndex >= total);
  if (bad.length > 0) {
    throw new Error(`Invalid page index ${bad[0].pageIndex}. This document has ${total} page${total === 1 ? '' : 's'} (indices 0-${total - 1}).`);
  }

  const byPage = new Map<number, typeof redactions>();
  for (const r of redactions) {
    const list = byPage.get(r.pageIndex) || [];
    list.push(r);
    byPage.set(r.pageIndex, list);
  }

  const pdfjsLib = await getPdfJs();
  const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise;
  const out = await PDFDocument.create();

  for (let i = 0; i < total; i++) {
    const rects = byPage.get(i);
    if (!rects) {
      const [copied] = await out.copyPages(src, [i]);
      out.addPage(copied);
      continue;
    }

    const page = await pdf.getPage(i + 1);
    const baseVp = page.getViewport({ scale: 1 });
    const scale = safeScale(baseVp.width, baseVp.height, 2, 4000);
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);
    const ctx = canvas.getContext('2d')!;
    await page.render({ canvasContext: ctx, viewport, canvas }).promise;

    // Burn the black boxes into the raster. Redaction coords are in PDF points
    // (origin bottom-left); the canvas origin is top-left, so flip Y.
    ctx.fillStyle = '#000000';
    for (const r of rects) {
      ctx.fillRect(r.x * scale, (baseVp.height - r.y - r.height) * scale, r.width * scale, r.height * scale);
    }

    const img = await out.embedJpg(canvasToJpgBytes(canvas, 0.92));
    const newPage = out.addPage([baseVp.width, baseVp.height]);
    newPage.drawImage(img, { x: 0, y: 0, width: baseVp.width, height: baseVp.height });
  }

  return toBlob(await out.save({ useObjectStreams: true }));
}

export interface CompareResult {
  file1: { name: string; pages: number; fileSize: number; title: string; author: string; creator: string; producer: string; creationDate: string; pageWidths: number[]; pageHeights: number[]; textByPage: string[] };
  file2: { name: string; pages: number; fileSize: number; title: string; author: string; creator: string; producer: string; creationDate: string; pageWidths: number[]; pageHeights: number[]; textByPage: string[] };
  identical: boolean;
  pagesSame: boolean;
  textSimilarity: number;
  differingPages: number[];
}

export async function comparePdfs(file1: File, file2: File): Promise<CompareResult> {
  const pdfjsLib = await getPdfJs();

  async function extractInfo(file: File) {
    const buf = await readFileAsArrayBuffer(file);
    const doc = await loadPdf(buf);
    const pdfDoc = await pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise;
    try {
      const meta = await pdfDoc.getMetadata();
      const info = (meta.info || {}) as Record<string, string>;

      const title = info['Title'] || '';
      const author = info['Author'] || '';
      const creator = info['Creator'] || '';
      const producer = info['Producer'] || '';
      const creationDate = info['CreationDate'] || info['ModDate'] || '';

      const pageWidths: number[] = [];
      const pageHeights: number[] = [];
      const textByPage: string[] = [];

      for (let i = 0; i < doc.getPageCount(); i++) {
        const pg = doc.getPage(i);
        const { width, height } = pg.getSize();
        pageWidths.push(Math.round(width * 100) / 100);
        pageHeights.push(Math.round(height * 100) / 100);

        const pdfPage = await pdfDoc.getPage(i + 1);
        const content = await pdfPage.getTextContent();
        const text = content.items.map(item => 'str' in item ? item.str : '').join(' ');
        textByPage.push(text);
      }

      return {
        name: file.name,
        pages: doc.getPageCount(),
        fileSize: file.size,
        title,
        author,
        creator,
        producer,
        creationDate,
        pageWidths,
        pageHeights,
        textByPage,
      };
    } finally {
      void pdfDoc.cleanup();
    }
  }

  const [info1, info2] = await Promise.all([extractInfo(file1), extractInfo(file2)]);

  const pagesSame = info1.pages === info2.pages && info1.pageWidths.join(',') === info2.pageWidths.join(',') && info1.pageHeights.join(',') === info2.pageHeights.join(',');
  // Filename and exact byte size say nothing about the actual content — a
  // renamed or re-saved but otherwise unchanged PDF would always show
  // "different" if they were included here, contradicting the similarity
  // panels shown right below this verdict.
  const identical = pagesSame && info1.textByPage.join(' ') === info2.textByPage.join(' ');

  const maxPages = Math.max(info1.textByPage.length, info2.textByPage.length);
  const differingPages: number[] = [];
  let totalSimilarity = 0;

  for (let i = 0; i < maxPages; i++) {
    const t1 = info1.textByPage[i] || '';
    const t2 = info2.textByPage[i] || '';
    if (t1 === t2) {
      totalSimilarity += 100;
    } else {
      differingPages.push(i + 1);
      const words1 = t1.split(/\s+/).filter(Boolean);
      const words2 = t2.split(/\s+/).filter(Boolean);
      const set = new Set([...words1, ...words2]);
      const overlap = words1.filter(w => words2.includes(w)).length;
      totalSimilarity += set.size > 0 ? Math.round((overlap / set.size) * 100) : 0;
    }
  }
  const textSimilarity = maxPages > 0 ? Math.round(totalSimilarity / maxPages) : 100;

  return { file1: info1, file2: info2, identical, pagesSame, textSimilarity, differingPages };
}

export async function getPdfInfo(file: File) {
  const buf = await readFileAsArrayBuffer(file);
  const src = await loadPdf(buf);
  return {
    pageCount: src.getPageCount(),
    title: src.getTitle() || '',
    author: src.getAuthor() || '',
    subject: src.getSubject() || '',
    creator: src.getCreator() || '',
    producer: src.getProducer() || '',
    creationDate: src.getCreationDate()?.toISOString() || '',
    modificationDate: src.getModificationDate()?.toISOString() || '',
    fileSize: file.size,
  };
}

export async function convertToPdfA(file: File): Promise<Blob> {
  const { PDFName } = await import('pdf-lib');
  const buf = await readFileAsArrayBuffer(file);
  const src = await loadPdf(buf);

  const newDoc = await PDFDocument.create();
  const title = src.getTitle() || file.name.replace(/\.pdf$/i, '');
  const author = src.getAuthor() || '';
  newDoc.setTitle(title);
  if (author) newDoc.setAuthor(author);
  newDoc.setCreator(src.getCreator() || SITE_NAME);
  newDoc.setProducer(SITE_NAME);
  const now = new Date();
  newDoc.setCreationDate(src.getCreationDate() || now);
  newDoc.setModificationDate(now);

  const pages = await newDoc.copyPages(src, src.getPageIndices());
  pages.forEach(p => newDoc.addPage(p));

  // PDF/A identification requires an XMP metadata stream in the catalog with
  // the pdfaid schema. Dates use ISO-8601; XML-escape user-supplied strings.
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const iso = now.toISOString();
  const xmp = `<?xpacket begin="﻿" id="W5M0MpCehiHzreSzNTczkc9d"?>
<x:xmpmeta xmlns:x="adobe:ns:meta/">
 <rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
  <rdf:Description rdf:about="" xmlns:pdfaid="http://www.aiim.org/pdfa/ns/id/">
   <pdfaid:part>2</pdfaid:part>
   <pdfaid:conformance>B</pdfaid:conformance>
  </rdf:Description>
  <rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/">
   <dc:title><rdf:Alt><rdf:li xml:lang="x-default">${esc(title)}</rdf:li></rdf:Alt></dc:title>
   ${author ? `<dc:creator><rdf:Seq><rdf:li>${esc(author)}</rdf:li></rdf:Seq></dc:creator>` : ''}
  </rdf:Description>
  <rdf:Description rdf:about="" xmlns:xmp="http://ns.adobe.com/xap/1.0/">
   <xmp:CreateDate>${iso}</xmp:CreateDate>
   <xmp:ModifyDate>${iso}</xmp:ModifyDate>
   <xmp:CreatorTool>${SITE_NAME}</xmp:CreatorTool>
  </rdf:Description>
  <rdf:Description rdf:about="" xmlns:pdf="http://ns.adobe.com/pdf/1.3/">
   <pdf:Producer>${SITE_NAME}</pdf:Producer>
  </rdf:Description>
 </rdf:RDF>
</x:xmpmeta>
<?xpacket end="w"?>`;

  const metadataStream = newDoc.context.stream(xmp, {
    Type: 'Metadata',
    Subtype: 'XML',
    Length: xmp.length,
  });
  newDoc.catalog.set(PDFName.of('Metadata'), newDoc.context.register(metadataStream));

  // PDF/A forbids encryption and relies on a clean structure — save without
  // object streams for maximum archival-reader compatibility.
  return toBlob(await newDoc.save({ useObjectStreams: false }));
}

export async function pdfToMarkdown(file: File): Promise<string> {
  const { pages, ocrErrorMessage } = await extractTextFromPdfWithOcr(file);
  assertPagesHaveText(pages, ocrErrorMessage);
  return pages.map((text, i) => `## Page ${i + 1}\n\n${text}\n\n---\n\n`).join('');
}

/** Word-ish tokens for term-frequency scoring — keeps any language's letters and digits, not just ASCII. */
export function tokenize(text: string): string[] {
  return text.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, '').split(/\s+/).filter(w => w.length > 2);
}

/** Fraction of non-space characters that are CJK ideographs, kana or hangul. */
export function cjkFraction(text: string): number {
  let cjk = 0;
  let total = 0;
  for (const ch of text) {
    if (/\s/.test(ch)) continue;
    total++;
    if (/[㐀-鿿぀-ヿ가-힣]/.test(ch)) cjk++;
  }
  return total > 0 ? cjk / total : 0;
}

const LANG_CODES: Record<string, string> = {
  'English': 'en', 'Spanish': 'es', 'French': 'fr', 'German': 'de', 'Italian': 'it',
  'Portuguese': 'pt', 'Russian': 'ru', 'Chinese (Simplified)': 'zh-CN', 'Chinese (Traditional)': 'zh-TW',
  'Japanese': 'ja', 'Korean': 'ko', 'Arabic': 'ar', 'Hindi': 'hi', 'Dutch': 'nl',
  'Swedish': 'sv', 'Polish': 'pl', 'Turkish': 'tr', 'Vietnamese': 'vi',
  'Thai': 'th', 'Indonesian': 'id', 'Bengali': 'bn', 'Bulgarian': 'bg',
  'Czech': 'cs', 'Danish': 'da', 'Finnish': 'fi', 'Greek': 'el',
  'Hebrew': 'he', 'Hungarian': 'hu', 'Icelandic': 'is', 'Latvian': 'lv',
  'Lithuanian': 'lt', 'Norwegian': 'no', 'Persian': 'fa', 'Romanian': 'ro',
  'Serbian': 'sr', 'Slovak': 'sk', 'Slovenian': 'sl', 'Croatian': 'hr',
  'Ukrainian': 'uk', 'Tagalog': 'tl', 'Tamil': 'ta', 'Urdu': 'ur',
};

// Characters Helvetica/WinAnsi can encode. Anything outside this set routes
// text through the rasterized path below, where the browser's fonts handle
// every script (CJK, Arabic, Cyrillic, Devanagari, ...) correctly.
const WINANSI_SAFE = /^[\t\n\r\x20-\x7E\xA0-\xFF]*$/;

function normalizeTypographic(s: string): string {
  return s
    .replace(/[\u2018\u2019\u201A\u201B\u2032]/g, '\'')
    .replace(/[\u201C\u201D\u201E\u201F\u2033]/g, '"')
    .replace(/[\u2012-\u2015]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/[\u00A0\u2000-\u200B\u202F]/g, ' ')
    .replace(/[\u2022\u2023\u2043\u25AA\u25CF]/g, '-');
}

function isRtlText(s: string): boolean {
  return /[\u0590-\u05FF\u0600-\u06FF\u0700-\u074F\u0750-\u077F\u08A0-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/.test(s);
}

const CANVAS_FONT_STACK = `'Noto Sans', 'Segoe UI', Roboto, 'Helvetica Neue', Arial, 'Noto Sans SC', sans-serif`;

interface LayoutLine {
  text: string;
  extraGap: boolean;
}

function layoutCanvasLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): LayoutLine[] {
  const items: LayoutLine[] = [];
  const paragraphs = text.split(/\n+/).map(p => p.trim()).filter(Boolean);
  for (const para of paragraphs) {
    let line = '';
    for (const word of para.split(/\s+/)) {
      let rest = word;
      // Words wider than a full line are broken across lines.
      while (ctx.measureText(rest).width > maxWidth && rest.length > 1) {
        let cut = rest.length - 1;
        while (cut > 1 && ctx.measureText(line ? `${line} ${rest.slice(0, cut)}` : rest.slice(0, cut)).width > maxWidth) cut--;
        if (line) { items.push({ text: line, extraGap: false }); line = ''; }
        items.push({ text: rest.slice(0, cut), extraGap: false });
        rest = rest.slice(cut);
      }
      const test = line ? `${line} ${rest}` : rest;
      if (ctx.measureText(test).width > maxWidth && line) {
        items.push({ text: line, extraGap: false });
        line = rest;
      } else {
        line = test;
      }
    }
    if (line) items.push({ text: line, extraGap: true });
  }
  return items;
}

async function createPdfFromTextRasterized(text: string, title?: string): Promise<Blob> {
  const doc = await PDFDocument.create();
  if (title) doc.setTitle(`${title} (Slate PDF)`);

  const SCALE = 2;
  const pageW = 595.28;
  const pageH = 841.89;
  const canvasW = Math.round(pageW * SCALE);
  const canvasH = Math.round(pageH * SCALE);
  const margin = 100;
  const fontSize = 30;
  const lineHeight = 44;
  const titleSize = 46;
  const maxLineWidth = canvasW - margin * 2;
  const rtl = isRtlText(`${title || ''}\n${text}`);

  const probe = document.createElement('canvas').getContext('2d')!;
  probe.font = `${fontSize}px ${CANVAS_FONT_STACK}`;
  const lines = layoutCanvasLines(probe, text, maxLineWidth);

  let index = 0;
  let firstPage = true;
  while (index < lines.length || firstPage) {
    const canvas = document.createElement('canvas');
    canvas.width = canvasW;
    canvas.height = canvasH;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvasW, canvasH);
    ctx.fillStyle = '#1f2430';
    ctx.textBaseline = 'alphabetic';
    ctx.direction = rtl ? 'rtl' : 'ltr';
    ctx.textAlign = rtl ? 'right' : 'left';
    const x = rtl ? canvasW - margin : margin;
    let y = margin;

    if (firstPage && title) {
      ctx.font = `bold ${titleSize}px ${CANVAS_FONT_STACK}`;
      ctx.fillText(title, x, y + titleSize);
      y += titleSize + 28;
    }

    ctx.font = `${fontSize}px ${CANVAS_FONT_STACK}`;
    while (index < lines.length) {
      const line = lines[index];
      if (y + lineHeight > canvasH - margin) break;
      ctx.fillText(line.text, x, y + fontSize);
      y += lineHeight + (line.extraGap ? Math.round(lineHeight / 2) : 0);
      index++;
    }

    const png = await doc.embedPng(canvas.toDataURL('image/png'));
    const page = doc.addPage([pageW, pageH]);
    page.drawImage(png, { x: 0, y: 0, width: pageW, height: pageH });
    firstPage = false;
  }

  return toBlob(await doc.save());
}

export async function createPdfFromText(text: string, title?: string): Promise<Blob> {
  const normalized = normalizeTypographic(text);
  const normalizedTitle = title ? normalizeTypographic(title) : undefined;

  if (!WINANSI_SAFE.test(normalized) || (normalizedTitle && !WINANSI_SAFE.test(normalizedTitle))) {
    return createPdfFromTextRasterized(normalized, normalizedTitle);
  }

  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const boldFont = await doc.embedFont(StandardFonts.HelveticaBold);

  // Replace characters that WinAnsi can't encode
  const sanitize = (s: string) => s
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, '-');

  const pageWidth = 595.28;
  const pageHeight = 841.89;
  const margin = 50;
  const lineHeight = 14;
  const maxLineWidth = pageWidth - margin * 2;

  const paragraphs = normalized.split(/\n+/).filter(p => p.trim());
  let page = doc.addPage([pageWidth, pageHeight]);
  let y = pageHeight - margin;

  if (normalizedTitle) {
    doc.setTitle(normalizedTitle);
    page.drawText(sanitize(normalizedTitle).slice(0, 80), { x: margin, y, size: 16, font: boldFont, color: rgb(0.1, 0.1, 0.1) });
    y -= 28;
  }

  for (const para of paragraphs) {
    const words = sanitize(para).split(/\s+/);
    let line = '';

    for (const word of words) {
      const testLine = line ? `${line} ${word}` : word;
      const width = font.widthOfTextAtSize(testLine, 10);
      if (width > maxLineWidth && line) {
        if (y - lineHeight < margin) {
          page = doc.addPage([pageWidth, pageHeight]);
          y = pageHeight - margin;
        }
        page.drawText(line, { x: margin, y, size: 10, font, color: rgb(0.12, 0.12, 0.12) });
        y -= lineHeight;
        line = word;
      } else {
        line = testLine;
      }
    }
    if (line) {
      if (y - lineHeight < margin) {
        page = doc.addPage([pageWidth, pageHeight]);
        y = pageHeight - margin;
      }
      page.drawText(line, { x: margin, y, size: 10, font, color: rgb(0.12, 0.12, 0.12) });
      y -= lineHeight;
    }
    y -= lineHeight * 0.5;
  }

  return toBlob(await doc.save());
}

async function translateChunk(text: string, from: string, to: string): Promise<string> {
  try {
    const fromLang = from === 'autodetect' ? 'auto' : from;

    // 1. Google Translate's free web endpoint (no key). Verified 2026-11-26:
    // the Lingva instances this used to try first are all dead (lingva.ml
    // serves an HTML challenge page, thedaviddelta is paused, lunar.icu is
    // unreachable), and libretranslate.com now demands an API key. Response
    // shape: [[["translated","source",...],...],null,"en",...].
    try {
      const gtxUrl = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${fromLang}&tl=${to}&dt=t&q=${encodeURIComponent(text)}`;
      const gtxRes = await fetch(gtxUrl, { signal: AbortSignal.timeout(8000) });
      if (gtxRes.ok) {
        const data = await gtxRes.json();
        const parts = Array.isArray(data?.[0]) ? data[0] : [];
        const translation = parts.map((p: any) => (typeof p?.[0] === 'string' ? p[0] : '')).join('');
        if (translation && !isSuspiciousTranslation(text, translation, to)) return translation;
      }
    } catch { /* try next */ }

    // 2. Try LibreTranslate public instances (free, open-source)
    const libreInstances = [
      'https://libretranslate.com',
      'https://translate.fortytwo-it.com',
      'https://lt.vern.cc',
    ];
    for (const base of libreInstances) {
      try {
        const url = `${base}/translate`;
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ q: text, source: fromLang === 'auto' ? 'auto' : fromLang, target: to, format: 'text' }),
          signal: AbortSignal.timeout(8000),
        });
        if (res.ok) {
          const data = await res.json();
          const translation = typeof data?.translatedText === 'string' ? data.translatedText : '';
          if (translation && !isSuspiciousTranslation(text, translation, to)) return translation;
        }
      } catch { /* try next */ }
    }

    // 3. MyMemory fallback with safe chunking (MyMemory spells auto-detection "Autodetect")
    const memSource = fromLang === 'auto' ? 'Autodetect' : fromLang;
    const langpair = `${memSource}|${to}`;
    const memUrl = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text.slice(0, 450))}&langpair=${encodeURIComponent(langpair)}`;
    const res = await fetch(memUrl, { signal: AbortSignal.timeout(10000) });
    if (res.ok) {
      const data = await res.json();
      if (data.responseStatus === 200 || data.responseStatus === '200') {
        const translation = String(data.responseData?.translatedText || '');
        // MyMemory reports success even when it hit its free-tier quota or
        // character limit — the details field then carries a warning and the
        // "translation" may just be the original text. Treat both as failure.
        const details = String(data.responseDetails || '');
        const flagged = /warning|quota|limit|exceed|invalid|api\s*key|please\s*contact/i.test(details);
        if (translation && !flagged && !isSuspiciousTranslation(text, translation, to)) {
          return translation;
        }
      }
    }

    throw new Error(SERVICE_BUSY_MESSAGE);
  } catch (err) {
    // Never surface raw provider/network errors to the UI.
    if (err instanceof Error && err.message === SERVICE_BUSY_MESSAGE) throw err;
    console.error(err);
    throw new Error(SERVICE_BUSY_MESSAGE);
  }
}

// Languages whose written form does not use the Latin alphabet. If one of
// these is the target and a service hands back the source text unchanged, the
// translation silently failed (e.g. quota exhausted) — downloading it would
// produce an English-only PDF.
const NON_LATIN_TARGETS = new Set([
  'ru', 'zh-CN', 'zh-TW', 'ja', 'ko', 'ar', 'hi', 'el', 'he', 'th',
  'bn', 'bg', 'fa', 'sr', 'uk', 'ta', 'ur',
]);

function isSuspiciousTranslation(source: string, result: string, targetCode: string): boolean {
  if (!NON_LATIN_TARGETS.has(targetCode)) return false;
  const norm = (s: string) => s.replace(/\s+/g, ' ').trim();
  return norm(source) === norm(result);
}

export async function translateText(text: string, fromLang: string, toLang: string, onProgress?: (current: number, total: number) => void): Promise<string> {
  const from = fromLang === 'Auto' ? 'autodetect' : (LANG_CODES[fromLang] || fromLang);
  const to = LANG_CODES[toLang] || toLang;
  const chunkSize = 450;
  const sentences = text.replace(/\n+/g, ' ').split(/(?<=[.!?])\s+/);
  const chunks: string[] = [];
  let current = '';

  for (const sentence of sentences) {
    if ((current + ' ' + sentence).length > chunkSize && current) {
      chunks.push(current.trim());
      current = sentence;
    } else {
      current = current ? current + ' ' + sentence : sentence;
    }
  }
  if (current.trim()) chunks.push(current.trim());

  const results: string[] = [];
  for (let i = 0; i < chunks.length; i++) {
    onProgress?.(i + 1, chunks.length);
    const translated = await translateChunk(chunks[i], from, to);
    results.push(translated);
    if (i < chunks.length - 1) await new Promise(r => setTimeout(r, 250));
  }

  return results.join(' ');
}

export async function renderPdfPages(file: File, pageNumbers: number[]): Promise<{ page: number; url: string; width: number; height: number }[]> {
  const pdfjsLib = await getPdfJs();

  const buf = await readFileAsArrayBuffer(file);
  const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise;
  const results: { page: number; url: string; width: number; height: number }[] = [];

  try {
    for (const pageNum of pageNumbers) {
      if (pageNum < 1 || pageNum > pdf.numPages) continue;
      const page = await pdf.getPage(pageNum);
      const scale = 1.5;
      const viewport = page.getViewport({ scale });
      const canvas = document.createElement('canvas');
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      const ctx = canvas.getContext('2d')!;
      await page.render({ canvasContext: ctx, viewport, canvas }).promise;
      const url = canvas.toDataURL('image/jpeg', 0.8);
      results.push({ page: pageNum, url, width: viewport.width, height: viewport.height });
    }
  } finally {
    void pdf.cleanup();
  }
  return results;
}

export interface PagePreview {
  page: number;
  url: string;
  /** Page size in PDF points — needed to map screen coordinates back to the document. */
  pointWidth: number;
  pointHeight: number;
}

/**
 * Render every page (or a subset) as an image plus its true size in points, so
 * a UI can overlay interactive elements and translate them back to PDF space.
 */
export async function renderPdfPreviews(
  file: File,
  options?: { scale?: number; maxPages?: number },
  onProgress?: (page: number, total: number) => void,
): Promise<PagePreview[]> {
  const pdfjsLib = await getPdfJs();
  const buf = await readFileAsArrayBuffer(file);
  const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise;
  const total = Math.min(pdf.numPages, options?.maxPages ?? 300);
  const out: PagePreview[] = [];

  try {
    for (let i = 1; i <= total; i++) {
      onProgress?.(i, total);
      const page = await pdf.getPage(i);
      const baseVp = page.getViewport({ scale: 1 });
      const scale = safeScale(baseVp.width, baseVp.height, options?.scale ?? 2, 3000);
      const viewport = page.getViewport({ scale });
      const canvas = document.createElement('canvas');
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      const ctx = canvas.getContext('2d')!;
      await page.render({ canvasContext: ctx, viewport, canvas }).promise;
      out.push({
        page: i,
        url: canvas.toDataURL('image/jpeg', 0.85),
        pointWidth: baseVp.width,
        pointHeight: baseVp.height,
      });
    }
  } finally {
    void pdf.cleanup();
  }
  return out;
}

export interface FooterWhitespaceResult {
  page: number;
  found: boolean;
  x: number;
  y: number;
  width: number;
  height: number;
  sufficient: boolean;
  message: string;
}

export interface SignPageScan {
  page: number;
  url: string;
  pointWidth: number;
  pointHeight: number;
  whitespace: FooterWhitespaceResult;
}

/**
 * One-pass scan for the Sign tool: parses the PDF once and renders each page
 * once, producing both the thumbnail and the footer-whitespace analysis.
 * (The previous flow re-parsed the file and re-rendered every page twice.)
 */
export async function scanPdfForSigning(
  file: File,
  minSignWidth: number,
  minSignHeight: number,
  options?: { maxPages?: number },
  onProgress?: (page: number, total: number) => void,
): Promise<SignPageScan[]> {
  const pdfjsLib = await getPdfJs();
  const buf = await readFileAsArrayBuffer(file);
  const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise;
  const total = Math.min(pdf.numPages, options?.maxPages ?? 2000);
  const results: SignPageScan[] = [];

  try {
    for (let pageNum = 1; pageNum <= total; pageNum++) {
      onProgress?.(pageNum, total);
      const page = await pdf.getPage(pageNum);
      const baseVp = page.getViewport({ scale: 1 });
      const scale = safeScale(baseVp.width, baseVp.height, 2, 4000);
      const viewport = page.getViewport({ scale });
      const canvas = document.createElement('canvas');
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      const ctx = canvas.getContext('2d')!;
      await page.render({ canvasContext: ctx, viewport, canvas }).promise;

      const whitespace = analyzeFooterWhitespace(ctx, canvas, baseVp.width, baseVp.height, pageNum, minSignWidth, minSignHeight);
      results.push({
        page: pageNum,
        url: canvas.toDataURL('image/jpeg', 0.8),
        pointWidth: baseVp.width,
        pointHeight: baseVp.height,
        whitespace,
      });
    }
  } finally {
    void pdf.cleanup();
  }
  return results;
}

/**
 * Embed a signature image (PNG bytes) into a specific page of a PDF.
 */
export async function signPdfWithImage(
  file: File,
  pageIndex: number,
  sigBytes: Uint8Array,
  placement: { x: number; y: number; width: number; height: number },
  scale: number = 1,
): Promise<Blob> {
  const buf = await readFileAsArrayBuffer(file);
  const src = await PDFDocument.load(buf);
  const pdfjsLib = await getPdfJs();
  const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise;

  // Get page dimensions via pdf.js to match the thumbnail coordinates
  const jsPage = await pdf.getPage(pageIndex);
  const baseVp = jsPage.getViewport({ scale: 1 });
  const pageW = baseVp.width;
  const pageH = baseVp.height;

  // The placement coordinates come from the thumbnail (percentage-based).
  // Convert percentage → PDF points.
  const x = (placement.x / 100) * pageW;
  const yPt = (placement.y / 100) * pageH;
  // pdf-lib uses bottom-left origin; the thumbnail uses top-left.
  const y = pageH - yPt - (placement.height / 100) * pageH * scale;

  const w = (placement.width / 100) * pageW * scale;
  const h = (placement.height / 100) * pageH * scale;

  // Determine PNG vs JPEG
  const isPng = sigBytes[0] === 0x89 && sigBytes[1] === 0x50 && sigBytes[2] === 0x4e && sigBytes[3] === 0x47;
  const img = isPng ? await src.embedPng(sigBytes) : await src.embedJpg(sigBytes);

  const pdfPage = src.getPage(pageIndex - 1);
  pdfPage.drawImage(img, { x, y, width: w, height: h });

  const bytes = await src.save();
  return new Blob([bytes as unknown as BlobPart], { type: 'application/pdf' });
}

function analyzeFooterWhitespace(
  ctx: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  pageWidth: number,
  pageHeight: number,
  pageNum: number,
  minSignWidth: number,
  minSignHeight: number,
): FooterWhitespaceResult {
  const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = imgData.data;

  // Analyze bottom 25% of page for whitespace
  const footerStartY = Math.floor(canvas.height * 0.75);

  // Build a binary grid: 1 = white/near-white pixel, 0 = content
  const grid: number[][] = [];
  const step = 2; // sample every 2px for performance
  for (let y = footerStartY; y < canvas.height; y += step) {
    const row: number[] = [];
    for (let x = 0; x < canvas.width; x += step) {
      const idx = (y * canvas.width + x) * 4;
      const r = data[idx], g = data[idx + 1], b = data[idx + 2];
      // Consider pixel "white" if all channels > 230
      row.push(r > 230 && g > 230 && b > 230 ? 1 : 0);
    }
    grid.push(row);
  }

  // Find largest rectangle in footer whitespace using brute force scan
  const rows = grid.length;
  const cols = grid[0]?.length || 0;
  let bestArea = 0;
  let bestRect = { x: 0, y: 0, w: 0, h: 0 };

  // For each row, find consecutive white runs
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c] === 0) continue;
      // Expand right
      let maxW = 0;
      while (c + maxW < cols && grid[r][c + maxW] === 1) maxW++;
      // Expand down
      let maxH = 1;
      while (r + maxH < rows) {
        let allWhite = true;
        for (let cc = c; cc < c + maxW; cc++) {
          if (grid[r + maxH][cc] === 0) { allWhite = false; break; }
        }
        if (!allWhite) break;
        maxH++;
      }
      const area = maxW * maxH;
      if (area > bestArea) {
        bestArea = area;
        bestRect = { x: c * step, y: footerStartY + r * step, w: maxW * step, h: maxH * step };
      }
    }
  }

  // Convert from canvas pixels to PDF points
  const scaleX = pageWidth / canvas.width;
  const scaleY = pageHeight / canvas.height;
  const pdfX = bestRect.x * scaleX;
  const pdfY = pageHeight - (bestRect.y * scaleY) - (bestRect.h * scaleY); // pdf-lib y is bottom-up
  const pdfW = bestRect.w * scaleX;
  const pdfH = bestRect.h * scaleY;

  const hasWhitespace = bestArea > 0;
  const sufficient = pdfW >= minSignWidth && pdfH >= minSignHeight;

  let message = '';
  if (!hasWhitespace) {
    message = 'No clear whitespace found in the footer area of this page. The bottom of the document may contain text or graphics.';
  } else if (!sufficient) {
    message = `Found a ${Math.round(pdfW)}x${Math.round(pdfH)}pt whitespace area, but need at least ${Math.round(minSignWidth)}x${Math.round(minSignHeight)}pt for a readable signature.`;
  }

  return {
    page: pageNum,
    found: hasWhitespace,
    x: pdfX,
    y: pdfY,
    width: pdfW,
    height: pdfH,
    sufficient,
    message,
  };
}

interface PositionedTextItem { str: string; x: number; y: number; width: number }

/**
 * Detect a two-column layout (papers, newsletters, brochures) by looking for a
 * vertical gutter — a band in the middle of the page no text ever occupies —
 * and if one is found, reorder items so the whole left column is read top to
 * bottom before the right column starts, rather than in raw stream position
 * (which can otherwise interleave the two columns line by line). Ordinary
 * single-column text essentially never has a gap this wide and this
 * consistently placed, so it passes through unchanged.
 */
function orderByColumns(items: PositionedTextItem[], pageWidth: number): PositionedTextItem[] {
  if (items.length < 4 || pageWidth <= 0) return items;

  const marginBand = pageWidth * 0.15;
  const spans = items
    .map((it): [number, number] => [it.x, it.x + it.width])
    .filter(([x0, x1]) => x1 > marginBand && x0 < pageWidth - marginBand)
    .sort((a, b) => a[0] - b[0]);
  if (spans.length === 0) return items;

  let gutterStart = -1;
  let gutterEnd = -1;
  let bestGap = 0;
  let reach = spans[0][1];
  for (const [x0, x1] of spans) {
    if (x0 > reach && x0 - reach > bestGap) { bestGap = x0 - reach; gutterStart = reach; gutterEnd = x0; }
    reach = Math.max(reach, x1);
  }

  if (bestGap < pageWidth * 0.05 || gutterStart < marginBand || gutterEnd > pageWidth - marginBand) {
    return items;
  }

  const left = items.filter(it => it.x < gutterStart);
  const right = items.filter(it => it.x >= gutterStart);
  if (left.length === 0 || right.length === 0) return items;

  const readingOrder = (a: PositionedTextItem, b: PositionedTextItem) => (Math.abs(a.y - b.y) > 2 ? b.y - a.y : a.x - b.x);
  return [...left.sort(readingOrder), ...right.sort(readingOrder)];
}

export async function extractTextFromPdf(file: File): Promise<string[]> {
  const pdfjsLib = await getPdfJs();

  const buf = await readFileAsArrayBuffer(file);
  const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise;
  const pages: string[] = [];

  try {
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const pageWidth = page.getViewport({ scale: 1 }).width;
      const content = await page.getTextContent();

      const items: PositionedTextItem[] = content.items
        .filter((it): it is typeof it & { str: string } => 'str' in it)
        .map(it => {
          const ti = it as any;
          return { str: ti.str as string, x: ti.transform?.[4] ?? 0, y: ti.transform?.[5] ?? 0, width: ti.width ?? 0 };
        });
      const ordered = orderByColumns(items, pageWidth);

      let lastY: number | null = null;
      let pageText = '';

      for (const item of ordered) {
        const y = item.y;

        if (lastY !== null) {
          const deltaY = Math.abs(y - lastY);
          if (deltaY > 5) {
            pageText += '\n';
          } else if (deltaY < 1 && pageText.length > 0 && pageText.slice(-1) !== '\n' && pageText.slice(-1) !== ' ') {
            // Same line, no space between items — add a space separator
            const prevChar = pageText.slice(-1);
            const nextChar = item.str[0];
            if (prevChar !== ' ' && nextChar !== ' ' && prevChar !== '\n') {
              pageText += ' ';
            }
          }
        }

        pageText += item.str;
        lastY = y;
      }

      pages.push(pageText.trim());
    }
  } finally {
    void pdf.cleanup();
  }
  return pages;
}

/**
 * OCR the pages of a PDF that carry no extractable text (scanned / image-only
 * pages) and return one text string per requested page, in order. Each page is
 * rendered to a JPEG and run through the same on-device Tesseract path the
 * scanner uses, so nothing is uploaded. A page whose recognition fails keeps
 * an empty string and its friendly error is remembered; the caller decides
 * what an all-empty document means.
 */
export async function ocrPdfPages(file: File, pageNumbers: number[]): Promise<{ texts: string[]; errorMessage?: string }> {
  const { recognizeImage, ocrErrorMessage } = await import('./scan-ocr');
  const pdfjsLib = await getPdfJs();
  const buf = await readFileAsArrayBuffer(file);
  const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise;
  const texts: string[] = [];
  let errorMessage: string | undefined;
  try {
    for (const n of pageNumbers) {
      const page = await pdf.getPage(n);
      const baseVp = page.getViewport({ scale: 1 });
      const scale = safeScale(baseVp.width, baseVp.height, 3, 6000);
      const viewport = page.getViewport({ scale });
      const canvas = document.createElement('canvas');
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      const ctx = canvas.getContext('2d')!;
      await page.render({ canvasContext: ctx, viewport, canvas }).promise;
      const blob = new Blob([canvasToJpgBytes(canvas, 0.92)], { type: 'image/jpeg' });
      try {
        const res = await recognizeImage(blob, 'eng');
        texts.push(res.text || '');
      } catch (err) {
        // One bad page (e.g. no network for the language model on first use)
        // must not kill the pages that already converted.
        if (errorMessage === undefined) errorMessage = ocrErrorMessage(err);
        texts.push('');
      }
    }
  } finally {
    void pdf.cleanup();
  }
  return { texts, errorMessage };
}

/**
 * Extract a PDF's text, OCRing just the pages that carry no extractable
 * text (scanned / image-only pages) so callers never silently work with an
 * empty document. Text PDFs never trigger OCR: zero extra cost, zero extra
 * delay. Returns the per-page texts plus the friendly OCR error when
 * recognition failed on some page; the caller decides what an all-empty
 * document means.
 */
export async function extractTextFromPdfWithOcr(file: File): Promise<{ pages: string[]; ocrErrorMessage?: string }> {
  const pages = await extractTextFromPdf(file);
  const emptyPages = pages.map((p, i) => (p.trim() ? -1 : i)).filter(i => i >= 0);
  let ocrErrorMessage: string | undefined;
  if (emptyPages.length > 0) {
    const ocr = await ocrPdfPages(file, emptyPages.map(i => i + 1));
    ocrErrorMessage = ocr.errorMessage;
    emptyPages.forEach((pageIdx, k) => { pages[pageIdx] = ocr.texts[k]; });
  }
  return { pages, ocrErrorMessage };
}

/**
 * Throw instead of handing the user an empty download with no explanation.
 * Prefers the friendly OCR error (e.g. the language model could not be
 * downloaded) over the generic no-text message.
 */
export function assertPagesHaveText(pages: string[], ocrErrorMessage?: string): void {
  if (pages.every(p => !p.trim())) {
    throw new Error(
      ocrErrorMessage ??
        msg('This PDF has no readable text — it looks like a scanned image with no text in it. Try a PDF with selectable text instead.'),
    );
  }
}

export async function pdfToWord(file: File): Promise<Blob> {
  const { Document, Packer, Paragraph, TextRun, HeadingLevel, PageBreak } = await import('docx');
  const pages = await extractTextFromPdf(file);

  // A scanned (image-only) PDF carries no text layer, so extraction comes
  // back empty and the Word file would be blank. OCR just the empty pages so
  // the download contains the document's actual text.
  const emptyPages = pages.map((p, i) => (p.trim() ? -1 : i)).filter(i => i >= 0);
  let ocrErrorMessage: string | undefined;
  if (emptyPages.length > 0) {
    const ocr = await ocrPdfPages(file, emptyPages.map(i => i + 1));
    ocrErrorMessage = ocr.errorMessage;
    emptyPages.forEach((pageIdx, k) => { pages[pageIdx] = ocr.texts[k]; });
  }

  if (pages.every(p => !p.trim())) {
    // Never hand the user a blank download with no explanation.
    throw new Error(
      ocrErrorMessage ??
        msg('This PDF has no readable text — it looks like a scanned image with no text in it. Try a PDF with selectable text instead.'),
    );
  }

  const children: any[] = [];
  pages.forEach((pageText, i) => {
    if (i > 0) {
      children.push(new Paragraph({ children: [new PageBreak()] }));
    }

    // Page heading
    children.push(new Paragraph({
      heading: HeadingLevel.HEADING_1,
      spacing: { after: 200 },
      children: [new TextRun({ text: `Page ${i + 1}`, bold: true, size: 28 })],
    }));

    if (!pageText.trim()) {
      children.push(new Paragraph({
        children: [new TextRun({ text: '(empty page)', italics: true, color: '999999' })],
      }));
      return;
    }

    const lines = pageText.split('\n');
    lines.forEach((line) => {
      const trimmed = line.trim();
      if (!trimmed) return;

      // Detect if line looks like a heading (short, no period, capitalized)
      const isHeading = trimmed.length < 80
        && !trimmed.endsWith('.')
        && /^[A-Z]/.test(trimmed)
        && !trimmed.includes('  ');

      if (isHeading) {
        children.push(new Paragraph({
          heading: HeadingLevel.HEADING_2,
          spacing: { before: 240, after: 120 },
          children: [new TextRun({ text: trimmed, bold: true, size: 24 })],
        }));
      } else {
        children.push(new Paragraph({
          spacing: { after: 120 },
          children: [new TextRun({ text: trimmed, size: 22 })],
        }));
      }
    });
  });

  const doc = new Document({
    sections: [{
      properties: {
        page: {
          margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 },
        },
      },
      children,
    }],
  });

  const blob = await Packer.toBlob(doc);
  return blob;
}

export async function pdfToExcel(file: File): Promise<Blob> {
  const ExcelJS = await import('exceljs');
  const { pages, ocrErrorMessage } = await extractTextFromPdfWithOcr(file);
  assertPagesHaveText(pages, ocrErrorMessage);

  const workbook = new ExcelJS.Workbook();
  workbook.creator = SITE_NAME;
  workbook.created = new Date();

  // Summary sheet
  const summary = workbook.addWorksheet('Summary', { properties: { tabColor: { argb: '4472C4' } } });
  summary.columns = [
    { header: 'Page', key: 'page', width: 10 },
    { header: 'Lines', key: 'lines', width: 10 },
    { header: 'Characters', key: 'chars', width: 15 },
  ];
  summary.getRow(1).font = { bold: true, size: 11 };
  summary.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'D6E4F0' } };

  pages.forEach((pageText, i) => {
    const lines = pageText.split('\n').filter(l => l.trim());
    summary.addRow({ page: i + 1, lines: lines.length, chars: pageText.length });
  });

  // One sheet per page
  pages.forEach((pageText, i) => {
    const sheet = workbook.addWorksheet(`Page ${i + 1}`);
    sheet.columns = [
      { header: '#', key: 'num', width: 6 },
      { header: 'Content', key: 'content', width: 90 },
    ];
    sheet.getRow(1).font = { bold: true, size: 11 };
    sheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'D6E4F0' } };

    const lines = pageText.split('\n').filter(l => l.trim());
    if (lines.length === 0) {
      sheet.addRow({ num: 1, content: '(empty page)' });
    } else {
      lines.forEach((line, idx) => {
        sheet.addRow({ num: idx + 1, content: line.trim() });
      });
    }
  });

  const buffer = await workbook.xlsx.writeBuffer() as ArrayBuffer;
  return new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}

export async function pdfToPowerpoint(file: File): Promise<Blob> {
  const PptxGenJS = (await import('pptxgenjs')).default;
  const { pages, ocrErrorMessage } = await extractTextFromPdfWithOcr(file);
  assertPagesHaveText(pages, ocrErrorMessage);

  const pptx = new PptxGenJS();
  pptx.author = SITE_NAME;
  pptx.title = file.name.replace(/\.pdf$/i, '');

  const MAX_CHARS_PER_SLIDE = 1800;

  pages.forEach((pageText, i) => {
    if (!pageText.trim()) {
      const slide = pptx.addSlide();
      slide.addText(`Page ${i + 1}`, { x: 0.5, y: 0.3, w: '90%', fontSize: 18, bold: true, color: '333333' });
      slide.addText('(empty page)', { x: 0.5, y: 1.0, w: '90%', h: '70%', fontSize: 11, color: '999999', valign: 'top', italic: true });
      return;
    }

    // Split long pages into multiple slides
    const chunks: string[] = [];
    if (pageText.length <= MAX_CHARS_PER_SLIDE) {
      chunks.push(pageText);
    } else {
      const lines = pageText.split('\n');
      let current = '';
      for (const line of lines) {
        if ((current + '\n' + line).length > MAX_CHARS_PER_SLIDE && current) {
          chunks.push(current);
          current = line;
        } else {
          current = current ? current + '\n' + line : line;
        }
      }
      if (current) chunks.push(current);
    }

    chunks.forEach((chunk, ci) => {
      const slide = pptx.addSlide();
      const label = chunks.length > 1 ? `Page ${i + 1} (${ci + 1}/${chunks.length})` : `Page ${i + 1}`;
      slide.addText(label, { x: 0.5, y: 0.2, w: '90%', fontSize: 16, bold: true, color: '333333' });
      slide.addText(chunk, {
        x: 0.5, y: 0.8, w: '90%', h: '85%',
        fontSize: 10, color: '444444', valign: 'top', wrap: true,
        fontFace: 'Consolas',
        lineSpacingMultiple: 1.1,
      });
    });
  });

  const buffer = await pptx.write({ outputType: 'arraybuffer' }) as ArrayBuffer;
  return new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' });
}

export function downloadBlob(blob: Blob, filename: string) {
  saveAs(blob, filename);
}

export function downloadBlobs(blobs: Blob[], baseFilename: string) {
  blobs.forEach((blob, i) => {
    saveAs(blob, `${baseFilename}_${i + 1}.pdf`);
  });
}

/**
 * Bundle multiple output files into a single ZIP download. Browsers throttle
 * or block a burst of separate downloads, so "Download All" uses this instead.
 */
export async function downloadBlobsAsZip(entries: { blob: Blob; name: string }[], zipName: string) {
  const JSZip = (await import('jszip')).default;
  const zip = new JSZip();
  const used = new Set<string>();
  for (const { blob, name } of entries) {
    let unique = name;
    let n = 1;
    while (used.has(unique)) {
      const dot = name.lastIndexOf('.');
      unique = dot > 0 ? `${name.slice(0, dot)}_${++n}${name.slice(dot)}` : `${name}_${++n}`;
    }
    used.add(unique);
    zip.file(unique, blob);
  }
  const zipBlob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 } });
  saveAs(zipBlob, zipName);
}

export interface OcrResult {
  blob: Blob;
  pages: number;
  totalChars: number;
}

export async function ocrPdf(file: File, languages: string[], onProgress?: (page: number, total: number, msg: string) => void): Promise<OcrResult> {
  const Tesseract = await import('tesseract.js');
  const pdfjsLib = await getPdfJs();

  const langStr = languages.join('+');
  const buf = await readFileAsArrayBuffer(file);
  if (isEncryptedBytes(new Uint8Array(buf))) throw new OpenPasswordRequiredError();
  const pdfDoc = await pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise;
  const numPages = pdfDoc.numPages;
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const unicodeFont = await embedUnicodeFallback(doc);
  let totalChars = 0;

  // One worker for the whole document — reloading the language model per page
  // is by far the slowest part of OCR.
  let currentPage = 1;
  const worker = await Tesseract.createWorker(langStr, undefined, {
    logger: (m: any) => {
      if (m.status === 'recognizing text') {
        onProgress?.(currentPage, numPages, `Page ${currentPage}: ${Math.round((m.progress || 0) * 100)}% recognized`);
      }
    },
  });
  // Silence Tesseract's internal diagnostics ("Line cannot be recognized!!").
  await worker.setParameters({ debug_file: '/dev/null' } as Partial<Tesseract.WorkerParams>).catch(() => undefined);

  try {
    for (let i = 1; i <= numPages; i++) {
      currentPage = i;
      onProgress?.(i, numPages, `Scanning page ${i} of ${numPages}...`);

      const page = await pdfDoc.getPage(i);
      const baseVp = page.getViewport({ scale: 1 });
      const scale = safeScale(baseVp.width, baseVp.height, 3, 6000);
      const viewport = page.getViewport({ scale });
      const canvas = document.createElement('canvas');
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      const ctx = canvas.getContext('2d')!;
      await page.render({ canvasContext: ctx, viewport, canvas }).promise;

      const { data } = await worker.recognize(canvas, {}, { blocks: true });
      totalChars += (data.text || '').length;

      const img = await doc.embedJpg(canvasToJpgBytes(canvas, 0.95));

      // Page keeps its true size in points; OCR pixel coords convert by 1/scale.
      const pw = baseVp.width;
      const ph = baseVp.height;
      const px2pt = 1 / scale;
      const pdfPage = doc.addPage([pw, ph]);
      pdfPage.drawImage(img, { x: 0, y: 0, width: pw, height: ph });

      const blocks = (data as any).blocks || [];
      for (const block of blocks) {
        for (const paragraph of block.paragraphs || []) {
          for (const line of paragraph.lines || []) {
            for (const word of line.words || []) {
              const raw = (word.text || '').trim();
              if (!raw) continue;
              const text = isRenderable(raw) ? raw : raw.replace(/[^\x20-\x7E\xA0-\xFF]/g, '');
              if (!text.trim()) continue;
              const wordFont = needsUnicodeFallback(text) ? unicodeFont : font;
              const bx = word.bbox.x0 * px2pt;
              const by = ph - word.bbox.y1 * px2pt;
              const bh = (word.bbox.y1 - word.bbox.y0) * px2pt;
              const fontSize = Math.max(4, Math.min(bh * 0.9, 60));
              try {
                pdfPage.drawText(text, {
                  x: bx,
                  y: by,
                  size: fontSize,
                  font: wordFont,
                  color: rgb(0, 0, 0),
                  opacity: 0.01,
                });
              } catch { /* skip words neither font can encode */ }
            }
          }
        }
      }
    }
  } finally {
    await worker.terminate();
    void pdfDoc.cleanup();
  }

  return { blob: toBlob(await doc.save()), pages: numPages, totalChars };
}

/* ------------------------------------------------------------------ */
/*  HEIC / HEIF → PDF                                                  */
/* ------------------------------------------------------------------ */

export async function heicToPdf(files: File[]): Promise<Blob> {
  if (files.length === 0) throw new Error(msg('Select at least one HEIC image.'));
  const heic2any = (await import('heic2any')).default;
  const merged = await PDFDocument.create();
  for (const file of files) {
    try {
      const jpegBlob = await heic2any({ blob: file, toType: 'image/jpeg', quality: 0.92 }) as Blob;
      const buf = await jpegBlob.arrayBuffer();
      const image = await merged.embedJpg(buf);
      const page = merged.addPage([image.width, image.height]);
      page.drawImage(image, { x: 0, y: 0, width: image.width, height: image.height });
    } catch {
      throw new Error(`"${file.name}" could not be decoded. It may be corrupted or in an unsupported HEIC variant.`);
    }
  }
  return toBlob(await merged.save());
}

/* ------------------------------------------------------------------ */
/*  TIFF → PDF                                                         */
/* ------------------------------------------------------------------ */

export async function tiffToPdf(files: File[]): Promise<Blob> {
  if (files.length === 0) throw new Error(msg('Select at least one TIFF image.'));
  const UTIF = await import('utif');
  const merged = await PDFDocument.create();
  for (const file of files) {
    try {
      const buf = new Uint8Array(await readFileAsArrayBuffer(file));
      const ifds = UTIF.decode(buf);
      for (let i = 0; i < ifds.length; i++) {
        UTIF.decodeImage(buf, ifds[i]);
        const w = ifds[i].width;
        const h = ifds[i].height;
        // TIFF decoded to RGBA via utif
        const rgba = ifds[i].data;
        // Encode as PNG via canvas
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d')!;
        const imageData = ctx.createImageData(w, h);
        imageData.data.set(rgba);
        ctx.putImageData(imageData, 0, 0);
        const dataUrl = canvas.toDataURL('image/png');
        const pngBytes = Uint8Array.from(atob(dataUrl.split(',')[1]), c => c.charCodeAt(0));
        const image = await merged.embedPng(pngBytes);
        const page = merged.addPage([image.width, image.height]);
        page.drawImage(image, { x: 0, y: 0, width: image.width, height: image.height });
      }
    } catch {
      throw new Error(`"${file.name}" could not be decoded. It may be corrupted or in an unsupported TIFF variant.`);
    }
  }
  return toBlob(await merged.save());
}

/* ------------------------------------------------------------------ */
/*  SVG → PDF                                                          */
/* ------------------------------------------------------------------ */

export async function svgToPdf(files: File[]): Promise<Blob> {
  if (files.length === 0) throw new Error(msg('Select at least one SVG image.'));
  const merged = await PDFDocument.create();
  for (const file of files) {
    try {
      const svgText = await file.text();
      const img = new Image();
      const svgBlob = new Blob([svgText], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(svgBlob);
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Failed to load SVG'));
        img.src = url;
      });
      // The page keeps the SVG's own size in points; the raster behind it is
      // drawn at up to 3x so lines and text stay sharp when zoomed or printed,
      // capped at ~16 megapixels (iOS Safari's canvas limit) so big SVGs don't
      // come out blank.
      const width = img.naturalWidth || 800;
      const height = img.naturalHeight || 600;
      const scale = Math.min(3, Math.sqrt(16_000_000 / (width * height)));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      const dataUrl = canvas.toDataURL('image/png');
      const pngBytes = Uint8Array.from(atob(dataUrl.split(',')[1]), c => c.charCodeAt(0));
      const image = await merged.embedPng(pngBytes);
      const page = merged.addPage([width, height]);
      page.drawImage(image, { x: 0, y: 0, width, height });
    } catch {
      throw new Error(`"${file.name}" could not be rendered as an SVG. It may be malformed or contain external resources.`);
    }
  }
  return toBlob(await merged.save());
}

/* ------------------------------------------------------------------ */
/*  EPUB → PDF                                                         */
/* ------------------------------------------------------------------ */

export async function epubToPdf(file: File, mode: 'visual' | 'text' = 'visual'): Promise<Blob> {
  const JSZip = (await import('jszip')).default;
  const zip = await JSZip.loadAsync(await file.arrayBuffer());

  // 1. Find container.xml → rootfile path
  const containerXml = await zip.file('META-INF/container.xml')?.async('text');
  if (!containerXml) throw new Error('Invalid EPUB: missing container.xml');
  const rootfileMatch = containerXml.match(/full-path="([^"]+)"/);
  if (!rootfileMatch) throw new Error('Invalid EPUB: cannot find rootfile path');
  const rootfilePath = rootfileMatch[1];
  const rootfileDir = rootfilePath.substring(0, rootfilePath.lastIndexOf('/') + 1);

  // 2. Parse content.opf
  const opfText = await zip.file(rootfilePath)?.async('text');
  if (!opfText) throw new Error('Invalid EPUB: missing content file');
  const parser = new DOMParser();
  const opfDoc = parser.parseFromString(opfText, 'application/xml');

  // 3. Find spine order
  const manifest = opfDoc.querySelector('manifest')!;
  const spine = opfDoc.querySelector('spine')!;
  const itemMap = new Map<string, string>();
  manifest.querySelectorAll('item').forEach(item => {
    itemMap.set(item.getAttribute('id')!, item.getAttribute('href')!);
  });
  const spineRefs = Array.from(spine.querySelectorAll('itemref')).map(ref => ref.getAttribute('idref')!);

  // 4. Render each chapter
  const pdfDoc = await PDFDocument.create();
  for (const idref of spineRefs) {
    const href = itemMap.get(idref);
    if (!href) continue;
    const chapterPath = rootfilePath.includes('/') ? rootfileDir + href : href;
    const chapterFile = zip.file(chapterPath);
    if (!chapterFile) continue;
    let chapterHtml = await chapterFile.async('text');

    // Resolve relative image paths
    const chapterDir = chapterPath.substring(0, chapterPath.lastIndexOf('/') + 1);
    const imgRegex = /<img[^>]+src="([^"]+)"/g;
    let match;
    const replacements: { original: string; dataUri: string }[] = [];
    while ((match = imgRegex.exec(chapterHtml)) !== null) {
      const imgPath = match[1];
      if (imgPath.startsWith('data:')) continue;
      const fullImgPath = chapterDir + imgPath;
      const imgFile = zip.file(fullImgPath);
      if (imgFile) {
        const imgData = await imgFile.async('base64');
        const ext = imgPath.split('.').pop()?.toLowerCase() || 'png';
        const mime = ext === 'jpg' || ext === 'jpeg' ? 'image/jpeg' : ext === 'gif' ? 'image/gif' : 'image/png';
        replacements.push({ original: match[0], dataUri: match[0].replace(match[1], `data:${mime};base64,${imgData}`) });
      }
    }
    for (const r of replacements) {
      chapterHtml = chapterHtml.replace(r.original, r.dataUri);
    }

    if (mode === 'visual') {
      // Visual mode: render via html2canvas for design fidelity
      const result = await renderHtmlToPdfVisual(chapterHtml);
      const chapterDoc = await PDFDocument.load(new Uint8Array(result));
      const copiedPages = await pdfDoc.copyPages(chapterDoc, chapterDoc.getPageIndices());
      for (const p of copiedPages) pdfDoc.addPage(p);
    } else {
      // Text mode: text-reflow for selectable text
      const result = await htmlToPdf(chapterHtml);
      const chapterDoc = await PDFDocument.load(new Uint8Array(await result.arrayBuffer()));
      const copiedPages = await pdfDoc.copyPages(chapterDoc, chapterDoc.getPageIndices());
      for (const p of copiedPages) pdfDoc.addPage(p);
    }
  }

  return toBlob(await pdfDoc.save());
}

/** Wrapper: render HTML string via the visual (iframe + html2canvas) pipeline. */
async function renderHtmlToPdfVisual(html: string): Promise<Uint8Array> {
  const blob = await htmlToPdfVisual(html);
  return new Uint8Array(await blob.arrayBuffer());
}

// ---------------------------------------------------------------------------
// New tools, 2026-11-26 — competitor parity batch. Every function here runs
// fully in the browser; nothing uploads. See the matching *Tool components.
// ---------------------------------------------------------------------------

export interface ExtractedImage {
  name: string;
  page: number;
  blob: Blob;
  width: number;
  height: number;
}

/**
 * Pull the embedded images out of a PDF (photos, logos, figures) as PNG
 * files. Each distinct XObject image is exported once: an image reused on
 * several pages (a logo, a repeated photo) is exported once, not once per
 * page.
 *
 * pdf.js 6 notes (verified against the published 6.2.108 build): the object
 * behind a paintImageXObject op is NOT resolved yet when getOperatorList()
 * returns, so the sync `page.objs.get(name)` throws "isn't resolved yet" —
 * the callback form must be used instead. The resolved object is raw pixel
 * data ({width, height, kind, data, bitmap?}), NOT the old PDFImage with
 * createImageData() (removed with the 6.x image model): kind 1 is packed
 * 1-bit grayscale, 2 is RGB, 3 is RGBA.
 *
 * One more 6.x quirk, verified live 2026-11-26: an image XObject shared by
 * several pages resolves into the FIRST page's objs only. On later pages
 * the callback never fires (the object is served from the worker's cache
 * and never re-posted to that page's objs), so a bounded timeout + a
 * skip-set is used: a timed-out name is a repeat of an image already
 * exported, never a new image.
 */
/**
 * Convert a resolved pdf.js image object to a PNG blob, and fingerprint it
 * from the rendered pixels. The fingerprint MUST come from pixels, not
 * from img.data: JPEG images arrive as a decoded `bitmap` with no data
 * buffer at all, so a data-based fingerprint is identical for every
 * same-size JPEG and would wrongly dedupe distinct photos (seen live
 * 2026-11-26: three different 1600x1200 photos collapsed to one PNG).
 */
async function pdfJsImageToBlob(img: any): Promise<{ blob: Blob; fingerprint: string }> {
  const canvas = document.createElement('canvas');
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext('2d')!;
  if (img.bitmap) {
    ctx.drawImage(img.bitmap, 0, 0);
  } else {
    const w = img.width as number;
    const h = img.height as number;
    const rgba = new Uint8ClampedArray(w * h * 4);
    const kind = img.kind as number;
    const data = img.data as Uint8Array;
    if (kind === 3) {
      // RGBA_32BPP — data is already RGBA.
      rgba.set(data.subarray(0, w * h * 4));
    } else if (kind === 2) {
      // RGB_24BPP — expand to RGBA.
      for (let p = 0, q = 0; p < w * h; p++, q += 3) {
        rgba[p * 4] = data[q];
        rgba[p * 4 + 1] = data[q + 1];
        rgba[p * 4 + 2] = data[q + 2];
        rgba[p * 4 + 3] = 255;
      }
    } else if (kind === 1) {
      // GRAYSCALE_1BPP — packed bits, 1 = white.
      for (let p = 0; p < w * h; p++) {
        const v = ((data[p >> 3] >> (7 - (p & 7))) & 1) ? 255 : 0;
        rgba[p * 4] = v;
        rgba[p * 4 + 1] = v;
        rgba[p * 4 + 2] = v;
        rgba[p * 4 + 3] = 255;
      }
    } else {
      throw new Error('Unsupported image format.');
    }
    // Soft mask (transparency): 8-bit grayscale alpha, same pixel count.
    const smask = img.smask as { width: number; height: number; kind: number; data: Uint8Array } | undefined;
    if (smask?.data && smask.width === w && smask.height === h) {
      if (smask.data.length === w * h) {
        for (let p = 0; p < w * h; p++) rgba[p * 4 + 3] = smask.data[p];
      } else if (smask.kind === 1) {
        for (let p = 0; p < w * h; p++) {
          rgba[p * 4 + 3] = ((smask.data[p >> 3] >> (7 - (p & 7))) & 1) ? 255 : 0;
        }
      }
    }
    ctx.putImageData(new ImageData(rgba, w, h), 0, 0);
  }
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error(msg('That image could not be exported.'));
  // Fingerprint from rendered pixels: top, middle and bottom strips, first
  // 48 bytes of each — enough to tell distinct photos apart, cheap even
  // for very large images.
  const w = img.width as number;
  const h = img.height as number;
  const stripH = Math.max(1, Math.min(16, h));
  const parts: string[] = [];
  for (const y of [0, Math.floor(h / 2), Math.max(0, h - stripH)]) {
    const px = ctx.getImageData(0, y, w, stripH).data;
    parts.push(Array.from(px.subarray(0, 48)).join(','));
  }
  return { blob, fingerprint: `${w}x${h}:${parts.join('|')}` };
}

export async function extractImagesFromPdf(file: File): Promise<ExtractedImage[]> {
  const pdfjsLib = await getPdfJs();
  const buf = await readFileAsArrayBuffer(file);
  const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise;
  const out: ExtractedImage[] = [];
  const seenFingerprints = new Set<string>();
  const skippedNames = new Set<string>();
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const ops = await page.getOperatorList();
    const seen = new Set<string>();
    for (let j = 0; j < ops.fnArray.length; j++) {
      const fn = ops.fnArray[j];
      if (fn !== pdfjsLib.OPS.paintImageXObject) continue;
      const name = ops.argsArray[j][0] as string;
      if (seen.has(name) || skippedNames.has(name)) continue;
      seen.add(name);
      try {
        // Callback form: resolves once pdf.js has decoded the image object.
        const img = await new Promise<any>((resolve, reject) => {
          const timer = setTimeout(() => reject(new Error('Image took too long to decode.')), 3000);
          page.objs.get(name, (resolved: any) => {
            clearTimeout(timer);
            resolve(resolved);
          });
        });
        if (!img || !img.width || !img.height) continue;
        const { blob, fingerprint } = await pdfJsImageToBlob(img);
        // Same pixels under another name (shared XObject) = same image.
        if (seenFingerprints.has(fingerprint)) continue;
        seenFingerprints.add(fingerprint);
        const perPage = out.filter(o => o.page === i).length + 1;
        out.push({ name: `page-${i}-image-${perPage}.png`, page: i, blob, width: img.width, height: img.height });
      } catch {
        // A timeout here means the image was already exported from an
        // earlier page (shared XObject — see the note above), not a new
        // image: remember the name so later pages skip it instantly.
        skippedNames.add(name);
      }
    }
  }
  return out;
}

export interface PdfMetadata {
  title?: string;
  author?: string;
  subject?: string;
  keywords?: string;
  creator?: string;
  producer?: string;
}

/** Read a PDF's document information dictionary (title, author, ...). */
export async function getPdfMetadata(file: File): Promise<PdfMetadata> {
  const buf = await readFileAsArrayBuffer(file);
  const doc = await loadPdf(buf);
  return {
    title: doc.getTitle(),
    author: doc.getAuthor(),
    subject: doc.getSubject(),
    keywords: doc.getKeywords(),
    creator: doc.getCreator(),
    producer: doc.getProducer(),
  };
}

/**
 * Rewrite a PDF's title / author / subject / keywords. Fields left as
 * undefined are kept as they are; pass an empty string to clear one.
 */
export async function editPdfMetadata(
  file: File,
  meta: { title?: string; author?: string; subject?: string; keywords?: string },
): Promise<Blob> {
  const buf = await readFileAsArrayBuffer(file);
  const doc = await loadPdf(buf);
  if (meta.title !== undefined) doc.setTitle(meta.title);
  if (meta.author !== undefined) doc.setAuthor(meta.author);
  if (meta.subject !== undefined) doc.setSubject(meta.subject);
  if (meta.keywords !== undefined) {
    doc.setKeywords(meta.keywords.split(',').map(s => s.trim()).filter(Boolean));
  }
  return toBlob(await doc.save());
}

/**
 * Make a PDF's form fields permanent: field values are drawn into the page
 * content and the fields themselves removed. Link annotations are kept;
 * other annotations (comments, highlights) are removed, since they cannot
 * be baked into the page without rasterising it.
 */
export async function flattenPdf(file: File): Promise<Blob> {
  const buf = await readFileAsArrayBuffer(file);
  const doc = await loadPdf(buf);
  doc.getForm().flatten();
  for (const page of doc.getPages()) {
    const annots = page.node.Annots();
    if (!annots) continue;
    const kept = annots.asArray().filter(a => {
      try {
        const dict = doc.context.lookup(a);
        return dict instanceof PDFDict && dict.get(PDFName.of('Subtype'))?.toString() === '/Link';
      } catch {
        return false;
      }
    });
    if (kept.length === annots.size()) continue;
    page.node.set(PDFName.of('Annots'), doc.context.obj(kept));
  }
  return toBlob(await doc.save());
}

export interface PdfFormFieldInfo {
  name: string;
  type: 'text' | 'checkbox' | 'dropdown' | 'radio' | 'button' | 'other';
  value: string | boolean;
  options?: string[];
  required: boolean;
}

/** List the fillable (AcroForm) fields in a PDF, with current values. */
export async function getPdfFormFields(file: File): Promise<PdfFormFieldInfo[]> {
  const buf = await readFileAsArrayBuffer(file);
  const doc = await loadPdf(buf);
  return doc.getForm().getFields().map(f => {
    const name = f.getName();
    const required = f.isRequired();
    if (f instanceof PDFTextField) return { name, type: 'text' as const, value: f.getText() ?? '', required };
    if (f instanceof PDFCheckBox) return { name, type: 'checkbox' as const, value: f.isChecked(), required };
    if (f instanceof PDFDropdown) return { name, type: 'dropdown' as const, value: f.getSelected()[0] ?? '', options: f.getOptions(), required };
    if (f instanceof PDFRadioGroup) return { name, type: 'radio' as const, value: f.getSelected() ?? '', options: f.getOptions(), required };
    if (f instanceof PDFButton) return { name, type: 'button' as const, value: '', required };
    return { name, type: 'other' as const, value: '', required };
  });
}

/** Fill a PDF's form fields with the given values and save a filled copy. */
export async function fillPdfForm(file: File, values: Record<string, string | boolean>): Promise<Blob> {
  const buf = await readFileAsArrayBuffer(file);
  const doc = await loadPdf(buf);
  const form = doc.getForm();
  for (const [name, value] of Object.entries(values)) {
    try {
      const field = form.getField(name);
      if (field instanceof PDFTextField && typeof value === 'string') field.setText(value);
      else if (field instanceof PDFCheckBox && typeof value === 'boolean') {
        if (value) field.check();
        else field.uncheck();
      } else if (field instanceof PDFDropdown && typeof value === 'string') field.select(value);
      else if (field instanceof PDFRadioGroup && typeof value === 'string') field.select(value);
    } catch {
      // Unknown field name — skip it rather than failing the whole form.
    }
  }
  form.updateFieldAppearances();
  return toBlob(await doc.save());
}

export type FillableFieldType = 'text' | 'checkbox' | 'dropdown' | 'radio';

export interface FillableFieldSpec {
  /** 1-based page number. */
  page: number;
  type: FillableFieldType;
  /** Field name as shown in PDF readers; must be unique in the document. */
  name: string;
  /** Position in PDF points, origin at the bottom-left of the page. */
  x: number;
  y: number;
  width: number;
  height: number;
  /** Options for dropdown and radio fields. */
  options?: string[];
}

/** Page count of a PDF, without rendering it. */
export async function getPdfPageCount(file: File): Promise<number> {
  const buf = await readFileAsArrayBuffer(file);
  const doc = await loadPdf(buf);
  return doc.getPageCount();
}

/**
 * Add real AcroForm fields to a PDF: text fields, checkboxes, dropdowns
 * and radio groups, placed at the given positions in PDF points. The
 * output is a standard PDF form that opens in any reader — fill it with
 * Fill PDF Form or any PDF app. Existing fields in the input are kept;
 * a field whose name already exists gets a numeric suffix instead of
 * failing the whole form, and a bad spec is skipped rather than failing
 * the rest. There is no automatic detection of blank lines: fields go
 * exactly where the caller places them.
 */
export async function createFillablePdf(file: File, fields: FillableFieldSpec[]): Promise<Blob> {
  const buf = await readFileAsArrayBuffer(file);
  const doc = await loadPdf(buf);
  const form = doc.getForm();
  const pages = doc.getPages();
  const usedNames = new Set(form.getFields().map(f => f.getName()));
  const uniqueName = (name: string) => {
    let candidate = name;
    let n = 2;
    while (usedNames.has(candidate)) candidate = `${name} (${n++})`;
    usedNames.add(candidate);
    return candidate;
  };
  for (const spec of fields) {
    const page = pages[spec.page - 1];
    if (!page) continue;
    const name = typeof spec.name === 'string' ? spec.name.trim() : '';
    if (!name) continue;
    const cleanOptions = (spec.options ?? []).map(o => o.trim()).filter(Boolean);
    try {
      if (spec.type === 'text') {
        const field = form.createTextField(uniqueName(name));
        field.addToPage(page, { x: spec.x, y: spec.y, width: spec.width, height: spec.height, borderWidth: 1 });
      } else if (spec.type === 'checkbox') {
        const field = form.createCheckBox(uniqueName(name));
        field.addToPage(page, { x: spec.x, y: spec.y, width: spec.width, height: spec.height, borderWidth: 1 });
      } else if (spec.type === 'dropdown' && cleanOptions.length > 0) {
        const field = form.createDropdown(uniqueName(name));
        field.addToPage(page, { x: spec.x, y: spec.y, width: spec.width, height: spec.height, borderWidth: 1 });
        field.addOptions(cleanOptions);
      } else if (spec.type === 'radio' && cleanOptions.length > 0) {
        const field = form.createRadioGroup(uniqueName(name));
        const size = spec.height;
        cleanOptions.forEach((option, i) => {
          field.addOptionToPage(option, page, { x: spec.x + i * (size + 6), y: spec.y, width: size, height: size });
        });
      }
    } catch {
      // A bad spec must not fail the whole form — skip it.
    }
  }
  form.updateFieldAppearances();
  return toBlob(await doc.save());
}

/**
 * Stamp a header and/or footer line on every page (with optional page
 * numbers). Position is the side the reader sees, matching page numbers.
 */
export async function addHeaderFooterToFile(
  file: File,
  options: { header?: string; footer?: string; fontSize?: number; showPageNumbers?: boolean; position?: 'left' | 'center' | 'right' },
): Promise<Blob> {
  const buf = await readFileAsArrayBuffer(file);
  const doc = await loadPdf(buf);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const size = options.fontSize ?? 10;
  const total = doc.getPageCount();
  const pos = options.position ?? 'center';
  for (let i = 0; i < total; i++) {
    const page = doc.getPage(i);
    const frame = displayFrame(page);
    const draw = (text: string, v: number) => {
      const w = font.widthOfTextAtSize(text, size);
      const u = pos === 'left' ? 40 : pos === 'right' ? frame.width - w - 40 : (frame.width - w) / 2;
      const [x, y] = frame.toUser(u, v);
      page.drawText(text, { x, y, size, font, color: rgb(0, 0, 0), rotate: degrees(frame.turn) });
    };
    if (options.header) draw(options.header, frame.height - 30);
    let footer = options.footer ?? '';
    if (options.showPageNumbers) footer = footer ? `${footer}  •  ${i + 1} of ${total}` : `${i + 1} of ${total}`;
    if (footer) draw(footer, 24);
  }
  return toBlob(await doc.save());
}

/**
 * Bates-stamp every page: a fixed prefix plus a zero-padded running number
 * (e.g. EXHIBIT-00042). The number counts up from `start`, one per page.
 */
export async function addBatesNumbersToFile(
  file: File,
  options: { prefix?: string; start?: number; digits?: number; position?: 'bottom-center' | 'bottom-left' | 'bottom-right' | 'top-center' | 'top-left' | 'top-right' },
): Promise<Blob> {
  const buf = await readFileAsArrayBuffer(file);
  const doc = await loadPdf(buf);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const total = doc.getPageCount();
  const prefix = options.prefix ?? '';
  const start = options.start ?? 1;
  const digits = options.digits ?? 5;
  const position = options.position ?? 'bottom-right';
  const fontSize = 10;
  for (let i = 0; i < total; i++) {
    const page = doc.getPage(i);
    const frame = displayFrame(page);
    const text = `${prefix}${String(start + i).padStart(digits, '0')}`;
    const textWidth = font.widthOfTextAtSize(text, fontSize);
    let u: number;
    if (position.includes('left')) u = 40;
    else if (position.includes('right')) u = frame.width - textWidth - 40;
    else u = (frame.width - textWidth) / 2;
    const v = position.includes('top') ? frame.height - 30 : 24;
    const [x, y] = frame.toUser(u, v);
    page.drawText(text, { x, y, size: fontSize, font, color: rgb(0, 0, 0), rotate: degrees(frame.turn) });
  }
  return toBlob(await doc.save());
}

/**
 * Interleave the pages of two PDFs: page 1 of A, page 1 of B, page 2 of A,
 * page 2 of B, ... A longer document's remaining pages go at the end.
 */
export async function alternateMixPdfs(fileA: File, fileB: File): Promise<Blob> {
  const docA = await loadPdf(await readFileAsArrayBuffer(fileA));
  const docB = await loadPdf(await readFileAsArrayBuffer(fileB));
  const out = await PDFDocument.create();
  const a = await out.copyPages(docA, docA.getPageIndices());
  const b = await out.copyPages(docB, docB.getPageIndices());
  const max = Math.max(a.length, b.length);
  for (let i = 0; i < max; i++) {
    if (a[i]) out.addPage(a[i]);
    if (b[i]) out.addPage(b[i]);
  }
  return toBlob(await out.save());
}

/** Split a PDF into one file per N pages (e.g. every 10 pages). */
export async function splitEveryNPages(file: File, n: number): Promise<Blob[]> {
  const info = await getPdfInfo(file);
  const ranges: { start: number; end: number }[] = [];
  for (let s = 1; s <= info.pageCount; s += n) {
    ranges.push({ start: s, end: Math.min(s + n - 1, info.pageCount) });
  }
  return splitPdf(file, ranges);
}

/**
 * Split a PDF into files each no bigger than targetBytes. A single page
 * bigger than the target goes in a file on its own. Sizes are measured on
 * the saved output, so the parts genuinely fit the limit.
 */
export async function splitPdfBySize(file: File, targetBytes: number): Promise<Blob[]> {
  const buf = await readFileAsArrayBuffer(file);
  const src = await loadPdf(buf);
  const total = src.getPageCount();
  const results: Blob[] = [];
  let current = await PDFDocument.create();
  let currentIndices: number[] = [];
  const flush = async () => {
    if (currentIndices.length > 0) {
      results.push(toBlob(await current.save()));
      current = await PDFDocument.create();
      currentIndices = [];
    }
  };
  for (let i = 0; i < total; i++) {
    if (currentIndices.length > 0) {
      // Trial save first: adding this page must not push the part over the
      // limit. (The old code added the page, saved, then removePage()d it —
      // but pdf-lib's removePage leaves the page's resources embedded, so
      // the flushed files came out bigger than the limit, not smaller.)
      const trial = await PDFDocument.create();
      const pages = await trial.copyPages(src, [...currentIndices, i]);
      pages.forEach((p) => trial.addPage(p));
      if ((await trial.save()).length > targetBytes) {
        await flush();
      }
    }
    const [copied] = await current.copyPages(src, [i]);
    current.addPage(copied);
    currentIndices.push(i);
  }
  await flush();
  return results;
}

/**
 * Turn a PDF's text into a plain HTML document (one section per page).
 * This moves the words, not the layout: images and exact formatting are
 * not carried over.
 */
export async function pdfToHtml(file: File): Promise<string> {
  const pages = await extractTextFromPdf(file);
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const title = file.name.replace(/\.pdf$/i, '');
  const body = pages
    .map((text, i) => {
      const lines = text.split('\n').filter(l => l.trim());
      const paras = lines.map(l => `<p>${esc(l)}</p>`).join('\n');
      return `<section>\n<h2>Page ${i + 1}</h2>\n${paras}\n</section>`;
    })
    .join('\n');
  return `<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<title>${esc(title)}</title>\n</head>\n<body>\n<h1>${esc(title)}</h1>\n${body}\n</body>\n</html>\n`;
}

/**
 * Convert a PDF into a reflowable EPUB 3 ebook, in the browser.
 *
 * Each PDF page becomes one chapter: pages with real text become
 * reflowable text, and pages with no text layer (scans) become a page
 * image instead, so no page comes out empty. The book is a standard
 * EPUB 3 package — mimetype, container, OPF, nav and NCX table of
 * contents — built with JSZip. No upload, no server.
 */
export interface EpubResult {
  blob: Blob;
  title: string;
  pageCount: number;
  /** Text of the first page that has any, for the on-page preview. */
  previewText: string;
}

export interface EpubPage {
  text: string;
  image?: { bytes: Uint8Array; mediaType: 'image/jpeg' | 'image/png' };
}

export async function pdfToEpub(file: File): Promise<EpubResult> {
  const pages = await extractTextFromPdf(file);
  if (pages.length === 0) throw new Error('That PDF has no pages to convert.');
  const title = file.name.replace(/\.pdf$/i, '') || 'Untitled';

  const epubPages: EpubPage[] = pages.map(text => ({ text }));
  const empty = pages.map((t, i) => (t.trim() ? -1 : i)).filter(i => i >= 0);
  if (empty.length > 0) {
    const rendered = await renderPdfPages(file, empty.map(i => i + 1));
    for (const r of rendered) {
      const base64 = r.url.split(',')[1] ?? '';
      const bin = atob(base64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      epubPages[r.page - 1].image = { bytes, mediaType: 'image/jpeg' };
    }
  }

  const blob = await buildEpub(title, epubPages);
  return { blob, title, pageCount: pages.length, previewText: pages.find(p => p.trim()) ?? '' };
}

function epubId(): string {
  const c = globalThis.crypto;
  if (c && typeof c.randomUUID === 'function') return `urn:uuid:${c.randomUUID()}`;
  return `urn:uuid:slatepdf-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e9).toString(36)}`;
}

/**
 * Package page text (and optional page images) as a valid EPUB 3 file.
 * Pure packaging — no PDF reading here — so the output structure can be
 * checked on its own. The mimetype entry is stored uncompressed and
 * added first, as the EPUB spec requires.
 */
export async function buildEpub(title: string, pages: EpubPage[]): Promise<Blob> {
  if (pages.length === 0) throw new Error('That PDF has no pages to convert.');
  const JSZip = (await import('jszip')).default;
  const zip = new JSZip();
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const id = epubId();
  const modified = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
  const pad = (n: number) => String(n).padStart(3, '0');
  const chapterName = (i: number) => `chapter-${pad(i + 1)}.xhtml`;
  const imageName = (i: number) => `images/page-${pad(i + 1)}.${pages[i].image?.mediaType === 'image/png' ? 'png' : 'jpg'}`;

  zip.file('mimetype', 'application/epub+zip', { compression: 'STORE' });
  zip.file('META-INF/container.xml',
    `<?xml version="1.0" encoding="utf-8"?>\n<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">\n  <rootfiles>\n    <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>\n  </rootfiles>\n</container>\n`);

  const manifestItems = [
    `<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>`,
    `<item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>`,
    `<item id="css" href="style.css" media-type="text/css"/>`,
    ...pages.map((p, i) => `<item id="ch${i + 1}" href="${chapterName(i)}" media-type="application/xhtml+xml"/>`),
    ...pages.map((p, i) => p.image ? `<item id="img${i + 1}" href="${imageName(i)}" media-type="${p.image.mediaType}"/>` : '').filter(Boolean),
  ];
  const spineItems = pages.map((_, i) => `    <itemref idref="ch${i + 1}"/>`).join('\n');
  zip.file('OEBPS/content.opf',
    `<?xml version="1.0" encoding="utf-8"?>\n<package xmlns="http://www.idpf.org/2007/opf" unique-identifier="book-id" version="3.0">\n  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">\n    <dc:identifier id="book-id">${esc(id)}</dc:identifier>\n    <dc:title>${esc(title)}</dc:title>\n    <dc:language>en</dc:language>\n    <meta property="dcterms:modified">${modified}</meta>\n  </metadata>\n  <manifest>\n    ${manifestItems.join('\n    ')}\n  </manifest>\n  <spine toc="ncx">\n${spineItems}\n  </spine>\n</package>\n`);

  const navItems = pages.map((_, i) => `      <li><a href="${chapterName(i)}">Page ${i + 1}</a></li>`).join('\n');
  zip.file('OEBPS/nav.xhtml',
    `<?xml version="1.0" encoding="utf-8"?>\n<!DOCTYPE html>\n<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="en" lang="en">\n<head><title>${esc(title)}</title></head>\n<body>\n<nav epub:type="toc">\n<h1>Contents</h1>\n<ol>\n${navItems}\n</ol>\n</nav>\n</body>\n</html>\n`);

  const ncxPoints = pages.map((_, i) =>
    `    <navPoint id="np${i + 1}" playOrder="${i + 1}"><navLabel><text>Page ${i + 1}</text></navLabel><content src="${chapterName(i)}"/></navPoint>`).join('\n');
  zip.file('OEBPS/toc.ncx',
    `<?xml version="1.0" encoding="utf-8"?>\n<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1">\n  <head>\n    <meta name="dtb:uid" content="${esc(id)}"/>\n    <meta name="dtb:depth" content="1"/>\n    <meta name="dtb:totalPageCount" content="0"/>\n    <meta name="dtb:maxPageNumber" content="0"/>\n  </head>\n  <docTitle><text>${esc(title)}</text></docTitle>\n  <navMap>\n${ncxPoints}\n  </navMap>\n</ncx>\n`);

  zip.file('OEBPS/style.css',
    'body { font-family: serif; line-height: 1.5; margin: 5%; }\n' +
    'h1 { font-size: 1.3em; }\n' +
    'p { margin: 0 0 0.8em 0; }\n' +
    'img { max-width: 100%; height: auto; }\n' +
    '.page-image { text-align: center; }\n');

  pages.forEach((p, i) => {
    const paras = p.text.split('\n').filter(l => l.trim()).map(l => `<p>${esc(l.trim())}</p>`).join('\n');
    const imageBlock = p.image
      ? `<div class="page-image"><img src="${imageName(i)}" alt="Page ${i + 1}"/></div>\n<p>This page is a scanned image, so it is kept as a picture.</p>`
      : '';
    zip.file(`OEBPS/${chapterName(i)}`,
      `<?xml version="1.0" encoding="utf-8"?>\n<!DOCTYPE html>\n<html xmlns="http://www.w3.org/1999/xhtml" xml:lang="en" lang="en">\n<head><title>Page ${i + 1}</title><link rel="stylesheet" type="text/css" href="style.css"/></head>\n<body>\n<h1>Page ${i + 1}</h1>\n${paras}${paras && imageBlock ? '\n' : ''}${imageBlock}\n</body>\n</html>\n`);
    if (p.image) zip.file(`OEBPS/${imageName(i)}`, p.image.bytes);
  });

  return zip.generateAsync({ type: 'blob', mimeType: 'application/epub+zip', compression: 'DEFLATE', compressionOptions: { level: 6 } });
}

/**
 * Decode a BMP or GIF image (which pdf-lib cannot embed directly) to PNG
 * via canvas, so the image-to-PDF tools accept them like JPG/PNG/WebP.
 */
export async function decodeImageToPng(file: File): Promise<File> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error(msg('That image could not be read.')));
      el.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    canvas.getContext('2d')!.drawImage(img, 0, 0);
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(b => (b ? resolve(b) : reject(new Error(msg('That image could not be read.')))), 'image/png');
    });
    return new File([blob], file.name.replace(/\.[^.]+$/, '.png'), { type: 'image/png' });
  } finally {
    URL.revokeObjectURL(url);
  }
}

/* ------------------------------------------------------------------ */
/* Tier 1 tools, 2026-11-26 — competitor-parity batch 2               */
/* ------------------------------------------------------------------ */

/**
 * Render every page to grayscale and rebuild the PDF from the images.
 * Luminance is computed per pixel by hand (0.299R + 0.587G + 0.114B) rather
 * than with a canvas filter, which older Safari versions silently ignore.
 * Pages become images, so text is no longer selectable in the output —
 * the tool copy says so.
 */
export async function grayscalePdf(file: File): Promise<Blob> {
  const pdfjsLib = await getPdfJs();
  const buf = await readFileAsArrayBuffer(file);
  const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise;
  const out = await PDFDocument.create();
  try {
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const baseVp = page.getViewport({ scale: 1 });
      const scale = safeScale(baseVp.width, baseVp.height, 2, 4000);
      const viewport = page.getViewport({ scale });
      const canvas = document.createElement('canvas');
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      const ctx = canvas.getContext('2d')!;
      await page.render({ canvasContext: ctx, viewport, canvas }).promise;
      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const d = imgData.data;
      for (let p = 0; p < d.length; p += 4) {
        const g = 0.299 * d[p] + 0.587 * d[p + 1] + 0.114 * d[p + 2];
        d[p] = g;
        d[p + 1] = g;
        d[p + 2] = g;
      }
      ctx.putImageData(imgData, 0, 0);
      const img = await out.embedJpg(canvasToJpgBytes(canvas, 0.92));
      const newPage = out.addPage([baseVp.width, baseVp.height]);
      newPage.drawImage(img, { x: 0, y: 0, width: baseVp.width, height: baseVp.height });
    }
  } finally {
    void pdf.cleanup();
  }
  return toBlob(await out.save({ useObjectStreams: true }));
}

/**
 * Invert every page's colours, page by page. Like grayscalePdf, pages
 * are rendered and rebuilt as images, so text is no longer selectable
 * in the output. Dark pages turn light and light pages turn dark.
 */
export async function invertPdf(file: File): Promise<Blob> {
  const pdfjsLib = await getPdfJs();
  const buf = await readFileAsArrayBuffer(file);
  const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise;
  const out = await PDFDocument.create();
  try {
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const baseVp = page.getViewport({ scale: 1 });
      const scale = safeScale(baseVp.width, baseVp.height, 2, 4000);
      const viewport = page.getViewport({ scale });
      const canvas = document.createElement('canvas');
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      const ctx = canvas.getContext('2d')!;
      await page.render({ canvasContext: ctx, viewport, canvas }).promise;
      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const d = imgData.data;
      for (let p = 0; p < d.length; p += 4) {
        d[p] = 255 - d[p];
        d[p + 1] = 255 - d[p + 1];
        d[p + 2] = 255 - d[p + 2];
      }
      ctx.putImageData(imgData, 0, 0);
      const img = await out.embedJpg(canvasToJpgBytes(canvas, 0.92));
      const newPage = out.addPage([baseVp.width, baseVp.height]);
      newPage.drawImage(img, { x: 0, y: 0, width: baseVp.width, height: baseVp.height });
    }
  } finally {
    void pdf.cleanup();
  }
  return toBlob(await out.save({ useObjectStreams: true }));
}

/**
 * Resize every page to the given size in PDF points (1 pt = 1/72 inch),
 * scaling the original page content to fit, centred, keeping its aspect
 * ratio. Unlike Crop, which trims margins, this changes the page size
 * itself. Text and vectors stay intact — pages are re-laid-out, not
 * rasterized.
 */
export async function resizePdfPages(file: File, widthPt: number, heightPt: number): Promise<Blob> {
  if (!(widthPt > 0) || !(heightPt > 0)) throw new Error(msg('Enter a page width and height greater than zero.'));
  const buf = await readFileAsArrayBuffer(file);
  const src = await loadPdf(buf);
  const out = await PDFDocument.create();
  const embedded = await out.embedPdf(src, src.getPageIndices());
  for (const emb of embedded) {
    const scale = Math.min(widthPt / emb.width, heightPt / emb.height);
    const w = emb.width * scale;
    const h = emb.height * scale;
    const page = out.addPage([widthPt, heightPt]);
    page.drawPage(emb, { x: (widthPt - w) / 2, y: (heightPt - h) / 2, width: w, height: h });
  }
  return toBlob(await out.save({ useObjectStreams: true }));
}

/**
 * Straighten tilted pages by the given angle in degrees (positive turns
 * the page clockwise). Rendered, not rotated via /Rotate: the PDF spec
 * only allows page rotations of 0/90/180/270, so an arbitrary angle has
 * to be baked into the pixels. Pages become images, like Grayscale.
 * Angles are small by design (the tool caps them at +/-10 degrees), so
 * the corners lose almost nothing.
 */
export async function deskewPdf(file: File, angleDegrees: number): Promise<Blob> {
  const pdfjsLib = await getPdfJs();
  const buf = await readFileAsArrayBuffer(file);
  const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise;
  const out = await PDFDocument.create();
  try {
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const baseVp = page.getViewport({ scale: 1 });
      const scale = safeScale(baseVp.width, baseVp.height, 2, 4000);
      const viewport = page.getViewport({ scale });
      const srcCanvas = document.createElement('canvas');
      srcCanvas.width = Math.floor(viewport.width);
      srcCanvas.height = Math.floor(viewport.height);
      await page.render({ canvasContext: srcCanvas.getContext('2d')!, viewport, canvas: srcCanvas }).promise;
      const canvas = document.createElement('canvas');
      canvas.width = srcCanvas.width;
      canvas.height = srcCanvas.height;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate((angleDegrees * Math.PI) / 180);
      ctx.drawImage(srcCanvas, -srcCanvas.width / 2, -srcCanvas.height / 2);
      const img = await out.embedJpg(canvasToJpgBytes(canvas, 0.92));
      const newPage = out.addPage([baseVp.width, baseVp.height]);
      newPage.drawImage(img, { x: 0, y: 0, width: baseVp.width, height: baseVp.height });
    }
  } finally {
    void pdf.cleanup();
  }
  return toBlob(await out.save({ useObjectStreams: true }));
}

/**
 * Guess the tilt of the first few pages (median of up to 3) and return the
 * correction angle in degrees — the value to pass to deskewPdf. Projection
 * profile method: for each candidate angle the page is rotated and the
 * variance of its horizontal dark-pixel projection is scored; text lines
 * make the score peak when the page is straight. Photos and mostly-empty
 * pages score flat, so the tool always lets the user adjust the angle by
 * hand afterwards.
 */
export async function detectSkewAngle(file: File): Promise<number> {
  const pdfjsLib = await getPdfJs();
  const buf = await readFileAsArrayBuffer(file);
  const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise;
  try {
    const angles: number[] = [];
    const pagesToCheck = Math.min(pdf.numPages, 3);
    for (let i = 1; i <= pagesToCheck; i++) {
      const page = await pdf.getPage(i);
      const baseVp = page.getViewport({ scale: 1 });
      const scale = Math.min(500 / baseVp.width, 500 / baseVp.height);
      const viewport = page.getViewport({ scale });
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.floor(viewport.width));
      canvas.height = Math.max(1, Math.floor(viewport.height));
      await page.render({ canvasContext: canvas.getContext('2d')!, viewport, canvas }).promise;
      angles.push(bestSkewAngle(canvas));
    }
    angles.sort((a, b) => a - b);
    return angles[Math.floor(angles.length / 2)];
  } finally {
    void pdf.cleanup();
  }
}

function bestSkewAngle(canvas: HTMLCanvasElement): number {
  const w = canvas.width;
  const h = canvas.height;
  const tmp = document.createElement('canvas');
  tmp.width = w;
  tmp.height = h;
  const tctx = tmp.getContext('2d')!;
  let bestAngle = 0;
  let bestScore = -1;
  for (let deg = -5; deg <= 5; deg += 0.5) {
    tctx.save();
    tctx.clearRect(0, 0, w, h);
    tctx.translate(w / 2, h / 2);
    tctx.rotate((deg * Math.PI) / 180);
    tctx.drawImage(canvas, -w / 2, -h / 2);
    tctx.restore();
    const data = tctx.getImageData(0, 0, w, h).data;
    let score = 0;
    let prev = 0;
    for (let y = 0; y < h; y += 2) {
      let row = 0;
      for (let x = 0; x < w; x += 2) {
        const p = (y * w + x) * 4;
        const lum = 0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2];
        if (lum < 160) row++;
      }
      score += (row - prev) * (row - prev);
      prev = row;
    }
    if (score > bestScore) {
      bestScore = score;
      bestAngle = deg;
    }
  }
  return bestAngle;
}

/**
 * Pages whose ink covers less than `threshold` of the page (dark pixels as
 * a fraction of all sampled pixels). Rendered small for speed — a scanned
 * blank page is mostly paper-coloured noise, so the threshold is on real
 * ink, not on compression artefacts. 1-based page numbers.
 */
export async function findBlankPages(file: File, threshold = 0.002): Promise<number[]> {
  const pdfjsLib = await getPdfJs();
  const buf = await readFileAsArrayBuffer(file);
  const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise;
  const blank: number[] = [];
  try {
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const baseVp = page.getViewport({ scale: 1 });
      const scale = Math.min(400 / baseVp.width, 400 / baseVp.height, 1);
      const viewport = page.getViewport({ scale });
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.floor(viewport.width));
      canvas.height = Math.max(1, Math.floor(viewport.height));
      const ctx = canvas.getContext('2d')!;
      await page.render({ canvasContext: ctx, viewport, canvas }).promise;
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      const total = canvas.width * canvas.height;
      let ink = 0;
      let sampled = 0;
      for (let p = 0; p < data.length; p += 16) {
        sampled++;
        const lum = 0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2];
        if (lum < 180) ink++;
      }
      if (sampled > 0 && ink / sampled < threshold) blank.push(i);
    }
  } finally {
    void pdf.cleanup();
  }
  return blank;
}

/** Drop every page findBlankPages flags, leaving the rest untouched. */
export async function removeBlankPages(file: File, threshold = 0.002): Promise<Blob> {
  const blank = await findBlankPages(file, threshold);
  if (blank.length === 0) throw new Error(msg('No blank pages found in this PDF. Try the Lenient setting.'));
  return removePagesFromFile(file, blank);
}

/**
 * Lay N source pages on each sheet (2-up, 4-up, 6-up, 9-up), keeping the
 * sheet the size of the first source page. Each source page is scaled to
 * fit its cell, centred, keeping its aspect ratio; text and vectors stay
 * intact.
 */
export async function nUpPdf(file: File, cols: number, rows: number): Promise<Blob> {
  const buf = await readFileAsArrayBuffer(file);
  const src = await loadPdf(buf);
  const out = await PDFDocument.create();
  const embedded = await out.embedPdf(src, src.getPageIndices());
  if (embedded.length === 0) throw new Error(msg('This PDF has no pages.'));
  const first = src.getPage(0);
  const sheetW = first.getWidth();
  const sheetH = first.getHeight();
  const cellW = sheetW / cols;
  const cellH = sheetH / rows;
  const perSheet = cols * rows;
  for (let s = 0; s < embedded.length; s += perSheet) {
    const page = out.addPage([sheetW, sheetH]);
    for (let k = 0; k < perSheet && s + k < embedded.length; k++) {
      const emb = embedded[s + k];
      const col = k % cols;
      const row = Math.floor(k / cols);
      const scale = Math.min(cellW / emb.width, cellH / emb.height);
      const w = emb.width * scale;
      const h = emb.height * scale;
      page.drawPage(emb, {
        x: col * cellW + (cellW - w) / 2,
        y: sheetH - (row + 1) * cellH + (cellH - h) / 2,
        width: w,
        height: h,
      });
    }
  }
  return toBlob(await out.save({ useObjectStreams: true }));
}

/**
 * Insert a blank page after each of `afterPages` (1-based page numbers;
 * 0 means before the first page). Blank pages are the size of the first
 * page. Duplicates and out-of-range positions are ignored.
 */
export async function insertBlankPages(file: File, afterPages: number[]): Promise<Blob> {
  const buf = await readFileAsArrayBuffer(file);
  const src = await loadPdf(buf);
  const total = src.getPageCount();
  const positions = [...new Set(afterPages)].filter(n => n >= 0 && n <= total).sort((a, b) => a - b);
  if (positions.length === 0) throw new Error(msg('Choose where the blank pages go.'));
  const out = await PDFDocument.create();
  const pages = await out.copyPages(src, src.getPageIndices());
  const posSet = new Set(positions);
  const w = src.getPage(0).getWidth();
  const h = src.getPage(0).getHeight();
  if (posSet.has(0)) out.addPage([w, h]);
  pages.forEach((p, i) => {
    out.addPage(p);
    if (posSet.has(i + 1)) out.addPage([w, h]);
  });
  return toBlob(await out.save({ useObjectStreams: true }));
}

/**
 * Insert every page of `insertFile` into `file` after page `afterPage`
 * (1-based; 0 inserts at the start, past-the-end clamps to the end).
 */
export async function insertPagesFromFile(file: File, insertFile: File, afterPage: number): Promise<Blob> {
  const buf = await readFileAsArrayBuffer(file);
  const src = await loadPdf(buf);
  const insBuf = await readFileAsArrayBuffer(insertFile);
  const ins = await loadPdf(insBuf);
  const total = src.getPageCount();
  const after = Math.max(0, Math.min(Math.floor(afterPage) || 0, total));
  const out = await PDFDocument.create();
  const pages = await out.copyPages(src, src.getPageIndices());
  const inserted = await out.copyPages(ins, ins.getPageIndices());
  if (after === 0) inserted.forEach(ip => out.addPage(ip));
  pages.forEach((p, i) => {
    out.addPage(p);
    if (i + 1 === after) inserted.forEach(ip => out.addPage(ip));
  });
  return toBlob(await out.save({ useObjectStreams: true }));
}

export interface PdfBookmark {
  title: string;
  /** 1-based page number the bookmark points at. */
  page: number;
}

function refKey(ref: PDFRef): string {
  return `${ref.objectNumber} ${ref.generationNumber}`;
}

/**
 * Read a PDF's outline (bookmarks) with pdf-lib's low-level API: the
 * catalog's /Outlines dict, walked along its /First → /Next sibling chain.
 * A bookmark's destination is a /Dest array ([pageRef, ...]) or a /GoTo
 * action's /D; named destinations are resolved through the catalog's
 * /Names → /Dests name tree. Bookmarks whose destination cannot be
 * resolved are skipped. Only top-level bookmarks are returned — children
 * fall inside their parent's range when splitting.
 */
export async function getPdfBookmarks(file: File): Promise<PdfBookmark[]> {
  const buf = await readFileAsArrayBuffer(file);
  const src = await loadPdf(buf);
  const context = src.context;
  const pages = src.getPages();
  const pageByRef = new Map<string, number>();
  pages.forEach((p, i) => pageByRef.set(refKey(p.ref), i + 1));

  // Named destinations: /Names → /Dests → /Names [name, dest, name, dest, ...]
  const namedDests = new Map<string, PDFArray>();
  const names = context.lookup(src.catalog.get(PDFName.of('Names')));
  if (names instanceof PDFDict) {
    const dests = context.lookup(names.get(PDFName.of('Dests')));
    if (dests instanceof PDFDict) {
      const pairs = context.lookup(dests.get(PDFName.of('Names')));
      if (pairs instanceof PDFArray) {
        for (let i = 0; i + 1 < pairs.size(); i += 2) {
          const nameObj = context.lookup(pairs.get(i));
          const destObj = context.lookup(pairs.get(i + 1));
          if (nameObj instanceof PDFString && destObj instanceof PDFArray) {
            namedDests.set(nameObj.decodeText(), destObj);
          }
        }
      }
    }
  }

  const destToPage = (dest: unknown): number | null => {
    if (dest instanceof PDFArray) {
      // The first element is the destination page's indirect reference —
      // check it BEFORE lookup, because lookup resolves it to the page
      // dict and the instanceof PDFRef test would then never match.
      const first = dest.get(0);
      if (first instanceof PDFRef) return pageByRef.get(refKey(first)) ?? null;
      return null;
    }
    if (dest instanceof PDFName) {
      const named = namedDests.get(dest.decodeText());
      return named ? destToPage(named) : null;
    }
    return null;
  };

  const bookmarkPage = (item: PDFDict): number | null => {
    const dest = context.lookup(item.get(PDFName.of('Dest')));
    if (dest) return destToPage(dest);
    const action = context.lookup(item.get(PDFName.of('A')));
    if (action instanceof PDFDict) {
      const d = context.lookup(action.get(PDFName.of('D')));
      if (d) return destToPage(d);
    }
    return null;
  };

  const outlines = context.lookup(src.catalog.get(PDFName.of('Outlines')));
  if (!(outlines instanceof PDFDict)) return [];
  let ref = context.lookup(outlines.get(PDFName.of('First')));
  const out: PdfBookmark[] = [];
  while (ref instanceof PDFDict) {
    const titleObj = context.lookup(ref.get(PDFName.of('Title')));
    const page = bookmarkPage(ref);
    if (titleObj instanceof PDFString && page !== null) {
      out.push({ title: titleObj.decodeText(), page });
    }
    ref = context.lookup(ref.get(PDFName.of('Next')));
  }
  return out;
}

/**
 * Split a PDF at its top-level bookmarks: one file per bookmark, from the
 * bookmark's page up to (but not including) the next bookmark's page. A
 * bookmark before page 1 is impossible; if the first bookmark is past
 * page 1, the leading pages become the first file. Throws when the PDF
 * has no usable bookmarks.
 */
export async function splitPdfByBookmarks(file: File): Promise<Blob[]> {
  const bookmarks = await getPdfBookmarks(file);
  if (bookmarks.length === 0) throw new Error(msg('This PDF has no bookmarks to split by.'));
  const total = (await getPdfInfo(file)).pageCount;
  const starts = [...bookmarks]
    .filter(b => b.page >= 1 && b.page <= total)
    .sort((a, b) => a.page - b.page)
    .map(b => b.page);
  const unique: number[] = [];
  for (const s of starts) if (!unique.includes(s)) unique.push(s);
  if (unique.length === 0) throw new Error(msg('This PDF has no bookmarks to split by.'));
  if (unique[0] !== 1) unique.unshift(1);
  const ranges = unique.map((s, i) => ({ start: s, end: i + 1 < unique.length ? unique[i + 1] - 1 : total }));
  return splitPdf(file, ranges);
}


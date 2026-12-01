/**
 * Fill PDF Form — find every fillable field, show it on the page, save the answers.
 *
 * Finding fields: pdf-lib only sees fields listed in the document's AcroForm
 * /Fields index. Plenty of real forms have widgets on their pages that the index
 * leaves out (or no AcroForm dictionary at all) — Acrobat and Preview still let
 * you type into them. `indexFormFields` rebuilds the index from the page widgets
 * so those fields can be read and filled like any other.
 *
 * Positions come from pdf.js (an independent parser), in display coordinates,
 * so the inputs drawn over the page preview sit exactly where the PDF's fields are.
 */
import {
  PDFDocument, PDFName, PDFDict, PDFArray, PDFRef, PDFHexString, PDFString, StandardFonts,
  PDFTextField, PDFCheckBox, PDFDropdown, PDFRadioGroup, PDFOptionList, type PDFFont,
} from 'pdf-lib';
import { getPdfJs, readFileAsArrayBuffer, loadPdf } from './pdf-engine';
import { needsUnicodeFallback, isRenderable, embedUnicodeFallback } from './unicode-font';

export type FormFieldType = 'text' | 'checkbox' | 'radio' | 'dropdown';

export interface FormField {
  /** Fully qualified field name — the key used to fill it. */
  name: string;
  /** A readable label: the field's tooltip (/TU) when it has one, otherwise its name. */
  label: string;
  type: FormFieldType;
  value: string | boolean;
  options?: string[];
  required: boolean;
  readOnly: boolean;
  multiline?: boolean;
  maxLength?: number;
}

/** One place a field appears on a page, as fractions of the displayed page (0–1, origin top-left). */
export interface FormWidget {
  page: number;
  field: string;
  type: FormFieldType;
  x: number;
  y: number;
  w: number;
  h: number;
  /** For a radio button: the value this particular button selects. */
  exportValue?: string;
}

export interface FormPage {
  page: number;
  url: string;
  /** Displayed size in PDF points. */
  width: number;
  height: number;
}

export interface FormScan {
  /** ok: fields to fill. none: a flat form. xfa: an XFA (LiveCycle) form only Adobe software fills. */
  status: 'ok' | 'none' | 'xfa';
  fields: FormField[];
  widgets: FormWidget[];
  pages: FormPage[];
  pageCount: number;
}

const MAX_PAGES = 20;

/**
 * Make sure every field that has a widget on a page is listed in the AcroForm
 * /Fields index (creating the AcroForm if needed). Returns how many fields were added.
 */
export function indexFormFields(doc: PDFDocument): number {
  const ctx = doc.context;
  const listed = new Set<string>();
  let acro = doc.catalog.lookupMaybe(PDFName.of('AcroForm'), PDFDict);
  let fields = acro?.lookupMaybe(PDFName.of('Fields'), PDFArray);
  if (fields) for (const r of fields.asArray()) if (r instanceof PDFRef) listed.add(r.toString());

  // The top of each widget's field tree is what belongs in /Fields.
  const found: PDFRef[] = [];
  const seen = new Set<string>();
  for (const page of doc.getPages()) {
    const annots = page.node.Annots();
    if (!annots) continue;
    for (const ref of annots.asArray()) {
      if (!(ref instanceof PDFRef)) continue;
      const dict = ctx.lookupMaybe(ref, PDFDict);
      if (!dict || dict.get(PDFName.of('Subtype'))?.toString() !== '/Widget') continue;
      let topRef: PDFRef = ref;
      let top: PDFDict = dict;
      for (let guard = 0; guard < 32; guard++) {
        const parent = top.get(PDFName.of('Parent'));
        if (!(parent instanceof PDFRef)) break;
        const parentDict = ctx.lookupMaybe(parent, PDFDict);
        if (!parentDict) break;
        topRef = parent;
        top = parentDict;
      }
      // A widget with no name anywhere up its tree is not a usable field.
      if (!top.get(PDFName.of('T')) && !dict.get(PDFName.of('T'))) continue;
      const key = topRef.toString();
      if (listed.has(key) || seen.has(key)) continue;
      seen.add(key);
      found.push(topRef);
    }
  }
  if (found.length === 0) return 0;

  if (!acro) {
    acro = ctx.obj({}) as PDFDict;
    doc.catalog.set(PDFName.of('AcroForm'), ctx.register(acro));
  }
  if (!fields) {
    fields = ctx.obj([]) as PDFArray;
    acro.set(PDFName.of('Fields'), fields);
  }
  for (const r of found) fields.push(r);
  // pdf-lib needs a default appearance to draw text fields that lack their own.
  if (!acro.get(PDFName.of('DA'))) acro.set(PDFName.of('DA'), PDFString.of('/Helv 0 Tf 0 g'));
  return found.length;
}

function hasXfa(doc: PDFDocument): boolean {
  const acro = doc.catalog.lookupMaybe(PDFName.of('AcroForm'), PDFDict);
  return !!acro?.get(PDFName.of('XFA'));
}

function readFields(doc: PDFDocument): FormField[] {
  const out: FormField[] = [];
  for (const f of doc.getForm().getFields()) {
    const name = f.getName();
    const tu = f.acroField.dict.lookup(PDFName.of('TU'));
    const label = tu instanceof PDFHexString || tu instanceof PDFString ? tu.decodeText().trim() || name : name;
    const base = { name, label, required: f.isRequired(), readOnly: f.isReadOnly() };
    if (f instanceof PDFTextField) {
      out.push({ ...base, type: 'text', value: f.getText() ?? '', multiline: f.isMultiline(), maxLength: f.getMaxLength() });
    } else if (f instanceof PDFCheckBox) {
      out.push({ ...base, type: 'checkbox', value: f.isChecked() });
    } else if (f instanceof PDFRadioGroup) {
      out.push({ ...base, type: 'radio', value: f.getSelected() ?? '', options: f.getOptions() });
    } else if (f instanceof PDFDropdown || f instanceof PDFOptionList) {
      out.push({ ...base, type: 'dropdown', value: f.getSelected()[0] ?? '', options: f.getOptions() });
    }
    // Push buttons and signature fields are not something to type into — skip them.
  }
  return out;
}

/** Read a form: its fields, where they sit on each page, and page previews to fill on. */
export async function scanForm(file: File): Promise<FormScan> {
  const bytes = await readFileAsArrayBuffer(file);
  const doc = await loadPdf(bytes); // throws a clear error for password-protected files
  const xfa = hasXfa(doc);
  indexFormFields(doc);
  const fields = readFields(doc);
  const pageCount = doc.getPageCount();
  if (fields.length === 0) return { status: xfa ? 'xfa' : 'none', fields, widgets: [], pages: [], pageCount };

  const names = new Set(fields.map(f => f.name));
  const types = new Map(fields.map(f => [f.name, f.type]));
  const pdfjsLib = await getPdfJs();
  const js = await pdfjsLib.getDocument({ data: new Uint8Array(bytes.slice(0)) }).promise;
  const widgets: FormWidget[] = [];
  const pages: FormPage[] = [];
  try {
    for (let n = 1; n <= Math.min(js.numPages, MAX_PAGES); n++) {
      const page = await js.getPage(n);
      const vp1 = page.getViewport({ scale: 1 });
      for (const a of await page.getAnnotations({ intent: 'display' }) as Array<Record<string, unknown>>) {
        const field = a.fieldName as string | undefined;
        if (a.subtype !== 'Widget' || !field || !names.has(field) || !a.rect) continue;
        const r = a.rect as number[];
        const [x1, y1] = vp1.convertToViewportPoint(r[0], r[1]);
        const [x2, y2] = vp1.convertToViewportPoint(r[2], r[3]);
        const type = types.get(field)!;
        widgets.push({
          page: n,
          field,
          type,
          x: Math.min(x1, x2) / vp1.width,
          y: Math.min(y1, y2) / vp1.height,
          w: Math.abs(x2 - x1) / vp1.width,
          h: Math.abs(y2 - y1) / vp1.height,
          exportValue: type === 'radio' ? String(a.buttonValue ?? '') : undefined,
        });
      }
      // Draw the page without form-field appearances: the live inputs go on top.
      const vp = page.getViewport({ scale: 1.5 });
      const canvas = document.createElement('canvas');
      canvas.width = Math.floor(vp.width);
      canvas.height = Math.floor(vp.height);
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport: vp, canvas, annotationMode: pdfjsLib.AnnotationMode.ENABLE_FORMS }).promise;
      pages.push({ page: n, url: canvas.toDataURL('image/jpeg', 0.85), width: vp1.width, height: vp1.height });
    }
  } finally {
    void js.cleanup();
  }
  return { status: 'ok', fields, widgets, pages, pageCount };
}

/** Fill the form with `values` (keyed by field name) and return the filled PDF. */
export async function fillForm(file: File, values: Record<string, string | boolean>): Promise<Blob> {
  const doc = await loadPdf(await readFileAsArrayBuffer(file));
  indexFormFields(doc);
  const form = doc.getForm();
  let helvetica: PDFFont | null = null;
  let unicode: PDFFont | null = null;
  let viewerMustDraw = false;

  for (const [name, value] of Object.entries(values)) {
    let field;
    try { field = form.getField(name); } catch { continue; }
    if (field.isReadOnly()) continue;
    try {
      if (field instanceof PDFCheckBox && typeof value === 'boolean') {
        if (value) field.check(); else field.uncheck();
        continue;
      }
      if (field instanceof PDFRadioGroup && typeof value === 'string') {
        if (value) field.select(value); else field.clear();
        continue;
      }
      let text = '';
      if (field instanceof PDFTextField && typeof value === 'string') { field.setText(value || undefined); text = value; }
      else if ((field instanceof PDFDropdown || field instanceof PDFOptionList) && typeof value === 'string') {
        if (value) field.select(value); else field.clear();
        text = value;
      } else continue;

      // Draw the answer with a font that can show it; if none of ours can
      // (e.g. Chinese, Arabic), leave it to the PDF reader to draw.
      if (!needsUnicodeFallback(text)) {
        helvetica ??= await doc.embedFont(StandardFonts.Helvetica);
        field.updateAppearances(helvetica);
      } else if (isRenderable(text)) {
        unicode ??= await embedUnicodeFallback(doc);
        field.updateAppearances(unicode);
      } else {
        viewerMustDraw = true;
      }
    } catch {
      // One bad value (say, longer than the field allows) must not sink the rest.
    }
  }

  if (viewerMustDraw) form.acroForm.dict.set(PDFName.of('NeedAppearances'), doc.context.obj(true));
  const out = await doc.save({ updateFieldAppearances: false });
  return new Blob([out as unknown as BlobPart], { type: 'application/pdf' });
}

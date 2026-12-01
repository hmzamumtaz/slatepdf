'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import { AlertTriangle, Check } from 'lucide-react';
import ToolPage from '@/components/ToolPage';
import { scanForm, fillForm, type FormScan, type FormField, type FormWidget } from '@/lib/fill-form';
import { useT, useToolHref } from '@/i18n/I18nProvider';
import { friendlyError } from '@/lib/errors';

type Values = Record<string, string | boolean>;

/** Inputs laid over one page, exactly where the PDF's own fields are. */
function PageWithFields({ page, widgets, fields, values, setValue }: {
  page: FormScan['pages'][number];
  widgets: FormWidget[];
  fields: Map<string, FormField>;
  values: Values;
  setValue: (name: string, value: string | boolean) => void;
}) {
  const t = useT();
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setScale(el.clientWidth / page.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, [page.width]);

  return (
    <div ref={box} className="relative border border-border rounded-lg overflow-hidden bg-white">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={page.url} alt={t('Page {page}', { page: page.page })} className="block w-full h-auto select-none" draggable={false} />
      {widgets.map((w, i) => {
        const f = fields.get(w.field);
        if (!f) return null;
        const style: React.CSSProperties = {
          left: `${w.x * 100}%`, top: `${w.y * 100}%`, width: `${w.w * 100}%`, height: `${w.h * 100}%`,
        };
        const heightPx = w.h * page.height * scale;
        const common = 'absolute bg-sky-100/60 border border-sky-500/40 rounded-[2px] focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white';
        if (w.type === 'checkbox') {
          const on = values[f.name] === true;
          return (
            <button
              key={i} type="button" style={style} disabled={f.readOnly}
              aria-label={f.label} aria-pressed={on}
              onClick={() => setValue(f.name, !on)}
              className={`${common} flex items-center justify-center`}
            >
              {on && <Check className="text-foreground" style={{ width: heightPx * 0.8, height: heightPx * 0.8 }} strokeWidth={3} />}
            </button>
          );
        }
        if (w.type === 'radio') {
          const on = values[f.name] === w.exportValue;
          return (
            <button
              key={i} type="button" style={style} disabled={f.readOnly}
              aria-label={`${f.label}: ${w.exportValue}`} aria-pressed={on}
              onClick={() => setValue(f.name, on ? '' : (w.exportValue ?? ''))}
              className={`${common} rounded-full flex items-center justify-center`}
            >
              {on && <span className="rounded-full bg-foreground" style={{ width: heightPx * 0.5, height: heightPx * 0.5 }} />}
            </button>
          );
        }
        if (w.type === 'dropdown') {
          return (
            <select
              key={i} style={{ ...style, fontSize: Math.max(8, heightPx * 0.6) }} disabled={f.readOnly} aria-label={f.label}
              value={String(values[f.name] ?? '')}
              onChange={(e) => setValue(f.name, e.target.value)}
              className={`${common} px-1 py-0`}
            >
              <option value="" />
              {(f.options ?? []).map(o => <option key={o} value={o}>{o}</option>)}
            </select>
          );
        }
        const Tag = f.multiline ? 'textarea' : 'input';
        return (
          <Tag
            key={i} style={{ ...style, fontSize: Math.max(8, Math.min(heightPx * 0.65, 16 * scale)) }}
            disabled={f.readOnly} aria-label={f.label} maxLength={f.maxLength}
            value={String(values[f.name] ?? '')}
            onChange={(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setValue(f.name, e.target.value)}
            className={`${common} px-1 py-0 leading-tight resize-none text-foreground`}
          />
        );
      })}
    </div>
  );
}

export default function FillPdfFormTool() {
  const t = useT();
  const toolHref = useToolHref();
  const [scan, setScan] = useState<FormScan | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [values, setValues] = useState<Values>({});
  const [selectedPage, setSelectedPage] = useState(1);

  const handleFilesSelected = useCallback(async (files: File[]) => {
    if (!files[0]) return;
    setScan(null);
    setLoadError(null);
    setSelectedPage(1);
    try {
      const found = await scanForm(files[0]);
      setScan(found);
      const initial: Values = {};
      for (const f of found.fields) initial[f.name] = f.value;
      setValues(initial);
    } catch (err) {
      setLoadError(friendlyError(err));
    }
  }, []);

  const setValue = (name: string, value: string | boolean) => setValues(prev => ({ ...prev, [name]: value }));
  const fieldMap = new Map((scan?.fields ?? []).map(f => [f.name, f]));
  const page = scan?.pages.find(p => p.page === selectedPage) ?? scan?.pages[0];

  const notice = (title: string, body: string, actions?: React.ReactNode) => (
    <div className="p-4 rounded-xl border-2 border-amber-300 bg-amber-50" role="alert">
      <p className="flex items-center gap-2 text-sm font-semibold text-amber-900">
        <AlertTriangle className="w-4 h-4 shrink-0" /> {title}
      </p>
      <p className="mt-1.5 text-xs leading-relaxed text-amber-900/90">{body}</p>
      {actions && <div className="mt-3 flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
  const linkBtn = (href: string, label: string) => (
    <a href={href} className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-white border border-amber-300 text-amber-900 hover:bg-amber-100">{label}</a>
  );

  return (
    <ToolPage
      slug="fill-pdf-form"
      accept=".pdf"
      processLabel={t('Save Filled PDF')}
      onFilesSelected={handleFilesSelected}
      workspace={scan?.status === 'ok' && page ? (
        <div>
          <p className="text-sm font-medium text-foreground mb-2">{t('Type straight into the fields on the page.')}</p>
          {scan.pages.length > 1 && (
            <div className="flex flex-wrap items-center gap-1.5 mb-2">
              <span className="text-xs text-muted-foreground mr-1">{t('Page')}</span>
              {scan.pages.map(p => (
                <button
                  key={p.page} type="button" onClick={() => setSelectedPage(p.page)}
                  className={`px-2 py-1 rounded-md text-xs font-medium border ${selectedPage === p.page ? 'bg-primary text-white border-primary' : 'border-border text-foreground hover:bg-gray-50'}`}
                >
                  {p.page}
                </button>
              ))}
            </div>
          )}
          <PageWithFields
            page={page}
            widgets={scan.widgets.filter(w => w.page === page.page)}
            fields={fieldMap}
            values={values}
            setValue={setValue}
          />
          {scan.pageCount > scan.pages.length && (
            <p className="text-xs text-muted-foreground mt-2">{t('Only the first 20 pages are shown.')}</p>
          )}
        </div>
      ) : null}
      options={
        <div className="space-y-4">
          {!scan && !loadError && (
            <p className="text-xs text-muted-foreground">{t('Choose a PDF with fillable form fields to see them here.')}</p>
          )}
          {loadError && notice(t('This PDF could not be opened'), t(loadError))}
          {scan?.status === 'none' && notice(
            t('No fillable fields in this PDF'),
            t('This PDF has no form fields to type into — it is a flat document, such as a scan or a form saved from Word. Some PDF readers guess where the blanks are, but there are no real fields in the file. You can add fields first, or type text straight onto the page.'),
            <>
              {linkBtn(toolHref('create-fillable-pdf'), t('Add fields with Create Fillable PDF'))}
              {linkBtn(toolHref('edit-pdf'), t('Type on the page with Edit PDF'))}
            </>,
          )}
          {scan?.status === 'xfa' && notice(
            t('This is an XFA form'),
            t('Its fields are built with Adobe XFA (LiveCycle) technology, which only Adobe Acrobat and Adobe Reader can fill. Open it in Adobe Reader, or ask the sender for a standard PDF form.'),
          )}
          {scan?.status === 'ok' && (
            <>
              <p className="flex items-center gap-2 text-sm font-medium text-green-700">
                <Check className="w-4 h-4" /> {scan.fields.length === 1 ? t('{count} fillable field found', { count: 1 }) : t('{count} fillable fields found', { count: scan.fields.length })}
              </p>
              {scan.fields.map(f => (
                <div key={f.name}>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    {f.label}{f.required ? ' *' : ''}
                  </label>
                  {f.type === 'checkbox' ? (
                    <label className="flex items-center gap-2 text-sm text-foreground cursor-pointer">
                      <input
                        type="checkbox" disabled={f.readOnly}
                        checked={values[f.name] === true}
                        onChange={(e) => setValue(f.name, e.target.checked)}
                        className="w-4 h-4 accent-black"
                      />
                      {t('Checked')}
                    </label>
                  ) : f.type === 'dropdown' || f.type === 'radio' ? (
                    <select
                      disabled={f.readOnly}
                      value={String(values[f.name] ?? '')}
                      onChange={(e) => setValue(f.name, e.target.value)}
                      className="w-full px-4 py-2.5 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary bg-white"
                    >
                      <option value="">{t('Choose…')}</option>
                      {(f.options ?? []).map(o => <option key={o} value={o}>{o}</option>)}
                    </select>
                  ) : (
                    <input
                      type="text" disabled={f.readOnly} maxLength={f.maxLength}
                      value={String(values[f.name] ?? '')}
                      onChange={(e) => setValue(f.name, e.target.value)}
                      className="w-full px-4 py-2.5 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    />
                  )}
                </div>
              ))}
              <p className="text-xs text-muted-foreground">{t('The filled values are saved into the PDF. Use Flatten PDF afterwards if the answers should no longer be editable.')}</p>
            </>
          )}
        </div>
      }
      onProcess={async (files) => {
        if (scan?.status !== 'ok') throw new Error(t('This PDF has no fillable fields to fill.'));
        return fillForm(files[0], values);
      }}
    />
  );
}

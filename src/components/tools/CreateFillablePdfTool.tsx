'use client';

import { useState, useCallback } from 'react';
import ToolPage from '@/components/ToolPage';
import { renderPdfPreviews, getPdfPageCount, createFillablePdf, type PagePreview, type FillableFieldSpec, type FillableFieldType } from '@/lib/pdf-engine';
import { useT } from '@/i18n/I18nProvider';

/** Default field size in PDF points, by type. Radio width grows with its options. */
const FIELD_SIZE: Record<FillableFieldType, { width: number; height: number }> = {
  text: { width: 180, height: 20 },
  checkbox: { width: 18, height: 18 },
  dropdown: { width: 180, height: 22 },
  radio: { width: 16, height: 16 },
};

const FIELD_TYPES: FillableFieldType[] = ['text', 'checkbox', 'dropdown', 'radio'];

interface PlacedField {
  id: number;
  page: number;
  type: FillableFieldType;
  name: string;
  /** Position in PDF points, origin at the bottom-left of the page. */
  x: number;
  y: number;
  width: number;
  height: number;
  options?: string[];
}

/** Add real form fields to a PDF by clicking where each one goes. */
export default function CreateFillablePdfTool() {
  const t = useT();
  const [previews, setPreviews] = useState<PagePreview[] | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [renderFailed, setRenderFailed] = useState(false);
  const [selectedPage, setSelectedPage] = useState(1);
  const [fieldType, setFieldType] = useState<FillableFieldType>('text');
  const [fieldName, setFieldName] = useState('');
  const [fieldOptions, setFieldOptions] = useState('Option 1, Option 2');
  const [fields, setFields] = useState<PlacedField[]>([]);
  const [nextId, setNextId] = useState(1);

  const handleFilesSelected = useCallback(async (files: File[]) => {
    if (!files[0]) return;
    setFields([]);
    setNextId(1);
    setSelectedPage(1);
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

  const currentPreview = previews?.find(p => p.page === selectedPage) ?? previews?.[0] ?? null;
  const typeLabel: Record<FillableFieldType, string> = {
    text: t('Text field'),
    checkbox: t('Checkbox'),
    dropdown: t('Dropdown'),
    radio: t('Radio button'),
  };

  const handlePreviewClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!currentPreview) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const xPt = ((e.clientX - rect.left) / rect.width) * currentPreview.pointWidth;
    const yFromTopPt = ((e.clientY - rect.top) / rect.height) * currentPreview.pointHeight;
    const size = FIELD_SIZE[fieldType];
    const options = fieldType === 'dropdown' || fieldType === 'radio'
      ? fieldOptions.split(',').map(o => o.trim()).filter(Boolean)
      : undefined;
    if ((fieldType === 'dropdown' || fieldType === 'radio') && (!options || options.length === 0)) return;
    const width = fieldType === 'radio' && options ? options.length * (size.width + 6) - 6 : size.width;
    const placed: PlacedField = {
      id: nextId,
      page: currentPreview.page,
      type: fieldType,
      name: fieldName.trim() || `Field ${nextId}`,
      x: Math.max(0, Math.min(currentPreview.pointWidth - width, xPt - width / 2)),
      y: Math.max(0, Math.min(currentPreview.pointHeight - size.height, currentPreview.pointHeight - yFromTopPt - size.height / 2)),
      width,
      height: size.height,
      options,
    };
    setFields(prev => [...prev, placed]);
    setNextId(id => id + 1);
    setFieldName('');
  };

  return (
    <ToolPage
      slug="create-fillable-pdf"
      accept=".pdf"
      multiple={false}
      processLabel={t('Create Fillable PDF')}
      onFilesSelected={handleFilesSelected}
      options={
        <div className="space-y-4">
          <p className="text-xs text-muted-foreground">{t('The output is a standard PDF form that opens in any reader.')}</p>
          {renderFailed && (
            <p className="text-xs text-muted-foreground">{t('Could not render a preview of this PDF.')}</p>
          )}
          {currentPreview && (
            <>
              <div>
                <p className="text-sm font-medium text-foreground mb-2">{t('Click on the page to place a field.')}</p>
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
                  className="relative border border-border rounded-lg overflow-hidden bg-white cursor-crosshair"
                  onClick={handlePreviewClick}
                >
                  <img src={currentPreview.url} alt={t('Page {page}', { page: currentPreview.page })} className="block w-full h-auto" />
                  {fields.filter(f => f.page === currentPreview.page).map(f => (
                    <div
                      key={f.id}
                      className="absolute border-2 border-amber-600 bg-amber-500/25 rounded-[2px] flex items-center px-1 overflow-hidden pointer-events-none"
                      style={{
                        left: `${(f.x / currentPreview.pointWidth) * 100}%`,
                        top: `${((currentPreview.pointHeight - f.y - f.height) / currentPreview.pointHeight) * 100}%`,
                        width: `${(f.width / currentPreview.pointWidth) * 100}%`,
                        height: `${(f.height / currentPreview.pointHeight) * 100}%`,
                      }}
                    >
                      <span className="text-[9px] leading-none font-medium text-amber-900 truncate">{f.name}</span>
                    </div>
                  ))}
                </div>
                {pageCount > (previews?.length ?? 0) && (
                  <p className="text-xs text-muted-foreground mt-2">{t('Only the first 20 pages are shown.')}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">{t('Field type')}</label>
                <div className="grid grid-cols-2 gap-1.5">
                  {FIELD_TYPES.map(type => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setFieldType(type)}
                      className={`px-2 py-2 rounded-lg text-xs font-medium border ${fieldType === type ? 'bg-primary text-white border-primary' : 'border-border text-foreground hover:bg-gray-50'}`}
                    >
                      {typeLabel[type]}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">{t('Field name')}</label>
                <input
                  type="text"
                  value={fieldName}
                  onChange={(e) => setFieldName(e.target.value)}
                  className="w-full px-4 py-2.5 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>
              {(fieldType === 'dropdown' || fieldType === 'radio') && (
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">{t('Options, separated by commas')}</label>
                  <input
                    type="text"
                    value={fieldOptions}
                    onChange={(e) => setFieldOptions(e.target.value)}
                    className="w-full px-4 py-2.5 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>
              )}
              <div>
                <p className="text-sm font-medium text-foreground mb-2">{t('Placed fields')}</p>
                {fields.length === 0 ? (
                  <p className="text-xs text-muted-foreground">{t('No fields placed yet — click on the page above to add one.')}</p>
                ) : (
                  <ul className="space-y-1.5">
                    {fields.map(f => (
                      <li key={f.id} className="flex items-center justify-between gap-2 text-xs">
                        <span className="min-w-0 truncate text-foreground">
                          {f.name} · {typeLabel[f.type]} · {t('Page {page}', { page: f.page })}
                        </span>
                        <button
                          type="button"
                          onClick={() => setFields(prev => prev.filter(x => x.id !== f.id))}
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
        if (fields.length === 0) throw new Error(t('Place at least one field first.'));
        const specs: FillableFieldSpec[] = fields.map(f => ({
          page: f.page,
          type: f.type,
          name: f.name,
          x: f.x,
          y: f.y,
          width: f.width,
          height: f.height,
          options: f.options,
        }));
        return createFillablePdf(files[0], specs);
      }}
    />
  );
}

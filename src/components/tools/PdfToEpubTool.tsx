'use client';

import { useState } from 'react';
import ToolPage from '@/components/ToolPage';
import { pdfToEpub } from '@/lib/pdf-engine';
import { useT } from '@/i18n/I18nProvider';

export default function PdfToEpubTool() {
  const t = useT();
  const [text, setText] = useState('');
  const [showPreview, setShowPreview] = useState(false);

  return (
    <ToolPage
      slug="pdf-to-epub"
      accept=".pdf"
      processLabel={t('Convert to EPUB')}
      options={
        <div className="space-y-4">
          <p className="text-xs text-muted-foreground">{t('The PDF text becomes a reflowable EPUB ebook, one chapter per PDF page. Scanned pages with no text become page images instead.')}</p>
        </div>
      }
      onProcess={async (files) => {
        const result = await pdfToEpub(files[0]);
        setText(result.previewText);
        setShowPreview(true);
        return result.blob;
      }}
    >
      {showPreview && text && (
        <div className="mt-4 p-4 bg-gray-50 rounded-xl border border-border max-h-80 overflow-y-auto">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-semibold text-foreground">{t('Preview')}</h3>
            <button
              onClick={() => { navigator.clipboard.writeText(text); }}
              className="text-xs text-primary hover:text-primary-hover font-medium"
            >
              {t('Copy to clipboard')}
            </button>
          </div>
          <pre className="text-xs text-muted-foreground whitespace-pre-wrap font-mono leading-relaxed">
            {text.substring(0, 3000)}
            {text.length > 3000 && `\n\n${t('... (truncated for preview)')}`}
          </pre>
        </div>
      )}
    </ToolPage>
  );
}

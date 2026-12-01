'use client';

import ToolPage from '@/components/ToolPage';
import { invertPdf } from '@/lib/pdf-engine';
import { useT } from '@/i18n/I18nProvider';

/** Invert every page's colours, page by page. */
export default function InvertPdfTool() {
  const t = useT();

  return (
    <ToolPage
      slug="invert-pdf"
      accept=".pdf"
      processLabel={t('Invert Colours')}
      options={
        <p className="text-xs text-muted-foreground">{t('Pages are rebuilt as inverted images, so text is no longer selectable in the output.')}</p>
      }
      onProcess={async (files) => invertPdf(files[0])}
    />
  );
}

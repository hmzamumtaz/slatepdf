import type { Metadata } from 'next';
import ToolPageSEO from '@/components/ToolPageSEO';
import { generateToolMetadata, getToolFaqs } from '@/lib/tool-seo';
import { generateToolPageSchema, generateFAQSchema } from '@/lib/schema';
import { getToolBySlug } from '@/lib/tools-data';
import PdfToEpubTool from '@/components/tools/PdfToEpubTool';

export async function generateMetadata(): Promise<Metadata> {
  return generateToolMetadata('pdf-to-epub');
}

export default function PdfToEpubPage() {
  const tool = getToolBySlug('pdf-to-epub');
  const faqs = getToolFaqs('pdf-to-epub');

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(generateToolPageSchema({ name: tool!.name, description: tool!.description, slug: 'pdf-to-epub', category: tool!.category })) }} />
      {faqs.length > 0 && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(generateFAQSchema(faqs)) }} />}
      <PdfToEpubTool />
      <ToolPageSEO slug="pdf-to-epub" />
    </>
  );
}

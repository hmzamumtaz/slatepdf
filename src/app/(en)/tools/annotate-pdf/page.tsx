import type { Metadata } from 'next';
import ToolPageSEO from '@/components/ToolPageSEO';
import { generateToolMetadata, getToolFaqs } from '@/lib/tool-seo';
import { generateToolPageSchema, generateFAQSchema } from '@/lib/schema';
import { getToolBySlug } from '@/lib/tools-data';
import AnnotatePdfTool from '@/components/tools/AnnotatePdfTool';

export async function generateMetadata(): Promise<Metadata> {
  return generateToolMetadata('annotate-pdf');
}

export default function AnnotatePdfToolPage() {
  const tool = getToolBySlug('annotate-pdf');
  const faqs = getToolFaqs('annotate-pdf');

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(generateToolPageSchema({ name: tool!.name, description: tool!.description, slug: 'annotate-pdf', category: tool!.category })) }} />
      {faqs.length > 0 && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(generateFAQSchema(faqs)) }} />}
      <AnnotatePdfTool />
      <ToolPageSEO slug="annotate-pdf" />
    </>
  );
}

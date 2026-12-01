import type { Metadata } from 'next';
import ToolPageSEO from '@/components/ToolPageSEO';
import { generateToolMetadata, getToolFaqs } from '@/lib/tool-seo';
import { generateToolPageSchema, generateFAQSchema } from '@/lib/schema';
import { getToolBySlug } from '@/lib/tools-data';
import CreateFillablePdfTool from '@/components/tools/CreateFillablePdfTool';

export async function generateMetadata(): Promise<Metadata> {
  return generateToolMetadata('create-fillable-pdf');
}

export default function CreateFillablePdfToolPage() {
  const tool = getToolBySlug('create-fillable-pdf');
  const faqs = getToolFaqs('create-fillable-pdf');

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(generateToolPageSchema({ name: tool!.name, description: tool!.description, slug: 'create-fillable-pdf', category: tool!.category })) }} />
      {faqs.length > 0 && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(generateFAQSchema(faqs)) }} />}
      <CreateFillablePdfTool />
      <ToolPageSEO slug="create-fillable-pdf" />
    </>
  );
}

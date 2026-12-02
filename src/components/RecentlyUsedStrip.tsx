'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { toolIcon } from '@/components/tool-icons';
import { getToolBySlug } from '@/lib/tools-data';
import { readRecentTools } from '@/lib/recent-tools';
import { useT, useToolHref } from '@/i18n/I18nProvider';

/**
 * The tools this visitor actually used (localStorage, this device only),
 * as a strip on the homepage — so a returning visitor is one click from
 * their last job instead of searching again. Renders nothing until the
 * browser has read storage (first paint matches the server HTML).
 */
export default function RecentlyUsedStrip() {
  const t = useT();
  const toolHref = useToolHref();
  const [slugs, setSlugs] = useState<string[] | null>(null);

  useEffect(() => {
    setSlugs(readRecentTools());
  }, []);

  if (!slugs || slugs.length === 0) return null;
  const tools = slugs
    .map(getToolBySlug)
    .filter((tool): tool is NonNullable<typeof tool> => !!tool);
  if (tools.length === 0) return null;

  return (
    <div className="text-left">
      <p className="text-sm font-semibold text-foreground mb-3">{t('Recently used')}</p>
      <div className="flex flex-wrap gap-2">
        {tools.map((tool) => {
          const IconComp = toolIcon(tool.icon);
          return (
            <Link
              key={tool.slug}
              href={toolHref(tool.slug)}
              className="inline-flex items-center gap-2 px-3 py-2 bg-white border border-border rounded-full text-sm font-medium text-foreground hover:border-foreground/25 transition-colors"
            >
              <span
                className="w-6 h-6 rounded-md flex items-center justify-center shrink-0"
                style={{ backgroundColor: `${tool.color}14` }}
              >
                <IconComp className="w-3.5 h-3.5" style={{ color: tool.color }} />
              </span>
              {t(tool.name)}
            </Link>
          );
        })}
      </div>
    </div>
  );
}

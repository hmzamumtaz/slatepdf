import type { MetadataRoute } from 'next';
import { tools, type ToolInfo } from '@/lib/tools-data';
import { posts } from '@/lib/blog';
import { SITE_URL } from '@/lib/site';
import { LOCALES } from '@/i18n/config';
import { languageAlternates } from '@/i18n/alternates';
import { hrefFor, type PageKey } from '@/i18n/paths';

/**
 * Comprehensive sitemap for all pages.
 *
 * lastmod policy (2026-12-19 audit, medium 5): every date below is a
 * real change date from data or from a noted site change, never the
 * build date. changeFrequency and priority are deliberately omitted:
 * Google ignores both, and emitting them only adds noise.
 *
 * Guide dates come from each post's own published and updated fields.
 * Many posts still share an updated date because they really were bulk
 * edited on that day; the fix going forward is editorial, not code:
 * set updated only when that article's content changes, one article at
 * a time, and never bulk-fill it. The reviewed date is not used here,
 * because re-testing steps does not always change the page.
 *
 * Tool dates come from the optional updated field in tools-data. Until
 * a tool sets it, the fallback is the last site-wide tool change noted
 * below. Set updated on a tool when its page really changes.
 */
export const dynamic = 'force-static';

// Last real change to the /tools hub and the no-upload proof page:
// the 2026-11-25 redesign restyled both (de-indigoed links, ToolGrid).
const HUB_DATE = new Date('2026-11-25');
// Last real change to every tool page, in every language: the 2026-11-25
// site-wide redesign (new headers, trust chips on every tool page) and
// the Edit PDF annotate set (shapes, whiteout, freehand, undo).
// When the localised tool H1 fix ships, that changes every localised
// tool page: give those URLs that deploy date instead of this one.
const TOOL_DATE = new Date('2026-11-30');
// Translated home and hub pages first published.
const I18N_DATE = new Date('2026-10-12');
// Homepage redesigned 2026-11-25 (search-first hero, category tabs,
// trust chips) and the hero redone the same day.
const HOME_DATE = new Date('2026-11-25');
// About rewritten, /pricing and /contact added in the 2026-12-19 batch.
const ENTITY_DATE = new Date('2026-12-19');

/** A post's newest real content date: publication or content update. */
function postDate(post: (typeof posts)[number]): Date {
  return new Date([post.published, post.updated].filter((d): d is string => !!d).sort().at(-1)!);
}

/** A tool page's real change date, in English and every locale. */
function toolDate(tool: ToolInfo): Date {
  return tool.updated ? new Date(tool.updated) : TOOL_DATE;
}

/** The same page in every translated language, each listing all its alternates. */
function translated(page: PageKey, lastModified = I18N_DATE): MetadataRoute.Sitemap {
  const languages = languageAlternates(page);
  return LOCALES.map(locale => ({
    url: `${SITE_URL}${hrefFor(locale, page)}`,
    lastModified,
    alternates: { languages },
  }));
}

function staticSitemap(): MetadataRoute.Sitemap {
  const newestGuide = posts.reduce<Date | undefined>((newest, post) => {
    const date = postDate(post);
    return !newest || date > newest ? date : newest;
  }, undefined);
  return [
    {
      url: SITE_URL,
      lastModified: HOME_DATE,
      alternates: { languages: languageAlternates({ kind: 'home' }) },
    },
    {
      url: `${SITE_URL}/blog`,
      lastModified: newestGuide,
    },
    {
      url: `${SITE_URL}/tools`,
      lastModified: HUB_DATE,
      alternates: { languages: languageAlternates({ kind: 'hub' }) },
    },
    { url: `${SITE_URL}/about`, lastModified: ENTITY_DATE },
    { url: `${SITE_URL}/pricing`, lastModified: ENTITY_DATE },
    { url: `${SITE_URL}/contact`, lastModified: ENTITY_DATE },
    { url: `${SITE_URL}/verify-no-upload`, lastModified: HUB_DATE },
    // No lastModified for the legal and embed pages: there is no
    // recorded real change date for them, and an invented one is
    // worse than none. Add a date here when one of them is edited.
    { url: `${SITE_URL}/privacy` },
    { url: `${SITE_URL}/terms` },
    { url: `${SITE_URL}/embed` },
  ];
}

function toolsSitemap(): MetadataRoute.Sitemap {
  return tools.map((tool) => ({
    url: `${SITE_URL}/tools/${tool.slug}`,
    lastModified: toolDate(tool),
    alternates: { languages: languageAlternates({ kind: 'tool', slug: tool.slug }) },
  }));
}

function guidesSitemap(): MetadataRoute.Sitemap {
  return posts.map((post) => ({
    url: `${SITE_URL}/blog/${post.slug}`,
    lastModified: postDate(post),
  }));
}

function localesSitemap(): MetadataRoute.Sitemap {
  return [
    ...translated({ kind: 'home' }),
    ...translated({ kind: 'hub' }),
    ...tools.flatMap(tool => translated({ kind: 'tool', slug: tool.slug }, toolDate(tool))),
  ];
}

const SECTIONS: Record<string, () => MetadataRoute.Sitemap> = {
  static: staticSitemap,
  tools: toolsSitemap,
  guides: guidesSitemap,
  locales: localesSitemap,
};

export async function generateSitemaps() {
  return Object.keys(SECTIONS).map(id => ({ id }));
}

/**
 * Newest lastmod inside one section, for the sitemap index. The index
 * used to carry no dates at all, so crawlers had no signal for which
 * section changed. Returns undefined for an unknown section.
 */
export function sitemapSectionLastModified(id: string): Date | undefined {
  const build = SECTIONS[id];
  if (!build) return undefined;
  return build().reduce<Date | undefined>((newest, entry) => {
    if (!entry.lastModified) return newest;
    const date = new Date(entry.lastModified);
    return !newest || date > newest ? date : newest;
  }, undefined);
}

export default async function sitemap({ id }: { id: Promise<string> }): Promise<MetadataRoute.Sitemap> {
  const build = SECTIONS[await id];
  return build ? build() : [];
}

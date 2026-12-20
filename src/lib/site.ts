/**
 * Single source of truth for the brand. Changing the name here changes it in
 * the header, the footer, page metadata, the document properties written into
 * every export, and the filename of every download.
 */
export const SITE_NAME = 'SlatePDF';

/** Used where a filename or identifier can't contain a space. */
export const SITE_SLUG = 'SlatePDF';

export const SITE_TAGLINE = 'Free PDF Tools That Run in Your Browser';

export const SITE_DESCRIPTION =
  'Merge, split, compress, convert, sign and edit PDFs right in your browser. No uploads, no sign-up, no file size limits.';

/**
 * The one standard entity description, used word for word in schema, on the
 * About and Pricing pages and in llms.txt, so answer engines resolve
 * SlatePDF at slatepdf.space to a single entity. It states the Translate PDF
 * exception rather than claiming no tool ever contacts a service.
 */
export const SITE_STANDARD_DESCRIPTION =
  'SlatePDF is a free web toolkit of 60 PDF tools at slatepdf.space. Most tools run entirely in your browser, with no account and no watermark. Translate PDF is the exception: it sends extracted text to an online translation service.';

/** Absolute origin, used for canonical URLs, Open Graph and the sitemap. */
export const SITE_URL = 'https://slatepdf.space';

/**
 * Page title for metadata. Appends " | SlatePDF" only when the result still
 * fits in ~60 characters; longer titles go out bare so Google shows the
 * keyword instead of truncating or rewriting the title.
 */
export function pageTitle(title: string): string | { absolute: string } {
  return `${title} | ${SITE_NAME}`.length <= 60 ? title : { absolute: title };
}

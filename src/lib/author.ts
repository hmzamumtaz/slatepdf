import { SITE_URL } from './site';
import type { Author, BlogPost } from './blog/types';

/**
 * Site-wide default author. Every article is published under a named,
 * human byline — a core E-E-A-T (Trustworthiness + Expertise) signal.
 * Individual posts can override via their `author` field.
 */
/** Stable @id for the author Person node, shared by every page that emits it. */
export const PERSON_ID = `${SITE_URL}/about#hamza-m`;

export const SITE_AUTHOR: Author = {
  name: 'Hamza M.',
  role: 'PDF Workflow Editor',
  bio: 'Hamza has spent a decade working with print and digital documents, from prepress production to everyday PDF cleanup, and now writes practical, tested guides for SlatePDF.',
  url: `${SITE_URL}/about`,
  // Verifiable public profile for the same person. No other profiles are
  // listed until they can be checked the same way.
  sameAs: ['https://www.linkedin.com/in/m-hamza-mumtaz'],
};

/** Contact email for the site / author (shown on the About page). */
export const SITE_EMAIL = 'hmza.mumtaz1@gmail.com';

/** Resolve the effective author for a post (post-level override wins). */
export function postAuthor(post: BlogPost): Author {
  return post.author ?? SITE_AUTHOR;
}

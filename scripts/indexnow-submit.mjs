#!/usr/bin/env node
/**
 * IndexNow submitter for SlatePDF.
 *
 * Called by .github/workflows/indexnow.yml on every push to main. It works out
 * which public URLs changed in the push and POSTs exactly those to Bing and
 * Yandex IndexNow, so search engines re-crawl new or edited pages without a
 * manual push. It never submits the whole sitemap.
 *
 * How "changed" is decided (the repo's content model makes a plain file->URL
 * map impossible: guides and tool metadata live in data files, not one file
 * per page):
 *
 * 1. Direct file -> URL map. A changed page file maps to its URL:
 *    - src/app/(en)/tools/<slug>/...        -> /tools/<slug>
 *    - src/app/(en)/tools/page.tsx          -> /tools (hub)
 *    - src/app/(en)/page.tsx                -> / (homepage)
 *    - src/app/(en)/blog/page.tsx           -> /blog
 *    - src/app/(en)/about|embed|privacy|terms|verify-no-upload/...
 *                                            -> /about, /embed, ...
 *    Route templates (src/app/(en)/blog/[slug], src/app/[lang]/...) touch
 *    every page, so they map to nothing rather than guessing. Shared code,
 *    components, config and the workflow itself also submit nothing.
 *    Only English URLs are submitted; locale variants are translations of
 *    the same page and the English URL is the canonical signal.
 *
 * 2. Data files, compared entry by entry. Guide content lives in
 *    src/lib/blog/posts/*.ts (arrays of post objects) and tool metadata in
 *    src/lib/tools-data.ts (one object per tool). When one of those files
 *    changes, the script splits the old and new versions into entries at
 *    each `slug: '...'` field, hashes each entry, and submits only the slugs
 *    whose entry changed or is new. (Assumption, checked against the current
 *    files: `slug: '...'` appears once per entry and never inside post body
 *    text. If a changed data file yields no slugs at all, the parse is
 *    treated as failed: guides fall back to the live sitemap's lastmod
 *    window below, tools submit nothing and warn.)
 *
 * 3. Guides fallback. If the posts parse fails, the script fetches the live
 *    guides sitemap (https://slatepdf.space/sitemap/guides.xml) and submits
 *    guides whose lastmod is within the last 3 days. The sitemap dates a
 *    guide by the newest of its published/updated/reviewed dates, so this
 *    catches recently edited guides.
 *
 * If nothing maps, the script logs "No changed URLs to submit." and exits 0.
 * That is the normal outcome for code-only pushes.
 *
 * Endpoints (both need the same public key; 200/202 = accepted):
 *   https://www.bing.com/indexnow
 *   https://yandex.com/indexnow
 * The key is public by design (it is served at /<key>.txt on the site) and
 * is passed in through the KEY environment variable.
 *
 * Usage: node scripts/indexnow-submit.mjs <before-sha> <head-sha>
 *   before-sha may be empty or all zeros (workflow_dispatch / new branch);
 *   the script then diffs against HEAD~1, and exits 0 if there is no parent.
 *   Set INDEXNOW_DRY_RUN=1 to print the URL list without posting.
 */

import { execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const SITE = process.env.SITE || 'https://slatepdf.space';
const HOST = 'slatepdf.space';
const KEY = process.env.KEY || process.env.INDEXNOW_KEY;
const KEY_LOCATION = `${SITE}/${KEY}.txt`;
const ENDPOINTS = ['https://www.bing.com/indexnow', 'https://yandex.com/indexnow'];
const GUIDES_SITEMAP = `${SITE}/sitemap/guides.xml`;
const LASTMOD_WINDOW_DAYS = 3;
const DRY_RUN = process.env.INDEXNOW_DRY_RUN === '1';

function sh(cmd) {
  return execSync(cmd, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
}

function log(...args) { console.log(...args); }

function resolveBase(before) {
  if (before && !/^0+$/.test(before)) return before;
  try {
    return sh('git rev-parse HEAD~1');
  } catch {
    return null;
  }
}

function changedFiles(base, head) {
  const out = sh(`git diff --name-only ${base} ${head}`);
  return out ? out.split('\n').map((s) => s.trim()).filter(Boolean) : [];
}

function blobAt(ref, path) {
  try {
    return execSync(`git show ${ref}:${path}`, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  } catch {
    return ''; // file did not exist at that ref, so every entry in it is new
  }
}

/**
 * Split data-file text into entries at each `slug: '...'` field.
 * Returns Map<slug, sha256 of the entry text>, or null if no slug found.
 */
function entriesBySlug(content) {
  const re = /slug: '([^']+)'/g;
  const matches = [...content.matchAll(re)];
  if (matches.length === 0) return null;
  const map = new Map();
  for (let i = 0; i < matches.length; i++) {
    const start = matches[i].index;
    const end = i + 1 < matches.length ? matches[i + 1].index : content.length;
    const span = content.slice(start, end);
    map.set(matches[i][1], createHash('sha256').update(span).digest('hex'));
  }
  return map;
}

/** Slugs whose entry changed or is new, or null if the new file parses to nothing. */
function changedSlugs(oldContent, newContent) {
  const oldEntries = entriesBySlug(oldContent);
  const newEntries = entriesBySlug(newContent);
  if (newEntries === null) return null;
  const changed = [];
  for (const [slug, hash] of newEntries) {
    if (oldEntries === null || oldEntries.get(slug) !== hash) changed.push(slug);
  }
  return changed;
}

async function guidesFromSitemap() {
  const res = await fetch(GUIDES_SITEMAP);
  if (!res.ok) throw new Error(`guides sitemap HTTP ${res.status}`);
  const xml = await res.text();
  const since = new Date(Date.now() - LASTMOD_WINDOW_DAYS * 24 * 60 * 60 * 1000);
  const urls = [];
  const re = /<loc>([^<]+)<\/loc>\s*<lastmod>([^<]+)<\/lastmod>/g;
  for (const m of xml.matchAll(re)) {
    if (new Date(m[2]) >= since) urls.push(m[1]);
  }
  return urls;
}

/** Map a changed source file to its public URL, or null when it maps to none. */
function mapPath(file) {
  let m;
  if ((m = file.match(/^src\/app\/\(en\)\/tools\/([^/]+)\//))) return `${SITE}/tools/${m[1]}`;
  if (file === 'src/app/(en)/tools/page.tsx') return `${SITE}/tools`;
  if (file === 'src/app/(en)/page.tsx') return `${SITE}/`;
  if (file === 'src/app/(en)/blog/page.tsx') return `${SITE}/blog`;
  if ((m = file.match(/^src\/app\/\(en\)\/(about|embed|privacy|terms|verify-no-upload)\//))) return `${SITE}/${m[1]}`;
  return null;
}

async function postIndexNow(endpoint, body) {
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify(body),
  });
  return res.status;
}

async function main() {
  if (!KEY) {
    console.error('INDEXNOW_KEY / KEY environment variable is not set.');
    process.exit(1);
  }
  const [beforeArg, headArg] = process.argv.slice(2);
  const base = resolveBase(beforeArg);
  if (!base) {
    log('No base commit to diff against; nothing to submit.');
    return;
  }
  const head = headArg || 'HEAD';
  let files;
  try {
    files = changedFiles(base, head);
  } catch (err) {
    console.error(`Could not diff ${base}..${head}: ${err.message}`);
    process.exit(1);
  }
  log(`Changed files in ${base.slice(0, 7)}..${head.slice(0, 7)}: ${files.length}`);

  const urls = new Set();
  const postsFiles = [];
  let toolsDataChanged = false;
  let skippedTemplates = 0;
  let skippedOther = 0;

  for (const file of files) {
    const url = mapPath(file);
    if (url) { urls.add(url); continue; }
    if (file === 'src/lib/tools-data.ts') { toolsDataChanged = true; continue; }
    if (file.startsWith('src/lib/blog/posts/')) { postsFiles.push(file); continue; }
    if (file.startsWith('src/app/(en)/blog/[slug]/') || file.startsWith('src/app/[lang]/')) { skippedTemplates++; continue; }
    skippedOther++;
  }

  if (toolsDataChanged) {
    const oldContent = blobAt(base, 'src/lib/tools-data.ts');
    const newContent = readFileSync('src/lib/tools-data.ts', 'utf8');
    const changed = changedSlugs(oldContent, newContent);
    if (changed === null) {
      log('WARNING: could not parse src/lib/tools-data.ts for slugs; submitting nothing for it.');
    } else {
      for (const slug of changed) urls.add(`${SITE}/tools/${slug}`);
      log(`tools-data.ts: ${changed.length} tool(s) changed: ${changed.join(', ') || 'none'}`);
    }
  }

  let guidesFallback = false;
  for (const file of postsFiles) {
    const oldContent = blobAt(base, file);
    const newContent = readFileSync(file, 'utf8');
    const changed = changedSlugs(oldContent, newContent);
    if (changed === null) { guidesFallback = true; continue; }
    for (const slug of changed) urls.add(`${SITE}/blog/${slug}`);
    log(`${file}: ${changed.length} guide(s) changed: ${changed.join(', ') || 'none'}`);
  }

  if (guidesFallback) {
    try {
      const fallbackUrls = await guidesFromSitemap();
      for (const url of fallbackUrls) urls.add(url);
      log(`Guides fallback (live sitemap, lastmod within ${LASTMOD_WINDOW_DAYS} days): ${fallbackUrls.length} URL(s).`);
    } catch (err) {
      log(`WARNING: guides fallback failed (${err.message}); submitting nothing for those guides.`);
    }
  }

  log(`Skipped: ${skippedTemplates} route-template file(s), ${skippedOther} other file(s).`);

  if (urls.size === 0) {
    log('No changed URLs to submit.');
    return;
  }

  const urlList = [...urls].sort();
  log(`Submitting ${urlList.length} URL(s):`);
  for (const url of urlList) log(`  ${url}`);

  if (DRY_RUN) {
    log('Dry run: nothing posted.');
    return;
  }

  const body = { host: HOST, key: KEY, keyLocation: KEY_LOCATION, urlList };
  let ok = true;
  for (const endpoint of ENDPOINTS) {
    let status;
    try {
      status = await postIndexNow(endpoint, body);
    } catch (err) {
      console.error(`${endpoint}: request failed: ${err.message}`);
      ok = false;
      continue;
    }
    log(`${endpoint}: HTTP ${status}`);
    if (status !== 200 && status !== 202) ok = false;
  }
  if (!ok) {
    console.error('One or more IndexNow endpoints did not accept the submission (need 200 or 202).');
    process.exit(1);
  }
  log('IndexNow submission accepted by all endpoints.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

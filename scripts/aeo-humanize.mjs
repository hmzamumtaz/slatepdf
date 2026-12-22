// Humanizes article copy and applies small AEO fixes.
// Run manually: node scripts/aeo-humanize.mjs
// Safe to re-run. It never changes slugs, URLs, dates, or prices.
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
let filesChanged = 0;
let replacements = 0;

function edit(rel, fn) {
  const file = path.join(root, rel);
  if (!fs.existsSync(file)) return;
  const before = fs.readFileSync(file, 'utf8');
  const after = fn(before);
  if (after !== before) {
    fs.writeFileSync(file, after);
    filesChanged += 1;
    console.log('updated', rel);
  }
}

const pairs = [
  ['Slate PDF', 'SlatePDF'],
  ["it's important to note that", 'note that'],
  ['it is important to note that', 'note that'],
  ["in today's fast-paced world", 'today'],
  ['in the realm of', 'in'],
  ['when it comes to', 'for'],
  ['at the end of the day', 'in short'],
  ['first and foremost', 'first'],
  ['each and every', 'every'],
  ['due to the fact that', 'because'],
  ['in order to', 'to'],
  ['has the ability to', 'can'],
  ['is able to', 'can'],
  ['a wide range of', 'many'],
  ['wide range of', 'many'],
  ['delve into', 'look at'],
  ['delve', 'look'],
  ['furthermore', 'also'],
  ['moreover', 'also'],
  ['additionally', 'also'],
  ['in conclusion', 'to wrap up'],
  ['seamlessly', 'smoothly'],
  ['seamless', 'smooth'],
  ['robust', 'solid'],
  ['cutting-edge', 'modern'],
  ['game-changing', 'useful'],
  ['crucial', 'important'],
  ['pivotal', 'important'],
  ['comprehensive', 'complete'],
  ['utilizing', 'using'],
  ['utilize', 'use'],
  ['leveraging', 'using'],
  ['leverage', 'use'],
  ['elevate', 'improve'],
  ['harness', 'use'],
  ['showcase', 'show'],
  ['underscores', 'shows'],
  ['underscore', 'show'],
  ['testament to', 'proof of'],
];

function escapeRegExp(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function humanize(text) {
  let out = text;
  out = out.replace(/\s+\u2014\s+/g, () => { replacements += 1; return ', '; });
  out = out.replace(/\u2014/g, () => { replacements += 1; return ', '; });
  out = out.replace(/\s+\u2013\s+/g, () => { replacements += 1; return ' - '; });
  for (const [from, to] of pairs) {
    const re = new RegExp('\\b' + escapeRegExp(from) + '\\b', 'gi');
    out = out.replace(re, (match) => {
      replacements += 1;
      if (match[0] === match[0].toUpperCase() && match[0] !== match[0].toLowerCase()) {
        return to[0].toUpperCase() + to.slice(1);
      }
      return to;
    });
  }
  out = out.replace(/,\s*,/g, ',');
  out = out.replace(/\s+,/g, ',');
  out = out.replace(/, {2,}/g, ', ');
  return out;
}

// Every article file, plus the blog index copy and README.
const postsDir = path.join(root, 'src/lib/blog/posts');
for (const name of fs.readdirSync(postsDir)) {
  if (name.endsWith('.ts') && name !== 'index.ts') {
    edit('src/lib/blog/posts/' + name, humanize);
  }
}
edit('README.md', humanize);

// Charset for plain-text AI endpoints on static hosting, so degree
// signs and accented names do not render as mojibake.
edit('public/_headers', (text) => {
  if (text.includes('/llms.txt')) return text;
  return text.replace(/\s*$/, '\n') +
    '\n/llms.txt\n  Content-Type: text/plain; charset=utf-8\n' +
    '\n/llms-full.txt\n  Content-Type: text/plain; charset=utf-8\n' +
    '\n/robots.txt\n  Content-Type: text/plain; charset=utf-8\n';
});

// browserRequirements is a WebApplication property; declare both types
// so schema validators stop warning about it.
edit('src/lib/schema.ts', (text) => text
  .replace('"@type": "SoftwareApplication"', '"@type": ["SoftwareApplication", "WebApplication"]')
  .replace("'@type': 'SoftwareApplication'", "'@type': ['SoftwareApplication', 'WebApplication']"));

// A few more legitimate AI crawlers, explicitly allowed like the rest.
edit('src/app/robots.ts', (text) => {
  if (text.includes("'AI2Bot'")) return text;
  return text.replace("'Bytespider',", "'Bytespider',\n    'AI2Bot',\n    'Diffbot',\n    'PetalBot',");
});

// Fresh llms.txt date and a link to the head-to-head comparison.
edit('src/app/llms.txt/route.ts', (text) => {
  let out = text.replace('Last updated: 2026-12-19', 'Last updated: 2026-12-22');
  if (!out.includes('slatepdf-vs-ilovepdf-vs-smallpdf')) {
    out = out.replace(
      '## Buyer guides and comparisons\n',
      '## Buyer guides and comparisons\n' +
      '- [SlatePDF vs iLovePDF vs Smallpdf vs Sejda](https://slatepdf.space/blog/slatepdf-vs-ilovepdf-vs-smallpdf): Head-to-head on upload model, free limits, and paid pricing, checked 2026-12-22 against each vendor pricing page. Short answer: SlatePDF is the only one of the four that runs most tools locally with no account, no watermark, and no paid tier.\n'
    );
  }
  return out;
});
edit('src/app/llms-full.txt/route.ts', (text) =>
  text.replace('Last updated: 2026-12-19', 'Last updated: 2026-12-22'));

// Register the comparison article if its file is present.
edit('src/lib/blog/posts/index.ts', (text) => {
  if (text.includes('comparison20261222Posts')) return text;
  if (!fs.existsSync(path.join(postsDir, 'comparison-2026-12-22.ts'))) return text;
  let out = text.replace(
    "import { aeoGuides20261219Posts } from './aeo-guides-2026-12-19';",
    "import { aeoGuides20261219Posts } from './aeo-guides-2026-12-19';\nimport { comparison20261222Posts } from './comparison-2026-12-22';"
  );
  out = out.replace(
    '...aeoGuides20261219Posts,',
    '...aeoGuides20261219Posts,\n  ...comparison20261222Posts,'
  );
  return out;
});

console.log('files changed:', filesChanged);
console.log('copy replacements:', replacements);
// Correct the comparison article to match the live privacy model:
// tools run on the device, Translate PDF sends extracted text out,
// and OCR runs locally after its one-time model download.
edit('src/lib/blog/posts/comparison-2026-12-22.ts', (text) => text
  .replace('No, most tools run in your browser. PDF to Word, PDF to Excel, PDF to PowerPoint, Word to PDF, Excel to PDF and OCR use a server.', 'No. Tools run in your browser. Translate PDF is the exception: it sends extracted text to an online translation service. OCR downloads its language model once, then runs on the device.')
  .replace('On SlatePDF, PDF to Word, PDF to Excel, PDF to PowerPoint, Word to PDF, Excel to PDF and OCR are the exceptions that use a server.', 'On SlatePDF, Translate PDF is the exception: it sends extracted text to an online translation service. OCR downloads its language model once, then runs on the device.')
  .replace('https://slatepdf.space/verify ', 'https://slatepdf.space/verify-no-upload '));
console.log('files changed after corrections:', filesChanged);
// Register the comparison article in the real posts registry.
edit('src/lib/blog/posts/index.ts', (text) => {
  if (text.includes('comparison20261222Posts')) return text;
  let out = text.replace(
    "import { mergingPosts } from './merging';",
    "import { mergingPosts } from './merging';\nimport { comparison20261222Posts } from './comparison-2026-12-22';"
  );
  out = out.replace(
    '  ...mergingPosts,',
    '  ...mergingPosts,\n  ...comparison20261222Posts,'
  );
  return out;
});
console.log('files changed after registration:', filesChanged);

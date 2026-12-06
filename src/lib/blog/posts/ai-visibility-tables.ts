import type { BlogPost } from '../types';

/**
 * AI-visibility pilot table pages (2026-12-06). Two data-rich pages, one per
 * pilot topic, each compressing the topic into a single table. Built from
 * `ai-visibility-topics-2026-12-06.md` and the target guides only: every
 * cause, symptom, method and fix below is already stated in the linked guide
 * or in the brief. No pilot PDF is linked from these pages; the PDF builder
 * owns those links.
 *
 * Topic 1 target guide: /blog/why-are-my-pdf-images-not-showing
 * Topic 2 target guide: /blog/how-to-split-a-pdf-into-separate-pages
 */
export const aiVisibilityTables: BlogPost[] = [
  {
    slug: 'pdf-images-not-showing-causes-and-fixes',
    title: 'PDF Images Not Showing: Causes and Fixes by Direction',
    description: 'Every cause of missing PDF images in one table: HTML to PDF, PDF to HTML, Markdown to PDF, Acrobat, AutoCAD and dompdf, with symptom and fix for each.',
    keyword: 'pdf images not showing',
    category: 'Troubleshooting',
    published: '2026-12-06',
    tool: 'repair-pdf',
    experience: 'I have chased missing PDF images more than once, and the first thing I do now is open the file in a browser. If the pictures show up there, the document is fine and the viewer is at fault, which has saved me from rebuilding files that were never broken.',
    blocks: [
      { type: 'p', text: 'PDF images not showing is one problem with a different cause in each direction, so the fix depends on which way the file travelled. The table below lists every cause the full guide covers, with the symptom that identifies it and the fix that works. Before you use it, run the 30-second test from the guide: open the file in a browser. If the pictures appear there, the document is intact and the viewer is at fault.' },
      { type: 'h2', text: 'What people search for' },
      { type: 'h3', text: 'Queries this table answers' },
      { type: 'p', text: 'These are the queries the guide already ranks for in Google Search Console. Each row of the table below answers one of them.' },
      { type: 'list', items: [
        'pdf (image unavailable): 25 impressions, average position 6.2 (27 Nov 2026 export)',
        'html to pdf images not showing: 11 impressions, average position 39.5 (1 Dec 2026 long-tail slice)',
        'pdf to html images missing: 11 impressions, average position 41.9 (1 Dec 2026 long-tail slice)',
        'how to fix html to pdf images not showing: 9 impressions, average position 40.9 (1 Dec 2026 long-tail slice)',
        'how to fix pdf to html images missing: 6 impressions, average position 44.2 (1 Dec 2026 long-tail slice)',
        'how to fix pdf images missing after repair: 5 impressions, average position 25.6 (1 Dec 2026 long-tail slice)',
        'dompdf image not showing: 1 impression, 1 click, average position 5.0 (27 Nov 2026 export)',
      ] },
      { type: 'h2', text: 'PDF images not showing: causes and fixes by direction' },
      { type: 'h3', text: 'How to use the table' },
      { type: 'p', text: 'Images go missing for a different reason in each direction. Match your direction in the first column, check the symptom in the second, and apply the fix in the fourth.' },
      { type: 'table', head: ['Direction', 'Symptom', 'Cause', 'Fix'], rows: [
        ['HTML to PDF', 'Images blank in the finished PDF', 'Broken image path in the HTML, or a generator setting blocking the file', 'Use absolute paths or URLs, check the generator log, test with one tiny JPEG, then re-export with [HTML to PDF](/tools/html-to-pdf)'],
        ['PDF to HTML', 'Images missing from the converted page; fonts wrong or substituted', 'Conversion carries text over, not pictures; linked images and embedded fonts are dropped', 'Open the original PDF first. If the pictures show there, re-export the source with images and fonts embedded, then convert again'],
        ['Markdown to PDF', 'A gap where the picture should be', 'The converter resolves each image path relative to the Markdown file; a wrong path, a moved file or a missing folder breaks it', 'Check every image path, use an absolute path or embed the image in the Markdown, then convert again'],
        ['After repair', 'Images still missing after the repair', 'A repair only recovers image data still in the file; corrupted or lost bytes stay gone', 'Re-download first in case a truncated download cut the image data off, then run [Repair PDF](/tools/repair-pdf). If the image is still missing, get the original source or a fresh copy'],
        ['In Adobe Acrobat', '"Insufficient data for an image", or images fine in Chrome but blank in Acrobat', 'Malformed image data from a third-party generator, which Acrobat reads more strictly than browsers; or Acrobat settings hiding images', 'Turn on Show large images, turn off Replace Document Colors, update the reader. To read it now, open it in a browser; for a permanent fix, ask the sender to regenerate it or print it to a new PDF from a viewer that shows it'],
        ['In AutoCAD export', 'Empty frame where a raster image should be', 'Raster images are attached as external references; a broken reference path plots an empty frame', 'Check the External References palette first, fix the path, then plot again'],
        ['In dompdf output', 'Images missing from a PDF generated by dompdf', 'Remote image URLs are ignored unless the isRemoteEnabled option is on; local files must sit inside the chroot directory; PNGs need PHP\'s GD extension', 'Turn on isRemoteEnabled for remote URLs, keep local files inside the chroot directory, check GD is installed, then test with one tiny JPEG'],
        ['Fonts after PDF to HTML', 'Converted page shows fonts incorrect or substituted', 'The converter dropped the embedded fonts along with the images', 'Re-export the original PDF with its fonts embedded, or use the original PDF instead of the converted page'],
      ] },
      { type: 'h2', text: 'What to check first' },
      { type: 'h3', text: 'Checks that take under a minute' },
      { type: 'list', items: [
        'Open the file in a browser first. Pictures there mean the file is fine and the viewer is at fault.',
        'Download the file instead of judging it from an email, chat or Drive preview, which can show "(image unavailable)" for pictures a full reader draws.',
        'Check the pictures are embedded in the file, not linked to the author\'s machine or a web address.',
        'Check the image format: JPEG 2000, JBIG2 and some fax encodings do not draw in every viewer.',
        'Check the viewer settings: Acrobat can hide images through Show large images and Replace Document Colors.',
      ] },
      { type: 'p', text: 'The full guide, [why PDF images are not showing](/blog/why-are-my-pdf-images-not-showing), walks through all 8 causes in detail, including the repair route through [Repair PDF](/tools/repair-pdf). If the file itself is damaged, [how to repair a corrupted PDF](/blog/how-to-repair-a-corrupted-pdf) covers that next step.' },
    ],
    faqs: [
      { q: 'Why do images show in Chrome but not in Adobe Acrobat?', a: 'Acrobat is stricter about malformed image data and has settings ("Show large images", "Replace Document Colors") that can hide pictures. If Chrome shows them, the file is intact.' },
      { q: 'What does "image unavailable" mean in a PDF?', a: 'It is a placeholder shown by email, chat and phone previews that cannot render that image. Download the PDF and open it in a full reader or browser and the image will normally appear.' },
      { q: 'Why are images missing after converting a PDF to HTML?', a: 'HTML conversion carries the words over, not the pictures. Images that were linked rather than embedded in the PDF never make it into the HTML page, and neither do fonts or exact formatting. Check the original PDF first: if the images show there, the converter dropped them.' },
    ],
    related: ['why-are-my-pdf-images-not-showing', 'how-to-repair-a-corrupted-pdf', 'how-to-fix-fonts-not-displaying-in-a-pdf'],
  },

  {
    slug: 'split-pdf-into-separate-pages-methods',
    title: 'Split a PDF Into Separate Pages: Every Method Compared',
    description: 'Every way to split a PDF into separate pages compared in one table: by range, every page alone, odd or even, by file size, by bookmark, and on a Mac.',
    keyword: 'split pdf into separate pages',
    category: 'Merging & Organizing',
    published: '2026-12-06',
    tool: 'split-pdf',
    experience: 'I split multi-page scans into single pages whenever each page needs to go somewhere different, and I always add the page counts of the parts back together before I send anything. The one time I skipped that check, a page was missing and nobody noticed until the recipient asked for it.',
    blocks: [
      { type: 'p', text: 'Splitting a PDF turns one file into several, and the right method depends on the split rule you need: every page alone, a set of ranges, odd or even pages, a size limit, or a bookmark. Pick the rule first and the method follows. Splitting copies whole pages into new documents, so the content is untouched: selectable text stays selectable and images keep their original resolution.' },
      { type: 'h2', text: 'What people search for' },
      { type: 'h3', text: 'Queries this table answers' },
      { type: 'p', text: 'These are the queries the guide already ranks for in Google Search Console. Each row of the table below answers one of them.' },
      { type: 'list', items: [
        'split pdf pages: 6 impressions, average position 92.0 (27 Nov 2026 export)',
        'how to separate pages in a pdf: 5 impressions, average position 68.4 (1 Dec 2026 long-tail slice)',
        'how to split pdf: 5 impressions, average position 78.4 (27 Nov 2026 export)',
        'split pdf into single pages: 4 impressions, average position 75.3 (1 Dec 2026 long-tail slice)',
        'how to split pdf pages: 4 impressions, average position 81.5 (1 Dec 2026 long-tail slice)',
        'split a pdf: 4 impressions, average position 86.3 (27 Nov 2026 export)',
        '"split pdf pages" also has 1,320 searches a month in keyword-tool volume (not Search Console data), difficulty 28',
      ] },
      { type: 'h2', text: 'Split a PDF into separate pages: every method compared' },
      { type: 'h3', text: 'How to read the methods table' },
      { type: 'p', text: 'Each row is one split rule. The Method column says what to type or choose in [Split PDF](/tools/split-pdf), the Output column says what you download, and the What survives column says what the split keeps.' },
      { type: 'table', head: ['Split rule', 'Method', 'Output', 'What survives', 'Best for'], rows: [
        ['Every page into its own file', 'In [Split PDF](/tools/split-pdf), list every page as its own range: 1, 2, 3, 4, up to the last page', 'One one-page file per page, numbered in the order you wrote the ranges; download all at once as a ZIP', 'Text stays selectable, images keep full resolution; bookmarks do not carry over', 'Sending one page at a time, or giving every page its own file'],
        ['By page range', 'Type ranges separated by commas, such as 1-4, 5, 6-12; each range becomes its own file', 'One file per range; a 12-page PDF split 1-6, 7-12 gives two halves', 'Text stays selectable, images keep full resolution; bookmarks do not carry over', 'Chapters or sections, a cover letter plus report plus appendix from one scanned batch'],
        ['Every N pages', 'Type equal ranges, such as 1-5, 6-10, 11-15, 16-20, 21-25, 26-30 for a 30-page file', 'Six files of five pages each; the last chunk may be a different size', 'Text stays selectable, images keep full resolution; bookmarks do not carry over', 'Even batches, such as splitting a long file into equal parts'],
        ['Odd pages only', 'In [Extract Pages](/tools/extract-pages), type the odd positions: 1, 3, 5, 7, and so on', 'One file with the odd pages, in their original order', 'Text stays selectable, images keep full resolution; bookmarks do not carry over', 'Printing double-sided by hand, or pulling the fronts out of a two-sided scan'],
        ['Even pages only', 'In [Extract Pages](/tools/extract-pages), type the even positions: 2, 4, 6, 8, and so on', 'One file with the even pages, in their original order', 'Text stays selectable, images keep full resolution; bookmarks do not carry over', 'The backs of a two-sided scan, or the second half of a manual duplex print'],
        ['By file size', 'Choose By file size mode in [Split PDF](/tools/split-pdf) and type the largest size each part may be, such as 10 MB for email or 5 MB for a portal; the tool groups pages so every file stays under it', 'One file per part, each under the size you set; a single page bigger than the limit goes in a file on its own', 'Text stays selectable, images keep full resolution; bookmarks do not carry over', 'Email and portal limits measured in MB, not pages'],
        ['By bookmark', 'Choose By bookmark mode; every bookmark starts a new file, running from its page to the page before the next bookmark', 'One file per bookmark, plus a leading file for pages before the first bookmark; ZIP download', 'Text stays selectable, images keep full resolution; bookmarks do not carry over', 'Books, manuals and dissertations with a real outline; needs a PDF that actually has bookmarks'],
        ['On a Mac', 'Open [Split PDF](/tools/split-pdf) in Safari or Chrome on the Mac; no install, no account, the file never uploads', 'The same output as the range method you choose', 'Text stays selectable, images keep full resolution; bookmarks do not carry over', 'Mac users who need a split without installing Acrobat or any app'],
      ] },
      { type: 'h2', text: 'What to verify in the split output' },
      { type: 'h3', text: 'Verify the split before you send it' },
      { type: 'list', items: [
        'Add the page counts of the parts together: they must equal the original page count.',
        'Check the first and last page of each part, and that the files are in the order you wrote the ranges.',
        'Watch for overlapping ranges such as 1-16 and 16-32, which silently duplicate a page, and gaps such as 1-16 and 18-32, which silently lose one.',
        'Expect the parts to total slightly more than the original: each part carries its own copy of the fonts its pages use.',
      ] },
      { type: 'p', text: 'The full guide, [how to split a PDF into separate pages](/blog/how-to-split-a-pdf-into-separate-pages), covers ranges, scanned batches and quality in detail. Splitting by size has its own walkthrough in [how to split a PDF by file size](/blog/how-to-split-a-pdf-by-file-size), which lists the usual limits: Gmail 25 MB and Outlook.com 20 MB per attachment. Two honest limits from the guides: links on a kept page stay with it, but links pointing to pages you left out have nowhere to go, and the guides do not state whether form fields survive a split, so this page does not claim they do.' },
    ],
    faqs: [
      { q: 'How do I split a PDF into individual pages?', a: 'List every page as its own range, 1, 2, 3, 4 and so on up to the last page. Each range becomes its own file, and you can download them all at once as a ZIP.' },
      { q: 'Can I split a PDF into two halves?', a: 'Yes, give two ranges, such as 1-25 and 26-50 for a fifty-page file. If you do not know the page count, the tool shows it once your file is loaded.' },
      { q: 'Will the split files keep the original password?', a: 'No. Unlock the document first, split it, and apply protection to the resulting files if they need it.' },
    ],
    related: ['how-to-split-a-pdf-into-separate-pages', 'how-to-split-a-pdf-by-file-size', 'how-to-extract-odd-or-even-pages-from-a-pdf', 'extract-pages-from-pdf'],
  },
];

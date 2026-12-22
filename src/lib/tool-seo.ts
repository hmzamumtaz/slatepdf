import type { Metadata } from 'next';
import { SITE_NAME, SITE_URL, pageTitle } from './site';
import { getToolBySlug, tools } from './tools-data';
import { languageAlternates } from '@/i18n/alternates';
import { toolOgImage } from '@/i18n/og';

/** SEO data for every tool, keyed by slug. Only overrides where we need something specific. */
const toolSeo: Record<string, {
  title: string;
  h1: string;
  description: string;
  keywords: string[];
  faqs: { q: string; a: string }[];
}> = {
  'pdf-workspace': {
    title: 'PDF Workspace — Edit, Sign, Redact & Secure PDFs Online',
    h1: 'PDF Workspace: Edit, Sign and Secure PDFs Online',
    description: 'One PDF workspace to edit text, redact sensitive info, add signatures, stamp watermarks and password-protect documents. Everything runs in your browser.',
    keywords: ['pdf workspace', 'edit pdf online', 'pdf editor free', 'sign pdf online', 'redact pdf'],
    faqs: [
      { q: 'What can I do in the PDF Workspace?', a: 'You can edit text, redact sensitive information, reorder pages, add signatures, stamp watermarks, adjust pages, password-protect the document, and download the result — all without leaving the page.' },
      { q: 'Is my document uploaded to a server?', a: 'No. Every action runs in your browser. Your document never leaves your device, making the workspace ideal for confidential and sensitive work.' },
      { q: 'Is the PDF Workspace free, and do I need an account?', a: 'It is free with no account, no watermark and no limit on how many documents you work on. Open a PDF and start editing.' },
    ],
  },
  'merge-pdf': {
    title: 'Merge PDF: Combine Multiple PDFs Into One Free Online | SlatePDF',
    h1: 'Merge PDF Files Online Free',
    description: 'Merge PDF free: combine two or more PDF files into a single document. No sign-up, no watermarks. Merging happens in your browser, files are never uploaded.',
    keywords: ['merge pdf', 'combine pdf', 'join pdf', 'merge pdf files free', 'combine pdf online', 'merge pdf online free', 'merge pdf without uploading'],
    faqs: [
      { q: 'How many PDFs can I merge at once?', a: 'Up to 20 files per merge, with no size cap beyond your device memory. For more, merge in batches of 20, then merge the results together.' },
      { q: 'Does merging reduce PDF quality?', a: 'No. A correct merge copies each page object into a new document without re-encoding images or text. Your pages remain identical to the originals.' },
      { q: 'Can I merge password-protected PDFs?', a: 'You need to unlock them first. Password-protected PDFs cannot be read until the password is removed.' },
    ],
  },
  'split-pdf': {
    title: 'Split PDF: Separate PDF Pages Online Free',
    h1: 'Split PDF Into Separate Pages Free',
    description: 'Split PDF free: break a PDF into single pages or custom page ranges. Browser-based, no upload required. Download individual pages or groups instantly.',
    keywords: ['split pdf', 'pdf split', 'separate pdf', 'split pdf into pages', 'split pdf pages', 'extract pdf pages', 'divide pdf', 'split pdf file into multiple files'],
    faqs: [
      { q: 'How do I split a PDF into specific page ranges?', a: 'Enter ranges like 1-5, 10, 15-20. The tool splits the document into separate files for each range.' },
      { q: 'Does splitting reduce quality?', a: 'No. Splitting copies whole page objects into new documents. Text stays selectable and images keep their original resolution.' },
      { q: 'Can I split a PDF on my phone without an app?', a: 'Yes. Split PDF runs in the browser on Android and iPhone, so you can split a file without installing anything or uploading it.' },
    ],
  },
  'remove-pages': {
    title: 'Remove Pages From PDF — Delete Unwanted Pages Free',
    h1: 'Remove Pages From PDF Online Free',
    description: 'Delete specific pages from a PDF document. Select the pages you want to remove and download the updated file. Free, no sign-up.',
    keywords: ['remove pages from pdf', 'delete pdf pages', 'erase pdf pages', 'remove pdf pages free'],
    faqs: [
      { q: 'Can I remove multiple pages at once?', a: 'Yes. Enter multiple page numbers or ranges, and all selected pages will be removed in one step.' },
      { q: 'Is this the same as splitting?', a: 'No. Splitting creates separate files from selected pages. Removing deletes pages from the document while keeping the rest as a single file.' },
      { q: 'Is it safe to delete pages from a confidential PDF here?', a: 'Yes. The pages are removed in your browser and the file never leaves your device, so nothing is stored on a server.' },
    ],
  },
  'extract-pages': {
    title: 'Extract Pages From PDF — Pull Out Specific Pages',
    h1: 'Extract Pages From PDF Online Free',
    description: 'Extract specific pages from a PDF into a new document. Choose individual pages, ranges, or a mix. The original PDF stays unchanged.',
    keywords: ['extract pages from pdf', 'pull pdf pages', 'get pages from pdf', 'extract pdf'],
    faqs: [
      { q: 'Does extraction change the original PDF?', a: 'No. Extraction reads the source and writes a new file. Your original remains untouched on disk.' },
      { q: 'Can I extract pages in a different order?', a: 'No. Pages always come out in their original order, and a page listed twice is included once, so 9, 3, 5 gives pages 3, 5 and 9. To change the order, run the result through Organize PDF.' },
      { q: 'Is extracting pages free, with no watermark?', a: 'Yes. Extraction is free with no account, and the new PDF carries no watermark or added branding.' },
    ],
  },
  'organize-pdf': {
    title: 'Organize PDF — Reorder & Remove Pages Free',
    h1: 'Organize PDF Pages Online Free',
    description: 'Put the pages of a PDF in any order and drop the ones you do not need, in one step. Free, no sign-up, and the file never leaves your browser.',
    keywords: ['organize pdf', 'reorder pdf pages', 'rotate pdf pages', 'rearrange pdf'],
    faqs: [
      { q: 'How do I set the new page order?', a: 'Type the page numbers in the order you want, for example 3, 1, 2, 4. The current order is filled in for you, and a preview shows the result before you save.' },
      { q: 'Can I rotate pages here?', a: 'No. Use Rotate PDF, which turns all pages or just the ones you list by 90°, 180° or 270°.' },
      { q: 'Can I mix pages from different PDFs?', a: 'The organize tool works on a single PDF. To combine pages from different files, use Merge PDF after extracting the pages you need.' },
    ],
  },
  'compress-pdf': {
    title: 'Compress PDF File: Reduce PDF Size Online Free',
    h1: 'Compress PDF Online Free',
    description: 'Compress PDF free: shrink a PDF to a target size in MB or KB. A lossless rebuild is tried first; pages become images only when needed. No upload, no sign-up.',
    keywords: ['compress pdf', 'compress pdf file', 'reduce size of pdf', 'reduce pdf size', 'shrink pdf', 'pdf compressor free', 'compress pdf without losing quality', 'compress pdf online', 'how to make pdf smaller file size'],
    faqs: [
      { q: 'Will compressing a PDF reduce its quality?', a: 'It depends on the size you ask for. The tool first tries a lossless rebuild that changes nothing visible. If that is not small enough, it redraws each page as an image at the highest resolution that fits your target, with an invisible text layer so the text stays searchable. A generous target looks identical; a very small one looks softer.' },
      { q: 'How much smaller will my PDF get?', a: 'It depends on the file, so the tool promises no percentage: you set the target. If a lossless rebuild cannot reach it, pages are re-rendered as images at gradually lower quality until the file fits, and the result shows the size actually achieved.' },
      { q: 'Can I compress a password-protected PDF?', a: 'You need to unlock it first. Compression tools cannot read encrypted files until the password is removed.' },
    ],
  },
  'optimize-pdf': {
    title: 'Optimize PDF — Losslessly Repack a PDF (Free, No Upload)',
    h1: 'Optimize PDF Online Free',
    description: 'Repack a PDF losslessly: compressed object streams, unused objects and old revisions dropped, metadata optionally cleared. Text and images untouched.',
    keywords: ['optimize pdf', 'speed up pdf', 'pdf web optimization', 'pdf load faster'],
    faqs: [
      { q: 'What does PDF optimization do?', a: 'It rebuilds the file with compressed object streams, which drops unused objects and old saved revisions, and can optionally clear metadata such as title and author. It does not flatten layers, subset fonts or re-encode images. If nothing is gained, your original file is returned unchanged.' },
      { q: 'Is optimization the same as compression?', a: 'No. Compress PDF works towards a target size and can turn pages into images to get there. Optimization only repacks the file structure losslessly, so the saving is usually smaller but nothing visible changes.' },
      { q: 'Will an optimized PDF still open in every PDF reader?', a: 'Yes. Optimization keeps the file a standard PDF, so it opens in Adobe Reader, browsers, Preview and mobile viewers as before.' },
    ],
  },
  'repair-pdf': {
    title: 'Repair PDF — Fix Corrupted or Damaged PDF Files',
    h1: 'Repair PDF Online Free',
    description: 'Repair corrupted or damaged PDF files: rebuild the cross-reference table and structure, or recover the pages of badly damaged files. Free, no upload.',
    keywords: ['repair pdf', 'fix corrupted pdf', 'recover pdf', 'damaged pdf fix'],
    faqs: [
      { q: 'What causes a PDF to become corrupted?', a: 'Common causes include incomplete downloads, storage media errors, software crashes during save, and virus damage.' },
      { q: 'Can repair recover all content?', a: 'Repair works by rebuilding the PDF structure. Recovery depends on how much of the original data remains intact.' },
      { q: 'Is my damaged PDF uploaded for repair?', a: 'No. The repair runs in your browser, so a damaged contract or statement never leaves your device.' },
    ],
  },
  'ocr-pdf': {
    title: 'OCR PDF — Extract Text From Scanned Documents',
    h1: 'OCR PDF: Extract Text From Scanned PDFs Free',
    description: 'OCR PDF free: make scanned PDFs searchable with OCR, an invisible text layer you can search, select and copy. Pick up to 3 of 44 languages. No upload.',
    keywords: ['ocr pdf', 'ocr pdf online', 'extract text from scanned pdf', 'scanned pdf to text', 'pdf ocr free'],
    faqs: [
      { q: 'What is OCR?', a: 'Optical Character Recognition (OCR) analyzes images of text and converts them into actual text characters, making scanned documents searchable and selectable.' },
      { q: 'How accurate is OCR?', a: 'It depends on the scan. Sharp, well-lit, straight pages of printed text read well; low resolution, handwriting, skew or noise cause more errors. Check important text against the page image before relying on it.' },
      { q: 'Does OCR PDF upload my scans?', a: 'No. The recognition engine and its language data download to your browser once, then every page is read on your own device.' },
    ],
  },
  'jpg-to-pdf': {
    title: 'JPG to PDF Converter: Convert JPG, PNG and Images to PDF Free',
    h1: 'JPG to PDF: Convert Images to PDF Free',
    description: 'Convert JPG to PDF free: turn JPG, PNG, WebP, BMP and GIF images into PDF documents, keep original quality, and combine multiple images into one PDF. No sign-up required.',
    keywords: ['jpg to pdf', 'image to pdf', 'jpeg to pdf', 'photos to pdf', 'jpg to pdf converter', 'convert png to pdf', 'png to pdf', 'image to pdf converter', 'combine jpg to pdf', 'picture to pdf'],
    faqs: [
      { q: 'Does converting JPG to PDF reduce image quality?', a: 'No. The image data is embedded into the PDF without re-compression. Your images remain pixel-identical to the originals.' },
      { q: 'Can I combine multiple images into one PDF?', a: 'Yes. Load all your JPGs, arrange them in order, and convert. Each image becomes one page in the resulting PDF.' },
      { q: 'Can I convert photos to PDF on my phone?', a: 'Yes. Open JPG to PDF in your phone\'s browser, pick photos from your gallery, and download one PDF. Nothing is uploaded.' },
    ],
  },
  'scan-pdf': {
    title: 'Scan to PDF Online Free: Camera Scanner, No App',
    h1: 'Scan to PDF Online Free',
    description: 'Scan to PDF online free with your phone camera: auto edge detection, crop, filters, OCR, ID and book modes. No app, no sign-up, no upload.',
    keywords: ['scan to pdf online', 'how to scan documents to pdf', 'scan documents to pdf', 'scan documents online', 'scan document to pdf free', 'online camera scanner', 'scan to pdf no app', 'document scanner online', 'scan pdf'],
    faqs: [
      { q: 'Do I need an app or a scanner to make a PDF?', a: 'No. Open this page on your phone and point the camera at the page. It finds the edges, captures the page when you hold steady, straightens it and cleans up shadows. You can also import photos you already took.' },
      { q: 'Is my scanned document uploaded to a server?', a: 'No. The camera stream, page detection, filters and PDF creation all run in your browser. Pages are kept on this device so a reload does not lose them. The only download is the text-recognition language model, fetched once if you turn on OCR.' },
      { q: 'Can I make the scanned PDF searchable?', a: 'Yes. Leave "Recognize text (OCR)" on when you save. The recognized text is laid invisibly over each page image, so you can search, select and copy it. Accuracy depends on how sharp and well-lit the photo is.' },
      { q: 'What do the Book, ID card and Whiteboard modes do?', a: 'Book splits an open book into a left and a right page. ID card scans the front and then the back of a card and places both on one page at real size. Whiteboard whitens glare and boosts marker colours.' },
      { q: 'Can I fix a page after scanning it?', a: 'Yes. In Review you can drag the corners to re-crop, rotate, change the filter, adjust brightness and contrast, brush away marks, draw, highlight, add text or sign, retake, reorder or delete any page, and undo any change. Edits are applied to the original photo, so nothing loses quality.' },
      { q: 'Can I scan a business card into my contacts?', a: 'Yes. Use Business card mode, then tap Contact: the name, job title, company, phone, email and website are read from the card for you to check, and saved as a .vcf contact file your phone can import.' },
      { q: 'Can I password-protect the scan or save it as JPG?', a: 'Yes. When saving, tick "Protect with a password" to lock the PDF, or choose JPG to get one image per page. Saved PDFs are also kept in Recent scans on this device so you can download or share them again.' },
    ],
  },
  'word-to-pdf': {
    title: 'Word to PDF Converter: Save a Word Document as PDF Free',
    h1: 'Word to PDF: Convert DOCX to PDF Free',
    description: 'Word to PDF free: convert Word documents (DOCX) to PDF in your browser. Keeps your text, headings, lists and tables. No sign-up, no upload.',
    keywords: ['word to pdf', 'docx to pdf', 'convert word to pdf', 'word to pdf free', 'how to save a word document as a pdf', 'save word as pdf', 'docx to pdf converter'],
    faqs: [
      { q: 'Will my formatting be preserved?', a: 'Your text, headings, lists and tables come across, but the document is re-typeset rather than copied pixel for pixel, so custom fonts and complex page layouts will not match exactly. For a pixel-perfect copy, use File → Save as PDF in Word itself.' },
      { q: 'Do I need Microsoft Word installed?', a: 'No. The conversion happens in your browser. No software installation is required.' },
      { q: 'Is my Word document uploaded to convert it?', a: 'No. The DOCX file is read and turned into a PDF in your browser, so it never leaves your device.' },
    ],
  },
  'powerpoint-to-pdf': {
    title: 'PowerPoint to PDF — Convert PPTX to PDF Free',
    h1: 'PowerPoint to PDF: Convert PPTX to PDF Free',
    description: 'Convert PowerPoint presentations (PPTX) to PDF, one page per slide, with text, pictures and tables. Free, no sign-up, and no upload.',
    keywords: ['powerpoint to pdf', 'pptx to pdf', 'convert powerpoint to pdf', 'slides to pdf'],
    faqs: [
      { q: 'Will animations be preserved?', a: 'Animations are converted to static pages since PDF does not support animations. The final state of each slide is captured.' },
      { q: 'Can I convert specific slides?', a: 'The conversion processes the entire presentation. To get specific slides, extract them after conversion using the Extract Pages tool.' },
      { q: 'Is my presentation uploaded to convert it?', a: 'No. The PPTX file is converted in your browser and never leaves your device.' },
    ],
  },
  'excel-to-pdf': {
    title: 'Best Excel to PDF Converter Free - XLSX & CSV to PDF | SlatePDF',
    h1: 'Excel to PDF: Convert Spreadsheets to PDF Free',
    description: 'Best Excel to PDF converter free: convert XLSX or CSV spreadsheets to PDF, each sheet fitted to the page width. Browser-based, no sign-up, no upload.',
    keywords: ['excel to pdf', 'xlsx to pdf', 'convert xls to pdf', 'spreadsheet to pdf', 'convert excel to pdf', 'how to convert excel to pdf', 'save excel as pdf'],
    faqs: [
      { q: 'Will my formulas be preserved?', a: 'No. The PDF shows the last calculated value saved in the file for each formula; the formulas themselves are not kept. If a workbook was never recalculated (for example, one generated by a script), open and save it in Excel first.' }, { q: 'What makes this a good free Excel to PDF converter?', a: 'It runs entirely in your browser with no upload, sign-up or watermark, converts XLSX and CSV files, fits each sheet to the page width, and chooses portrait or landscape automatically.' }, { q: 'Can I convert CSV to PDF as well as XLSX?', a: 'Yes. Add an XLSX workbook or a CSV file, choose the sheets you need, and download a PDF without installing Excel.' }, { q: 'Will wide spreadsheet columns be cut off in the PDF?', a: 'Columns are fitted to the page width and wide sheets use landscape automatically, so columns are not cut off. Very wide sheets may use smaller text to fit.' },
      { q: 'Can I convert specific worksheets?', a: 'The conversion processes the entire workbook. For specific sheets, you may need to save them as a separate file first.' },
      { q: 'Is my spreadsheet uploaded to convert it?', a: 'No. The XLSX file is read and turned into a PDF in your browser, so financial data never leaves your device.' },
    ],
  },
  'html-to-pdf': {
    title: 'HTML to PDF — Convert Web Pages to PDF Free',
    h1: 'HTML to PDF: Convert Web Pages to PDF Free',
    description: 'Convert pasted HTML or an .html file to PDF, as an exact-design copy or with selectable text. Free, runs in your browser, no installation.',
    keywords: ['html to pdf', 'web page to pdf', 'convert html to pdf', 'save webpage as pdf'],
    faqs: [
      { q: 'Can I convert a live web page from its URL?', a: 'No. HTML to PDF converts HTML you paste or an .html file you choose. For a live page, use your browser\'s Print > Save as PDF, or save the page as HTML and convert that file here.' },
      { q: 'Will the PDF look like the web page?', a: 'The PDF captures the rendered content of the page. Complex layouts may vary slightly from the original.' },
      { q: 'Do I need to install anything to convert HTML to PDF?', a: 'No. Paste the HTML or choose an .html file and the PDF is created in your browser, with no software, extension or account.' },
    ],
  },
  'pdf-to-jpg': {
    title: 'PDF to JPG Converter: Save PDF Pages as JPG Free',
    h1: 'PDF to JPG: Convert PDF Pages to Images Free',
    description: 'PDF to JPG free: convert every page of a PDF to a JPG or PNG image at 144 or 216 DPI. No sign-up, no watermarks, and the PDF never leaves your browser.',
    keywords: ['pdf to jpg', 'pdf to jpg free', 'pdf to image', 'pdf to jpeg', 'convert pdf to jpg', 'pdf pages to images', 'how to save pdf as jpeg', 'pdf to jpg converter', 'convert pdf file to jpg free'],
    faqs: [
      { q: 'What resolution will the images be?', a: 'Pages are rendered at 144 DPI (Standard) or 216 DPI (High), whatever the source. High gives sharper text and larger files.' },
      { q: 'Can I convert specific pages?', a: 'Every page is converted. To get only some pages, run Extract Pages first and convert that file, or download just the page images you need.' },
      { q: 'Is my PDF uploaded to convert it to JPG?', a: 'No. Each page is rendered to an image in your browser, so the PDF never leaves your device.' },
    ],
  },
  'pdf-to-word': {
    title: 'PDF to Word — Convert PDF to DOCX Free',
    h1: 'PDF to Word: Convert PDF to Editable DOCX Free',
    description: 'PDF to Word: turn the text of a PDF into an editable Word file (DOCX), page by page. Free, runs in your browser, no sign-up and no upload.',
    keywords: ['pdf to word', 'pdf to docx', 'convert pdf to word', 'convert pdf to word free', 'pdf to editable'],
    faqs: [
      { q: 'Will the Word file keep the layout and images?', a: 'No. It carries the text across as editable headings and paragraphs, with a heading for each page; images and complex layouts are not rebuilt. It is built for reusing the words, not for a look-alike copy.' },
      { q: 'Does this work on scanned PDFs?', a: 'Scanned PDFs need OCR first to extract the text. Run OCR, then convert the result to Word for best results.' },
      { q: 'Is my PDF uploaded to convert it to Word?', a: 'No. The text is extracted and the DOCX is built in your browser, so the PDF never leaves your device.' },
    ],
  },
  'pdf-to-powerpoint': {
    title: 'PDF to PowerPoint Converter: Convert PDF to PPTX Free',
    h1: 'PDF to PowerPoint: Convert PDF to Editable PPTX Free',
    description: 'PDF to PowerPoint free: turn a PDF into editable PowerPoint slides (PPTX), headings become titles, paragraphs become bullets. No sign-up, no upload.',
    keywords: ['pdf to powerpoint', 'pdf to pptx', 'convert pdf to powerpoint', 'convert pdf to ppt', 'pdf to powerpoint converter', 'pdf to slides'],
    faqs: [
      { q: 'Will each PDF page become a slide?', a: 'Usually. Each page starts a new slide, and a text-heavy page continues onto extra slides so nothing is cut off. Headings become slide titles and paragraphs become bullets.' },
      { q: 'Can I edit the resulting slides?', a: 'Yes. The output is a standard PPTX file that you can edit in any PowerPoint-compatible application.' },
      { q: 'Is my PDF uploaded to convert it to PowerPoint?', a: 'No. The slides are built in your browser, so the PDF never leaves your device.' },
    ],
  },
  'pdf-to-excel': {
    title: 'PDF to Excel Converter: Convert PDF to Excel Free',
    h1: 'PDF to Excel: Convert PDF Tables to Spreadsheets Free',
    description: 'PDF to Excel converter free: convert a PDF into an Excel workbook (XLSX), one sheet per page, one line of text per row. Works for bank statements and reports. In-browser, no sign-up.',
    keywords: ['pdf to excel', 'pdf to excel converter', 'free pdf to excel converter', 'convert pdf to excel', 'convert pdf to xls', 'pdf to spreadsheet', 'bank statement pdf to excel'],
    faqs: [
      { q: 'Does it rebuild tables into columns?', a: 'No. Each line of text on a page goes into a single cell, so table rows land in one cell rather than separate columns. Use Excel\'s Text to Columns (or Power Query) to split them afterwards.' },
      { q: 'How is the workbook organized?', a: 'You get a Summary sheet with line and character counts per page, then one sheet per PDF page with each text line in its own row.' },
      { q: 'Does it work on scanned PDFs?', a: 'Only if the PDF has a text layer. For scanned pages, run OCR PDF first so there is text to export.' },
    ],
  },
  'pdf-to-pdfa': {
    title: 'PDF to PDF/A — Convert to Archival PDF Format',
    h1: 'PDF to PDF/A: Convert PDF to Archival Format Free',
    description: 'Turn a PDF into an archival copy tagged as PDF/A-2b in its metadata. Check strict compliance with a validator. Free, in your browser, no upload.',
    keywords: ['pdf to pdfa', 'convert to pdf/a', 'archival pdf', 'pdf/a conversion'],
    faqs: [
      { q: 'What is PDF/A?', a: 'PDF/A is an ISO-standardized version of PDF designed for long-term archiving. It ensures documents can be reproduced exactly in the future.' },
      { q: 'Why should I convert to PDF/A?', a: 'Many courts, archives and records systems ask for PDF/A, which requires embedded fonts, defined colors and no encryption. This tool copies your pages and adds the PDF/A identification; it does not embed missing fonts or add a color profile.' },
      { q: 'Is the result guaranteed to pass a PDF/A validator?', a: 'Not always. The tool adds PDF/A identification metadata, but a source file with missing fonts or transparency may still fail strict checks, so verify with a validator such as veraPDF if an archive requires it.' },
    ],
  },
  'pdf-to-markdown': {
    title: 'PDF to Markdown — Convert PDF Content to Markdown Text',
    h1: 'PDF to Markdown: Convert PDF Content to Markdown Free',
    description: 'Convert the text of a PDF into a clean Markdown (.md) file for notes, docs and AI tools. Free, browser-based, no sign-up required.',
    keywords: ['pdf to markdown', 'convert pdf to markdown', 'pdf to md', 'pdf to text markdown'],
    faqs: [
      { q: 'Will formatting be preserved in Markdown?', a: 'The text comes across in reading order as plain Markdown. Complex layouts, tables and images are simplified, so check the preview before relying on the structure.' },
      { q: 'Can I convert specific pages?', a: 'The whole document is converted. To convert only some pages, run Extract Pages first and convert that file.' },
      { q: 'Can I use the Markdown with ChatGPT or other AI tools?', a: 'Yes. The output is plain text in one section per page (## Page 1, ## Page 2 …), which AI assistants and note apps read cleanly. The conversion itself runs in your browser.' },
    ],
  },
  'edit-pdf': {
    title: 'Free PDF Editor: Edit PDF Text and Images Online',
    h1: 'Edit PDF Online Free',
    description: 'Edit PDF online: change text, headings and numbers in your browser, fix typos, restyle with bold and highlight, and add text, images and shapes. No upload.',
    keywords: ['edit pdf', 'pdf editor free', 'document pdf editor free', 'free pdf editor', 'change pdf text', 'modify pdf', 'edit pdf online'],
    faqs: [
      { q: 'Can I edit any PDF?', a: 'Any digitally created PDF with selectable text can be edited. A scanned PDF is a picture of text, so there are no words to change in place.' },
      { q: 'Will editing change the formatting?', a: 'Only the text you change is redrawn; the rest of the page is copied through untouched. Edited text reuses the font the PDF already embeds where it can; if that font lacks a character you type, a similar standard font is used, so check edited lines before sending.' },
      { q: 'Can I edit a scanned PDF?', a: 'Not directly. A scan is a picture of text, so there are no words to change in place. Use OCR PDF to make it searchable and copy the text out, then edit it in a word processor.' },
    ],
  },
  'rotate-pdf': {
    title: 'Rotate PDF — Rotate Pages 90°, 180° or 270° Free',
    h1: 'Rotate PDF Pages Online Free',
    description: 'Rotate PDF free: rotate individual pages or all pages in a PDF. Fix sideways scans, correct orientation, and adjust page angles. No sign-up.',
    keywords: ['rotate pdf', 'rotate pdf pages', 'turn pdf', 'fix pdf orientation'],
    faqs: [
      { q: 'Can I rotate individual pages?', a: 'Yes. Each page can be rotated independently — 90°, 180°, or 270° — while leaving other pages unchanged.' },
      { q: 'Will rotation affect print quality?', a: 'No. Rotation is a metadata change that instructs the viewer how to display the page. The content is not re-rendered.' },
      { q: 'Is the rotation permanent?', a: 'Yes. The new orientation is saved in the downloaded PDF, so it opens the right way up in every viewer.' },
    ],
  },
  'add-page-numbers': {
    title: 'Add Page Numbers to PDF: Number PDF Pages Free',
    h1: 'Add Page Numbers to PDF Free',
    description: 'Add page numbers to your PDF in one of six positions. Choose the format (1, Page 1 or 1 of N) and the starting number. Free, no upload required.',
    keywords: ['add page numbers to pdf', 'how to add page number to pdf', 'number pdf pages', 'page numbering pdf', 'insert page numbers'],
    faqs: [
      { q: 'Where can I place page numbers?', a: 'Choose from top-left, top-center, top-right, bottom-left, bottom-center, or bottom-right positions.' },
      { q: 'Can I skip numbering on the first page?', a: 'Not directly: every page gets a number, and "Start numbering at" only changes the first number. To leave a cover unnumbered, split it off with Split PDF, number the rest starting at 2, then join them again with Merge PDF.' },
      { q: 'Is my PDF uploaded to add page numbers?', a: 'No. The numbers are drawn onto the pages in your browser, so the file never leaves your device.' },
    ],
  },
  'add-watermark': {
    title: 'Add Watermark to PDF: Stamp a Watermark on PDF Free',
    h1: 'Add Watermark to PDF Free',
    description: 'Stamp a text watermark such as CONFIDENTIAL or DRAFT on every page of a PDF. Set opacity and size. Free, no sign-up, and no upload.',
    keywords: ['add watermark to pdf', 'how to add watermark to pdf', 'how to make watermark on pdf', 'pdf watermark', 'stamp pdf', 'watermark pdf free'],
    faqs: [
      { q: 'Can I adjust watermark opacity?', a: 'Yes. Control the transparency of your watermark from fully opaque to nearly invisible.' },
      { q: 'Can I watermark all pages at once?', a: 'Yes. The watermark is applied to every page in the document simultaneously.' },
      { q: 'Can a watermark be removed later?', a: 'A text watermark is drawn into the page content, so it cannot be switched off like a comment. Someone with editing software can still cover it, so treat it as a deterrent rather than protection.' },
    ],
  },
  'crop-pdf': {
    title: 'Crop PDF Online Free — Trim Margins, No Upload',
    h1: 'Crop PDF Online Free',
    description: 'Crop a PDF online free: trim margins, cut white space and scanner borders from every page. Your file never leaves your browser — no upload, no account.',
    keywords: ['crop pdf', 'resize pdf', 'trim pdf', 'crop pdf pages'],
    faqs: [
      { q: 'Can I crop all pages at once?', a: 'Yes — the margins you set are always trimmed from every page. Different crops for individual pages are not supported; split the PDF first if some pages need other margins.' },
      { q: 'Does cropping delete content?', a: 'No. Cropping shrinks the visible page area, but the content outside it stays in the file, and some editors can reveal it again. Never crop to hide sensitive information — use Redact PDF for that.' },
      { q: 'Can I crop a PDF on my phone?', a: 'Yes. Crop PDF runs in your phone\'s browser, so you can trim margins without installing an app or uploading the file.' },
    ],
  },
  'sign-pdf': {
    title: 'Sign PDF — Add Electronic Signatures Free',
    h1: 'Sign PDF Online Free',
    description: 'Sign PDF online free: draw, type or upload your signature and place it on any page. Free, no sign-up, and your signature is never uploaded.',
    keywords: ['sign pdf', 'electronic signature pdf', 'sign pdf online free', 'add signature to pdf'],
    faqs: [
      { q: 'Are electronic signatures legally valid?', a: 'For most everyday documents, yes: laws such as the US ESIGN Act and EU eIDAS accept simple electronic signatures. This tool places an image of your signature with no certificate or audit trail, so use a certified e-signature service when a qualified or certificate-based signature is required.' },
      { q: 'Can I sign a password-protected PDF?', a: 'You need to unlock it first. Password-protected PDFs cannot be edited until the password is removed.' },
      { q: 'How can I create my signature?', a: 'Draw it with a mouse or finger, type your name in a handwriting font, or upload a photo of your real signature. It is placed on the page in your browser and never stored on a server.' },
    ],
  },
  'redact-pdf': {
    title: 'Redact PDF Free — Black Out Text, No Upload',
    h1: 'Redact PDF Online Free',
    description: 'Redact PDF free in your browser: black out or censor names, numbers and signatures so they are permanently removed. No upload, no account, no watermark.',
    keywords: ['redact pdf', 'redact pdf free', 'redact pdf online', 'black out pdf', 'censor pdf', 'pdf redaction tool', 'redact pdf without uploading'],
    faqs: [
      { q: 'Is redaction permanent?', a: 'Yes. Every page you mark is re-drawn as a flat image with your black boxes burned in, so the text, images and hidden layers underneath are not carried into the new file. Pages you do not mark are copied across untouched.' },
      { q: 'Can redacted content be recovered?', a: 'No. Unlike drawing a black rectangle over text, which leaves the text underneath selectable, the marked pages are rebuilt from a blacked-out image and the original page content is discarded. Test it: try to copy from a redacted area — nothing comes back.' },
      { q: 'Is my document uploaded anywhere?', a: 'No. The redaction runs entirely in your browser tab, so the file never leaves your device. That matters most for exactly the documents people redact: IDs, medical records, contracts and bank statements.' },
      { q: 'Will the rest of a redacted page still be selectable text?', a: 'No. A page you mark becomes an image as a whole, so its remaining text can no longer be selected or searched. Run OCR afterwards if you need it searchable again; unmarked pages keep their text.' },
      { q: 'Can I black out an entire page?', a: 'Yes. Switch to "Whole pages" and click each page that must go. It stays in the document as a solid black page, so page count and numbering do not change.' },
      { q: 'What should I redact before sharing a PDF?', a: 'Names, addresses, phone numbers, account and ID numbers, signatures, and anything that identifies a person — on every page, including headers, footers and scanned image pages. Check the whole document before downloading, because redaction is permanent.' },
    ],
  },
  'unlock-pdf': {
    title: 'Unlock PDF: Remove Password From PDF Free',
    h1: 'Unlock PDF: Remove Password Protection Free',
    description: 'Unlock PDF free: remove the password and the print, copy or edit restrictions from a PDF you have the right to unlock. No sign-up, runs in your browser.',
    keywords: ['unlock pdf', 'remove password from pdf', 'remove pdf password', 'how to unprotect a pdf', 'decrypt pdf', 'unlock pdf free', 'remove pdf password online'],
    faqs: [
      { q: 'Do I need the password to unlock a PDF?', a: 'Only if the PDF asks for a password to open. Files that open freely but block printing, copying or editing are unlocked without one. An open password cannot be bypassed: without it, the file stays locked.' },
      { q: 'Will unlocking change the PDF content?', a: 'The pages look the same, but each one is rebuilt as a high-resolution image with an invisible text layer: text stays searchable and copyable but is no longer editable as text, and links and form fields are not kept. The file may also get larger.' },
      { q: 'Is it safe to enter my PDF password here?', a: 'Yes. The password and the file stay in your browser and are never sent to a server.' },
    ],
  },
  'protect-pdf': {
    title: 'Protect PDF — Add Password Protection Free',
    h1: 'Protect PDF With a Password Free',
    description: 'Protect PDF free: add a password to a PDF so it can\'t be opened without it. Standard 128-bit PDF encryption, applied in your browser. No sign-up, no upload.',
    keywords: ['protect pdf', 'password protect pdf', 'encrypt pdf', 'lock pdf', 'pdf password protection'],
    faqs: [
      { q: 'How strong is PDF password protection?', a: 'Slate PDF applies standard 128-bit RC4 PDF encryption, which every PDF reader can open. It stops casual access, but RC4 is an older algorithm: for highly sensitive files use a long, unique password, or a tool that offers AES-256.' },
      { q: 'What happens if I forget the password?', a: 'There is no recovery mechanism. The file is permanently inaccessible without the password. Always store it somewhere safe.' },
      { q: 'Is my PDF uploaded to add a password?', a: 'No. Encryption happens in your browser, so the unprotected file and the password never leave your device.' },
    ],
  },
  'compare-pdf': {
    title: 'Compare PDF — Find Differences Between Two PDFs',
    h1: 'Compare PDF Files: Find Differences Between Two PDFs',
    description: 'Check whether two PDFs match: get a similarity score and the exact pages that differ. Free, browser-based, no upload required.',
    keywords: ['compare pdf', 'pdf diff', 'compare pdf files', 'find differences pdf'],
    faqs: [
      { q: 'What does the comparison show?', a: 'Whether the two files are identical, a similarity percentage, which page numbers differ, and each file\'s page count, size and document details. It points you to the changed pages rather than marking up individual words.' },
      { q: 'Can I compare scanned PDFs?', a: 'Run OCR PDF on both scans first. Comparison works on the text inside the files, so image-only scans have nothing to compare.' },
      { q: 'Are both PDFs uploaded to compare them?', a: 'No. Both files are read and compared in your browser, so neither one leaves your device.' },
    ],
  },
  'ai-summarizer': {
    title: 'AI PDF Summarizer: Summarize a PDF Free, No Upload',
    h1: 'AI PDF Summarizer: Summarize Any PDF Free',
    description: 'Get the key points and top topics of a PDF in seconds. The summary is worked out on your device, so the document is never uploaded. Free.',
    keywords: ['ai pdf summarizer', 'pdf summarizer', 'ai pdf summary', 'summarize pdf', 'pdf summarize', 'pdf summary tool'],
    faqs: [
      { q: 'How does the summarizer work?', a: 'It scores every sentence by how many of the document\'s key terms it contains and keeps the strongest ones as key points. The words are the author\'s own, not rewritten by a chatbot — always check important documents against the original.' },
      { q: 'Is my document sent to a server?', a: 'No. The summary is computed in your browser, and the PDF never leaves your device.' },
      { q: 'Can it summarize a scanned PDF?', a: 'Not directly. A scanned PDF has no text layer to read. Run it through OCR PDF first, then summarize the searchable result.' },
    ],
  },
  'translate-pdf': {
    title: 'Translate PDF — Translate PDF Text Into 42 Languages',
    h1: 'Translate PDF Into 42 Languages Free',
    description: 'Translate the text of a PDF into 42 languages and download it as a new PDF. Free, no sign-up. Text is sent to a translation service.',
    keywords: ['translate pdf', 'pdf translation', 'translate pdf to english', 'pdf language translation'],
    faqs: [
      { q: 'How many languages are supported?', a: '42, with automatic detection of the source language.' },
      { q: 'Will formatting be preserved?', a: 'No. You get the translated text on screen and as a new text-only PDF; the original layout and images are not rebuilt.' },
      { q: 'Is my document uploaded?', a: 'This is the one Slate PDF tool that sends data online: the extracted text goes to a free public translation service. Do not use it for confidential documents.' },
    ],
  },
  'heic-to-pdf': {
    title: 'HEIC to PDF — Convert Apple HEIC Images to PDF Free',
    h1: 'HEIC to PDF: Convert Apple Photos to PDF Free',
    description: 'Convert HEIC and HEIF photos from iPhone and iPad to PDF, one PDF per photo at full resolution. Free, browser-based, no upload required.',
    keywords: ['heic to pdf', 'convert heic to pdf', 'heif to pdf', 'iphone photo to pdf', 'heic converter', 'convert heic to pdf mac', 'heic to pdf on mac', 'convert heic to pdf on mac'],
    faqs: [
      { q: 'What is a HEIC file?', a: 'HEIC (High Efficiency Image Container) is the default image format used by iPhones and iPads since iOS 11. It offers better compression than JPEG but is not universally supported by all software.' },
      { q: 'Can I convert HEIC to PDF on my phone?', a: 'Yes. The browser-based tool works on iPhone and Android. Open it in Safari or Chrome, select your HEIC photos, and download the PDF.' },
      { q: 'Does conversion reduce image quality?', a: 'Very little. Each photo keeps its full resolution but is re-encoded as a high-quality JPEG (92%) inside the PDF, because PDF cannot store HEIC directly. The difference is hard to see.' },
    ],
  },
  'webp-to-pdf': {
    title: 'WebP to PDF — Convert WebP Images to PDF Free Online',
    h1: 'WebP to PDF: Convert WebP Images to PDF Free',
    description: 'Convert WebP images to PDF documents in your browser. Free, no sign-up, no watermarks. Supports batch conversion with original quality preservation.',
    keywords: ['webp to pdf', 'convert webp to pdf', 'webp to pdf converter', 'webp image to pdf', 'convert webp to pdf free'],
    faqs: [
      { q: 'What is a WebP file?', a: 'WebP is a modern image format developed by Google that provides superior compression for images on the web. It is widely used in web design and online content.' },
      { q: 'Does converting WebP to PDF reduce quality?', a: 'No. Each WebP is decoded and stored losslessly (as PNG) at its full pixel resolution, centred on an A4 page and scaled down only if it is larger than the page.' },
      { q: 'Can I convert multiple WebP files at once?', a: 'Yes. Select several WebP images and each becomes its own PDF; download them one by one or as a ZIP. For one multi-page PDF, use JPG to PDF, which also accepts WebP.' },
    ],
  },
  'tiff-to-pdf': {
    title: 'TIFF to PDF — Convert TIFF Images to PDF Free Online',
    h1: 'TIFF to PDF: Convert TIFF Images to PDF Free',
    description: 'Convert TIFF and TIF images from scanners and fax machines to PDF documents. Multi-page TIFFs become multi-page PDFs. Free, no upload.',
    keywords: ['tiff to pdf', 'convert tiff to pdf', 'tif to pdf', 'tiff to pdf converter', 'multi-page tiff to pdf'],
    faqs: [
      { q: 'Does this support multi-page TIFF files?', a: 'Yes. Multi-page TIFF files are split into individual pages, each becoming a separate page in the resulting PDF.' },
      { q: 'What TIFF compression types are supported?', a: 'The tool handles uncompressed, LZW, and PackBits TIFF files. JPEG-compressed TIFFs are also supported.' },
      { q: 'Can I convert multiple TIFF files at once?', a: 'Yes. Select several TIFF files and each becomes its own PDF containing all of its pages. Download them one by one or as a ZIP, then use Merge PDF if you want a single file.' },
      { q: 'Can I convert a TIF file to PDF?', a: 'Yes. TIF and TIFF are the same format with different extensions — the tool reads both, including multi-page files.' },
      { q: 'Will my scanned TIFF stay searchable after converting?', a: 'No — a TIFF is a picture of text, and so is the PDF made from it. Run the converted PDF through OCR PDF to add a searchable text layer.' },
    ],
  },
  'svg-to-pdf': {
    title: 'SVG to PDF — Convert SVG Vector Images to PDF Free',
    h1: 'SVG to PDF: Convert Vector Images to PDF Free',
    description: 'Convert SVG vector images to PDF in your browser — logos, icons and diagrams stay sharp at any size. Free, no upload, no sign-up.',
    keywords: ['svg to pdf', 'convert svg to pdf', 'svg to pdf converter', 'svg image to pdf', 'vector to pdf'],
    faqs: [
      { q: 'Does converting SVG to PDF preserve vector quality?', a: 'No — the SVG is rendered to a high-resolution image (up to 3x its own size) and placed on a page of the original dimensions, so it stays sharp on screen and in print but is no longer editable vector art. For true vector output, export to PDF from a vector editor such as Inkscape or Illustrator.' },
      { q: 'Can I convert SVG files with external resources?', a: 'SVGs that reference external images or fonts may not render completely. Self-contained SVGs with embedded resources work best.' },
      { q: 'Is this free to use?', a: 'Yes. SVG to PDF conversion is completely free with no daily limit, no watermarks, and no sign-up required.' },
      { q: 'Can I convert an SVG logo to PDF?', a: 'Yes — that is the most common use. The logo is rendered at up to three times its own size into a sharp, high-resolution image on a page the size of the original, so it prints cleanly.' },
    ],
  },
  'epub-to-pdf': {
    title: 'EPUB to PDF Converter: Convert EPUB to PDF Online Free',
    h1: 'EPUB to PDF: Convert Ebooks to PDF Free',
    description: 'Convert EPUB ebooks to PDF documents in your browser. Choose between an image-based layout or a selectable-text output. Free, no software installation.',
    keywords: ['epub to pdf', 'convert epub to pdf', 'epub to pdf converter', 'convert epub to pdf online', 'epub file convert to pdf', 'ebook to pdf', 'epub to pdf free'],
    faqs: [
      { q: 'What is an EPUB file?', a: 'EPUB (Electronic Publication) is a widely-used ebook format supported by most e-readers and reading apps. It contains HTML-based content with CSS styling.' },
      { q: 'What is the difference between design and text mode?', a: 'Exact design mode renders each chapter as an image, keeping its layout, images and inline styling; linked stylesheets and embedded custom fonts are not loaded, so those parts fall back to default fonts and styles. Selectable text mode extracts the text content and reflows it into a clean, selectable-text PDF.' },
      { q: 'Does this work with DRM-protected EPUBs?', a: 'No. DRM-protected EPUBs cannot be converted. Only unprotected EPUB files are supported.' },
    ],
  },
  'pdf-to-text': {
    title: 'PDF to Text — Extract Text from PDF Free',
    h1: 'PDF to Text: Extract Text From PDF Free',
    description: 'PDF to Text free: extract all the text from a PDF into a plain .txt file, with an optional heading per page. No sign-up, no upload.',
    keywords: ['pdf to text', 'extract text from pdf', 'pdf to txt', 'convert pdf to text', 'pdf text extractor'],
    faqs: [
      { q: 'What does the .txt file contain?', a: 'The text of every page, in page order. Turn on page headings to get a "Page N" line before each page, which makes long documents easier to navigate.' },
      { q: 'Does this work on scanned PDFs?', a: 'Only if the scan has a text layer. A plain photo-scan has no text to extract and comes out empty — run OCR PDF on it first, then convert the searchable result to text.' },
      { q: 'Is my PDF uploaded to extract the text?', a: 'No. The text is read from the PDF in your browser, so the file never leaves your device.' },
    ],
  },
  'extract-images': {
    title: 'Extract Images from PDF — Save Photos as PNG Free',
    h1: 'Extract Images From PDF Free',
    description: 'Pull the photos, logos and figures out of a PDF and save them as PNG files. Free, no sign-up, the PDF never leaves your browser.',
    keywords: ['extract images from pdf', 'pdf image extractor', 'save images from pdf', 'extract photos from pdf'],
    faqs: [
      { q: 'What quality are the extracted images?', a: 'Full embedded quality — the image is saved exactly as it sits inside the PDF, as a PNG. Nothing is re-compressed or downscaled.' },
      { q: 'What if my PDF is a scan?', a: 'A scanned page is one big image, so you get that whole page image back. For real text pages, each embedded photo, logo and figure is extracted separately.' },
      { q: 'Is my PDF uploaded to extract the images?', a: 'No. The images are pulled out of the PDF in your browser, so the file never leaves your device.' },
    ],
  },
  'pdf-to-html': {
    title: 'PDF to HTML — Convert PDF to a Web Page Free',
    h1: 'PDF to HTML: Convert PDF to a Web Page Free',
    description: 'Turn a PDF into a plain HTML page, one section per PDF page, free in your browser. No sign-up, no upload: the text never leaves your device.',
    keywords: ['pdf to html', 'convert pdf to html', 'how to convert pdf to html', 'pdf to webpage', 'pdf to html converter'],
    faqs: [
      { q: 'Will the HTML look like the PDF?', a: 'No. It moves the words, not the layout: each PDF page becomes a section with its text as paragraphs. Images and exact formatting are not carried over.' },
      { q: 'What can I do with the HTML file?', a: 'Open it in any browser, paste it into a website or a content editor, or use it as the starting point for a web page built from a document.' },
      { q: 'Is my PDF uploaded to convert it to HTML?', a: 'No. The text is extracted and the HTML is built in your browser, so the PDF never leaves your device.' },
    ],
  },
  'pdf-to-epub': {
    title: 'PDF to EPUB — Convert PDF to EPUB Free, No Upload',
    h1: 'PDF to EPUB: Convert PDF to EPUB Ebooks Free',
    description: 'Convert a PDF to EPUB free in your browser: a reflowable ebook for Kindle, Kobo and Apple Books, with chapters and a table of contents. No upload, no sign-up.',
    keywords: ['pdf to epub', 'convert pdf to epub', 'pdf to epub free', 'pdf to ebook', 'pdf to epub converter'],
    faqs: [
      { q: 'Will the EPUB work on my Kindle?', a: 'Yes. Amazon’s Send to Kindle accepts EPUB files directly, and Kobo, Apple Books and Google Play Books read EPUB natively. The file is a standard EPUB 3 book.' },
      { q: 'Does converting keep the images?', a: 'Text pages keep their text; embedded photos and figures are not carried over. A scanned page with no text becomes a page image instead, so nothing comes out empty.' },
      { q: 'Is my PDF uploaded to convert it?', a: 'No. The EPUB is built in your browser from the text read out of your PDF, so the file never leaves your device.' },
    ],
  },
  'edit-metadata': {
    title: 'Edit PDF Metadata — Change Title, Author & Keywords',
    h1: 'Edit PDF Metadata: Change Title, Author and Keywords',
    description: 'Edit PDF metadata free in your browser: change a PDF title, author, subject and keywords, then download the updated file. No sign-up, no upload.',
    keywords: ['edit pdf metadata', 'how to edit pdf metadata', 'change pdf title', 'pdf metadata editor', 'edit pdf properties'],
    faqs: [
      { q: 'Where does the title show up?', a: 'In the PDF reader tab or title bar, in file searches, and in search results when the PDF is indexed. A clear title helps people find the document.' },
      { q: 'Does editing metadata change the document itself?', a: 'No. The pages, text and images stay exactly as they are — only the information stored about the document changes.' },
      { q: 'Can I clear a field?', a: 'Yes. Leave a field empty and save — that value is removed from the PDF.' },
    ],
  },
  'flatten-pdf': {
    title: 'Flatten PDF: Make Form Fields Permanent Free',
    h1: 'Flatten PDF: Make Form Fields Permanent Free',
    description: 'Bake a PDF\'s form fields permanently into the page and strip annotations, so answers can no longer be changed. Free, no upload.',
    keywords: ['flatten pdf', 'flatten pdf form', 'what does flattened pdf mean', 'flattened pdf', 'make pdf non editable', 'flatten pdf online'],
    faqs: [
      { q: 'What happens to the form fields?', a: 'Their values are drawn into the page itself and the fields are removed, so the filled-in answers can no longer be edited or cleared.' },
      { q: 'What happens to comments and highlights?', a: 'They are removed, because they cannot be baked into the page without turning it into an image. Links are kept.' },
      { q: 'Does flattening change the text?', a: 'No. The text stays real, selectable text — nothing is rasterised into an image.' },
    ],
  },
  'fill-pdf-form': {
    title: 'Fill PDF Form — Fill In a PDF Form Online Free',
    h1: 'Fill PDF Form Online Free',
    description: 'Fill in a PDF form in your browser — text fields, tick boxes and dropdowns — and save the completed copy. Free, no sign-up, no upload.',
    keywords: ['fill pdf form', 'fill out pdf form online', 'pdf form filler', 'complete pdf form'],
    faqs: [
      { q: 'Which fields can I fill?', a: 'Text fields, tick boxes, dropdown lists and radio groups. Buttons and signature fields cannot be filled here — use Sign PDF for signatures.' },
      { q: 'It says the PDF has no fillable fields. Why?', a: 'The PDF is a flat scan or a printed form with no interactive fields. Only PDFs built with real form fields can be filled — a scanned form needs OCR first, and even then it stays a picture of a form.' },
      { q: 'Can I lock the answers afterwards?', a: 'Yes. Run the filled PDF through Flatten PDF and the answers become permanent.' },
    ],
  },
  'create-fillable-pdf': {
    title: 'Create Fillable PDF: Make a PDF Fillable Online Free',
    h1: 'Create Fillable PDF Forms Online Free',
    description: 'Turn any PDF into a fillable form online free: add text fields, tick boxes, dropdowns and radio buttons in your browser. No upload, no account.',
    keywords: ['create fillable pdf', 'how to create a fillable pdf', 'create a fillable pdf form', 'make pdf fillable', 'making fillable pdf', 'add form fields to pdf'],
    faqs: [
      { q: 'Can I fill in the fields I create?', a: 'Yes. The output is a standard PDF form — open it in any PDF reader, or fill it in here with Fill PDF Form, and save the completed copy.' },
      { q: 'Does it detect the blank lines in my form?', a: 'No. Fields are placed where you click on the page — there is no automatic detection. If your form is a scan, the fields still work, but you place them by eye.' },
      { q: 'Is my PDF uploaded?', a: 'No. The fields are added entirely in your browser, so the PDF never leaves your device.' },
    ],
  },
  'annotate-pdf': {
    title: 'Annotate PDF Online Free: Highlight, Draw and Comment',
    h1: 'Annotate PDF Online Free',
    description: 'Annotate a PDF online free: highlight, underline, strike through, add comments and draw. Real PDF annotations, made in your browser, no upload.',
    keywords: ['annotate pdf', 'how to annotate a pdf', 'annotate pdf online', 'pdf annotator', 'highlight pdf', 'comment on pdf', 'mark up pdf', 'add image to pdf', 'add text to pdf'],
    faqs: [
      { q: 'Will my annotations show up in Adobe Acrobat?', a: 'Yes. They are saved as standard PDF annotations — highlights, underlines, strike-throughs, comments, pen drawings and boxes — so Acrobat, Preview and other readers list them as comments you can open, edit or delete.' },
      { q: 'Can I annotate a scanned PDF?', a: 'Yes. On a scanned page there is no text to snap to, so the highlighter marks the area you drag over. Comments, the pen and boxes work on any page.' },
      { q: 'Can someone remove my annotations?', a: 'Yes. Annotations sit on top of the page, so anyone with a PDF reader can delete them. If the marks must be permanent, print the annotated file to a new PDF (Ctrl + P, then Save as PDF), which draws them into the page. Do not run it through Flatten PDF: that tool removes annotations rather than keeping them.' },
      { q: 'Is my PDF uploaded?', a: 'No. The annotations are added entirely in your browser, so the PDF never leaves your device.' },
    ],
  },
  'text-to-pdf': {
    title: 'Text to PDF Converter: Convert Text and TXT to PDF Free',
    h1: 'Text to PDF: Turn Plain Text Into a PDF Free',
    description: 'Type or paste plain text and turn it into a PDF document in your browser. Free, no sign-up, no upload, no watermark, with clean A4 output. No account needed.',
    keywords: ['text to pdf', 'txt to pdf', 'convert text to pdf', 'convert text to pdf online free', 'convert txt to pdf', 'how to convert text to pdf', 'plain text to pdf'],
    faqs: [
      { q: 'Can I format the text?', a: 'No. This tool turns plain text into a clean PDF — headings and bold are not carried over. For styled documents, use Word to PDF or HTML to PDF instead.' },
      { q: 'What about long text?', a: 'It flows across as many pages as it needs, with a title on the first page if you add one.' },
      { q: 'Is my text uploaded?', a: 'No. The PDF is built in your browser, so the text never leaves your device.' },
    ],
  },
  'header-footer': {
    title: 'Add Header & Footer to PDF Free, No Upload',
    h1: 'Add Header and Footer to PDF Free',
    description: 'Stamp a header and footer line — with optional page numbers — on every page of a PDF. Free, no sign-up, no upload.',
    keywords: ['add header footer pdf', 'header footer pdf', 'add footer to pdf', 'stamp header pdf'],
    faqs: [
      { q: 'Can I add only a header, or only a footer?', a: 'Yes. Leave the other field empty and only the one you filled in is stamped.' },
      { q: 'Where does the text go?', a: 'Left, centre or right, at the top or bottom of every page. The text is drawn on top of the page — it does not push the existing content around.' },
      { q: 'Can I add page numbers too?', a: 'Yes. Tick "Add page numbers to the footer" and each page gets a "1 of 12" style number next to your footer text.' },
    ],
  },
  'bates-numbering': {
    title: 'Bates Numbering — Stamp Sequential Numbers on PDF',
    h1: 'Bates Numbering: Stamp Sequential Numbers on PDF',
    description: 'Bates-stamp every page of a PDF with a prefix and a zero-padded running number. Free, no sign-up, no upload, and the file never leaves your browser.',
    keywords: ['bates numbering', 'bates numbering pdf', 'bates stamp pdf', 'bates numbers pdf', 'number pdf pages sequentially'],
    faqs: [
      { q: 'What is Bates numbering?', a: 'A way of stamping every page of a document set with a unique sequential number — for example EXHIBIT-00042 — so pages can be identified and referenced in legal and discovery work.' },
      { q: 'Can I choose the prefix and the starting number?', a: 'Yes. Set any prefix, the number to start from, how many digits to pad to, and where on the page the stamp goes.' },
      { q: 'Does it change the document?', a: 'No. The stamp is added on top of each page; the existing content is untouched.' },
    ],
  },
  'alternate-mix': {
    title: 'Alternate & Mix PDF — Interleave Two PDFs Free',
    h1: 'Alternate Mix PDF: Interleave Two PDFs Free',
    description: 'Interleave the pages of two PDFs, page 1 of each, then page 2 of each, into one file. Free, no sign-up, no upload, and nothing leaves your browser.',
    keywords: ['alternate mix pdf', 'interleave pdf pages', 'how to interleave pages from two pdfs', 'mix pdf pages', 'merge pdf alternating'],
    faqs: [
      { q: 'What if the two PDFs have different lengths?', a: 'The shorter one runs out first; the longer one remaining pages go at the end, in order.' },
      { q: 'Which document comes first?', a: 'The first document you add supplies page 1, the second supplies page 2, and they keep alternating from there.' },
      { q: 'What is this used for?', a: 'Combining two versions of a document page by page, interleaving questions and answers, or merging front and back scans into reading order.' },
    ],
  },
  'pdf-to-png': {
    title: 'PDF to PNG — Convert PDF Pages to PNG Free',
    h1: 'PDF to PNG: Convert PDF Pages to PNG Free',
    description: 'PDF to PNG free: convert every page of a PDF to a PNG image at 144 or 216 DPI. No sign-up, no watermarks, and the PDF never leaves your browser.',
    keywords: ['pdf to png', 'convert pdf to png', 'pdf to png free', 'pdf pages to png images'],
    faqs: [
      { q: 'What resolution will the PNGs be?', a: 'Pages are rendered at 144 DPI (Standard) or 216 DPI (High), whatever the source. High gives sharper text and larger files.' },
      { q: 'What is the difference from PDF to JPG?', a: 'PNG is lossless, so it keeps sharp edges and text crisp; JPG files are smaller. Use PNG when you need exact pixels, JPG when you need small files.' },
      { q: 'Is my PDF uploaded to convert it to PNG?', a: 'No. Each page is rendered to an image in your browser, so the PDF never leaves your device.' },
    ],
  },
  'grayscale-pdf': {
    title: 'Grayscale PDF — Convert PDF to Black & White Free',
    h1: 'Grayscale PDF: Convert PDF to Black and White Free',
    description: 'Convert a PDF to grayscale free in your browser: turn every colour page into shades of grey for cheaper printing. No sign-up, no upload. No account needed.',
    keywords: ['grayscale pdf', 'convert pdf to black and white', 'pdf to grayscale', 'how to convert a pdf to grayscale', 'make pdf black and white'],
    faqs: [
      { q: 'Will the text still be selectable?', a: 'No. Pages are rebuilt as black-and-white images, so the text becomes part of the image. Use it for printing or sharing, not for editing text afterwards.' },
      { q: 'Does it work on scanned PDFs?', a: 'Yes. Scanned pages are already images, so they convert cleanly — often the whole point, for printing or faxing.' },
      { q: 'Is my PDF uploaded?', a: 'No. The conversion runs entirely in your browser, so the PDF never leaves your device.' },
    ],
  },
  'invert-pdf': {
    title: 'Invert PDF Online Free — Invert PDF Colours, No Upload',
    h1: 'Invert PDF Colours Online Free',
    description: 'Invert a PDF online free: flip every page’s colours — dark pages turn light, light pages turn dark. Your file never leaves your browser — no upload, no account.',
    keywords: ['invert pdf', 'invert pdf colours', 'invert pdf colors', 'reverse pdf colours'],
    faqs: [
      { q: 'Will the text still be selectable?', a: 'No. Pages are rebuilt as inverted images, so the text becomes part of the image. Use it for reading on dark screens or printing, not for editing text afterwards.' },
      { q: 'Does it work on scanned PDFs?', a: 'Yes. Scanned pages are already images, so they invert cleanly — a dark scan becomes light and easy to read.' },
      { q: 'Is my PDF uploaded?', a: 'No. The inversion runs entirely in your browser, so the PDF never leaves your device.' },
    ],
  },
  'resize-pdf': {
    title: 'Resize PDF Online Free — A4, Letter, A3, Custom Size',
    h1: 'Resize PDF Pages Online Free',
    description: 'Resize a PDF online free: change every page to A4, Letter, A3, A5 or a custom size. Content is scaled to fit, centred. No upload, no sign-up.',
    keywords: ['resize pdf', 'change pdf page size', 'pdf to a4', 'pdf to letter size', 'resize pdf pages'],
    faqs: [
      { q: 'What is the difference from Crop PDF?', a: 'Crop trims the margins of a page; Resize changes the page size itself — A4, Letter, A3, A5 or any custom size — and scales the content to fit.' },
      { q: 'Will the text stay selectable?', a: 'Yes. Pages are re-laid-out, not re-rendered, so text and vectors stay intact.' },
      { q: 'Can I set a custom size?', a: 'Yes. Choose Custom and enter the width and height in millimetres.' },
    ],
  },
  'deskew-pdf': {
    title: 'Deskew PDF — Straighten Tilted Scanned Pages Free',
    h1: 'Deskew PDF: Straighten Tilted Scanned Pages Free',
    description: 'Straighten tilted scanned pages. The tilt is detected automatically, or set it by hand with the slider. Free, no upload, no sign-up.',
    keywords: ['deskew pdf', 'straighten pdf', 'fix skewed pdf', 'deskew scanned pdf', 'rotate pdf pages straight'],
    faqs: [
      { q: 'How does it detect the tilt?', a: 'It reads the first pages and finds the angle where the text lines are straightest, then offers that angle on the slider. You can adjust it by hand if it looks wrong.' },
      { q: 'Will the text still be selectable?', a: 'No. Pages are rebuilt as straightened images, so the text becomes part of the image. Use it for scanned pages, where there is no selectable text anyway.' },
      { q: 'How far can it straighten?', a: 'Up to 10 degrees either way, which covers almost every badly-fed scanner page.' },
    ],
  },
  'remove-blank-pages': {
    title: 'Remove Blank Pages — Delete Blank PDF Pages Free',
    h1: 'Remove Blank Pages From PDF Free',
    description: 'Find and delete the blank pages in a PDF, the ones scanners add by mistake, in a single pass. Free, no sign-up, no upload, in your browser. No account needed.',
    keywords: ['remove blank pages pdf', 'delete blank pages pdf', 'remove blank pages from pdf', 'clean scanned pdf'],
    faqs: [
      { q: 'How does it know a page is blank?', a: 'It renders each page and measures how much ink is on it. Pages below the threshold are listed before anything is removed, so you see exactly what will go.' },
      { q: 'Will it remove a page that only has a page number?', a: 'Not on the Balanced setting — a page number counts as ink. If it still removes a page you wanted, use Strict and run it again.' },
      { q: 'Is my PDF uploaded?', a: 'No. Detection and removal run entirely in your browser.' },
    ],
  },
  'n-up-pdf': {
    title: 'N-up PDF — Put Multiple Pages on One Sheet Free',
    h1: 'N-up PDF: Multiple Pages on One Sheet Free',
    description: 'Put 2, 4, 6 or 9 PDF pages on each sheet, for booklets and handouts. Free, no sign-up, no upload.',
    keywords: ['n-up pdf', '2-up pdf', '4-up pdf', 'multiple pages per sheet pdf', 'pdf booklet'],
    faqs: [
      { q: 'What size are the sheets?', a: 'Each sheet stays the size of the first page of your PDF — usually A4 or Letter. Source pages are scaled to fit their cell.' },
      { q: 'Will the text stay readable?', a: 'Yes. Pages are re-laid-out, not re-rendered, so text and vectors stay sharp. At 9-up the print is small, as it should be.' },
      { q: 'Can I choose the order?', a: 'Pages run left to right, top to bottom, in the original order.' },
    ],
  },
  'add-blank-page': {
    title: 'Add Blank Page — Insert Pages into a PDF Free',
    h1: 'Add Blank Page to PDF Free',
    description: 'Insert blank pages — or every page of another PDF — into a PDF, at the start, the end, after every page, or after a chosen page. Free, no upload.',
    keywords: ['add blank page pdf', 'insert page pdf', 'insert blank page into pdf', 'add pages to pdf'],
    faqs: [
      { q: 'Where can the blank page go?', a: 'At the start, at the end, after every page, or after any page number you choose.' },
      { q: 'How do I insert pages from another PDF?', a: 'Choose "Pages from another PDF", add the second file after the first, and pick where its pages go.' },
      { q: 'What size is the blank page?', a: 'The same size as the first page of your PDF.' },
    ],
  },
};

/** Generate full metadata for a tool page. */
export function generateToolMetadata(slug: string): Metadata {
  const tool = getToolBySlug(slug);
  const seo = toolSeo[slug];
  
  if (!tool || !seo) {
    return {
      title: 'PDF Tool',
      description: 'Free PDF tool that runs in your browser.',
    };
  }

  const url = `/tools/${slug}`;
  
  return {
    title: pageTitle(seo.title),
    description: seo.description,
    keywords: seo.keywords,
    alternates: { canonical: url, languages: languageAlternates({ kind: 'tool', slug }) },
    openGraph: {
      type: 'website',
      title: seo.title,
      description: seo.description,
      url,
      siteName: SITE_NAME,
      images: [{ url: toolOgImage('en', slug), width: 1200, height: 630, alt: `${SITE_NAME} — ${tool.name}` }],
    },
    twitter: {
      card: 'summary_large_image',
      title: seo.title,
      description: seo.description,
      images: [toolOgImage('en', slug)],
    },
  };
}

/** Get FAQs for a tool page (for schema markup). */
export function getToolFaqs(slug: string): { q: string; a: string }[] {
  return toolSeo[slug]?.faqs ?? [];
}

/** Get related tools for internal linking. */
export function getRelatedTools(slug: string, count = 4): { slug: string; name: string; description: string }[] {
  const tool = getToolBySlug(slug);
  if (!tool) return [];
  
  return tools
    .filter(t => t.slug !== slug && t.category === tool.category)
    .slice(0, count)
    .map(t => ({ slug: t.slug, name: t.name, description: t.description }));
}

/** Raw SEO record for a tool (title, description, keywords, FAQs). */
export function getToolSeo(slug: string) {
  return toolSeo[slug];
}

/** Descriptive keyword-first H1 for a tool page, or undefined when unset. */
export function getToolH1(slug: string): string | undefined {
  return toolSeo[slug]?.h1;
}

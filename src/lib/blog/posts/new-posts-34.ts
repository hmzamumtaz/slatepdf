import type { BlogPost } from '../types';

/**
 * How to create a fillable PDF form (SERP checked 2026-12-01, Quora keyword
 * strategy — seed keyword "pdf", USA, informational, very easy, top 3).
 *
 * Winnability gate: PASSES. For "how to create a fillable pdf form" the
 * top 5 is housingbasics.com, ironpdf.com, ironpdf.com, pdf.net and
 * adobe.com — Adobe only at #5, and the top result is a housing blog,
 * not a PDF brand at all. No big PDF brand dominates the top 5. The
 * differentiator is a real tool: add real AcroForm fields to any PDF,
 * free, no upload, no sign-up — the housing blog and the developer
 * docs do not give the reader a working form maker.
 *
 * Intent: informational how-to + tool/action. Winning format: steps
 * plus a field-type guide (text, tick box, dropdown, radio) and a
 * comparison against Adobe Acrobat and upload-based converters.
 * PAA-style questions: is it free, will the fields work in other
 * readers, does it detect blank lines, can I fill in the form I made,
 * does it work on scanned PDFs. Verified facts used below: a PDF form
 * field is an AcroForm field — text, checkbox, dropdown and radio are
 * standard field types that any PDF reader understands; Adobe Acrobat
 * is the paid reference implementation; upload-based converters send
 * the file to a server to process it.
 */
export const newPosts34: BlogPost[] = [
  {
    slug: 'how-to-create-a-fillable-pdf-form',
    title: 'How to Create a Fillable PDF Form (Free, No Upload)',
    description: 'Learn how to create a fillable PDF form free in your browser: add text fields, tick boxes, dropdowns and radio buttons to any PDF. No upload, no account.',
    keyword: 'how to create a fillable pdf form',
    category: 'Editing & Signing',
    published: '2026-12-01',
    tool: 'create-fillable-pdf',
    experience: 'I have made fillable forms for job applications and intake sheets, and the field I reach for first is the text field, since most answers are names, dates or short replies. I test the finished form by opening it in a plain reader and tabbing through the fields, because a form that only works in one app is not a form I can send out.',
    blocks: [
      { type: 'p', text: 'If you need to know how to create a fillable PDF form, you do not need Adobe Acrobat or a paid converter. A fillable PDF is an ordinary PDF with real form fields built into it — the kind of fields a reader can click into and type in, tick, or pick from a list. The form still looks like your document, it still opens in any PDF reader, and the person who receives it can fill it in without printing it, without scanning it and without installing anything. Here is how to create a fillable PDF form free in your browser with Slate PDF — no upload, no account, no watermark — and what each field type is for, so the form you send out actually works for the person filling it in.' },
      { type: 'h2', text: 'How to create a fillable PDF form' },
      { type: 'p', text: 'To create a fillable PDF form, open the Create Fillable PDF tool, add your PDF, and click on the page where each field should go. Choose text fields for names and dates, tick boxes for yes-or-no answers, dropdowns for a set list of choices, and radio buttons when only one option applies. Click Create Fillable PDF and download the form.' },
      { type: 'steps', items: [
        'Open the [Create Fillable PDF](/tools/create-fillable-pdf) tool and add your PDF.',
        'Pick a field type, give it a name, and click on the page to place it. Repeat for every field you need.',
        'Click Create Fillable PDF and download the form.',
      ] },
      { type: 'h2', text: 'Which field type should you use?' },
      { type: 'p', text: 'A form that asks for a name and a form that asks for a yes-or-no answer need different fields, and picking the wrong one is the most common reason a fillable form feels broken. A text field left where a tick box belongs means the person types "yes" instead of ticking, and a dropdown used where free text belongs means they cannot write the answer they actually have. Four field types cover almost every form you will ever make.' },
      { type: 'h3', text: 'Four field types, four jobs' },
      { type: 'table', head: ['Field type', 'What the person does', 'Use it for'], rows: [
        ['Text field', 'Types free text', 'Names, dates, addresses, amounts, notes'],
        ['Tick box', 'Ticks or unticks it', 'Yes-or-no answers, agreements, checklists'],
        ['Dropdown', 'Picks one item from a list', 'Country, department, payment method, any fixed list'],
        ['Radio button', 'Picks one option from a group', 'Choose exactly one: male or female, small, medium or large'],
      ] },
      { type: 'h2', text: 'Text fields, tick boxes, dropdowns and radio buttons — in plain words' },
      { type: 'p', text: 'A text field is a blank box the person types into: a name, an email address, a date, a short answer. Use it anywhere the answer cannot be guessed in advance. A tick box is a small square that is either ticked or empty, and it is the right choice for every yes-or-no question — "I agree to the terms", "send me a copy", "I have read the instructions". A dropdown shows one answer and hides the rest until it is opened, which keeps a long form short: a list of fifty countries takes up one line instead of fifty. Radio buttons are the opposite — the options are all visible at once, and only one of them can be picked, which is right when the choice is small and the person should see all of it before deciding. If two answers can both be true, use tick boxes, not radio buttons; radio buttons force a single choice, and that is exactly what makes them wrong for "tick all that apply".' },
      { type: 'h2', text: 'Create Fillable PDF vs Adobe Acrobat vs online converters' },
      { type: 'p', text: 'There are three ways to make a form fillable, and they are not equal. Adobe Acrobat is the reference tool — it does everything, including detecting blank lines automatically — but it is paid software you have to install, and the free Reader cannot create fields at all. Upload-based online converters are free and need no install, but they send your document to someone else’s server to add the fields, and the file you get back is a copy they have held. Slate PDF sits in the middle: it adds the same standard fields, in your browser, without the file ever leaving your device, and it costs nothing. The one thing it does not do is detect the blank lines for you — you place each field by clicking on the page, which takes a minute on a short form and a few minutes on a long one.' },
      { type: 'h3', text: 'How the three options compare' },
      { type: 'table', head: ['Method', 'Cost', 'Uploads your file', 'Detects blank lines', 'Needs installing'], rows: [
        ['Create Fillable PDF', 'Free', 'No', 'No — you place fields by clicking', 'No'],
        ['Adobe Acrobat', 'Paid', 'No', 'Yes', 'Yes'],
        ['Online converter', 'Free', 'Yes', 'Sometimes', 'No'],
      ] },
      { type: 'h2', text: 'Why create a fillable form in your browser instead of uploading it' },
      { type: 'p', text: 'A form is rarely a public document. It is a job application, a medical intake sheet, a tenancy agreement, a school permission slip — pages full of the kind of personal details you would not hand to a stranger. Most free converters upload your file to their servers to process it, and that is fine for a public handout and a bad idea for anything with names, addresses or signatures in it. Slate PDF adds the fields inside your browser, so the file never leaves your device. There is no account, no watermark and no daily limit, and it works on Windows, Mac, Linux, iPhone and Android. Run this test if you are unsure a site is really local: open its form maker, turn off your wifi, and try to place a field. With Slate PDF the job still works; with an upload-based converter it stops at the first step. Never upload a confidential document to a converter you have not checked this way.' },
      { type: 'h2', text: 'How do I fill in a PDF form I created?' },
      { type: 'p', text: 'Once you have created the form, it is a standard PDF form — the same kind Adobe Acrobat makes — so it opens and works in any PDF reader: Adobe Acrobat Reader, Preview on Mac, Chrome’s built-in viewer, or your phone’s PDF app. The person who receives it clicks a field and types, ticks or picks, then saves the filled-in copy. If you want to fill it in yourself right away, open it here with [Fill PDF Form](/tools/fill-pdf-form): it lists every field in the document, you type the answers, and you save the completed copy. If you are filling in a form someone else sent you, read [how to fill out a PDF form](/blog/how-to-fill-out-a-pdf-form) — the steps are the same, and the form does not need to have been made with Slate PDF.' },
      { type: 'h2', text: 'What creating a fillable PDF cannot do' },
      { type: 'h3', text: 'Four limits to know first' },
      { type: 'list', items: [
        'It cannot detect the blank lines in your form — you place each field where you click. If your PDF already has form fields, do not rebuild it: open it with [Fill PDF Form](/tools/fill-pdf-form) and fill it in directly.',
        'It cannot add validation rules or calculations — a field will accept any text you type, and it will not add up numbers or check an email address looks right.',
        'It cannot change the layout of your document — the fields sit on top of the pages as they are. If the form needs wider lines or more space, fix the document first and add the fields after.',
        'It cannot make a scanned form searchable or editable — the fields still work on a scan, but you place them by eye, and the text underneath stays a picture. If you need the text as well, read [how to sign a PDF electronically](/blog/how-to-sign-a-pdf-electronically) for the signing side, and keep the original scan as your record.',
      ] },
    ],
    faqs: [
      { q: 'Is creating a fillable PDF free?', a: 'Yes. The fields are added in your browser, it is free, and it needs no account. There is no watermark and no daily limit.' },
      { q: 'Will the form fields work in Adobe Acrobat and other readers?', a: 'Yes. The output is a standard PDF form with real AcroForm fields, so it opens and works in Adobe Acrobat Reader, Preview, Chrome and any other PDF reader.' },
      { q: 'Does it detect the blank lines in my form automatically?', a: 'No. Fields are placed where you click on the page — there is no automatic detection. If your PDF already has form fields, open it with Fill PDF Form instead of rebuilding it.' },
      { q: 'Can I fill in the form I just created?', a: 'Yes. Open the finished form in any PDF reader, or fill it in here with Fill PDF Form, and save the completed copy.' },
      { q: 'Does it work on scanned PDFs?', a: 'Yes. The fields are added on top of the scanned pages and work normally, but you place them by eye because the text underneath is a picture, not real text.' },
    ],
    related: ['how-to-fill-out-a-pdf-form', 'how-to-sign-a-pdf-electronically', 'how-to-flatten-a-pdf'],
  },
];

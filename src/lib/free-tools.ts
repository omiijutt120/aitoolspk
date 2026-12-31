/**
 * Free browser tools restored at their original /tools/<slug>/ URLs.
 *
 * These pages earned the site's only clicks before they were deleted in a
 * rebuild (GSC pull 2026-12-27). They are restored as genuinely working
 * client-side utilities: every tool runs entirely in the visitor's browser,
 * nothing is uploaded to a server. The three "downloader" URLs are restored
 * as honest explainers instead of fake downloaders — see `explainer: true`.
 */
export type FreeTool = {
  slug: string;
  name: string;
  title: string;
  description: string;
  intro: string;
  category: 'Image' | 'Text' | 'Developer' | 'Everyday';
  howTo: string[];
  faqs: { question: string; answer: string }[];
  /** Related paid collection to link to, when one honestly fits. */
  collection?: { slug: string; label: string };
  explainer?: boolean;
  restored: string;
};

export const FREE_TOOLS_RESTORED = '2026-12-27';

export const freeTools: FreeTool[] = [
  {
    slug: 'background-remover',
    name: 'Background Remover',
    title: 'Free Background Remover — White/Blue',
    description:
      'Remove a solid background or replace it with white, blue, red or any colour for form photos. Free, no sign-up, and your image never leaves your device.',
    intro:
      'Upload a photo taken against a plain, solid background — a white wall, a sheet, a studio backdrop — and this tool keys that colour out to transparency, then lets you download a PNG with a transparent background. It is a colour-key remover, not AI segmentation: it works best on product photos, logos and portraits against one even colour, and it will struggle with busy scenes. Everything runs locally in your browser. Need a named colour instead of transparency? Pick white, blue, light blue, red or any custom colour and download a JPG on that background — the format most job, admission and exam forms ask for. If the form also caps the file size, run the result through our Image Compressor’s target-size mode. Always check the colour and rules stated on your own form; for a passport, a photo taken against a real plain wall is still the safest option.',
    category: 'Image',
    howTo: [
      'Choose an image with a plain, even background colour.',
      'The tool samples the corner colour automatically; adjust tolerance until the background is gone but the subject edges stay clean.',
      'Use feathering to soften the edge, then download the transparent PNG.',
      'For a form photo, pick White, Blue or a custom colour instead of Transparent, check the preview edges, then download the JPG.',
    ],
    faqs: [
      {
        question: 'Is this an AI background remover?',
        answer:
          'No. It removes one solid colour (sampled from the image corners) with an adjustable tolerance. For a plain backdrop that is fast and accurate; for a busy street scene you need an AI cut-out tool instead.',
      },
      {
        question: 'Is my photo uploaded anywhere?',
        answer:
          'No. The image is processed on a canvas in your browser and the PNG is generated on your device. Nothing is sent to our server.',
      },
      {
        question: 'How do I change my photo background to white or blue?',
        answer:
          'Choose a photo taken against a plain wall, tap White or Blue (or pick a custom colour), adjust tolerance until the old background is fully replaced but hair and clothing edges stay clean, then download the JPG. It only replaces one solid colour — a busy room behind you will not key out cleanly, so retake against a plain, evenly lit wall if the edges look rough. Check your form’s stated colour before submitting.',
      },
    ],
    collection: { slug: 'canva', label: 'Canva plans in Pakistan' },
    restored: FREE_TOOLS_RESTORED,
  },
  {
    slug: 'image-compressor',
    name: 'Image Compressor',
    title: 'Free Image Compressor — 50KB, 100KB, Any Size',
    description:
      'Compress an image to under 20KB, 50KB, 100KB or any target size for form uploads, or set quality yourself. Free, private, no upload and no sign-up.',
    intro:
      "Large photos slow down WhatsApp sharing, listings and websites. Drop an image here, choose a quality level and an optional maximum width, and download a smaller JPG or WebP. You see the before and after size before you save, so you can trade quality against kilobytes with your eyes open. Processing happens on your device. Many job, admission and exam forms cap photo uploads at a fixed size in kilobytes rather than a quality percentage, so the target-size mode works backwards from that cap: pick 20, 50, 100 or 200 KB (or type your form's exact limit) and it finds the best quality that fits. Always check the limit stated on your own form.",
    category: 'Image',
    howTo: [
      'Choose a JPG, PNG or WebP image.',
      'Set quality (80 is a good start) and, if needed, a maximum width.',
      'Compare the original and compressed sizes, then download.',
      'For a form with a size cap, pick a target (20/50/100/200 KB or custom) and press “Compress to under … KB” instead of guessing with the slider.',
    ],
    faqs: [
      {
        question: 'How do I compress a photo to under 50 KB for a form?',
        answer:
          "Choose the photo, tap the 50 KB preset, then “Compress to under 50 KB”. The tool searches for the highest quality that fits under the cap and shrinks the dimensions only if quality alone is not enough. The result is counted as 50,000 bytes, so it passes whether the portal counts 1 KB as 1,000 or 1,024 bytes. Check your form's exact stated limit and format (most want JPG) before uploading.",
      },
      {
        question: 'Which format should I download?',
        answer:
          'WebP is usually smallest at the same visual quality and works in every modern browser and on WhatsApp. Choose JPG if the place you are uploading to rejects WebP.',
      },
      {
        question: 'Will compression blur my photo?',
        answer:
          'Some detail is always traded away. At quality 75–85 most photos look unchanged on a phone screen; go lower only when a strict size limit forces it.',
      },
      {
        question:
          'My form asks for a photo under 20 KB or 100 KB — what do I pick?',
        answer:
          'Use the matching preset: 20 KB for strict passport-style uploads, 50 KB and 100 KB for common job and admission portals, 200 KB when the form allows a larger file. If your form states a different cap, type that exact number as a custom target instead of rounding to a preset. Always re-read the limit and required format on your own form, because portals differ and limits change.',
      },
      {
        question: 'The portal still rejects my photo after compressing — why?',
        answer:
          'Check three things in order: the file is actually under the stated KB cap (some portals count 1 KB as 1,000 bytes, so this tool targets the stricter count), the format matches what the form asks for (usually JPG, not WebP or PNG), and the pixel dimensions are inside any minimum or maximum the form states. Compressing fixes size only; it cannot fix a wrong format or dimensions.',
      },
    ],
    collection: { slug: 'canva', label: 'Canva plans in Pakistan' },
    restored: FREE_TOOLS_RESTORED,
  },
  {
    slug: 'image-resizer',
    name: 'Image Resizer',
    title: 'Free Image Resizer — Exact Dimensions',
    description:
      'Resize an image to exact pixel dimensions or a percentage in your browser, keeping the aspect ratio if you want. Free download, no upload.',
    intro:
      'Resize a photo to the exact width and height a form, marketplace or profile picture demands. Lock the aspect ratio to avoid stretching, or set both dimensions freely when a slot is fixed. The resized image is generated locally and downloaded straight to your device.',
    category: 'Image',
    howTo: [
      'Choose an image; its current dimensions are shown.',
      'Type a new width or height (aspect ratio locks by default), or pick a percentage.',
      'Download the resized PNG or JPG.',
    ],
    faqs: [
      {
        question: 'Can I make an image bigger?',
        answer:
          'Yes, but enlarging cannot invent detail that was not captured, so big enlargements look soft. For print or large displays, start from the highest-resolution original you have.',
      },
    ],
    collection: { slug: 'canva', label: 'Canva plans in Pakistan' },
    restored: FREE_TOOLS_RESTORED,
  },
  {
    slug: 'image-converter',
    name: 'Image Converter',
    title: 'Free Image Converter — PNG, JPG, WebP',
    description:
      'Convert images between PNG, JPG and WebP in your browser. Free, private and instant — your files are never uploaded.',
    intro:
      'Convert a PNG to JPG for a form that only accepts JPG, or turn a heavy JPG into WebP for a faster web page. Pick the image, pick the output format, download. Transparency is preserved for PNG and WebP; JPG fills transparent areas with white.',
    category: 'Image',
    howTo: [
      'Choose an image in any common format your browser can open.',
      'Select PNG, JPG or WebP as the output.',
      'Download the converted file.',
    ],
    faqs: [
      {
        question: 'Why did my transparent logo get a white background?',
        answer:
          'JPG has no transparency, so transparent pixels are filled with white. Convert to PNG or WebP to keep the transparent background.',
      },
    ],
    collection: { slug: 'adobe', label: 'Adobe plans in Pakistan' },
    restored: FREE_TOOLS_RESTORED,
  },
  {
    slug: 'image-to-pdf',
    name: 'Image to PDF',
    title: 'Free Image to PDF — JPG & PNG to PDF',
    description:
      'Turn one or more images into a single PDF in your browser — handy for documents, receipts and assignments. Free, no upload, no watermark.',
    intro:
      'Combine photos of documents, receipts or handwritten pages into one PDF you can send on WhatsApp or attach to a form. Add images in order, choose A4 or fit-to-image pages, and download. The PDF is built on your device; nothing is uploaded.',
    category: 'Image',
    howTo: [
      'Add one or more images; they become pages in the order shown.',
      'Choose A4 pages (image fitted with margins) or pages sized to each image.',
      'Download the PDF.',
    ],
    faqs: [
      {
        question: 'Is there a watermark or page limit?',
        answer:
          'No watermark. Because everything runs in your browser, the practical limit is your device memory — very large batches of full-resolution photos may be slow.',
      },
    ],
    collection: { slug: 'adobe', label: 'Adobe plans in Pakistan' },
    restored: FREE_TOOLS_RESTORED,
  },
  {
    slug: 'color-palette-generator',
    name: 'Color Palette Generator',
    title: 'Free Color Palette Generator From Image',
    description:
      'Extract a colour palette from any image, or generate harmonious palettes, and copy HEX codes with one click. Free and fully in-browser.',
    intro:
      'Pull the dominant colours out of a photo or logo to reuse in a design, or generate a fresh harmonious palette from a base colour. Click any swatch to copy its HEX code. Image analysis happens locally on a canvas.',
    category: 'Image',
    howTo: [
      'Upload an image to extract its main colours, or press Generate for a new palette.',
      'Click a swatch to copy the HEX code.',
      'Regenerate until the combination fits your design.',
    ],
    faqs: [
      {
        question: 'How are the colours picked from my image?',
        answer:
          'The tool samples the image, groups similar pixels, and returns the most common distinct colours — a quick approximation of the palette a designer would pick by eye.',
      },
    ],
    collection: { slug: 'canva', label: 'Canva plans in Pakistan' },
    restored: FREE_TOOLS_RESTORED,
  },
  {
    slug: 'word-counter',
    name: 'Word Counter',
    title: 'Free Word Counter — Words & Reading Time',
    description:
      'Count words, characters, sentences and paragraphs as you type, with reading time and keyword density. Free online word counter for essays and posts.',
    intro:
      'Paste an essay, assignment, caption or article and see the word count update live — along with characters (with and without spaces), sentences, paragraphs, estimated reading and speaking time, and your most-used words. Useful when a teacher, client or platform sets a limit.',
    category: 'Text',
    howTo: [
      'Paste or type your text in the box.',
      'Counts update instantly; nothing is sent anywhere.',
      'Check keyword density if you are writing for search.',
    ],
    faqs: [
      {
        question: 'How is reading time estimated?',
        answer:
          'At roughly 200 words per minute for silent reading and 130 words per minute for speaking aloud — averages, so treat them as planning guides.',
      },
      {
        question: 'Do headings and captions count toward my word limit?',
        answer:
          'That depends on your teacher, client or platform. Count the body on its own first, then paste headings and captions in as well so you know both numbers before you submit.',
      },
      {
        question: 'Is my text stored or sent anywhere?',
        answer:
          'No. Counting happens in your browser as you type, so essays, scripts and client drafts never leave your device.',
      },
      {
        question: 'How do I cut an essay down to a word limit?',
        answer:
          'Paste the full draft, note the count, then trim in passes: delete repeated points first, shorten long sentences second, and only then hunt individual words. Watch the sentence and paragraph counts as you go — if sentences stay long while words fall, the text usually reads denser, not clearer. Re-check the final count with headings included if your limit covers the whole document.',
      },
      {
        question:
          'Why does my count differ from Microsoft Word or Google Docs?',
        answer:
          'Tools split text differently: hyphenated words, numbers, URLs and text in headers, footers or text boxes may count in one place and not another. The difference is normally a few words. If a limit is strict, leave a small margin instead of landing exactly on the number.',
      },
    ],
    collection: { slug: 'grammarly', label: 'Grammarly plans in Pakistan' },
    restored: FREE_TOOLS_RESTORED,
  },
  {
    slug: 'text-case-converter',
    name: 'Text Case Converter',
    title: 'Free Text Case Converter — Upper & Lower',
    description:
      'Convert text between UPPERCASE, lowercase, Title Case, Sentence case, camelCase, snake_case and more. Free, instant, in your browser.',
    intro:
      'Fix text that arrived in the wrong case: shouty ALL-CAPS headings, lowercase titles, or code identifiers that need camelCase or snake_case. Paste, pick a case, copy the result.',
    category: 'Text',
    howTo: [
      'Paste your text.',
      'Click a case button to convert.',
      'Copy the converted text.',
    ],
    faqs: [
      {
        question:
          'What is the difference between Title Case and Sentence case?',
        answer:
          'Title Case capitalises every main word (good for headings). Sentence case capitalises only the first word of each sentence (normal writing).',
      },
      {
        question: 'Which case should I use for a product or video title?',
        answer:
          'Title Case reads well for headings and listings, while Sentence case suits descriptions and social captions. Avoid ALL CAPS for long titles: it is harder to read and can look like shouting in search results and feeds.',
      },
      {
        question: 'What are camelCase and snake_case used for?',
        answer:
          'They are naming styles in code: camelCase joins words with capital letters (myVariableName) and snake_case joins them with underscores (my_variable_name). Converting here is faster than retyping identifiers by hand.',
      },
      {
        question:
          'Will converting case break names like McDonald, iPhone or NASA?',
        answer:
          'Automatic conversion cannot know special capitalisation, so names and acronyms can come out as Mcdonald, Iphone or Nasa. Convert the bulk text here, then scan for brand names, people’s names and abbreviations and fix those few by hand before you publish.',
      },
      {
        question: 'How do I fix a whole document pasted in ALL CAPS?',
        answer:
          'Paste it, convert to Sentence case, then re-apply Title Case only to the headings. Sentence case restores normal reading flow for paragraphs, while headings converted separately keep the document structure visible. Check the first word after abbreviations and numbers, which converters sometimes misread as new sentences.',
      },
    ],
    collection: { slug: 'grammarly', label: 'Grammarly plans in Pakistan' },
    restored: FREE_TOOLS_RESTORED,
  },
  {
    slug: 'whatsapp-link-generator',
    name: 'WhatsApp Link Generator',
    title: 'Free WhatsApp Link Generator — wa.me Links',
    description:
      'Create a WhatsApp click-to-chat link with a pre-filled message for your shop or profile. Free wa.me link generator for Pakistani numbers.',
    intro:
      'Turn a phone number into a tap-to-chat WhatsApp link you can put in an Instagram bio, a Facebook post or a shop page. Add a pre-filled message so customers start with the right words — for example, asking about a plan and its price. Pakistani numbers starting with 03 are converted to international format automatically.',
    category: 'Everyday',
    howTo: [
      'Enter the WhatsApp number (03xx or +92 format both work).',
      'Write the message customers will see pre-filled.',
      'Copy the link, or open it to test.',
    ],
    faqs: [
      {
        question: 'Does the link work without saving the number?',
        answer:
          'Yes. A wa.me link opens a chat with that number directly, which is why shops use it in bios and ads.',
      },
      {
        question: 'Can I use it for a WhatsApp Business number?',
        answer:
          'Yes — it works for any number registered on WhatsApp, personal or Business.',
      },
    ],
    collection: { slug: 'chatgpt', label: 'ChatGPT plans in Pakistan' },
    restored: FREE_TOOLS_RESTORED,
  },
  {
    slug: 'password-generator',
    name: 'Password Generator',
    title: 'Free Strong Password Generator — Random and Secure',
    description:
      'Generate strong random passwords with your browser’s cryptographic random generator. Choose length and character types; nothing is stored or sent.',
    intro:
      'Create a long, random password for every account instead of reusing one. This generator uses your browser’s cryptographic random source (crypto.getRandomValues), and the result never leaves your device. Sixteen characters or more, stored in a password manager, is the practical standard.',
    category: 'Everyday',
    howTo: [
      'Choose a length — 16 or more is recommended.',
      'Pick which character types to include.',
      'Generate, copy, and save it in a password manager.',
    ],
    faqs: [
      {
        question: 'Is the generated password sent to a server?',
        answer:
          'No. It is generated locally with the Web Crypto API and shown only on your screen.',
      },
      {
        question: 'How long should a password be?',
        answer:
          'At least 12 characters, ideally 16+. Length matters more than symbols, and every account should have a different one.',
      },
    ],
    collection: { slug: 'nordvpn', label: 'NordVPN plans in Pakistan' },
    restored: FREE_TOOLS_RESTORED,
  },
  {
    slug: 'qr-code-generator',
    name: 'QR Code Generator',
    title: 'Free QR Code Generator for Links & Text',
    description:
      'Generate a QR code for a link, WhatsApp chat or any text and download it as a PNG. Free, no sign-up, created entirely in your browser.',
    intro:
      'Make a printable QR code for your shop counter, menu, Wi-Fi details or a WhatsApp chat link. Type the link or text, choose a size, and download a PNG. The code is generated locally with medium error correction, so it still scans with minor print damage.',
    category: 'Everyday',
    howTo: [
      'Type or paste the link or text.',
      'Pick a download size.',
      'Download the PNG and test-scan it before printing.',
    ],
    faqs: [
      {
        question: 'Does the QR code expire?',
        answer:
          'No. It encodes your text directly (a static QR code), so it works forever and needs no account or tracking service.',
      },
      {
        question: 'How much text fits?',
        answer:
          'Short links work best. This generator handles up to a few hundred characters; longer text makes a denser code that is harder to scan when printed small.',
      },
    ],
    collection: { slug: 'canva', label: 'Canva plans in Pakistan' },
    restored: FREE_TOOLS_RESTORED,
  },
  {
    slug: 'bmi-calculator',
    name: 'BMI Calculator',
    title: 'Free BMI Calculator — Body Mass Index for Adults',
    description:
      'Calculate your Body Mass Index from height and weight in metric or imperial units, with the standard category ranges. Free and private.',
    intro:
      'Enter your height and weight to get your Body Mass Index and the standard adult category it falls in, plus the weight range that would put you in the healthy band for your height. BMI is a rough screening number, not a diagnosis — it does not account for muscle, age or body composition.',
    category: 'Everyday',
    howTo: [
      'Choose metric (cm/kg) or imperial (ft/in/lb).',
      'Enter height and weight.',
      'Read your BMI, category and healthy weight range.',
    ],
    faqs: [
      {
        question: 'What is a healthy BMI range?',
        answer:
          'For most adults, 18.5–24.9 is classed as healthy, 25–29.9 overweight and 30+ obese. Athletes and older adults can fall outside these bands while being perfectly healthy — ask a doctor for personal advice.',
      },
    ],
    restored: FREE_TOOLS_RESTORED,
  },
  {
    slug: 'json-formatter',
    name: 'JSON Formatter',
    title: 'Free JSON Formatter & Validator Online',
    description:
      'Format, validate and minify JSON in your browser with clear error messages. Free online JSON formatter for developers.',
    intro:
      'Paste messy JSON to pretty-print it with indentation, validate it and see exactly where it breaks, or minify it for production. Everything is parsed locally — safe for API responses you do not want to paste into random websites.',
    category: 'Developer',
    howTo: [
      'Paste JSON into the box.',
      'Format for readable indentation, or Minify for one line.',
      'Copy or download the result.',
    ],
    faqs: [
      {
        question: 'Is my JSON uploaded?',
        answer:
          'No. Parsing and formatting happen in your browser tab, so tokens and private payloads stay on your machine.',
      },
      {
        question: 'Why does my JSON fail validation?',
        answer:
          'The usual causes are trailing commas, single quotes instead of double quotes, unquoted keys, or comments, none of which JSON allows. The error position points at the first place the parser got stuck, so fix that spot and validate again.',
      },
      {
        question: 'When should I minify instead of format?',
        answer:
          'Minify when the JSON will be sent over a network or stored in a config value, where whitespace only adds size. Format when a human has to read, diff or debug it.',
      },
      {
        question: 'Does formatting change my data or key order?',
        answer:
          'No. Formatting only changes whitespace and indentation; values, types and key order stay as parsed. If a number comes back looking different (for example 1.0 becoming 1), that is how JSON itself represents the value, not something the formatter invented.',
      },
    ],
    collection: { slug: 'cursor', label: 'Cursor plans in Pakistan' },
    restored: FREE_TOOLS_RESTORED,
  },
  {
    slug: 'base64-encoder',
    name: 'Base64 Encoder / Decoder',
    title: 'Free Base64 Encoder and Decoder — Text and Files',
    description:
      'Encode text or files to Base64 and decode Base64 back, with full Unicode (Urdu/emoji) support. Free and entirely in-browser.',
    intro:
      'Convert text to Base64 for APIs, data URIs and config values — including Urdu and emoji, which naive encoders break — or decode Base64 back to text. You can also encode a whole file and download a decoded file.',
    category: 'Developer',
    howTo: [
      'Type or paste text, then Encode or Decode.',
      'Or choose a file to get its Base64 string.',
      'Copy the result or download it.',
    ],
    faqs: [
      {
        question: 'Is Base64 encryption?',
        answer:
          'No. Base64 is an encoding anyone can reverse instantly. Never use it to protect passwords or secrets.',
      },
      {
        question: 'Why does Base64 output end with = signs?',
        answer:
          'The equals signs are padding: they round the encoded length up to a multiple of four characters so decoders know where the data ends. Some systems strip them, and most decoders accept the value either way.',
      },
      {
        question: 'Can I encode Urdu text or emoji?',
        answer:
          'Yes. Text is encoded as UTF-8 first, so Urdu script and emoji survive the round trip, unlike older encoders that only handled plain English letters.',
      },
      {
        question: 'Why is the Base64 output longer than my original text?',
        answer:
          'Base64 represents every 3 bytes of data with 4 characters, so output is about a third larger than the input. That overhead is normal and is why Base64 suits config values and data URIs, not shrinking files.',
      },
    ],
    collection: { slug: 'cursor', label: 'Cursor plans in Pakistan' },
    restored: FREE_TOOLS_RESTORED,
  },
  {
    slug: 'markdown-to-html',
    name: 'Markdown to HTML',
    title: 'Free Markdown to HTML Converter With Live Preview',
    description:
      'Convert Markdown to clean HTML with a live preview and one-click copy. Supports headings, lists, links, code and quotes. Free, in-browser.',
    intro:
      'Write or paste Markdown and get the equivalent HTML for a blog, README or email template, with a live preview so you can check the result before copying. Raw HTML in your input is escaped, so the output is safe to paste.',
    category: 'Developer',
    howTo: [
      'Type Markdown on the left.',
      'Check the preview and the generated HTML.',
      'Copy the HTML.',
    ],
    faqs: [
      {
        question: 'Which Markdown features are supported?',
        answer:
          'Headings, bold, italic, links, images, ordered and unordered lists, blockquotes, inline code, code blocks and horizontal rules — the subset most posts actually use.',
      },
    ],
    collection: { slug: 'notion', label: 'Notion plans in Pakistan' },
    restored: FREE_TOOLS_RESTORED,
  },
  {
    slug: 'seo-analyzer',
    name: 'SEO Analyzer',
    title: 'Free SEO Analyzer — Title, Meta & Content',
    description:
      'Check your page title and meta description length, heading structure, word count and keyword use before publishing. Free on-page SEO checker.',
    intro:
      'Paste a draft page — title, meta description and body text or HTML — and get the checks that matter before publishing: title and description length against what search results display, heading order, word count, and how often your target keyword actually appears. It analyses only what you paste; it does not fetch or store your page.',
    category: 'Developer',
    howTo: [
      'Enter the title, meta description and target keyword.',
      'Paste the body text or HTML.',
      'Fix anything flagged, then re-check.',
    ],
    faqs: [
      {
        question: 'Can it analyse a live URL?',
        answer:
          'Not directly — browsers block reading other sites’ pages. Open the page, copy its text (or view source for HTML), and paste it here for the same checks.',
      },
      {
        question: 'What title length should I aim for?',
        answer:
          'Roughly 50–60 characters usually displays in full in Google results; the checker flags titles that are likely to be cut off.',
      },
    ],
    collection: { slug: 'youtube', label: 'YouTube plans in Pakistan' },
    restored: FREE_TOOLS_RESTORED,
  },
  {
    slug: 'instagram-downloader',
    name: 'Instagram Downloader',
    title: 'Instagram Downloader — Official Ways to Save Videos',
    description:
      'Why we do not offer an Instagram downloader, and the official ways to save your own reels, photos and stories. No fake download buttons.',
    intro:
      'This page used to promise an Instagram downloader. We restored the URL but not the promise: downloading other people’s Instagram content through scrapers breaks Instagram’s terms, and most “downloader” sites are ad traps that harvest the links you paste. Below are the official ways to save content that is yours to save.',
    category: 'Everyday',
    explainer: true,
    howTo: [
      'Your own reel: open it in the Instagram app, tap the share/menu icon, and choose Download (available when the reel’s settings allow it).',
      'Your own photos and stories: download the originals from Settings → Accounts Centre → Your information and permissions → Download your information.',
      'Someone else’s post: use Save (the bookmark icon) to keep it in your collection, or ask the creator for the file — that is the route that respects their rights.',
    ],
    faqs: [
      {
        question: 'Why is there no paste-a-link box here?',
        answer:
          'Because a working one would need a server scraping Instagram against its terms, and the result would be taken down or blocked. A fake box that never delivers is worse than an honest explanation.',
      },
    ],
    collection: { slug: 'capcut', label: 'CapCut Pro plans in Pakistan' },
    restored: FREE_TOOLS_RESTORED,
  },
  {
    slug: 'youtube-downloader',
    name: 'YouTube Downloader',
    title: 'YouTube Downloader — Official Offline Ways',
    description:
      'Why we do not offer a YouTube downloader, and how to save videos offline officially with YouTube Premium or your own uploads.',
    intro:
      'This URL used to promise a YouTube downloader. Downloading videos outside YouTube’s own features breaks YouTube’s terms of service, so we restored the page as an honest guide instead of a fake tool. Here are the legitimate ways to watch offline.',
    category: 'Everyday',
    explainer: true,
    howTo: [
      'YouTube Premium: tap Download under a video in the app to save it offline inside YouTube (where the feature is available on your plan).',
      'Your own uploads: in YouTube Studio → Content, use the menu on your video to download your original file.',
      'Free alternative: add videos to Watch Later and use a stable connection — many Pakistani mobile packages include generous YouTube data bundles; check your operator’s current offer.',
    ],
    faqs: [
      {
        question: 'Are third-party YouTube downloader sites safe?',
        answer:
          'Many are not: they commonly bundle malware, crypto miners or deceptive ads, and they violate YouTube’s terms. We do not link to them.',
      },
    ],
    collection: { slug: 'youtube', label: 'YouTube plans in Pakistan' },
    restored: FREE_TOOLS_RESTORED,
  },
  {
    slug: 'facebook-downloader',
    name: 'Facebook Downloader',
    title: 'Facebook Downloader — Official Ways to Save',
    description:
      'Why we do not offer a Facebook video downloader, and how to download your own Facebook videos and photos officially.',
    intro:
      'This URL used to promise a Facebook downloader. Scraping other people’s Facebook videos breaks Meta’s terms, so the page is restored as an honest guide: how to download content that belongs to you, using Facebook’s own tools.',
    category: 'Everyday',
    explainer: true,
    howTo: [
      'Your own video: open it, tap the menu (…), and choose Download video where offered; on desktop it is under the video’s options.',
      'Everything you uploaded: Settings → Your Facebook information → Download your information, then select Videos/Photos.',
      'Someone else’s public video: use Save to keep it in your Saved items, or message the page owner and ask for the file.',
    ],
    faqs: [
      {
        question: 'Why no paste-a-link downloader?',
        answer:
          'It would require scraping Facebook against its terms and would stop working whenever Meta changes its pages. The official routes above always work for your own content.',
      },
    ],
    collection: { slug: 'capcut', label: 'CapCut Pro plans in Pakistan' },
    restored: FREE_TOOLS_RESTORED,
  },
];

export const freeToolBySlug = (slug: string) =>
  freeTools.find((tool) => tool.slug === slug);

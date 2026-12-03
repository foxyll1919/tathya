/**
 * Markdown backup format for the quote library.
 *
 *   ## Quote 1
 *
 *   > The quote text
 *
 *   **Author** — Source
 *
 *   - Theme: Midnight Cobalt
 *   - Tags: wisdom, life
 *   - Favorite: yes
 *
 * The same module writes and reads this shape, so a backup round-trips, and a
 * hand-written file that follows it imports cleanly. Only the blockquote is
 * required; author, source, theme, tags and favorite all have safe defaults.
 */

const KNOWN_THEMES = [
  'Midnight Cobalt',
  'Ethereal Dawn',
  'Forest Green',
  'Sunset Orange',
  'Sand Solid',
  'Charcoal Solid',
];

const DEFAULT_THEME = 'Charcoal Solid';
const DEFAULT_AUTHOR = 'Anonymous';

/** Themes are case-insensitive on import; anything unknown falls back the way
 *  the app already does for a missing `.theme-*` class. */
function normalizeTheme(value) {
  const raw = String(value ?? '').trim();
  if (!raw) return DEFAULT_THEME;
  return KNOWN_THEMES.find((theme) => theme.toLowerCase() === raw.toLowerCase()) || DEFAULT_THEME;
}

function normalizeTags(value) {
  const tags = Array.isArray(value) ? value : String(value ?? '').split(',');
  const seen = new Set();
  const result = [];

  for (const tag of tags) {
    const clean = String(tag)
      .replace(/^#/, '')
      .trim()
      .toLowerCase();
    if (!clean || seen.has(clean)) continue;
    seen.add(clean);
    result.push(clean);
  }

  return result;
}

function localDateStamp(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** File name used for a library backup, e.g. `tathya-quotes-2026-11-30.md`. */
export function quotesMarkdownFileName(date = new Date()) {
  return `tathya-quotes-${localDateStamp(date)}.md`;
}

function quoteSection(quote, index) {
  const text = String(quote.text ?? '').trim();
  const author = String(quote.author ?? '').trim() || DEFAULT_AUTHOR;
  const source = String(quote.source ?? '').trim();
  const tags = normalizeTags(quote.tags);

  const lines = [
    `## Quote ${index + 1}`,
    '',
    ...text.split('\n').map((line) => `> ${line}`.trimEnd()),
    '',
    source ? `**${author}** — ${source}` : `**${author}**`,
    '',
    `- Theme: ${quote.theme || DEFAULT_THEME}`,
  ];

  if (tags.length > 0) lines.push(`- Tags: ${tags.join(', ')}`);
  lines.push(`- Favorite: ${quote.favorite ? 'yes' : 'no'}`, '', '---', '');

  return lines.join('\n');
}

/** Serialize the whole library to one readable markdown document. */
export function quotesToMarkdown(quotes, options = {}) {
  const list = Array.isArray(quotes) ? quotes : [];
  const exportedOn = localDateStamp(options.exportedAt || new Date());
  const count = list.length;

  const header = [
    '# Tathya library',
    '',
    `Backup of ${count} quote${count === 1 ? '' : 's'}, exported ${exportedOn}.`,
    '',
    'Import this file from the quote menu in Tathya to bring the quotes back.',
    'Each quote is a `## Quote` section: a blockquote for the text, an author',
    'line, then optional Theme, Tags and Favorite lines. Themes are one of:',
    KNOWN_THEMES.join(', ') + '.',
    '',
    '---',
    '',
    '',
  ].join('\n');

  return header + list.map(quoteSection).join('\n');
}

function parseFavorite(value) {
  return /^(yes|true|y|1|favorite|★)$/i.test(String(value ?? '').trim());
}

function parseAttribution(line) {
  const bold = line.match(/^\*\*(.+?)\*\*(?:\s*[—–-]\s*(.+))?$/);
  if (bold) return { author: bold[1].trim(), source: (bold[2] || '').trim() };

  const italic = line.match(/^\*(?!\*)(.+?)\*(?:\s*[—–-]\s*(.+))?$/);
  if (italic) return { author: italic[1].trim(), source: (italic[2] || '').trim() };

  return null;
}

const META_LINE = /^(theme|tags?|favorite|author|source)\s*:\s*(.*)$/i;
const RULE_LINE = /^(-{3,}|\*{3,}|_{3,})$/;
const HEADING_LINE = /^#{1,6}\s/;

/**
 * Read a markdown document back into quote objects.
 *
 * Lenient by design: headings and rules end a section, contiguous `>` lines
 * join into one quote, and unknown fields are ignored. `quotes` is empty when
 * nothing usable was found.
 */
export function parseQuotesMarkdown(source) {
  const lines = String(source ?? '').replace(/\r\n?/g, '\n').split('\n');
  const blocks = [];
  let current = null;
  let blankSinceText = false;

  const startBlock = () => {
    current = { textLines: [], author: '', source: '', theme: '', tags: '', favorite: false };
    blocks.push(current);
    return current;
  };

  const ensureBlock = () => current || startBlock();

  const hasDetails = (block) =>
    Boolean(block.author || block.source || block.theme || block.tags || block.favorite);

  for (const rawLine of lines) {
    const line = rawLine.trim();

    if (!line) {
      blankSinceText = true;
      continue;
    }

    if (HEADING_LINE.test(line)) {
      current = null;
      blankSinceText = false;
      continue;
    }

    if (RULE_LINE.test(line)) {
      current = null;
      blankSinceText = false;
      continue;
    }

    if (line.startsWith('>')) {
      const content = line.replace(/^>\s?/, '').trim();
      // A fresh blockquote group (separated by a blank line, or after the
      // previous quote's details) is a new quote rather than more text.
      if (current && current.textLines.length > 0 && (blankSinceText || hasDetails(current))) {
        startBlock();
      }
      ensureBlock();
      if (content) current.textLines.push(content);
      blankSinceText = false;
      continue;
    }

    // `- Theme: …`, `Tags: …`, `**Author** — Source` all describe the quote
    // above them; a stray line before any quote is ignored.
    const bulletless = line.replace(/^[-*+]\s+/, '');
    const meta = bulletless.match(META_LINE);
    if (meta) {
      if (!current) continue;
      const key = meta[1].toLowerCase();
      const value = meta[2].trim();

      if (key === 'theme') current.theme = value;
      else if (key === 'tag' || key === 'tags') current.tags = value;
      else if (key === 'favorite') current.favorite = parseFavorite(value);
      else if (key === 'author') current.author = value;
      else if (key === 'source') current.source = value;

      blankSinceText = false;
      continue;
    }

    const attribution = parseAttribution(line);
    if (attribution) {
      if (!current) continue;
      current.author = attribution.author || current.author;
      current.source = attribution.source || current.source;
      blankSinceText = false;
    }
  }

  const quotes = [];

  for (const block of blocks) {
    const text = block.textLines.join(' ').replace(/\s+/g, ' ').trim();
    if (!text) continue;

    quotes.push({
      text,
      author: block.author.trim() || DEFAULT_AUTHOR,
      source: block.source.trim(),
      theme: normalizeTheme(block.theme),
      tags: normalizeTags(block.tags),
      favorite: !!block.favorite,
    });
  }

  return { quotes };
}

/** Download the library as a `.md` backup. */
export function downloadQuotesMarkdown(quotes, fileName) {
  if (typeof document === 'undefined') return;

  const markdown = quotesToMarkdown(quotes);
  const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.download = fileName || quotesMarkdownFileName();
  link.href = url;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

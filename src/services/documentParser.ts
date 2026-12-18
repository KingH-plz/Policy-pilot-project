import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import mammoth from 'mammoth';
import JSZip from 'jszip';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export interface ParsedDocumentResult {
  text: string;
  formatLabel: string;
  pageCount?: number;
}

function normalizeExtractedText(raw: string): string {
  return raw
    .replace(/\u0000/g, '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function startsWithBytes(bytes: Uint8Array, signature: number[]): boolean {
  if (bytes.length < signature.length) return false;
  return signature.every((b, idx) => bytes[idx] === b);
}

async function extractPdfText(arrayBuffer: ArrayBuffer): Promise<ParsedDocumentResult> {
  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) });
  const pdf = await loadingTask.promise;
  const pageParagraphs: string[] = [];

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent();

    type TextItemLike = {
      str?: string;
      transform?: number[];
      hasEOL?: boolean;
    };

    const lines: string[] = [];
    let currentLine = '';
    let lastY: number | null = null;

    for (const rawItem of content.items as TextItemLike[]) {
      const str = rawItem.str ?? '';
      if (!str && !rawItem.hasEOL) continue;

      const y = Array.isArray(rawItem.transform) ? rawItem.transform[5] : null;
      const movedLine =
        lastY !== null && y !== null && Math.abs(y - lastY) > 3.5;

      if (movedLine && currentLine.trim()) {
        lines.push(currentLine.trim());
        currentLine = '';
      }

      if (str) {
        currentLine += currentLine && !currentLine.endsWith(' ') && !str.startsWith(' ')
          ? ` ${str}`
          : str;
      }

      if (rawItem.hasEOL && currentLine.trim()) {
        lines.push(currentLine.trim());
        currentLine = '';
      }

      if (y !== null) {
        lastY = y;
      }
    }

    if (currentLine.trim()) {
      lines.push(currentLine.trim());
    }

    const pageText = lines.join('\n').trim();
    if (pageText) {
      pageParagraphs.push(pageText);
    }
  }

  const combined = normalizeExtractedText(pageParagraphs.join('\n\n'));
  if (!combined) {
    throw new Error(
      'No readable text found in this PDF (it may be a scanned image PDF). Try pasting the text or uploading a searchable PDF or Word file.'
    );
  }

  return {
    text: combined,
    formatLabel: 'PDF',
    pageCount: pdf.numPages,
  };
}

function extractXmlTextNodes(xmlString: string, blockTagNames: string[]): string {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlString, 'application/xml');
  const blocks: string[] = [];

  for (const tag of blockTagNames) {
    const nodes = doc.getElementsByTagName(tag);
    for (let i = 0; i < nodes.length; i++) {
      const txt = (nodes[i].textContent || '').replace(/\s+/g, ' ').trim();
      if (txt) blocks.push(txt);
    }
    if (blocks.length > 0) break;
  }

  if (blocks.length === 0) {
    const fallback = (doc.documentElement?.textContent || '')
      .replace(/\s+/g, ' ')
      .trim();
    return fallback;
  }

  return normalizeExtractedText(blocks.join('\n\n'));
}

async function extractDocxOrZipText(
  arrayBuffer: ArrayBuffer,
  ext: string
): Promise<ParsedDocumentResult> {
  if (ext === 'docx' || ext === 'doc') {
    try {
      const result = await mammoth.extractRawText({ arrayBuffer });
      const cleaned = normalizeExtractedText(result.value || '');
      if (cleaned) {
        return { text: cleaned, formatLabel: 'DOCX' };
      }
    } catch {
      // Fall through to JSZip inspection
    }
  }

  const zip = await JSZip.loadAsync(arrayBuffer);

  // Word DOCX fallback via word/document.xml
  const wordXml = zip.file('word/document.xml');
  if (wordXml) {
    const xml = await wordXml.async('string');
    const text = extractXmlTextNodes(xml, ['w:p']);
    if (text) return { text, formatLabel: 'DOCX' };
  }

  // OpenDocument Text (.odt)
  const odtXml = zip.file('content.xml');
  if (odtXml) {
    const xml = await odtXml.async('string');
    const text = extractXmlTextNodes(xml, ['text:p', 'text:h']);
    if (text) return { text, formatLabel: ext.toUpperCase() || 'ODT' };
  }

  // PowerPoint (.pptx)
  const slideFiles = Object.keys(zip.files)
    .filter((name) => /^ppt\/slides\/slide\d+\.xml$/i.test(name))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  if (slideFiles.length > 0) {
    const slidesText: string[] = [];
    for (const slidePath of slideFiles) {
      const xml = await zip.file(slidePath)!.async('string');
      const txt = extractXmlTextNodes(xml, ['a:p', 'a:t']);
      if (txt) slidesText.push(txt);
    }
    const combined = normalizeExtractedText(slidesText.join('\n\n'));
    if (combined) return { text: combined, formatLabel: 'PPTX' };
  }

  // Excel (.xlsx) shared strings
  const xlsxStrings = zip.file('xl/sharedStrings.xml');
  if (xlsxStrings) {
    const xml = await xlsxStrings.async('string');
    const text = extractXmlTextNodes(xml, ['si', 't']);
    if (text) return { text, formatLabel: 'XLSX' };
  }

  // Generic ZIP document (EPUB / zipped HTML / text)
  const textEntries = Object.keys(zip.files)
    .filter(
      (name) =>
        !zip.files[name].dir &&
        /\.(txt|md|html|xhtml|htm|xml|csv|json)$/i.test(name)
    )
    .slice(0, 30);

  if (textEntries.length > 0) {
    const parts: string[] = [];
    for (const entry of textEntries) {
      const content = await zip.file(entry)!.async('string');
      if (/\.(html|xhtml|htm|xml)$/i.test(entry)) {
        const extracted = extractHtmlOrXmlString(content);
        if (extracted) parts.push(extracted);
      } else if (content.trim()) {
        parts.push(content.trim());
      }
    }
    const combined = normalizeExtractedText(parts.join('\n\n'));
    if (combined) {
      return { text: combined, formatLabel: ext ? ext.toUpperCase() : 'ARCHIVE' };
    }
  }

  throw new Error('Could not find readable text inside this document archive.');
}

function extractRtfText(rtf: string): string {
  const skipGroups = new Set([
    'fonttbl',
    'colortbl',
    'stylesheet',
    'info',
    'pict',
    'object',
    'header',
    'footer',
    'headerl',
    'headerr',
    'headerf',
    'footerl',
    'footerr',
    'footerf',
    'footnote',
    'xe',
    'tc',
    'rxe',
    'bkmkstart',
    'bkmkend',
  ]);

  let out = '';
  let depth = 0;
  let skipDepth: number | null = null;
  let i = 0;

  while (i < rtf.length) {
    const ch = rtf[i];

    if (ch === '{') {
      depth++;
      if (rtf[i + 1] === '\\' && rtf[i + 2] === '*') {
        if (skipDepth === null) skipDepth = depth;
      }
      i++;
      continue;
    }

    if (ch === '}') {
      if (skipDepth !== null && depth <= skipDepth) {
        skipDepth = null;
      }
      depth = Math.max(0, depth - 1);
      i++;
      continue;
    }

    if (ch === '\\') {
      const next = rtf[i + 1];
      if (!next) break;

      if (next === '\\' || next === '{' || next === '}') {
        if (skipDepth === null) out += next;
        i += 2;
        continue;
      }

      if (next === '\'') {
        const hex = rtf.slice(i + 2, i + 4);
        const code = parseInt(hex, 16);
        if (!Number.isNaN(code) && skipDepth === null) {
          out += String.fromCharCode(code);
        }
        i += 4;
        continue;
      }

      if (next === '~') {
        if (skipDepth === null) out += ' ';
        i += 2;
        continue;
      }

      const match = rtf.slice(i + 1).match(/^([a-zA-Z]+)(-?\d+)? ?/);
      if (match) {
        const word = match[1];
        const param = match[2];
        i += 1 + match[0].length;

        if (skipGroups.has(word) && skipDepth === null) {
          skipDepth = depth;
          continue;
        }

        if (skipDepth !== null) continue;

        if (word === 'par' || word === 'line') {
          out += '\n\n';
        } else if (word === 'tab') {
          out += ' ';
        } else if (word === 'u' && param) {
          const codePoint = parseInt(param, 10);
          if (!Number.isNaN(codePoint)) {
            out += String.fromCharCode(codePoint < 0 ? codePoint + 65536 : codePoint);
          }
          // Skip RTF replacement char if present
          if (rtf[i] === '?') i++;
        }
        continue;
      }

      i += 2;
      continue;
    }

    if (ch === '\r' || ch === '\n') {
      i++;
      continue;
    }

    if (skipDepth === null) {
      out += ch;
    }
    i++;
  }

  return normalizeExtractedText(out);
}

function extractHtmlOrXmlString(markup: string): string {
  const parser = new DOMParser();
  const isHtml = /<html|<body|<p\b|<div\b|<!doctype/i.test(markup);
  const doc = parser.parseFromString(
    markup,
    isHtml ? 'text/html' : 'application/xml'
  );

  doc
    .querySelectorAll('script, style, noscript, svg, template')
    .forEach((el) => el.remove());

  const blockSelectors = 'p, li, h1, h2, h3, h4, h5, h6, blockquote, tr';
  const blockNodes = Array.from(doc.querySelectorAll(blockSelectors));
  if (blockNodes.length > 0) {
    const lines = blockNodes
      .map((node) => (node.textContent || '').replace(/\s+/g, ' ').trim())
      .filter(Boolean);
    if (lines.length > 0) {
      return normalizeExtractedText(lines.join('\n\n'));
    }
  }

  const rootText = (doc.body?.textContent ?? doc.documentElement?.textContent ?? '')
    .replace(/[ \t]+/g, ' ')
    .trim();
  return normalizeExtractedText(rootText);
}

function extractLegacyBinaryDocText(bytes: Uint8Array): string {
  const noisePatterns = [
    /Root Entry/i,
    /WordDocument/i,
    /1Table|0Table/,
    /SummaryInformation/i,
    /DocumentSummaryInformation/i,
    /Microsoft\s+(Office\s+)?Word/i,
    /CompObj/i,
    /Normal\.dotm?/i,
    /Times New Roman|Calibri|Cambria|Arial|Helvetica|Courier New|Segoe UI/i,
    /HYPERLINK\s+"?/i,
    /MERGEFORMAT/i,
  ];

  const isCleanSentence = (s: string): boolean => {
    if (s.length < 18) return false;
    if (noisePatterns.some((re) => re.test(s))) return false;
    const words = s.split(/\s+/).filter((w) => /[a-zA-Z]{2,}/.test(w));
    return words.length >= 3;
  };

  // Scan UTF-16LE runs (standard Word internal encoding)
  const utf16Runs: string[] = [];
  let current = '';
  for (let i = 0; i + 1 < bytes.length; i += 2) {
    const code = bytes[i] | (bytes[i + 1] << 8);
    const isPrintable =
      (code >= 32 && code <= 126) ||
      code === 10 ||
      code === 13 ||
      code === 9 ||
      (code >= 160 && code <= 255) ||
      code === 8211 ||
      code === 8212 ||
      code === 8216 ||
      code === 8217 ||
      code === 8220 ||
      code === 8221;

    if (isPrintable) {
      current += code === 13 ? '\n' : String.fromCharCode(code);
    } else {
      if (current.trim().length >= 18) {
        utf16Runs.push(current.trim());
      }
      current = '';
    }
  }
  if (current.trim().length >= 18) utf16Runs.push(current.trim());

  const cleanUtf16 = utf16Runs
    .flatMap((block) => block.split(/\n+/))
    .map((line) => line.replace(/[ \t]+/g, ' ').trim())
    .filter(isCleanSentence);

  if (cleanUtf16.length > 0) {
    return normalizeExtractedText(Array.from(new Set(cleanUtf16)).join('\n\n'));
  }

  // Fallback: ASCII / Windows-1252 runs
  const asciiRuns: string[] = [];
  let asciiBuf = '';
  for (let i = 0; i < bytes.length; i++) {
    const b = bytes[i];
    if ((b >= 32 && b <= 126) || b === 10 || b === 13 || b === 9) {
      asciiBuf += b === 13 ? '\n' : String.fromCharCode(b);
    } else {
      if (asciiBuf.trim().length >= 18) {
        asciiRuns.push(asciiBuf.trim());
      }
      asciiBuf = '';
    }
  }
  if (asciiBuf.trim().length >= 18) asciiRuns.push(asciiBuf.trim());

  const cleanAscii = asciiRuns
    .flatMap((block) => block.split(/\n+/))
    .map((line) => line.replace(/[ \t]+/g, ' ').trim())
    .filter(isCleanSentence);

  return normalizeExtractedText(Array.from(new Set(cleanAscii)).join('\n\n'));
}

function decodeTextBuffer(bytes: Uint8Array): string {
  const utf8 = new TextDecoder('utf-8', { fatal: false }).decode(bytes);
  const replacementCount = (utf8.match(/\uFFFD/g) || []).length;
  if (replacementCount > Math.max(8, utf8.length * 0.03)) {
    return new TextDecoder('windows-1252', { fatal: false }).decode(bytes);
  }
  return utf8;
}

export async function extractTextFromUploadedFile(
  file: File
): Promise<ParsedDocumentResult> {
  const arrayBuffer = await file.arrayBuffer();
  const bytes = new Uint8Array(arrayBuffer);
  const ext = (file.name.split('.').pop() || '').toLowerCase();

  // 1. PDF check (by extension or %PDF- signature)
  if (ext === 'pdf' || startsWithBytes(bytes, [0x25, 0x50, 0x44, 0x46, 0x2d])) {
    return extractPdfText(arrayBuffer);
  }

  // 2. ZIP-based Office/OpenDocument containers (PK\x03\x04)
  if (
    ext === 'docx' ||
    ext === 'odt' ||
    ext === 'pptx' ||
    ext === 'xlsx' ||
    ext === 'epub' ||
    startsWithBytes(bytes, [0x50, 0x4b, 0x03, 0x04])
  ) {
    return extractDocxOrZipText(arrayBuffer, ext);
  }

  // 3. OLE2 legacy binary (.doc)
  if (startsWithBytes(bytes, [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1])) {
    const text = extractLegacyBinaryDocText(bytes);
    if (!text) {
      throw new Error(
        'Could not extract readable text from this legacy .doc file. Try saving it as .docx or .pdf.'
      );
    }
    return { text, formatLabel: 'DOC' };
  }

  // 4. Text-based and markup formats (RTF, HTML, XML, JSON, MD, TXT, CSV, or anything else)
  const decoded = decodeTextBuffer(bytes);
  const trimmed = decoded.trim();

  if (ext === 'rtf' || trimmed.startsWith('{\\rtf')) {
    const rtfText = extractRtfText(decoded);
    if (!rtfText) {
      throw new Error('This RTF document did not contain readable text.');
    }
    return { text: rtfText, formatLabel: 'RTF' };
  }

  if (
    ext === 'html' ||
    ext === 'htm' ||
    ext === 'xhtml' ||
    ext === 'xml' ||
    /^<!doctype\s+html|^<html|^<\?xml/i.test(trimmed)
  ) {
    const htmlText = extractHtmlOrXmlString(decoded);
    if (htmlText) {
      return {
        text: htmlText,
        formatLabel: ext ? ext.toUpperCase() : 'HTML',
      };
    }
  }

  if (ext === 'json') {
    try {
      const parsed = JSON.parse(decoded);
      return {
        text: JSON.stringify(parsed, null, 2),
        formatLabel: 'JSON',
      };
    } catch {
      // Fall through as plain text
    }
  }

  // Legacy .doc file that wasn't OLE2, RTF, HTML, or ZIP — try extracting readable lines
  if (ext === 'doc') {
    const clean = normalizeExtractedText(decoded);
    if (clean) return { text: clean, formatLabel: 'DOC' };
  }

  const normalized = normalizeExtractedText(decoded);
  if (!normalized) {
    throw new Error(`"${file.name}" appears empty or contains no readable text.`);
  }

  // Guard against arbitrary binary files (images/executables) dropped with zero readable words
  const printableRatio =
    (normalized.match(/[a-zA-Z0-9\s.,;:'"()\-_/]/g) || []).length /
    Math.max(1, normalized.length);
  if (printableRatio < 0.45) {
    const fallback = extractLegacyBinaryDocText(bytes);
    if (fallback) {
      return {
        text: fallback,
        formatLabel: ext ? ext.toUpperCase() : 'FILE',
      };
    }
    throw new Error(
      `"${file.name}" appears to be a non-text binary file. Please upload a PDF, Word (.doc/.docx), RTF, ODT, or text document.`
    );
  }

  return {
    text: normalized,
    formatLabel: ext ? ext.toUpperCase() : 'TEXT',
  };
}

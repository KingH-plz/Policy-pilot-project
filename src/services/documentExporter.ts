import JSZip from 'jszip';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

export interface AppliedDocumentEdit {
  original: string;
  updated: string;
}

export interface ExportDocumentResult {
  blob: Blob;
  filename: string;
  formatLabel: string;
  durationMs: number;
  patchedInPlace: boolean;
  notice?: string;
}

function sanitizeFilenameBase(name: string): string {
  return name.replace(/[\\/:*?"<>|]+/g, '_').trim() || 'document';
}

function splitNameAndExt(fileName: string): { base: string; ext: string } {
  const safe = sanitizeFilenameBase(fileName);
  const lastDot = safe.lastIndexOf('.');
  if (lastDot <= 0) {
    return { base: safe, ext: '' };
  }
  return {
    base: safe.slice(0, lastDot),
    ext: safe.slice(lastDot + 1).toLowerCase(),
  };
}

export function buildEditedFilename(fileName: string, overrideExt?: string): string {
  const { base, ext } = splitNameAndExt(fileName);
  const finalExt = (overrideExt ?? ext) || 'txt';
  const cleanBase = base.endsWith('_edited') ? base : `${base}_edited`;
  return `${cleanBase}.${finalExt}`;
}

export function getExportFormatLabel(fileName: string, formatLabel?: string): string {
  const { ext } = splitNameAndExt(fileName);
  if (formatLabel) return formatLabel.toUpperCase();
  return (ext || 'TXT').toUpperCase();
}

function normalizeWs(s: string): string {
  return s.replace(/\s+/g, ' ').trim();
}

function toWinAnsiSafe(text: string): string {
  return text
    .replace(/[\u2018\u2019\u201A\u201B]/g, "'")
    .replace(/[\u201C\u201D\u201E\u201F]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/\u2022/g, '*')
    .replace(/\u00A0/g, ' ')
    .replace(/\u00A7/g, 'Section ')
    .replace(/\u2713|\u2714/g, '[OK]')
    .replace(/[^\x09\x0A\x0D\x20-\x7E\xA1-\xFF]/g, '');
}

function escapeXmlText(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeRtf(text: string): string {
  let out = '';
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const code = text.charCodeAt(i);
    if (ch === '\\' || ch === '{' || ch === '}') {
      out += `\\${ch}`;
    } else if (ch === '\n') {
      out += '\\par\n';
    } else if (code > 127) {
      const signed = code > 32767 ? code - 65536 : code;
      out += `\\u${signed}?`;
    } else {
      out += ch;
    }
  }
  return out;
}

function patchParagraphTextNodes(
  textNodes: Element[],
  original: string,
  updated: string,
  setPreserveSpace: (el: Element) => void
): boolean {
  if (textNodes.length === 0) return false;
  const fullText = textNodes.map((n) => n.textContent ?? '').join('');
  const normFull = normalizeWs(fullText);
  const normOrig = normalizeWs(original);
  if (!normOrig || !normFull) return false;

  // Exact match against entire paragraph (most common case)
  if (normFull === normOrig) {
    textNodes[0].textContent = updated;
    setPreserveSpace(textNodes[0]);
    for (let i = 1; i < textNodes.length; i++) {
      textNodes[i].textContent = '';
    }
    return true;
  }

  // Exact substring match inside a paragraph
  const directIdx = fullText.indexOf(original.trim());
  if (directIdx !== -1) {
    const nextText =
      fullText.slice(0, directIdx) +
      updated +
      fullText.slice(directIdx + original.trim().length);
    textNodes[0].textContent = nextText;
    setPreserveSpace(textNodes[0]);
    for (let i = 1; i < textNodes.length; i++) {
      textNodes[i].textContent = '';
    }
    return true;
  }

  // Loose match using leading 40 chars when PDF/DOCX extraction altered whitespace
  const prefix = normOrig.slice(0, Math.min(48, normOrig.length));
  if (prefix.length >= 20 && normFull.includes(prefix)) {
    textNodes[0].textContent = updated;
    setPreserveSpace(textNodes[0]);
    for (let i = 1; i < textNodes.length; i++) {
      textNodes[i].textContent = '';
    }
    return true;
  }

  return false;
}

function buildMinimalDocxXml(content: string): string {
  const paragraphs = content
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter(Boolean);

  const pXml = paragraphs
    .map((block) => {
      const lines = block.split('\n');
      const runs = lines
        .map((line, i) => {
          const br = i > 0 ? '<w:br/>' : '';
          return `${br}<w:r><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/><w:sz w:val="22"/></w:rPr><w:t xml:space="preserve">${escapeXmlText(
            line
          )}</w:t></w:r>`;
        })
        .join('');
      return `<w:p><w:pPr><w:spacing w:after="160" w:line="276" w:lineRule="auto"/></w:pPr>${runs}</w:p>`;
    })
    .join('');

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    ${pXml}
    <w:sectPr>
      <w:pgSz w:w="12240" w:h="15840"/>
      <w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440"/>
    </w:sectPr>
  </w:body>
</w:document>`;
}

async function generateCleanDocxBlob(content: string): Promise<Blob> {
  const zip = new JSZip();
  zip.file(
    '[Content_Types].xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`
  );
  zip.file(
    '_rels/.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`
  );
  zip.file('word/document.xml', buildMinimalDocxXml(content));
  return zip.generateAsync({
    type: 'blob',
    mimeType:
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    compression: 'DEFLATE',
    compressionOptions: { level: 1 },
  });
}

async function patchDocxInPlace(
  file: File,
  content: string,
  edits: AppliedDocumentEdit[]
): Promise<{ blob: Blob; patchedInPlace: boolean; notice?: string }> {
  const arrayBuffer = await file.arrayBuffer();
  const zip = await JSZip.loadAsync(arrayBuffer);
  const docXmlFile = zip.file('word/document.xml');
  if (!docXmlFile) {
    const blob = await generateCleanDocxBlob(content);
    return {
      blob,
      patchedInPlace: false,
      notice: 'Generated a clean updated DOCX document.',
    };
  }

  const xmlStr = await docXmlFile.async('string');
  const parser = new DOMParser();
  const xmlDoc = parser.parseFromString(xmlStr, 'application/xml');
  if (xmlDoc.getElementsByTagName('parsererror').length > 0) {
    const blob = await generateCleanDocxBlob(content);
    return {
      blob,
      patchedInPlace: false,
      notice: 'Generated a clean updated DOCX document.',
    };
  }

  const paragraphs = Array.from(xmlDoc.getElementsByTagName('w:p'));
  let matchedCount = 0;

  for (const edit of edits) {
    if (!edit.original.trim() || edit.original === edit.updated) continue;
    for (const p of paragraphs) {
      const tNodes = Array.from(p.getElementsByTagName('w:t'));
      const didPatch = patchParagraphTextNodes(
        tNodes,
        edit.original,
        edit.updated,
        (el) => el.setAttribute('xml:space', 'preserve')
      );
      if (didPatch) {
        matchedCount += 1;
        break;
      }
    }
  }

  // If user edited text manually outside clause-rewrite buttons and nothing matched, rebuild cleanly
  if (matchedCount === 0 && edits.length === 0) {
    return {
      blob: file,
      patchedInPlace: true,
    };
  }
  if (matchedCount === 0) {
    const blob = await generateCleanDocxBlob(content);
    return {
      blob,
      patchedInPlace: false,
      notice: 'Exported edited clauses into a clean DOCX preserving your changes.',
    };
  }

  const serialized = new XMLSerializer().serializeToString(xmlDoc);
  zip.file('word/document.xml', serialized);
  const blob = await zip.generateAsync({
    type: 'blob',
    mimeType:
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    compression: 'DEFLATE',
    compressionOptions: { level: 1 },
  });

  return {
    blob,
    patchedInPlace: true,
    notice: `Patched ${matchedCount} change${matchedCount === 1 ? '' : 's'} directly in the original Word layout.`,
  };
}

async function patchOdtInPlace(
  file: File,
  edits: AppliedDocumentEdit[]
): Promise<{ blob: Blob; patchedInPlace: boolean; notice?: string }> {
  const arrayBuffer = await file.arrayBuffer();
  const zip = await JSZip.loadAsync(arrayBuffer);
  const contentXml = zip.file('content.xml');
  if (!contentXml) {
    return { blob: file, patchedInPlace: false };
  }

  const xmlStr = await contentXml.async('string');
  const parser = new DOMParser();
  const xmlDoc = parser.parseFromString(xmlStr, 'application/xml');
  const blocks = [
    ...Array.from(xmlDoc.getElementsByTagName('text:p')),
    ...Array.from(xmlDoc.getElementsByTagName('text:h')),
  ];

  let matchedCount = 0;
  for (const edit of edits) {
    for (const el of blocks) {
      const full = normalizeWs(el.textContent ?? '');
      const normOrig = normalizeWs(edit.original);
      if (full && normOrig && (full === normOrig || full.includes(normOrig.slice(0, 48)))) {
        el.textContent = edit.updated;
        matchedCount += 1;
        break;
      }
    }
  }

  zip.file('content.xml', new XMLSerializer().serializeToString(xmlDoc));
  const blob = await zip.generateAsync({
    type: 'blob',
    mimeType: 'application/vnd.oasis.opendocument.text',
    compression: 'DEFLATE',
    compressionOptions: { level: 1 },
  });

  return {
    blob,
    patchedInPlace: matchedCount > 0,
    notice:
      matchedCount > 0
        ? `Patched ${matchedCount} change${matchedCount === 1 ? '' : 's'} inside the original ODT file.`
        : undefined,
  };
}

function wrapTextLines(
  text: string,
  font: Awaited<ReturnType<PDFDocument['embedFont']>>,
  fontSize: number,
  maxWidth: number
): string[] {
  const paragraphs = text.split('\n');
  const output: string[] = [];

  for (const para of paragraphs) {
    const words = para.split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      output.push('');
      continue;
    }

    let line = words[0];
    for (let i = 1; i < words.length; i++) {
      const candidate = `${line} ${words[i]}`;
      if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
        line = candidate;
      } else {
        output.push(line);
        line = words[i];
      }
    }
    output.push(line);
  }
  return output;
}

async function generateUpdatedPdfBlob(
  title: string,
  content: string,
  originalFile?: File
): Promise<Blob> {
  let pageWidth = 612; // US Letter default
  let pageHeight = 792;

  if (originalFile) {
    try {
      const origBytes = await originalFile.arrayBuffer();
      const origDoc = await PDFDocument.load(origBytes, {
        ignoreEncryption: true,
      });
      if (origDoc.getPageCount() > 0) {
        const size = origDoc.getPage(0).getSize();
        if (size.width > 200 && size.height > 200) {
          pageWidth = size.width;
          pageHeight = size.height;
        }
      }
    } catch {
      // Fall back to standard US Letter
    }
  }

  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(toWinAnsiSafe(title));
  pdfDoc.setProducer('PolicyPilot');

  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const marginX = 56;
  const marginTop = 64;
  const marginBottom = 56;
  const contentWidth = pageWidth - marginX * 2;
  const bodySize = 10.5;
  const lineHeight = 15.5;
  const paraGap = 10;

  let page = pdfDoc.addPage([pageWidth, pageHeight]);
  let cursorY = pageHeight - marginTop;

  // Clean document header
  const headerLines = wrapTextLines(
    toWinAnsiSafe(title),
    boldFont,
    13.5,
    contentWidth
  );
  for (const hLine of headerLines) {
    page.drawText(hLine, {
      x: marginX,
      y: cursorY,
      size: 13.5,
      font: boldFont,
      color: rgb(0.08, 0.11, 0.2),
    });
    cursorY -= 19;
  }

  page.drawLine({
    start: { x: marginX, y: cursorY + 4 },
    end: { x: pageWidth - marginX, y: cursorY + 4 },
    thickness: 0.75,
    color: rgb(0.78, 0.82, 0.9),
  });
  cursorY -= 16;

  const blocks = content
    .split(/\n\s*\n/)
    .map((b) => toWinAnsiSafe(b.trim()))
    .filter(Boolean);

  for (const block of blocks) {
    const wrapped = wrapTextLines(block, font, bodySize, contentWidth);
    for (let lineIdx = 0; lineIdx < wrapped.length; lineIdx++) {
      if (cursorY < marginBottom) {
        page = pdfDoc.addPage([pageWidth, pageHeight]);
        cursorY = pageHeight - marginTop;
      }

      const line = wrapped[lineIdx];
      const headingMatch =
        lineIdx === 0 ? line.match(/^(\d+(?:\.\d+)*\.?\s+[^:]{2,55}:)(.*)$/) : null;

      if (headingMatch) {
        const prefix = headingMatch[1];
        const rest = headingMatch[2];
        page.drawText(prefix, {
          x: marginX,
          y: cursorY,
          size: bodySize,
          font: boldFont,
          color: rgb(0.09, 0.12, 0.18),
        });
        if (rest) {
          const prefixWidth = boldFont.widthOfTextAtSize(prefix, bodySize);
          page.drawText(rest, {
            x: marginX + prefixWidth,
            y: cursorY,
            size: bodySize,
            font,
            color: rgb(0.16, 0.19, 0.26),
          });
        }
      } else {
        page.drawText(line, {
          x: marginX,
          y: cursorY,
          size: bodySize,
          font,
          color: rgb(0.16, 0.19, 0.26),
        });
      }
      cursorY -= lineHeight;
    }
    cursorY -= paraGap;
  }

  // Subtle page numbering footer
  const totalPages = pdfDoc.getPageCount();
  for (let i = 0; i < totalPages; i++) {
    const p = pdfDoc.getPage(i);
    const footer = `Page ${i + 1} of ${totalPages}`;
    const footerWidth = font.widthOfTextAtSize(footer, 8.5);
    p.drawText(footer, {
      x: (pageWidth - footerWidth) / 2,
      y: 28,
      size: 8.5,
      font,
      color: rgb(0.45, 0.5, 0.6),
    });
  }

  const pdfBytes = await pdfDoc.save({ useObjectStreams: true });
  return new Blob([new Uint8Array(pdfBytes)], { type: 'application/pdf' });
}

async function patchHtmlInPlace(
  file: File,
  edits: AppliedDocumentEdit[],
  content: string
): Promise<Blob> {
  const rawHtml = await file.text();
  if (edits.length === 0) return file;

  const parser = new DOMParser();
  const doc = parser.parseFromString(rawHtml, 'text/html');
  const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
  const textNodes: Text[] = [];
  let current = walker.nextNode();
  while (current) {
    textNodes.push(current as Text);
    current = walker.nextNode();
  }

  let changed = false;
  for (const edit of edits) {
    const normOrig = normalizeWs(edit.original);
    for (const node of textNodes) {
      const val = node.nodeValue ?? '';
      if (val.includes(edit.original.trim())) {
        node.nodeValue = val.replace(edit.original.trim(), edit.updated);
        changed = true;
        break;
      }
      if (normOrig && normalizeWs(val) === normOrig) {
        node.nodeValue = edit.updated;
        changed = true;
        break;
      }
    }
  }

  const finalHtml = changed
    ? `<!DOCTYPE html>\n${doc.documentElement.outerHTML}`
    : `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${escapeXmlText(
        file.name
      )}</title></head><body>${content
        .split(/\n\s*\n/)
        .map((p) => `<p>${escapeXmlText(p.trim())}</p>`)
        .join('\n')}</body></html>`;

  return new Blob([finalHtml], { type: 'text/html;charset=utf-8' });
}

export async function exportEditedDocument(params: {
  fileName: string;
  content: string;
  originalFile?: File;
  formatLabel?: string;
  edits?: AppliedDocumentEdit[];
  hasContentChanged?: boolean;
}): Promise<ExportDocumentResult> {
  const t0 = performance.now();
  const { fileName, content, originalFile, formatLabel } = params;
  const edits = params.edits ?? [];
  const hasChanges = Boolean(params.hasContentChanged || edits.length > 0);
  const { ext } = splitNameAndExt(fileName);
  const resolvedExt = ext || (formatLabel ? formatLabel.toLowerCase() : 'txt');

  // Ultra-fast path: no edits yet & original file exists -> return untouched original immediately
  if (originalFile && !hasChanges) {
    return {
      blob: originalFile,
      filename: sanitizeFilenameBase(originalFile.name),
      formatLabel: getExportFormatLabel(fileName, formatLabel),
      durationMs: Math.max(1, Math.round(performance.now() - t0)),
      patchedInPlace: true,
    };
  }

  // 1. Word (.docx) — patch XML inside original ZIP preserving styles, headers, footers & tables
  if (resolvedExt === 'docx') {
    if (originalFile) {
      const patched = await patchDocxInPlace(originalFile, content, edits);
      return {
        blob: patched.blob,
        filename: buildEditedFilename(fileName, 'docx'),
        formatLabel: 'DOCX',
        durationMs: Math.max(1, Math.round(performance.now() - t0)),
        patchedInPlace: patched.patchedInPlace,
        notice: patched.notice,
      };
    }
    const blob = await generateCleanDocxBlob(content);
    return {
      blob,
      filename: buildEditedFilename(fileName, 'docx'),
      formatLabel: 'DOCX',
      durationMs: Math.max(1, Math.round(performance.now() - t0)),
      patchedInPlace: false,
    };
  }

  // 2. Legacy binary Word (.doc) -> fast clean modern Word (.docx) so it opens with zero corruption
  if (resolvedExt === 'doc') {
    const blob = await generateCleanDocxBlob(content);
    return {
      blob,
      filename: buildEditedFilename(fileName, 'docx'),
      formatLabel: 'DOCX',
      durationMs: Math.max(1, Math.round(performance.now() - t0)),
      patchedInPlace: false,
      notice: 'Saved as a valid Word (.docx) file so it opens cleanly with your edits.',
    };
  }

  // 3. PDF (.pdf) -> valid multi-page PDF preserving original page dimensions
  if (resolvedExt === 'pdf') {
    const blob = await generateUpdatedPdfBlob(
      buildEditedFilename(fileName, 'pdf').replace(/\.pdf$/i, ''),
      content,
      originalFile
    );
    return {
      blob,
      filename: buildEditedFilename(fileName, 'pdf'),
      formatLabel: 'PDF',
      durationMs: Math.max(1, Math.round(performance.now() - t0)),
      patchedInPlace: false,
      notice: 'Exported updated PDF matching the original page size.',
    };
  }

  // 4. OpenDocument Text (.odt) -> patch content.xml in place
  if (resolvedExt === 'odt' && originalFile) {
    const patched = await patchOdtInPlace(originalFile, edits);
    return {
      blob: patched.blob,
      filename: buildEditedFilename(fileName, 'odt'),
      formatLabel: 'ODT',
      durationMs: Math.max(1, Math.round(performance.now() - t0)),
      patchedInPlace: patched.patchedInPlace,
      notice: patched.notice,
    };
  }

  // 5. HTML / HTM -> patch text nodes inside original HTML
  if ((resolvedExt === 'html' || resolvedExt === 'htm') && originalFile) {
    const blob = await patchHtmlInPlace(originalFile, edits, content);
    return {
      blob,
      filename: buildEditedFilename(fileName, resolvedExt),
      formatLabel: 'HTML',
      durationMs: Math.max(1, Math.round(performance.now() - t0)),
      patchedInPlace: true,
    };
  }

  // 6. RTF
  if (resolvedExt === 'rtf') {
    const rtfBody = `{\\rtf1\\ansi\\deff0{\\fonttbl{\\f0 Calibri;}}\\fs22\n${escapeRtf(
      content
    )}\n}`;
    return {
      blob: new Blob([rtfBody], { type: 'application/rtf' }),
      filename: buildEditedFilename(fileName, 'rtf'),
      formatLabel: 'RTF',
      durationMs: Math.max(1, Math.round(performance.now() - t0)),
      patchedInPlace: false,
    };
  }

  // 7. Plain-text, Markdown, CSV, JSON, XML, etc. -> exact original MIME & extension
  const mimeMap: Record<string, string> = {
    md: 'text/markdown;charset=utf-8',
    markdown: 'text/markdown;charset=utf-8',
    csv: 'text/csv;charset=utf-8',
    json: 'application/json;charset=utf-8',
    xml: 'application/xml;charset=utf-8',
    html: 'text/html;charset=utf-8',
    htm: 'text/html;charset=utf-8',
    txt: 'text/plain;charset=utf-8',
  };

  return {
    blob: new Blob([content], {
      type: mimeMap[resolvedExt] || 'text/plain;charset=utf-8',
    }),
    filename: buildEditedFilename(fileName, resolvedExt),
    formatLabel: getExportFormatLabel(fileName, formatLabel),
    durationMs: Math.max(1, Math.round(performance.now() - t0)),
    patchedInPlace: true,
  };
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

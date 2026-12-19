import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import mammoth from 'mammoth';
import {
  Download,
  FileText,
  Loader2,
  ZoomIn,
  ZoomOut,
  AlertCircle,
  File as FileIcon,
} from 'lucide-react';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface OriginalFileViewerProps {
  file?: File;
  fileName: string;
  formatLabel?: string;
  content: string;
  hasEdits?: boolean;
  isExporting?: boolean;
  onDownloadEdited?: () => void;
}

const ALLOWED_TAGS = new Set([
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'p',
  'div',
  'span',
  'strong',
  'b',
  'em',
  'i',
  'u',
  's',
  'sub',
  'sup',
  'br',
  'hr',
  'ul',
  'ol',
  'li',
  'blockquote',
  'pre',
  'code',
  'table',
  'thead',
  'tbody',
  'tfoot',
  'tr',
  'th',
  'td',
  'a',
]);

function isSafeHref(raw: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (/^(https?:|mailto:)/i.test(trimmed)) return trimmed;
  return null;
}

function renderSafeDomNode(node: ChildNode, key: string): ReactNode {
  if (node.nodeType === Node.TEXT_NODE) {
    return node.textContent;
  }
  if (node.nodeType !== Node.ELEMENT_NODE) {
    return null;
  }

  const el = node as Element;
  const tag = el.tagName.toLowerCase();
  if (!ALLOWED_TAGS.has(tag)) {
    return Array.from(el.childNodes).map((child, idx) =>
      renderSafeDomNode(child, `${key}-${idx}`)
    );
  }

  const children = Array.from(el.childNodes).map((child, idx) =>
    renderSafeDomNode(child, `${key}-${idx}`)
  );

  switch (tag) {
    case 'h1':
      return (
        <h1 key={key} className="text-2xl font-extrabold text-slate-900 mt-5 mb-2.5 leading-snug">
          {children}
        </h1>
      );
    case 'h2':
      return (
        <h2 key={key} className="text-xl font-bold text-slate-900 mt-5 mb-2 leading-snug">
          {children}
        </h2>
      );
    case 'h3':
      return (
        <h3 key={key} className="text-base font-bold text-slate-900 mt-4 mb-1.5">
          {children}
        </h3>
      );
    case 'h4':
    case 'h5':
    case 'h6':
      return (
        <h4 key={key} className="text-sm font-bold text-slate-800 mt-3 mb-1">
          {children}
        </h4>
      );
    case 'p':
      return (
        <p key={key} className="text-sm leading-7 text-slate-800 mb-3">
          {children}
        </p>
      );
    case 'strong':
    case 'b':
      return (
        <strong key={key} className="font-bold text-slate-900">
          {children}
        </strong>
      );
    case 'em':
    case 'i':
      return (
        <em key={key} className="italic">
          {children}
        </em>
      );
    case 'u':
      return (
        <u key={key} className="underline">
          {children}
        </u>
      );
    case 's':
      return (
        <s key={key} className="line-through">
          {children}
        </s>
      );
    case 'br':
      return <br key={key} />;
    case 'hr':
      return <hr key={key} className="my-5 border-slate-300" />;
    case 'ul':
      return (
        <ul key={key} className="list-disc pl-6 mb-3 space-y-1 text-sm leading-relaxed text-slate-800">
          {children}
        </ul>
      );
    case 'ol':
      return (
        <ol key={key} className="list-decimal pl-6 mb-3 space-y-1 text-sm leading-relaxed text-slate-800">
          {children}
        </ol>
      );
    case 'li':
      return <li key={key}>{children}</li>;
    case 'blockquote':
      return (
        <blockquote
          key={key}
          className="border-l-4 border-indigo-400 bg-slate-50 pl-4 pr-3 py-2 my-3 text-sm italic text-slate-700 rounded-r"
        >
          {children}
        </blockquote>
      );
    case 'table':
      return (
        <div key={key} className="my-4 overflow-x-auto rounded-lg border border-slate-300">
          <table className="w-full border-collapse text-left text-xs sm:text-sm text-slate-800">
            {children}
          </table>
        </div>
      );
    case 'thead':
      return (
        <thead key={key} className="bg-slate-100 font-semibold text-slate-900">
          {children}
        </thead>
      );
    case 'tbody':
      return <tbody key={key}>{children}</tbody>;
    case 'tfoot':
      return <tfoot key={key} className="bg-slate-50">{children}</tfoot>;
    case 'tr':
      return (
        <tr key={key} className="border-b border-slate-200 last:border-b-0">
          {children}
        </tr>
      );
    case 'th':
      return (
        <th key={key} className="px-3 py-2 border-r border-slate-200 last:border-r-0 font-bold">
          {children}
        </th>
      );
    case 'td':
      return (
        <td key={key} className="px-3 py-2 border-r border-slate-200 last:border-r-0 align-top">
          {children}
        </td>
      );
    case 'a': {
      const safeHref = isSafeHref(el.getAttribute('href'));
      if (!safeHref) return <span key={key}>{children}</span>;
      return (
        <a
          key={key}
          href={safeHref}
          target="_blank"
          rel="noopener noreferrer"
          className="text-indigo-700 underline hover:text-indigo-900"
        >
          {children}
        </a>
      );
    }
    case 'code':
      return (
        <code key={key} className="font-mono text-xs bg-slate-100 px-1 py-0.5 rounded text-slate-800">
          {children}
        </code>
      );
    case 'pre':
      return (
        <pre key={key} className="font-mono text-xs bg-slate-100 p-3 rounded-lg overflow-x-auto my-3 text-slate-800">
          {children}
        </pre>
      );
    case 'sub':
      return <sub key={key}>{children}</sub>;
    case 'sup':
      return <sup key={key}>{children}</sup>;
    default:
      return <div key={key}>{children}</div>;
  }
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function PdfPagesCanvas({ file, zoom }: { file: File; zoom: number }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [pageCount, setPageCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    let loadingTask: ReturnType<typeof pdfjsLib.getDocument> | null = null;

    const renderPdf = async () => {
      setLoading(true);
      setError(null);
      const host = containerRef.current;
      if (host) host.innerHTML = '';

      try {
        const buffer = await file.arrayBuffer();
        loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer) });
        const pdfDoc = await loadingTask.promise;
        if (cancelled) {
          await loadingTask.destroy();
          return;
        }
        setPageCount(pdfDoc.numPages);

        const maxPages = Math.min(pdfDoc.numPages, 25);
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const hostWidth = host ? Math.max(host.clientWidth - 32, 320) : 700;

        for (let pageNum = 1; pageNum <= maxPages; pageNum++) {
          if (cancelled || !host) break;
          const page = await pdfDoc.getPage(pageNum);
          const baseViewport = page.getViewport({ scale: 1 });
          const fitScale = Math.min(hostWidth / baseViewport.width, 1.5);
          const scale = fitScale * zoom;
          const viewport = page.getViewport({ scale });

          const wrapper = document.createElement('div');
          wrapper.className = 'flex flex-col items-center gap-1.5';

          const canvas = document.createElement('canvas');
          canvas.width = Math.floor(viewport.width * dpr);
          canvas.height = Math.floor(viewport.height * dpr);
          canvas.style.width = `${Math.floor(viewport.width)}px`;
          canvas.style.height = `${Math.floor(viewport.height)}px`;
          canvas.className =
            'rounded-md bg-white shadow-xl shadow-black/25 ring-1 ring-slate-200/80 max-w-full';

          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            await page.render({ canvasContext: ctx, viewport, canvas }).promise;
          }

          const caption = document.createElement('span');
          caption.className = 'font-mono text-[10px] text-slate-400';
          caption.textContent = `Page ${pageNum} of ${pdfDoc.numPages}`;

          wrapper.appendChild(canvas);
          wrapper.appendChild(caption);
          host.appendChild(wrapper);
        }

        if (!cancelled && pdfDoc.numPages > maxPages && host) {
          const note = document.createElement('p');
          note.className = 'text-xs text-slate-400 text-center py-2';
          note.textContent = `Showing first ${maxPages} of ${pdfDoc.numPages} pages. Download the original file to view all pages.`;
          host.appendChild(note);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to render this PDF preview.'
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void renderPdf();

    return () => {
      cancelled = true;
      if (loadingTask) {
        void loadingTask.destroy();
      }
    };
  }, [file, zoom]);

  return (
    <div className="relative">
      {loading && (
        <div className="flex items-center justify-center gap-2 py-12 text-xs text-slate-400">
          <Loader2 className="h-4 w-4 animate-spin text-indigo-400" />
          <span>Rendering original PDF pages...</span>
        </div>
      )}
      {error && (
        <div className="m-4 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs text-rose-300 flex items-start gap-2">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}
      {!loading && !error && pageCount > 0 && (
        <div className="sr-only">Rendered {pageCount} pages</div>
      )}
      <div
        ref={containerRef}
        className="flex flex-col items-center gap-5 px-4 py-5 overflow-x-auto"
      />
    </div>
  );
}

function DocxRichViewer({ file }: { file: File }) {
  const [nodes, setNodes] = useState<ReactNode[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const parseDocx = async () => {
      setLoading(true);
      setError(null);
      try {
        const buffer = await file.arrayBuffer();
        const result = await mammoth.convertToHtml({ arrayBuffer: buffer });
        if (cancelled) return;
        const parser = new DOMParser();
        const doc = parser.parseFromString(result.value || '', 'text/html');
        const rendered = Array.from(doc.body.childNodes).map((child, idx) =>
          renderSafeDomNode(child, `docx-${idx}`)
        );
        setNodes(rendered);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? `Could not render Word formatting (${err.message}).`
              : 'Could not render Word formatting.'
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void parseDocx();
    return () => {
      cancelled = true;
    };
  }, [file]);

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 py-12 text-xs text-slate-400">
        <Loader2 className="h-4 w-4 animate-spin text-indigo-400" />
        <span>Rendering original Word document...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="m-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-200 flex items-start gap-2">
        <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
        <span>{error} Switch to &ldquo;Edit Clauses&rdquo; to inspect the extracted text or download the original file.</span>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 flex justify-center">
      <article className="w-full max-w-[760px] rounded-xl bg-white px-7 py-8 sm:px-10 sm:py-10 shadow-xl shadow-black/25 ring-1 ring-slate-200 text-slate-900">
        {nodes && nodes.length > 0 ? (
          nodes
        ) : (
          <p className="text-sm text-slate-500 italic">
            This Word document appears empty.
          </p>
        )}
      </article>
    </div>
  );
}

function PaperTextViewer({
  fileName,
  content,
  note,
}: {
  fileName: string;
  content: string;
  note?: string;
}) {
  const blocks = useMemo(
    () =>
      content
        .split(/\n\s*\n/)
        .map((b) => b.trim())
        .filter(Boolean),
    [content]
  );

  return (
    <div className="p-4 sm:p-6 flex justify-center">
      <article className="w-full max-w-[760px] rounded-xl bg-white px-7 py-8 sm:px-10 sm:py-10 shadow-xl shadow-black/25 ring-1 ring-slate-200 text-slate-900">
        <header className="mb-6 border-b border-slate-200 pb-4">
          <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-indigo-600 font-semibold">
            Document Preview
          </div>
          <h2 className="mt-1 text-lg sm:text-xl font-extrabold text-slate-900 break-words">
            {fileName}
          </h2>
          {note && (
            <p className="mt-1.5 text-xs text-slate-500">{note}</p>
          )}
        </header>

        <div className="space-y-4">
          {blocks.length > 0 ? (
            blocks.map((block, idx) => {
              const lines = block.split('\n');
              const firstLine = lines[0]?.trim() || '';
              const headingMatch = firstLine.match(/^(\d+(?:\.\d+)*\.?\s+[^:]{2,70}:)(.*)$/);
              if (headingMatch && lines.length === 1) {
                return (
                  <p key={idx} className="text-sm leading-7 text-slate-800">
                    <strong className="font-bold text-slate-900">{headingMatch[1]}</strong>
                    {headingMatch[2]}
                  </p>
                );
              }
              return (
                <p
                  key={idx}
                  className="text-sm leading-7 text-slate-800 whitespace-pre-wrap"
                >
                  {block}
                </p>
              );
            })
          ) : (
            <p className="text-sm text-slate-500 italic">
              No text in this document yet.
            </p>
          )}
        </div>
      </article>
    </div>
  );
}

export function OriginalFileViewer({
  file,
  fileName,
  formatLabel,
  content,
  hasEdits,
  isExporting,
  onDownloadEdited,
}: OriginalFileViewerProps) {
  const [zoom, setZoom] = useState(1);
  const [objectUrl, setObjectUrl] = useState<string | null>(null);

  const ext = (fileName.split('.').pop() || '').toLowerCase();
  const mime = file?.type?.toLowerCase() || '';

  const viewerKind = useMemo<'pdf' | 'docx' | 'image' | 'doc-legacy' | 'text'>(() => {
    if (file && (mime === 'application/pdf' || ext === 'pdf' || formatLabel === 'PDF')) {
      return 'pdf';
    }
    if (
      file &&
      (ext === 'docx' ||
        mime === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
        formatLabel === 'DOCX')
    ) {
      return 'docx';
    }
    if (file && mime.startsWith('image/') && !mime.includes('svg')) {
      return 'image';
    }
    if (file && (ext === 'doc' || formatLabel === 'DOC')) {
      return 'doc-legacy';
    }
    return 'text';
  }, [file, mime, ext, formatLabel]);

  useEffect(() => {
    if (!file) {
      setObjectUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setObjectUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [file]);

  const badgeLabel =
    formatLabel ||
    (viewerKind === 'pdf'
      ? 'PDF'
      : viewerKind === 'docx'
      ? 'DOCX'
      : viewerKind === 'doc-legacy'
      ? 'DOC'
      : viewerKind === 'image'
      ? 'IMAGE'
      : (ext || 'TEXT').toUpperCase());

  return (
    <div className="mt-4 overflow-hidden rounded-2xl border border-slate-300 dark:border-white/10 bg-slate-200/70 dark:bg-[#080C14]">
      {/* Viewer Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-300/80 dark:border-white/10 bg-white/85 dark:bg-[#0E1525] px-3.5 py-2">
        <div className="flex items-center gap-2 min-w-0">
          {viewerKind === 'pdf' || viewerKind === 'docx' || viewerKind === 'doc-legacy' ? (
            <FileText className="h-3.5 w-3.5 text-indigo-500 shrink-0" />
          ) : (
            <FileIcon className="h-3.5 w-3.5 text-indigo-500 shrink-0" />
          )}
          <span className="truncate font-mono text-[11px] font-semibold text-slate-700 dark:text-slate-200">
            {file ? file.name : fileName}
          </span>
          <span className="shrink-0 rounded-md bg-indigo-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-indigo-600 dark:text-indigo-300">
            {badgeLabel}
          </span>
          {file && (
            <span className="shrink-0 font-mono text-[10px] text-slate-500 hidden sm:inline">
              {formatFileSize(file.size)}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {viewerKind === 'pdf' && file && (
            <div className="inline-flex items-center rounded-lg border border-slate-300 dark:border-white/10 bg-slate-50 dark:bg-[#080C14] overflow-hidden">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.75, Number((z - 0.15).toFixed(2))))}
                title="Zoom out"
                aria-label="Zoom out PDF"
                className="px-2 py-1 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-white/10 cursor-pointer"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <span className="px-1.5 font-mono text-[10px] text-slate-600 dark:text-slate-300 tabular-nums">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(1.75, Number((z + 0.15).toFixed(2))))}
                title="Zoom in"
                aria-label="Zoom in PDF"
                className="px-2 py-1 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-white/10 cursor-pointer"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {hasEdits && onDownloadEdited && (
            <button
              type="button"
              disabled={isExporting}
              onClick={onDownloadEdited}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white shadow-sm hover:bg-emerald-500 disabled:opacity-60 transition cursor-pointer"
            >
              {isExporting ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <Download className="h-3 w-3" />
              )}
              <span>Download Edited .{badgeLabel === 'IMAGE' ? 'PNG' : badgeLabel}</span>
            </button>
          )}

          {file && objectUrl && (
            <a
              href={objectUrl}
              download={file.name}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:border-indigo-500/50 transition"
            >
              <Download className="h-3 w-3" />
              <span>{hasEdits ? 'Original' : 'Download Original'}</span>
            </a>
          )}
        </div>
      </div>

      {/* Viewer Canvas / Document Body */}
      <div className="max-h-[540px] overflow-y-auto">
        {viewerKind === 'pdf' && file && <PdfPagesCanvas file={file} zoom={zoom} />}
        {viewerKind === 'docx' && file && <DocxRichViewer file={file} />}
        {viewerKind === 'image' && objectUrl && (
          <div className="p-5 flex justify-center">
            <img
              src={objectUrl}
              alt={fileName}
              className="max-h-[480px] rounded-lg bg-white shadow-lg ring-1 ring-slate-300 object-contain"
            />
          </div>
        )}
        {viewerKind === 'doc-legacy' && (
          <PaperTextViewer
            fileName={file?.name || fileName}
            content={content}
            note="Legacy binary .doc preview shows recovered text layout. Click Download Original to open the exact file in Word."
          />
        )}
        {viewerKind === 'text' && (
          <PaperTextViewer fileName={file?.name || fileName} content={content} />
        )}
      </div>
    </div>
  );
}

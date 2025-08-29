// Web Worker for rendering PDF thumbnails via pdf.js in worker thread
// We intentionally disable pdf.js own worker and run parsing here
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';

type DocCache = Map<string, any>; // PDFDocumentProxy

const docs: DocCache = new Map();

self.onmessage = async (e: MessageEvent) => {
  const data = e.data;
  if (!data) return;
  if (data.type === 'render') {
    const { reqId, docId, pageIndex, width } = data as {
      reqId: string;
      docId: string;
      pageIndex: number;
      width: number;
    };
    try {
      let pdf = docs.get(docId);
      if (!pdf) {
        // In this worker design, main thread does not send buffers here.
        // So we expect the document has already been cached — if not, fail gracefully.
        // To keep MVP simple, we won't implement document loading here; thumbs will be requested via a helper that uses transferable data if needed later.
        // Post a no-op error bitmap.
        throw new Error('PDF not loaded in worker');
      }
      const page = await pdf.getPage(pageIndex + 1);
      const viewport = page.getViewport({ scale: 1 });
      const scale = width / viewport.width;
      const v2 = page.getViewport({ scale });
      const canvas: OffscreenCanvas = new OffscreenCanvas(Math.ceil(v2.width), Math.ceil(v2.height));
      const ctx = canvas.getContext('2d', { alpha: false });
      await page.render({ canvasContext: ctx as any, viewport: v2 }).promise;
      const bitmap = canvas.transferToImageBitmap();
      (self as any).postMessage({ type: 'thumb', reqId, bitmap }, [bitmap]);
    } catch (err) {
      // send empty 1x1 bitmap on error
      const canvas: OffscreenCanvas = new OffscreenCanvas(1, 1);
      const ctx = canvas.getContext('2d');
      ctx?.fillRect(0, 0, 1, 1);
      const bitmap = canvas.transferToImageBitmap();
      (self as any).postMessage({ type: 'thumb', reqId, bitmap }, [bitmap]);
    }
  } else if (data.type === 'open') {
    const { docId, buffer } = data as { docId: string; buffer: ArrayBuffer };
    try {
      const loadingTask = (pdfjs as any).getDocument({ data: buffer, disableWorker: true });
      const pdf = await loadingTask.promise;
      docs.set(docId, pdf);
      (self as any).postMessage({ type: 'opened', docId, pageCount: pdf.numPages });
    } catch (e) {
      (self as any).postMessage({ type: 'open_error', docId });
    }
  }
};


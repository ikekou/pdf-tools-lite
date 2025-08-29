import { create } from "zustand";
import { readFilesAsArrayBuffers } from "./files";
import { v4 as uuidv4 } from "uuid";
import * as pdfjs from "pdfjs-dist/legacy/build/pdf.mjs";

export type Doc = {
  id: string;
  name: string;
  buffer: ArrayBuffer;
  pageCount: number;
};

export type PageItem = {
  id: string;
  docId: string;
  pageIndex: number;
  rotation: number; // 0/90/180/270
  selected: boolean;
};

type WorkerAPI = {
  worker: Worker | null;
  init: () => void;
  openDoc: (docId: string, buffer: ArrayBuffer) => Promise<void>;
  renderThumb: (docId: string, pageIndex: number, width: number) => Promise<ImageBitmap>;
};

// Worker wrapper
const workerApi: WorkerAPI = {
  worker: null,
  init() {
    if (this.worker) return;
    this.worker = new Worker(new URL("./pdfThumb.worker.ts", import.meta.url), { type: "module" });
  },
  openDoc(docId, buffer) {
    if (!this.worker) this.init();
    return new Promise((resolve) => {
      const onMessage = (e: MessageEvent) => {
        const data = e.data;
        if (data && data.type === "opened" && data.docId === docId) {
          this.worker?.removeEventListener("message", onMessage);
          resolve();
        }
      };
      this.worker?.addEventListener("message", onMessage);
      this.worker?.postMessage({ type: "open", docId, buffer }, [buffer]);
    });
  },
  renderThumb(docId, pageIndex, width) {
    if (!this.worker) this.init();
    return new Promise((resolve, reject) => {
      const id = `${docId}:${pageIndex}:${width}:${Math.random().toString(36).slice(2)}`;
      const onMessage = (e: MessageEvent) => {
        const data = e.data;
        if (data && data.type === "thumb" && data.reqId === id) {
          this.worker?.removeEventListener("message", onMessage);
          resolve(data.bitmap as ImageBitmap);
        }
      };
      const onError = (e: MessageEvent) => {
        this.worker?.removeEventListener("error", onError as any);
        reject(e);
      };
      this.worker?.addEventListener("message", onMessage);
      this.worker?.addEventListener("error", onError as any);
      this.worker?.postMessage({ type: "render", reqId: id, docId, pageIndex, width });
    });
  },
};

export type PdfState = {
  docs: Record<string, Doc>;
  pages: PageItem[];
  selectedIds: Set<string>;
  thumbScale: number; // width of thumb in px
  darkMode: boolean;
  // actions
  loadFiles: (files: File[]) => Promise<void>;
  setThumbScale: (w: number) => void;
  toggleSelect: (id: string, multi?: boolean) => void;
  clearSelection: () => void;
  selectAll: () => void;
  movePages: (fromIds: string[], toIndex: number) => void;
  rotateSelected: (deg: number) => void;
  deleteSelected: () => void;
};

export const usePdfState = create<PdfState>((set) => ({
  docs: {},
  pages: [],
  selectedIds: new Set(),
  thumbScale: Number(localStorage.getItem("ptl:thumbScale") || 160),
  darkMode: localStorage.getItem("ptl:dark") === "1",
  async loadFiles(files: File[]) {
    const pdfs = files.filter((f) => f.type === "application/pdf");
    if (pdfs.length === 0) return;
    const bufs = await readFilesAsArrayBuffers(pdfs);
    const newDocs: Record<string, Doc> = {};
    const newPages: PageItem[] = [];
    for (const { name, buffer } of bufs) {
      const id = uuidv4();
      // quick parse page count with pdfjs in worker-less mode
      const loadingTask = (pdfjs as any).getDocument({ data: buffer, disableWorker: true });
      const pdf = await loadingTask.promise;
      const pageCount = pdf.numPages as number;
      pdf.destroy();
      newDocs[id] = { id, name, buffer, pageCount };
      // send to worker for later thumb rendering
      await workerApi.openDoc(id, buffer.slice(0));
      for (let i = 0; i < pageCount; i++) {
        newPages.push({ id: `${id}:${i}:${crypto.randomUUID()}`, docId: id, pageIndex: i, rotation: 0, selected: false });
      }
    }
    set((s) => ({ docs: { ...s.docs, ...newDocs }, pages: [...s.pages, ...newPages] }));
  },
  setThumbScale(w: number) {
    localStorage.setItem("ptl:thumbScale", String(w));
    set({ thumbScale: w });
  },
  toggleSelect(id, multi) {
    set((s) => {
      const selected = new Set(s.selectedIds);
      if (multi) {
        if (selected.has(id)) selected.delete(id);
        else selected.add(id);
      } else {
        if (selected.size === 1 && selected.has(id)) selected.clear();
        else {
          selected.clear();
          selected.add(id);
        }
      }
      return { selectedIds: selected, pages: s.pages.map((p) => (p.id === id ? { ...p, selected: selected.has(id) } : p)) };
    });
  },
  clearSelection() {
    set((s) => ({ selectedIds: new Set(), pages: s.pages.map((p) => ({ ...p, selected: false })) }));
  },
  selectAll() {
    set((s) => {
      const all = new Set(s.pages.map((p) => p.id));
      return { selectedIds: all, pages: s.pages.map((p) => ({ ...p, selected: true })) };
    });
  },
  movePages(fromIds, toIndex) {
    set((s) => {
      const idSet = new Set(fromIds);
      const moving = s.pages.filter((p) => idSet.has(p.id));
      const remaining = s.pages.filter((p) => !idSet.has(p.id));
      const idx = Math.max(0, Math.min(toIndex, remaining.length));
      const next = [...remaining.slice(0, idx), ...moving, ...remaining.slice(idx)];
      return { pages: next };
    });
  },
  rotateSelected(deg) {
    set((s) => {
      const selected = s.selectedIds;
      return {
        pages: s.pages.map((p) =>
          selected.has(p.id) ? { ...p, rotation: (((p.rotation + deg) % 360) + 360) % 360 } : p
        ),
      };
    });
  },
  deleteSelected() {
    set((s) => {
      const selected = s.selectedIds;
      return { pages: s.pages.filter((p) => !selected.has(p.id)), selectedIds: new Set() };
    });
  },
}));

export function getWorkerApi() {
  return workerApi;
}

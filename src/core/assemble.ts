import { PDFDocument, degrees } from "pdf-lib";

export type PageRef = {
  id: string;
  docId: string;
  pageIndex: number; // 0-based
  rotation: number; // degrees, multiple of 90
};

export async function assembleFromPages(
  pages: PageRef[],
  docs: Record<string, ArrayBuffer>
): Promise<Uint8Array> {
  const out = await PDFDocument.create();
  const srcCache: Record<string, PDFDocument> = {};

  const getDoc = async (docId: string) => {
    if (!srcCache[docId]) {
      srcCache[docId] = await PDFDocument.load(docs[docId]);
    }
    return srcCache[docId];
  };

  for (const p of pages) {
    const src = await getDoc(p.docId);
    const [copied] = await out.copyPages(src, [p.pageIndex]);
    if (p.rotation % 360 !== 0) {
      copied.setRotation(degrees(((p.rotation % 360) + 360) % 360));
    }
    out.addPage(copied);
  }
  return out.save();
}

export async function extractSelection(
  selected: PageRef[],
  docs: Record<string, ArrayBuffer>
): Promise<Uint8Array> {
  return assembleFromPages(selected, docs);
}


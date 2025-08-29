import { assembleFromPages } from "../core/assemble";
import { usePdfState } from "../core/state";
import { basenameNoExt, downloadBytes } from "../core/files";

export function ExportBar() {
  const { docs, pages, selectedIds } = usePdfState();
  const docsMap = docs as Record<string, { id: string; name: string; buffer: ArrayBuffer }>;

  const onExportAll = async () => {
    const bytes = await assembleFromPages(
      pages.map((p) => ({ id: p.id, docId: p.docId, pageIndex: p.pageIndex, rotation: p.rotation })),
      Object.fromEntries(Object.values(docsMap).map((d) => [d.id, d.buffer]))
    );
    const base = Object.values(docsMap)[0]?.name ? basenameNoExt(Object.values(docsMap)[0].name) : "merged";
    downloadBytes(bytes, `${base}_edited.pdf`);
  };

  const onExportSelected = async () => {
    const set = selectedIds;
    const selected = pages.filter((p) => set.has(p.id));
    if (selected.length === 0) return;
    const bytes = await assembleFromPages(
      selected.map((p) => ({ id: p.id, docId: p.docId, pageIndex: p.pageIndex, rotation: p.rotation })),
      Object.fromEntries(Object.values(docsMap).map((d) => [d.id, d.buffer]))
    );
    const anyDoc = docsMap[selected[0].docId];
    const base = anyDoc?.name ? basenameNoExt(anyDoc.name) : "extracted";
    downloadBytes(bytes, `${base}_extracted.pdf`);
  };

  return (
    <div className="exportbar">
      <button onClick={onExportAll} disabled={pages.length === 0}>結合してDL</button>
      <button onClick={onExportSelected} disabled={selectedIds.size === 0}>選択ページをDL</button>
    </div>
  );
}

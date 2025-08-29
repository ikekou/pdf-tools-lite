import { usePdfState } from "../core/state";

export function Toolbar() {
  const { pages, selectedIds, thumbScale, setThumbScale, rotateSelected, deleteSelected, clearSelection, selectAll } = usePdfState();
  const selectedCount = selectedIds.size;
  return (
    <div className="toolbar">
      <div className="left">
        <button onClick={() => selectAll()} disabled={pages.length === 0}>全選択</button>
        <button onClick={() => clearSelection()} disabled={selectedCount === 0}>選択解除</button>
        <button onClick={() => rotateSelected(-90)} disabled={selectedCount === 0}>↶ 90°</button>
        <button onClick={() => rotateSelected(90)} disabled={selectedCount === 0}>↷ 90°</button>
        <button className="danger" onClick={() => deleteSelected()} disabled={selectedCount === 0}>削除</button>
      </div>
      <div className="right">
        <label>サムネ幅: {thumbScale}px</label>
        <input type="range" min={100} max={280} step={10} value={thumbScale} onChange={(e) => setThumbScale(Number(e.target.value))} />
      </div>
    </div>
  );
}


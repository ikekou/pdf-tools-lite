import { useCallback } from "react";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { usePdfState } from "../core/state";

export function Intro() {
  const { loadFiles } = usePdfState();

  const loadSample = useCallback(async () => {
    const pdf = await PDFDocument.create();
    const font = await pdf.embedFont(StandardFonts.Helvetica);
    const colors = [rgb(0.95, 0.3, 0.3), rgb(0.3, 0.7, 0.95), rgb(0.4, 0.9, 0.5), rgb(0.9, 0.8, 0.4)];
    for (let i = 0; i < 4; i++) {
      const page = pdf.addPage([595, 842]);
      const { width, height } = page.getSize();
      page.drawRectangle({ x: 0, y: 0, width, height, color: colors[i % colors.length] });
      page.drawText(`サンプル Page ${i + 1}`,
        { x: 60, y: height - 120, size: 48, font, color: rgb(1, 1, 1) }
      );
    }
    const bytes = await pdf.save();
    const blob = new Blob([bytes], { type: "application/pdf" });
    const file = new File([blob], "sample.pdf", { type: "application/pdf" });
    await loadFiles([file]);
  }, [loadFiles]);

  return (
    <div className="intro">
      <div className="intro-steps">
        <div className="step"><span className="n">1</span> PDFを追加（複数OK）</div>
        <div className="step"><span className="n">2</span> 並べ替え／選択／回転・削除</div>
        <div className="step"><span className="n">3</span> 出力してダウンロード</div>
      </div>
      <div className="intro-actions">
        <button onClick={loadSample}>サンプルで試す</button>
        <div className="shortcuts">
          <span>⌘/Ctrl+A 全選択</span>
          <span>Delete 削除</span>
          <span>R 回転</span>
          <span>ドラッグで並べ替え</span>
        </div>
      </div>
    </div>
  );
}


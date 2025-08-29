PDF Tools Lite (ブラウザ完結のPDF結合/分割/回転)

機能 (MVP)
- サムネ一覧表示（Web WorkerでPDF→canvasレンダリング）
- 複数PDFの投入（ドラッグ&ドロップ/ファイル選択）
- 並べ替え（グリッド上のドラッグ&ドロップ、複数選択対応）
- 回転・削除（選択ページに対して）
- 出力（結合/選択抽出して1クリックDL、ファイル名: {basename}_edited.pdf）
- 設定保存（サムネ幅をlocalStorage保存）

非機能/方針
- 完全フロント（API通信なし）
- 重いPDFでも固まりにくいように、サムネ生成はWeb Worker実行
- 依存はバンドル同梱（オフライン動作）

技術スタック
- TypeScript + React (Vite)
- pdf-lib（PDF組み立て）
- pdfjs-dist（ページサムネ描画）
- Web Worker（サムネ生成）

開発
- 起動: `npm i && npm run dev`
- ビルド: `npm run build` → `dist/`

操作
- ⌘/Ctrl+A: 全選択
- Delete/Backspace: 削除
- R: 90°回転（右回り）
- DnD: ページ並べ替え（複数選択時は選択グループを移動）

メモ
- サムネ生成は `src/core/pdfThumb.worker.ts` で pdf.js を worker内で動かします（pdf.js 自前のworkerは無効化）。
- PDFの編集は `src/core/assemble.ts`（pdf-lib）で、並び順・回転を反映して書き出します。
- 大量ページの場合は Intersection/Lazyロードで負荷を抑える余地があります（現状でも100ページ規模で軽快に動作）。


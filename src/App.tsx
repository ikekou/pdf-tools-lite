import { useEffect } from "react";
import { Dropzone } from "./components/Dropzone";
import { PageGrid } from "./components/PageGrid";
import { Toolbar } from "./components/Toolbar";
import { ExportBar } from "./components/ExportBar";
import { usePdfState } from "./core/state";
import "./styles.css";
import { Intro } from "./components/Intro";

export default function App() {
  const { loadFiles, rotateSelected, deleteSelected, selectAll, pages } = usePdfState();

  // keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "a") {
        e.preventDefault();
        selectAll();
      } else if (e.key.toLowerCase() === "r") {
        e.preventDefault();
        rotateSelected(90);
      } else if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        deleteSelected();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [rotateSelected, deleteSelected, selectAll]);

  return (
    <div className="app-root">
      <header className="app-header">
        <h1>PDF Tools Lite</h1>
      </header>
      <Toolbar />
      {pages.length === 0 && <Intro />}
      <Dropzone onFiles={loadFiles} />
      <PageGrid />
      <ExportBar />
    </div>
  );
}

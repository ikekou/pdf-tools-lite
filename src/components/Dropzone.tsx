import { useCallback, useRef, useState } from "react";

type Props = {
  onFiles: (files: File[]) => void | Promise<void>;
};

export function Dropzone({ onFiles }: Props) {
  const [hover, setHover] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setHover(false);
      const files = Array.from(e.dataTransfer.files).filter((f) => f.type === "application/pdf");
      if (files.length) onFiles(files);
    },
    [onFiles]
  );

  const onSelect = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files ? Array.from(e.target.files) : [];
      if (files.length) onFiles(files);
      e.currentTarget.value = "";
    },
    [onFiles]
  );

  return (
    <div
      className={`dropzone ${hover ? "hover" : ""}`}
      onDragOver={(e) => {
        e.preventDefault();
        setHover(true);
      }}
      onDragLeave={() => setHover(false)}
      onDrop={onDrop}
      onClick={() => inputRef.current?.click()}
    >
      <input ref={inputRef} type="file" accept="application/pdf" multiple style={{ display: "none" }} onChange={onSelect} />
      <p>PDFをドラッグ&ドロップ（複数OK）／クリックで選択</p>
    </div>
  );
}

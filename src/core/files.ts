export async function readFilesAsArrayBuffers(files: File[]): Promise<{ name: string; buffer: ArrayBuffer }[]> {
  const jobs = files.map(
    (file) =>
      new Promise<{ name: string; buffer: ArrayBuffer }>((resolve, reject) => {
        const fr = new FileReader();
        fr.onerror = () => reject(fr.error);
        fr.onload = () => resolve({ name: file.name, buffer: fr.result as ArrayBuffer });
        fr.readAsArrayBuffer(file);
      })
  );
  return Promise.all(jobs);
}

export function basenameNoExt(name: string) {
  const dot = name.lastIndexOf(".");
  return dot > 0 ? name.slice(0, dot) : name;
}

export function downloadBytes(bytes: Uint8Array, filename: string) {
  const blob = new Blob([bytes], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}


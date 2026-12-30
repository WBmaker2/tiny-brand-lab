/** 브라우저 다운로드 도우미 */

export function triggerDownload(href: string, filename: string): void {
  const anchor = document.createElement("a");
  anchor.href = href;
  anchor.download = filename;
  anchor.rel = "noopener";
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  triggerDownload(url, filename);
  // 다운로드가 시작될 시간을 준 뒤 URL을 정리한다
  window.setTimeout(() => URL.revokeObjectURL(url), 15_000);
}

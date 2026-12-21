// Static artwork only. Authored text always goes through textContent.
const paths: Record<string, string> = {
  Undo: "M9 5 3 11l6 6M3 11h11a6 6 0 0 1 6 6v2",
  Redo: "m15 5 6 6-6 6m6-6H10a6 6 0 0 0-6 6v2",
  Select: "M4 3l6 18 3-8 8-3Z",
  Track: "M3 9h18M3 15h18M6 6v12m6-12v12m6-12v12",
  Turnout: "M2 17h20M5 17 16 6h6M4 15v4M20 4v4m0 7v4",
  "End of track": "M3 12h15M18 4v16M15 4h6m-6 16h6",
  Text: "M5 7V4h14v3M12 4v16m-4 0h8",
  Arrow: "M4 20 20 4M8 4h12v12",
  Snap: "M4 10V4h5v9a3 3 0 0 0 6 0V4h5v9a8 8 0 0 1-16 0ZM4 8h5m6 0h5",
  Pan: "M12 2v20M2 12h20M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3m14-6 3 3-3 3",
  "Expand canvas": "M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5",
  New: "M5 3h10l4 4v14H5ZM12 9v8m-4-4h8",
  Open: "M3 18V5h7l2 3h8v3M3 19l3-8h16l-3 8Z",
  Download: "M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5",
  Export: "M12 16V3M7 8l5-5 5 5M4 12v8h16v-8",
  Present: "M3 4h18v13H3ZM12 17v4m-4 0h8",
  Help: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M9 9a3 3 0 1 1 4 3l-1 1v1m0 3h.01",
  Previous: "m15 5-7 7 7 7",
  Next: "m9 5 7 7-7 7",
  "Select all": "M3 8V3h5m8 0h5v5m0 8v5h-5m-8 0H3v-5M8 8h8v8H8Z",
  Delete: "M4 6h16M9 3h6M6 6l1 15h10l1-15M10 10v7m4-7v7",
};
export function decorate(b: HTMLButtonElement, label: string): void {
  const key = label.split(/[: ]/)[0]!;
  const path = paths[label] ?? (["Snap", "Delete"].includes(key) && paths[key]);
  const car = ["Locomotive", "Loaded car", "Empty car"].includes(label);
  if (!path && !car) return;
  const artwork = car
    ? `<rect x="1" y="5" width="22" height="13" rx="2" fill="${label === "Locomotive" ? "#ef614e" : label === "Loaded car" ? "#efba59" : "none"}" stroke="currentColor"/><path d="M5 20h3m8 0h3" stroke="currentColor" stroke-width="2"/>${label === "Locomotive" ? '<path fill="white" d="M14 8v7l5-3.5Z"/>' : ""}`
    : `<path d="${path}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`;
  b.innerHTML = `<svg class="symbol" viewBox="0 0 24 24" aria-hidden="true">${artwork}</svg><span></span>`;
  b.lastElementChild!.textContent = label;
  b.setAttribute("aria-label", label);
  b.title = label;
}

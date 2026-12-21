const SEEN = "railway-welcome-v1";
export function welcome(
  root: HTMLElement,
  force: boolean,
  onExample: (() => void) | undefined,
  onDraw: () => void,
): void {
  try {
    if (!force && localStorage.getItem(SEEN)) return;
  } catch {
    /* storage may be unavailable */
  }
  if (root.querySelector(".welcome")) return;
  const items = [
    [
      ".story-steps .slide-card",
      "Make a moving railway diagram",
      "Draw the tracks, place a train, then drag it to show each move. Play or export your plan for free.",
    ],
    [
      ".story-tools",
      "Straight tracks, simple turnouts",
      "Drag with Track or click each end. Choose Turnout and tap an existing line to add a branch. Switch to Select to reposition pieces.",
    ],
    [
      ".step-actions",
      "2. Place the train",
      "Choose + Next step. Drag equipment onto a track or tap a tool and then a track. Select a car and use + to add more.",
    ],
    [
      ".step-actions",
      "3. Animate a move",
      "Add a step. Use Select all or drag a box around the cars, then drag them to their destination. Preview the move before adding the next step.",
    ],
    [
      ".slide-timing",
      "Pause between steps",
      "Set how long the finished step stays on screen before the next begins. Movement animates automatically. Apply the pause to all steps if you like.",
    ],
    [
      ".view-controls",
      "Zoom and explore",
      "There are no drawing edges. Wheel to pan, Shift-wheel to pan sideways, Ctrl/⌘ + wheel to zoom. Fit shows this step; Whole plan frames everything. Expand canvas hides panels for more room.",
    ],
    [
      "[data-tour-export]",
      "Export when you are done",
      "Export offers animated HTML, video, PDF, PowerPoint and images. Download saves an editable plan. Replay this guide anytime with Help.",
    ],
  ];
  const dialog = document.createElement("dialog");
  dialog.className = "welcome";
  dialog.setAttribute("aria-label", "Quick start guide");
  dialog.innerHTML =
    '<svg class="tour-arrow" aria-hidden="true"><defs><marker id="tour-tip" markerWidth="10" markerHeight="10" refX="8" refY="3" orient="auto"><path d="M0 0L8 3L0 6" fill="none" stroke="#e0c580"/></marker></defs><rect/><line marker-end="url(#tour-tip)"/></svg><section><small></small><h2></h2><p></p><div><button type="button" data-skip>Skip guide</button><button type="button" data-back>Back</button><button type="button" data-next>Next tip</button></div></section>';
  root.append(dialog);
  const card = dialog.querySelector("section")!;
  const artwork = document.createElement("div");
  artwork.className = "tour-yard";
  artwork.setAttribute("aria-hidden", "true");
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Keep position and rotation in the same coordinate system. A static
  // translate on the animated group would also rotate around the SVG origin.
  const carMotion = (i: number) => {
    const start = 119 - 29 * i;
    if (still) return `<g transform="translate(${start} 95)">`;
    return `<g><animateMotion path="M${start} 95H145L202 43H${340 - 29 * i}" rotate="auto" dur="6s" repeatCount="indefinite" keyTimes="0;.13;.75;1" keyPoints="0;0;1;1" calcMode="linear"/>`;
  };
  artwork.innerHTML = `<svg viewBox="0 0 440 142">
    <defs><pattern id="dots" width="16" height="16" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill="#36434c"/></pattern></defs>
    <rect width="440" height="142" fill="url(#dots)"/>
    <g fill="none" stroke="#6e7d89" stroke-width="4" stroke-linecap="round">
      <path d="M-5 95H445M145 95 202 43H397M26 124H92L123 95M396 36V50"/>
      <path stroke="#eac575" stroke-dasharray="5 6" stroke-width="2.5" d="M143 89 199 37H351"/>
    </g>
    <g fill="#acbdca" font-size="10" font-family="monospace" letter-spacing="1.4"><text x="213" y="24">SIDING</text><text x="311" y="117">MAIN TRACK</text></g>
    <g fill="#13191f" stroke="#eac575" stroke-width="2"><circle cx="145" cy="95" r="5"/><circle cx="123" cy="95" r="5"/></g>
    ${[0, 1, 2, 3]
      .map(
        (i) => `${carMotion(i)}
      <rect x="-12" y="-8" width="24" height="16" rx="3" fill="${i ? "#e8b453" : "#ed5946"}" stroke="#ffe3a3"/>
      <path d="M-8 9h4m8 0h4" stroke="#98a7b4" stroke-width="3"/>
      ${i ? '<path d="M-6-4v8m6-8v8m6-8v8" stroke="#a6752a"/>' : '<path d="M3-5 9 0 3 5Z" fill="white"/>'}
    </g>`,
      )
      .join("")}
  </svg>`;
  const quick = document.createElement("div");
  quick.className = "tour-start";
  quick.innerHTML =
    '<button type="button" data-draw>Draw tracks</button>' +
    (onExample
      ? '<button type="button" data-example>Try moving example</button>'
      : "");
  card.prepend(artwork);
  card.querySelector("p")!.after(quick);
  let index = 0;
  function position(): void {
    const target = root.querySelector(items[index]![0]!) as HTMLElement;
    const rect = target.getBoundingClientRect();
    const centered =
      index === 0 ||
      !target.clientHeight ||
      window.innerWidth < 700 ||
      rect.top < 0 ||
      rect.bottom > window.innerHeight;
    dialog.classList.toggle("centered", centered);
    if (centered) {
      card.removeAttribute("style");
      return;
    }
    const width = Math.min(380, window.innerWidth - 32);
    card.style.width = width + "px";
    card.style.left =
      Math.max(
        16,
        Math.min(
          window.innerWidth - width - 16,
          rect.left + rect.width / 2 - width / 2,
        ),
      ) + "px";
    const height = card.offsetHeight;
    const top =
      rect.bottom + 30 + height < window.innerHeight
        ? rect.bottom + 30
        : Math.max(16, rect.top - height - 30);
    card.style.top = top + "px";
    const r = dialog.querySelector("rect")!;
    for (const [k, v] of Object.entries({
      x: rect.left - 3,
      y: rect.top - 3,
      width: rect.width + 6,
      height: rect.height + 6,
    }))
      r.setAttribute(k, String(v));
    const c = card.getBoundingClientRect(),
      line = dialog.querySelector("line")!;
    for (const [k, v] of Object.entries({
      x1: c.left + c.width / 2,
      y1: top > rect.bottom ? c.top : c.bottom,
      x2: rect.left + rect.width / 2,
      y2: top > rect.bottom ? rect.bottom : rect.top,
    }))
      line.setAttribute(k, String(v));
  }
  function show(): void {
    dialog.classList.toggle("intro", index === 0);
    card.querySelector("small")!.textContent =
      `QUICK START ${index + 1} / ${items.length}`;
    card.querySelector("h2")!.textContent = items[index]![1]!;
    card.querySelector("p")!.textContent = items[index]![2]!;
    (card.querySelector("[data-back]") as HTMLButtonElement).disabled =
      index === 0;
    card.querySelector("[data-next]")!.textContent =
      index === items.length - 1
        ? onExample
          ? "Start drawing"
          : "Back to plan"
        : "Next tip";
    position();
  }
  function close(): void {
    try {
      localStorage.setItem(SEEN, "1");
    } catch {
      /* no persistence */
    }
    window.removeEventListener("resize", position);
    dialog.close();
    dialog.remove();
  }
  card.querySelector("[data-draw]")!.textContent = onExample
    ? "Draw tracks"
    : "Back to plan";
  card.querySelector("[data-draw]")!.addEventListener("click", () => {
    close();
    if (onExample) onDraw();
  });
  card.querySelector("[data-example]")?.addEventListener("click", () => {
    close();
    onExample?.();
  });
  dialog.querySelector("[data-skip]")!.addEventListener("click", close);
  dialog.querySelector("[data-back]")!.addEventListener("click", () => {
    index--;
    show();
  });
  dialog.querySelector("[data-next]")!.addEventListener("click", () => {
    if (index === items.length - 1) {
      close();
      if (onExample) onDraw();
    } else {
      index++;
      show();
    }
  });
  dialog.addEventListener("cancel", (e) => {
    e.preventDefault();
    close();
  });
  window.addEventListener("resize", position);
  show();
  dialog.showModal();
}

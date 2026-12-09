// The cover is a static point field. Repaint only when the layout or palette changes.
(() => {
  const canvas = document.querySelector(".notes-wave");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  function draw() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    ctx.scale(ratio, ratio);
    ctx.fillStyle = getComputedStyle(canvas).color;
    const columns = Math.max(90, Math.floor(w / 3.65));
    const rows = 49;
    const size = Math.max(0.55, w / 540);
    for (let j = 0; j < rows; j++) {
      const z = j / (rows - 1);
      for (let i = 0; i < columns; i++) {
        const x = i / (columns - 1);
        const u = x * 0.84 + z * 0.16;
        const peak = (cx, cz, sx, sz) =>
          Math.exp(-(((x - cx) / sx) ** 2 + ((z - cz) / sz) ** 2));
        const y = 0.43 + z * 0.5
          - 0.53 * peak(0.575, 0.37, 0.172, 0.25)
          - 0.28 * peak(0.22, 0.56, 0.14, 0.29)
          - 0.27 * peak(0.86, 0.58, 0.155, 0.3)
          + 0.042 * Math.sin(x * 16 + z * 6) + 0.07 * Math.cos(7 * x - z * 5);
        const fade = Math.min(1, u * 5, (1 - u) * 10, z * 9 + 0.12, (1 - z) * 7 + 0.1);
        ctx.globalAlpha = Math.min(1, fade * (0.38 + 0.52 * z + 0.29 * Math.cos(x * 16 + z * 6)));
        ctx.beginPath();
        ctx.arc(u * w, (y * 0.89 + 0.04) * h, size * (0.74 + 0.75 * z), 0, 2 * Math.PI);
        ctx.fill();
      }
    }
  }

  new ResizeObserver(draw).observe(canvas);
  new MutationObserver(draw).observe(document.documentElement, { attributeFilter: ["data-theme"] });
})();

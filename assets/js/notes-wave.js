// Cache the point field on resize and animate a slow continuous wave while the homepage cover is visible.
(() => {
  const canvas = document.querySelector(".notes-wave");
  const ctx = canvas?.getContext("2d");
  if (!ctx) return;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const canAnimate = canvas.hasAttribute("data-animate");
  const period = 6400;
  const rampDuration = 450;
  const frameInterval = 1000 / 30;
  let points = [];
  let width = 0;
  let height = 0;
  let color = "";
  let frame = 0;
  let visible = false;
  let elapsed = 0;
  let totalElapsed = 0;
  let lastTime = 0;
  let lastDraw = 0;

  function shouldRun() {
    return canAnimate && visible && !document.hidden && !reducedMotion.matches && points.length > 0;
  }

  function draw(phaseNorm = 0, active = false) {
    if (!width || !height || !points.length) return;
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = color;
    if (!active) {
      for (const point of points) {
        ctx.globalAlpha = point.alpha;
        ctx.beginPath();
        ctx.arc(point.x, point.y, point.radius, 0, 2 * Math.PI);
        ctx.fill();
      }
      return;
    }

    const ramp = Math.min(1, totalElapsed / rampDuration);
    const amplitude = Math.min(height * 0.048, 11) * ramp;
    const omega = phaseNorm * 2 * Math.PI;
    for (const point of points) {
      const wave = Math.sin(point.phase - omega);
      const offset = amplitude * point.fade * wave;
      const alpha = Math.min(1, Math.max(0, point.alpha + 0.07 * ramp * point.fade * wave));
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(point.x, point.y + offset, point.radius, 0, 2 * Math.PI);
      ctx.fill();
    }
  }

  // Return 0 when unmeasurable, 1 when size is unchanged, 2 when rebuilt.
  function buildPoints() {
    const nextW = canvas.clientWidth;
    const nextH = canvas.clientHeight;
    if (!nextW || !nextH) return 0;
    if (nextW === width && nextH === height && points.length) return 1;

    width = nextW;
    height = nextH;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

    const columns = Math.max(90, Math.floor(width / 3.65));
    const rows = 49;
    const size = Math.max(0.55, width / 540);
    points = [];
    for (let j = 0; j < rows; j++) {
      const z = j / (rows - 1);
      for (let i = 0; i < columns; i++) {
        const x = i / (columns - 1);
        const u = 0.02 + (x * 0.84 + z * 0.16) * 0.96;
        const peak = (cx, cz, sx, sz) =>
          Math.exp(-(((x - cx) / sx) ** 2 + ((z - cz) / sz) ** 2));
        const y = 0.43 + z * 0.5
          - 0.53 * peak(0.575, 0.37, 0.172, 0.25)
          - 0.28 * peak(0.22, 0.56, 0.14, 0.29)
          - 0.27 * peak(0.86, 0.58, 0.155, 0.3)
          + 0.042 * Math.sin(x * 16 + z * 6) + 0.07 * Math.cos(7 * x - z * 5);
        const fade = Math.min(1, (u - 0.02) * 5.2, (0.98 - u) * 10.4, z * 9 + 0.12, (1 - z) * 7 + 0.1);
        points.push({
          x: u * width,
          y: (y * 0.79 + 0.105) * height,
          radius: size * (0.74 + 0.75 * z),
          alpha: Math.min(1, Math.max(0, fade) * (0.38 + 0.52 * z + 0.29 * Math.cos(x * 16 + z * 6))),
          fade: Math.max(0, fade),
          phase: x * 2 * Math.PI * 1.35 + z * 0.9,
        });
      }
    }
    return 2;
  }

  function pause() {
    if (!frame) return;
    cancelAnimationFrame(frame);
    frame = 0;
    lastTime = 0;
    lastDraw = 0;
  }

  function tick(now) {
    if (!shouldRun()) {
      frame = 0;
      lastTime = 0;
      lastDraw = 0;
      if (reducedMotion.matches) {
        elapsed = 0;
        totalElapsed = 0;
        draw(0, false);
      }
      return;
    }
    if (lastTime) {
      const dt = Math.min(now - lastTime, 50);
      elapsed = (elapsed + dt) % period;
      totalElapsed += dt;
    }
    lastTime = now;
    if (!lastDraw || now - lastDraw >= frameInterval) {
      lastDraw = now;
      draw(elapsed / period, true);
    }
    frame = requestAnimationFrame(tick);
  }

  function start() {
    if (frame || !shouldRun()) return;
    lastTime = 0;
    frame = requestAnimationFrame(tick);
  }

  function resize() {
    const status = buildPoints();
    if (!status) return;
    if (status === 2) {
      const active = canAnimate && !reducedMotion.matches && totalElapsed > 0;
      draw(elapsed / period, active);
    }
    if (shouldRun()) start();
  }

  function refreshColor() {
    color = getComputedStyle(canvas).color;
    if (!frame) {
      const active = canAnimate && !reducedMotion.matches && totalElapsed > 0;
      draw(elapsed / period, active);
    }
  }

  refreshColor();
  resize();
  new ResizeObserver(resize).observe(canvas);
  new MutationObserver(refreshColor).observe(document.documentElement, { attributeFilter: ["data-theme"] });

  if (canAnimate) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
      else pause();
    }).observe(canvas);

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) pause();
      else start();
    });

    reducedMotion.addEventListener("change", () => {
      if (reducedMotion.matches) {
        pause();
        elapsed = 0;
        totalElapsed = 0;
        draw(0, false);
      } else {
        start();
      }
    });
  }
})();

// The topic hero draws a periodic family of curves in normalized coordinates.
(() => {
  const canvas = document.querySelector("canvas[data-topic]");
  const ctx = canvas?.getContext("2d");
  if (!ctx) return;

  const { sin, cos, PI } = Math;
  const turn = 2 * PI;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const frameInterval = 1000 / 30;
  let width = 0, height = 0, columns, radius, rowFade;
  let elapsed = 0;
  let previous = null;
  let lastDraw = 0;
  let frame = null;
  let visible = false;

  // A soft, periodic highlight with no seam when the phase wraps.
  function pulse(angle) {
    return ((1 + cos(angle)) * 0.5) ** 12;
  }

  function dot(x, y, brightness, size = 1) {
    const edge = Math.max(0, Math.min(1, x * 9, (1 - x) * 9));
    ctx.globalAlpha = Math.min(1, brightness * edge * rowFade);
    ctx.beginPath();
    ctx.arc((0.02 + 0.96 * x) * width, (0.045 + 0.91 * y) * height, radius * size, 0, turn);
    ctx.fill();
  }

  // x runs along a strand, t is its depth, p is one full turn per cycle.
  const topics = {
    llm: {
      seconds: 12,
      draw(x, t, p) {
        // Successive layers lag behind the travelling fold.
        const fold = x * turn * 1.25 + t * (1.8 + 0.3 * sin(p)) - p;
        const y = 0.5 + t * 0.235 + 0.2 * sin(fold);
        dot(0.08 + x * 0.84 + t * 0.075, y, 0.62 + 0.36 * cos(fold - t));
      },
    },
    agent: {
      seconds: 6,
      draw(x, t, p) {
        // The active step follows the feedback loop through both lobes.
        const u = x * turn;
        const head = pulse(u - p);
        const spread = 0.065 + 0.02 * head;
        const a = 0.5 + (0.39 + t * spread + 0.013 * sin(p) * cos(u)) * cos(u);
        const b = 0.5 + (0.31 + 0.022 * cos(p)) * sin(2 * u) + 0.12 * t * sin(u);
        dot(a, b, 0.42 + 0.18 * cos(u + t) + 0.63 * head, 0.95 + 0.44 * head);
      },
    },
    "multi-agent": {
      seconds: 12,
      draw(x, t, p, row) {
        // Three strands braid while passing the lead to one another.
        const lane = (row % 3) * turn / 3;
        const u = x * turn + lane + t * 0.3 - p;
        const lead = pulse(x * turn - 2 * p - lane);
        dot(x, 0.5 + 0.31 * sin(u) + t * 0.11, 0.61 + 0.28 * cos(u) + 0.42 * lead, 1 + 0.24 * lead);
      },
    },
    "ai-coding": {
      seconds: 4,
      draw(x, t, p) {
        // A scanning cursor lifts each block as it passes.
        const scan = x * turn - p;
        const cursor = pulse(scan);
        const step = Math.atan(7 * sin(turn * 3 * x)) / PI;
        const y = 0.5 + t * 0.22 + (0.36 + 0.15 * cos(scan)) * step - 0.045 * cursor;
        dot(0.1 + 0.8 * x + 0.09 * t, y, 0.52 + 0.27 * t + 0.5 * cursor, 1 + 0.28 * cursor ** 3);
      },
    },
    "mcp-skills": {
      seconds: 6,
      draw(x, t, p, row) {
        // Separate channels close around the hub, then fan out in reply.
        const lane = row % 5 - 2;
        const u = x * turn;
        const spread = (1 + cos(u)) / 2;
        const signal = pulse(u - p + lane * 0.58 * spread);
        const offset = lane * spread * (0.165 + 0.023 * cos(p + lane));
        const y = 0.5 + 0.09 * sin(u) + offset + t * (0.15 - 0.11 * spread + 0.04 * signal);
        dot(x, y, 0.54 + 0.22 * t + 0.52 * signal, 1 + 0.32 * signal);
      },
    },
    rag: {
      seconds: 8,
      draw(x, t, p) {
        // Search across candidate strands, then focus them into one result.
        const focus = (1 + Math.tanh(8 * (x - 0.54 - 0.09 * sin(p)))) / 2;
        const wave = 0.1 * sin(12 * x + t * 7 - 2 * p) * (1 - focus);
        const y = 0.5 + wave + t * (0.35 - 0.27 * focus) + 0.055 * sin(x * turn);
        const hit = pulse(x * turn - 2 * p + 1.2 * t * (1 - focus));
        dot(x, y, 0.48 + 0.28 * focus + 0.48 * hit, 0.95 + 0.2 * hit);
      },
    },
    "ai-infra": {
      seconds: 4,
      draw(x, t, p) {
        // A rolling load test raises successive peaks across the cluster.
        const peak = sin(PI * (x * 4 - t * 0.4)) ** 8;
        const load = (1 + cos(turn * x - p - t * 0.55)) / 2;
        const y = 0.7 + t * 0.2 - peak * (0.17 + 0.21 * load + 0.1 * sin(x * PI));
        dot(x, y, 0.43 + 0.18 * t + peak * (0.27 + 0.25 * load), 1 + 0.18 * peak * load);
      },
    },
    frontier: {
      seconds: 12,
      draw(x, t, p) {
        // An orbit precesses while a three-lobed ripple runs around its rim.
        const u = x * turn;
        const ripple = 3 * u + t * 2 - 2 * p;
        const r = 0.35 + 0.087 * cos(ripple);
        const y = r * sin(u) * (0.92 + 0.08 * cos(p)) + 0.045 * sin(p) * cos(u);
        dot(0.5 + r * cos(u), 0.5 + y + t * 0.035, 0.64 + 0.34 * sin(ripple - t));
      },
    },
  };

  const topic = topics[canvas.dataset.topic] || topics.llm;
  const period = topic.seconds * 1000;

  function render() {
    if (!width || !height) return;
    const phase = turn * elapsed / period;
    ctx.clearRect(0, 0, width, height);
    for (let row = 0; row < 45; row++) {
      const depth = row / 22 - 1;
      rowFade = 1 - 0.55 * depth ** 2;
      for (let col = 0; col < columns; col++) {
        topic.draw(col / columns, depth, phase, row);
      }
    }
  }

  function resize() {
    const nextW = canvas.clientWidth;
    const nextH = canvas.clientHeight;
    if (!nextW || !nextH) return;
    if (nextW === width && nextH === height) return;
    width = nextW;
    height = nextH;
    const scale = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.fillStyle = getComputedStyle(canvas).color;
    columns = Math.max(90, Math.round(width / 3.5));
    radius = Math.max(0.65, width / 550);
    render();
  }

  function tick(now) {
    if (previous !== null) elapsed = (elapsed + Math.min(now - previous, 64)) % period;
    previous = now;
    if (!lastDraw || now - lastDraw >= frameInterval) {
      lastDraw = now;
      render();
    }
    frame = requestAnimationFrame(tick);
  }

  function syncPlayback() {
    if (visible && !document.hidden && !reducedMotion.matches) {
      if (frame === null) frame = requestAnimationFrame(tick);
    } else {
      if (frame !== null) cancelAnimationFrame(frame);
      frame = previous = null;
      lastDraw = 0;
    }
  }

  new ResizeObserver(resize).observe(canvas);
  new MutationObserver(() => {
    ctx.fillStyle = getComputedStyle(canvas).color;
    render();
  }).observe(document.documentElement, { attributeFilter: ["data-theme"] });
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    syncPlayback();
  }).observe(canvas);
  document.addEventListener("visibilitychange", syncPlayback);
  reducedMotion.addEventListener("change", syncPlayback);
})();

(() => {
  const canvas = document.getElementById("afterlight");
  const foreword = document.getElementById("foreword");
  const context = canvas?.getContext("2d", { alpha: false });
  if (!context || !foreword || document.documentElement.classList.contains("entered")) return;

  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const connection = navigator.connection;
  let frame = 0;
  let width = 0;
  let height = 0;
  let pixelRatio = 1;
  let lastPosition = NaN;
  let lamp;
  let grain;
  let board;
  let dirty = true;

  // Coordinates are relative to the pool of light. Each group is a small bus
  // of parallel copper traces; the round plated holes mark its endpoints.
  const routes = [
    { points: [[-3.9,-1.46],[-2.13,-1.46],[-1.68,-1.01],[-1.16,-1.01]], count: 5 },
    { points: [[-3.8,.43],[-2.3,.43],[-1.97,.10],[-1.28,.10]], count: 4 },
    { points: [[-2.65,2.8],[-2.65,1.78],[-1.85,.98],[-1.35,.98]], count: 5 },
    { points: [[-1.04,-3.2],[-1.04,-2.02],[-.63,-1.61],[-.63,-1.24]], count: 3 },
    { points: [[.79,3.4],[.79,2.08],[1.02,1.85],[1.02,1.23]], count: 4 },
    { points: [[3.5,1.68],[2.44,1.68],[1.90,1.14],[1.28,1.14]], count: 5 },
    { points: [[4.1,-.43],[2.53,-.43],[2.16,-.06],[1.36,-.06]], count: 6 },
    { points: [[2.83,-2.6],[2.83,-2.0],[1.99,-1.16],[1.48,-1.16]], count: 4 }
  ];

  function surface(w, h = w) {
    const layer = document.createElement("canvas");
    layer.width = w;
    layer.height = h;
    return layer;
  }

  function makeLamp() {
    const layer = surface(660);
    const ctx = layer.getContext("2d");
    const radius = layer.width / 2;
    const light = ctx.createRadialGradient(radius, radius * .975, 0, radius, radius, radius);
    for (const [at, color] of [
      [0, "#fff3d7"], [.16, "#fff0ce"], [.267, "#f9e8c4"],
      [.315, "#f7e4bf"], [.334, "#f5dfb5"], [.35, "#e8c89c"],
      [.374, "rgba(202,158,111,.98)"], [.407, "rgba(158,112,76,.86)"],
      [.46, "rgba(122,83,54,.65)"], [.55, "rgba(89,63,42,.43)"],
      [.69, "rgba(75,51,35,.18)"], [1, "rgba(67,46,29,0)"]
    ]) light.addColorStop(at, color);
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, layer.width, layer.height);
    return layer;
  }

  function makeGrain() {
    const layer = surface(128);
    const ctx = layer.getContext("2d");
    const data = ctx.createImageData(layer.width, layer.height);
    let seed = 24167;
    for (let i = 0; i < data.data.length; i += 4) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const tone = seed & 0x10000 ? 255 : 0;
      data.data[i] = data.data[i + 1] = data.data[i + 2] = tone;
      data.data[i + 3] = (seed >>> 28) + 1;
    }
    ctx.putImageData(data, 0, 0);
    return context.createPattern(layer, "repeat");
  }

  function trace(ctx, x, y, radius, group, lane, groupIndex) {
    const offset = (lane - (group.count - 1) / 2) * .036;
    const horizontal = Math.abs(group.points[0][0]) > Math.abs(group.points[0][1]);
    const points = group.points.map(([px, py]) => [
      x + (px + (horizontal ? 0 : offset)) * radius,
      y + (py + (horizontal ? offset : 0)) * radius
    ]);
    const last = points.at(-1);
    const approach = points.at(-2);
    const offsetEnd = (lane % 3) * .058 * radius;
    last[0] -= Math.sign(last[0] - approach[0]) * offsetEnd;
    last[1] -= Math.sign(last[1] - approach[1]) * offsetEnd;
    ctx.lineWidth = Math.max(.65, radius / 410);
    ctx.strokeStyle = lane % 3 === 1 ? "rgba(185,133,87,.35)" : "rgba(176,124,81,.22)";
    ctx.beginPath();
    points.forEach(([px, py], i) => i ? ctx.lineTo(px, py) : ctx.moveTo(px, py));
    ctx.stroke();
    const via = Math.max(1.5, radius * .009);
    ctx.beginPath();
    ctx.arc(last[0], last[1], via, 0, Math.PI * 2);
    ctx.fillStyle = "#29251f";
    ctx.fill();
    ctx.strokeStyle = "rgba(206,166,117,.54)";
    ctx.stroke();
    if ((lane + groupIndex) % 4 === 0) {
      ctx.beginPath();
      ctx.arc(last[0], last[1], via, 3.68, 5.07);
      ctx.strokeStyle = "rgba(247,218,169,.64)";
      ctx.stroke();
    }
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return false;
    width = rect.width;
    height = rect.height;
    pixelRatio = Math.min(devicePixelRatio || 1, width < 720 ? 1.45 : 1.2, Math.sqrt(2300000 / (width * height)));
    canvas.width = Math.max(1, Math.round(width * pixelRatio));
    canvas.height = Math.max(1, Math.round(height * pixelRatio));
    if (!lamp) lamp = makeLamp();
    if (!grain) grain = makeGrain();
    // Overscan lets the camera move without redrawing the copper artwork.
    board = surface(Math.ceil(width * pixelRatio * 1.13), Math.ceil(height * pixelRatio * 1.13));
    const ctx = board.getContext("2d");
    ctx.scale(pixelRatio, pixelRatio);
    const x = board.width / pixelRatio / 2;
    const y = board.height / pixelRatio * .47;
    const radius = coreRadius();
    routes.forEach((group, g) => {
      for (let lane = 0; lane < group.count; lane++) trace(ctx, x, y, radius, group, lane, g);
    });
    dirty = false;
    return true;
  }

  function coreRadius() {
    return Math.min(width * (width < 720 ? .54 : .41), height * .345);
  }

  function draw() {
    frame = 0;
    if (document.hidden || foreword.hidden || document.documentElement.classList.contains("entered")) return;
    const position = parseFloat(foreword.style.getPropertyValue("--position")) || 0;
    if (position < .12 || position > 4.3) return;
    const still = reducedMotion.matches || connection?.saveData;
    const sample = still ? 2 : position;
    if (!dirty && sample === lastPosition) return;
    if (dirty && !resize()) return;
    lastPosition = sample;
    const t = Math.max(0, Math.min(1, (sample - .65) / 3));
    const push = still ? 0 : Math.sin(Math.PI * t);
    const radius = coreRadius();
    const x = width * .5, y = height * .47;
    const ctx = context;
    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    ctx.fillStyle = "#201f1c";
    ctx.fillRect(0, 0, width, height);

    const zoom = 1 + .14 * push;
    const bw = board.width / pixelRatio * zoom;
    const bh = board.height / pixelRatio * zoom;
    ctx.drawImage(board, x - bw / 2, y - bh * .47, bw, bh);
    // Passing reflections follow the straight copper runs toward the vias.
    // Their position is a function of reading progress, so they rest with it.
    if (!still) {
      routes.forEach((route, i) => {
        const end = route.points.at(-1);
        const start = route.points.at(-2);
        const fraction = (t * .87 + i * .137) % 1;
        const px = x + (start[0] + (end[0] - start[0]) * fraction) * radius * zoom;
        const py = y + (start[1] + (end[1] - start[1]) * fraction) * radius * zoom;
        const glow = ctx.createRadialGradient(px, py, 0, px, py, 4);
        glow.addColorStop(0, "rgba(250,207,148,.72)");
        glow.addColorStop(.29, "rgba(240,184,115,.36)");
        glow.addColorStop(1, "rgba(240,184,115,0)");
        ctx.fillStyle = glow;
        ctx.fillRect(px - 4, py - 4, 8, 8);
      });
    }
    const light = radius * 3 * (1 + push * .12);
    const spread = width < 720 ? 1.13 : 1.055;
    ctx.drawImage(lamp, x - light * spread, y - light, light * 2 * spread, light * 2);
    ctx.fillStyle = grain;
    ctx.fillRect(0, 0, width, height);
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(draw);
  }
  function resizeLater() {
    dirty = true;
    schedule();
  }
  const observer = new MutationObserver(schedule);
  observer.observe(foreword, { attributes: true, attributeFilter: ["style", "hidden"] });
  const sizes = typeof ResizeObserver === "function" ? new ResizeObserver(resizeLater) : null;
  sizes?.observe(canvas);
  window.addEventListener("resize", resizeLater);
  window.addEventListener("scroll", schedule, { passive: true });
  document.addEventListener("visibilitychange", schedule);
  reducedMotion.addEventListener("change", resizeLater);
  connection?.addEventListener("change", resizeLater);
  window.addEventListener("experience-open", () => {
    observer.disconnect();
    sizes?.disconnect();
    window.removeEventListener("resize", resizeLater);
    window.removeEventListener("scroll", schedule);
    document.removeEventListener("visibilitychange", schedule);
    reducedMotion.removeEventListener("change", resizeLater);
    connection?.removeEventListener("change", resizeLater);
    cancelAnimationFrame(frame);
    board = lamp = grain = null;
    canvas.width = canvas.height = 1;
  }, { once: true });
  schedule();
})();

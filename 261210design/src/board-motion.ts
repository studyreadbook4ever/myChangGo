(() => {
  function findBoardElements() {
    const foreword = document.getElementById("foreword");
    const stage = document.getElementById("journey-stage");
    const board = document.getElementById("travel-board");
    const image = board?.querySelector("img");
    const patch = foreword?.querySelector<HTMLImageElement>(".clean-tray");
    const origin = document.getElementById("board-origin");
    const inspection = document.getElementById("board-inspect");
    const socket = document.getElementById("board-socket");
    if (!foreword || !stage || !board || !image || !patch || !origin || !inspection || !socket || foreword.hidden) return;

    const trayPanel = origin.closest<HTMLElement>("[data-beat-panel]");
    if (!trayPanel) return;
    const trayIndex = Number(trayPanel.dataset.beatPanel);
    const housingImage = socket.parentElement?.querySelector("img");
    return { foreword, stage, board, image, patch, origin, inspection, socket, trayIndex, housingImage };
  }

  const elements = findBoardElements();
  if (!elements) return;
  const { foreword, stage, board, image, patch, origin, inspection, socket, trayIndex, housingImage } = elements;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let geometry: ReturnType<typeof measure> = null;
  let frame = 0;
  let requested = false;
  let ready = false;
  let disposed = false;

  const mix = (from: number, to: number, amount: number) => from + (to - from) * amount;
  function ease(start: number, end: number, position: number) {
    const t = Math.max(0, Math.min(1, (position - start) / (end - start)));
    return t * t * (3 - 2 * t);
  }

  function property(element: HTMLElement, name: string, value: number) {
    const formatted = value.toFixed(4);
    if (element.style.getPropertyValue(name) !== formatted) element.style.setProperty(name, formatted);
  }

  function measure() {
    const bounds = stage.getBoundingClientRect();
    const width = board.offsetWidth;
    const height = board.offsetHeight;
    function anchor(element: HTMLElement) {
      const rect = element.getBoundingClientRect();
      return {
        x: rect.left + rect.width / 2 - bounds.left,
        y: rect.top + rect.height / 2 - bounds.top,
        width: rect.width,
        height: rect.height
      };
    }
    const from = anchor(origin);
    const middle = anchor(inspection);
    const to = anchor(socket);
    if (!width || !height || !from.width || !middle.width || !to.width || !to.height) return null;
    return { width, height, from, middle, to };
  }

  function requestImage() {
    requested = true;
    const small = matchMedia("(max-width: 700px)").matches || navigator.connection?.saveData;
    const file = small ? "salvaged-board-small.webp" : "salvaged-board.webp";
    function load(target: HTMLImageElement, filename: string): Promise<boolean> {
      return new Promise(resolve => {
        target.onload = () => resolve(target.naturalWidth > 0);
        target.onerror = () => resolve(false);
        target.decoding = "async";
        target.src = "./assets/" + filename;
      });
    }
    Promise.all([load(image, file), load(patch, "tray-clear-patch.webp")]).then(results => {
      if (disposed || !results.every(Boolean)) return;
      ready = true;
      foreword.classList.add("has-cutout");
      geometry = null;
      schedule();
    });
  }

  function render() {
    frame = 0;
    if (disposed || foreword.hidden) return;
    // Local timeline: 0 at the collection tray, 1 at inspection, 2 at the product.
    const position = Number(foreword.style.getPropertyValue("--position")) - trayIndex;
    if (!requested && position >= -1.1) requestImage();
    const housingReady = housingImage?.complete && housingImage.naturalWidth > 0;
    const outgoing = ease(1.84, 2, position);
    property(foreword, "--housing-opacity", housingReady ? ease(1.18, 1.55, position) * (1 - outgoing) : 0);
    // Expose the tray as the moving board reaches its photographed position.
    const reveal = .08 + .44 * ease(1.18, 1.48, position) + .62 * ease(1.61, 1.76, position);
    property(foreword, "--housing-wipe", reduced.matches || !ready ? 1.14 : reveal);
    const liftIn = .1 * ease(-.45, .04, position) + .9 * ease(.04, .20, position);
    const alpha = liftIn * (1 - (housingReady ? ease(1.58, 1.78, position) : outgoing));
    if (!ready || alpha === 0) {
      if (board.style.opacity !== "0") board.style.opacity = "0";
      return;
    }

    geometry ||= measure();
    if (!geometry) return;
    const { width, height, from, middle, to } = geometry;
    let lift = ease(.08, .98, position);
    let insert = housingReady ? ease(1.19, 1.68, position) : 0;
    // The reduced-motion version uses the same three photographed locations as stills.
    if (reduced.matches) {
      lift = Number(position >= .52);
      insert = Number(housingReady && position >= 1.44);
    }
    const flight = 4 * lift * (1 - lift);
    const landing = 4 * insert * (1 - insert);
    const arc = Math.min(69, Math.hypot(middle.x - from.x, middle.y - from.y) * .15);
    const x = mix(mix(from.x, middle.x, lift), to.x, insert);
    const y = mix(mix(from.y, middle.y, lift) - arc * flight, to.y, insert) - arc * .37 * landing;
    // The two exported cutouts retain a small transparent gutter. Align their
    // visible silicon and connectors, rather than the outside of the image canvas.
    const crop = image.naturalWidth > 500 ? { w: 802 / 850, h: 490 / 537 } : { w: 436 / 460, h: 267 / 290 };
    const scaleX = mix(mix(from.width, middle.width, lift), to.width, insert) / (width * crop.w);
    // Flatten only during insertion, to meet the plane of the board in the photograph.
    const scaleY = mix(scaleX, to.height / (height * crop.h), insert);
    const angle = mix(16, 0, lift) - 3 * flight + 9 * insert;
    board.style.transform = 'translate3d(' + (x - width / 2).toFixed(2) + 'px,' +
      (y - height / 2).toFixed(2) + 'px,0) rotate(' + angle.toFixed(2) + 'deg) scale(' +
      scaleX.toFixed(5) + ',' + scaleY.toFixed(5) + ')';
    board.style.opacity = alpha.toFixed(4);
  }

  function schedule() {
    if (!disposed && !frame) frame = requestAnimationFrame(render);
  }

  function layoutChanged() {
    geometry = null;
    schedule();
  }

  const observer = typeof ResizeObserver === "function" ? new ResizeObserver(layoutChanged) : null;
  [stage, board, origin, inspection, socket].forEach(element => observer?.observe(element));
  housingImage?.addEventListener("load", schedule);
  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", layoutChanged);
  window.addEventListener("journey-beat", layoutChanged);
  window.addEventListener("pageshow", layoutChanged);
  reduced.addEventListener("change", schedule);
  window.addEventListener("experience-open", () => {
    disposed = true;
    if (frame) cancelAnimationFrame(frame);
    observer?.disconnect();
    housingImage?.removeEventListener("load", schedule);
    window.removeEventListener("scroll", schedule);
    window.removeEventListener("resize", layoutChanged);
    window.removeEventListener("journey-beat", layoutChanged);
    window.removeEventListener("pageshow", layoutChanged);
    reduced.removeEventListener("change", schedule);
  }, { once: true });
  schedule();
})();

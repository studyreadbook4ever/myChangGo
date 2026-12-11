// Scroll position is the timeline. Each chapter is a real part of the document.
const byId = (id) => document.getElementById(id);
const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const root = document.documentElement;
const prologue = byId("prologue");
const stage = byId("stage-window");
const product = byId("product");
const scenes = Array.from(prologue.querySelectorAll(".scene"));
const last = scenes.length - 1;
const prev = byId("prev");
const next = byId("next");
let start = 0;
let step = 1;
let productTop = 0;
let active = -1;
let command = null;
let frame = 0;

function smooth(from, to, value) {
  const x = clamp((value - from) / (to - from), 0, 1);
  return x * x * (3 - 2 * x);
}

function layout() {
  start = window.scrollY + prologue.getBoundingClientRect().top;
  step = Math.max(1, (prologue.offsetHeight - stage.offsetHeight) / last);
  productTop = window.scrollY + product.getBoundingClientRect().top;
  sync();
}

function destination(chapter) {
  return chapter > last ? productTop : start + chapter * step;
}

function sync() {
  frame = 0;
  const position = clamp((window.scrollY - start) / step, 0, last);
  const first = Math.floor(position);
  const fraction = position - first;
  const blend = smooth(0.12, 0.88, fraction);
  const current = Math.round(position);

  for (const [i, scene] of scenes.entries()) {
    const incoming = i === first + 1;
    const visible = i === first || (incoming && fraction > 0);
    scene.classList.toggle("out-of-frame", !visible);
    if (!visible) continue;
    const distance = position - i;
    const opacity = i === first ? 1 : blend;
    const copyOpacity = incoming
      ? smooth(0.28, 0.62, fraction)
      : 1 - smooth(0.26, 0.61, fraction);
    scene.style.setProperty("--layer-opacity", opacity.toFixed(4));
    scene.style.setProperty("--text-opacity", copyOpacity.toFixed(4));
    scene.style.setProperty(
      "--offset",
      (reducedMotion.matches ? 0 : -distance * 28).toFixed(2) + "px",
    );
    scene.style.setProperty(
      "--zoom",
      (reducedMotion.matches ? 1 : 1.038 + distance * 0.036).toFixed(4),
    );
    scene.style.setProperty(
      "--turn",
      (reducedMotion.matches || i !== 2 ? 0 : -7 + distance * 4).toFixed(2) +
        "deg",
    );
  }

  if (active !== current) {
    active = current;
    prologue.dataset.index = String(current);
    stage.classList.toggle("light", current === 2 || current === 3);
    scenes.forEach((scene, i) => {
      scene.classList.toggle("current", i === current);
      scene.inert = i !== current;
      scene.setAttribute("aria-hidden", String(i !== current));
    });
    byId("cut-number").textContent = String(current + 1).padStart(2, "0");
    byId("gesture-note").hidden = current !== 0;
    prev.hidden = current === 0;
    next.textContent = current === last ? "잔광 살펴보기" : "다음 장면";
  }
  byId("story-line").style.transform =
    "scaleX(" + ((position + 1) / scenes.length).toFixed(4) + ")";
  root.classList.toggle("is-detail", window.scrollY >= productTop - 2);
  if (command !== null && Math.abs(window.scrollY - destination(command)) < 2)
    command = null;
}

function scheduleSync() {
  if (!frame) frame = requestAnimationFrame(sync);
}

function go(to, focusProduct = false) {
  command = clamp(to, 0, scenes.length);
  window.scrollTo({
    top: destination(command),
    behavior: reducedMotion.matches ? "instant" : "smooth",
  });
  if (focusProduct && command > last) product.focus({ preventScroll: true });
}

function advance(direction, keyboard = false) {
  const base =
    command ?? Math.round(clamp((window.scrollY - start) / step, 0, last));
  go(base + direction, keyboard);
}

stage.addEventListener("click", (event) => {
  if (
    root.classList.contains("loading") ||
    event.defaultPrevented ||
    event.button !== 0
  )
    return;
  const button = event.target.closest("button");
  if (button === prev) advance(-1, event.detail === 0);
  else if (button === next) advance(1, event.detail === 0);
  else if (
    !event.target.closest("a,button,input,summary") &&
    !window.getSelection()?.toString()
  )
    advance(1);
});
window.addEventListener("keydown", (event) => {
  if (
    event.defaultPrevented ||
    event.repeat ||
    event.ctrlKey ||
    event.metaKey ||
    event.altKey
  )
    return;
  if (
    root.classList.contains("loading") ||
    window.scrollY >= productTop - stage.offsetHeight * 0.45
  )
    return;
  if (
    event.target.closest(
      "dialog,canvas,input,textarea,select,[contenteditable=true]",
    )
  )
    return;
  if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
  event.preventDefault();
  advance(event.key === "ArrowRight" ? 1 : -1, true);
});
window.addEventListener("scroll", scheduleSync, { passive: true });
// A fresh manual gesture takes ownership of any in-flight click scroll.
for (const type of ["wheel", "touchmove"]) {
  window.addEventListener(
    type,
    () => {
      command = null;
    },
    { passive: true },
  );
}
window.addEventListener("pageshow", layout);
window.addEventListener("resize", layout);
reducedMotion.addEventListener("change", scheduleSync);
new ResizeObserver(layout).observe(prologue);
byId("replay").addEventListener("click", (event) => {
  go(0);
  if (!event.detail) next.focus({ preventScroll: true });
});

const model = window.jangwangStage;
const fallback = byId("model-fallback");
let available;

function availability(value) {
  const usable = Boolean(value && model);
  if (usable === available) return;
  available = usable;
  byId("model-frame").dataset.ready = String(usable);
  byId("object-stage").setAttribute("aria-hidden", String(!usable));
  fallback.hidden = usable;
}
window.addEventListener("jangwang-stage-ready", (event) =>
  availability(event.detail?.available),
);

const purchase = byId("purchase");
byId("buy").addEventListener("click", () => purchase.showModal());
purchase.addEventListener("close", () =>
  byId("buy").focus({ preventScroll: true }),
);
purchase.addEventListener("click", (event) => {
  if (event.target !== purchase) return;
  const r = purchase.getBoundingClientRect();
  if (
    event.clientX < r.left ||
    event.clientX > r.right ||
    event.clientY < r.top ||
    event.clientY > r.bottom
  )
    purchase.close();
});

async function decodeImage(image) {
  try {
    await image.decode();
  } catch {
    const source = image.currentSrc || image.src;
    const backup = source.includes("-small.webp")
      ? source.replace("-small.webp", ".webp")
      : source.replace(/(?<!-small)\.webp$/, "-small.webp");
    if (backup === source || (!image.srcset && !image.closest("picture"))) {
      image.hidden = true;
      return;
    }
    image.removeAttribute("srcset");
    for (const alternate of image
      .closest("picture")
      ?.querySelectorAll("source") || [])
      alternate.removeAttribute("srcset");
    image.src = backup;
    try {
      await image.decode();
    } catch {
      image.hidden = true;
    }
  }
}

async function openExhibition() {
  layout();
  const main = document.querySelector("main");
  main.inert = true;
  const bar = byId("load-bar");
  const percent = byId("load-percent");
  const loader = byId("loading");
  const images = [...document.images];
  const fonts = [...document.fonts];
  const total = images.length + fonts.length + 1;
  let ready = 0;
  let stallTimer;
  let dismissed = false;
  let continueLoading;
  const earlyEntry = new Promise((resolve) => {
    continueLoading = resolve;
  });
  const enter = document.createElement("button");
  enter.type = "button";
  enter.textContent = "준비된 장면부터 보기";
  enter.hidden = true;
  loader.querySelector(".load-mark").append(enter);
  enter.addEventListener(
    "click",
    () => {
      if (available === undefined) availability(false);
      continueLoading();
    },
    { once: true },
  );
  function waitForProgress() {
    clearTimeout(stallTimer);
    stallTimer = setTimeout(() => {
      enter.hidden = false;
    }, 15000);
  }
  function progress() {
    if (dismissed) return;
    const fraction = ++ready / total;
    bar.style.transform = "scaleX(" + fraction + ")";
    percent.textContent = Math.round(fraction * 100) + "%";
    waitForProgress();
  }
  const jobs = fonts.map((face) => face.load().finally(progress));
  jobs.push(
    (model?.ready ?? Promise.resolve(false))
      .then(availability)
      .finally(progress),
  );
  // All images fetch immediately. Only decode two full-size photographs at once.
  const queue = images.values();
  async function decodePhotos() {
    for (const image of queue) {
      try {
        await decodeImage(image);
      } finally {
        progress();
      }
    }
  }
  jobs.push(decodePhotos(), decodePhotos());
  waitForProgress();
  await Promise.race([Promise.allSettled(jobs), earlyEntry]);
  dismissed = true;
  clearTimeout(stallTimer);
  const restoreFocus = document.activeElement === enter;
  enter.remove();
  main.inert = false;
  root.classList.remove("loading");
  loader.hidden = true;
  layout();
  if (restoreFocus) next.focus({ preventScroll: true });
}

openExhibition().catch(() => {
  document.querySelector("main").inert = false;
  root.classList.remove("loading");
  byId("loading").hidden = true;
  availability(false);
  layout();
});

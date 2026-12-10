const pendingStatus = new WeakMap();
function indicateImageLoad(image, status, message = "첫 장면을 불러오는 중입니다.") {
  pendingStatus.get(status)?.();
  const timer = setTimeout(() => { status.textContent = message; }, 350);
  const clear = () => {
    clearTimeout(timer);
    if (pendingStatus.get(status) === clear) {
      status.textContent = "";
      pendingStatus.delete(status);
    }
  };
  pendingStatus.set(status, clear);
  if (image.complete && !image.naturalWidth) { clear(); return; }
  if (image.decode) image.decode().then(clear, clear);
  else if (image.complete) clear();
  else {
    image.addEventListener("load", clear, { once: true });
    image.addEventListener("error", clear, { once: true });
  }
}

const journey = document.querySelector("#foreword");
const art = {
  discarded: "discarded-small.webp",
  runoff: "runoff-small.webp",
  collection: "collection-small.webp",
  board: "used-board-small.webp",
  inside: "jangwang-inside-small.webp",
  night: "jangwang-hero-small.webp"
};

function setArt(image, key) {
  if (!image || !art[key]) return;
  const small = window.innerWidth <= 760 || navigator.connection?.saveData;
  const file = small ? art[key] : art[key].replace("-small.webp", ".webp");
  const path = "./assets/" + file;
  if (image.getAttribute("src") !== path) image.src = path;
}

function initializeTourArt() {
  const count = document.querySelector("#chapter-count");
  const loading = document.querySelector("#intro-loading");
  const cover = document.querySelector("#intro-image");
  const panels = [...document.querySelectorAll("[data-beat-panel]")];
  const dialog = document.querySelector("#tour-note");
  const noteImage = document.querySelector("#tour-note-image");
  const source = document.querySelector("#tour-note-source");
  const notes = {
    runoff: {
      title: "흙과 물에 남는 납",
      body: "세계보건기구는 전자폐기물을 부적절하게 버리거나 처리하면 납 같은 유해물질이 토양과 물을 오염시킬 수 있다고 설명합니다.",
      link: "https://www.who.int/news-room/fact-sheets/detail/electronic-waste-%28e-waste%29",
      source: "세계보건기구 자료"
    },
    board: {
      title: "보드를 놓는 자리",
      body: "정비 덮개를 들어 올리면 하부 트레이가 드러납니다. 보드는 수리할 때 다시 꺼낼 수 있습니다.",
      image: "inside",
      alt: "정비 덮개 아래 하부 트레이와 보드"
    }
  };
  let beat = -1;
  function prepare(index) {
    const image = panels[index]?.querySelector("[data-art]");
    if (image) setArt(image, image.dataset.art);
    if (index === panels.length - 2) setArt(document.querySelector("[data-housing]"), "inside");
    return image;
  }
  function change(index) {
    if (index === beat) return;
    beat = index;
    count.textContent = String(index + 1).padStart(2, "0") + " / " + String(panels.length).padStart(2, "0");
    pendingStatus.get(loading)?.();
    const image = index === 0 ? cover : prepare(index);
    if (image) indicateImageLoad(image, loading, index ? "다음 장면을 불러오는 중입니다." : "첫 장면을 불러오는 중입니다.");
    if (index && !navigator.connection?.saveData) prepare(index + 1);
  }
  function onBeat(event) { change(event.detail.index); }
  function warmNext() {
    if (beat === 0 && !navigator.connection?.saveData) prepare(1);
  }
  window.addEventListener("scroll", warmNext, { passive: true, once: true });
  window.addEventListener("journey-beat", onBeat);
  change(Number(journey.dataset.beat || 0));
  document.querySelector("#tour-detail").addEventListener("click", () => {
    const photo = panels[beat]?.querySelector("[data-art]");
    const note = notes[photo?.dataset.art];
    if (!note) return;
    document.querySelector("#tour-note-title").textContent = note.title;
    document.querySelector("#tour-note-body").textContent = note.body;
    setArt(noteImage, note.image || photo.dataset.art);
    noteImage.alt = note.alt || photo.alt;
    source.hidden = !note.link;
    if (note.link) {
      source.href = note.link;
      source.textContent = note.source;
    } else source.removeAttribute("href");
    if (!dialog.open) dialog.showModal();
  });
  dialog.addEventListener("click", event => {
    if (event.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close();
  });
  window.addEventListener("experience-open", () => {
    pendingStatus.get(loading)?.();
    window.removeEventListener("scroll", warmNext);
    window.removeEventListener("journey-beat", onBeat);
  }, { once: true });
}
if (document.documentElement.classList.contains("cinema-ready") && !document.documentElement.classList.contains("entered")) initializeTourArt();

function prepareProductMedia() {
  const hero = document.querySelector("#hero-image");
  hero.loading = "eager";
  hero.fetchPriority = "high";
  indicateImageLoad(hero, document.querySelector("#loading-status"));
  const video = document.querySelector("#product-film");
  const setPoster = () => { video.poster = video.dataset.poster; };
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        observer.disconnect();
        setPoster();
      }
    }, { rootMargin: "420px" });
    observer.observe(video);
  } else setPoster();
}

function startProduct() {
  prepareProductMedia();
  if (navigator.connection?.saveData) document.documentElement.classList.add("quiet");
  const main = document.querySelector("#main");
  const chapterMenu = document.querySelector("#chapter-menu");
  const menuButton = document.querySelector(".menu-button");
  const menuLinks = [...chapterMenu.querySelectorAll("nav a")];
  const scenes = [...main.querySelectorAll("[data-scene]")];
  const arrows = document.querySelector(".scene-controls");
  const previous = arrows.querySelector(".scene-controls__previous");
  const next = arrows.querySelector(".scene-controls__next");
  const label = arrows.querySelector(".scene-controls__label");
  const reading = document.querySelector(".reading-progress span");

  menuButton.hidden = false;
  menuButton.addEventListener("click", () => chapterMenu.showModal());
  for (const link of menuLinks) {
    link.addEventListener("click", () => chapterMenu.close());
  }
  arrows.hidden = false;

  let offsets = [];
  let active = -1;
  let scheduled = false;

  function measureScenes() {
    offsets = scenes.map(scene => scene.getBoundingClientRect().top + window.scrollY);
    updateOnFrame();
  }

  function updateOnFrame() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      const distance = window.scrollY;
      const screen = document.documentElement.clientHeight;
      const total = document.documentElement.scrollHeight - screen;
      const cursor = distance + screen * .43;
      const section = total - distance < 8 ? scenes.length - 1
        : offsets.reduce((last, top, index) => top <= cursor ? index : last, 0);
      reading.style.transform = `scaleX(${total > 0 ? Math.min(1, Math.max(0, distance / total)) : 1})`;
      if (active === section) return;

      if (active !== -1) menuLinks[active].removeAttribute("aria-current");
      active = section;
      menuLinks[active].setAttribute("aria-current", "location");
      label.textContent = scenes[active].dataset.label;
      previous.hidden = active === 0;
      next.hidden = active === scenes.length - 1;
      if (!previous.hidden) previous.hash = scenes[active - 1].id;
      if (!next.hidden) next.hash = scenes[active + 1].id;
    });
  }

  measureScenes();
  window.addEventListener("scroll", updateOnFrame, { passive: true });
  window.addEventListener("resize", measureScenes);
  if ("ResizeObserver" in window) new ResizeObserver(measureScenes).observe(main);

  const purchase = document.querySelector("#purchase");
  for (const button of document.querySelectorAll("[data-buy]")) {
    button.addEventListener("click", () => {
      if (!purchase.open) purchase.showModal();
    });
  }

  const film = document.querySelector("#product-film");
  const playButton = document.querySelector(".film__play");
  playButton.hidden = false;

  playButton.addEventListener("click", async () => {
    try {
      await film.play();
    } catch {
      // Keep the native controls available if this browser cannot start playback.
    }
    playButton.hidden = true;
    film.focus({ preventScroll: true });
  });
  film.addEventListener("play", () => { playButton.hidden = true; });
}
if (document.documentElement.classList.contains("entered")) startProduct();
else window.addEventListener("experience-open", startProduct, { once: true });

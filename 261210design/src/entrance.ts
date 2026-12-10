(() => {
  function findTourElements() {
    const foreword = document.getElementById("foreword");
    const header = document.getElementById("entry-header");
    const stage = document.getElementById("journey-stage");
    const runway = document.getElementById("journey-runway");
    const experience = document.querySelector<HTMLDetailsElement>("#experience");
    const panels = Array.from(stage?.querySelectorAll<HTMLElement>("[data-beat-panel]") || []);
    const prev = document.querySelector<HTMLButtonElement>("#journey-prev");
    const next = document.querySelector<HTMLButtonElement>("#journey-next");
    const detail = document.querySelector<HTMLButtonElement>("#tour-detail");
    const buy = document.querySelector<HTMLButtonElement>("#buy-tour");
    const enter = document.querySelector<HTMLButtonElement>("#enter-tour");
    if (!stage || !foreword || !runway || !experience || panels.length < 2 || !prev || !next || !detail || !buy || !enter) return;
    return { foreword, header, stage, runway, experience, panels, prev, next, detail, buy, enter };
  }

  const elements = findTourElements();
  if (!elements) return;
  const { foreword, header, stage, runway, experience, panels, prev, next, detail, buy, enter } = elements;
  const root = document.documentElement;
  const last = panels.length - 1;
  const boardPanel = document.getElementById("board-inspect")?.closest<HTMLElement>("[data-beat-panel]");
  const boardIndex = boardPanel ? panels.indexOf(boardPanel) : -1;
  const detailText = detail.querySelector("[data-detail-text]") || detail;
  const quiet = matchMedia("(prefers-reduced-motion: reduce)");
  const sessionKey = "jangwang.cinematic-tour.v10";
  let active = -1;
  let unlocked = 1;
  let gestureLimit = last;
  let distance = 0;
  let origin = 0;
  let stageHeight = 0;
  let viewportHeight = 0;
  let position = 0;
  let frame = 0;
  let entered = false;
  let destination: HTMLElement | null = null;

  const clamp = (x: number, low = 0, high = 1) => Math.min(high, Math.max(low, x));
  function extendRunway() {
    // Address-bar changes can make the layout viewport taller than 100svh.
    const correction = Math.max(0, viewportHeight - stageHeight);
    runway.style.height = Math.ceil(unlocked * distance + correction) + "px";
  }

  function measure() {
    if (entered) return;
    const previousDistance = distance;
    origin = foreword.getBoundingClientRect().top + window.scrollY;
    viewportHeight = root.clientHeight;
    stageHeight = stage.offsetHeight;
    const narrow = root.clientWidth < 720;
    distance = Math.max(250, stageHeight * (narrow ? .77 : .89));
    extendRunway();
    // Keep the same sentence in view when a phone is rotated or the page is zoomed.
    if (previousDistance && Math.abs(distance - previousDistance) > 2) {
      window.scrollTo({ top: origin + position * distance, behavior: "instant" });
    }
    schedule();
  }

  function select(index: number) {
    if (active === index) return;
    active = index;
    foreword.dataset.beat = String(index);
    panels.forEach((panel, i) => {
      const current = i === index;
      panel.classList.toggle("is-active", current);
      panel.inert = !current;
      panel.setAttribute("aria-hidden", String(!current));
    });
    const label = panels[index].dataset.detailLabel;
    detail.hidden = !label;
    if (label) detailText.textContent = label;
    const focus = document.activeElement;
    const atEnd = index === last;
    buy.hidden = enter.hidden = !atEnd;
    prev.disabled = index === 0;
    next.disabled = atEnd;
    if (atEnd && focus === next) buy.focus({ preventScroll: true });
    if (index === 0 && focus === prev) next.focus({ preventScroll: true });
    window.dispatchEvent(new CustomEvent<{ index: number }>("journey-beat", { detail: { index } }));
  }

  function render() {
    frame = 0;
    if (entered || !distance) return;
    position = clamp((window.scrollY - origin) / distance, 0, unlocked);
    // Keep the board's controls active as its cutout settles into the open housing.
    const inHousing = boardIndex >= 0 && position >= boardIndex + .5 && position < boardIndex + .92;
    const index = inHousing ? boardIndex : Math.round(position);
    const part = index === 0 ? clamp(position * 2)
      : index === last ? clamp((position - last + .5) * 2)
      : clamp(position - index + .5);
    const progress = (position / last).toFixed(4);
    foreword.style.setProperty("--position", position.toFixed(4));
    foreword.style.setProperty("--opening", clamp(position).toFixed(4));
    foreword.style.setProperty("--scene-shift", part.toFixed(4));
    foreword.style.setProperty("--route-progress", progress);
    root.style.setProperty("--route-progress", progress);

    // Only one unread stretch exists ahead of the playhead. A scrollbar jump or End
    // key can reach that stretch; subsequent input continues into the next one.
    if (unlocked < gestureLimit && position >= unlocked - .36) {
      unlocked++;
      extendRunway();
    }
    select(index);
  }

  function schedule() {
    if (!entered && !frame) frame = requestAnimationFrame(render);
  }

  function allowInput(limit: number) {
    if (entered) return;
    gestureLimit = limit;
    // A new gesture beginning at the physical end needs room before the next scroll event.
    if (unlocked < limit && position >= unlocked - .36) {
      unlocked++;
      extendRunway();
    }
  }

  function step(direction: -1 | 1) {
    if (entered || active < 0) return;
    allowInput(last);
    const goal = clamp(active + direction, 0, last);
    if (goal > unlocked) {
      unlocked = goal;
      extendRunway();
    }
    window.scrollTo({
      top: origin + goal * distance,
      behavior: quiet.matches ? "instant" : "smooth"
    });
  }

  function fragment(hash = location.hash) {
    if (hash.length < 2) return null;
    try { return document.getElementById(decodeURIComponent(hash.slice(1))); }
    catch { return null; }
  }

  function focusProduct(target: HTMLElement | null) {
    const top = document.getElementById("top");
    if (!target || target === top || target.id === "main" || target === experience) {
      document.getElementById("main")?.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: "instant" });
      return;
    }
    if (!target.hasAttribute("tabindex")) target.tabIndex = -1;
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: "start", behavior: "instant" });
  }

  function protect(target: HTMLElement | null) {
    if (entered || !target) return false;
    const downstream = experience.contains(target);
    if (!downstream && (!foreword.contains(target) || target === foreword)) return false;
    if (downstream) {
      experience.open = false;
      destination = target.id === "enter-product" || target === experience ? null : target;
    }
    history.replaceState(history.state, "", "#foreword");
    window.scrollTo({ top: 0, behavior: "instant" });
    return true;
  }

  function remember(value: boolean) {
    try {
      if (value) sessionStorage.setItem(sessionKey, "yes");
      else sessionStorage.removeItem(sessionKey);
    } catch { /* The tour also works when storage is disabled. */ }
  }

  function openExperience(mode: "buy" | "enter" | "restore") {
    if (entered || (mode !== "restore" && active !== last)) return;
    entered = true;
    if (frame) cancelAnimationFrame(frame);
    foreword.hidden = true;
    if (header) header.hidden = true;
    experience.hidden = false;
    experience.open = true;
    root.classList.add("entered");
    window.dispatchEvent(new Event("experience-open"));
    if (mode === "restore") {
      const target = fragment();
      if (target && experience.contains(target)) {
        const restore = () => requestAnimationFrame(() => {
          if (fragment() === target) focusProduct(target);
        });
        if (document.readyState === "complete") restore();
        else window.addEventListener("load", restore, { once: true });
      }
      return;
    }
    remember(true);
    const top = document.getElementById("top");
    if (!top) return;
    const target = mode === "buy" ? top : destination || top;
    history.pushState(history.state, "", "#" + encodeURIComponent(target.id));
    focusProduct(target);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
    if (mode === "buy") {
      // Leave focus on an actual, visible product control when its dialog closes.
      const productBuy = top.querySelector<HTMLButtonElement>("[data-buy]");
      if (!productBuy) return;
      productBuy.focus({ preventScroll: true });
      productBuy.click();
    }
  }

  function reread() {
    remember(false);
    history.replaceState(history.state, "", "#foreword");
    window.scrollTo({ top: 0, behavior: "instant" });
    location.reload();
  }

  // The full product markup stays inside the sequential native reader without JS.
  foreword.after(experience);
  experience.hidden = true;
  experience.open = false;
  const summary = experience.querySelector<HTMLElement>(":scope > summary");
  if (summary) summary.hidden = true;
  experience.addEventListener("toggle", () => {
    // Browsers may expand a closed details in response to an address-bar fragment.
    if (!entered && experience.open) experience.open = false;
  });

  prev.addEventListener("click", () => step(-1));
  next.addEventListener("click", () => step(1));
  buy.addEventListener("click", event => { event.preventDefault(); openExperience("buy"); });
  enter.addEventListener("click", event => { event.preventDefault(); openExperience("enter"); });
  document.addEventListener("click", event => {
    if (event.defaultPrevented || event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null;
    if (!link || (link.target && link.target !== "_self")) return;
    if (entered && link.hasAttribute("data-reread")) {
      event.preventDefault();
      reread();
      return;
    }
    const url = new URL(link.href, location.href);
    if (url.origin === location.origin && url.pathname === location.pathname && url.search === location.search && protect(fragment(url.hash))) {
      event.preventDefault();
      event.stopPropagation();
    }
  }, true);
  window.addEventListener("hashchange", () => {
    if (entered && location.hash === "#foreword") reread();
    else protect(fragment());
  });
  // Touch momentum can continue emitting scroll events long after the finger lifts.
  // Keep a single flick from coasting through every unread scene without trapping touch.
  window.addEventListener("touchstart", () => allowInput(clamp(Math.max(unlocked, active + 2), 1, last)), { passive: true });
  window.addEventListener("wheel", () => allowInput(last), { passive: true });
  window.addEventListener("keydown", event => {
    if (entered || event.defaultPrevented || document.querySelector("dialog[open]")) return;
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.target instanceof HTMLElement && (event.target.isContentEditable || event.target.closest("input,textarea,select"))) return;
    if (event.key === "PageDown" || event.key === "PageUp") {
      event.preventDefault();
      step(event.key === "PageDown" ? 1 : -1);
    } else allowInput(last);
  });
  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", measure);
  window.addEventListener("pageshow", measure);

  stage.hidden = runway.hidden = false;
  root.classList.add("cinema-ready");
  let completed = false;
  try { completed = sessionStorage.getItem(sessionKey) === "yes"; } catch { /* optional */ }
  if (location.hash === "#foreword") remember(false);
  else if (completed) { openExperience("restore"); return; }
  else protect(fragment());
  measure();
  render();
})();

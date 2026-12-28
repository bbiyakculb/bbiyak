/* 삐약 클럽 공통 계절 테마 — 개인 브라우저에만 저장됩니다. */
(function () {
  "use strict";
  const KEY = "bbiyak-season-theme";
  const modes = ["auto","spring","summer","autumn","winter","dark"];
  const root = document.documentElement;
  let selected = "auto";
  root.dataset.bbiyakMotionVersion = "4";
  // Match the content rail to the actual index brand position, not to
  // the narrower iframe viewport (which may reserve a scrollbar gutter).
  function setRailValue(name,value) {
    if (root.style.getPropertyValue(name) !== value)
      root.style.setProperty(name,value);
  }
  function clearShellRail() {
    if (root.dataset.bbiyakShellRail === "true") {
      delete root.dataset.bbiyakShellRail;
      root.style.removeProperty("--bbiyak-shell-left");
      root.style.removeProperty("--bbiyak-shell-width");
    }
  }
  function syncTitleViewport() {
    const width = root.clientWidth;
    if (width <= 0) return;
    setRailValue("--bbiyak-title-viewport",width+"px");
    try {
      const frame = window.frameElement;
      // Do not affect standalone pages, HOME record popups or PIP.
      if (!frame || frame.id !== "clubFrame" || window.parent === window) {
        clearShellRail(); return;
      }
      const doc = window.parent.document;
      const brand = doc.querySelector("body.bbiyak-theme-shell .brand-line h1");
      const rail = doc.querySelector("body.bbiyak-theme-shell .header-inner");
      if (!brand || !rail || !rail.getClientRects().length) {
        clearShellRail(); return;
      }
      const frameLeft = frame.getBoundingClientRect().left + frame.clientLeft;
      const headerRight = rail.getBoundingClientRect().right -
        (parseFloat(window.parent.getComputedStyle(rail).paddingRight) || 0);
      const left = Math.max(0,Math.min(width,brand.getBoundingClientRect().left-frameLeft));
      const right = Math.max(left,Math.min(width,headerRight-frameLeft));
      if (right-left < 100) {clearShellRail();return;}
      setRailValue("--bbiyak-shell-left",left+"px");
      setRailValue("--bbiyak-shell-width",(right-left)+"px");
      root.dataset.bbiyakShellRail="true";
    } catch (_) {clearShellRail();}
  }
  syncTitleViewport();
  window.addEventListener("resize",syncTitleViewport);
  window.addEventListener("pageshow",syncTitleViewport);
  document.addEventListener("DOMContentLoaded",syncTitleViewport);
  if (typeof ResizeObserver === "function") {
    const titleViewportObserver = new ResizeObserver(syncTitleViewport);
    titleViewportObserver.observe(root);
  }
  function readMode() {
    try {
      const mode = localStorage.getItem(KEY);
      return modes.includes(mode) ? mode : "auto";
    } catch (_) { return selected; }
  }
  function seasonAt(date) {
    let month;
    try {
      month = Number(new Intl.DateTimeFormat("en-US", {month:"numeric",timeZone:"Asia/Seoul"}).format(date));
    } catch (_) { month = date.getMonth()+1; }
    return month >= 3 && month <= 5 ? "spring" : month >= 6 && month <= 8 ? "summer" : month >= 9 && month <= 11 ? "autumn" : "winter";
  }
  let particles = null;
  let particleMode = "";
  // The four seasonal effects are twice as dense only on the PC layout.
  // The original touch/mobile and reduced-motion particle counts remain intact.
  const desktopParticleMedia = window.matchMedia
    ? window.matchMedia("(min-width:801px) and (hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)")
    : null;
  function particleCount(active) {
    const base = active === "summer" ? 44 : active === "dark" ? 40 : 32;
    return active !== "dark" && desktopParticleMedia && desktopParticleMedia.matches ? base * 2 : base;
  }

  function parentOwnsParticles() {
    // The main site draws a single layer over the whole viewport, including its iframe.
    // Standalone pages and older cached parent pages retain their own fallback layer.
    try {
      if (!window.parent || window.parent === window) return false;
      const parentDoc = window.parent.document;
      return parentDoc.documentElement.dataset.bbiyakMotionVersion === "4" &&
        !!parentDoc.body && parentDoc.body.classList.contains("bbiyak-theme-shell");
    } catch (_) { return false; }
  }
  function renderParticles(active) {
    if (!document.body) return;
    if (parentOwnsParticles()) {
      if (particles && particles.isConnected) particles.remove();
      particles = null;
      particleMode = "";
      return;
    }
    const count = particleCount(active);
    const modeKey = active + ":" + count;
    if (particleMode === modeKey && particles && particles.isConnected) return;
    if (!particles || !particles.isConnected) {
      particles = document.createElement("div");
      particles.className = "bbiyak-season-particles";
      particles.setAttribute("aria-hidden", "true");
      document.body.appendChild(particles);
    }
    particleMode = modeKey;
    const fragment = document.createDocumentFragment();
    for (let i = 0; i < count; i++) {
      const particle = document.createElement("i");
      const duration = 12 + Math.random() * 13;
      const size = 6 + Math.random() * 7;
      const drift = (Math.random() < .5 ? -1 : 1) * (18 + Math.random() * 70);
      particle.style.setProperty("--x", ((((i * 13) % count) + Math.random()) / count * 100).toFixed(2) + "%");
      particle.style.setProperty("--y", (Math.random() * 100).toFixed(2) + "%");
      particle.style.setProperty("--size", size.toFixed(1) + "px");
      particle.style.setProperty("--drift", drift.toFixed(1) + "px");
      particle.style.setProperty("--duration", duration.toFixed(2) + "s");
      particle.style.setProperty("--delay", (-Math.random() * duration).toFixed(2) + "s");
      fragment.appendChild(particle);
    }
    particles.textContent = "";
    particles.appendChild(fragment);
  }
  function render(mode) {
    selected = modes.includes(mode) ? mode : "auto";
    const active = selected === "auto" ? seasonAt(new Date()) : selected;
    root.dataset.bbiyakTheme = active;
    root.dataset.bbiyakThemeMode = selected;
    renderParticles(active);
    document.querySelectorAll("[data-bbiyak-theme-control]").forEach(function (select) {
      if (select.value !== selected) select.value = selected;
    });
  }
  function update(mode) {
    if (!modes.includes(mode)) return;
    try { localStorage.setItem(KEY, mode); } catch (_) {}
    render(mode);
  }
  render(readMode());
  if (desktopParticleMedia) {
    const onDensityChange = function () { renderParticles(root.dataset.bbiyakTheme); };
    if (desktopParticleMedia.addEventListener) desktopParticleMedia.addEventListener("change",onDensityChange);
    else if (desktopParticleMedia.addListener) desktopParticleMedia.addListener(onDensityChange);
  }
  document.addEventListener("change", function (event) {
    const control = event.target;
    if (control && control.matches && control.matches("[data-bbiyak-theme-control]")) update(control.value);
  });
  window.addEventListener("storage", function (event) {
    if (event.key === KEY || event.key === null) render(readMode());
  });
  window.addEventListener("pageshow", function () { render(readMode()); });
  document.addEventListener("DOMContentLoaded", function () { render(readMode()); });
  document.addEventListener("visibilitychange", function () {
    root.dataset.bbiyakPaused = document.hidden ? "true" : "false";
    if (!document.hidden) render(readMode());
  });
  window.setInterval(function () { if (selected === "auto") render(selected); },60000);
})();

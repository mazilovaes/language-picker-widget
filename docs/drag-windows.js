"use strict";
(() => {
  const windows = ".pge-pop,#property-popup,#toolbar-popup,#settings,#picker,#notice";
  const handles = ".pe__head,.pge-picker__head,.pge-shadow__head,header,.font-menu-heading,.style-group,#notice h3";
  const controls = "button,input,select,textarea,a,label,[contenteditable=true]";
  const positions = new WeakMap();
  let drag = null, suppressClick = false, layer = 20;

  // Newly opened nested editors must remain above a window already moved forward.
  new MutationObserver(records => {
    for (const record of records) for (const node of record.addedNodes) {
      if (node.nodeType === 1 && node.matches(".pge-pop")) node.style.zIndex = ++layer;
    }
  }).observe(document.body, { childList: true, subtree: true });

  document.addEventListener("pointerdown", event => {
    if (event.button !== 0 || event.target.closest(controls)) return;
    const element = event.target.closest(windows);
    if (!element) return;
    const handle = event.target.closest(handles);
    if (event.target !== element && (!handle || !element.contains(handle))) return;
    const rect = element.getBoundingClientRect();
    const position = positions.get(element) || { x: 0, y: 0 };
    drag = { element, id: event.pointerId, startX: event.clientX, startY: event.clientY, rect, position, moved: false };
    element.setPointerCapture(event.pointerId);
    event.preventDefault();
  });

  document.addEventListener("pointermove", event => {
    if (!drag || event.pointerId !== drag.id) return;
    const dx = event.clientX - drag.startX, dy = event.clientY - drag.startY;
    if (!drag.moved && Math.hypot(dx, dy) < 3) return;
    if (!drag.moved) {
      drag.moved = true;
      drag.element.classList.add("is-dragging");
      drag.element.style.zIndex = ++layer;
    }
    const maxX = Math.max(4, innerWidth - drag.rect.width - 4);
    const maxY = Math.max(4, innerHeight - Math.min(drag.rect.height, innerHeight - 8) - 4);
    const left = Math.min(maxX, Math.max(4, drag.rect.left + dx));
    const top = Math.min(maxY, Math.max(4, drag.rect.top + dy));
    const position = { x: drag.position.x + left - drag.rect.left, y: drag.position.y + top - drag.rect.top };
    positions.set(drag.element, position);
    drag.element.style.translate = position.x + "px " + position.y + "px";
    event.preventDefault();
  });

  function finish(event) {
    if (!drag || event.pointerId !== drag.id) return;
    const { element, id, moved } = drag;
    drag = null;
    element.classList.remove("is-dragging");
    if (element.hasPointerCapture(id)) element.releasePointerCapture(id);
    if (moved) {
      suppressClick = true;
      setTimeout(() => { suppressClick = false; }, 0);
    }
  }
  document.addEventListener("pointerup", finish);
  document.addEventListener("pointercancel", finish);
  document.addEventListener("lostpointercapture", finish);
  document.addEventListener("click", event => {
    if (!suppressClick) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);

  function reset(element) {
    positions.delete(element);
    element.style.translate = "";
  }
  document.addEventListener("toggle", event => {
    if (event.newState === "closed" && event.target.matches(windows)) reset(event.target);
  }, true);
  document.addEventListener("close", event => {
    if (event.target.matches("#picker,#notice")) reset(event.target);
  }, true);
})();

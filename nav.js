/* SANITOP · navegação
   Menu móvel acessível: disclosure com foco, Escape e clique fora.
   Funciona em qualquer página; não depende de GSAP. */

(() => {
  "use strict";

  const doc = document;
  const nav = doc.querySelector("[data-nav]");
  const toggle = doc.querySelector("[data-menu-toggle]");
  const menu = doc.querySelector("[data-menu]");
  const mq = window.matchMedia("(max-width: 720px)");

  if (!nav || !toggle || !menu) return;

  const isOpen = () => nav.classList.contains("is-open");

  function setOpen(open, { moveFocus = false } = {}) {
    nav.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");

    if (open && moveFocus) {
      const first = menu.querySelector("a[href]");
      if (first) first.focus();
    }
  }

  toggle.addEventListener("click", () => {
    setOpen(!isOpen(), { moveFocus: !isOpen() });
  });

  menu.addEventListener("click", (event) => {
    if (event.target.closest("a")) setOpen(false);
  });

  doc.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && isOpen()) {
      setOpen(false);
      toggle.focus();
    }
  });

  doc.addEventListener("click", (event) => {
    if (isOpen() && !event.target.closest("[data-nav]")) setOpen(false);
  });

  mq.addEventListener("change", (event) => {
    if (!event.matches) setOpen(false);
  });
})();

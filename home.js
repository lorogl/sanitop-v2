/* SANITOP · home
   Movimento das seções: manifesto palavra a palavra, revelações,
   parallax dos ambientes, contadores e estado da newsletter. */

(() => {
  "use strict";

  const doc = document;
  const root = doc.documentElement;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const hasGSAP = Boolean(window.gsap && window.ScrollTrigger);

  /* ---------- Newsletter (funciona sem GSAP) ---------- */

  const form = doc.querySelector("[data-news]");
  if (form) {
    const input = form.querySelector(".news__input");
    const status = form.querySelector("[data-news-status]");
    const emailOK = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const value = input ? input.value : "";

      if (!emailOK(value)) {
        form.classList.remove("is-done");
        form.classList.add("is-error");
        if (input) {
          input.setAttribute("aria-invalid", "true");
          input.focus();
        }
        if (status) {
          status.textContent =
            "Confira o e-mail: parece incompleto. Exemplo: nome@dominio.com";
        }
        return;
      }

      form.classList.remove("is-error");
      form.classList.add("is-done");
      if (input) input.removeAttribute("aria-invalid");
      if (status) {
        status.textContent = `Pronto. ${value.trim()} entrou na lista. A gente escreve pouco e com motivo.`;
      }
      form.reset();
    });

    if (input) {
      input.addEventListener("input", () => {
        form.classList.remove("is-error");
        input.removeAttribute("aria-invalid");
        if (status) status.textContent = "";
      });
    }
  }

  /* ---------- Movimento ---------- */

  if (!hasGSAP || reduceMotion.matches) {
    root.classList.remove("js");
    return;
  }

  const { gsap, ScrollTrigger } = window;
  gsap.registerPlugin(ScrollTrigger);

  /* Revelação geral das seções. */
  gsap.utils.toArray("[data-reveal]").forEach((el) => {
    gsap.fromTo(
      el,
      { y: 30, autoAlpha: 0 },
      {
        y: 0,
        autoAlpha: 1,
        duration: 0.9,
        ease: "expo.out",
        delay: Number(el.dataset.delay || 0),
        scrollTrigger: { trigger: el, start: "top 90%", once: true },
      }
    );
  });

  /* Manifesto: quebra em palavras e revela em máscara. */
  const splitNode = (node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = node.textContent;
      if (!text.trim()) return;

      const frag = doc.createDocumentFragment();
      text.split(/(\s+)/).forEach((part) => {
        if (!part) return;
        if (/^\s+$/.test(part)) {
          frag.appendChild(doc.createTextNode(" "));
          return;
        }
        const word = doc.createElement("span");
        word.className = "w";
        const inner = doc.createElement("span");
        inner.className = "w__in";
        inner.textContent = part;
        word.appendChild(inner);
        frag.appendChild(word);
      });
      node.parentNode.replaceChild(frag, node);
      return;
    }

    if (node.nodeType === Node.ELEMENT_NODE) {
      Array.from(node.childNodes).forEach(splitNode);
    }
  };

  gsap.utils.toArray("[data-split]").forEach((line) => {
    Array.from(line.childNodes).forEach(splitNode);

    const words = line.querySelectorAll(".w__in");
    if (!words.length) return;

    gsap.fromTo(
      words,
      { yPercent: 112 },
      {
        yPercent: 0,
        duration: 1,
        ease: "expo.out",
        stagger: 0.04,
        scrollTrigger: { trigger: line, start: "top 84%", once: true },
      }
    );
  });

  /* Ambientes: parallax leve dentro do quadro. */
  gsap.utils.toArray("[data-parallax]").forEach((img) => {
    gsap.fromTo(
      img,
      { yPercent: -4 },
      {
        yPercent: 4,
        ease: "none",
        scrollTrigger: {
          trigger: img.closest(".env-row__frame") || img,
          start: "top bottom",
          end: "bottom top",
          scrub: true,
        },
      }
    );
  });

  /* Números: contam uma vez ao entrar. */
  gsap.utils.toArray("[data-count]").forEach((el) => {
    const target = Number(el.dataset.count || 0);
    const suffix = el.dataset.suffix || "";
    const state = { value: 0 };

    gsap.to(state, {
      value: target,
      duration: 1.6,
      ease: "power2.out",
      scrollTrigger: { trigger: el, start: "top 88%", once: true },
      onUpdate: () => {
        el.textContent = `${Math.round(state.value)}${suffix}`;
      },
    });
  });

  if (doc.fonts && doc.fonts.ready) {
    doc.fonts.ready.then(() => ScrollTrigger.refresh());
  }
})();

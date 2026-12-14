/* SANITOP · hero scroll-driven
   GSAP ScrollTrigger + Lenis. A cabeça do borrifador desenrosca
   nos primeiros ~72vh de scroll, sem pin e sem travar a página. */

(() => {
  "use strict";

  const doc = document;
  const hero = doc.querySelector(".hero");
  const nav = doc.querySelector("[data-nav]");
  const bottle = doc.querySelector("[data-bottle]");
  const bubbleLayer = doc.querySelector("[data-bubbles]");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const hasGSAP = Boolean(window.gsap && window.ScrollTrigger);
  const hasLenis = typeof window.Lenis === "function";

  /* Navegação: ganha fundo depois do primeiro trecho. */
  const onScroll = () => {
    if (nav) nav.classList.toggle("is-scrolled", window.scrollY > 24);
  };
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  /* Bolhas: nascem no gargalo e sobem quando a cabeça solta. */
  const bubbles = [];
  if (bubbleLayer && bottle) {
    const width = bottle.offsetWidth || 280;
    const height = bottle.offsetHeight || 360;
    const count = window.innerWidth < 640 ? 12 : 18;

    for (let i = 0; i < count; i += 1) {
      const el = doc.createElement("span");
      el.className = "bubble";

      const size = 4 + Math.random() * 8;
      const x0 = (Math.random() - 0.5) * width * 0.1;
      const x1 = (Math.random() - 0.5) * width * 0.24;
      const rise = height * (0.14 + Math.random() * 0.32);
      const opacity = 0.4 + Math.random() * 0.5;
      const scale = 0.7 + Math.random() * 0.7;

      el.style.setProperty("--s", `${size.toFixed(1)}px`);
      el.style.setProperty("--o", opacity.toFixed(2));
      el.style.setProperty("--xs", `${x1.toFixed(1)}px`);
      el.style.setProperty("--ys", `${(-rise).toFixed(1)}px`);
      el.style.top = `${43.4 + Math.random() * 2.4}%`;
      el.style.left = `${47.8 + Math.random() * 3.6}%`;

      bubbleLayer.appendChild(el);
      bubbles.push({ el, x0, x1, rise, opacity, scale });
    }
  }

  if (!hero) return;

  /* Sem movimento ou sem GSAP: mostra o estado final, sem scrub. */
  if (reduceMotion.matches || !hasGSAP) {
    hero.classList.add("is-static", "is-open");
    return;
  }

  const { gsap, ScrollTrigger } = window;
  gsap.registerPlugin(ScrollTrigger);

  /* Lenis: rolagem suave, sem sequestrar a página. */
  if (hasLenis) {
    const lenis = new window.Lenis({ duration: 1.05, smoothWheel: true });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
    doc.documentElement.classList.add("lenis", "lenis-smooth");

    doc.querySelectorAll('a[href^="#"]').forEach((link) => {
      link.addEventListener("click", (event) => {
        /* O skip link precisa do salto nativo para mover o foco. */
        if (link.classList.contains("skip-link")) return;

        const hash = link.getAttribute("href");
        if (!hash || hash.length < 2) return;
        const target = doc.querySelector(hash);
        if (!target) return;

        event.preventDefault();
        lenis.scrollTo(target, { offset: -64 });
        try {
          window.history.pushState(null, "", hash);
        } catch (error) {
          /* file:// pode bloquear pushState; a rolagem já aconteceu. */
        }
      });
    });
  }

  const tl = gsap.timeline({
    defaults: { ease: "none" },
    scrollTrigger: {
      trigger: hero,
      start: "top top",
      end: () => `+=${window.innerHeight * 0.6}`,
      scrub: 0.6,
      invalidateOnRefresh: true,
      onUpdate: (self) => {
        hero.classList.toggle("is-open", self.progress > 0.42);
      },
    },
  });

  /* O beat do desenroscar acontece cedo (até ~1/3 do scrub) para que a
     tampa ainda esteja em cena quando solta do gargalo. */
  tl.to(
    "#cabeca",
    {
      y: -104,
      rotation: -18,
      duration: 0.3,
      ease: "power2.inOut",
      transformOrigin: "50% 55%",
    },
    0.03
  )
    .to("#cabeca", { rotation: -14.5, duration: 0.06, ease: "sine.inOut" }, 0.32)
    .to("#cabeca", { rotation: -18, duration: 0.07, ease: "sine.inOut" }, 0.4)
    .to(
      "#gatilho",
      {
        y: -104,
        duration: 0.3,
        ease: "power2.inOut",
        transformOrigin: "25% 60%",
      },
      0.03
    )
    .to("#gatilho", { rotation: -5, duration: 0.12, ease: "power2.inOut" }, 0.1)
    .to("#gatilho", { rotation: 0, duration: 0.1, ease: "power2.inOut" }, 0.26)
    .to(".hero__bottle", { y: -34, duration: 1, ease: "none" }, 0)
    .to(".hero__disc", { scale: 1.045, duration: 1, ease: "none" }, 0)
    .to(".hero__top", { y: -18, duration: 0.7, ease: "none" }, 0.1)
    .to(".hero__foot", { opacity: 0.35, duration: 0.4, ease: "none" }, 0.3);

  bubbles.forEach((bubble, index) => {
    const start = 0.12 + (index % 6) * 0.028;

    tl.fromTo(
      bubble.el,
      { x: bubble.x0, y: 0, scale: 0.35, opacity: 0 },
      {
        x: bubble.x1,
        y: -bubble.rise,
        scale: bubble.scale,
        opacity: bubble.opacity,
        duration: 0.34,
        ease: "sine.out",
      },
      start
    ).to(
      bubble.el,
      { opacity: 0, duration: 0.12, ease: "sine.in" },
      start + 0.32
    );
  });

  if (doc.fonts && doc.fonts.ready) {
    doc.fonts.ready.then(() => ScrollTrigger.refresh());
  }
})();

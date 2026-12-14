/* SANITOP · página de produto
   Lê ?id=, monta a página a partir de data/products.json e cuida
   da quantidade, do acordeão e do feedback de sacola. */

(() => {
  "use strict";

  const doc = document;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const hasGSAP = Boolean(window.gsap && window.ScrollTrigger);
  const hasLenis = typeof window.Lenis === "function";

  if (hasGSAP) window.gsap.registerPlugin(window.ScrollTrigger);

  /* Navegação: ganha fundo depois do primeiro trecho. */
  const nav = doc.querySelector("[data-nav]");
  const onScroll = () => {
    if (nav) nav.classList.toggle("is-scrolled", window.scrollY > 24);
  };
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  /* Lenis: rolagem suave, sem sequestrar a página. */
  if (hasGSAP && hasLenis && !reduceMotion.matches) {
    const lenis = new window.Lenis({ duration: 1.05, smoothWheel: true });
    lenis.on("scroll", window.ScrollTrigger.update);
    window.gsap.ticker.add((time) => lenis.raf(time * 1000));
    window.gsap.ticker.lagSmoothing(0);
    doc.documentElement.classList.add("lenis", "lenis-smooth");
  }

  const byId = (id) => doc.getElementById(id);

  const els = {
    product: byId("product"),
    media: byId("product-media"),
    image: byId("product-image"),
    brandBadge: byId("product-brand-badge"),
    volumeBadge: byId("product-volume-badge"),
    brand: byId("product-brand"),
    name: byId("product-name"),
    desc: byId("product-desc"),
    price: byId("product-price"),
    crumb: byId("crumb-name"),
    qtyValue: byId("qty-value"),
    add: byId("add-to-bag"),
    accordion: byId("accordion"),
    related: byId("related"),
    relatedRail: byId("related-rail"),
    toast: byId("toast"),
    error: byId("product-error"),
  };

  if (!els.product || !els.relatedRail) return;

  const ARROW =
    '<svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M2 8h11M9 4l4 4-4 4"/></svg>';

  const priceFormatter = new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

  const formatPrice = (value) => priceFormatter.format(Number(value) || 0);

  const USO_POR_CATEGORIA = {
    Desinfetante:
      "Dilua conforme o rótulo e aplique em pisos e superfícies laváveis, mantendo o ambiente ventilado.",
    Detergente:
      "Dilua conforme a necessidade da limpeza e aplique em pisos ou superfícies laváveis. Enxágue quando o rótulo pedir.",
    Limpador:
      "Use puro ou diluído conforme o rótulo. Aplique em pequenas áreas e teste antes em superfícies sensíveis.",
    Multiuso:
      "Dilua conforme o rótulo e aplique em superfícies laváveis com pano ou borrifador.",
    Odorizador:
      "Aplique no ambiente, longe de pessoas e animais, na quantidade indicada no rótulo.",
    Alvejante:
      "Siga a diluição do rótulo e teste antes em tecidos sensíveis. Não misture com outros produtos.",
  };

  let product = null;
  let quantity = 1;
  let toastTimer = 0;

  /* ---------- Card de relacionado ---------- */

  function createMiniCard(item) {
    const article = doc.createElement("article");
    article.className = "product-card product-card--mini";

    const link = doc.createElement("a");
    link.className = "product-card__link";
    link.href = `produto.html?id=${encodeURIComponent(item.id)}`;
    link.setAttribute(
      "aria-label",
      `${item.nome}, ${item.marca}, ${item.volume}, ${formatPrice(item.preco)}`
    );

    const media = doc.createElement("div");
    media.className = "product-card__media";

    const image = doc.createElement("img");
    image.src = item.imagem;
    image.alt = `${item.nome} da ${item.marca}`;
    image.loading = "lazy";
    image.decoding = "async";

    const cta = doc.createElement("span");
    cta.className = "product-card__cta";
    cta.setAttribute("aria-hidden", "true");
    cta.innerHTML = `Ver produto ${ARROW}`;

    media.append(image, cta);

    const body = doc.createElement("div");
    body.className = "product-card__body";

    const brand = doc.createElement("p");
    brand.className = "product-card__brand";
    brand.textContent = `${item.marca} · ${item.categoria}`;

    const name = doc.createElement("h3");
    name.className = "product-card__name";
    name.textContent = item.nome;

    const foot = doc.createElement("p");
    foot.className = "product-card__foot";

    const volume = doc.createElement("span");
    volume.textContent = item.volume;

    const price = doc.createElement("span");
    price.className = "product-card__price";
    price.textContent = formatPrice(item.preco);

    foot.append(volume, price);
    body.append(brand, name, foot);
    link.append(media, body);
    article.append(link);

    return article;
  }

  function renderRelated(all, current) {
    const score = (item) =>
      (item.categoria === current.categoria ? 3 : 0) + (item.marca === current.marca ? 1 : 0);

    const related = all
      .filter((item) => item.id !== current.id)
      .sort(
        (a, b) =>
          score(b) - score(a) ||
          a.nome.localeCompare(b.nome, "pt-BR")
      )
      .slice(0, 4);

    if (related.length === 0) {
      els.related.hidden = true;
      return;
    }

    els.relatedRail.replaceChildren(...related.map(createMiniCard));
    els.related.hidden = false;
  }

  /* ---------- Conteúdo ---------- */

  function renderAccordion(item) {
    const uso =
      USO_POR_CATEGORIA[item.categoria] ||
      "Siga as instruções do rótulo para diluição e aplicação.";
    const dicas =
      "Trabalhe em pequenas áreas, de cima para baixo, e enxágue o pano com frequência. Não misture produtos diferentes na mesma limpeza.";
    const composicao =
      "A formulação completa e as advertências estão no rótulo da embalagem. Em caso de dúvida sobre indicação, fale com a loja pelo WhatsApp.";

    const usoText = byId("acc-uso-text");
    const dicasText = byId("acc-dicas-text");
    const composicaoText = byId("acc-composicao-text");

    if (usoText) usoText.textContent = `${uso} Leia o rótulo antes de usar.`;
    if (dicasText) dicasText.textContent = dicas;
    if (composicaoText) composicaoText.textContent = composicao;
  }

  function renderProduct(item, all) {
    doc.title = `${item.nome} · SANITOP`;

    const metaDescription = doc.querySelector('meta[name="description"]');
    if (metaDescription) {
      metaDescription.setAttribute(
        "content",
        `${item.nome} da ${item.marca}, ${item.volume}. ${item.descricao}`
      );
    }

    els.brand.textContent = `${item.marca} · ${item.categoria}`;
    els.brandBadge.textContent = item.marca;
    els.volumeBadge.textContent = item.volume;
    els.name.textContent = item.nome;
    els.desc.textContent = item.descricao;
    els.price.textContent = formatPrice(item.preco);
    els.crumb.textContent = item.nome;
    els.image.src = item.imagem;
    els.image.alt = `${item.nome} da ${item.marca}, embalagem de ${item.volume}`;

    renderAccordion(item);
    renderRelated(all, item);

    els.product.hidden = false;
    els.product.setAttribute("aria-busy", "false");
  }

  /* ---------- Quantidade ---------- */

  const qtyButtons = [...doc.querySelectorAll("[data-qty]")];

  function setQuantity(next) {
    quantity = Math.min(99, Math.max(1, next));
    if (els.qtyValue) els.qtyValue.textContent = String(quantity);

    qtyButtons.forEach((button) => {
      const step = Number(button.dataset.qty);
      button.disabled = step < 0 ? quantity <= 1 : quantity >= 99;
    });
  }

  qtyButtons.forEach((button) => {
    button.addEventListener("click", () => setQuantity(quantity + Number(button.dataset.qty)));
  });

  /* ---------- Sacola simulada ---------- */

  if (els.add) {
    const label = els.add.querySelector("[data-add-label]");

    els.add.addEventListener("click", () => {
      if (!product) return;

      if (label) {
        label.textContent = quantity === 1 ? "Na sacola" : `${quantity} na sacola`;
      }
      els.add.classList.add("is-added");

      if (els.toast) {
        els.toast.textContent = `${quantity} × ${product.nome} ${
          quantity === 1 ? "adicionado" : "adicionados"
        } à sacola.`;
        els.toast.classList.add("is-visible");
      }

      window.clearTimeout(toastTimer);
      toastTimer = window.setTimeout(() => {
        els.add.classList.remove("is-added");
        if (label) label.textContent = "Adicionar à sacola";
        if (els.toast) els.toast.classList.remove("is-visible");
      }, 2600);
    });
  }

  /* ---------- Acordeão ---------- */

  if (els.accordion) {
    const items = [...els.accordion.querySelectorAll(".accordion__item")];

    const setOpen = (item, open) => {
      item.classList.toggle("is-open", open);
      const trigger = item.querySelector(".accordion__trigger");
      if (trigger) trigger.setAttribute("aria-expanded", String(open));
    };

    els.accordion.addEventListener("click", (event) => {
      const trigger = event.target.closest(".accordion__trigger");
      if (!trigger) return;

      const item = trigger.closest(".accordion__item");
      if (!item) return;

      const willOpen = !item.classList.contains("is-open");
      items.forEach((other) => {
        if (other !== item) setOpen(other, false);
      });
      setOpen(item, willOpen);
    });
  }

  /* ---------- Entrada ---------- */

  function animateEntry() {
    if (!hasGSAP || reduceMotion.matches) return;
    const { gsap } = window;

    const tl = gsap.timeline({ defaults: { ease: "power3.out" } });

    tl.from(els.media, { opacity: 0, scale: 0.985, duration: 0.9 }, 0)
      .from(
        els.media.querySelector("img"),
        { opacity: 0, y: 18, duration: 1.05 },
        0.08
      )
      .from(
        ".product__info > *",
        {
          y: 20,
          opacity: 0,
          duration: 0.8,
          stagger: 0.06,
          clearProps: "opacity,transform",
        },
        0.12
      );

    if (!els.related.hidden) {
      gsap.from(els.relatedRail.querySelectorAll(".product-card"), {
        y: 22,
        opacity: 0,
        duration: 0.8,
        stagger: 0.06,
        ease: "power3.out",
        clearProps: "opacity,transform",
        scrollTrigger: {
          trigger: els.related,
          start: "top 88%",
          once: true,
        },
      });
    }

    if (window.ScrollTrigger) window.ScrollTrigger.refresh();
  }

  /* ---------- Carga ---------- */

  function showError() {
    els.product.hidden = true;
    els.related.hidden = true;
    if (els.error) els.error.hidden = false;
    els.crumb.textContent = "Produto";
    doc.title = "Produto não encontrado · SANITOP";
  }

  async function load() {
    try {
      const response = await fetch("data/products.json", { cache: "no-cache" });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      if (!Array.isArray(data) || data.length === 0) throw new Error("Catálogo vazio");

      const products = data.filter((item) => item && item.id && item.nome);
      if (products.length === 0) throw new Error("Catálogo vazio");

      const params = new URLSearchParams(window.location.search);
      const requested = params.get("id");
      const match = requested
        ? products.find((item) => item.id === requested)
        : null;

      product = match || products[0];

      if (requested && !match) {
        params.set("id", product.id);
        try {
          window.history.replaceState(null, "", `?${params.toString()}`);
        } catch (error) {
          /* file:// pode bloquear replaceState; o produto padrão já foi aberto. */
        }
      }

      renderProduct(product, products);
      setQuantity(1);
      animateEntry();
    } catch (error) {
      showError();
    }
  }

  load();
})();

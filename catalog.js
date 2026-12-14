/* SANITOP · catálogo
   Filtros por marca, categoria e nome sobre data/products.json. */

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

  const grid = doc.getElementById("product-grid");
  const statusEl = doc.getElementById("result-count");
  const emptyState = doc.getElementById("empty-state");
  const resetStatus = doc.getElementById("reset-filters");
  const emptyReset = emptyState ? emptyState.querySelector("[data-reset]") : null;
  const toolbar = doc.querySelector(".catalog-toolbar");
  const categoryGroup = doc.getElementById("category-filters");
  const searchInput = doc.getElementById("catalog-q");
  const searchClear = doc.getElementById("search-clear");

  if (!grid || !statusEl || !emptyState) return;

  const ARROW =
    '<svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M2 8h11M9 4l4 4-4 4"/></svg>';
  const priceFormatter = new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

  const state = { brand: "all", category: "all", query: "" };
  let products = [];
  let searchTimer = 0;
  let cardTweens = [];

  const normalize = (value) =>
    String(value)
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();

  const formatPrice = (value) => priceFormatter.format(Number(value) || 0);

  const plural = (count, one, many) => `${count} ${count === 1 ? one : many}`;

  /* ---------- Criação de nós ---------- */

  function createChip(label, type, value, pressed) {
    const button = doc.createElement("button");
    button.type = "button";
    button.className = "chip";
    button.dataset[type] = value;
    button.setAttribute("aria-pressed", String(pressed));
    button.textContent = label;
    return button;
  }

  function createCard(product, index) {
    const article = doc.createElement("article");
    article.className = "product-card";

    const link = doc.createElement("a");
    link.className = "product-card__link";
    link.href = `produto.html?id=${encodeURIComponent(product.id)}`;
    link.setAttribute(
      "aria-label",
      `${product.nome}, ${product.marca}, ${product.volume}, ${formatPrice(product.preco)}`
    );

    const media = doc.createElement("div");
    media.className = "product-card__media";

    const image = doc.createElement("img");
    image.src = product.imagem;
    image.alt = `${product.nome} da ${product.marca}`;
    image.loading = index < 4 ? "eager" : "lazy";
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
    brand.textContent = `${product.marca} · ${product.categoria}`;

    const name = doc.createElement("h3");
    name.className = "product-card__name";
    name.textContent = product.nome;

    const foot = doc.createElement("p");
    foot.className = "product-card__foot";

    const volume = doc.createElement("span");
    volume.textContent = product.volume;

    const price = doc.createElement("span");
    price.className = "product-card__price";
    price.textContent = formatPrice(product.preco);

    foot.append(volume, price);
    body.append(brand, name, foot);
    link.append(media, body);
    article.append(link);

    return article;
  }

  function buildCategoryChips() {
    if (!categoryGroup) return;
    const categories = [...new Set(products.map((product) => product.categoria))].sort(
      (a, b) => a.localeCompare(b, "pt-BR")
    );
    const fragment = doc.createDocumentFragment();
    fragment.append(createChip("Todas", "category", "all", state.category === "all"));
    categories.forEach((category) => {
      fragment.append(
        createChip(category, "category", category, state.category === category)
      );
    });
    categoryGroup.replaceChildren(fragment);
  }

  /* ---------- Filtro e render ---------- */

  function filteredProducts() {
    const query = normalize(state.query.trim());
    return products.filter((product) => {
      const matchesBrand = state.brand === "all" || product.marca === state.brand;
      const matchesCategory =
        state.category === "all" || product.categoria === state.category;
      const matchesQuery = !query || normalize(product.nome).includes(query);
      return matchesBrand && matchesCategory && matchesQuery;
    });
  }

  function hasActiveFilters() {
    return state.brand !== "all" || state.category !== "all" || state.query.trim() !== "";
  }

  function syncPressedStates() {
    doc.querySelectorAll("[data-brand]").forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.brand === state.brand));
    });
    doc.querySelectorAll("[data-category]").forEach((button) => {
      button.setAttribute(
        "aria-pressed",
        String(button.dataset.category === state.category)
      );
    });
  }

  function syncSearchClear() {
    if (searchClear) searchClear.hidden = !searchInput || searchInput.value.length === 0;
  }

  function syncUrl() {
    const params = new URLSearchParams();
    if (state.brand !== "all") params.set("marca", state.brand);
    if (state.category !== "all") params.set("categoria", state.category);
    if (state.query.trim()) params.set("q", state.query.trim());
    const query = params.toString();
    try {
      window.history.replaceState(
        null,
        "",
        query ? `${window.location.pathname}?${query}` : window.location.pathname
      );
    } catch (error) {
      /* file:// pode bloquear replaceState; os filtros seguem funcionando. */
    }
  }

  function animateCards({ scroll = false } = {}) {
    if (!hasGSAP || reduceMotion.matches) return;

    cardTweens.forEach((trigger) => {
      if (trigger && trigger.scrollTrigger) trigger.scrollTrigger.kill();
      if (trigger && trigger.kill) trigger.kill();
    });
    cardTweens = [];

    const cards = grid.querySelectorAll(".product-card");
    if (!cards.length) return;

    if (scroll) {
      cardTweens = window.ScrollTrigger.batch(cards, {
        start: "top 90%",
        once: true,
        onEnter: (batch) =>
          window.gsap.fromTo(
            batch,
            { y: 22, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.85,
              ease: "power3.out",
              stagger: 0.055,
              overwrite: true,
              clearProps: "transform,opacity",
            }
          ),
      });
    } else {
      cardTweens = [
        window.gsap.fromTo(
          cards,
          { y: 16, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.7,
            ease: "power3.out",
            stagger: 0.045,
            overwrite: true,
            clearProps: "transform,opacity",
          }
        ),
      ];
    }
  }

  function render({ scroll = false } = {}) {
    const list = filteredProducts();

    grid.replaceChildren(...list.map((product, index) => createCard(product, index)));
    grid.hidden = list.length === 0;
    emptyState.hidden = list.length !== 0;

    if (list.length === 0) {
      statusEl.textContent = "Nenhum produto encontrado";
    } else if (hasActiveFilters()) {
      statusEl.textContent = plural(list.length, "produto encontrado", "produtos encontrados");
    } else {
      statusEl.textContent = plural(list.length, "produto na prateleira", "produtos na prateleira");
    }

    if (resetStatus) resetStatus.hidden = !hasActiveFilters();
    syncPressedStates();
    syncSearchClear();
    animateCards({ scroll });
  }

  function resetFilters() {
    state.brand = "all";
    state.category = "all";
    state.query = "";
    if (searchInput) searchInput.value = "";
    render();
    syncUrl();
    if (searchInput) searchInput.focus({ preventScroll: true });
  }

  /* ---------- Eventos ---------- */

  if (toolbar) {
    toolbar.addEventListener("click", (event) => {
      const chip = event.target.closest("button.chip");
      if (!chip) return;
      if (chip.dataset.brand !== undefined) state.brand = chip.dataset.brand;
      if (chip.dataset.category !== undefined) state.category = chip.dataset.category;
      render();
      syncUrl();
    });
  }

  doc.querySelectorAll("[data-reset]").forEach((button) => {
    button.addEventListener("click", resetFilters);
  });

  if (searchInput) {
    const scheduleRender = () => {
      state.query = searchInput.value;
      syncSearchClear();
      window.clearTimeout(searchTimer);
      searchTimer = window.setTimeout(() => {
        render();
        syncUrl();
      }, 140);
    };

    searchInput.addEventListener("input", scheduleRender);
    searchInput.addEventListener("search", scheduleRender);
    searchInput.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && searchInput.value) {
        searchInput.value = "";
        scheduleRender();
      }
    });
  }

  if (searchClear && searchInput) {
    searchClear.addEventListener("click", () => {
      searchInput.value = "";
      state.query = "";
      syncSearchClear();
      render();
      syncUrl();
      searchInput.focus();
    });
  }

  /* ---------- Carga ---------- */

  function showLoadError() {
    statusEl.textContent = "Não foi possível carregar o catálogo";
    if (toolbar) toolbar.hidden = true;
    if (resetStatus) resetStatus.hidden = true;
    grid.hidden = true;
    grid.setAttribute("aria-busy", "false");
    emptyState.hidden = false;
    if (emptyReset) emptyReset.hidden = true;
    const title = emptyState.querySelector("h2");
    const copy = emptyState.querySelector("p");
    if (title) title.textContent = "Catálogo fora do ar.";
    if (copy) {
      copy.textContent =
        "Abra o site por um servidor local para que o catálogo seja lido de data/products.json e recarregue a página.";
    }
  }

  async function load() {
    try {
      const response = await fetch("data/products.json", { cache: "no-cache" });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      if (!Array.isArray(data) || data.length === 0) throw new Error("Catálogo vazio");

      products = data.filter((product) => product && product.id && product.nome);

      const params = new URLSearchParams(window.location.search);
      const brand = params.get("marca");
      const category = params.get("categoria");
      const query = params.get("q");

      if (brand && products.some((product) => product.marca === brand)) state.brand = brand;
      if (category && products.some((product) => product.categoria === category)) {
        state.category = category;
      }
      if (query) {
        state.query = query;
        if (searchInput) searchInput.value = query;
      }

      buildCategoryChips();
      render({ scroll: true });
      grid.setAttribute("aria-busy", "false");
    } catch (error) {
      showLoadError();
    }
  }

  load();
})();

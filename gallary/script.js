/* ============================================================
   APERTURE — gallery engine
   ============================================================ */
(() => {
  "use strict";

  /* ---------- Data ---------- */
  const PHOTO_IDS = [1015, 1016, 1018, 1021, 1024, 1025, 1035, 1039, 1043, 1044,
    1050, 1053, 1059, 1060, 1062, 1067, 1069, 1074, 1080, 110, 111, 119, 129, 133,
    143, 152, 160, 168, 177, 180];

  const VIDEO_SOURCES = [
    { src: "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4", title: "Flower in Motion", category: "Nature" },
    { src: "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/coffee.mp4", title: "Coffee Ritual", category: "Food" },
    { src: "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/friday.mp4", title: "City on a Friday", category: "Travel" },
    { src: "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/bigbuckbunny.mp4", title: "Study in Animation", category: "Creative" },
    { src: "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/elephants-dream.mp4", title: "Elephants Dream", category: "Creative" },
    { src: "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/for-bigger-blazes.mp4", title: "For Bigger Blazes", category: "Technology" },
  ];

  const CATEGORY_POOL = ["Photography", "Nature", "Architecture", "Travel", "Technology", "Portraits", "Food", "Creative"];
  const TITLE_WORDS_A = ["Quiet", "Northern", "Coastal", "Distant", "Golden", "Late", "First", "Still", "Amber", "Long", "Faded", "Warm", "Blue", "Hidden", "Slow"];
  const TITLE_WORDS_B = ["Light", "Hour", "Streets", "Shoreline", "Corridor", "Skyline", "Window", "Portrait", "Table", "Signal", "Room", "Reflection", "Horizon", "Frame", "Passage"];

  function seededRandom(seed) {
    let t = seed += 0x6d2b79f5;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  const DATA = [];
  PHOTO_IDS.forEach((id, i) => {
    const r1 = seededRandom(id * 7);
    const r2 = seededRandom(id * 13);
    const category = CATEGORY_POOL[Math.floor(r1 * CATEGORY_POOL.length)];
    const title = `${TITLE_WORDS_A[Math.floor(r1 * TITLE_WORDS_A.length)]} ${TITLE_WORDS_B[Math.floor(r2 * TITLE_WORDS_B.length)]}`;
    const month = String(1 + Math.floor(r1 * 12)).padStart(2, "0");
    const day = String(1 + Math.floor(r2 * 27)).padStart(2, "0");
    DATA.push({
      id: `p-${id}`,
      type: "image",
      title,
      category,
      date: `2026-${month}-${day}`,
      resolution: ["3000×2000", "2400×3200", "4000×2667", "3200×2133"][i % 4],
      thumb: `https://picsum.photos/id/${id}/700/${i % 3 === 0 ? 900 : (i % 3 === 1 ? 500 : 700)}`,
      full: `https://picsum.photos/id/${id}/1600/1067`,
      tags: [category.toLowerCase(), "collection", title.toLowerCase()],
      desc: `An exhibition print from the ${category.toLowerCase()} series, captured in natural light and printed unretouched.`,
    });
  });
  VIDEO_SOURCES.forEach((v, i) => {
    DATA.push({
      id: `v-${i}`,
      type: "video",
      title: v.title,
      category: v.category,
      date: `2026-0${(i % 9) + 1}-1${i}`,
      resolution: "1920×1080",
      thumb: v.src,
      full: v.src,
      tags: [v.category.toLowerCase(), "video", "motion"],
      desc: `A short motion study filed under ${v.category.toLowerCase()}, shown here at native resolution.`,
    });
  });

  const ALL_CATEGORIES = ["All", ...CATEGORY_POOL, "Videos"];

  /* ---------- State ---------- */
  const state = {
    filter: "All",
    query: "",
    page: 1,
    perPage: 12,
    favorites: new Set(JSON.parse(localStorage.getItem("aperture-favorites") || "[]")),
    lightboxIndex: -1,
    currentFilterFx: "none",
  };

  const visibleItems = () => {
    let items = DATA;
    if (state.filter === "Videos") items = items.filter(d => d.type === "video");
    else if (state.filter !== "All") items = items.filter(d => d.category === state.filter);
    if (state.query.trim()) {
      const q = state.query.toLowerCase();
      items = items.filter(d =>
        d.title.toLowerCase().includes(q) ||
        d.category.toLowerCase().includes(q) ||
        d.tags.some(t => t.includes(q))
      );
    }
    return items;
  };

  /* ---------- DOM refs ---------- */
  const $ = sel => document.querySelector(sel);
  const grid = $("#gallery-grid");
  const filtersEl = $("#filters");
  const resultsCount = $("#results-count");
  const emptyState = $("#empty-state");
  const loadMoreBtn = $("#load-more");
  const searchInput = $("#search-input");
  const toastEl = $("#toast");

  /* ---------- Toast ---------- */
  let toastTimer;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2200);
  }

  /* ---------- Favorites ---------- */
  function saveFavorites() {
    localStorage.setItem("aperture-favorites", JSON.stringify([...state.favorites]));
    const favStat = $("#fav-stat");
    if (favStat) favStat.textContent = state.favorites.size;
  }
  function toggleFavorite(id) {
    if (state.favorites.has(id)) state.favorites.delete(id);
    else state.favorites.add(id);
    saveFavorites();
  }

  /* ---------- Filters UI ---------- */
  function renderFilters() {
    filtersEl.innerHTML = ALL_CATEGORIES.map(cat =>
      `<button class="filter-chip ${cat === state.filter ? "active" : ""}" data-cat="${cat}" role="tab" aria-selected="${cat === state.filter}">${cat}</button>`
    ).join("");
  }
  filtersEl.addEventListener("click", e => {
    const btn = e.target.closest(".filter-chip");
    if (!btn) return;
    state.filter = btn.dataset.cat;
    state.page = 1;
    renderFilters();
    renderGrid();
  });

  /* ---------- Search ---------- */
  let searchDebounce;
  searchInput.addEventListener("input", e => {
    clearTimeout(searchDebounce);
    searchDebounce = setTimeout(() => {
      state.query = e.target.value;
      state.page = 1;
      renderGrid();
    }, 200);
  });
  $("#hero-search-open").addEventListener("click", () => {
    document.querySelector("#gallery").scrollIntoView({ behavior: "smooth" });
    setTimeout(() => searchInput.focus(), 500);
  });
  $("#empty-reset").addEventListener("click", () => {
    state.filter = "All"; state.query = ""; searchInput.value = "";
    renderFilters(); renderGrid();
  });

  /* ---------- Card creation ---------- */
  function cardHTML(item, globalIndex) {
    const isFav = state.favorites.has(item.id);
    const mediaEl = item.type === "video"
      ? `<video src="${item.thumb}" muted loop playsinline preload="metadata" data-hover-play></video>`
      : `<img src="${item.thumb}" alt="${item.title}" loading="lazy">`;
    return `
      <article class="card" data-id="${item.id}">
        <div class="card-media-wrap" data-index="${globalIndex}">
          ${mediaEl}
          ${item.type === "video" ? `<span class="video-badge">Motion</span>` : ""}
          <button class="fav-btn ${isFav ? "active" : ""}" data-fav="${item.id}" aria-label="Toggle favorite for ${item.title}" aria-pressed="${isFav}">${isFav ? "♥" : "♡"}</button>
          <div class="card-overlay">
            <div class="card-overlay-info">
              <p class="co-title">${item.title}</p>
              <p class="co-meta">${item.category} · ${item.date}</p>
            </div>
          </div>
        </div>
        <div class="card-footer">
          <h3 class="cf-title">${item.title}</h3>
          <div class="cf-meta"><span>${item.category}</span><span>${item.resolution}</span><span>${item.date}</span></div>
        </div>
      </article>`;
  }

  let currentList = [];
  function renderGrid() {
    currentList = visibleItems();
    const total = currentList.length;
    const shown = currentList.slice(0, state.page * state.perPage);

    resultsCount.textContent = `${total} frame${total !== 1 ? "s" : ""} in view`;
    emptyState.hidden = total !== 0;
    grid.style.display = total === 0 ? "none" : "";
    loadMoreBtn.style.display = shown.length >= total ? "none" : "inline-flex";

    grid.innerHTML = shown.map((item, i) => cardHTML(item, i)).join("");
    observeCards();
    bindHoverVideos();
  }

  function bindHoverVideos() {
    grid.querySelectorAll("video[data-hover-play]").forEach(v => {
      const wrap = v.closest(".card-media-wrap");
      wrap.addEventListener("mouseenter", () => v.play().catch(() => {}));
      wrap.addEventListener("mouseleave", () => { v.pause(); v.currentTime = 0; });
    });
  }

  /* Reveal animation via IntersectionObserver */
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (en.isIntersecting) {
        en.target.classList.add("in-view");
        io.unobserve(en.target);
      }
    });
  }, { threshold: 0.1 });
  function observeCards() {
    grid.querySelectorAll(".card").forEach((c, i) => {
      c.style.transitionDelay = `${(i % state.perPage) * 40}ms`;
      io.observe(c);
    });
  }

  /* Card click -> open lightbox, favorite click */
  grid.addEventListener("click", e => {
    const favBtn = e.target.closest("[data-fav]");
    if (favBtn) {
      e.stopPropagation();
      toggleFavorite(favBtn.dataset.fav);
      favBtn.classList.toggle("active");
      favBtn.textContent = favBtn.classList.contains("active") ? "♥" : "♡";
      favBtn.setAttribute("aria-pressed", favBtn.classList.contains("active"));
      return;
    }
    const mediaWrap = e.target.closest(".card-media-wrap");
    if (mediaWrap) openLightbox(parseInt(mediaWrap.dataset.index, 10));
  });

  loadMoreBtn.addEventListener("click", () => { state.page++; renderGrid(); });

  /* ============================================================
     Lightbox
     ============================================================ */
  const lightbox = $("#lightbox");
  const lbMedia = $("#lightbox-media");
  const lbCounter = $("#lightbox-counter");
  const lbInfo = $("#lightbox-info");
  const lbFiltersPanel = $("#lightbox-filters");

  function openLightbox(index) {
    state.lightboxIndex = index;
    state.currentFilterFx = "none";
    document.body.style.overflow = "hidden";
    lightbox.hidden = false;
    renderLightbox();
  }
  function closeLightbox() {
    lightbox.hidden = true;
    document.body.style.overflow = "";
    lbMedia.innerHTML = "";
  }
  function step(delta) {
    const len = currentList.slice(0, state.page * state.perPage).length;
    state.lightboxIndex = (state.lightboxIndex + delta + len) % len;
    state.currentFilterFx = "none";
    renderLightbox();
  }
  function renderLightbox() {
    const shown = currentList.slice(0, state.page * state.perPage);
    const item = shown[state.lightboxIndex];
    if (!item) return;
    lbCounter.textContent = `${String(state.lightboxIndex + 1).padStart(2, "0")} / ${String(shown.length).padStart(2, "0")}`;

    const filterClass = state.currentFilterFx === "none" ? "" : `f-${state.currentFilterFx}`;
    lbMedia.innerHTML = item.type === "video"
      ? `<video src="${item.full}" controls autoplay playsinline class="${filterClass}"></video>`
      : `<img src="${item.full}" alt="${item.title}" class="${filterClass}">`;

    $("#lb-title").textContent = item.title;
    $("#lb-category").textContent = item.category;
    $("#lb-date").textContent = item.date;
    $("#lb-resolution").textContent = item.resolution;
    $("#lb-type").textContent = item.type === "video" ? "Motion piece" : "Photograph";
    $("#lb-desc").textContent = item.desc;

    const favBtn = $("#lb-favorite");
    const isFav = state.favorites.has(item.id);
    favBtn.textContent = isFav ? "♥" : "♡";
    favBtn.classList.toggle("active", isFav);

    lbFiltersPanel.querySelectorAll("button").forEach(b =>
      b.classList.toggle("active", b.dataset.filter === state.currentFilterFx));
    // hide filter option for videos (filters only apply to stills)
    lbFiltersPanel.style.opacity = item.type === "video" ? .4 : 1;
    lbFiltersPanel.style.pointerEvents = item.type === "video" ? "none" : "auto";
  }

  $("#lb-close").addEventListener("click", closeLightbox);
  $("#lightbox-backdrop").addEventListener("click", closeLightbox);
  $("#lb-prev").addEventListener("click", () => step(-1));
  $("#lb-next").addEventListener("click", () => step(1));

  $("#lb-favorite").addEventListener("click", () => {
    const shown = currentList.slice(0, state.page * state.perPage);
    const item = shown[state.lightboxIndex];
    toggleFavorite(item.id);
    renderLightbox();
    renderGrid(); // keep grid hearts in sync (re-render preserves scroll roughly)
  });

  $("#lb-info-toggle").addEventListener("click", () => {
    lbInfo.hidden = !lbInfo.hidden;
    $("#lb-info-toggle").classList.toggle("active", !lbInfo.hidden);
  });
  $("#lb-filter-toggle").addEventListener("click", () => {
    lbFiltersPanel.hidden = !lbFiltersPanel.hidden;
    $("#lb-filter-toggle").classList.toggle("active", !lbFiltersPanel.hidden);
  });
  lbFiltersPanel.addEventListener("click", e => {
    const btn = e.target.closest("button");
    if (!btn) return;
    state.currentFilterFx = btn.dataset.filter;
    renderLightbox();
    lbFiltersPanel.hidden = false;
  });

  $("#lb-download").addEventListener("click", () => {
    const shown = currentList.slice(0, state.page * state.perPage);
    const item = shown[state.lightboxIndex];
    const a = document.createElement("a");
    a.href = item.full; a.download = `${item.title.replace(/\s+/g, "-").toLowerCase()}`;
    a.target = "_blank"; a.rel = "noopener";
    document.body.appendChild(a); a.click(); a.remove();
    toast("Download started");
  });

  $("#lb-share").addEventListener("click", async () => {
    const shown = currentList.slice(0, state.page * state.perPage);
    const item = shown[state.lightboxIndex];
    const shareData = { title: item.title, text: `${item.title} — from the Aperture collection`, url: item.full };
    if (navigator.share) {
      try { await navigator.share(shareData); } catch { /* cancelled */ }
    } else {
      try { await navigator.clipboard.writeText(item.full); toast("Link copied to clipboard"); }
      catch { toast("Unable to copy link"); }
    }
  });

  $("#lb-fullscreen").addEventListener("click", () => {
    const shell = document.querySelector(".lightbox-shell");
    if (!document.fullscreenElement) shell.requestFullscreen?.();
    else document.exitFullscreen?.();
  });

  document.addEventListener("keydown", e => {
    if (lightbox.hidden) return;
    if (e.key === "Escape") closeLightbox();
    if (e.key === "ArrowLeft") step(-1);
    if (e.key === "ArrowRight") step(1);
  });

  // Swipe gestures
  let touchStartX = 0;
  const stageEl = document.querySelector(".lightbox-stage");
  stageEl.addEventListener("touchstart", e => touchStartX = e.touches[0].clientX, { passive: true });
  stageEl.addEventListener("touchend", e => {
    const dx = e.changedTouches[0].clientX - touchStartX;
    if (Math.abs(dx) > 50) step(dx > 0 ? -1 : 1);
  }, { passive: true });

  /* ============================================================
     Filmstrip ticker
     ============================================================ */
  function buildFilmstrip() {
    const track = $("#filmstrip-track");
    const photos = DATA.filter(d => d.type === "image").slice(0, 18);
    const loopSet = [...photos, ...photos]; // duplicate for seamless loop
    track.innerHTML = loopSet.map(p => `<img src="${p.thumb}" alt="" loading="lazy">`).join("");
  }

  /* ============================================================
     Theme toggle
     ============================================================ */
  const themeToggle = $("#theme-toggle");
  function applyTheme(mode) {
    document.documentElement.setAttribute("data-theme", mode);
    localStorage.setItem("aperture-theme", mode);
    $("#icon-sun").style.display = mode === "dark" ? "block" : "none";
    $("#icon-moon").style.display = mode === "light" ? "block" : "none";
  }
  themeToggle.addEventListener("click", () => {
    const current = document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";
    applyTheme(current === "light" ? "dark" : "light");
  });
  applyTheme(localStorage.getItem("aperture-theme") || "dark");

  /* ============================================================
     Scroll progress + back to top + hero reveal
     ============================================================ */
  const progressBar = $("#scroll-progress");
  const backToTop = $("#back-to-top");
  window.addEventListener("scroll", () => {
    const h = document.documentElement;
    const scrolled = (h.scrollTop) / (h.scrollHeight - h.clientHeight) * 100;
    progressBar.style.width = `${scrolled}%`;
    backToTop.classList.toggle("show", h.scrollTop > 600);
  });
  backToTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));

  document.querySelectorAll("[data-reveal]").forEach((el, i) => {
    setTimeout(() => el.classList.add("revealed"), 200 + i * 140);
  });

  /* ============================================================
     Stats count-up
     ============================================================ */
  function animateStats() {
    document.querySelectorAll(".stat-num[data-count]").forEach(el => {
      const target = parseInt(el.dataset.count, 10);
      let current = 0;
      const step = Math.max(1, Math.ceil(target / 40));
      const timer = setInterval(() => {
        current += step;
        if (current >= target) { current = target; clearInterval(timer); }
        el.textContent = current;
      }, 30);
    });
    $("#fav-stat").textContent = state.favorites.size;
  }
  const statsObserver = new IntersectionObserver(entries => {
    entries.forEach(en => { if (en.isIntersecting) { animateStats(); statsObserver.disconnect(); } });
  }, { threshold: 0.3 });
  statsObserver.observe($("#stats"));

  /* ============================================================
     Custom cursor
     ============================================================ */
  const cursorDot = $("#cursor-dot"), cursorRing = $("#cursor-ring");
  window.addEventListener("mousemove", e => {
    cursorDot.style.left = e.clientX + "px"; cursorDot.style.top = e.clientY + "px";
    cursorRing.style.left = e.clientX + "px"; cursorRing.style.top = e.clientY + "px";
  });
  document.addEventListener("mouseover", e => {
    cursorRing.classList.toggle("hover", !!e.target.closest("a, button, .card-media-wrap, input"));
  });

  /* ============================================================
     Loading screen
     ============================================================ */
  window.addEventListener("load", () => {
    setTimeout(() => $("#loading-screen").classList.add("hidden"), 500);
  });
  // Fallback in case load event already fired
  setTimeout(() => $("#loading-screen").classList.add("hidden"), 2500);

  /* ============================================================
     Init
     ============================================================ */
  renderFilters();
  renderGrid();
  buildFilmstrip();
})();

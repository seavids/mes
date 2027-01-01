
(() => {
  const cfg = window.SITE_CONFIG || {};
  const $ = id => document.getElementById(id);

  let videos = [];
  let activeCategory = "All";
  let searchTerm = "";
  let currentPage = 1;

  // =========================
  // BRAND AND ADS
  // =========================

  function applyBrand() {
    document.querySelectorAll("#brandName,#footerBrand")
      .forEach(el => el.textContent = cfg.name || "Blackvids");

    const mark = $("brandMark");
    if (mark) mark.textContent = cfg.logoText || "▷";

    const year = $("year");
    if (year) year.textContent = new Date().getFullYear();

    setAd("topAd", cfg.showTopAd, cfg.topAdImage, cfg.topAdUrl);
    setAd("bottomAd", cfg.showBottomAd, cfg.bottomAdImage, cfg.bottomAdUrl);
    setAd("watchAd", cfg.showWatchAd, cfg.watchAdImage, cfg.watchAdUrl);
  }

  function setAd(id, enabled, image, url) {
    const slot = $(id);
    if (!slot) return;

    slot.hidden = !enabled;

    const a = slot.querySelector("a");
    if (a) {
      a.href = url || "#";
      a.innerHTML = image
        ? `<img src="${escapeAttr(image)}" alt="Advertisement">`
        : "<span>Advertisement</span>";
    }
  }

  // =========================
  // SECURITY HELPERS
  // =========================

  function escapeHTML(s = "") {
    return String(s).replace(/[&<>"']/g, c => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[c]));
  }

  function escapeAttr(s = "") {
    return escapeHTML(s);
  }

  function getTags(video) {
    if (Array.isArray(video.tags)) return video.tags;

    if (typeof video.tags === "string") {
      return video.tags.split(",");
    }

    return [];
  }

  function getCategories() {
    return [
      "All",
      ...new Set(videos.map(v => v.category).filter(Boolean))
    ];
  }

  // =========================
  // LOAD VIDEOS
  // =========================

  async function loadVideos() {
    try {
      const response = await fetch("videos.json");

      if (!response.ok) {
        throw new Error("Could not load videos.json");
      }

      videos = await response.json();

      if (!Array.isArray(videos)) {
        videos = [];
      }
    } catch (error) {
      console.error(error);
      videos = [];
    }
  }

  // =========================
  // VIDEO CATEGORY
  // =========================

  function categories() {
    const nav = $("categoryNav");
    if (!nav) return;

    const unique = getCategories();

    nav.innerHTML = unique.map(category => `
      <button
        type="button"
        class="category-btn ${category === activeCategory ? "active" : ""}"
        data-category="${escapeAttr(category)}">
        ${escapeHTML(category)}
      </button>
    `).join("");

    nav.querySelectorAll("[data-category]").forEach(button => {
      button.addEventListener("click", () => {
        activeCategory = button.dataset.category;
        currentPage = 1;
        categories();
        renderGrid();
      });
    });
  }

  // =========================
  // FILTER VIDEOS
  // =========================

  function filtered() {
    return videos.filter(video => {
      const text = [
        video.title || "",
        video.description || "",
        getTags(video).join(" ")
      ].join(" ").toLowerCase();

      const matchesSearch = text.includes(searchTerm.toLowerCase());

      const matchesCategory =
        activeCategory === "All" ||
        video.category === activeCategory;

      return matchesSearch && matchesCategory;
    });
  }

  // =========================
  // VIDEO CARD
  // =========================

  function card(video) {
    return `
      <article class="video-card">
        <a class="video-link"
          href="watch.html?id=${encodeURIComponent(video.id)}">

          <div class="thumb">
            <img
              loading="lazy"
              src="${escapeAttr(video.thumbnail || "")}"
              alt="${escapeAttr(video.title || "Video thumbnail")}">
            <span class="play-icon">▶</span>
          </div>

          <div class="video-info">
            <h2 class="video-title">
              ${escapeHTML(video.title || "Untitled video")}
            </h2>
            <p class="video-desc">
              ${escapeHTML(video.description || "")}
            </p>
          </div>

        </a>
      </article>
    `;
  }

  // =========================
  // HOME VIDEO GRID
  // =========================

  function renderGrid() {
    const grid = $("videoGrid");
    if (!grid) return;

    const list = filtered();
    const perPage = Math.max(1, Number(cfg.videosPerPage) || 32);
    const pages = Math.max(1, Math.ceil(list.length / perPage));

    currentPage = Math.min(Math.max(1, currentPage), pages);

    grid.innerHTML = list
      .slice((currentPage - 1) * perPage, currentPage * perPage)
      .map(card)
      .join("");

    const empty = $("emptyState");
    if (empty) empty.hidden = list.length > 0;

    const prev = $("prevPage");
    if (prev) prev.disabled = currentPage <= 1;

    const next = $("nextPage");
    if (next) next.disabled = currentPage >= pages;

    const info = $("pageInfo");
    if (info) info.textContent = `Page ${currentPage} of ${pages}`;
  }

  // =========================
  // HEADER MENU
  // =========================

  function setupMenu(isWatchPage = false) {
    const menuToggle = $("menuToggle");
    const siteMenu = $("siteMenu");
    const menuCategories = $("menuCategories");

    if (!menuToggle || !siteMenu) return;

    function closeMenu() {
      siteMenu.hidden = true;
      menuToggle.setAttribute("aria-expanded", "false");
    }

    menuToggle.setAttribute("aria-expanded", "false");

    menuToggle.addEventListener("click", event => {
      event.stopPropagation();

      siteMenu.hidden = !siteMenu.hidden;

      menuToggle.setAttribute(
        "aria-expanded",
        String(!siteMenu.hidden)
      );
    });

    // Build category list from videos.json
    if (menuCategories) {
      menuCategories.innerHTML = getCategories().map(category => `
        <button
          type="button"
          class="site-menu-item"
          data-menu-category="${escapeAttr(category)}">
          ${escapeHTML(category)}
        </button>
      `).join("");

      menuCategories.querySelectorAll("[data-menu-category]")
        .forEach(button => {
          button.addEventListener("click", () => {
            const category = button.dataset.menuCategory;

            if (isWatchPage) {
              location.href =
                "index.html?category=" + encodeURIComponent(category);
              return;
            }

            activeCategory = category;
            searchTerm = "";
            currentPage = 1;

            const input = $("searchInput");
            if (input) input.value = "";

            categories();
            renderGrid();
            closeMenu();

            window.scrollTo({
              top: 0,
              behavior: "smooth"
            });
          });
        });
    }

    // Home menu action
    siteMenu.querySelector('[data-menu-action="home"]')
      ?.addEventListener("click", () => {
        if (isWatchPage) {
          location.href = "index.html";
          return;
        }

        activeCategory = "All";
        searchTerm = "";
        currentPage = 1;

        const input = $("searchInput");
        if (input) input.value = "";

        categories();
        renderGrid();
        closeMenu();
      });

    // Search menu action
    siteMenu.querySelector('[data-menu-action="search"]')
      ?.addEventListener("click", () => {
        closeMenu();
        $("focusSearch")?.click();
      });

    // Close menu outside
    document.addEventListener("click", event => {
      if (
        !siteMenu.hidden &&
        !siteMenu.contains(event.target) &&
        !menuToggle.contains(event.target)
      ) {
        closeMenu();
      }
    });

    document.addEventListener("keydown", event => {
      if (event.key === "Escape") closeMenu();
    });
  }

  // =========================
  // SEARCH TAGS
  // =========================

  function buildSearchTags() {
    const searchTags = $("searchTags");
    if (!searchTags) return;

    const tagCounts = new Map();

    videos.forEach(video => {
      getTags(video).forEach(value => {
        const tag = String(value).trim();

        if (tag) {
          tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1);
        }
      });
    });

    const popularTags = [...tagCounts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 18)
      .map(([tag]) => tag);

    searchTags.innerHTML = popularTags.length
      ? popularTags.map(tag => `
          <button type="button" data-tag="${escapeAttr(tag)}">
            ${escapeHTML(tag)}
          </button>
        `).join("")
      : `<span class="search-tags-empty">
          Tags will appear here when videos.json contains video tags.
        </span>`;

    searchTags.querySelectorAll("[data-tag]").forEach(button => {
      button.addEventListener("click", () => {
        const tag = button.dataset.tag;

        if ($("videoGrid")) {
          searchTerm = tag;
          activeCategory = "All";
          currentPage = 1;

          const input = $("searchInput");
          if (input) input.value = tag;

          categories();
          renderGrid();
          updateActiveTags();
          closeSearch();
        } else {
          location.href = "index.html?search=" + encodeURIComponent(tag);
        }
      });
    });
  }

  // =========================
  // SEARCH POPUP
  // =========================

  function setupSearch(isWatchPage = false) {
    const searchModal = $("searchModal");
    const searchInput = $("searchInput");
    const searchForm = $("popupSearchForm");
    const closeButton = $("closeSearch");

    if (!searchModal) return;

    function openSearch() {
      searchModal.hidden = false;

      requestAnimationFrame(() => {
        searchModal.classList.add("active");
        searchModal.setAttribute("aria-hidden", "false");
        searchInput?.focus();
      });

      document.body.style.overflow = "hidden";
    }

    function closeSearch() {
      searchModal.classList.remove("active");
      searchModal.setAttribute("aria-hidden", "true");
      document.body.style.overflow = "";

      window.setTimeout(() => {
        if (!searchModal.classList.contains("active")) {
          searchModal.hidden = true;
        }
      }, 260);
    }

    window.openBlackvidsSearch = openSearch;
    window.closeBlackvidsSearch = closeSearch;

    $("focusSearch")?.addEventListener("click", openSearch);
    closeButton?.addEventListener("click", closeSearch);

    searchModal.addEventListener("click", event => {
      if (event.target === searchModal) closeSearch();
    });

    if (!isWatchPage) {
      searchInput?.addEventListener("input", event => {
        searchTerm = event.target.value.trim();
        currentPage = 1;

        renderGrid();
        updateActiveTags();
      });
    }

    searchForm?.addEventListener("submit", event => {
      event.preventDefault();

      const query = searchInput?.value.trim() || "";

      if (isWatchPage) {
        if (query) {
          location.href = "index.html?search=" + encodeURIComponent(query);
        }
        return;
      }

      searchTerm = query;
      activeCategory = "All";
      currentPage = 1;

      categories();
      renderGrid();
      updateActiveTags();
      closeSearch();
    });

    document.addEventListener("keydown", event => {
      if (event.key === "Escape" && searchModal.classList.contains("active")) {
        closeSearch();
      }
    });

    buildSearchTags();
  }

  function updateActiveTags() {
    $("searchTags")?.querySelectorAll("[data-tag]").forEach(button => {
      button.classList.toggle(
        "active",
        button.dataset.tag.toLowerCase() === searchTerm.toLowerCase()
      );
    });
  }

  // =========================
  // HOME PAGE
  // =========================

  async function initHome() {
    applyBrand();
    await loadVideos();

    // Read search and category from URL
    const params = new URLSearchParams(location.search);

    searchTerm = params.get("search") || "";

    const requestedCategory = params.get("category");

    if (getCategories().includes(requestedCategory)) {
      activeCategory = requestedCategory;
    }

    const searchInput = $("searchInput");
    if (searchInput) searchInput.value = searchTerm;

    categories();
    renderGrid();

    // Pagination
    $("prevPage")?.addEventListener("click", () => {
      currentPage--;
      renderGrid();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    $("nextPage")?.addEventListener("click", () => {
      currentPage++;
      renderGrid();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    setupMenu(false);
    setupSearch(false);
    updateActiveTags();
  }

  // =========================
  // WATCH PAGE
  // =========================

  async function initWatchPage() {
    applyBrand();
    await loadVideos();

    // Header search and hamburger menu
    setupMenu(true);
    setupSearch(true);

    const id = new URLSearchParams(location.search).get("id");
    const videoData = videos.find(video => String(video.id) === String(id));

    const frame = $("playerFrame");

    if (!videoData) {
      if (frame) {
        frame.innerHTML = `
          <div class="player-placeholder">
            Video not found.
            <a href="index.html">Browse videos</a>
          </div>
        `;
      }

      const title = $("watchTitle");
      if (title) title.textContent = "Video not found";

      return;
    }

    const v = videoData;

    document.title = `${v.title || "Video"} — ${cfg.name || "Blackvids"}`;

    if ($("watchTitle")) {
      $("watchTitle").textContent = v.title || "Untitled video";
    }

    if ($("watchDescription")) {
      $("watchDescription").textContent = v.description || "";
    }

    if ($("watchCategory")) {
      $("watchCategory").textContent = (v.category || "VIDEO").toUpperCase();
    }

    // =========================
    // EMBED PLAYER
    // =========================

    if (v.type === "embed") {
      const iframe = document.createElement("iframe");

      iframe.src = v.src;
      iframe.title = v.title || "Video player";
      iframe.allow = "autoplay; fullscreen; picture-in-picture";
      iframe.allowFullscreen = true;

      frame.replaceChildren(iframe);

    } else {

      // =========================
      // CUSTOM VIDEO PLAYER
      // =========================

      const video = document.createElement("video");

      video.playsInline = true;
      video.preload = "metadata";
      video.poster = v.thumbnail || "";
      video.autoplay = false;
      video.muted = false;
      video.volume = 1;
      video.setAttribute("webkit-playsinline", "");

      const source = document.createElement("source");
      source.src = v.src;
      source.type = "video/mp4";

      video.appendChild(source);

      const controls = document.createElement("div");
      controls.className = "custom-controls";

      controls.innerHTML = `
        <input
          class="player-progress"
          type="range"
          min="0"
          max="1000"
          value="0"
          step="1"
          aria-label="Seek video">

        <div class="control-row">
          <div class="control-group">
            <span class="player-time">0:00 / 0:00</span>
          </div>

          <div class="control-group">
            <button
              class="player-control mute-toggle"
              type="button"
              aria-label="Unmute"
              title="Unmute">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M3 9v6h4l5 4V5L7 9H3Z"
                  fill="none" stroke="currentColor"
                  stroke-width="1.8" stroke-linejoin="round"/>
                <path d="M16 9.5a4 4 0 0 1 0 5M18.5 7a7.5 7.5 0 0 1 0 10"
                  fill="none" stroke="currentColor"
                  stroke-width="1.8" stroke-linecap="round"/>
              </svg>
            </button>

            <input
              class="player-volume"
              type="range"
              min="0"
              max="1"
              value="1"
              step="0.05"
              aria-label="Volume">

            <button
              class="player-control fullscreen-toggle"
              type="button"
              aria-label="Fullscreen"
              title="Fullscreen">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M8 3H3v5M16 3h5v5M3 16v5h5M21 16v5h-5"
                  fill="none" stroke="currentColor"
                  stroke-width="1.8" stroke-linecap="round"
                  stroke-linejoin="round"/>
              </svg>
            </button>
          </div>
        </div>
      `;

      const centerPlay = document.createElement("button");

      centerPlay.className = "center-play-overlay";
      centerPlay.type = "button";
      centerPlay.setAttribute("aria-label", "Play video");
      centerPlay.title = "Play";

      centerPlay.innerHTML = `
        <svg viewBox="0 0 80 80" aria-hidden="true">
          <circle cx="40" cy="40" r="37" fill="#fff"/>
          <path d="M33 23 57 40 33 57Z" fill="#111"/>
        </svg>
      `;

      frame.replaceChildren(video, controls, centerPlay);

      const muteBtn = controls.querySelector(".mute-toggle");
      const fullBtn = controls.querySelector(".fullscreen-toggle");
      const progress = controls.querySelector(".player-progress");
      const volume = controls.querySelector(".player-volume");
      const time = controls.querySelector(".player-time");

      const fmt = n => {
        if (!Number.isFinite(n)) return "0:00";

        return `${Math.floor(n / 60)}:${String(
          Math.floor(n % 60)
        ).padStart(2, "0")}`;
      };

      const updateMute = () => {
        const muted = video.muted || video.volume === 0;

        muteBtn.innerHTML = muted
          ? `
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M3 9v6h4l5 4V5L7 9H3Z"
                fill="none" stroke="currentColor"
                stroke-width="1.8" stroke-linejoin="round"/>
              <path d="m16 9 5 6m0-6-5 6"
                fill="none" stroke="currentColor"
                stroke-width="1.8" stroke-linecap="round"/>
            </svg>
          `
          : `
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M3 9v6h4l5 4V5L7 9H3Z"
                fill="none" stroke="currentColor"
                stroke-width="1.8" stroke-linejoin="round"/>
              <path d="M16 9.5a4 4 0 0 1 0 5M18.5 7a7.5 7.5 0 0 1 0 10"
                fill="none" stroke="currentColor"
                stroke-width="1.8" stroke-linecap="round"/>
            </svg>
          `;

        muteBtn.title = muted ? "Unmute" : "Mute";
        muteBtn.setAttribute("aria-label", muteBtn.title);
      };

      const startPlayback = () => video.play().catch(() => {});

      centerPlay.addEventListener("click", startPlayback);

      const updateCenterPlay = () => {
        centerPlay.hidden = !video.paused;
      };

      video.addEventListener("play", updateCenterPlay);
      video.addEventListener("pause", updateCenterPlay);
      video.addEventListener("ended", updateCenterPlay);

      muteBtn.addEventListener("click", () => {
        video.muted = !video.muted;

        if (!video.muted && video.volume === 0) {
          video.volume = 0.7;
          volume.value = "0.7";
        }

        updateMute();
      });

      volume.addEventListener("input", () => {
        video.volume = Number(volume.value);
        video.muted = video.volume === 0;
        updateMute();
      });

      video.addEventListener("volumechange", updateMute);

      video.addEventListener("loadedmetadata", () => {
        time.textContent = `0:00 / ${fmt(video.duration)}`;
      });

      video.addEventListener("timeupdate", () => {
        if (Number.isFinite(video.duration) && video.duration > 0) {
          progress.value = String(
            video.currentTime / video.duration * 1000
          );
        }

        time.textContent =
          `${fmt(video.currentTime)} / ${fmt(video.duration)}`;
      });

      progress.addEventListener("input", () => {
        if (Number.isFinite(video.duration) && video.duration > 0) {
          video.currentTime =
            Number(progress.value) / 1000 * video.duration;
        }
      });

      fullBtn.addEventListener("click", () => {
        if (document.fullscreenElement) {
          document.exitFullscreen?.();
        } else {
          frame.requestFullscreen?.();
        }
      });

      updateMute();
    }

    // =========================
    // MORE VIDEOS
    // 12 RANDOM VIDEOS
    // =========================

    const relatedVideos = videos.filter(
      video => String(video.id) !== String(v.id)
    );

    // Fisher-Yates shuffle
    for (let i = relatedVideos.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));

      [relatedVideos[i], relatedVideos[j]] =
        [relatedVideos[j], relatedVideos[i]];
    }

    // Show up to 12 random videos
    const randomVideos = relatedVideos.slice(0, 12);

    const relatedGrid = $("relatedGrid");

    if (relatedGrid) {
      relatedGrid.innerHTML = randomVideos.map(card).join("");
    }
  }

  // =========================
  // START APPLICATION
  // =========================

  window.initWatchPage = initWatchPage;

  if ($("videoGrid")) {
    initHome();
  }

})();

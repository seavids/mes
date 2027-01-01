(() => {
  const cfg = window.SITE_CONFIG || {};
  const $ = (id) => document.getElementById(id);
  let videos = [], activeCategory = "All", searchTerm = "", currentPage = 1;

  function applyBrand(){
    document.querySelectorAll("#brandName,#footerBrand").forEach(el => el.textContent = cfg.name || "YOUR BRAND");
    const mark = $("brandMark"); if(mark) mark.textContent = cfg.logoText || "▷";
    const year = $("year"); if(year) year.textContent = new Date().getFullYear();
    setAd("topAd", cfg.showTopAd, cfg.topAdImage, cfg.topAdUrl);
    setAd("bottomAd", cfg.showBottomAd, cfg.bottomAdImage, cfg.bottomAdUrl);
    setAd("watchAd", cfg.showWatchAd, cfg.watchAdImage, cfg.watchAdUrl);
  }
  function setAd(id, enabled, image, url){
    const slot = $(id); if(!slot) return;
    slot.hidden = !enabled;
    const a = slot.querySelector("a");
    if(a){ a.href = url || "#"; a.innerHTML = image ? `<img src="${escapeAttr(image)}" alt="Advertisement">` : "<span>Advertisement</span>"; }
  }
  function escapeHTML(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
  function escapeAttr(s=""){return escapeHTML(s);}
  async function loadVideos(){
    try { const r = await fetch("videos.json"); if(!r.ok) throw new Error("Could not load videos.json"); videos = await r.json(); }
    catch(e){ console.error(e); videos=[]; }
  }
  function categories(){
    const nav=$("categoryNav"); if(!nav) return;
    const cats=["All",...new Set(videos.map(v=>v.category).filter(Boolean))];
    const unique=[...new Set(cats)];
    nav.innerHTML=unique.map(c=>`<button class="category-btn ${c===activeCategory?"active":""}" data-category="${escapeAttr(c)}">${escapeHTML(c)}</button>`).join("");
    nav.querySelectorAll("button").forEach(b=>b.addEventListener("click",()=>{activeCategory=b.dataset.category;currentPage=1;categories();renderGrid();}));
  }
  function filtered(){
    return videos.filter(v=>{
      const text=`${v.title||""} ${v.description||""} ${(v.tags||[]).join(" ")}`.toLowerCase();
      const matchesSearch=text.includes(searchTerm.toLowerCase());
      let matchesCat=activeCategory==="All" || v.category===activeCategory;
      return matchesSearch && matchesCat;
    });
  }
  function card(v){
    return `<article class="video-card"><a class="video-link" href="watch.html?id=${encodeURIComponent(v.id)}"><div class="thumb"><img loading="lazy" src="${escapeAttr(v.thumbnail||"")}" alt="${escapeAttr(v.title||"Video thumbnail")}"><span class="play-icon">▶</span></div><div class="video-info"><h2 class="video-title">${escapeHTML(v.title||"Untitled video")}</h2><p class="video-desc">${escapeHTML(v.description||"Video thumbnail")}</p></div></a></article>`;
  }
  function renderGrid(){
    const grid=$("videoGrid"); if(!grid)return;
    const list=filtered(), perPage=Math.max(1,Number(cfg.videosPerPage)||32), pages=Math.max(1,Math.ceil(list.length/perPage));
    currentPage=Math.min(currentPage,pages);
    grid.innerHTML=list.slice((currentPage-1)*perPage,currentPage*perPage).map(card).join("");
    $("emptyState").hidden=list.length>0;
    $("prevPage").disabled=currentPage<=1; $("nextPage").disabled=currentPage>=pages;
    $("pageInfo").textContent=`Page ${currentPage} of ${pages}`;
  }
  async function initHome(){
    applyBrand(); await loadVideos(); categories(); renderGrid();
    const searchInput = $("searchInput");
    const searchModal = $("searchModal");
    const closeSearchBtn = $("closeSearch");
    const searchForm = $("popupSearchForm");
    const searchTags = $("searchTags");

    const openSearch = () => {
      if (!searchModal) return;
      closeMenu();
      searchModal.hidden = false;
      requestAnimationFrame(() => {
        searchModal.classList.add("active");
        searchModal.setAttribute("aria-hidden", "false");
        searchInput?.focus();
      });
      document.body.style.overflow = "hidden";
    };

    const closeSearch = () => {
      if (!searchModal) return;
      searchModal.classList.remove("active");
      searchModal.setAttribute("aria-hidden", "true");
      document.body.style.overflow = "";
      window.setTimeout(() => {
        if (!searchModal.classList.contains("active")) searchModal.hidden = true;
      }, 260);
    };

    searchInput?.addEventListener("input", e => {
      searchTerm = e.target.value.trim();
      currentPage = 1;
      renderGrid();
      searchTags?.querySelectorAll("button").forEach(btn => {
        btn.classList.toggle("active", btn.dataset.tag.toLowerCase() === searchTerm.toLowerCase());
      });
    });

    // Build tag suggestions from the actual tags in videos.json.
    if (searchTags) {
      const tagCounts = new Map();
      videos.forEach(video => {
        const list = Array.isArray(video.tags) ? video.tags : (typeof video.tags === "string" ? video.tags.split(",") : []);
        list.forEach(value => {
          const tag = String(value).trim();
          if (tag) tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1);
        });
      });
      const popularTags = [...tagCounts.entries()]
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
        .slice(0, 18)
        .map(([tag]) => tag);

      searchTags.innerHTML = popularTags.length
        ? popularTags.map(tag => `<button type="button" data-tag="${escapeAttr(tag)}">${escapeHTML(tag)}</button>`).join("")
        : `<span class="search-tags-empty">Tags will appear here when videos.json contains video tags.</span>`;

      searchTags.querySelectorAll("[data-tag]").forEach(btn => {
        btn.addEventListener("click", () => {
          searchInput.value = btn.dataset.tag;
          searchTerm = btn.dataset.tag;
          activeCategory = "All";
          currentPage = 1;
          categories();
          searchTags.querySelectorAll("button").forEach(item => item.classList.toggle("active", item === btn));
          renderGrid();
          closeSearch();
        });
      });
    }

    openBtnSearch();
    function openBtnSearch() {
      $("focusSearch")?.addEventListener("click", openSearch);
      closeSearchBtn?.addEventListener("click", closeSearch);
      searchModal?.addEventListener("click", e => {
        if (e.target === searchModal) closeSearch();
      });
      searchForm?.addEventListener("submit", e => {
        e.preventDefault();
        searchTerm = searchInput?.value.trim() || "";
        currentPage = 1;
        renderGrid();
        closeSearch();
      });
      document.addEventListener("keydown", e => {
        if (e.key === "Escape" && searchModal?.classList.contains("active")) closeSearch();
      });
    }
    $("prevPage")?.addEventListener("click",()=>{currentPage--;renderGrid();window.scrollTo({top:0,behavior:"smooth"});});
    $("nextPage")?.addEventListener("click",()=>{currentPage++;renderGrid();window.scrollTo({top:0,behavior:"smooth"});});
    const menuToggle = $("menuToggle");
    const siteMenu = $("siteMenu");
    const menuCategories = $("menuCategories");
    const closeMenu = () => {
      if (!siteMenu || !menuToggle) return;
      siteMenu.hidden = true;
      menuToggle.setAttribute("aria-expanded", "false");
    };
    if (menuCategories) {
      const menuCats = ["All", ...new Set(videos.map(v => v.category).filter(Boolean))];
      menuCategories.innerHTML = menuCats.map(c =>
        `<button type="button" class="site-menu-item" data-menu-category="${escapeAttr(c)}">${escapeHTML(c)}</button>`
      ).join("");
      menuCategories.querySelectorAll("[data-menu-category]").forEach(btn => btn.addEventListener("click", () => {
        activeCategory = btn.dataset.menuCategory;
        currentPage = 1;
        categories();
        renderGrid();
        closeMenu();
        document.querySelector(".category-row")?.scrollIntoView({behavior:"smooth", block:"center"});
      }));
    }
    menuToggle?.setAttribute("aria-expanded", "false");
    menuToggle?.addEventListener("click", () => {
      if (!siteMenu) return;
      siteMenu.hidden = !siteMenu.hidden;
      menuToggle.setAttribute("aria-expanded", String(!siteMenu.hidden));
    });
    siteMenu?.querySelector('[data-menu-action="home"]')?.addEventListener("click", () => {
      activeCategory = "All"; currentPage = 1; categories(); renderGrid(); closeMenu();
      window.scrollTo({top:0, behavior:"smooth"});
    });
    siteMenu?.querySelector('[data-menu-action="search"]')?.addEventListener("click", () => {
      closeMenu();
      openSearch();
    });
    document.addEventListener("click", e => {
      if (siteMenu && !siteMenu.hidden && !siteMenu.contains(e.target) && !menuToggle?.contains(e.target)) closeMenu();
    });
    document.addEventListener("keydown", e => { if (e.key === "Escape") closeMenu(); });
  }
  async function initWatchPage(){
    applyBrand(); await loadVideos();
    const id=new URLSearchParams(location.search).get("id");
    const v=videos.find(x=>x.id===id);
    const frame=$("playerFrame");
    if(!v){frame.innerHTML='<div class="player-placeholder">Video not found. <a href="index.html">Browse videos</a></div>'; $("watchTitle").textContent="Video not found"; return;}
    document.title=`${v.title} — ${cfg.name||"Your Brand"}`;
    $("watchTitle").textContent=v.title||"Untitled video";
    $("watchDescription").textContent=v.description||"";
    $("watchCategory").textContent=(v.category||"VIDEO").toUpperCase();
    if(v.type==="embed"){
      // Embed providers manage their own player controls.
      const iframe=document.createElement("iframe"); iframe.src=v.src; iframe.title=v.title||"Video player"; iframe.allow="autoplay; fullscreen; picture-in-picture"; iframe.allowFullscreen=true; frame.replaceChildren(iframe);
    } else {
      const video=document.createElement("video");
      video.playsInline=true; video.preload="metadata"; video.poster=v.thumbnail||"";
      video.autoplay=false; video.muted=false; video.volume=1; video.setAttribute("webkit-playsinline","");
      const source=document.createElement("source"); source.src=v.src; source.type="video/mp4"; video.appendChild(source);
      const controls=document.createElement("div"); controls.className="custom-controls";
      controls.innerHTML=`<input class="player-progress" type="range" min="0" max="1000" value="0" step="1" aria-label="Seek video"><div class="control-row"><div class="control-group"><span class="player-time">0:00 / 0:00</span></div><div class="control-group"><button class="player-control mute-toggle" type="button" aria-label="Unmute" title="Unmute"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l5 4V5L7 9H3Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M16 9.5a4 4 0 0 1 0 5M18.5 7a7.5 7.5 0 0 1 0 10" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button><input class="player-volume" type="range" min="0" max="1" value="1" step="0.05" aria-label="Volume"><button class="player-control fullscreen-toggle" type="button" aria-label="Fullscreen" title="Fullscreen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3H3v5M16 3h5v5M3 16v5h5M21 16v5h-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div></div>`;
      const centerPlay=document.createElement("button");
      centerPlay.className="center-play-overlay";
      centerPlay.type="button";
      centerPlay.setAttribute("aria-label","Play video");
      centerPlay.title="Play";
      centerPlay.innerHTML='<svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="37" fill="#fff"/><path d="M33 23 57 40 33 57Z" fill="#111"/></svg>';
      frame.replaceChildren(video,controls,centerPlay);
      const muteBtn=controls.querySelector(".mute-toggle"), fullBtn=controls.querySelector(".fullscreen-toggle");
      const progress=controls.querySelector(".player-progress"), volume=controls.querySelector(".player-volume"), time=controls.querySelector(".player-time");
      const fmt=(n)=>{if(!Number.isFinite(n))return "0:00";return `${Math.floor(n/60)}:${String(Math.floor(n%60)).padStart(2,"0")}`;};
      const updateMute=()=>{muteBtn.innerHTML=(video.muted||video.volume===0)?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l5 4V5L7 9H3Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="m16 9 5 6m0-6-5 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>':'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l5 4V5L7 9H3Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M16 9.5a4 4 0 0 1 0 5M18.5 7a7.5 7.5 0 0 1 0 10" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';muteBtn.title=(video.muted||video.volume===0)?"Unmute":"Mute";muteBtn.setAttribute("aria-label",muteBtn.title);};
      const startPlayback=()=>video.play().catch(()=>{});
      centerPlay.addEventListener("click",startPlayback);
      const updateCenterPlay=()=>{centerPlay.hidden=!video.paused;};
      video.addEventListener("play",updateCenterPlay);
      video.addEventListener("pause",updateCenterPlay);
      video.addEventListener("ended",updateCenterPlay);
      muteBtn.addEventListener("click",()=>{video.muted=!video.muted;if(!video.muted&&video.volume===0){video.volume=.7;volume.value=".7";}updateMute();});
      volume.addEventListener("input",()=>{video.volume=Number(volume.value);video.muted=video.volume===0;updateMute();}); video.addEventListener("volumechange",updateMute);
      video.addEventListener("loadedmetadata",()=>{time.textContent=`0:00 / ${fmt(video.duration)}`;});
      video.addEventListener("timeupdate",()=>{if(Number.isFinite(video.duration)&&video.duration>0)progress.value=String(video.currentTime/video.duration*1000);time.textContent=`${fmt(video.currentTime)} / ${fmt(video.duration)}`;});
      progress.addEventListener("input",()=>{if(Number.isFinite(video.duration)&&video.duration>0)video.currentTime=Number(progress.value)/1000*video.duration;});
      fullBtn.addEventListener("click",()=>{if(document.fullscreenElement)document.exitFullscreen?.();else frame.requestFullscreen?.();});
      updateMute();
    }
    // MORE VIDEOS - 12 RANDOM VIDEOS
const relatedVideos = videos.filter(video => video.id !== v.id);

// Shuffle videos using the Fisher-Yates algorithm
for (let i = relatedVideos.length - 1; i > 0; i--) {
  const j = Math.floor(Math.random() * (i + 1));
  [relatedVideos[i], relatedVideos[j]] = [relatedVideos[j], relatedVideos[i]];
}

// Display up to 12 random videos
const randomVideos = relatedVideos.slice(0, 12);
$("relatedGrid").innerHTML = randomVideos.map(card).join("");
  }
  window.initWatchPage=initWatchPage;
  if(document.getElementById("videoGrid")) initHome();
})();

/* =========================================================
   My Atelier — App Shell, Router, Currently Into,
   Quick Capture, Backups & PWA Install Support
   ========================================================= */

(function () {
  const S = window.AtelierStore;
  const Core = window.AtelierCoreViews;
  const Mod = window.AtelierModuleViews;
  const Discover = window.AtelierDiscoverView;
  const Search = window.AtelierSearchView;
  const Ttrpg = window.AtelierTtrpgView;
  const Worldcraft = window.AtelierWorldcraftView;
  const esc = S.escapeHTML;

  const PALETTES = [
    { id: 'sketchbook', label: '🎨 Sketchbook' },
    { id: 'matcha',     label: '🍵 Matcha' },
    { id: 'arcade',     label: '🕹 Arcade' },
    { id: 'coffee',     label: '☕ Coffee' }
  ];

  let playTab = S.getNavPref('playTab', 'ttrpg');     // 'ttrpg' | 'world' | 'geo' | 'wheel'
  let studioTab = S.getNavPref('studioTab', 'studio'); // 'studio' | 'vault' | 'zine' | 'film'
  let curCompact = Boolean(S.getNavPref('curCompact', false));
  let curHistoryOpen = false;
  let qcPhotoDataUrl = '';

  function renderPlayHub(container) {
    container.innerHTML = `
      <div class="home-tabs">
        <button class="home-tab ${playTab === 'ttrpg' ? 'active' : ''}" data-play-tab="ttrpg">🎲 Solo TTRPG</button>
        <button class="home-tab ${playTab === 'world' ? 'active' : ''}" data-play-tab="world">🗺️ Fantasy World</button>
        <button class="home-tab ${playTab === 'geo' ? 'active' : ''}" data-play-tab="geo">🧩 Mini-Games</button>
        <button class="home-tab ${playTab === 'wheel' ? 'active' : ''}" data-play-tab="wheel">🎡 Wheel &amp; Bucket List</button>
      </div>
      <div id="play-hub-host" class="stack"></div>
    `;
    container.querySelectorAll('[data-play-tab]').forEach((b) => {
      b.addEventListener('click', () => { playTab = b.dataset.playTab; S.saveNavPref('playTab', playTab); renderPlayHub(container); });
    });
    const host = container.querySelector('#play-hub-host');
    if (playTab === 'ttrpg') Ttrpg.renderTtrpg(host);
    else if (playTab === 'world') Worldcraft.renderWorldHub(host);
    else if (playTab === 'geo') Worldcraft.renderSingleTab(host, 'geo');
    else Core.renderRoutine(host);
  }

  function renderStudioHub(container) {
    container.innerHTML = `
      <div class="home-tabs">
        <button class="home-tab ${studioTab === 'studio' ? 'active' : ''}" data-studio-tab="studio">🖌️ Creative Studio</button>
        <button class="home-tab ${studioTab === 'vault' ? 'active' : ''}" data-studio-tab="vault">📚 Books, Film &amp; Games</button>
        <button class="home-tab ${studioTab === 'zine' ? 'active' : ''}" data-studio-tab="zine">🍜 Food &amp; Brew Zine</button>
        <button class="home-tab ${studioTab === 'film' ? 'active' : ''}" data-studio-tab="film">🎬 Filmography</button>
      </div>
      <div id="studio-hub-host" class="stack"></div>
    `;
    container.querySelectorAll('[data-studio-tab]').forEach((b) => {
      b.addEventListener('click', () => { studioTab = b.dataset.studioTab; S.saveNavPref('studioTab', studioTab); renderStudioHub(container); });
    });
    const host = container.querySelector('#studio-hub-host');
    if (studioTab === 'studio') Mod.renderStudio(host);
    else if (studioTab === 'vault') Mod.renderVault(host);
    else if (studioTab === 'zine') Worldcraft.renderSingleTab(host, 'zine');
    else Worldcraft.renderSingleTab(host, 'film');
  }

  const VIEW_META = {
    dashboard: {
      title: () => S.timeGreeting(),
      sub: () => S.prettyDate(),
      render: Core.renderDashboard
    },
    search:  { title: 'Search',          sub: 'Guides, casts, wikis & books',    render: Search.renderSearchPage },
    play:    { title: 'Play & TTRPG',    sub: 'Solo RPG, worlds & mini-games',   render: renderPlayHub },
    body:    { title: 'Sports',          sub: 'News, teams, tactics & sim',      render: Mod.renderBody },
    studio:  { title: 'Studio & Media',  sub: 'Projects, library & field zine',  render: renderStudioHub }
  };

  let currentView = S.getNavPref('view', 'dashboard');
  if (!VIEW_META[currentView]) currentView = 'dashboard';
  let currentQcTab = 'spark';
  let deferredPwaPrompt = null;

  const els = {
    sidebar: document.getElementById('sidebar'),
    overlay: document.getElementById('sidebar-overlay'),
    profile: document.getElementById('sidebar-profile'),
    navList: document.getElementById('nav-list'),
    pageTitle: document.getElementById('page-title'),
    pageSub: document.getElementById('page-subtitle'),
    appView: document.getElementById('app-view'),
    modalBackdrop: document.getElementById('modal-backdrop'),
    qcTabs: document.getElementById('qc-tabs'),
    qcForm: document.getElementById('qc-form'),
    toastContainer: document.getElementById('toast-container'),
    installBtn: document.getElementById('btn-install-pwa')
  };

  function toast(message) {
    const div = document.createElement('div');
    div.className = 'toast';
    div.textContent = message;
    els.toastContainer.appendChild(div);
    setTimeout(() => {
      div.style.opacity = '0';
      div.style.transform = 'translateY(8px)';
      div.style.transition = 'all 0.2s ease';
      setTimeout(() => div.remove(), 220);
    }, 3000);
  }

  /* -------------------------------------------------------
     Sidebar "Currently Into" Personal Pinboard (v2)
     ------------------------------------------------------- */
  const CURRENTLY_SLOTS = [
    { key: 'listening', icon: '♫',  label: 'Listening to',    placeholder: 'Listening to...',    notePh: 'album, vibe, on repeat...' },
    { key: 'watching',  icon: '🎬', label: 'Watching lately', placeholder: 'Watching lately...', notePh: 'Ep 4, S2, halfway...' },
    { key: 'reading',   icon: '📖', label: 'Reading',         placeholder: 'Reading...',         notePh: 'Ch. 6, p. 120...' },
    { key: 'playing',   icon: '🎮', label: 'Playing',         placeholder: 'Playing...',         notePh: 'Act 2, 18 hrs...' },
    { key: 'obsessed',  icon: '✨', label: 'Into / Craving',  placeholder: 'Into / craving...',  notePh: 'quick note...' }
  ];

  function renderSidebarProfile() {
    const st = S.getState();
    const cur = Object.assign({ listening: '', watching: '', reading: '', playing: '', obsessed: '' }, st.currentlyInto || {});
    const meta = Object.assign({ listening: '', watching: '', reading: '', playing: '', obsessed: '' }, st.currentlyMeta || {});
    const history = Array.isArray(st.currentlyHistory) ? st.currentlyHistory : [];
    // Avoid overwriting while user is actively typing inside one of the text inputs (never block button clicks!)
    const activeEl = document.activeElement;
    if (activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA') && els.profile.contains(activeEl)) return;

    const filledCount = CURRENTLY_SLOTS.filter((sl) => (cur[sl.key] || '').trim()).length;
    const isCompact = curCompact && filledCount > 0;
    const visibleSlots = isCompact
      ? CURRENTLY_SLOTS.filter((sl) => (cur[sl.key] || '').trim())
      : CURRENTLY_SLOTS;

    const slotIcon = (k) => (CURRENTLY_SLOTS.find((x) => x.key === k)?.icon || '📌');

    els.profile.innerHTML = `
      <div class="currently-header">
        <div class="currently-title">📌 Currently Into</div>
        <div class="currently-tools">
          ${filledCount > 0 ? `<button type="button" class="currently-tool-btn" id="btn-cur-tune" title="Refresh Today’s Picks using what you’re currently into">✨</button>` : ''}
          ${history.length > 0 ? `<button type="button" class="currently-tool-btn ${curHistoryOpen ? 'active' : ''}" id="btn-cur-history" title="Recently Into (${history.length})">↺</button>` : ''}
          ${filledCount > 0 ? `<button type="button" class="currently-tool-btn ${!isCompact ? 'active' : ''}" id="btn-cur-compact" title="${isCompact ? 'Show all 5 slots' : 'Compact view (hide empty slots)'}">${isCompact ? '✎' : '−'}</button>` : ''}
        </div>
      </div>

      <div class="currently-list">
        ${visibleSlots.map((sl) => {
          const val = (cur[sl.key] || '').trim();
          const note = (meta[sl.key] || '').trim();
          const isFilled = Boolean(val);
          return `
            <div class="currently-row ${isFilled ? 'is-filled' : ''}">
              <div class="currently-main">
                <span class="currently-icon" title="${sl.label}">${sl.icon}</span>
                <input class="currently-input" data-cur-key="${sl.key}" value="${esc(val)}" placeholder="${sl.placeholder}" aria-label="${sl.label}" />
                ${isFilled ? `
                  <div class="currently-row-acts">
                    <button type="button" class="cur-act-btn" data-cur-search="${sl.key}" title="Look up in Search">🔍</button>
                    <button type="button" class="cur-act-btn cur-act-done" data-cur-done="${sl.key}" title="${sl.key === 'listening' || sl.key === 'obsessed' ? 'Archive to Recent History' : 'Mark Completed, save to Library & rate'}">✓</button>
                    <button type="button" class="cur-act-btn cur-act-clear" data-cur-clear="${sl.key}" title="Clear slot">✕</button>
                  </div>
                ` : ''}
              </div>
              ${isFilled ? `
                <input class="currently-meta-input" data-cur-meta="${sl.key}" value="${esc(note)}" placeholder="${sl.notePh}" aria-label="${sl.label} progress or note" />
              ` : ''}
            </div>
          `;
        }).join('')}
      </div>

      ${isCompact && filledCount < CURRENTLY_SLOTS.length ? `
        <button type="button" class="currently-expand-link" id="btn-cur-expand">+ Pin another (${CURRENTLY_SLOTS.length - filledCount} empty)</button>
      ` : ''}

      ${curHistoryOpen && history.length > 0 ? `
        <div class="currently-history">
          <div class="currently-history-head">
            <span>Recently Into</span>
            <button type="button" class="cur-act-btn" id="btn-cur-hist-close" title="Close">✕</button>
          </div>
          ${history.slice(0, 6).map((h) => `
            <div class="currently-history-row">
              <span class="currently-hist-text" title="${esc(h.value)}${h.note ? ' · ' + esc(h.note) : ''}">${slotIcon(h.slot)} ${esc(h.value)}${h.note ? ` <em class="text-muted">(${esc(h.note)})</em>` : ''}</span>
              <div class="currently-row-acts" style="opacity:1;">
                <button type="button" class="cur-act-btn" data-cur-repin="${esc(h.id)}" title="Re-pin to Currently Into">↩</button>
                <button type="button" class="cur-act-btn cur-act-clear" data-cur-hdel="${esc(h.id)}" title="Remove">✕</button>
              </div>
            </div>
          `).join('')}
        </div>
      ` : ''}
    `;

    els.profile.querySelector('#btn-cur-compact')?.addEventListener('click', () => {
      curCompact = !curCompact;
      S.saveNavPref('curCompact', curCompact);
      renderSidebarProfile();
    });
    els.profile.querySelector('#btn-cur-expand')?.addEventListener('click', () => {
      curCompact = false;
      S.saveNavPref('curCompact', false);
      renderSidebarProfile();
    });
    els.profile.querySelector('#btn-cur-history')?.addEventListener('click', () => {
      curHistoryOpen = !curHistoryOpen;
      renderSidebarProfile();
    });
    els.profile.querySelector('#btn-cur-hist-close')?.addEventListener('click', () => {
      curHistoryOpen = false;
      renderSidebarProfile();
    });
    els.profile.querySelector('#btn-cur-tune')?.addEventListener('click', () => {
      window.AtelierDiscoverView?.applyPersonalTasteToPicks?.();
      toast('✨ Tuned Today’s Picks to what you’re currently into!');
    });

    els.profile.querySelectorAll('.currently-input').forEach((inp) => {
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') inp.blur(); });
      inp.addEventListener('change', () => {
        const key = inp.dataset.curKey;
        const nextVal = inp.value.trim();
        S.mutate((s) => {
          if (!s.currentlyInto) s.currentlyInto = { listening: '', watching: '', reading: '', playing: '', obsessed: '' };
          if (!s.currentlyMeta) s.currentlyMeta = { listening: '', watching: '', reading: '', playing: '', obsessed: '' };
          const prev = String(s.currentlyInto[key] || '').trim();
          if (prev && prev.toLowerCase() !== nextVal.toLowerCase()) {
            S.pushCurrentlyHistory?.(key, prev, s.currentlyMeta[key] || '');
          }
          s.currentlyInto[key] = nextVal;
          if (!nextVal) s.currentlyMeta[key] = '';
        });
      });
    });

    els.profile.querySelectorAll('.currently-meta-input').forEach((inp) => {
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') inp.blur(); });
      inp.addEventListener('change', () => {
        const key = inp.dataset.curMeta;
        S.mutate((s) => {
          if (!s.currentlyMeta) s.currentlyMeta = { listening: '', watching: '', reading: '', playing: '', obsessed: '' };
          s.currentlyMeta[key] = inp.value.trim();
        });
      });
    });

    els.profile.querySelectorAll('[data-cur-search]').forEach((b) => {
      b.addEventListener('click', () => {
        const val = (S.getState().currentlyInto?.[b.dataset.curSearch] || '').trim();
        if (!val) return;
        navigate('search');
        window.AtelierSearchView?.runSearch?.(val);
      });
    });

    els.profile.querySelectorAll('[data-cur-clear]').forEach((b) => {
      b.addEventListener('click', () => {
        const key = b.dataset.curClear;
        S.pinCurrentlyInto?.(key, '');
        toast('Cleared & saved to Recent History ↺');
      });
    });

    els.profile.querySelectorAll('[data-cur-done]').forEach((b) => {
      b.addEventListener('click', () => {
        const key = b.dataset.curDone;
        const stateNow = S.getState();
        const val = String(stateNow.currentlyInto?.[key] || '').trim();
        const note = String(stateNow.currentlyMeta?.[key] || '').trim();
        if (!val) return;

        if (key === 'listening' || key === 'obsessed') {
          S.pinCurrentlyInto?.(key, '');
          toast(`Archived "${val}" to Recent History ✓`);
          return;
        }

        const defaultType = key === 'watching' ? 'Movie' : key === 'playing' ? 'Game' : 'Book';
        const pillar = defaultType === 'Book' ? 'mind' : 'culture';
        let targetId = '';
        S.mutate((s) => {
          S.pushCurrentlyHistory?.(key, val, note);
          if (!s.currentlyInto) s.currentlyInto = { listening: '', watching: '', reading: '', playing: '', obsessed: '' };
          if (!s.currentlyMeta) s.currentlyMeta = { listening: '', watching: '', reading: '', playing: '', obsessed: '' };
          s.currentlyInto[key] = '';
          s.currentlyMeta[key] = '';
          const existing = (s.vault || []).find((v) => String(v.title || '').toLowerCase() === val.toLowerCase());
          if (existing) {
            existing.status = 'Completed';
            existing.completedDate = S.prettyDate();
            if (note) existing.progress = note;
            targetId = existing.id;
          } else {
            targetId = S.uid('vlt');
            s.vault.unshift({
              id: targetId,
              type: defaultType,
              pillar,
              title: val,
              status: 'Completed',
              progress: note || 'Done',
              rating: 0,
              takeaway: '',
              completedDate: S.prettyDate()
            });
          }
          s.xp[pillar] = (s.xp[pillar] || 0) + 35;
        });
        window.AtelierModuleViews?.openVaultReview?.(targetId, '');
        navigate('vault');
        toast(`Finished "${val}"! Drop a quick ★ review to tune your Taste Brain.`);
      });
    });

    els.profile.querySelectorAll('[data-cur-repin]').forEach((b) => {
      b.addEventListener('click', () => {
        const h = (S.getState().currentlyHistory || []).find((x) => x.id === b.dataset.curRepin);
        if (!h) return;
        S.pinCurrentlyInto?.(h.slot, h.value, h.note || '');
        curHistoryOpen = false;
        toast(`Re-pinned "${h.value}" 📌`);
      });
    });

    els.profile.querySelectorAll('[data-cur-hdel]').forEach((b) => {
      b.addEventListener('click', () => {
        const id = b.dataset.curHdel;
        S.mutate((s) => {
          s.currentlyHistory = (s.currentlyHistory || []).filter((x) => x.id !== id);
        });
      });
    });
  }

  function syncTheme() {
    const st = S.getState();
    document.documentElement.setAttribute('data-theme', st.theme || 'dark');
    const pal = st.palette || 'sketchbook';
    document.documentElement.setAttribute('data-palette', pal);
    const palBtn = document.getElementById('btn-palette');
    const match = PALETTES.find((p) => p.id === pal) || PALETTES[0];
    if (palBtn) palBtn.textContent = match.label;
    const langBtn = document.getElementById('btn-lang');
    if (langBtn) langBtn.textContent = st.lang === 'id' ? '🇮🇩 ID' : '🌐 EN';
  }

  function refreshHeader() {
    const meta = VIEW_META[currentView] || VIEW_META.dashboard;
    if (els.pageTitle) els.pageTitle.textContent = typeof meta.title === 'function' ? meta.title() : meta.title;
    if (els.pageSub) els.pageSub.textContent = typeof meta.sub === 'function' ? meta.sub() : meta.sub;
  }

  function render() {
    syncTheme();
    renderSidebarProfile();
    refreshHeader();
    els.navList.querySelectorAll('.nav-item').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.view === currentView);
    });
    const meta = VIEW_META[currentView] || VIEW_META.dashboard;
    meta.render(els.appView);
  }

  function navigate(view) {
    // Seamless aliases so every button, Ctrl+K command & wheel slice works!
    let target = view;
    if (view === 'discover') {
      Core.setHomeTab?.('news');
      target = 'dashboard';
    } else if (view === 'ttrpg') {
      playTab = 'ttrpg';
      target = 'play';
    } else if (view === 'routine') {
      playTab = 'wheel';
      target = 'play';
    } else if (view === 'worldcraft') {
      const wt = Worldcraft.getTab ? Worldcraft.getTab() : 'map';
      if (wt === 'zine' || wt === 'film') {
        studioTab = wt;
        target = 'studio';
      } else if (wt === 'geo') {
        playTab = 'geo';
        target = 'play';
      } else {
        playTab = 'world';
        target = 'play';
      }
    } else if (view === 'vault') {
      studioTab = 'vault';
      target = 'studio';
    }
    if (!VIEW_META[target]) return;
    currentView = target;
    S.saveNavPref('view', currentView);
    S.saveNavPref('playTab', playTab);
    S.saveNavPref('studioTab', studioTab);
    closeMobileMenu();
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function closeMobileMenu() {
    els.sidebar.classList.remove('open');
    els.overlay.classList.remove('open');
  }

  /* -------------------------------------------------------
     Quick Capture Modal
     ------------------------------------------------------- */
  function renderQcForm() {
    els.qcTabs.querySelectorAll('.tab-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.qc === currentQcTab);
    });

    if (currentQcTab === 'spark') {
      els.qcForm.innerHTML = `
        <div class="field-group">
          <label class="field-label">Creative Spark / Idea</label>
          <textarea class="textarea" name="text" placeholder="Jot down a thought, scene, melody, or visual idea..." required autofocus></textarea>
        </div>
        <div class="form-grid">
          <div class="field-group">
            <label class="field-label">Medium</label>
            <select class="select" name="medium"><option>Writing</option><option>Music</option><option>Art</option><option>Photography</option><option>Video</option></select>
          </div>
          <div class="field-group">
            <label class="field-label">Inspired By</label>
            <input class="input" name="source" placeholder="Walk, book, game, dream..." />
          </div>
        </div>
        <button class="btn btn-primary" type="submit">Save Spark</button>
      `;
    } else if (currentQcTab === 'photo') {
      els.qcForm.innerHTML = `
        <div class="field-group">
          <label class="field-label">Snap or Pick a Photo (Pins straight to Corkboard!)</label>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <label class="btn btn-primary btn-sm" style="cursor:pointer;">
              📸 Take Photo
              <input type="file" id="qc-cam-input" accept="image/*" capture="environment" hidden />
            </label>
            <label class="btn btn-sm" style="cursor:pointer;">
              🖼 Choose from Gallery
              <input type="file" id="qc-gal-input" accept="image/*" hidden />
            </label>
          </div>
          ${qcPhotoDataUrl ? `<img src="${esc(qcPhotoDataUrl)}" alt="Preview" style="width:100%;max-height:170px;object-fit:cover;border-radius:12px;border:2px solid var(--craft);margin-top:6px;" />` : ''}
        </div>
        <div class="form-grid">
          <div class="field-group">
            <label class="field-label">Caption / Spot</label>
            <input class="input" name="title" placeholder="e.g., Late-night ramen, V60 Gayo brew, Neon alley" required />
          </div>
          <div class="field-group">
            <label class="field-label">Tag</label>
            <select class="select" name="kind">
              <option>Street Photo</option>
              <option>Food &amp; Spot</option>
              <option>Coffee / Tea Brew</option>
              <option>Cooking Lab</option>
              <option>Matchday</option>
              <option>Moment</option>
            </select>
          </div>
        </div>
        <div class="field-group">
          <label class="field-label">Quick Note (optional)</label>
          <input class="input" name="note" placeholder="Recipe ratio, flavor note, lighting vibe, or story..." />
        </div>
        <button class="btn btn-primary" type="submit">📌 Pin Photo to Corkboard</button>
      `;
      const handlePhotoPick = (e) => {
        const f = e.target.files?.[0];
        if (!f) return;
        S.resizeImageFile(f, 540, (url) => { qcPhotoDataUrl = url; renderQcForm(); });
      };
      els.qcForm.querySelector('#qc-cam-input')?.addEventListener('change', handlePhotoPick);
      els.qcForm.querySelector('#qc-gal-input')?.addEventListener('change', handlePhotoPick);
    } else if (currentQcTab === 'bucket') {
      els.qcForm.innerHTML = `
        <div class="field-group">
          <label class="field-label">Weekend / Bucket List Idea</label>
          <input class="input" name="title" placeholder="A place to visit, food to try, or fun thing to do..." required autofocus />
        </div>
        <div class="field-group">
          <label class="field-label">Category</label>
          <select class="select" name="category">
            <option>Places to Go</option>
            <option>Food to Try</option>
            <option>Things to Make</option>
            <option>Rabbit Holes</option>
            <option>Just for Fun</option>
          </select>
        </div>
        <button class="btn btn-primary" type="submit">Add to Bucket List</button>
      `;
    } else if (currentQcTab === 'vault') {
      els.qcForm.innerHTML = `
        <div class="form-grid">
          <div class="field-group">
            <label class="field-label">Type</label>
            <select class="select" name="type"><option>Book</option><option>Course</option><option>Game</option><option>Movie</option><option>Series</option><option>Anime</option></select>
          </div>
          <div class="field-group">
            <label class="field-label">Status</label>
            <select class="select" name="status"><option>Active</option><option>Backlog</option><option>Completed</option></select>
          </div>
        </div>
        <div class="field-group">
          <label class="field-label">Title</label>
          <input class="input" name="title" placeholder="Title of book, game, show, or movie..." required autofocus />
        </div>
        <div class="field-group">
          <label class="field-label">Quick Note</label>
          <input class="input" name="takeaway" placeholder="Optional note or inspiration..." />
        </div>
        <button class="btn btn-primary" type="submit">Save to List</button>
      `;
    }
  }

  function openQuickCapture(tab) {
    if (tab) currentQcTab = tab;
    renderQcForm();
    els.modalBackdrop.classList.remove('hidden');
  }

  function closeQuickCapture() {
    els.modalBackdrop.classList.add('hidden');
  }

  /* -------------------------------------------------------
     Wire Global Event Listeners
     ------------------------------------------------------- */
  els.navList.querySelectorAll('.nav-item').forEach((btn) => {
    btn.addEventListener('click', () => navigate(btn.dataset.view));
  });

  document.getElementById('btn-menu').addEventListener('click', () => {
    els.sidebar.classList.toggle('open');
    els.overlay.classList.toggle('open');
  });
  els.overlay.addEventListener('click', closeMobileMenu);

  const topMenuBtn = document.getElementById('btn-topbar-menu');
  const topMenuPop = document.getElementById('topbar-menu-pop');
  const closeTopMenu = () => topMenuPop && topMenuPop.classList.add('hidden');
  if (topMenuBtn && topMenuPop) {
    topMenuBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      topMenuPop.classList.toggle('hidden');
    });
    document.addEventListener('click', (e) => {
      if (!topMenuPop.contains(e.target) && e.target !== topMenuBtn) closeTopMenu();
    });
  }

  document.getElementById('btn-theme').addEventListener('click', () => {
    S.mutate((s) => { s.theme = s.theme === 'dark' ? 'light' : 'dark'; });
  });

  document.getElementById('btn-palette').addEventListener('click', () => {
    const st = S.getState();
    const curIdx = PALETTES.findIndex((p) => p.id === (st.palette || 'sketchbook'));
    const next = PALETTES[(curIdx + 1) % PALETTES.length];
    S.mutate((s) => { s.palette = next.id; s.theme = 'dark'; });
    toast(`Switched palette to ${next.label}`);
  });

  const langBtn = document.getElementById('btn-lang');
  if (langBtn) {
    langBtn.addEventListener('click', () => {
      const next = S.getState().lang === 'id' ? 'en' : 'id';
      S.mutate((s) => { s.lang = next; });
      toast(next === 'id' ? '🇮🇩 Mode Bahasa Indonesia aktif!' : '🌐 Switched to English!');
    });
  }

  const cmdBtn = document.getElementById('btn-cmd-palette');
  if (cmdBtn) cmdBtn.addEventListener('click', () => { closeTopMenu(); window.AtelierPalette?.open(); });

  /* -------------------------------------------------------
     📱 Open on Phone (LAN QR + Live Sync Modal)
     ------------------------------------------------------- */
  async function openPhoneModal() {
    let root = document.getElementById('phone-modal-root');
    if (!root) {
      root = document.createElement('div');
      root.id = 'phone-modal-root';
      document.body.appendChild(root);
    }
    const cleanHref = location.href.split('#')[0].split('?')[0];
    let info = { lanUrl: S.isStaticHost() ? cleanHref : location.origin, localUrl: cleanHref, lanIp: location.hostname };
    if (!S.isStaticHost()) {
      try {
        const r = await fetch('/api/network', { cache: 'no-store' });
        if (r.ok) info = await r.json();
      } catch {}
    }

    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=185x185&margin=8&data=${encodeURIComponent(info.lanUrl)}`;
    root.innerHTML = `
      <div class="modal-backdrop" id="phone-backdrop" role="dialog" aria-modal="true" aria-label="Open My Atelier on Phone">
        <div class="modal-card" style="max-width:440px;">
          <div class="modal-header">
            <h2>📱 Open on Phone &amp; PC</h2>
            <button class="icon-btn" id="phone-close" aria-label="Close">✕</button>
          </div>
          <div class="modal-body" style="text-align:center;">
            <p class="text-muted" style="margin:0;font-size:13px;">
              Make sure your phone &amp; PC are on the <strong>same Wi-Fi</strong>, then scan or type this address on your phone:
            </p>
            <div style="display:flex;justify-content:center;margin:8px 0;">
              <img src="${qrUrl}" alt="QR Code for ${esc(info.lanUrl)}" width="185" height="185" style="border-radius:14px;border:3px solid var(--craft);background:#fff;" onerror="this.style.display='none'" />
            </div>
            <div class="phone-url-box">
              <span class="mono" style="font-size:15px;font-weight:700;color:var(--craft);">${esc(info.lanUrl)}</span>
            </div>
            <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;">
              <button class="btn btn-primary btn-sm" id="btn-copy-lan">📋 Copy Phone Link</button>
              <button class="btn btn-sm" id="btn-sync-now">🔄 Sync Now</button>
            </div>
            <div class="text-muted" style="font-size:12px;text-align:left;background:var(--bg-elevated);padding:10px 12px;border-radius:12px;border:1.5px dashed var(--border);line-height:1.55;">
              <strong>✨ Save as a Phone App:</strong><br/>
              • <strong>Android (Chrome):</strong> Open link → menu <strong>⋮</strong> → <strong>Add to Home screen</strong>.<br/>
              • <strong>iPhone (Safari):</strong> Open link → Share <strong>↑</strong> → <strong>Add to Home Screen</strong>.<br/>
              • Everything auto-syncs between your Phone &amp; PC via <code>atelier-data.json</code>!<br/>
              <div style="margin-top:6px;padding-top:6px;border-top:1px dashed var(--border);">
                <strong>🌍 Want access outside home Wi-Fi (4G/5G)?</strong><br/>
                Install free personal <strong>Tailscale</strong> on your PC &amp; phone—then open <code>http://&lt;your-tailscale-pc-ip&gt;:8765</code> privately from anywhere!
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
    const closePhone = () => { root.innerHTML = ''; };
    root.querySelector('#phone-close').addEventListener('click', closePhone);
    root.querySelector('#phone-backdrop').addEventListener('click', (e) => { if (e.target.id === 'phone-backdrop') closePhone(); });
    root.querySelector('#btn-copy-lan').addEventListener('click', () => {
      navigator.clipboard?.writeText(info.lanUrl).then(() => toast('Copied Phone link! 📋')).catch(() => toast(info.lanUrl));
    });
    root.querySelector('#btn-sync-now').addEventListener('click', () => {
      S.syncFromDiskOnBoot(true).then((pulled) => toast(pulled ? 'Pulled latest changes! 🔄' : 'Already up to date! ✓'));
    });
  }

  async function openSyncModal(prefillCode = '') {
    let root = document.getElementById('sync-modal-root');
    if (!root) {
      root = document.createElement('div');
      root.id = 'sync-modal-root';
      document.body.appendChild(root);
    }
    const syncCode = await S.exportSyncCode();
    const baseHref = location.hostname.endsWith('github.io') ? location.href.split('#')[0].split('?')[0] : 'https://mizqt.github.io/2do/';
    const syncUrl = `${baseHref}#sync=${encodeURIComponent(syncCode)}`;
    const canQr = syncUrl.length <= 1600;
    const qrUrl = canQr ? `https://api.qrserver.com/v1/create-qr-code/?size=190x190&margin=8&data=${encodeURIComponent(syncUrl)}` : '';

    root.innerHTML = `
      <div class="modal-backdrop" id="sync-backdrop" role="dialog" aria-modal="true" aria-label="Sync PC and Phone">
        <div class="modal-card" style="max-width:520px;">
          <div class="modal-header">
            <h2>🔄 Sync PC ↔ Phone</h2>
            <button class="icon-btn" id="sync-close" aria-label="Close">✕</button>
          </div>
          <div class="modal-body" style="gap:16px;">
            <div class="stack" style="gap:8px;">
              <div class="field-label">1. Send From This Device</div>
              <div class="text-muted" style="font-size:12.5px;">
                Packs your ratings, Currently Into, Read Later, library, sports teams &amp; TTRPG stories (${syncCode.length} chars · excludes private AI keys).
              </div>
              ${canQr ? `
                <div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin:4px 0;">
                  <img src="${qrUrl}" alt="Sync QR Code" width="145" height="145" style="border-radius:8px;border:1.5px solid var(--border-strong);background:#fff;flex-shrink:0;" onerror="this.style.display='none'" />
                  <div class="text-muted" style="font-size:12px;flex:1;min-width:160px;">Scan with your phone camera to transfer in one tap, or copy the code below.</div>
                </div>
              ` : ''}
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <button type="button" class="btn btn-primary btn-sm" id="btn-copy-sync-code">📋 Copy Sync Code</button>
                <button type="button" class="btn btn-sm" id="btn-share-sync-code">📤 Share to Myself</button>
              </div>
            </div>

            <form id="form-import-sync" class="stack" style="gap:8px;padding-top:14px;border-top:1px solid var(--border);">
              <div class="field-label">2. Import From Another Device</div>
              <textarea class="textarea" name="code" rows="3" placeholder="Paste ATELIER-SYNC... code here" required>${esc(prefillCode)}</textarea>
              <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
                <button type="submit" class="btn btn-primary btn-sm" data-sync-mode="merge">🔄 Merge Into This Device</button>
                <button type="button" class="btn btn-ghost btn-sm text-danger" id="btn-sync-replace">Replace Instead</button>
              </div>
            </form>
          </div>
        </div>
      </div>
    `;

    const closeSync = () => { root.innerHTML = ''; };
    root.querySelector('#sync-close').addEventListener('click', closeSync);
    root.querySelector('#sync-backdrop').addEventListener('click', (e) => { if (e.target.id === 'sync-backdrop') closeSync(); });
    root.querySelector('#btn-copy-sync-code').addEventListener('click', () => {
      navigator.clipboard?.writeText(syncCode).then(() => toast('Copied Sync Code 📋')).catch(() => prompt('Copy Sync Code:', syncCode));
    });
    root.querySelector('#btn-share-sync-code').addEventListener('click', () => {
      if (navigator.share) {
        navigator.share({ title: 'My Atelier Sync Code', text: syncCode }).catch(() => {});
      } else {
        navigator.clipboard?.writeText(syncCode).then(() => toast('Copied Sync Code — paste to your other device! 📤'));
      }
    });

    const runImport = async (mode) => {
      const code = (root.querySelector('#form-import-sync textarea[name="code"]')?.value || '').trim();
      if (!code) return;
      try {
        await S.importSyncCode(code, mode);
        closeSync();
        window.AtelierDiscoverView?.applyPersonalTasteToPicks?.();
        toast(mode === 'replace' ? 'Replaced data from Sync Code ✓' : 'Merged data from Sync Code ✓');
      } catch {
        toast('Sync Code looks incomplete or invalid—try copying it again.');
      }
    };
    root.querySelector('#form-import-sync').addEventListener('submit', (e) => { e.preventDefault(); runImport('merge'); });
    root.querySelector('#btn-sync-replace').addEventListener('click', () => runImport('replace'));
  }

  const syncBtn = document.getElementById('btn-sync-devices');
  if (syncBtn) syncBtn.addEventListener('click', () => { closeTopMenu(); openSyncModal(); });

  // Auto-open Sync Import if opened via a QR sync link (#sync=ATELIER-SYNC...)
  if (location.hash && location.hash.startsWith('#sync=')) {
    const incoming = decodeURIComponent(location.hash.slice(6));
    try { history.replaceState(null, '', location.pathname + location.search); } catch {}
    setTimeout(() => openSyncModal(incoming), 250);
  }

  const phoneBtn = document.getElementById('btn-phone-connect');
  if (phoneBtn) phoneBtn.addEventListener('click', () => { closeTopMenu(); openPhoneModal(); });

  const lockBtn = document.getElementById('btn-passcode-lock');
  if (lockBtn) lockBtn.addEventListener('click', () => { closeTopMenu(); window.AtelierLock?.openSettingsModal?.(); });

  const intBtn = document.getElementById('btn-my-interests');
  if (intBtn) intBtn.addEventListener('click', () => { closeTopMenu(); window.AtelierTaste?.openInterestPicker?.(false); });

  document.getElementById('btn-quick-capture').addEventListener('click', () => openQuickCapture());
  document.getElementById('modal-close').addEventListener('click', closeQuickCapture);
  els.modalBackdrop.addEventListener('click', (e) => {
    if (e.target === els.modalBackdrop) closeQuickCapture();
  });

  els.qcTabs.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      currentQcTab = btn.dataset.qc;
      renderQcForm();
    });
  });

  els.qcForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    if (currentQcTab === 'spark') {
      S.mutate((s) => {
        s.sparks.unshift({ id: S.uid('spk'), text: fd.get('text').trim(), medium: fd.get('medium'), source: fd.get('source').trim() || 'Jot Down', date: S.todayISO() });
      });
      toast('Idea spark saved to Creative Studio!');
    } else if (currentQcTab === 'photo') {
      if (!qcPhotoDataUrl) { toast('Take or pick a photo first! 📸'); return; }
      const title = fd.get('title').trim();
      const kind = fd.get('kind');
      const note = (fd.get('note') || '').trim();
      S.mutate((s) => {
        if (!s.scrapbook) s.scrapbook = [];
        s.scrapbook.unshift({
          id: S.uid('scr'),
          key: 'photo:' + Date.now(),
          kind,
          title,
          subtitle: S.prettyDate(),
          body: note,
          photo: qcPhotoDataUrl,
          savedAt: S.prettyDate()
        });
      });
      qcPhotoDataUrl = '';
      toast('Pinned photo to your Scrapbook Corkboard! 📌');
    } else if (currentQcTab === 'bucket') {
      S.mutate((s) => {
        if (!s.bucketList) s.bucketList = [];
        s.bucketList.unshift({ id: S.uid('bkt'), title: fd.get('title').trim(), category: fd.get('category'), done: false });
      });
      toast('Added to Weekend Bucket List!');
    } else if (currentQcTab === 'vault') {
      const type = fd.get('type');
      const status = fd.get('status');
      const title = fd.get('title').trim();
      const pil = (type === 'Book' || type === 'Course') ? 'mind' : 'culture';
      S.mutate((s) => {
        s.vault.unshift({ id: S.uid('vlt'), type, pillar: pil, title, status, progress: 'Started', rating: 0, takeaway: fd.get('takeaway').trim() });
        if (status === 'Active') {
          if (!s.currentlyInto) s.currentlyInto = { listening: '', watching: '', reading: '', playing: '' };
          if (type === 'Movie' || type === 'Series' || type === 'Anime') s.currentlyInto.watching = title;
          else if (type === 'Game') s.currentlyInto.playing = title;
          else s.currentlyInto.reading = title;
        }
      });
      toast(status === 'Active' ? `Saved & pinned "${title}" to Currently Into! 📌` : 'Saved to Books, Film & Games!');
    }
    closeQuickCapture();
  });

  // Export / Import / Reset Backup
  document.getElementById('btn-export')?.addEventListener('click', () => {
    closeTopMenu();
    const blob = new Blob([JSON.stringify(S.getState(), null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `my-atelier-backup-${S.todayISO()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast('Backup JSON downloaded!');
  });

  document.getElementById('input-import')?.addEventListener('change', (e) => {
    closeTopMenu();
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        S.setState(JSON.parse(reader.result));
        toast('Backup restored!');
      } catch {
        toast('Invalid JSON backup file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  });

  document.getElementById('btn-reset')?.addEventListener('click', () => {
    closeTopMenu();
    if (confirm('Reset My Atelier back to fresh starter data?')) {
      S.resetState();
      toast('Fresh data restored.');
    }
  });

  // PWA Service Worker & Install Button (safely runs only on http/https)
  if ('serviceWorker' in navigator && (location.protocol === 'http:' || location.protocol === 'https:')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPwaPrompt = e;
    if (els.installBtn) els.installBtn.classList.remove('hidden');
  });

  if (els.installBtn) {
    els.installBtn.addEventListener('click', async () => {
      if (!deferredPwaPrompt) return;
      deferredPwaPrompt.prompt();
      await deferredPwaPrompt.userChoice;
      deferredPwaPrompt = null;
      els.installBtn.classList.add('hidden');
    });
  }

  // Quiet keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { closeQuickCapture(); closeTopMenu(); return; }
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (e.key.toLowerCase() === 'n') { e.preventDefault(); openQuickCapture(); }
    const map = { '1': 'dashboard', '2': 'search', '3': 'play', '4': 'body', '5': 'studio' };
    if (map[e.key]) navigate(map[e.key]);
  });

  window.AtelierUI = {
    navigate,
    toast,
    openQuickCapture,
    refreshHeader,
    refreshCurrentView: render
  };

  S.subscribe(render);
  render();
})();

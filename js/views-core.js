/* =========================================================
   My Atelier — Home (Tabbed Picks/Paper/Scrapbook + Tonight's
   Vibe) & Chill Weekend Bucket List
   ========================================================= */

(function () {
  const S = window.AtelierStore;
  const esc = S.escapeHTML;

  const homeUI = {
    tab: S.getNavPref('homeTab', 'picks'),        // 'picks' | 'news' | 'history' | 'saved'
    savedSub: S.getNavPref('savedSub', 'scrap'),  // 'scrap' | 'taste'
    scrapMode: S.getNavPref('scrapMode', 'list'), // 'list' | 'corkboard'
    vibeCombo: null,    // { movie, music, food }
    scrapFilter: 'All',
    bucketFilter: 'All',
    weekendPick: null,
    wheelAngle: 0,
    wheelSpinning: false,
    wheelWinner: null
  };

  const WHEEL_SLICES = [
    { short: 'Solo TTRPG',    label: 'Play 15 min of Solo TTRPG!',          color: '#ff6fa5', go: () => window.AtelierUI.navigate('ttrpg') },
    { short: 'Geo-Detective', label: 'Solve a Geo-Detective mystery case!', color: '#4ae3a8', go: () => { window.AtelierWorldcraftView?.setTab?.('geo'); window.AtelierUI.navigate('worldcraft'); } },
    { short: 'Map Island',    label: 'Generate & pin a new Fantasy Island!',color: '#ff9b4a', go: () => { window.AtelierWorldcraftView?.setTab?.('map'); window.AtelierUI.navigate('worldcraft'); } },
    { short: 'Chalk Sketch',  label: 'Doodle something on the Sketchpad!',  color: '#8fa2ff', go: () => window.AtelierUI.navigate('studio') },
    { short: 'Write 5 Lines', label: 'Write 5 lines on Today’s Prompt!',    color: '#49e0d4', go: () => { homeUI.tab = 'picks'; window.AtelierUI.navigate('dashboard'); } },
    { short: 'Unique Read',   label: 'Read a random Unique Article!',       color: '#ffd166', go: () => { homeUI.tab = 'history'; window.AtelierUI.navigate('dashboard'); } },
    { short: 'Food Quest',    label: 'Find a tasty Food Spot near you!',    color: '#ff8552', go: () => { homeUI.tab = 'picks'; window.AtelierUI.navigate('dashboard'); } },
    { short: 'Endless Trivia',label: 'Play 3 rounds of Endless Trivia!',    color: '#a78bfa', go: () => { window.AtelierDiscoverView?.setNewsSubTab?.('trivia'); homeUI.tab = 'news'; window.AtelierUI.navigate('dashboard'); } }
  ];

  function renderWheelSVG(slices) {
    const cx = 130, cy = 130, r = 122;
    const n = slices.length;
    const step = (Math.PI * 2) / n;
    let paths = '';
    for (let i = 0; i < n; i++) {
      const a0 = i * step - Math.PI / 2;
      const a1 = (i + 1) * step - Math.PI / 2;
      const x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0);
      const x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
      const mid = (a0 + a1) / 2;
      const tx = cx + r * 0.63 * Math.cos(mid);
      const ty = cy + r * 0.63 * Math.sin(mid);
      const deg = (mid * 180) / Math.PI;
      paths += `
        <path d="M ${cx} ${cy} L ${x0.toFixed(1)} ${y0.toFixed(1)} A ${r} ${r} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)} Z" fill="${slices[i].color}" stroke="#18141e" stroke-width="2.5" />
        <text x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" fill="#18141e" font-size="11" font-weight="700" text-anchor="middle" dominant-baseline="middle" transform="rotate(${deg.toFixed(1)} ${tx.toFixed(1)} ${ty.toFixed(1)})">${esc(slices[i].short)}</text>
      `;
    }
    return `<svg viewBox="0 0 260 260" width="250" height="250" class="wheel-svg">${paths}<circle cx="${cx}" cy="${cy}" r="18" fill="#18141e" stroke="#fff7ec" stroke-width="3"/></svg>`;
  }

  function rollTonightVibe() {
    const combo = window.AtelierDiscoverView?.getRandomVibeCombo
      ? window.AtelierDiscoverView.getRandomVibeCombo()
      : null;
    const food = window.AtelierFoodView?.getRandomFoodIdea
      ? window.AtelierFoodView.getRandomFoodIdea()
      : { name: 'Warm Ramen or Street Tacos', why: 'Easy comfort food to pair with a cozy evening.' };
    if (combo) {
      homeUI.vibeCombo = { movie: combo.movie, music: combo.music, food };
    }
  }

  function getDailyGamesVisitedToday() {
    try {
      const dm = JSON.parse(localStorage.getItem('atelier_daily_minigames_v1') || 'null');
      if (dm && dm.date === S.todayISO()) {
        return Boolean(dm.geoDone || dm.clueDone || dm.chronoDone || dm.scoundrelDone);
      }
    } catch {}
    return false;
  }

  /* -------------------------------------------------------
     1. HOME (SEARCH + TODAY'S LOOP + 4-TAB SWITCHER + TONIGHT'S VIBE)
     ------------------------------------------------------- */
  function renderDashboard(container) {
    const st = S.getState();
    const saved = st.scrapbook || [];
    const ratedCount = window.AtelierTaste ? window.AtelierTaste.getCount() : 0;
    const loop = S.getDailyLoop ? S.getDailyLoop() : { news: false, picks: false, games: false, prompt: false };
    const gamesDone = Boolean(loop.games || getDailyGamesVisitedToday());
    const hiddenSet = new Set(Array.isArray(st.hiddenRooms) ? st.hiddenRooms : []);
    const loopItems = [
      { id: 'news',   icon: '🗞', label: '6 Headlines', done: Boolean(loop.news) },
      { id: 'picks',  icon: '🎧', label: '4 Picks',     done: Boolean(loop.picks) },
      ...(hiddenSet.has('play') ? [] : [{ id: 'games', icon: '🧩', label: 'Daily Games', done: gamesDone }]),
      { id: 'prompt', icon: '✍', label: 'Prompt',      done: Boolean(loop.prompt) }
    ];

    const vibeBannerHTML = homeUI.vibeCombo ? `
      <section class="vibe-banner">
        <span class="washi-tape tape-culture" aria-hidden="true"></span>
        <div class="item-top" style="align-items:center;">
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
            <span class="pill pill-culture">🌙 Tonight’s Vibe Combo</span>
            <span class="text-muted" style="font-size:12.5px;">Movie + Soundtrack + Food paired for an instant cozy evening</span>
          </div>
          <div style="display:flex;gap:6px;">
            <button class="btn btn-xs" id="btn-reroll-vibe">Roll Again ↻</button>
            <button class="btn btn-ghost btn-xs" id="btn-close-vibe">✕</button>
          </div>
        </div>
        <div class="stack" style="gap:8px;margin-top:10px;">
          <div class="vibe-slot">
            <span class="pill pill-culture">${homeUI.vibeCombo.movie.format === 'Series' ? '📺 Watch Series' : '🎬 Watch'}</span>
            <strong>${esc(homeUI.vibeCombo.movie.title)} (${esc(homeUI.vibeCombo.movie.year)})</strong>
            <span class="text-muted" style="font-size:12px;">${esc(homeUI.vibeCombo.movie.genre)}</span>
          </div>
          <div class="vibe-slot">
            <span class="pill pill-craft">${homeUI.vibeCombo.music.format === 'Single' ? '🎵 Listen Single' : '💿 Listen Album'}</span>
            <strong>${esc(homeUI.vibeCombo.music.title)}</strong>
            <span class="text-muted" style="font-size:12px;">${esc(homeUI.vibeCombo.music.artist)} · ${esc(homeUI.vibeCombo.music.vibe)}</span>
          </div>
          <div class="vibe-slot">
            <span class="pill pill-body">🍜 Eat</span>
            <strong>${esc(homeUI.vibeCombo.food.name)}</strong>
            <span class="text-muted" style="font-size:12px;">${esc(homeUI.vibeCombo.food.why)}</span>
          </div>
        </div>
      </section>
    ` : '';

    container.innerHTML = `
      <!-- Slim Quick Search Bar (keeps Home calm!) -->
      <form id="home-slim-search" class="slim-search-bar">
        <span aria-hidden="true" style="font-size:16px;">🔍</span>
        <input class="slim-search-input" name="q" placeholder="Search game guides, movie casts, sports tactics, books, or history..." autocomplete="off" />
        <button class="btn btn-primary btn-xs" type="submit">Search</button>
      </form>

      <!-- Quiet Today's Loop Strip (Zero Streaks, Zero Guilt) -->
      <nav class="today-loop-strip" aria-label="Today’s calm loop">
        <span class="today-loop-label">Today’s Loop</span>
        <div class="today-loop-pills">
          ${loopItems.map((it) => `
            <button type="button" class="today-loop-pill ${it.done ? 'is-done' : ''}" data-loop-go="${it.id}">
              ${it.done ? '<span class="loop-check" aria-hidden="true">✓</span>' : `<span aria-hidden="true">${it.icon}</span>`}
              <span>${it.label}</span>
            </button>
          `).join('')}
        </div>
      </nav>

      <!-- Clean 4-Tab Home Switcher + Tonight's Vibe -->
      <section class="home-bar">
        <div class="home-tabs">
          <button class="home-tab ${homeUI.tab === 'picks' ? 'active' : ''}" data-home-tab="picks">✦ Picks</button>
          <button class="home-tab ${homeUI.tab === 'news' ? 'active' : ''}" data-home-tab="news">📰 News &amp; Trivia</button>
          <button class="home-tab ${homeUI.tab === 'history' ? 'active' : ''}" data-home-tab="history">📜 History &amp; Reads</button>
          <button class="home-tab ${homeUI.tab === 'saved' ? 'active' : ''}" data-home-tab="saved">♥ Saved (${saved.length + ratedCount})</button>
        </div>
        <button class="btn btn-sm" id="btn-tonights-vibe">🎲 Tonight’s Vibe</button>
      </section>

      ${vibeBannerHTML}

      <!-- Active Home Tab Body -->
      <section id="dash-tab-host" class="stack"></section>
    `;

    container.querySelector('#home-slim-search').addEventListener('submit', (e) => {
      e.preventDefault();
      const q = new FormData(e.target).get('q').trim();
      window.AtelierUI.navigate('search');
      if (q && window.AtelierSearchView) window.AtelierSearchView.runSearch(q);
    });

    const tabHost = container.querySelector('#dash-tab-host');
    if (homeUI.tab === 'picks' && window.AtelierDiscoverView) {
      window.AtelierDiscoverView.renderDashboardPicksWidget(tabHost);
    } else if (homeUI.tab === 'news' && window.AtelierDiscoverView) {
      window.AtelierDiscoverView.renderDiscover(tabHost);
    } else if (homeUI.tab === 'history' && window.AtelierDiscoverView) {
      window.AtelierDiscoverView.renderDashboardBriefWidget(tabHost);
    } else if (homeUI.tab === 'saved') {
      tabHost.innerHTML = `
        <div class="filter-bar">
          <button class="filter-chip ${homeUI.savedSub === 'scrap' ? 'active' : ''}" data-saved-sub="scrap">♥ Scrapbook (${saved.length})</button>
          <button class="filter-chip ${homeUI.savedSub === 'taste' ? 'active' : ''}" data-saved-sub="taste">⭐ My Taste (${ratedCount})</button>
          <button class="filter-chip ${homeUI.savedSub === 'postcard' ? 'active' : ''}" data-saved-sub="postcard">📬 Week Postcard</button>
        </div>
        <div id="saved-sub-host"></div>
      `;
      tabHost.querySelectorAll('[data-saved-sub]').forEach((b) => {
        b.addEventListener('click', () => { homeUI.savedSub = b.dataset.savedSub; S.saveNavPref('savedSub', homeUI.savedSub); renderDashboard(container); });
      });
      const subHost = tabHost.querySelector('#saved-sub-host');
      if (homeUI.savedSub === 'taste' && window.AtelierTaste) window.AtelierTaste.renderTasteProfile(subHost);
      else if (homeUI.savedSub === 'postcard') renderWeekPostcard(subHost);
      else renderScrapbook(subHost);
    }

    container.querySelectorAll('[data-loop-go]').forEach((b) => {
      b.addEventListener('click', () => {
        const step = b.dataset.loopGo;
        S.markDailyLoop?.(step);
        if (step === 'news') {
          homeUI.tab = 'news';
          S.saveNavPref('homeTab', 'news');
          window.AtelierDiscoverView?.setNewsSubTab?.('paper');
          renderDashboard(container);
        } else if (step === 'picks') {
          homeUI.tab = 'picks';
          S.saveNavPref('homeTab', 'picks');
          renderDashboard(container);
          setTimeout(() => {
            container.querySelector('#dash-tab-host')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }, 40);
        } else if (step === 'games') {
          window.AtelierWorldcraftView?.setTab?.('geo');
          window.AtelierUI.navigate('worldcraft');
        } else if (step === 'prompt') {
          homeUI.tab = 'picks';
          S.saveNavPref('homeTab', 'picks');
          renderDashboard(container);
          setTimeout(() => {
            const pad = container.querySelector('.pick-writing');
            if (pad) pad.scrollIntoView({ behavior: 'smooth', block: 'center' });
            container.querySelector('#daily-writing-input')?.focus();
          }, 50);
        }
      });
    });

    container.querySelectorAll('[data-home-tab]').forEach((b) => {
      b.addEventListener('click', () => {
        homeUI.tab = b.dataset.homeTab;
        S.saveNavPref('homeTab', homeUI.tab);
        if (homeUI.tab === 'news') S.markDailyLoop?.('news');
        renderDashboard(container);
      });
    });

    container.querySelector('#btn-tonights-vibe').addEventListener('click', () => {
      rollTonightVibe();
      renderDashboard(container);
    });

    const rerollVibe = container.querySelector('#btn-reroll-vibe');
    if (rerollVibe) {
      rerollVibe.addEventListener('click', () => {
        rollTonightVibe();
        renderDashboard(container);
      });
    }
    const closeVibe = container.querySelector('#btn-close-vibe');
    if (closeVibe) {
      closeVibe.addEventListener('click', () => {
        homeUI.vibeCombo = null;
        renderDashboard(container);
      });
    }
  }

  /* -------------------------------------------------------
     COZY "MY WEEK IN REVIEW" POSTCARD
     ------------------------------------------------------- */
  function renderWeekPostcard(hostEl) {
    const st = S.getState();
    const cur = st.currentlyInto || {};
    const saved = st.scrapbook || [];
    const ratings = Object.values(st.taste?.ratings || {});
    const topRated = ratings.filter((r) => r.stars >= 4).sort((a, b) => (b.stars - a.stars) || ((b.at || 0) - (a.at || 0)))[0];
    const campaigns = Array.isArray(st.ttrpg?.campaigns) ? st.ttrpg.campaigns : (st.ttrpg ? [st.ttrpg] : []);
    const ttrpgTurns = campaigns.reduce((sum, c) => sum + ((c.gmChat?.length || 0) + (c.journal?.length || 0)), 0);
    const followCount = (st.sports?.following || []).length;
    const matchCount = (st.sports?.matchLog || []).length;
    const club = st.sports?.clubSim;
    const photoCount = saved.filter((x) => x.photo).length + (st.sketches || []).length + (st.worldcraft?.foodZine || []).filter((z) => z.photo).length;
    const summaryText = `My Atelier Postcard (${S.prettyDate()})\n• Currently Into: ♫ ${cur.listening || '—'} · 🎬 ${cur.watching || '—'} · 📖 ${cur.reading || '—'} · 🎮 ${cur.playing || '—'}\n• Scrapbook & Photos: ${saved.length} saved (${photoCount} visuals) · ${ratings.length} rated\n• Play & Stories: ${ttrpgTurns} TTRPG moments · Mini-Game Score ${st.worldcraft?.geoScore || 0} · Trivia ${st.triviaSolved || 0}\n• Sports: ${followCount} followed · ${matchCount} match notes${club && club.matchday ? ` · ${club.name} (${club.w}W-${club.d}D-${club.l}L)` : ''}\n• Studio & Zine: ${(st.projects || []).length} projects · ${(st.sparks || []).length} sparks · ${(st.worldcraft?.foodZine || []).length} food/brew logs`;

    hostEl.innerHTML = `
      <div class="week-postcard">
        <span class="washi-tape tape-culture" aria-hidden="true"></span>
        <div class="postcard-head">
          <div>
            <span class="pill pill-culture">📬 Cozy Recap Postcard</span>
            <h2 class="section-heading" style="margin-top:6px;">Notes From Your Week · ${esc(S.prettyDate())}</h2>
          </div>
          <div class="postcard-stamp" aria-hidden="true">✦<br/>ATELIER<br/>POST</div>
        </div>

        <div class="grid-2" style="gap:12px;margin:14px 0;">
          <div class="vibe-slot">
            <span class="pill pill-craft">📌 Currently Into</span>
            <div style="font-size:13px;">♫ ${esc(cur.listening || '—')}</div>
            <div style="font-size:13px;">🎬 ${esc(cur.watching || '—')}</div>
            <div style="font-size:13px;">📖 ${esc(cur.reading || '—')}</div>
            <div style="font-size:13px;">🎮 ${esc(cur.playing || '—')}</div>
          </div>
          <div class="stack" style="gap:10px;">
            <div class="vibe-slot">
              <span class="pill pill-mind">🎲 Play &amp; Curiosity</span>
              <strong>${ttrpgTurns} TTRPG turns</strong>
              <span class="text-muted" style="font-size:12.5px;">Mini-Game ${st.worldcraft?.geoScore || 0} · Trivia ${st.triviaSolved || 0} · Codex ${(st.worldcraft?.codex || []).length}</span>
            </div>
            <div class="vibe-slot">
              <span class="pill pill-body">⚽ Sports &amp; Studio</span>
              <strong>${followCount} teams · ${matchCount} match notes</strong>
              <span class="text-muted" style="font-size:12.5px;">${(st.sparks || []).length} sparks · ${photoCount} visuals · ${(st.worldcraft?.foodZine || []).length} zine entries</span>
            </div>
          </div>
        </div>

        ${topRated ? `
          <div class="oracle-answer-box" style="border-color:var(--wealth);margin-bottom:14px;">
            <span class="pill pill-wealth">★ Highlight You Loved (${'★'.repeat(topRated.stars)})</span>
            <div style="font-weight:700;font-size:15px;margin-top:4px;">${esc(topRated.title)} <span class="text-muted" style="font-weight:400;font-size:12.5px;">(${esc(topRated.kind)})</span></div>
          </div>
        ` : ''}

        <div style="display:flex;justify-content:flex-end;align-items:center;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn btn-sm" id="btn-share-postcard">📤 Share Postcard</button>
          <button type="button" class="btn btn-sm" id="btn-copy-postcard">📋 Copy</button>
          <button type="button" class="btn btn-primary btn-sm" id="btn-print-zine-pc">📘 Compile Printable Zine</button>
        </div>
      </div>
    `;

    hostEl.querySelector('#btn-share-postcard')?.addEventListener('click', () => {
      const shareUrl = location.hostname.endsWith('github.io') ? location.href.split('#')[0] : 'https://mizqt.github.io/2do/';
      if (navigator.share) {
        navigator.share({ title: 'My Atelier Week Postcard', text: summaryText, url: shareUrl }).catch(() => {});
      } else {
        navigator.clipboard?.writeText(`${summaryText}\n${shareUrl}`)
          .then(() => window.AtelierUI.toast('Postcard ready to paste to WhatsApp/Discord! 📤'))
          .catch(() => window.AtelierUI.toast('Copy unavailable on this browser.'));
      }
    });
    hostEl.querySelector('#btn-copy-postcard').addEventListener('click', () => {
      navigator.clipboard?.writeText(summaryText)
        .then(() => window.AtelierUI.toast('Postcard copied to clipboard! 📬'))
        .catch(() => window.AtelierUI.toast('Copy unavailable on this browser.'));
    });
    hostEl.querySelector('#btn-print-zine-pc').addEventListener('click', () => {
      window.AtelierZine?.openPrintableZine();
    });
  }

  /* -------------------------------------------------------
     SCRAPBOOK (ALL ♥ SAVED DAILY DISCOVERIES)
     ------------------------------------------------------- */
  function renderScrapbook(hostEl) {
    const st = S.getState();
    const items = st.scrapbook || [];
    const kinds = ['All', ...Array.from(new Set(items.map((x) => x.kind)))];
    const filtered = items.filter((x) => homeUI.scrapFilter === 'All' || x.kind === homeUI.scrapFilter);

    const cardsHTML = filtered.map((item) => `
      <div class="item-card">
        ${item.photo ? `<img src="${esc(item.photo)}" alt="${esc(item.title)}" class="zine-photo" style="height:150px;" />` : ''}
        <div class="item-top">
          <span class="pill pill-culture">♥ ${esc(item.kind)}</span>
          <button class="btn btn-ghost btn-xs text-danger" data-unscrap="${esc(item.key)}" title="Remove from Scrapbook">✕</button>
        </div>
        <h3 class="item-title">${esc(item.title)}</h3>
        ${item.subtitle ? `<div class="text-muted" style="font-size:12px;">${esc(item.subtitle)}</div>` : ''}
        ${item.body ? `<p class="item-note" style="color:var(--text);">${esc(item.body)}</p>` : ''}
        <div class="item-footer">
          <span class="text-muted" style="font-size:11.5px;">Saved ${esc(item.savedAt || '')}</span>
          ${item.url ? `<a class="ext-link-sm" href="${esc(item.url)}" target="_blank" rel="noopener noreferrer">Open Link ↗</a>` : ''}
        </div>
      </div>
    `).join('');

    const sketches = st.sketches || [];
    const foodPhotos = (st.worldcraft?.foodZine || []).filter((z) => z.photo);
    const hasAnything = filtered.length || (homeUI.scrapMode === 'corkboard' && (sketches.length || foodPhotos.length));

    const tilts = [-2.2, 1.8, -1.4, 2.3, -1.7, 1.5];
    const pinColors = ['var(--craft)', 'var(--culture)', 'var(--body)', 'var(--mind)', 'var(--wealth)'];

    const corkboardHTML = `
      <div class="corkboard-grid">
        ${filtered.filter((it) => it.photo).map((item, idx) => `
          <div class="polaroid-pin" style="--tilt:${tilts[idx % tilts.length]}deg;--pin-col:${pinColors[idx % pinColors.length]};">
            <span class="pin-dot" aria-hidden="true"></span>
            <img src="${esc(item.photo)}" alt="${esc(item.title)}" class="polaroid-img" />
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-top:8px;">
              <div class="polaroid-cap" style="margin:0;text-align:left;">📸 ${esc(item.title)}</div>
              <button class="btn btn-ghost btn-xs text-danger" data-unscrap="${esc(item.key)}" title="Unpin">✕</button>
            </div>
            ${item.body ? `<div class="text-muted" style="font-size:11.5px;margin-top:3px;">${esc(item.body)}</div>` : ''}
          </div>
        `).join('')}
        ${sketches.map((sk, idx) => `
          <div class="polaroid-pin" style="--tilt:${tilts[idx % tilts.length]}deg;--pin-col:var(--culture);">
            <span class="pin-dot" aria-hidden="true"></span>
            <img src="${esc(sk.dataUrl)}" alt="${esc(sk.title)}" class="polaroid-img" />
            <div class="polaroid-cap">🖌️ ${esc(sk.title)}</div>
          </div>
        `).join('')}
        ${foodPhotos.map((fz, idx) => `
          <div class="polaroid-pin" style="--tilt:${tilts[(idx + 2) % tilts.length]}deg;--pin-col:var(--body);">
            <span class="pin-dot" aria-hidden="true"></span>
            <img src="${esc(fz.photo)}" alt="${esc(fz.place || fz.spot || 'Food Spot')}" class="polaroid-img" />
            <div class="polaroid-cap">🍜 ${esc(fz.place || fz.spot || 'Food Spot')} · ${'★'.repeat(fz.rating || 4)}</div>
          </div>
        `).join('')}
        ${filtered.filter((it) => !it.photo).map((item, idx) => `
          <div class="sticky-pin" style="--tilt:${tilts[(idx + 1) % tilts.length]}deg;--pin-col:${pinColors[idx % pinColors.length]};">
            <span class="pin-dot" aria-hidden="true"></span>
            <div class="item-top" style="margin-bottom:4px;">
              <span class="pill" style="font-size:10.5px;padding:1px 7px;">♥ ${esc(item.kind)}</span>
              <button class="btn btn-ghost btn-xs text-danger" data-unscrap="${esc(item.key)}" title="Unpin">✕</button>
            </div>
            <div style="font-weight:700;font-size:14.5px;line-height:1.3;">${esc(item.title)}</div>
            <p class="item-note" style="color:var(--text);font-size:12.5px;margin:5px 0;">${esc((item.body || '').slice(0, 150))}${(item.body || '').length > 150 ? '…' : ''}</p>
            ${item.url ? `<a class="ext-link-sm" href="${esc(item.url)}" target="_blank" rel="noopener noreferrer" style="font-size:11.5px;">Open ↗</a>` : ''}
          </div>
        `).join('')}
      </div>
    `;

    hostEl.innerHTML = `
      <div class="open-section">
        <div class="section-head">
          <h2 class="section-heading">Your Saved Scrapbook</h2>
          <div class="filter-bar">
            <button class="btn btn-primary btn-xs" id="btn-snap-corkboard">📸 Snap Photo</button>
            <button class="btn btn-xs ${homeUI.scrapMode === 'list' ? 'btn-primary' : ''}" data-scrap-mode="list">📋 List</button>
            <button class="btn btn-xs ${homeUI.scrapMode === 'corkboard' ? 'btn-primary' : ''}" data-scrap-mode="corkboard">📌 Corkboard</button>
            ${kinds.map((k) => `<button class="filter-chip ${homeUI.scrapFilter === k ? 'active' : ''}" data-scrap-filter="${esc(k)}">${esc(k)}</button>`).join('')}
          </div>
        </div>
        ${hasAnything
          ? (homeUI.scrapMode === 'corkboard' ? corkboardHTML : `<div class="grid-2">${cardsHTML}</div>`)
          : `<div class="empty-state">Nothing saved yet.</div>`}
      </div>
    `;

    hostEl.querySelector('#btn-snap-corkboard')?.addEventListener('click', () => {
      window.AtelierUI?.openQuickCapture?.('photo');
    });

    hostEl.querySelectorAll('[data-scrap-mode]').forEach((b) => {
      b.addEventListener('click', () => {
        homeUI.scrapMode = b.dataset.scrapMode;
        S.saveNavPref('scrapMode', homeUI.scrapMode);
        renderScrapbook(hostEl);
      });
    });

    hostEl.querySelectorAll('[data-scrap-filter]').forEach((b) => {
      b.addEventListener('click', () => {
        homeUI.scrapFilter = b.dataset.scrapFilter;
        renderScrapbook(hostEl);
      });
    });

    hostEl.querySelectorAll('[data-unscrap]').forEach((b) => {
      b.addEventListener('click', () => {
        S.toggleScrapbook({ key: b.dataset.unscrap });
      });
    });
  }

  /* -------------------------------------------------------
     2. CHILL WEEKEND IDEAS & BUCKET LIST
     ------------------------------------------------------- */
  function renderRoutine(container) {
    const st = S.getState();
    const list = st.bucketList || [];
    const categories = ['All', 'Places to Go', 'Food to Try', 'Things to Make', 'Rabbit Holes', 'Just for Fun'];
    const filtered = list.filter((x) => homeUI.bucketFilter === 'All' || x.category === homeUI.bucketFilter);
    const openItems = list.filter((x) => !x.done);
    const doneCount = list.filter((x) => x.done).length;

    const catColor = (cat) => {
      if (cat === 'Places to Go') return 'pill-body';
      if (cat === 'Food to Try') return 'pill-craft';
      if (cat === 'Things to Make') return 'pill-culture';
      if (cat === 'Rabbit Holes') return 'pill-mind';
      return 'pill-wealth';
    };

    const itemsHTML = filtered.map((item) => `
      <div class="routine-item ${item.done ? 'done' : ''}">
        <button class="check-box ${item.done ? 'checked' : ''}" data-toggle-bkt="${item.id}">${item.done ? '✓' : ''}</button>
        <div class="routine-body">
          <div class="routine-title">${esc(item.title)}</div>
          <div class="routine-meta"><span class="pill ${catColor(item.category)}">${esc(item.category)}</span></div>
        </div>
        <button class="btn btn-ghost btn-xs text-danger" data-del-bkt="${item.id}" title="Remove idea">✕</button>
      </div>
    `).join('') || '<div class="empty-state">No ideas in this category yet—toss something fun in below!</div>';

    container.innerHTML = `
      <!-- Anti-Boredom Spin-the-Wheel + Weekend Roulette -->
      <section class="grid-dashboard">
        <div class="card" style="border-color:var(--culture);">
          <div class="card-header">
            <h2 class="card-title">🎡 Spin the Wheel</h2>
            <button class="btn btn-primary btn-sm" id="btn-spin-wheel" ${homeUI.wheelSpinning ? 'disabled' : ''}>
              ${homeUI.wheelSpinning ? 'Spinning…' : '🎡 Spin'}
            </button>
          </div>
          <div class="wheel-stage">
            <div class="wheel-pointer" aria-hidden="true">▼</div>
            <div class="wheel-rotator" id="wheel-rotator" style="transform:rotate(${homeUI.wheelAngle}deg);">
              ${renderWheelSVG(WHEEL_SLICES)}
            </div>
          </div>
          ${homeUI.wheelWinner ? `
            <div class="oracle-answer-box" style="margin-top:12px;border-color:var(--craft);display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
              <div>
                <div style="font-size:11.5px;color:var(--text-muted);">Picked:</div>
                <strong style="font-size:16px;color:var(--craft);">${esc(homeUI.wheelWinner.label)}</strong>
              </div>
              <button class="btn btn-primary btn-sm" id="btn-wheel-go">Go →</button>
            </div>
          ` : ''}
        </div>

        <div class="quest-banner" style="transform:none;flex-direction:column;align-items:flex-start;justify-content:center;">
          <span class="pill pill-body">✿ Weekend Bucket List Roulette</span>
          <div class="quest-title">${homeUI.weekendPick ? esc(homeUI.weekendPick.title) : 'Roll from your own Bucket List'}</div>
          <p class="quest-desc">
            ${homeUI.weekendPick
              ? `Category: ${esc(homeUI.weekendPick.category)} — go enjoy it whenever the mood hits!`
              : 'Toss places, foods, crafts, and tiny adventures onto your list below and roll one whenever you want.'}
          </p>
          <button class="btn btn-primary" id="btn-pick-weekend" ${openItems.length ? '' : 'disabled'}>🎲 Pick From My List</button>
        </div>
      </section>

      <!-- Bucket List Card -->
      <section class="card">
        <div class="card-header" style="flex-wrap:wrap;">
          <h2 class="card-title">Your Bucket List (${doneCount}/${list.length} enjoyed)</h2>
          <div class="filter-bar">
            ${categories.map((c) => `<button class="filter-chip ${homeUI.bucketFilter === c ? 'active' : ''}" data-bkt-cat="${esc(c)}">${esc(c)}</button>`).join('')}
          </div>
        </div>

        <form id="form-add-bucket" class="inline-form" style="margin-bottom:16px;">
          <input class="input" name="title" placeholder="Add a place, food, craft, or fun weekend idea..." required style="flex:1;min-width:220px;" />
          <select class="select" name="category" style="width:170px;">
            ${categories.slice(1).map((c) => `<option>${esc(c)}</option>`).join('')}
          </select>
          <button class="btn btn-primary" type="submit">+ Add Idea</button>
        </form>

        <div class="routine-list">${itemsHTML}</div>
      </section>
    `;

    container.querySelector('#btn-spin-wheel').addEventListener('click', () => {
      if (homeUI.wheelSpinning) return;
      homeUI.wheelSpinning = true;
      const sliceDeg = 360 / WHEEL_SLICES.length;
      const winIdx = Math.floor(Math.random() * WHEEL_SLICES.length);
      // Target angle so slice winIdx stops squarely under the top pointer (0 deg)
      const sliceCenter = winIdx * sliceDeg + sliceDeg / 2;
      const extraSpins = 5 * 360;
      const curMod = ((homeUI.wheelAngle % 360) + 360) % 360;
      const targetMod = (360 - sliceCenter) % 360;
      const delta = extraSpins + ((targetMod - curMod + 360) % 360);
      homeUI.wheelAngle += delta;

      const rot = container.querySelector('#wheel-rotator');
      const spinBtn = container.querySelector('#btn-spin-wheel');
      if (spinBtn) { spinBtn.disabled = true; spinBtn.textContent = 'Spinning…'; }
      if (rot) rot.style.transform = `rotate(${homeUI.wheelAngle}deg)`;

      setTimeout(() => {
        homeUI.wheelSpinning = false;
        homeUI.wheelWinner = WHEEL_SLICES[winIdx];
        renderRoutine(container);
      }, 3250);
    });

    const wheelGoBtn = container.querySelector('#btn-wheel-go');
    if (wheelGoBtn && homeUI.wheelWinner) {
      wheelGoBtn.addEventListener('click', () => homeUI.wheelWinner.go());
    }

    container.querySelector('#btn-pick-weekend').addEventListener('click', () => {
      if (!openItems.length) return;
      homeUI.weekendPick = openItems[Math.floor(Math.random() * openItems.length)];
      renderRoutine(container);
    });

    container.querySelectorAll('[data-bkt-cat]').forEach((b) => {
      b.addEventListener('click', () => {
        homeUI.bucketFilter = b.dataset.bktCat;
        renderRoutine(container);
      });
    });

    container.querySelectorAll('[data-toggle-bkt]').forEach((b) => {
      b.addEventListener('click', () => {
        S.mutate((s) => {
          const item = (s.bucketList || []).find((x) => x.id === b.dataset.toggleBkt);
          if (item) item.done = !item.done;
        });
      });
    });

    container.querySelectorAll('[data-del-bkt]').forEach((b) => {
      b.addEventListener('click', () => {
        S.mutate((s) => {
          s.bucketList = (s.bucketList || []).filter((x) => x.id !== b.dataset.delBkt);
        });
      });
    });

    container.querySelector('#form-add-bucket').addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const title = fd.get('title').trim();
      if (!title) return;
      S.mutate((s) => {
        if (!s.bucketList) s.bucketList = [];
        s.bucketList.unshift({ id: S.uid('bkt'), title, category: fd.get('category'), done: false });
      });
      window.AtelierUI.toast('Added to your Weekend Bucket List!');
    });
  }

  window.AtelierCoreViews = {
    renderDashboard,
    renderRoutine,
    setHomeTab: (t) => { homeUI.tab = t; S.saveNavPref('homeTab', t); }
  };
})();

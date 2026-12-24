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
    else if (playTab === 'geo') {
      S.markDailyLoop?.('games');
      Worldcraft.renderSingleTab(host, 'geo');
    } else Core.renderRoutine(host);
  }

  function renderStudioHub(container) {
    if (studioTab === 'film') {
      studioTab = 'vault';
      Mod.openVaultTab?.('film');
    }
    container.innerHTML = `
      <div class="home-tabs">
        <button class="home-tab ${studioTab === 'studio' ? 'active' : ''}" data-studio-tab="studio">🖌️ Creative Studio</button>
        <button class="home-tab ${studioTab === 'vault' ? 'active' : ''}" data-studio-tab="vault">📚 Books, Film &amp; Games</button>
        <button class="home-tab ${studioTab === 'zine' ? 'active' : ''}" data-studio-tab="zine">🍜 Food &amp; Brew Zine</button>
      </div>
      <div id="studio-hub-host" class="stack"></div>
    `;
    container.querySelectorAll('[data-studio-tab]').forEach((b) => {
      b.addEventListener('click', () => { studioTab = b.dataset.studioTab; S.saveNavPref('studioTab', studioTab); renderStudioHub(container); });
    });
    const host = container.querySelector('#studio-hub-host');
    if (studioTab === 'studio') Mod.renderStudio(host);
    else if (studioTab === 'vault') Mod.renderVault(host);
    else Worldcraft.renderSingleTab(host, 'zine');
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
     Sidebar "Currently Into" Personal Pinboard (v3)
     1. 1-Tap Quick-Fill Suggestions on empty slots
     2. Vibe Cycle Pill + Spoiler-Free Companion Chat (💬)
     3. Pinned-Since Age Tag + 14-Day Freshness Nudge
     4. Shareable Editorial Snapshot Card (PNG + Copy Text)
     5. Fully Customizable Slots (icons, labels, reorder, presets)
     ------------------------------------------------------- */
  const DEFAULT_CURRENTLY_SLOTS = [
    { key: 'listening', icon: '♫',  label: 'Listening to',    placeholder: 'Listening to...',    notePh: 'album, vibe, on repeat...' },
    { key: 'watching',  icon: '🎬', label: 'Watching lately', placeholder: 'Watching lately...', notePh: 'Ep 4, S2, halfway...' },
    { key: 'reading',   icon: '📖', label: 'Reading',         placeholder: 'Reading...',         notePh: 'Ch. 6, p. 120...' },
    { key: 'playing',   icon: '🎮', label: 'Playing',         placeholder: 'Playing...',         notePh: 'Act 2, 18 hrs...' },
    { key: 'obsessed',  icon: '✨', label: 'Into / Craving',  placeholder: 'Into / craving...',  notePh: 'quick note...' }
  ];

  const PRESET_CURRENTLY_SLOTS = [
    { key: 'craving',    icon: '🍜', label: 'Craving',     placeholder: 'Craving...',      notePh: 'spot, flavor, recipe...' },
    { key: 'following',  icon: '⚽', label: 'Following',   placeholder: 'Following...',    notePh: 'team, league, match...' },
    { key: 'building',   icon: '🛠️', label: 'Building',    placeholder: 'Building...',     notePh: 'milestone, stage...' },
    { key: 'brewing',    icon: '☕', label: 'Brewing',     placeholder: 'Brewing...',      notePh: 'beans, ratio, iced...' },
    { key: 'rabbithole', icon: '🧠', label: 'Rabbit Hole', placeholder: 'Rabbit hole...',  notePh: 'what sparked it...' },
    { key: 'podcast',    icon: '🎧', label: 'Podcast',     placeholder: 'Podcast...',      notePh: 'Ep #, guest...' },
    { key: 'dreaming',   icon: '✈️', label: 'Dreaming Of', placeholder: 'Dreaming of...',  notePh: 'when, why...' }
  ];

  const SLOT_ICON_CHOICES = ['♫', '🎬', '📖', '🎮', '✨', '🍜', '⚽', '🛠️', '☕', '🧠', '🎧', '✈️', '🎨', '📷', '🌱', '📚'];
  const VIBE_CYCLE = ['', '🔥 Hooked', '☕ Cozy', '🤯 Peak', '⏸ Paused'];

  function getActiveSlots(st) {
    if (Array.isArray(st.currentlySlots) && st.currentlySlots.length) return st.currentlySlots;
    return DEFAULT_CURRENTLY_SLOTS;
  }

  function formatPinAge(iso) {
    if (!iso) return null;
    const t = new Date(iso).getTime();
    if (isNaN(t)) return null;
    const days = Math.max(0, Math.floor((Date.now() - t) / 86400000));
    if (days === 0) return { label: 'today', days: 0, stale: false };
    if (days < 14) return { label: `${days}d`, days, stale: false };
    return { label: `${Math.floor(days / 7)}w`, days, stale: true };
  }

  function getQuickFillSuggestions(slotKey, st) {
    const out = [];
    const seen = new Set();
    const push = (val) => {
      const clean = String(val || '').trim();
      if (!clean) return;
      const k = clean.toLowerCase();
      if (seen.has(k)) return;
      seen.add(k);
      out.push(clean);
    };

    const vault = Array.isArray(st.vault) ? st.vault : [];
    const hist = Array.isArray(st.currentlyHistory) ? st.currentlyHistory : [];
    const cats = window.AtelierDiscoverView?.getCatalogs?.() || {};

    if (slotKey === 'watching') {
      vault.filter((v) => ['Movie', 'Series', 'Anime'].includes(v.type) && v.status !== 'Completed').forEach((v) => push(v.title));
      hist.filter((h) => h.slot === 'watching').forEach((h) => push(h.value));
      (cats.movies || []).slice(0, 6).forEach((m) => push(`${m.title} (${m.year})`));
    } else if (slotKey === 'reading') {
      vault.filter((v) => ['Book', 'Course'].includes(v.type) && v.status !== 'Completed').forEach((v) => push(v.title));
      hist.filter((h) => h.slot === 'reading').forEach((h) => push(h.value));
      (cats.history || []).slice(0, 4).forEach((h) => push(h.title));
    } else if (slotKey === 'playing') {
      vault.filter((v) => v.type === 'Game' && v.status !== 'Completed').forEach((v) => push(v.title));
      (st.gameDecks || []).forEach((d) => push(d.game));
      hist.filter((h) => h.slot === 'playing').forEach((h) => push(h.value));
    } else if (slotKey === 'listening') {
      hist.filter((h) => h.slot === 'listening').forEach((h) => push(h.value));
      (cats.music || []).slice(0, 6).forEach((m) => push(`${m.artist} — ${m.title}`));
    } else if (slotKey === 'craving' || slotKey === 'brewing') {
      (st.worldcraft?.foodZine || []).forEach((z) => push(z.title));
      (window.AtelierFoodView?.getAllFoods?.() || []).slice(0, 6).forEach((f) => push(f.name));
    } else if (slotKey === 'following') {
      (st.sports?.following || []).forEach((f) => push(f.name));
      hist.filter((h) => h.slot === 'following').forEach((h) => push(h.value));
    } else if (slotKey === 'building') {
      (st.projects || []).filter((p) => p.status !== 'Shipped').forEach((p) => push(p.title));
    } else {
      hist.filter((h) => h.slot === slotKey).forEach((h) => push(h.value));
      (st.bucketList || []).filter((b) => !b.done).forEach((b) => push(b.title));
      vault.filter((v) => v.status === 'Backlog').forEach((v) => push(v.title));
    }
    return out.slice(0, 4);
  }

  function openCurrentlyShareModal() {
    let root = document.getElementById('cur-share-modal-root');
    if (!root) {
      root = document.createElement('div');
      root.id = 'cur-share-modal-root';
      document.body.appendChild(root);
    }
    const st = S.getState();
    const slots = getActiveSlots(st);
    const cur = st.currentlyInto || {};
    const meta = st.currentlyMeta || {};
    const vibes = st.currentlyVibe || {};
    const dates = st.currentlyDates || {};
    const filled = slots
      .map((sl) => ({
        icon: sl.icon,
        label: sl.label,
        value: String(cur[sl.key] || '').trim(),
        note: String(meta[sl.key] || '').trim(),
        vibe: String(vibes[sl.key] || '').trim(),
        age: formatPinAge(dates[sl.key])
      }))
      .filter((x) => x.value);

    if (!filled.length) {
      toast('Pin at least one thing in Currently Into first! 📌');
      return;
    }

    let cardTheme = (st.theme || 'dark') === 'light' ? 'paper' : 'ink';
    const prettyDate = S.prettyDate();
    const textSnippet = [
      `📌 Currently Into — ${prettyDate}`,
      ...filled.map((f) => {
        const extras = [f.note, f.vibe].filter(Boolean).join(' · ');
        return `${f.icon} ${f.label}: ${f.value}${extras ? ` (${extras})` : ''}`;
      }),
      `— My Atelier`
    ].join('\n');

    const drawCanvas = (canvas) => {
      const W = 920;
      const rowH = 98;
      const H = 200 + filled.length * rowH + 74;
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      const isPaper = cardTheme === 'paper';
      const bg = isPaper ? '#f6f2e9' : '#181715';
      const cardBg = isPaper ? '#fffdf8' : '#21201d';
      const border = isPaper ? '#dfd6c5' : '#34322d';
      const accent = isPaper ? '#b85d38' : '#e08b5c';
      const fg = isPaper ? '#221f1b' : '#f3efe6';
      const muted = isPaper ? '#6f675b' : '#a19a8e';

      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Subtle outer editorial frame
      ctx.strokeStyle = border;
      ctx.lineWidth = 3;
      ctx.strokeRect(24, 24, W - 48, H - 48);

      // Top accent bar
      ctx.fillStyle = accent;
      ctx.fillRect(58, 58, 48, 5);

      // Header typography
      ctx.fillStyle = accent;
      ctx.font = '700 20px Montserrat, sans-serif';
      ctx.fillText('CURRENTLY INTO', 58, 98);

      ctx.fillStyle = fg;
      ctx.font = '800 38px Montserrat, sans-serif';
      ctx.fillText(st.userName ? `${st.userName}’s Rotation` : 'What’s in Rotation', 58, 146);

      ctx.fillStyle = muted;
      ctx.font = '500 18px Montserrat, sans-serif';
      ctx.fillText(prettyDate, 58, 178);

      const trimText = (str, maxW) => {
        if (ctx.measureText(str).width <= maxW) return str;
        let out = str;
        while (out.length > 1 && ctx.measureText(out + '…').width > maxW) out = out.slice(0, -1);
        return out + '…';
      };

      // Slot rows
      let y = 212;
      filled.forEach((f) => {
        ctx.fillStyle = cardBg;
        ctx.fillRect(58, y, W - 116, rowH - 14);
        ctx.fillStyle = accent;
        ctx.fillRect(58, y, 6, rowH - 14);
        ctx.strokeStyle = border;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(58, y, W - 116, rowH - 14);

        ctx.fillStyle = muted;
        ctx.font = '700 15px Montserrat, sans-serif';
        const metaRight = [f.vibe, f.age ? f.age.label : ''].filter(Boolean).join(' · ');
        ctx.fillText(`${f.icon}  ${f.label.toUpperCase()}`, 82, y + 29);
        if (metaRight) {
          ctx.textAlign = 'right';
          ctx.fillStyle = accent;
          ctx.fillText(metaRight, W - 82, y + 29);
          ctx.textAlign = 'left';
        }

        ctx.fillStyle = fg;
        ctx.font = '700 24px Montserrat, sans-serif';
        ctx.fillText(trimText(f.value, W - 180), 82, y + 61);

        if (f.note) {
          ctx.fillStyle = muted;
          ctx.font = '500 15px Montserrat, sans-serif';
          ctx.fillText(trimText(f.note, W - 180), 82, y + 81);
        }
        y += rowH;
      });

      // Footer
      ctx.fillStyle = muted;
      ctx.font = '600 15px Montserrat, sans-serif';
      ctx.fillText('MY ATELIER · PERSONAL STUDIO & CURIOSITY CLUB', 58, H - 46);
    };

    const renderModal = () => {
      root.innerHTML = `
        <div class="modal-backdrop" id="cur-share-bg" role="dialog" aria-modal="true" aria-label="Share Currently Into Snapshot">
          <div class="modal-card" style="max-width:520px;">
            <div class="modal-header">
              <h2>📤 Share Currently Into Card</h2>
              <button class="icon-btn" id="cur-share-close" aria-label="Close">✕</button>
            </div>
            <div class="modal-body" style="gap:12px;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                <div class="filter-bar">
                  <button type="button" class="filter-chip ${cardTheme === 'ink' ? 'active' : ''}" data-card-theme="ink">◐ Dark Ink</button>
                  <button type="button" class="filter-chip ${cardTheme === 'paper' ? 'active' : ''}" data-card-theme="paper">☀ Warm Paper</button>
                </div>
                <span class="text-muted" style="font-size:12px;">${filled.length} pinned</span>
              </div>
              <canvas id="cur-share-canvas" class="cur-share-canvas"></canvas>
              <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end;">
                <button type="button" class="btn btn-sm" id="btn-cur-copy-txt">📋 Copy Text</button>
                <button type="button" class="btn btn-primary btn-sm" id="btn-cur-dl-png">⬇ Download PNG</button>
              </div>
            </div>
          </div>
        </div>
      `;
      const canvas = root.querySelector('#cur-share-canvas');
      drawCanvas(canvas);

      const closeM = () => { root.innerHTML = ''; };
      root.querySelector('#cur-share-close').addEventListener('click', closeM);
      root.querySelector('#cur-share-bg').addEventListener('click', (e) => { if (e.target.id === 'cur-share-bg') closeM(); });
      root.querySelectorAll('[data-card-theme]').forEach((b) => {
        b.addEventListener('click', () => { cardTheme = b.dataset.cardTheme; renderModal(); });
      });
      root.querySelector('#btn-cur-copy-txt').addEventListener('click', () => {
        navigator.clipboard?.writeText(textSnippet)
          .then(() => toast('Copied Currently Into status 📋'))
          .catch(() => prompt('Copy status:', textSnippet));
      });
      root.querySelector('#btn-cur-dl-png').addEventListener('click', () => {
        const a = document.createElement('a');
        a.download = `currently-into-${S.todayISO()}.png`;
        a.href = canvas.toDataURL('image/png');
        a.click();
        toast('Downloaded Currently Into PNG! 🖼');
      });
    };
    renderModal();
  }

  function openCurrentlyCustomizeModal() {
    let root = document.getElementById('cur-cfg-modal-root');
    if (!root) {
      root = document.createElement('div');
      root.id = 'cur-cfg-modal-root';
      document.body.appendChild(root);
    }

    const renderModal = () => {
      const st = S.getState();
      const slots = getActiveSlots(st).map((x) => Object.assign({}, x));
      const existingKeys = new Set(slots.map((s) => s.key));
      const addablePresets = [...DEFAULT_CURRENTLY_SLOTS, ...PRESET_CURRENTLY_SLOTS].filter((p) => !existingKeys.has(p.key));

      root.innerHTML = `
        <div class="modal-backdrop" id="cur-cfg-bg" role="dialog" aria-modal="true" aria-label="Customize Currently Into Slots">
          <div class="modal-card" style="max-width:520px;">
            <div class="modal-header">
              <h2>🎛️ Customize Currently Into</h2>
              <button class="icon-btn" id="cur-cfg-close" aria-label="Close">✕</button>
            </div>
            <div class="modal-body" style="gap:14px;">
              <div class="stack" style="gap:7px;">
                <div class="field-label">Your Active Slots (${slots.length})</div>
                ${slots.map((sl, idx) => `
                  <div class="cur-cfg-row">
                    <select class="select cur-cfg-icon" data-slot-icon="${idx}" aria-label="Icon">
                      ${Array.from(new Set([sl.icon, ...SLOT_ICON_CHOICES])).map((ic) => `<option value="${ic}" ${sl.icon === ic ? 'selected' : ''}>${ic}</option>`).join('')}
                    </select>
                    <input class="input cur-cfg-label" data-slot-label="${idx}" value="${esc(sl.label)}" placeholder="Slot label..." />
                    <button type="button" class="btn btn-ghost btn-xs" data-slot-move="${idx}|-1" ${idx === 0 ? 'disabled' : ''} title="Move up">↑</button>
                    <button type="button" class="btn btn-ghost btn-xs" data-slot-move="${idx}|1" ${idx === slots.length - 1 ? 'disabled' : ''} title="Move down">↓</button>
                    <button type="button" class="btn btn-ghost btn-xs text-danger" data-slot-del="${idx}" ${slots.length <= 1 ? 'disabled' : ''} title="Remove slot">✕</button>
                  </div>
                `).join('')}
              </div>

              ${addablePresets.length ? `
                <div class="stack" style="gap:6px;">
                  <div class="field-label">1-Click Preset Slots</div>
                  <div class="filter-bar">
                    ${addablePresets.map((p) => `
                      <button type="button" class="btn btn-xs" data-slot-add-preset="${esc(p.key)}">+ ${p.icon} ${esc(p.label)}</button>
                    `).join('')}
                  </div>
                </div>
              ` : ''}

              <form id="form-cur-custom-slot" class="inline-form" style="padding-top:10px;border-top:1px solid var(--border);">
                <select class="select" name="icon" style="width:62px;padding:6px;">
                  ${SLOT_ICON_CHOICES.map((ic) => `<option>${ic}</option>`).join('')}
                </select>
                <input class="input" name="label" placeholder="Add custom slot (e.g., Learning, Cooking...)" style="flex:1;" required />
                <button type="submit" class="btn btn-primary btn-xs">+ Add</button>
              </form>

              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding-top:6px;">
                <button type="button" class="btn btn-ghost btn-xs" id="btn-cur-reset-slots">↺ Reset Defaults</button>
                <button type="button" class="btn btn-primary btn-sm" id="btn-cur-cfg-done">Done</button>
              </div>
            </div>
          </div>
        </div>
      `;

      const commitSlots = (nextSlots) => {
        S.mutate((s) => { s.currentlySlots = nextSlots; });
        renderModal();
      };

      const closeM = () => { root.innerHTML = ''; };
      root.querySelector('#cur-cfg-close').addEventListener('click', closeM);
      root.querySelector('#btn-cur-cfg-done').addEventListener('click', closeM);
      root.querySelector('#cur-cfg-bg').addEventListener('click', (e) => { if (e.target.id === 'cur-cfg-bg') closeM(); });

      root.querySelectorAll('[data-slot-icon]').forEach((sel) => {
        sel.addEventListener('change', () => {
          const i = Number(sel.dataset.slotIcon);
          slots[i].icon = sel.value;
          commitSlots(slots);
        });
      });
      root.querySelectorAll('[data-slot-label]').forEach((inp) => {
        inp.addEventListener('change', () => {
          const i = Number(inp.dataset.slotLabel);
          const lbl = inp.value.trim() || slots[i].label;
          slots[i].label = lbl;
          slots[i].placeholder = `${lbl}...`;
          commitSlots(slots);
        });
      });
      root.querySelectorAll('[data-slot-move]').forEach((b) => {
        b.addEventListener('click', () => {
          const [iStr, dStr] = b.dataset.slotMove.split('|');
          const i = Number(iStr), j = i + Number(dStr);
          if (j < 0 || j >= slots.length) return;
          const tmp = slots[i]; slots[i] = slots[j]; slots[j] = tmp;
          commitSlots(slots);
        });
      });
      root.querySelectorAll('[data-slot-del]').forEach((b) => {
        b.addEventListener('click', () => {
          if (slots.length <= 1) return;
          slots.splice(Number(b.dataset.slotDel), 1);
          commitSlots(slots);
        });
      });
      root.querySelectorAll('[data-slot-add-preset]').forEach((b) => {
        b.addEventListener('click', () => {
          const hit = [...DEFAULT_CURRENTLY_SLOTS, ...PRESET_CURRENTLY_SLOTS].find((p) => p.key === b.dataset.slotAddPreset);
          if (!hit) return;
          slots.push(Object.assign({}, hit));
          commitSlots(slots);
        });
      });
      root.querySelector('#form-cur-custom-slot').addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const lbl = String(fd.get('label') || '').trim();
        const ic = String(fd.get('icon') || '✨');
        if (!lbl) return;
        const baseKey = lbl.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'custom';
        let key = baseKey;
        let n = 2;
        while (existingKeys.has(key)) { key = `${baseKey}_${n++}`; }
        slots.push({ key, icon: ic, label: lbl, placeholder: `${lbl}...`, notePh: 'quick note...' });
        commitSlots(slots);
      });
      root.querySelector('#btn-cur-reset-slots').addEventListener('click', () => {
        commitSlots(DEFAULT_CURRENTLY_SLOTS.map((x) => Object.assign({}, x)));
        toast('Restored default 5 slots!');
      });
    };
    renderModal();
  }

  function renderSidebarProfile() {
    const st = S.getState();
    const slots = getActiveSlots(st);
    const cur = st.currentlyInto || {};
    const meta = st.currentlyMeta || {};
    const vibes = st.currentlyVibe || {};
    const dates = st.currentlyDates || {};
    const history = Array.isArray(st.currentlyHistory) ? st.currentlyHistory : [];
    // Avoid overwriting while user is actively typing inside one of the text inputs (never block button clicks!)
    const activeEl = document.activeElement;
    if (activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA') && els.profile.contains(activeEl)) return;

    const filledCount = slots.filter((sl) => (cur[sl.key] || '').trim()).length;
    const isCompact = curCompact && filledCount > 0;
    const visibleSlots = isCompact
      ? slots.filter((sl) => (cur[sl.key] || '').trim())
      : slots;

    const slotIcon = (k) => (slots.find((x) => x.key === k)?.icon || PRESET_CURRENTLY_SLOTS.find((x) => x.key === k)?.icon || DEFAULT_CURRENTLY_SLOTS.find((x) => x.key === k)?.icon || '📌');

    els.profile.innerHTML = `
      <div class="currently-header">
        <div class="currently-title">📌 Currently Into</div>
        <div class="currently-tools">
          ${filledCount > 0 ? `<button type="button" class="currently-tool-btn" id="btn-cur-share" title="Share Currently Into Snapshot Card (PNG / Copy)">📤</button>` : ''}
          ${filledCount > 0 ? `<button type="button" class="currently-tool-btn" id="btn-cur-tune" title="Refresh Today’s Picks using what you’re currently into">✨</button>` : ''}
          ${history.length > 0 ? `<button type="button" class="currently-tool-btn ${curHistoryOpen ? 'active' : ''}" id="btn-cur-history" title="Recently Into (${history.length})">↺</button>` : ''}
          <button type="button" class="currently-tool-btn" id="btn-cur-customize" title="Customize slots (icons, labels & order)">🎛</button>
          ${filledCount > 0 ? `<button type="button" class="currently-tool-btn ${!isCompact ? 'active' : ''}" id="btn-cur-compact" title="${isCompact ? 'Show all slots' : 'Compact view (hide empty slots)'}">${isCompact ? '✎' : '−'}</button>` : ''}
        </div>
      </div>

      <div class="currently-list">
        ${visibleSlots.map((sl) => {
          const val = String(cur[sl.key] || '').trim();
          const note = String(meta[sl.key] || '').trim();
          const vibe = String(vibes[sl.key] || '').trim();
          const age = val ? formatPinAge(dates[sl.key]) : null;
          const isFilled = Boolean(val);
          return `
            <div class="currently-row ${isFilled ? 'is-filled' : ''}" data-cur-row="${esc(sl.key)}">
              <div class="currently-main">
                <span class="currently-icon" title="${esc(sl.label)}">${sl.icon}</span>
                <input class="currently-input" data-cur-key="${esc(sl.key)}" value="${esc(val)}" placeholder="${esc(sl.placeholder || sl.label + '...')}" aria-label="${esc(sl.label)}" autocomplete="off" />
                ${isFilled ? `
                  <div class="currently-row-acts">
                    <button type="button" class="cur-act-btn" data-cur-similar="${esc(sl.key)}" title="Find similar recommendations">✨</button>
                    <button type="button" class="cur-act-btn" data-cur-chat="${esc(sl.key)}" title="Spoiler-free companion chat">💬</button>
                    <button type="button" class="cur-act-btn" data-cur-gift="${esc(sl.key)}" title="Send to a friend as a postcard link">🎁</button>
                    <button type="button" class="cur-act-btn" data-cur-search="${esc(sl.key)}" title="Look up in Search">🔍</button>
                    <button type="button" class="cur-act-btn cur-act-done" data-cur-done="${esc(sl.key)}" title="${['watching', 'reading', 'playing'].includes(sl.key) ? 'Mark Completed, save to Library & rate' : 'Archive to Recent History'}">✓</button>
                    <button type="button" class="cur-act-btn cur-act-clear" data-cur-clear="${esc(sl.key)}" title="Clear slot">✕</button>
                  </div>
                ` : ''}
              </div>
              ${isFilled ? `
                <div class="currently-subrow">
                  <input class="currently-meta-input" data-cur-meta="${esc(sl.key)}" value="${esc(note)}" placeholder="${esc(sl.notePh || 'progress or note...')}" aria-label="${esc(sl.label)} progress or note" />
                  <button type="button" class="currently-vibe-pill ${vibe ? 'has-vibe' : ''}" data-cur-vibe="${esc(sl.key)}" title="Tap to set vibe tag">${vibe ? esc(vibe) : '+ vibe'}</button>
                  ${age ? `<span class="currently-age ${age.stale ? 'is-stale' : ''}" title="Pinned ${age.days === 0 ? 'today' : age.days + ' days ago'}">${esc(age.label)}</span>` : ''}
                </div>
                ${age?.stale ? `
                  <div class="currently-stale-nudge">
                    <span>${age.days}d pinned — still into it?</span>
                    <button type="button" class="currently-nudge-btn" data-cur-fresh="${esc(sl.key)}">↺ Keep</button>
                  </div>
                ` : ''}
              ` : '<div class="currently-suggest-tray hidden" data-cur-sugg-for="' + esc(sl.key) + '"></div>'}
            </div>
          `;
        }).join('')}
      </div>

      ${isCompact && filledCount < slots.length ? `
        <button type="button" class="currently-expand-link" id="btn-cur-expand">+ Pin another (${slots.length - filledCount} empty)</button>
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

    els.profile.querySelector('#btn-cur-share')?.addEventListener('click', openCurrentlyShareModal);
    els.profile.querySelector('#btn-cur-customize')?.addEventListener('click', openCurrentlyCustomizeModal);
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

    // Wire inputs + 1-Tap Quick-Fill suggestions on empty slots
    els.profile.querySelectorAll('.currently-input').forEach((inp) => {
      const key = inp.dataset.curKey;
      const tray = els.profile.querySelector(`[data-cur-sugg-for="${CSS.escape(key)}"]`);

      const paintSuggestions = (filterQ = '') => {
        if (!tray) return;
        const rawList = getQuickFillSuggestions(key, S.getState());
        const q = filterQ.trim().toLowerCase();
        const items = q ? rawList.filter((x) => x.toLowerCase().includes(q)) : rawList;
        if (!items.length) {
          tray.classList.add('hidden');
          tray.innerHTML = '';
          return;
        }
        tray.innerHTML = items.map((item) => `
          <button type="button" class="cur-sugg-chip" data-pick-sugg="${esc(item)}" title="Pin ${esc(item)}">+ ${esc(item)}</button>
        `).join('');
        tray.classList.remove('hidden');
        tray.querySelectorAll('[data-pick-sugg]').forEach((chip) => {
          chip.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            inp.blur();
            S.pinCurrentlyInto?.(key, chip.dataset.pickSugg);
            toast(`Pinned "${chip.dataset.pickSugg}" 📌`);
          });
        });
      };

      if (tray) {
        inp.addEventListener('focus', () => paintSuggestions(inp.value));
        inp.addEventListener('input', () => paintSuggestions(inp.value));
        inp.addEventListener('blur', () => {
          setTimeout(() => { tray.classList.add('hidden'); }, 150);
        });
      }

      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') inp.blur(); });
      inp.addEventListener('change', () => {
        const nextVal = inp.value.trim();
        S.mutate((s) => {
          if (!s.currentlyInto) s.currentlyInto = {};
          if (!s.currentlyMeta) s.currentlyMeta = {};
          if (!s.currentlyVibe) s.currentlyVibe = {};
          if (!s.currentlyDates) s.currentlyDates = {};
          const prev = String(s.currentlyInto[key] || '').trim();
          if (prev && prev.toLowerCase() !== nextVal.toLowerCase()) {
            S.pushCurrentlyHistory?.(key, prev, s.currentlyMeta[key] || '');
          }
          s.currentlyInto[key] = nextVal;
          if (nextVal) {
            if (prev.toLowerCase() !== nextVal.toLowerCase() || !s.currentlyDates[key]) {
              s.currentlyDates[key] = new Date().toISOString();
            }
          } else {
            s.currentlyMeta[key] = '';
            s.currentlyVibe[key] = '';
            delete s.currentlyDates[key];
          }
        });
      });
    });

    els.profile.querySelectorAll('.currently-meta-input').forEach((inp) => {
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') inp.blur(); });
      inp.addEventListener('change', () => {
        const key = inp.dataset.curMeta;
        S.mutate((s) => {
          if (!s.currentlyMeta) s.currentlyMeta = {};
          s.currentlyMeta[key] = inp.value.trim();
        });
      });
    });

    els.profile.querySelectorAll('[data-cur-vibe]').forEach((b) => {
      b.addEventListener('click', () => {
        const key = b.dataset.curVibe;
        const curV = String(S.getState().currentlyVibe?.[key] || '');
        const idx = VIBE_CYCLE.indexOf(curV);
        const nextV = VIBE_CYCLE[(idx + 1) % VIBE_CYCLE.length];
        S.mutate((s) => {
          if (!s.currentlyVibe) s.currentlyVibe = {};
          s.currentlyVibe[key] = nextV;
        });
      });
    });

    els.profile.querySelectorAll('[data-cur-fresh]').forEach((b) => {
      b.addEventListener('click', () => {
        const key = b.dataset.curFresh;
        S.mutate((s) => {
          if (!s.currentlyDates) s.currentlyDates = {};
          s.currentlyDates[key] = new Date().toISOString();
        });
        toast('Kept fresh! Timer reset ↺');
      });
    });

    els.profile.querySelectorAll('[data-cur-chat]').forEach((b) => {
      b.addEventListener('click', () => {
        const key = b.dataset.curChat;
        const stNow = S.getState();
        const val = String(stNow.currentlyInto?.[key] || '').trim();
        if (!val) return;
        const note = String(stNow.currentlyMeta?.[key] || '').trim();
        const vibe = String(stNow.currentlyVibe?.[key] || '').trim();
        const sl = getActiveSlots(stNow).find((x) => x.key === key);
        const ctxBits = [
          sl ? `Slot: ${sl.label}` : '',
          note ? `Progress: ${note}` : '',
          vibe ? `Vibe: ${vibe}` : ''
        ].filter(Boolean).join(' · ');
        const promptText = `Let’s do a spoiler-free companion chat about "${val}"${ctxBits ? ` (${ctxBits})` : ''}. Share fun themes, trivia, or details to appreciate without spoiling anything ahead of where I am!`;
        window.AtelierBubble?.openWithPrompt?.(promptText);
      });
    });

    els.profile.querySelectorAll('[data-cur-similar]').forEach((b) => {
      b.addEventListener('click', () => {
        const key = b.dataset.curSimilar;
        const val = String(S.getState().currentlyInto?.[key] || '').trim();
        if (!val) return;
        window.AtelierSimilar?.openSimilarModal?.(key, val);
      });
    });

    els.profile.querySelectorAll('[data-cur-gift]').forEach((b) => {
      b.addEventListener('click', () => {
        const key = b.dataset.curGift;
        const stNow = S.getState();
        const val = String(stNow.currentlyInto?.[key] || '').trim();
        if (!val) return;
        const note = String(stNow.currentlyMeta?.[key] || '').trim();
        const kindMap = { listening: 'Music', watching: 'Movie', reading: 'Book', playing: 'Game', obsessed: 'Pick' };
        const sl = getActiveSlots(stNow).find((x) => x.key === key);
        openSendPickModal({
          title: val,
          kind: kindMap[key] || sl?.label || 'Pick',
          sub: note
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

        if (!['watching', 'reading', 'playing'].includes(key)) {
          S.pinCurrentlyInto?.(key, '');
          toast(`Archived "${val}" to Recent History ✓`);
          return;
        }

        const defaultType = key === 'watching' ? 'Movie' : key === 'playing' ? 'Game' : 'Book';
        const pillar = defaultType === 'Book' ? 'mind' : 'culture';
        let targetId = '';
        S.mutate((s) => {
          S.pushCurrentlyHistory?.(key, val, note);
          if (!s.currentlyInto) s.currentlyInto = {};
          if (!s.currentlyMeta) s.currentlyMeta = {};
          if (!s.currentlyVibe) s.currentlyVibe = {};
          if (!s.currentlyDates) s.currentlyDates = {};
          s.currentlyInto[key] = '';
          s.currentlyMeta[key] = '';
          s.currentlyVibe[key] = '';
          delete s.currentlyDates[key];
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
    const bTitle = String(st.studioName || '').trim() || 'My Atelier';
    const bSub = String(st.studioSub || '').trim() || 'Studio & Curiosity Club';
    const btEl = document.getElementById('brand-title');
    const bsEl = document.getElementById('brand-sub');
    if (btEl) btEl.textContent = bTitle;
    if (bsEl) bsEl.textContent = bSub;
    document.title = `${bTitle} — ${bSub}`;
  }

  function openStudioNameModal() {
    let root = document.getElementById('studio-name-modal-root');
    if (!root) {
      root = document.createElement('div');
      root.id = 'studio-name-modal-root';
      document.body.appendChild(root);
    }
    const st = S.getState();
    root.innerHTML = `
      <div class="modal-backdrop" id="sname-bg" role="dialog" aria-modal="true" aria-label="Rename Your Studio">
        <div class="modal-card" style="max-width:440px;">
          <div class="modal-header">
            <h2>🏷️ Custom Studio Name</h2>
            <button class="icon-btn" id="sname-close" aria-label="Close">✕</button>
          </div>
          <form id="form-studio-name" class="modal-body" style="gap:12px;">
            <p class="text-muted" style="font-size:12.5px;margin:0;">Give your personal studio its own name — saved privately on this device and synced across your devices.</p>
            <div class="field-group">
              <label class="field-label">Studio Name</label>
              <input class="input" name="studioName" value="${esc(st.studioName || '')}" placeholder="e.g., Late Night Desk, Michael’s Corner, Ruang Santai..." maxlength="32" autofocus />
            </div>
            <div class="field-group">
              <label class="field-label">Subtitle (optional)</label>
              <input class="input" name="studioSub" value="${esc(st.studioSub || '')}" placeholder="Studio & Curiosity Club" maxlength="44" />
            </div>
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:4px;">
              <button type="button" class="btn btn-ghost btn-xs" id="sname-reset">↺ Reset Default</button>
              <button type="submit" class="btn btn-primary btn-sm">Save Name</button>
            </div>
          </form>
        </div>
      </div>
    `;
    const closeM = () => { root.innerHTML = ''; };
    root.querySelector('#sname-close').addEventListener('click', closeM);
    root.querySelector('#sname-bg').addEventListener('click', (e) => { if (e.target.id === 'sname-bg') closeM(); });
    root.querySelector('#sname-reset').addEventListener('click', () => {
      S.mutate((s) => { s.studioName = ''; s.studioSub = ''; });
      closeM();
      toast('Restored name to My Atelier!');
    });
    root.querySelector('#form-studio-name').addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const nextName = String(fd.get('studioName') || '').trim();
      const nextSub = String(fd.get('studioSub') || '').trim();
      S.mutate((s) => { s.studioName = nextName; s.studioSub = nextSub; });
      closeM();
      toast(nextName ? `Renamed your studio to "${nextName}" 🏷️` : 'Restored name to My Atelier!');
    });
  }

  const TOGGLEABLE_ROOMS = [
    { id: 'search', icon: '🔍', label: 'Search', desc: 'Live guides, casts, wikis & My Stuff' },
    { id: 'play',   icon: '🎲', label: 'Play & TTRPG', desc: 'Solo TTRPG, Fantasy World, Daily Games & Wheel' },
    { id: 'body',   icon: '⚽', label: 'Sports', desc: 'Live scores, fixtures, followed teams & notes' },
    { id: 'studio', icon: '🎨', label: 'Studio & Media', desc: 'Creative Studio, Books/Film/Games & Food Zine' }
  ];

  function openRoomsModal() {
    let root = document.getElementById('rooms-modal-root');
    if (!root) {
      root = document.createElement('div');
      root.id = 'rooms-modal-root';
      document.body.appendChild(root);
    }

    const renderModal = () => {
      const st = S.getState();
      const hidden = new Set(Array.isArray(st.hiddenRooms) ? st.hiddenRooms : []);
      root.innerHTML = `
        <div class="modal-backdrop" id="rooms-bg" role="dialog" aria-modal="true" aria-label="Show or Hide Sidebar Rooms">
          <div class="modal-card" style="max-width:460px;">
            <div class="modal-header">
              <h2>🧱 Show / Hide Rooms</h2>
              <button class="icon-btn" id="rooms-close" aria-label="Close">✕</button>
            </div>
            <div class="modal-body" style="gap:12px;">
              <p class="text-muted" style="font-size:12.5px;margin:0;">Hide rooms you don’t use to keep your sidebar calm. Your data stays safe if you turn them back on later.</p>
              <div class="stack" style="gap:8px;">
                <div class="room-toggle-row is-locked">
                  <div>
                    <div style="font-weight:700;font-size:13.5px;">☀ Today</div>
                    <div class="text-muted" style="font-size:11.5px;">Home desk, news &amp; daily picks (always on)</div>
                  </div>
                  <span class="pill pill-body">Always On</span>
                </div>
                ${TOGGLEABLE_ROOMS.map((r) => {
                  const isOn = !hidden.has(r.id);
                  return `
                    <label class="room-toggle-row ${isOn ? 'is-on' : ''}">
                      <div>
                        <div style="font-weight:700;font-size:13.5px;">${r.icon} ${esc(r.label)}</div>
                        <div class="text-muted" style="font-size:11.5px;">${esc(r.desc)}</div>
                      </div>
                      <input type="checkbox" data-toggle-room="${r.id}" ${isOn ? 'checked' : ''} style="width:18px;height:18px;accent-color:var(--craft);cursor:pointer;" />
                    </label>
                  `;
                }).join('')}
              </div>
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:4px;">
                <button type="button" class="btn btn-ghost btn-xs" id="rooms-show-all">Show All Rooms</button>
                <button type="button" class="btn btn-primary btn-sm" id="rooms-done">Done</button>
              </div>
            </div>
          </div>
        </div>
      `;

      const closeM = () => { root.innerHTML = ''; };
      root.querySelector('#rooms-close').addEventListener('click', closeM);
      root.querySelector('#rooms-done').addEventListener('click', closeM);
      root.querySelector('#rooms-bg').addEventListener('click', (e) => { if (e.target.id === 'rooms-bg') closeM(); });
      root.querySelector('#rooms-show-all').addEventListener('click', () => {
        S.mutate((s) => { s.hiddenRooms = []; });
        renderModal();
        toast('All sidebar rooms visible ✓');
      });
      root.querySelectorAll('[data-toggle-room]').forEach((cb) => {
        cb.addEventListener('change', () => {
          const id = cb.dataset.toggleRoom;
          S.mutate((s) => {
            const set = new Set(Array.isArray(s.hiddenRooms) ? s.hiddenRooms : []);
            if (cb.checked) set.delete(id);
            else set.add(id);
            s.hiddenRooms = Array.from(set);
          });
          renderModal();
        });
      });
    };
    renderModal();
  }

  function mapGiftKindToVaultType(kind) {
    const k = String(kind || '').toLowerCase();
    if (/series|tv|show/.test(k)) return 'Series';
    if (/anime/.test(k)) return 'Anime';
    if (/game|play/.test(k)) return 'Game';
    if (/book|read|article|essay/.test(k)) return 'Book';
    if (/course/.test(k)) return 'Course';
    if (/movie|film|watch/.test(k)) return 'Movie';
    return 'Movie';
  }

  function mapGiftKindToSlot(kind) {
    const k = String(kind || '').toLowerCase();
    if (/music|album|single|song|listen|track/.test(k)) return 'listening';
    if (/movie|film|series|tv|show|anime|watch/.test(k)) return 'watching';
    if (/book|read|article|essay|course/.test(k)) return 'reading';
    if (/game|play/.test(k)) return 'playing';
    return 'obsessed';
  }

  function openSendPickModal(pick = {}) {
    let root = document.getElementById('gift-modal-root');
    if (!root) {
      root = document.createElement('div');
      root.id = 'gift-modal-root';
      document.body.appendChild(root);
    }
    const st = S.getState();
    const draft = {
      title: String(pick.title || '').trim(),
      kind: String(pick.kind || 'Pick').trim(),
      sub: String(pick.sub || '').trim(),
      url: String(pick.url || '').trim(),
      from: String(pick.from || st.userName || st.studioName || '').trim(),
      note: String(pick.note || '').trim()
    };

    const buildEncoded = () => S.encodeGiftPick(draft);
    const initEnc = buildEncoded();

    root.innerHTML = `
      <div class="modal-backdrop" id="gift-send-bg" role="dialog" aria-modal="true" aria-label="Send a Pick Postcard">
        <div class="modal-card" style="max-width:490px;">
          <div class="modal-header">
            <h2>🎁 Send a Pick Postcard</h2>
            <button class="icon-btn" id="gift-send-close" aria-label="Close">✕</button>
          </div>
          <div class="modal-body" style="gap:12px;">
            <div class="gift-preview-mini">
              <span class="pill pill-culture">${esc(draft.kind)}</span>
              <strong style="font-size:14.5px;">${esc(draft.title || 'Untitled Pick')}</strong>
              ${draft.sub ? `<span class="text-muted" style="font-size:12px;">${esc(draft.sub)}</span>` : ''}
            </div>
            <div class="field-group">
              <label class="field-label">From (Your Name)</label>
              <input class="input" id="gift-from-inp" value="${esc(draft.from)}" placeholder="e.g., Michael" maxlength="40" />
            </div>
            <div class="field-group">
              <label class="field-label">Personal Note (optional)</label>
              <input class="input" id="gift-note-inp" value="${esc(draft.note)}" placeholder="e.g., Watch this tonight — the ending floored me!" maxlength="200" autofocus />
            </div>
            <div class="field-group">
              <label class="field-label">Shareable Postcard Link</label>
              <input class="input mono" id="gift-url-out" value="${esc(initEnc.shareUrl)}" readonly style="font-size:11.5px;color:var(--text-muted);" />
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:space-between;align-items:center;margin-top:2px;">
              <button type="button" class="btn btn-ghost btn-xs" id="btn-gift-preview">👁 Preview Postcard</button>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <button type="button" class="btn btn-sm" id="btn-gift-native-share">📤 Share</button>
                <button type="button" class="btn btn-primary btn-sm" id="btn-gift-copy">📋 Copy Link</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    const closeM = () => { root.innerHTML = ''; };
    const urlOut = root.querySelector('#gift-url-out');
    const refreshLink = () => { urlOut.value = buildEncoded().shareUrl; };

    root.querySelector('#gift-send-close').addEventListener('click', closeM);
    root.querySelector('#gift-send-bg').addEventListener('click', (e) => { if (e.target.id === 'gift-send-bg') closeM(); });
    root.querySelector('#gift-from-inp').addEventListener('input', (e) => { draft.from = e.target.value.trim(); refreshLink(); });
    root.querySelector('#gift-note-inp').addEventListener('input', (e) => { draft.note = e.target.value.trim(); refreshLink(); });

    root.querySelector('#btn-gift-copy').addEventListener('click', () => {
      const link = buildEncoded().shareUrl;
      navigator.clipboard?.writeText(link)
        .then(() => toast('Copied Gift Postcard link! Send it to your friend 🎁'))
        .catch(() => prompt('Copy Gift Link:', link));
    });

    root.querySelector('#btn-gift-native-share').addEventListener('click', () => {
      const link = buildEncoded().shareUrl;
      const text = `${draft.from ? `${draft.from} recommends` : 'Check out'}: ${draft.title}${draft.note ? ` — "${draft.note}"` : ''}`;
      if (navigator.share) {
        navigator.share({ title: `🎁 ${draft.title}`, text, url: link }).catch(() => {});
      } else {
        navigator.clipboard?.writeText(`${text}\n${link}`)
          .then(() => toast('Copied postcard message + link! 📤'))
          .catch(() => prompt('Copy postcard:', `${text}\n${link}`));
      }
    });

    root.querySelector('#btn-gift-preview').addEventListener('click', () => {
      openIncomingGiftModal(Object.assign({}, draft));
    });
  }

  function openIncomingGiftModal(gift) {
    if (!gift || !gift.title) return;
    let root = document.getElementById('gift-modal-root');
    if (!root) {
      root = document.createElement('div');
      root.id = 'gift-modal-root';
      document.body.appendChild(root);
    }
    const safeUrl = /^https?:\/\//i.test(gift.url || '') ? gift.url : '';
    const slotKey = mapGiftKindToSlot(gift.kind);
    const slotLabels = { listening: '♫ Listening', watching: '🎬 Watching', reading: '📖 Reading', playing: '🎮 Playing', obsessed: '✨ Into / Craving' };

    root.innerHTML = `
      <div class="modal-backdrop" id="gift-in-bg" role="dialog" aria-modal="true" aria-label="Pick Postcard From a Friend">
        <div class="modal-card gift-postcard-modal" style="max-width:480px;">
          <div class="modal-header">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <span class="pill pill-culture">🎁 ${gift.from ? `From ${esc(gift.from)}` : 'Friend Pick'}</span>
              <span class="pill pill-mind">${esc(gift.kind || 'Pick')}</span>
            </div>
            <button class="icon-btn" id="gift-in-close" aria-label="Close">✕</button>
          </div>
          <div class="modal-body" style="gap:14px;">
            <div>
              <h2 class="gift-postcard-title">${esc(gift.title)}</h2>
              ${gift.sub ? `<div class="text-muted" style="font-size:13px;margin-top:3px;">${esc(gift.sub)}</div>` : ''}
            </div>
            ${gift.note ? `<blockquote class="gift-postcard-quote">“${esc(gift.note)}”</blockquote>` : ''}
            <div class="stack" style="gap:8px;padding-top:6px;border-top:1px solid var(--border);">
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <button type="button" class="btn btn-primary btn-sm" id="btn-gift-save-lib">📚 Save to My Library</button>
                <button type="button" class="btn btn-sm" id="btn-gift-pin-cur">📌 Pin to ${slotLabels[slotKey] || 'Currently Into'}</button>
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
                <button type="button" class="btn btn-ghost btn-xs" id="btn-gift-discuss">💬 Discuss</button>
                ${safeUrl ? `<a class="btn btn-ghost btn-xs" href="${esc(safeUrl)}" target="_blank" rel="noopener noreferrer">Open Link ↗</a>` : ''}
                <button type="button" class="btn btn-ghost btn-xs" id="btn-gift-dismiss" style="margin-left:auto;">Close</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    const closeM = () => {
      root.innerHTML = '';
      window.AtelierGiftPending = false;
    };
    root.querySelector('#gift-in-close').addEventListener('click', closeM);
    root.querySelector('#btn-gift-dismiss').addEventListener('click', closeM);
    root.querySelector('#gift-in-bg').addEventListener('click', (e) => { if (e.target.id === 'gift-in-bg') closeM(); });

    root.querySelector('#btn-gift-save-lib').addEventListener('click', () => {
      const vType = mapGiftKindToVaultType(gift.kind);
      const isMusic = /music|album|single|song|listen/i.test(gift.kind || '');
      S.mutate((s) => {
        if (!s.taste) s.taste = { ratings: {}, interests: [], signals: {}, onboarded: false };
        if (!Array.isArray(s.taste.friendPicks)) s.taste.friendPicks = [];
        const fKey = `${(gift.from || 'Friend').toLowerCase()}|${gift.title.toLowerCase()}`;
        if (!s.taste.friendPicks.some((x) => `${(x.from || '').toLowerCase()}|${(x.title || '').toLowerCase()}` === fKey)) {
          s.taste.friendPicks.unshift({
            id: S.uid('fp'),
            from: gift.from || 'Friend',
            kind: gift.kind || 'Pick',
            title: gift.title,
            sub: [gift.sub, gift.note].filter(Boolean).join(' — '),
            url: safeUrl
          });
        }
        if (isMusic) {
          if (!s.scrapbook) s.scrapbook = [];
          const skey = 'gift:' + gift.title.toLowerCase();
          if (!s.scrapbook.some((x) => x.key === skey)) {
            s.scrapbook.unshift({
              id: S.uid('scr'),
              key: skey,
              kind: 'Music',
              title: gift.title,
              note: [gift.from ? `From ${gift.from}` : '', gift.note || gift.sub].filter(Boolean).join(' · '),
              url: safeUrl,
              savedAt: S.prettyDate()
            });
          }
        } else {
          if (!s.vault) s.vault = [];
          const exists = s.vault.some((v) => (v.title || '').toLowerCase() === gift.title.toLowerCase());
          if (!exists) {
            s.vault.unshift({
              id: S.uid('vlt'),
              type: vType,
              pillar: vType === 'Book' || vType === 'Course' ? 'mind' : 'culture',
              title: gift.title,
              status: 'Backlog',
              progress: gift.from ? `Sent by ${gift.from}` : 'From a friend',
              rating: 0,
              takeaway: gift.note || gift.sub || ''
            });
          }
        }
      });
      closeM();
      toast(isMusic ? `Saved "${gift.title}" to Scrapbook & Friend Picks! 🎁` : `Saved "${gift.title}" to your Library! 📚`);
    });

    root.querySelector('#btn-gift-pin-cur').addEventListener('click', () => {
      S.pinCurrentlyInto?.(slotKey, gift.title, gift.from ? `From ${gift.from}` : (gift.note || ''));
      closeM();
      toast(`Pinned "${gift.title}" to ${slotLabels[slotKey] || 'Currently Into'}! 📌`);
    });

    root.querySelector('#btn-gift-discuss').addEventListener('click', () => {
      closeM();
      window.AtelierBubble?.openWithPrompt?.(`My friend${gift.from ? ' ' + gift.from : ''} recommended "${gift.title}" (${gift.kind || 'Pick'})${gift.note ? ` saying: "${gift.note}"` : ''}. Give me a quick spoiler-free rundown of what makes it special!`);
    });
  }

  function refreshHeader() {
    const meta = VIEW_META[currentView] || VIEW_META.dashboard;
    if (els.pageTitle) els.pageTitle.textContent = typeof meta.title === 'function' ? meta.title() : meta.title;
    if (els.pageSub) els.pageSub.textContent = typeof meta.sub === 'function' ? meta.sub() : meta.sub;
  }

  function render() {
    syncTheme();
    const stNow = S.getState();
    const hiddenRooms = new Set(Array.isArray(stNow.hiddenRooms) ? stNow.hiddenRooms : []);
    if (currentView !== 'dashboard' && hiddenRooms.has(currentView)) {
      currentView = 'dashboard';
    }
    renderSidebarProfile();
    refreshHeader();
    els.navList.querySelectorAll('.nav-item').forEach((btn) => {
      const v = btn.dataset.view;
      btn.classList.toggle('hidden', v !== 'dashboard' && hiddenRooms.has(v));
      btn.classList.toggle('active', v === currentView);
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
      if (wt === 'zine') {
        studioTab = 'zine';
        target = 'studio';
      } else if (wt === 'film') {
        studioTab = 'vault';
        Mod.openVaultTab?.('film');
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

  async function openSyncModal(prefillCode = '', initialTab = '') {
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
    let activeTab = initialTab || (prefillCode ? 'code' : (S.getGistConfig?.().token ? 'gist' : 'code'));

    const formatAgo = (ts) => {
      if (!ts) return 'Not yet synced';
      const sec = Math.max(0, Math.round((Date.now() - ts) / 1000));
      if (sec < 60) return 'Just now';
      if (sec < 3600) return `${Math.floor(sec / 60)}m ago`;
      if (sec < 86400) return `${Math.floor(sec / 3600)}h ago`;
      return `${Math.floor(sec / 86400)}d ago`;
    };

    const renderSyncModal = () => {
      const gCfg = S.getGistConfig ? S.getGistConfig() : {};
      const isGistConnected = Boolean(gCfg.token && gCfg.gistId);

      root.innerHTML = `
        <div class="modal-backdrop" id="sync-backdrop" role="dialog" aria-modal="true" aria-label="Sync PC and Phone">
          <div class="modal-card" style="max-width:540px;">
            <div class="modal-header">
              <h2>🔄 Sync PC ↔ Phone</h2>
              <button class="icon-btn" id="sync-close" aria-label="Close">✕</button>
            </div>
            <div class="modal-tabs" style="padding:10px 20px 0;">
              <button type="button" class="tab-btn ${activeTab === 'code' ? 'active' : ''}" data-sync-tab="code">📱 QR &amp; Sync Code</button>
              <button type="button" class="tab-btn ${activeTab === 'gist' ? 'active' : ''}" data-sync-tab="gist">☁️ Cloud Auto-Sync (Gist)${isGistConnected ? ' ✓' : ''}</button>
            </div>
            <div class="modal-body" style="gap:16px;">
              ${activeTab === 'code' ? `
                <div class="stack" style="gap:8px;">
                  <div class="field-label">1. Send From This Device</div>
                  <div class="text-muted" style="font-size:12.5px;">
                    Packs your ratings, Currently Into, Read Later, library, sports teams &amp; TTRPG stories (${syncCode.length} chars · excludes private keys).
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
              ` : (isGistConnected ? `
                <div class="stack" style="gap:10px;">
                  <div class="gist-status-box">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                      <span class="pill pill-body">☁️ Connected · @${esc(gCfg.userLogin || 'github')}</span>
                      <span class="text-muted" style="font-size:11.5px;">Last synced: ${esc(formatAgo(gCfg.lastSyncedAt))}</span>
                    </div>
                    <div class="mono text-muted" style="font-size:11.5px;margin-top:6px;">Private Gist ID: ${esc(gCfg.gistId)}</div>
                    ${gCfg.lastError ? `<div class="text-danger" style="font-size:12px;margin-top:4px;">Last notice: ${esc(gCfg.lastError)}</div>` : ''}
                  </div>
                  <label style="display:flex;align-items:center;gap:8px;font-size:13px;cursor:pointer;">
                    <input type="checkbox" id="chk-gist-auto" ${gCfg.autoSync ? 'checked' : ''} style="width:16px;height:16px;accent-color:var(--craft);" />
                    <span>Auto-sync silently in the background across PC &amp; Phone</span>
                  </label>
                  <div class="text-muted" style="font-size:12px;">
                    To link another device, paste the same GitHub Gist token on that device — My Atelier automatically finds your private <code>my-atelier-sync.json</code> gist and merges.
                  </div>
                  <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;padding-top:4px;">
                    <button type="button" class="btn btn-primary btn-sm" id="btn-gist-sync-now">🔄 Sync Now</button>
                    <button type="button" class="btn btn-sm" id="btn-gist-copy-id">📋 Copy Gist ID</button>
                    <button type="button" class="btn btn-ghost btn-xs text-danger" id="btn-gist-disconnect" style="margin-left:auto;">Disconnect</button>
                  </div>
                </div>
              ` : `
                <form id="form-gist-connect" class="stack" style="gap:10px;">
                  <div class="text-muted" style="font-size:12.5px;line-height:1.55;">
                    Silently sync PC ↔ Phone anywhere (even at a café) using a free <strong>secret GitHub Gist</strong> on your own account. Your token stays strictly inside this browser’s <code>localStorage</code> and is never exported.
                  </div>
                  <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
                    <a class="btn btn-sm" href="https://github.com/settings/tokens/new?scopes=gist&description=My%20Atelier%20Sync" target="_blank" rel="noopener noreferrer">1. Create Gist-Only Token on GitHub ↗</a>
                    <span class="text-muted" style="font-size:11.5px;">(Only <code>gist</code> scope needed)</span>
                  </div>
                  <div class="field-group">
                    <label class="field-label">2. Paste Your GitHub Token</label>
                    <input class="input mono" type="password" name="token" placeholder="ghp_... or github_pat_..." autocomplete="off" required />
                  </div>
                  <div class="field-group">
                    <label class="field-label">Existing Gist ID (optional — leave blank to auto-find or create)</label>
                    <input class="input mono" name="gistId" placeholder="Leave blank for automatic setup" />
                  </div>
                  <div id="gist-connect-err" class="text-danger hidden" style="font-size:12px;"></div>
                  <div>
                    <button type="submit" class="btn btn-primary btn-sm" id="btn-gist-connect">☁️ Connect &amp; Auto-Sync</button>
                  </div>
                </form>
              `)}
            </div>
          </div>
        </div>
      `;

      const closeSync = () => { root.innerHTML = ''; };
      root.querySelector('#sync-close').addEventListener('click', closeSync);
      root.querySelector('#sync-backdrop').addEventListener('click', (e) => { if (e.target.id === 'sync-backdrop') closeSync(); });
      root.querySelectorAll('[data-sync-tab]').forEach((b) => {
        b.addEventListener('click', () => { activeTab = b.dataset.syncTab; renderSyncModal(); });
      });

      if (activeTab === 'code') {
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
      } else if (isGistConnected) {
        root.querySelector('#chk-gist-auto')?.addEventListener('change', (e) => {
          S.saveGistConfig({ autoSync: e.target.checked });
          toast(e.target.checked ? 'Silent Gist auto-sync enabled ☁️' : 'Gist auto-sync paused (manual sync still ready)');
        });
        root.querySelector('#btn-gist-sync-now')?.addEventListener('click', async (e) => {
          const btn = e.currentTarget;
          btn.disabled = true;
          btn.textContent = '⏳ Syncing...';
          const res = await S.syncGistNow(true);
          if (res.ok) {
            window.AtelierDiscoverView?.applyPersonalTasteToPicks?.();
            toast(res.pulled ? 'Pulled & pushed latest Gist sync ✓' : 'Synced to your private Gist ✓');
          } else {
            toast(`Sync failed: ${res.error || 'Check token'}`);
          }
          renderSyncModal();
        });
        root.querySelector('#btn-gist-copy-id')?.addEventListener('click', () => {
          navigator.clipboard?.writeText(gCfg.gistId).then(() => toast('Copied Private Gist ID 📋'));
        });
        root.querySelector('#btn-gist-disconnect')?.addEventListener('click', () => {
          S.clearGistConfig();
          toast('Disconnected Gist Sync from this device (your GitHub Gist was kept safe).');
          renderSyncModal();
        });
      } else {
        root.querySelector('#form-gist-connect')?.addEventListener('submit', async (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          const token = String(fd.get('token') || '').trim();
          const gistId = String(fd.get('gistId') || '').trim();
          const btn = root.querySelector('#btn-gist-connect');
          const errEl = root.querySelector('#gist-connect-err');
          btn.disabled = true;
          btn.textContent = '⏳ Connecting...';
          errEl.classList.add('hidden');
          try {
            const res = await S.connectGistSync(token, gistId);
            window.AtelierDiscoverView?.applyPersonalTasteToPicks?.();
            toast(res.pulled ? `☁️ Connected @${res.userLogin} & merged your existing Gist!` : `☁️ Connected @${res.userLogin} — created private sync Gist!`);
            renderSyncModal();
          } catch (err) {
            errEl.textContent = String(err?.message || 'Could not connect. Check that your token has the gist permission.');
            errEl.classList.remove('hidden');
            btn.disabled = false;
            btn.textContent = '☁️ Connect & Auto-Sync';
          }
        });
      }
    };
    renderSyncModal();
  }

  const syncBtn = document.getElementById('btn-sync-devices');
  if (syncBtn) syncBtn.addEventListener('click', () => { closeTopMenu(); openSyncModal(); });

  // Auto-open Sync Import if opened via a QR sync link (#sync=ATELIER-SYNC...)
  if (location.hash && location.hash.startsWith('#sync=')) {
    const incoming = decodeURIComponent(location.hash.slice(6));
    try { history.replaceState(null, '', location.pathname + location.search); } catch {}
    setTimeout(() => openSyncModal(incoming), 250);
  }

  // Auto-open incoming Gift Postcard if opened via a shared ?gift=... link!
  try {
    const giftRaw = new URLSearchParams(location.search).get('gift');
    if (giftRaw) {
      const decodedGift = S.decodeGiftPick?.(giftRaw);
      if (decodedGift) {
        window.AtelierGiftPending = true;
        const cleanUrl = location.pathname + location.hash;
        try { history.replaceState(null, '', cleanUrl); } catch {}
        setTimeout(() => openIncomingGiftModal(decodedGift), 220);
      }
    }
  } catch {}

  const phoneBtn = document.getElementById('btn-phone-connect');
  if (phoneBtn) phoneBtn.addEventListener('click', () => { closeTopMenu(); openPhoneModal(); });

  const lockBtn = document.getElementById('btn-passcode-lock');
  if (lockBtn) lockBtn.addEventListener('click', () => { closeTopMenu(); window.AtelierLock?.openSettingsModal?.(); });

  const intBtn = document.getElementById('btn-my-interests');
  if (intBtn) intBtn.addEventListener('click', () => { closeTopMenu(); window.AtelierTaste?.openInterestPicker?.(false); });

  const sNameBtn = document.getElementById('btn-studio-name');
  if (sNameBtn) sNameBtn.addEventListener('click', () => { closeTopMenu(); openStudioNameModal(); });

  const AI_SETUP_PROVIDERS = {
    gemini: {
      name: 'Google Gemini',
      badge: 'Free Tier · Recommended',
      desc: 'Fast, warm, generous free daily quota — no credit card required.',
      keyUrl: 'https://aistudio.google.com/apikey',
      placeholder: 'AIza...',
      models: ['gemini-3.8-flash', 'gemini-3.7-flash', 'gemini-3.6-flash', 'gemini-2.5-flash']
    },
    groq: {
      name: 'Groq',
      badge: 'Ultra-Fast · Free Llama 3.3',
      desc: 'Near-instant replies powered by Llama 3.3 70B on Groq free tier.',
      keyUrl: 'https://console.groq.com/keys',
      placeholder: 'gsk_...',
      models: ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant', 'qwen-qwq-32b']
    },
    openrouter: {
      name: 'OpenRouter',
      badge: 'Multi-Model Free Tier',
      desc: 'Access free Llama 3.3, Gemma 3 & DeepSeek R1 models with one key.',
      keyUrl: 'https://openrouter.ai/keys',
      placeholder: 'sk-or-...',
      models: ['meta-llama/llama-3.3-70b-instruct:free', 'google/gemma-3-27b-it:free', 'deepseek/deepseek-r1:free']
    }
  };

  function openAiSetupModal() {
    let root = document.getElementById('ai-setup-modal-root');
    if (!root) {
      root = document.createElement('div');
      root.id = 'ai-setup-modal-root';
      document.body.appendChild(root);
    }
    const curDisc = S.getState().discussion || {};
    let provider = AI_SETUP_PROVIDERS[curDisc.provider] ? curDisc.provider : 'gemini';
    let apiKey = String(curDisc.apiKey || '').trim();
    let model = AI_SETUP_PROVIDERS[provider].models.includes(curDisc.model)
      ? curDisc.model
      : AI_SETUP_PROVIDERS[provider].models[0];
    let testState = { status: '', msg: '' }; // '' | 'testing' | 'ok' | 'err'

    const renderModal = () => {
      const cfg = AI_SETUP_PROVIDERS[provider];
      const hasSavedKey = Boolean((S.getState().discussion?.apiKey || '').trim());
      root.innerHTML = `
        <div class="modal-backdrop" id="ai-setup-bg" role="dialog" aria-modal="true" aria-label="1-Minute Free AI Brain Setup">
          <div class="modal-card" style="max-width:540px;">
            <div class="modal-header">
              <div>
                <h2 style="margin:0;">✨ 1-Minute Free AI Brain</h2>
                <div class="text-muted" style="font-size:12px;">Unlocks full AI in both <strong>Discussion Bubble</strong> &amp; <strong>Solo TTRPG GM</strong>.</div>
              </div>
              <button class="icon-btn" id="ai-setup-close" aria-label="Close">✕</button>
            </div>
            <div class="modal-body" style="gap:14px;">
              <div class="gist-status-box" style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                <span class="pill ${hasSavedKey ? 'pill-body' : 'pill-mind'}">
                  ${hasSavedKey ? `✓ Active · ${esc(AI_SETUP_PROVIDERS[S.getState().discussion?.provider || 'gemini']?.name || 'Cloud AI')}` : 'Built-in Offline & Web Mode'}
                </span>
                <span class="text-muted" style="font-size:11.5px;">Key stays strictly on this device · never synced</span>
              </div>

              <div>
                <div class="field-label" style="margin-bottom:6px;">1. Pick a Free Provider</div>
                <div class="ai-provider-row">
                  ${Object.keys(AI_SETUP_PROVIDERS).map((k) => {
                    const p = AI_SETUP_PROVIDERS[k];
                    return `
                      <button type="button" class="ai-provider-btn ${provider === k ? 'active' : ''}" data-ai-prov="${k}">
                        <strong>${esc(p.name)}</strong>
                        <span>${esc(p.badge)}</span>
                      </button>
                    `;
                  }).join('')}
                </div>
                <div class="text-muted" style="font-size:12px;margin-top:6px;">${esc(cfg.desc)}</div>
              </div>

              <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
                <a class="btn btn-sm" href="${esc(cfg.keyUrl)}" target="_blank" rel="noopener noreferrer">2. Get Free ${esc(cfg.name)} Key ↗</a>
                <span class="text-muted" style="font-size:11.5px;">Takes ~30 seconds, no credit card.</span>
              </div>

              <form id="form-ai-setup" class="stack" style="gap:10px;">
                <div class="form-grid">
                  <div class="field-group" style="grid-column:span 2;">
                    <label class="field-label">3. Paste API Key</label>
                    <input class="input mono" type="password" id="ai-key-input" value="${esc(apiKey)}" placeholder="${esc(cfg.placeholder)} (leave blank for built-in mode)" autocomplete="off" />
                  </div>
                  <div class="field-group">
                    <label class="field-label">Model</label>
                    <select class="select" id="ai-model-select">
                      ${cfg.models.map((m) => `<option value="${esc(m)}" ${model === m ? 'selected' : ''}>${esc(m)}</option>`).join('')}
                    </select>
                  </div>
                </div>
                ${testState.msg ? `<div class="${testState.status === 'ok' ? 'ai-test-ok' : testState.status === 'err' ? 'text-danger' : 'text-muted'}" style="font-size:12px;font-weight:600;">${esc(testState.msg)}</div>` : ''}
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;padding-top:4px;">
                  <div style="display:flex;gap:6px;flex-wrap:wrap;">
                    <button type="button" class="btn btn-sm" id="btn-ai-test" ${testState.status === 'testing' ? 'disabled' : ''}>${testState.status === 'testing' ? '⏳ Testing...' : '🧪 Test Key'}</button>
                    ${hasSavedKey ? '<button type="button" class="btn btn-ghost btn-xs text-danger" id="btn-ai-clear">Clear Key</button>' : ''}
                  </div>
                  <button type="submit" class="btn btn-primary btn-sm">✨ Save &amp; Unlock AI</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      `;

      const closeM = () => { root.innerHTML = ''; };
      root.querySelector('#ai-setup-close').addEventListener('click', closeM);
      root.querySelector('#ai-setup-bg').addEventListener('click', (e) => { if (e.target.id === 'ai-setup-bg') closeM(); });

      root.querySelectorAll('[data-ai-prov]').forEach((b) => {
        b.addEventListener('click', () => {
          provider = b.dataset.aiProv;
          model = AI_SETUP_PROVIDERS[provider].models[0];
          testState = { status: '', msg: '' };
          renderModal();
        });
      });

      const keyInp = root.querySelector('#ai-key-input');
      keyInp.addEventListener('input', () => { apiKey = keyInp.value.trim(); });
      const modSel = root.querySelector('#ai-model-select');
      modSel.addEventListener('change', () => { model = modSel.value; });

      root.querySelector('#btn-ai-clear')?.addEventListener('click', () => {
        apiKey = '';
        S.mutate((s) => {
          if (!s.discussion) s.discussion = { provider, apiKey: '', model, messages: [] };
          s.discussion.apiKey = '';
        });
        testState = { status: '', msg: '' };
        toast('Cleared API key — switched back to Built-in Mode.');
        renderModal();
      });

      root.querySelector('#btn-ai-test')?.addEventListener('click', async () => {
        const k = keyInp.value.trim();
        if (!k) {
          testState = { status: 'err', msg: 'Paste an API key first to test it.' };
          renderModal();
          return;
        }
        testState = { status: 'testing', msg: `Pinging ${cfg.name} (${model})...` };
        renderModal();
        try {
          if (provider === 'gemini') {
            const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(k)}`;
            const res = await fetch(url, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: 'Reply with just OK' }] }], generationConfig: { maxOutputTokens: 12 } })
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data?.error?.message || `HTTP ${res.status}`);
          } else {
            const endpoint = provider === 'groq'
              ? 'https://api.groq.com/openai/v1/chat/completions'
              : 'https://openrouter.ai/api/v1/chat/completions';
            const headers = { 'Content-Type': 'application/json', 'Authorization': `Bearer ${k}` };
            if (provider === 'openrouter') headers['X-Title'] = 'My Atelier';
            const res = await fetch(endpoint, {
              method: 'POST',
              headers,
              body: JSON.stringify({ model, messages: [{ role: 'user', content: 'Reply with just OK' }], max_tokens: 12 })
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data?.error?.message || `HTTP ${res.status}`);
          }
          testState = { status: 'ok', msg: `✓ ${cfg.name} key works! Click "Save & Unlock AI" to activate.` };
        } catch (err) {
          testState = { status: 'err', msg: `✕ Test failed: ${String(err?.message || 'Check your key or model')}` };
        }
        renderModal();
      });

      root.querySelector('#form-ai-setup').addEventListener('submit', (e) => {
        e.preventDefault();
        const finalKey = keyInp.value.trim();
        S.mutate((s) => {
          if (!s.discussion) s.discussion = { provider, apiKey: finalKey, model, messages: [] };
          s.discussion.provider = provider;
          s.discussion.apiKey = finalKey;
          s.discussion.model = model;
        });
        closeM();
        toast(finalKey ? `✨ ${cfg.name} AI unlocked for Discussion Bubble & Solo TTRPG GM!` : 'Saved — using Built-in Offline & Web Mode.');
      });
    };
    renderModal();
  }

  const roomsBtn = document.getElementById('btn-rooms-toggle');
  if (roomsBtn) roomsBtn.addEventListener('click', () => { closeTopMenu(); openRoomsModal(); });

  const aiSetupBtn = document.getElementById('btn-ai-setup');
  if (aiSetupBtn) aiSetupBtn.addEventListener('click', () => { closeTopMenu(); openAiSetupModal(); });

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
    openSendPick: openSendPickModal,
    openIncomingGift: openIncomingGiftModal,
    openRoomsModal,
    openAiSetup: openAiSetupModal,
    refreshHeader,
    refreshCurrentView: render
  };

  S.subscribe(render);
  render();
})();

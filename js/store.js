/* =========================================================
   My Atelier — Store, Persistence & Sync
   ========================================================= */

(function () {
  const STORAGE_KEY = 'atelier_os_state_v1';

  function todayISO() {
    const d = new Date();
    const off = d.getTimezoneOffset();
    const local = new Date(d.getTime() - off * 60000);
    return local.toISOString().slice(0, 10);
  }

  function prettyDate() {
    const isId = state && state.lang === 'id';
    return new Date().toLocaleDateString(isId ? 'id-ID' : undefined, {
      weekday: 'long',
      month: 'long',
      day: 'numeric'
    });
  }

  function timeGreeting() {
    const hr = new Date().getHours();
    const isId = state && state.lang === 'id';
    const nick = (state && state.userName) ? `, ${state.userName}` : '';
    if (isId) {
      if (hr < 5) return `Dini hari yang tenang${nick}`;
      if (hr < 11) return `Selamat pagi${nick}`;
      if (hr < 15) return `Selamat siang${nick}`;
      if (hr < 19) return `Selamat sore${nick}`;
      return `Selamat malam${nick}`;
    }
    if (hr < 5) return `Quiet late night${nick}`;
    if (hr < 12) return `Good morning${nick}`;
    if (hr < 17) return `Good afternoon${nick}`;
    if (hr < 21) return `Good evening${nick}`;
    return `Cozy night${nick}`;
  }

  function isWeekendNow() {
    const day = new Date().getDay();
    return day === 0 || day === 6;
  }

  function uid(prefix) {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  }

  function createStarterState() {
    const today = todayISO();
    return {
      version: 1,
      warmThemeApplied: true,
      darkComicApplied: true,
      spacesClearedV1: true,
      idLinksAddedV1: true,
      enPriorityV1: true,
      theme: 'dark',
      palette: 'sketchbook',
      lang: 'en',
      customFeeds: [],
      newsRadar: ['Premier League', 'NBA', 'Indie Games', 'History'],
      lastActiveDate: today,
      // Creative Studio Projects, Sparks & Chalk Sketches (clean slate)
      projects: [],
      sparks: [],
      sketches: [],
      // Sports Hub (clean slate)
      sports: {
        following: [],
        matchLog: [],
        clubSim: {
          name: 'Brinehaven Athletic',
          sport: 'Soccer',
          season: 1,
          matchday: 0,
          w: 0, d: 0, l: 0,
          morale: 'Scrappy Underdogs',
          events: []
        }
      },
      // Books, Film & Games Vault (clean slate)
      vault: [],
      searchHistory: [],
      savedFoodArea: '',
      weatherLoc: null, // { city, lat, lon }
      triviaSolved: 0,
      currentlyInto: {
        listening: '',
        watching: '',
        reading: '',
        playing: '',
        obsessed: ''
      },
      currentlyMeta: {
        listening: '',
        watching: '',
        reading: '',
        playing: '',
        obsessed: ''
      },
      currentlyVibe: {},
      currentlyDates: {},
      currentlySlots: [
        { key: 'listening', icon: '♫',  label: 'Listening to',    placeholder: 'Listening to...',    notePh: 'album, vibe, on repeat...' },
        { key: 'watching',  icon: '🎬', label: 'Watching lately', placeholder: 'Watching lately...', notePh: 'Ep 4, S2, halfway...' },
        { key: 'reading',   icon: '📖', label: 'Reading',         placeholder: 'Reading...',         notePh: 'Ch. 6, p. 120...' },
        { key: 'playing',   icon: '🎮', label: 'Playing',         placeholder: 'Playing...',         notePh: 'Act 2, 18 hrs...' },
        { key: 'obsessed',  icon: '✨', label: 'Into / Craving',  placeholder: 'Into / craving...',  notePh: 'quick note...' }
      ],
      currentlyHistory: [],
      scrapbook: [],
      readNews: {},
      readLater: [],
      userName: '',
      studioName: '',
      studioSub: '',
      hiddenRooms: [],
      taste: { ratings: {}, interests: [], signals: {}, onboarded: false },
      worldcraft: {
        mapName: 'The Brinehaven Archipelago',
        mapSeed: 4217,
        mapStyle: 'parchment',
        pins: [
          { id: 'pin_1', x: 0.48, y: 0.44, icon: '🗼', name: 'The Sunken Lighthouse', lore: 'Its cracked iron bell rings beneath the waves whenever a storm blows in from the east.' },
          { id: 'pin_2', x: 0.62, y: 0.56, icon: '🏰', name: 'Brinehaven Port', lore: 'A leaning harbor town of fog, salt-glass lanterns, and archive towers.' }
        ],
        geoScore: 0,
        geoStreak: 0,
        foodZine: [],
        filmTracks: [
          {
            id: 'ft_1',
            creator: 'Damien Chazelle',
            role: 'Director',
            entries: [
              { id: 'fe_1', title: 'Whiplash (2014)', rating: 5, review: 'Relentless jazz editing & unforgettable clash between ambition and obsession.', watched: true },
              { id: 'fe_2', title: 'La La Land (2016)', rating: 0, review: '', watched: false }
            ]
          }
        ],
        codex: [
          {
            id: 'cdx_1',
            title: 'Brinehaven Port',
            category: 'City',
            body: 'A leaning harbor town built on salt-crusted pilings where archivists guard drowned charts. Sailors refuse to leave the harbor whenever [[The Sunken Lighthouse]] rings at dusk, and rumors begin at [[The Lantern & Salt]].'
          },
          {
            id: 'cdx_2',
            title: 'The Sunken Lighthouse',
            category: 'Landmark',
            body: 'Half-swallowed by the black reef south of [[Brinehaven Port]]. Its cracked iron bell tolls on its own before strange tides—cartographers whisper its lantern burns with [[Moon-Ink]].'
          },
          {
            id: 'cdx_3',
            title: 'Moon-Ink',
            category: 'Relic',
            body: 'A silver-blue ink harvested from bioluminescent reef-squid. Maps drawn in Moon-Ink shift under moonlight to reveal hidden coves near [[The Sunken Lighthouse]].'
          }
        ],
        timeline: [
          { id: 'tl_1', year: 'Year 0',   era: 'Myth',         title: 'Founding of Brinehaven Pilings', desc: 'Shipwrecked cartographers lash ironwood piers above the black reef and light the first salt-glass beacons.' },
          { id: 'tl_2', year: 'Year 142', era: 'Catastrophe',  title: 'The Cracking of the Iron Bell',  desc: 'A midnight storm swallows the outer spire; ever since, low tides carry faint chimes from beneath the harbor.' },
          { id: 'tl_3', year: 'Year 310', era: 'Discovery',    title: 'First Harvest of Moon-Ink',      desc: 'Harbor archivists discover squid ink that rewrites old sea charts under a waning moon.' }
        ]
      },
      gameDecks: [],
      bucketList: [
        { id: 'bkt_1', title: 'Golden hour photo-walk in a new neighborhood', category: 'Places to Go', done: false },
        { id: 'bkt_2', title: 'Try a cozy late-night ramen or noodle spot', category: 'Food to Try', done: false },
        { id: 'bkt_3', title: 'Play a 30-minute Solo TTRPG one-shot adventure', category: 'Just for Fun', done: false },
        { id: 'bkt_4', title: 'Make a mini zine, sketch, or beat inspired by a movie', category: 'Things to Make', done: false }
      ],
      ttrpg: {
        activeCampaignId: '',
        campaigns: []
      },
      newsLinks: [
        { id: 'lnk_1', title: 'NPR Text-Only Short News', url: 'https://text.npr.org/', category: 'Short News', desc: 'Ultra-fast, distraction-free daily world headlines.' },
        { id: 'lnk_2', title: '68k.news / Reuters Digest', url: 'https://www.reuters.com/world/', category: 'Short News', desc: 'Straightforward global news briefings without fluff.' },
        { id: 'lnk_3', title: 'Hacker News', url: 'https://news.ycombinator.com/', category: 'Science & Tech', desc: 'Top tech, maker projects, essays, and indie software.' },
        { id: 'lnk_4', title: 'Quanta Magazine', url: 'https://www.quantamagazine.org/', category: 'Science & Tech', desc: 'Fascinating math, physics, biology, and computer science stories.' },
        { id: 'lnk_natgeo', title: 'National Geographic', url: 'https://www.nationalgeographic.com/', category: 'History & Deep Reads', desc: 'Nature, science, wildlife, history, and exploration photography.' },
        { id: 'lnk_5', title: 'Atlas Obscura', url: 'https://www.atlasobscura.com/', category: 'History & Deep Reads', desc: 'Hidden wonders, strange history, and forgotten places worldwide.' },
        { id: 'lnk_6', title: 'Smithsonian History', url: 'https://www.smithsonianmag.com/history/', category: 'History & Deep Reads', desc: 'Deep dives into world history, archaeology, and culture.' },
        { id: 'lnk_7', title: 'Colossal (Art & Visual Culture)', url: 'https://www.thisiscolossal.com/', category: 'Creative & Art', desc: 'Daily photography, illustration, craft, and visual inspiration.' },
        { id: 'lnk_8', title: 'Aeon Essays', url: 'https://aeon.co/', category: 'History & Deep Reads', desc: 'Big ideas across philosophy, history, psychology, and art.' },
        { id: 'lnk_9', title: 'Open Culture', url: 'https://www.openculture.com/', category: 'Creative & Art', desc: 'Free classic films, audiobooks, art archives, and creative history.' },
        { id: 'lnk_10', title: 'Eurogamer / Indie Games', url: 'https://www.eurogamer.net/', category: 'Culture & Games', desc: 'Game design analysis, reviews, and industry news.' },
        { id: 'lnk_id1', title: 'BBC News Indonesia', url: 'https://www.bbc.com/indonesia', category: '🇮🇩 Indonesia', desc: 'Berita Indonesia, dunia, dan cerita budaya mendalam berbahasa Indonesia.' },
        { id: 'lnk_id2', title: 'Historia.id', url: 'https://historia.id/', category: '🇮🇩 Indonesia', desc: 'Majalah sejarah populer Indonesia & kisah unik Nusantara.' },
        { id: 'lnk_id3', title: 'Tirto.id', url: 'https://tirto.id/', category: '🇮🇩 Indonesia', desc: 'Jurnalisme mendalam, analisis data, dan esai budaya Indonesia.' },
        { id: 'lnk_id4', title: 'Tempo.co', url: 'https://www.tempo.co/', category: '🇮🇩 Indonesia', desc: 'Berita nasional, investigasi, dan perkembangan terkini di Indonesia.' }
      ]
    };
  }

  let state = loadState();
  const listeners = new Set();
  let diskSaveTimer = null;
  let diskSynced = false;

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createStarterState();
      const parsed = JSON.parse(raw);
      const merged = Object.assign(createStarterState(), parsed);
      if (!parsed.darkComicApplied) {
        merged.theme = 'dark';
        merged.darkComicApplied = true;
      }
      if (!parsed.spacesClearedV1) {
        merged.projects = [];
        merged.sparks = [];
        merged.activities = [];
        merged.vault = [];
        merged.transactions = [];
        merged.savingsGoals = [];
        merged.spacesClearedV1 = true;
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(merged)); } catch {}
      }
      if (!parsed.idLinksAddedV1) {
        const idExtras = [
          { id: 'lnk_id1', title: 'BBC News Indonesia', url: 'https://www.bbc.com/indonesia', category: '🇮🇩 Indonesia', desc: 'Berita Indonesia, dunia, dan cerita budaya mendalam berbahasa Indonesia.' },
          { id: 'lnk_id2', title: 'Historia.id', url: 'https://historia.id/', category: '🇮🇩 Indonesia', desc: 'Majalah sejarah populer Indonesia & kisah unik Nusantara.' },
          { id: 'lnk_id3', title: 'Tirto.id', url: 'https://tirto.id/', category: '🇮🇩 Indonesia', desc: 'Jurnalisme mendalam, analisis data, dan esai budaya Indonesia.' },
          { id: 'lnk_id4', title: 'Tempo.co', url: 'https://www.tempo.co/', category: '🇮🇩 Indonesia', desc: 'Berita nasional, investigasi, dan perkembangan terkini di Indonesia.' }
        ];
        merged.newsLinks = [...(merged.newsLinks || []).filter((l) => !String(l.id).startsWith('lnk_id')), ...idExtras];
        merged.idLinksAddedV1 = true;
      }
      if (!parsed.enPriorityV1) {
        // Ensure English links appear first before Indonesian sources
        const links = merged.newsLinks || [];
        const enLinks = links.filter((l) => l.category !== '🇮🇩 Indonesia');
        const idLinks = links.filter((l) => l.category === '🇮🇩 Indonesia');
        merged.newsLinks = [...enLinks, ...idLinks];
        merged.enPriorityV1 = true;
      }
      // Drop retired RPG XP & routine bloat from older saved profiles
      delete merged.xp;
      delete merged.routines;
      delete merged.routineCompletions;
      return merged;
    } catch {
      return createStarterState();
    }
  }

  function updateDiskBadge(label) {
    const el = document.getElementById('disk-sync-badge');
    if (el) el.textContent = label;
  }

  function isStaticHost() {
    return location.protocol === 'file:' || location.hostname.endsWith('.github.io');
  }

  function pushToDisk() {
    const gCfg = getGistConfig();
    if (isStaticHost() || (location.protocol !== 'http:' && location.protocol !== 'https:')) {
      updateDiskBadge(gCfg.token && gCfg.autoSync ? '☁️ Gist auto-sync' : '☁️ Saved on this device');
      return;
    }
    if (window.AtelierLock && window.AtelierLock.isLocked()) return;
    clearTimeout(diskSaveTimer);
    diskSaveTimer = setTimeout(() => {
      state._updatedAt = Date.now();
      const hdrs = Object.assign({ 'Content-Type': 'application/json' }, window.AtelierLock?.getPinHeader?.() || {});
      fetch('/api/state', {
        method: 'POST',
        headers: hdrs,
        body: JSON.stringify(state)
      }).then((r) => (r.ok ? r.json() : null)).then((res) => {
        if (!res) return;
        if (res.ok) {
          diskSynced = true;
          updateDiskBadge(res.cloudSync ? '☁️ Synced to cloud' : '💾 Saved to disk');
        } else if (res.cloudSync === false) {
          updateDiskBadge('☁️ Saved in browser');
        }
      }).catch(() => {});
    }, 550);
  }

  function syncFromDiskOnBoot(silent = false) {
    const gCfg = getGistConfig();
    if (isStaticHost() || (location.protocol !== 'http:' && location.protocol !== 'https:')) {
      updateDiskBadge(gCfg.token && gCfg.autoSync ? '☁️ Gist auto-sync' : '☁️ Saved on this device');
      return Promise.resolve(false);
    }
    if (window.AtelierLock && window.AtelierLock.isLocked()) return Promise.resolve(false);
    const hdrs = window.AtelierLock?.getPinHeader?.() || {};
    return fetch('/api/state', { cache: 'no-store', headers: hdrs })
      .then((r) => (r.ok ? r.json() : null))
      .then((res) => {
        if (!res) return false;
        if (res.exists && res.state && (res.state._updatedAt || 0) > (state._updatedAt || 0)) {
          state = Object.assign(createStarterState(), res.state);
          try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {}
          diskSynced = true;
          updateDiskBadge(res.cloudSync ? '☁️ Synced (Cloud)' : '💾 Synced (PC ↔ Phone)');
          listeners.forEach((fn) => fn(state));
          return true;
        } else if (res.cloudSync === false) {
          updateDiskBadge('☁️ Saved in browser');
        } else if (!silent) {
          // Mirror current browser state onto atelier-data.json right away
          pushToDisk();
        }
        return false;
      })
      .catch(() => false);
  }

  // Auto-sync across Phone & PC whenever you return to the tab/app
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      syncFromDiskOnBoot(true);
      syncGistOnBoot(true);
    }
  });
  window.addEventListener('focus', () => {
    syncFromDiskOnBoot(true);
    syncGistOnBoot(true);
  });

  let suppressGistPush = false;

  function saveState() {
    state._updatedAt = Date.now();
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.error('Failed to save Atelier OS state:', e);
    }
    pushToDisk();
    if (!suppressGistPush) scheduleGistPush();
  }

  function notify() {
    saveState();
    listeners.forEach((fn) => fn(state));
  }

  function subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  function escapeHTML(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function toggleScrapbook(entry) {
    if (!state.scrapbook) state.scrapbook = [];
    const idx = state.scrapbook.findIndex((x) => x.key === entry.key);
    if (idx >= 0) {
      state.scrapbook.splice(idx, 1);
      notify();
      return false;
    } else {
      state.scrapbook.unshift(Object.assign({ id: uid('scr'), savedAt: prettyDate() }, entry));
      notify();
      return true;
    }
  }

  function isScrapbooked(key) {
    return Array.isArray(state.scrapbook) && state.scrapbook.some((x) => x.key === key);
  }

  const NAV_PREFS_KEY = 'atelier_nav_prefs_v1';
  function getNavPref(key, fallback) {
    try {
      const obj = JSON.parse(localStorage.getItem(NAV_PREFS_KEY) || '{}');
      return obj[key] !== undefined ? obj[key] : fallback;
    } catch { return fallback; }
  }
  function saveNavPref(key, val) {
    try {
      const obj = JSON.parse(localStorage.getItem(NAV_PREFS_KEY) || '{}');
      obj[key] = val;
      localStorage.setItem(NAV_PREFS_KEY, JSON.stringify(obj));
    } catch {}
  }

  function resizeImageFile(file, maxW, cb) {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxW / img.width);
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * scale);
        c.height = Math.round(img.height * scale);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        cb(c.toDataURL('image/jpeg', 0.78));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  function pushCurrentlyHistory(slot, value, note = '') {
    const cleanVal = String(value || '').trim();
    if (!cleanVal) return;
    if (!Array.isArray(state.currentlyHistory)) state.currentlyHistory = [];
    state.currentlyHistory = state.currentlyHistory.filter(
      (h) => !(h.slot === slot && String(h.value || '').toLowerCase() === cleanVal.toLowerCase())
    );
    state.currentlyHistory.unshift({
      id: uid('curh'),
      slot,
      value: cleanVal,
      note: String(note || '').trim(),
      date: prettyDate()
    });
    if (state.currentlyHistory.length > 10) state.currentlyHistory.length = 10;
  }

  function pinCurrentlyInto(slot, value, note = null, vibe = null) {
    if (!slot || typeof slot !== 'string') return;
    if (!state.currentlyInto) state.currentlyInto = { listening: '', watching: '', reading: '', playing: '', obsessed: '' };
    if (!state.currentlyMeta) state.currentlyMeta = {};
    if (!state.currentlyVibe) state.currentlyVibe = {};
    if (!state.currentlyDates) state.currentlyDates = {};
    const prev = String(state.currentlyInto[slot] || '').trim();
    const next = String(value || '').trim();
    if (prev && prev.toLowerCase() !== next.toLowerCase()) {
      pushCurrentlyHistory(slot, prev, state.currentlyMeta[slot] || '');
    }
    state.currentlyInto[slot] = next;
    if (next) {
      if (prev.toLowerCase() !== next.toLowerCase() || !state.currentlyDates[slot]) {
        state.currentlyDates[slot] = new Date().toISOString();
      }
      if (note !== null) state.currentlyMeta[slot] = String(note || '').trim();
      if (vibe !== null) state.currentlyVibe[slot] = String(vibe || '').trim();
    } else {
      state.currentlyMeta[slot] = '';
      state.currentlyVibe[slot] = '';
      delete state.currentlyDates[slot];
    }
    notify();
  }

  function newsReadKey(title) {
    return `${todayISO()}::${String(title || '').trim().toLowerCase().slice(0, 90)}`;
  }

  function isNewsRead(title) {
    if (!title) return false;
    return Boolean(state.readNews && state.readNews[newsReadKey(title)]);
  }

  function toggleReadNews(title, forceRead = null) {
    if (!title) return false;
    if (!state.readNews) state.readNews = {};
    const k = newsReadKey(title);
    const next = forceRead === null ? !state.readNews[k] : Boolean(forceRead);
    if (next) state.readNews[k] = Date.now();
    else delete state.readNews[k];
    // Prune stale days automatically so storage stays tiny
    const prefix = todayISO() + '::';
    Object.keys(state.readNews).forEach((key) => {
      if (!key.startsWith(prefix)) delete state.readNews[key];
    });
    notify();
    return next;
  }

  function isInReadLater(urlOrTitle) {
    const q = String(urlOrTitle || '').trim().toLowerCase();
    if (!q) return false;
    return (state.readLater || []).some((x) => (x.url || '').toLowerCase() === q || (x.title || '').toLowerCase() === q);
  }

  function toggleReadLater({ title, url = '', source = '', summary = '' }) {
    if (!title) return false;
    if (!Array.isArray(state.readLater)) state.readLater = [];
    const lowUrl = String(url || '').trim().toLowerCase();
    const lowTitle = String(title || '').trim().toLowerCase();
    const idx = state.readLater.findIndex((x) => (lowUrl && (x.url || '').toLowerCase() === lowUrl) || (x.title || '').toLowerCase() === lowTitle);
    if (idx >= 0) {
      state.readLater.splice(idx, 1);
      notify();
      return false;
    }
    state.readLater.unshift({
      id: uid('rl'),
      title: String(title).trim(),
      url: String(url || '').trim(),
      source: String(source || '').trim(),
      summary: String(summary || '').trim().slice(0, 220),
      done: false,
      addedAt: prettyDate()
    });
    notify();
    return true;
  }

  function toggleReadLaterDone(id) {
    const it = (state.readLater || []).find((x) => x.id === id);
    if (it) { it.done = !it.done; notify(); }
  }

  function removeReadLater(id) {
    state.readLater = (state.readLater || []).filter((x) => x.id !== id);
    notify();
  }

  function bytesToBase64Url(bytes) {
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function base64UrlToBytes(b64) {
    const pad = b64.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((b64.length + 3) % 4);
    const bin = atob(pad);
    const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return arr;
  }

  /* -------------------------------------------------------
     Quiet Today's Loop Tracker (resets daily, zero streaks!)
     ------------------------------------------------------- */
  const DAILY_LOOP_KEY = 'atelier_daily_loop_v1';

  function getDailyLoop() {
    const today = todayISO();
    const blank = { date: today, news: false, picks: false, games: false, prompt: false };
    try {
      const saved = JSON.parse(localStorage.getItem(DAILY_LOOP_KEY) || 'null');
      if (saved && saved.date === today) return Object.assign(blank, saved);
    } catch {}
    return blank;
  }

  function markDailyLoop(step) {
    if (!['news', 'picks', 'games', 'prompt'].includes(step)) return getDailyLoop();
    const cur = getDailyLoop();
    if (!cur[step]) {
      cur[step] = true;
      try { localStorage.setItem(DAILY_LOOP_KEY, JSON.stringify(cur)); } catch {}
    }
    return cur;
  }

  /* -------------------------------------------------------
     Shareable "Send a Pick" Postcard Codec (?gift=...)
     ------------------------------------------------------- */
  function encodeGiftPick(pick = {}) {
    const clean = {
      t: String(pick.title || '').trim().slice(0, 120),
      k: String(pick.kind || 'Pick').trim().slice(0, 32),
      s: String(pick.sub || '').trim().slice(0, 100),
      n: String(pick.note || '').trim().slice(0, 220),
      f: String(pick.from || '').trim().slice(0, 40),
      u: String(pick.url || '').trim().slice(0, 240)
    };
    Object.keys(clean).forEach((k) => { if (!clean[k]) delete clean[k]; });
    const code = bytesToBase64Url(new TextEncoder().encode(JSON.stringify(clean)));
    const isPublic = location.protocol.startsWith('http') && !/^(localhost|127\.0\.0\.1|192\.168\.|10\.|172\.)/.test(location.hostname);
    const localBase = location.protocol.startsWith('http') ? (location.origin + location.pathname) : 'https://mizqt.github.io/2do/';
    const publicBase = isPublic ? localBase : 'https://mizqt.github.io/2do/';
    return {
      code,
      shareUrl: `${publicBase}?gift=${encodeURIComponent(code)}`,
      localUrl: `${localBase}?gift=${encodeURIComponent(code)}`
    };
  }

  function decodeGiftPick(raw) {
    try {
      const clean = String(raw || '').trim();
      if (!clean) return null;
      const bytes = base64UrlToBytes(clean);
      const obj = JSON.parse(new TextDecoder().decode(bytes));
      if (!obj || !obj.t) return null;
      return {
        title: String(obj.t || '').trim().slice(0, 120),
        kind: String(obj.k || 'Pick').trim().slice(0, 32),
        sub: String(obj.s || '').trim().slice(0, 100),
        note: String(obj.n || '').trim().slice(0, 220),
        from: String(obj.f || '').trim().slice(0, 40),
        url: String(obj.u || '').trim().slice(0, 240)
      };
    } catch {
      return null;
    }
  }

  /* -------------------------------------------------------
     Sync Snapshot + Private GitHub Gist Auto-Sync (Local-Only Token)
     ------------------------------------------------------- */
  const GIST_SYNC_KEY = 'atelier_gist_sync_v1';
  const GIST_FILENAME = 'my-atelier-sync.json';
  let gistPushTimer = null;
  let gistLastPullAt = 0;

  function getGistConfig() {
    try {
      const obj = JSON.parse(localStorage.getItem(GIST_SYNC_KEY) || 'null');
      if (obj && typeof obj === 'object') return obj;
    } catch {}
    return { token: '', gistId: '', userLogin: '', autoSync: false, lastSyncedAt: 0, lastRemoteTs: 0, lastError: '' };
  }

  function saveGistConfig(patch) {
    const next = Object.assign(getGistConfig(), patch);
    try { localStorage.setItem(GIST_SYNC_KEY, JSON.stringify(next)); } catch {}
    return next;
  }

  function clearGistConfig() {
    clearTimeout(gistPushTimer);
    try { localStorage.removeItem(GIST_SYNC_KEY); } catch {}
    updateDiskBadge(isStaticHost() ? '☁️ Saved on this device' : '💾 Saved to disk');
  }

  function buildSyncSnapshot() {
    // Strip large binary photos/sketches & private API keys/tokens so Sync Codes & Gists stay compact and safe
    const cleanCampaigns = Array.isArray(state.ttrpg?.campaigns)
      ? state.ttrpg.campaigns.map((c) => Object.assign({}, c, {
          character: Object.assign({}, c.character || {}, { portrait: '' })
        }))
      : [];
    return {
      v: 1,
      ts: Date.now(),
      userName: state.userName || '',
      studioName: state.studioName || '',
      studioSub: state.studioSub || '',
      hiddenRooms: Array.isArray(state.hiddenRooms) ? state.hiddenRooms.slice(0, 6) : [],
      theme: state.theme,
      palette: state.palette,
      lang: state.lang,
      currentlyInto: state.currentlyInto || { listening: '', watching: '', reading: '', playing: '', obsessed: '' },
      currentlyMeta: state.currentlyMeta || {},
      currentlyVibe: state.currentlyVibe || {},
      currentlyDates: state.currentlyDates || {},
      currentlySlots: Array.isArray(state.currentlySlots) ? state.currentlySlots.slice(0, 10) : null,
      currentlyHistory: (state.currentlyHistory || []).slice(0, 10),
      taste: state.taste || {},
      readLater: (state.readLater || []).slice(0, 60),
      newsRadar: (state.newsRadar || []).slice(0, 20),
      customFeeds: (state.customFeeds || []).slice(0, 20),
      vault: (state.vault || []).slice(0, 80),
      bucketList: (state.bucketList || []).slice(0, 50),
      projects: (state.projects || []).slice(0, 40),
      sparks: (state.sparks || []).slice(0, 50),
      gameDecks: (state.gameDecks || []).slice(0, 20),
      sports: state.sports || {},
      ttrpg: { activeCampaignId: state.ttrpg?.activeCampaignId || '', campaigns: cleanCampaigns },
      scrapbook: (state.scrapbook || []).filter((x) => !x.photo).slice(0, 80)
    };
  }

  function applySyncSnapshot(snap, mode = 'merge', opts = {}) {
    if (!snap || snap.v !== 1) throw new Error('Unsupported sync version');

    const mergeByKey = (incoming = [], existing = [], keyFn) => {
      const map = new Map();
      existing.forEach((x) => map.set(keyFn(x), x));
      incoming.forEach((x) => map.set(keyFn(x), x));
      return Array.from(map.values());
    };

    if (mode === 'replace') {
      state = Object.assign(createStarterState(), state, snap, {
        // Keep device's local photos/sketches & API key intact!
        sketches: state.sketches || [],
        discussion: state.discussion || createStarterState().discussion
      });
    } else {
      if (snap.userName) state.userName = snap.userName;
      if (snap.studioName) state.studioName = snap.studioName;
      if (snap.studioSub) state.studioSub = snap.studioSub;
      if (Array.isArray(snap.hiddenRooms)) state.hiddenRooms = snap.hiddenRooms.slice(0, 6);
      if (snap.theme) state.theme = snap.theme;
      if (snap.palette) state.palette = snap.palette;
      if (snap.lang) state.lang = snap.lang;
      const cur = Object.assign({ listening: '', watching: '', reading: '', playing: '', obsessed: '' }, state.currentlyInto || {});
      const curMeta = Object.assign({}, state.currentlyMeta || {});
      const curVibe = Object.assign({}, state.currentlyVibe || {});
      const curDates = Object.assign({}, state.currentlyDates || {});
      Object.keys(snap.currentlyInto || {}).forEach((k) => {
        if (snap.currentlyInto?.[k]) cur[k] = snap.currentlyInto[k];
      });
      Object.keys(snap.currentlyMeta || {}).forEach((k) => {
        if (snap.currentlyMeta?.[k]) curMeta[k] = snap.currentlyMeta[k];
      });
      Object.keys(snap.currentlyVibe || {}).forEach((k) => {
        if (snap.currentlyVibe?.[k]) curVibe[k] = snap.currentlyVibe[k];
      });
      Object.keys(snap.currentlyDates || {}).forEach((k) => {
        if (snap.currentlyDates?.[k]) curDates[k] = snap.currentlyDates[k];
      });
      state.currentlyInto = cur;
      state.currentlyMeta = curMeta;
      state.currentlyVibe = curVibe;
      state.currentlyDates = curDates;
      if (Array.isArray(snap.currentlySlots) && snap.currentlySlots.length) {
        state.currentlySlots = snap.currentlySlots.slice(0, 10);
      }
      if (Array.isArray(snap.currentlyHistory)) {
        state.currentlyHistory = mergeByKey(snap.currentlyHistory, state.currentlyHistory || [], (x) => `${x.slot}|${(x.value || '').toLowerCase()}`).slice(0, 10);
      }
      state.taste = {
        ratings: Object.assign({}, state.taste?.ratings || {}, snap.taste?.ratings || {}),
        interests: Array.from(new Set([...(state.taste?.interests || []), ...(snap.taste?.interests || [])])),
        signals: Object.assign({}, state.taste?.signals || {}, snap.taste?.signals || {}),
        dismissed: Object.assign({}, state.taste?.dismissed || {}, snap.taste?.dismissed || {}),
        friendPicks: mergeByKey(snap.taste?.friendPicks || [], state.taste?.friendPicks || [], (x) => `${x.from}|${x.title}`),
        customBoosts: Array.from(new Set([...(state.taste?.customBoosts || []), ...(snap.taste?.customBoosts || [])])),
        customMutes: Array.from(new Set([...(state.taste?.customMutes || []), ...(snap.taste?.customMutes || [])])),
        exploration: snap.taste?.exploration || state.taste?.exploration || 'balanced',
        onboarded: true
      };
      state.readLater = mergeByKey(snap.readLater || [], state.readLater || [], (x) => (x.url || x.title || '').toLowerCase());
      state.newsRadar = Array.from(new Set([...(snap.newsRadar || []), ...(state.newsRadar || [])]));
      state.customFeeds = mergeByKey(snap.customFeeds || [], state.customFeeds || [], (x) => x.url);
      state.vault = mergeByKey(snap.vault || [], state.vault || [], (x) => (x.title || '').toLowerCase());
      state.bucketList = mergeByKey(snap.bucketList || [], state.bucketList || [], (x) => (x.title || '').toLowerCase());
      state.projects = mergeByKey(snap.projects || [], state.projects || [], (x) => (x.title || '').toLowerCase());
      state.sparks = mergeByKey(snap.sparks || [], state.sparks || [], (x) => (x.text || '').slice(0, 60).toLowerCase());
      state.gameDecks = mergeByKey(snap.gameDecks || [], state.gameDecks || [], (x) => x.id);
      state.scrapbook = mergeByKey(snap.scrapbook || [], state.scrapbook || [], (x) => x.key || x.title);
      if (snap.ttrpg?.campaigns?.length) {
        const mergedCamps = mergeByKey(snap.ttrpg.campaigns, state.ttrpg?.campaigns || [], (c) => c.id);
        state.ttrpg = { activeCampaignId: snap.ttrpg.activeCampaignId || mergedCamps[0]?.id || '', campaigns: mergedCamps };
      }
      if (snap.sports) {
        state.sports = Object.assign({}, state.sports || {}, snap.sports, {
          following: mergeByKey(snap.sports.following || [], state.sports?.following || [], (x) => (x.name || '').toLowerCase()),
          matchLog: mergeByKey(snap.sports.matchLog || [], state.sports?.matchLog || [], (x) => x.id)
        });
      }
    }
    suppressGistPush = Boolean(opts.skipGistPush);
    try { notify(); } finally { suppressGistPush = false; }
    return snap;
  }

  async function gistApi(path, token, opts = {}) {
    const res = await fetch(`https://api.github.com${path}`, {
      method: opts.method || 'GET',
      cache: 'no-store',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/vnd.github+json',
        'Content-Type': 'application/json'
      },
      body: opts.body ? JSON.stringify(opts.body) : undefined
    });
    if (!res.ok) {
      let msg = `GitHub API ${res.status}`;
      try { const j = await res.json(); if (j?.message) msg = j.message; } catch {}
      throw new Error(msg);
    }
    return res.json();
  }

  async function readGistSnapshot(gistObj) {
    const f = gistObj?.files?.[GIST_FILENAME];
    if (!f) return null;
    let content = f.content || '';
    if (f.truncated && f.raw_url) {
      const r = await fetch(f.raw_url, { cache: 'no-store' });
      if (r.ok) content = await r.text();
    }
    if (!content) return null;
    const parsed = JSON.parse(content);
    return parsed && parsed.v === 1 ? parsed : null;
  }

  async function connectGistSync(rawToken, manualGistId = '') {
    const token = String(rawToken || '').trim();
    if (!token) throw new Error('Please paste your GitHub Gist token first.');
    const user = await gistApi('/user', token);
    const login = user?.login || 'github';
    let gistId = String(manualGistId || '').trim();
    let existingGist = null;

    if (gistId) {
      existingGist = await gistApi(`/gists/${encodeURIComponent(gistId)}`, token);
    } else {
      const list = await gistApi('/gists?per_page=30', token);
      const match = (Array.isArray(list) ? list : []).find((g) => g.files && g.files[GIST_FILENAME]);
      if (match) {
        gistId = match.id;
        existingGist = await gistApi(`/gists/${encodeURIComponent(gistId)}`, token);
      }
    }

    let pulled = false;
    if (existingGist) {
      const remoteSnap = await readGistSnapshot(existingGist);
      if (remoteSnap) {
        applySyncSnapshot(remoteSnap, 'merge', { skipGistPush: true });
        pulled = true;
      }
      const nextSnap = buildSyncSnapshot();
      await gistApi(`/gists/${encodeURIComponent(gistId)}`, token, {
        method: 'PATCH',
        body: { files: { [GIST_FILENAME]: { content: JSON.stringify(nextSnap) } } }
      });
      saveGistConfig({ token, gistId, userLogin: login, autoSync: true, lastSyncedAt: Date.now(), lastRemoteTs: nextSnap.ts, lastError: '' });
    } else {
      const nextSnap = buildSyncSnapshot();
      const created = await gistApi('/gists', token, {
        method: 'POST',
        body: {
          description: 'My Atelier — Private PC & Phone Sync',
          public: false,
          files: { [GIST_FILENAME]: { content: JSON.stringify(nextSnap) } }
        }
      });
      gistId = created.id;
      saveGistConfig({ token, gistId, userLogin: login, autoSync: true, lastSyncedAt: Date.now(), lastRemoteTs: nextSnap.ts, lastError: '' });
    }
    updateDiskBadge(`☁️ Gist synced (@${login})`);
    return { gistId, userLogin: login, pulled };
  }

  async function pushGistNow() {
    const cfg = getGistConfig();
    if (!cfg.token || !cfg.gistId) return false;
    if (window.AtelierLock && window.AtelierLock.isLocked()) return false;
    try {
      const snap = buildSyncSnapshot();
      await gistApi(`/gists/${encodeURIComponent(cfg.gistId)}`, cfg.token, {
        method: 'PATCH',
        body: { files: { [GIST_FILENAME]: { content: JSON.stringify(snap) } } }
      });
      saveGistConfig({ lastSyncedAt: Date.now(), lastRemoteTs: snap.ts, lastError: '' });
      updateDiskBadge(`☁️ Gist synced${cfg.userLogin ? ` (@${cfg.userLogin})` : ''}`);
      return true;
    } catch (err) {
      saveGistConfig({ lastError: String(err?.message || 'Push failed') });
      return false;
    }
  }

  function scheduleGistPush() {
    const cfg = getGistConfig();
    if (!cfg.token || !cfg.gistId || !cfg.autoSync) return;
    clearTimeout(gistPushTimer);
    gistPushTimer = setTimeout(() => { pushGistNow(); }, 4500);
  }

  async function syncGistNow(force = false) {
    const cfg = getGistConfig();
    if (!cfg.token || !cfg.gistId) return { ok: false, pulled: false };
    if (window.AtelierLock && window.AtelierLock.isLocked()) return { ok: false, pulled: false };
    if (!force && Date.now() - gistLastPullAt < 30000) return { ok: true, pulled: false };
    gistLastPullAt = Date.now();
    try {
      const g = await gistApi(`/gists/${encodeURIComponent(cfg.gistId)}`, cfg.token);
      const remoteSnap = await readGistSnapshot(g);
      let pulled = false;
      if (remoteSnap && ((remoteSnap.ts || 0) > (cfg.lastRemoteTs || 0) || force)) {
        applySyncSnapshot(remoteSnap, 'merge', { skipGistPush: true });
        pulled = true;
      }
      if (force) {
        await pushGistNow();
      } else {
        saveGistConfig({ lastSyncedAt: Date.now(), lastRemoteTs: Math.max(cfg.lastRemoteTs || 0, remoteSnap?.ts || 0), lastError: '' });
        updateDiskBadge(`☁️ Gist synced${cfg.userLogin ? ` (@${cfg.userLogin})` : ''}`);
      }
      return { ok: true, pulled };
    } catch (err) {
      saveGistConfig({ lastError: String(err?.message || 'Sync error') });
      return { ok: false, pulled: false, error: String(err?.message || 'Sync error') };
    }
  }

  function syncGistOnBoot(silent = false) {
    const cfg = getGistConfig();
    if (!cfg.token || !cfg.gistId || !cfg.autoSync) return Promise.resolve(false);
    return syncGistNow(!silent).then((r) => Boolean(r?.pulled)).catch(() => false);
  }

  async function exportSyncCode() {
    const snap = buildSyncSnapshot();
    const jsonStr = JSON.stringify(snap);
    if (typeof CompressionStream === 'function') {
      try {
        const cs = new CompressionStream('gzip');
        const w = cs.writable.getWriter();
        w.write(new TextEncoder().encode(jsonStr));
        w.close();
        const buf = await new Response(cs.readable).arrayBuffer();
        return 'ATELIER-SYNCZ:' + bytesToBase64Url(new Uint8Array(buf));
      } catch {}
    }
    return 'ATELIER-SYNC:' + bytesToBase64Url(new TextEncoder().encode(jsonStr));
  }

  async function importSyncCode(raw, mode = 'merge') {
    const clean = String(raw || '').trim();
    let jsonStr = '';
    if (clean.startsWith('ATELIER-SYNCZ:')) {
      const bytes = base64UrlToBytes(clean.slice(14).trim());
      const ds = new DecompressionStream('gzip');
      const w = ds.writable.getWriter();
      w.write(bytes);
      w.close();
      const buf = await new Response(ds.readable).arrayBuffer();
      jsonStr = new TextDecoder().decode(buf);
    } else if (clean.startsWith('ATELIER-SYNC:')) {
      const bytes = base64UrlToBytes(clean.slice(13).trim());
      jsonStr = new TextDecoder().decode(bytes);
    } else {
      throw new Error('Invalid sync code');
    }
    const snap = JSON.parse(jsonStr);
    return applySyncSnapshot(snap, mode);
  }

  function downloadMarkdown(filename, content) {
    const safeName = String(filename || `my-atelier-${todayISO()}.md`).replace(/[^a-zA-Z0-9._-]+/g, '-');
    const finalName = safeName.endsWith('.md') ? safeName : `${safeName}.md`;
    const blob = new Blob([String(content || '')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = finalName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  window.AtelierStore = {
    todayISO,
    prettyDate,
    timeGreeting,
    uid,
    escapeHTML,
    downloadMarkdown,
    isStaticHost,
    getNavPref,
    saveNavPref,
    resizeImageFile,
    pinCurrentlyInto,
    pushCurrentlyHistory,
    isNewsRead,
    toggleReadNews,
    isInReadLater,
    toggleReadLater,
    toggleReadLaterDone,
    removeReadLater,
    exportSyncCode,
    importSyncCode,
    getDailyLoop,
    markDailyLoop,
    encodeGiftPick,
    decodeGiftPick,
    getGistConfig,
    saveGistConfig,
    clearGistConfig,
    connectGistSync,
    syncGistNow,
    pushGistNow,
    getState: () => state,
    setState: (next) => {
      state = Object.assign(createStarterState(), next);
      delete state.xp;
      delete state.routines;
      delete state.routineCompletions;
      notify();
    },
    resetState: () => {
      state = createStarterState();
      notify();
    },
    mutate: (fn) => {
      fn(state);
      notify();
    },
    subscribe,
    toggleScrapbook,
    isScrapbooked,
    syncFromDiskOnBoot
  };

  setTimeout(() => {
    syncFromDiskOnBoot();
    syncGistOnBoot(true);
  }, 150);
})();

/* =========================================================
   Atelier OS — Store, Persistence, RPG XP & Starter Data
   ========================================================= */

(function () {
  const STORAGE_KEY = 'atelier_os_state_v1';

  const PILLARS = {
    craft:   { id: 'craft',   name: 'Craft',   full: 'Creative Studio',       color: 'var(--craft)',   pill: 'pill-craft',   view: 'studio' },
    body:    { id: 'body',    name: 'Body',    full: 'Fitness & Outdoors',    color: 'var(--body)',    pill: 'pill-body',    view: 'body' },
    mind:    { id: 'mind',    name: 'Mind',    full: 'Reading & Learning',    color: 'var(--mind)',    pill: 'pill-mind',    view: 'vault' },
    culture: { id: 'culture', name: 'Culture', full: 'Games, Film & Anime',   color: 'var(--culture)', pill: 'pill-culture', view: 'vault' },
    wealth:  { id: 'wealth',  name: 'Wealth',  full: 'Finance & Life Admin',  color: 'var(--wealth)',  pill: 'pill-wealth',  view: 'finance' },
  };

  const COMBO_QUESTS = [
    {
      title: 'Golden Hour Photo-Walk & Micro-Story',
      pillars: ['body', 'craft'],
      xp: 45,
      desc: 'Take a 45-minute outdoor walk, shoot 5 photos with interesting light or shadows, and write a 150-word scene inspired by your favorite shot.'
    },
    {
      title: 'Field-Recording Beat Sketch',
      pillars: ['body', 'craft'],
      xp: 50,
      desc: 'Record 3 ambient textures outdoors (wind, rain, footsteps, city hum) on your phone, then layer them into a 30-second musical loop or mood piece.'
    },
    {
      title: 'Deconstruct a Favorite Scene',
      pillars: ['culture', 'craft'],
      xp: 40,
      desc: 'Pick a memorable scene from a game, movie, or anime you logged in your Vault. Write down 3 techniques (pacing, lighting, sound) and test one in your own project.'
    },
    {
      title: 'Walk & Audiobook / Concept Synthesis',
      pillars: ['body', 'mind'],
      xp: 35,
      desc: 'Hit 30+ minutes outdoors while listening to a chapter or podcast, then log 3 actionable takeaways in your Vault.'
    },
    {
      title: 'Studio Producer Sunday Reset',
      pillars: ['wealth', 'mind'],
      xp: 40,
      desc: 'Log every expense from this week, allocate savings toward one hobby goal, and pick your #1 creative milestone for the coming week.'
    },
    {
      title: 'One-Take Visual Essay / Sketch',
      pillars: ['culture', 'craft', 'mind'],
      xp: 55,
      desc: 'Combine an idea from a book you are reading with the visual style of an anime or game you love—make a rough sketch, storyboard, or 60-second voiceover script.'
    }
  ];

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
      routineMode: isWeekendNow() ? 'weekend' : 'weekday',
      lastActiveDate: today,
      streak: 3,
      activeQuestIndex: 0,
      currency: '$',
      weeklyMovementGoalMin: 240,
      xp: {
        craft: 165,
        body: 140,
        mind: 120,
        culture: 110,
        wealth: 95
      },
      // Routine templates + today's completion map
      routines: [
        { id: 'rt_1', mode: 'weekday', time: '07:30', title: 'Morning Workout or Outdoor Photo-Walk (35m)', pillar: 'body', xp: 25 },
        { id: 'rt_2', mode: 'weekday', time: '08:15', title: 'Daily Check-in: Top 3 Priorities & Expense Log', pillar: 'wealth', xp: 15 },
        { id: 'rt_3', mode: 'weekday', time: '18:30', title: 'Deep Reading / Skill Study Block (40m)', pillar: 'mind', xp: 25 },
        { id: 'rt_4', mode: 'weekday', time: '19:30', title: 'Creative Studio Sprint (Write / Music / Art / Video)', pillar: 'craft', xp: 35 },
        { id: 'rt_5', mode: 'weekday', time: '21:00', title: 'Culture Wind-Down + 2-Min Vault Takeaway', pillar: 'culture', xp: 20 },
        { id: 'rt_6', mode: 'weekend', time: '09:00', title: 'Outdoor Adventure / Long Hike + Field Captures (90m)', pillar: 'body', xp: 45 },
        { id: 'rt_7', mode: 'weekend', time: '13:30', title: 'Deep-Dive Studio Session (2–3 hrs uninterrupted)', pillar: 'craft', xp: 60 },
        { id: 'rt_8', mode: 'weekend', time: '17:00', title: 'Deep Reading & Note Synthesis (60m)', pillar: 'mind', xp: 35 },
        { id: 'rt_9', mode: 'weekend', time: '19:30', title: 'Cinema / Anime / Game Immersion + Critique', pillar: 'culture', xp: 30 },
        { id: 'rt_10', mode: 'weekend', time: '20:45', title: 'Sunday Money, Budget & Next-Week Studio Reset', pillar: 'wealth', xp: 35 }
      ],
      routineCompletions: {
        [today]: ['rt_2']
      },
      // Daily Top Priorities
      tasks: [
        { id: 'tsk_1', title: 'Outline chapter 1 / scene beats for personal project', pillar: 'craft', done: false },
        { id: 'tsk_2', title: 'Hit 30-min outdoor walk before sunset', pillar: 'body', done: false },
        { id: 'tsk_3', title: 'Review monthly hobby budget & savings target', pillar: 'wealth', done: true }
      ],
      // Daily Check-in
      checkin: {
        date: today,
        energy: 4,
        sleepHours: 7.5,
        mood: 'Focused & Inspired'
      },
      // Creative Studio Projects, Sparks & Chalk Sketches (clean slate)
      projects: [],
      sparks: [],
      sketches: [],
      // Body & Outdoors Log (clean slate)
      activities: [],
      sports: {
        following: [],
        matchLog: [],
        prs: [],
        gear: [],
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
      // Mind & Culture Vault (clean slate)
      vault: [],
      // Finance & Life Admin (clean slate)
      budgets: [
        { id: 'bdg_1', category: 'Essentials', limit: 600 },
        { id: 'bdg_2', category: 'Food & Coffee', limit: 280 },
        { id: 'bdg_3', category: 'Hobby & Gear', limit: 150 },
        { id: 'bdg_4', category: 'Media & Books', limit: 80 }
      ],
      transactions: [],
      savingsGoals: [],
      weeklyReset: [
        { id: 'wr_1', title: 'Log all expenses & check budget bars', done: false },
        { id: 'wr_2', title: 'Move savings into hobby / buffer goals', done: false },
        { id: 'wr_3', title: 'Curate Vault backlog (pick 1 book, 1 game/show)', done: false },
        { id: 'wr_4', title: 'Pick next week’s #1 Creative Studio milestone', done: false }
      ],
      focusSessions: [],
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
    if (isStaticHost() || (location.protocol !== 'http:' && location.protocol !== 'https:')) {
      updateDiskBadge('☁️ Saved on this device');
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
    if (isStaticHost() || (location.protocol !== 'http:' && location.protocol !== 'https:')) {
      updateDiskBadge('☁️ Saved on this device');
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
    if (document.visibilityState === 'visible') syncFromDiskOnBoot(true);
  });
  window.addEventListener('focus', () => syncFromDiskOnBoot(true));

  function saveState() {
    state._updatedAt = Date.now();
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.error('Failed to save Atelier OS state:', e);
    }
    pushToDisk();
  }

  function notify() {
    saveState();
    listeners.forEach((fn) => fn(state));
  }

  function subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  // Leveling curve: 100 XP per level (clear, motivating, easy to read)
  function getPillarLevel(xp) {
    const level = Math.floor(xp / 100) + 1;
    const progress = xp % 100;
    return { level, progress, next: 100 };
  }

  function getOverallStats() {
    const totalXP = Object.values(state.xp).reduce((a, b) => a + b, 0);
    const level = Math.floor(totalXP / 250) + 1;
    const progress = Math.round(((totalXP % 250) / 250) * 100);
    const ranks = [
      'Curious Wanderer',
      'Field Apprentice',
      'Studio Explorer',
      'Creative Polymath',
      'Renaissance Maker',
      'Atelier Master'
    ];
    const rank = ranks[Math.min(ranks.length - 1, Math.floor((level - 1) / 2))];
    return { totalXP, level, progress, rank };
  }

  function addXP(pillar, amount, reason) {
    if (!state.xp[pillar] && state.xp[pillar] !== 0) return;
    state.xp[pillar] = Math.max(0, state.xp[pillar] + amount);
    notify();
    if (reason && window.AtelierUI) {
      window.AtelierUI.toast(`+${amount} ${PILLARS[pillar].name} XP — ${reason}`);
    }
  }

  function getTodayCompletions() {
    const today = todayISO();
    if (!state.routineCompletions[today]) {
      state.routineCompletions[today] = [];
    }
    return state.routineCompletions[today];
  }

  function toggleRoutine(routineId) {
    const item = state.routines.find((r) => r.id === routineId);
    if (!item) return;
    const list = getTodayCompletions();
    const idx = list.indexOf(routineId);
    if (idx >= 0) {
      list.splice(idx, 1);
      state.xp[item.pillar] = Math.max(0, state.xp[item.pillar] - item.xp);
      notify();
    } else {
      list.push(routineId);
      addXP(item.pillar, item.xp, item.title);
    }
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

  async function exportSyncCode() {
    // Strip large binary photos/sketches & private API keys so Sync Codes stay compact and safe
    const cleanCampaigns = Array.isArray(state.ttrpg?.campaigns)
      ? state.ttrpg.campaigns.map((c) => Object.assign({}, c, {
          character: Object.assign({}, c.character || {}, { portrait: '' })
        }))
      : [];
    const snap = {
      v: 1,
      userName: state.userName || '',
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
      activities: (state.activities || []).slice(0, 60),
      gameDecks: (state.gameDecks || []).slice(0, 20),
      sports: state.sports || {},
      ttrpg: { activeCampaignId: state.ttrpg?.activeCampaignId || '', campaigns: cleanCampaigns },
      scrapbook: (state.scrapbook || []).filter((x) => !x.photo).slice(0, 80)
    };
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
      state.activities = mergeByKey(snap.activities || [], state.activities || [], (x) => x.id);
      state.gameDecks = mergeByKey(snap.gameDecks || [], state.gameDecks || [], (x) => x.id);
      state.scrapbook = mergeByKey(snap.scrapbook || [], state.scrapbook || [], (x) => x.key || x.title);
      if (snap.ttrpg?.campaigns?.length) {
        const mergedCamps = mergeByKey(snap.ttrpg.campaigns, state.ttrpg?.campaigns || [], (c) => c.id);
        state.ttrpg = { activeCampaignId: snap.ttrpg.activeCampaignId || mergedCamps[0]?.id || '', campaigns: mergedCamps };
      }
      if (snap.sports) {
        state.sports = Object.assign({}, state.sports || {}, snap.sports, {
          prs: mergeByKey(snap.sports.prs || [], state.sports?.prs || [], (x) => x.id),
          gear: mergeByKey(snap.sports.gear || [], state.sports?.gear || [], (x) => x.id),
          teams: mergeByKey(snap.sports.teams || [], state.sports?.teams || [], (x) => (x.name || '').toLowerCase())
        });
      }
    }
    notify();
    return snap;
  }

  window.AtelierStore = {
    PILLARS,
    COMBO_QUESTS,
    todayISO,
    prettyDate,
    timeGreeting,
    uid,
    escapeHTML,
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
    getState: () => state,
    setState: (next) => {
      state = Object.assign(createStarterState(), next);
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
    getPillarLevel,
    getOverallStats,
    addXP,
    getTodayCompletions,
    toggleRoutine,
    toggleScrapbook,
    isScrapbooked,
    syncFromDiskOnBoot
  };

  setTimeout(syncFromDiskOnBoot, 150);
})();

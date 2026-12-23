/* =========================================================
   My Atelier — Private Per-User Taste Engine & Onboarding
   Every visitor gets their OWN private recommendation
   algorithm stored locally in their browser:
   - 10-second Interest Sticker picker on first visit
   - 1–5 ★ Star Ratings
   - Passive learning from ♥ Scrapbook saves & reads/chats
   - Ranks Daily Picks, History, Unique Reads & ★ For You News
   ========================================================= */

(function () {
  const S = window.AtelierStore;
  const esc = S.escapeHTML;

  const INTEREST_PACKS = [
    { id: 'cinema',     label: '🎬 Cinema & Film',      radar: 'Cinema & Film',     keywords: ['film', 'movie', 'drama', 'sci-fi', 'director', 'thriller', 'visual', 'cinema', 'animation', 'biopic', 'documentary'] },
    { id: 'anime',      label: '🌸 Anime & Ghibli',     radar: 'Anime',             keywords: ['anime', 'miyazaki', 'shinkai', 'ghibli', 'hisaishi', 'japanese', 'coming-of-age'] },
    { id: 'jazz_lofi',  label: '♫ Jazz & Lo-Fi',        radar: 'Jazz & Lo-Fi',      keywords: ['jazz', 'lo-fi', 'nujabes', 'hip-hop', 'soul', 'ambient', 'piano', 'chill', 'bossa', 'acoustic'] },
    { id: 'indie_rock', label: '🎸 Indie & Synth',      radar: 'Indie Music',       keywords: ['indie', 'rock', 'electronic', 'synth', 'pop', 'fusion', 'daft', 'radiohead', 'soundtrack'] },
    { id: 'soccer',     label: '⚽ Soccer / Football',  radar: 'Premier League',    keywords: ['soccer', 'football', 'premier league', 'leicester', 'champions', 'fifa', 'bbc football', 'goal'] },
    { id: 'basketball', label: '🏀 Basketball / NBA',   radar: 'NBA',               keywords: ['nba', 'basketball', 'hoops', 'playoffs', 'espn', 'court'] },
    { id: 'mma',        label: '🥊 MMA & Combat',       radar: 'UFC MMA',           keywords: ['mma', 'ufc', 'boxing', 'fighter', 'bout'] },
    { id: 'gaming',     label: '🎮 Games & Esports',    radar: 'Indie Games',       keywords: ['game', 'gaming', 'esports', 'hltv', 'roguelike', 'rpg', 'indie game', 'balatro', 'elden', 'tech'] },
    { id: 'f1',         label: '🏎️ F1 & Racing',        radar: 'Formula 1',         keywords: ['f1', 'formula 1', 'racing', 'rush', 'senna', 'motorsport', 'climbing', 'sports'] },
    { id: 'history',    label: '📜 Weird History',      radar: 'World History',     keywords: ['history', 'ancient', 'empire', 'war', 'spice', 'silk road', 'bronze', 'medieval', 'miracle', 'mystery'] },
    { id: 'geography',  label: '🗺️ Geography & Places', radar: 'Hidden Geography',  keywords: ['geography', 'island', 'desert', 'volcano', 'border', 'enclave', 'hidden wonders', 'atlas obscura'] },
    { id: 'science',    label: '🔬 Science & Space',    radar: 'Science & Space',   keywords: ['science', 'space', 'physics', 'biology', 'quanta', 'ai', 'slime', 'computer', 'hacker news', 'tech'] },
    { id: 'ttrpg',      label: '🎲 TTRPG & Stories',    radar: 'Tabletop RPG',      keywords: ['fantasy', 'myth', 'tabletop', 'ttrpg', 'craft', 'philosophy', 'story', 'surreal', 'kintsugi'] },
    { id: 'indonesia',  label: '🇮🇩 Indonesia',          radar: 'Berita Indonesia',  keywords: ['indonesia', 'nusantara', 'banda', 'tambora', 'bbc indonesia', 'tempo', 'jakarta', 'yogyakarta'] }
  ];

  function ensureTaste() {
    const st = S.getState();
    if (!st.taste) st.taste = { ratings: {}, interests: [], signals: {}, dismissed: {}, friendPicks: [], onboarded: false };
    if (!st.taste.ratings) st.taste.ratings = {};
    if (!Array.isArray(st.taste.interests)) st.taste.interests = [];
    if (!st.taste.signals) st.taste.signals = {};
    if (!st.taste.dismissed) st.taste.dismissed = {};
    if (!Array.isArray(st.taste.friendPicks)) st.taste.friendPicks = [];
    return st.taste;
  }

  const STOPWORDS = new Set([
    'this', 'that', 'with', 'from', 'have', 'were', 'they', 'them', 'then', 'than', 'very', 'just',
    'like', 'love', 'loved', 'good', 'great', 'best', 'nice', 'cool', 'really', 'more', 'most', 'some',
    'much', 'also', 'into', 'about', 'what', 'when', 'where', 'which', 'their', 'there', 'here', 'been',
    'being', 'will', 'would', 'could', 'should', 'dont', 'didnt', 'doesnt', 'isnt', 'wasnt', 'feel',
    'felt', 'feels', 'make', 'made', 'makes', 'watch', 'listen', 'read', 'play', 'album', 'movie', 'series', 'song'
  ]);

  function extractNoteWords(text) {
    return String(text || '')
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length >= 4 && !STOPWORDS.has(w));
  }

  function dismissItem({ key, tags = [] }) {
    if (!key) return;
    const clean = normalizeTags(tags);
    S.mutate(() => {
      const taste = ensureTaste();
      taste.dismissed[key] = Date.now();
      clean.forEach((tg) => {
        const low = tg.toLowerCase();
        const cur = taste.signals[low] || { label: tg, score: 0 };
        cur.score = Math.max(-6, Math.round((cur.score - 1.0) * 10) / 10);
        taste.signals[low] = cur;
      });
    });
  }

  function isDismissed(key) {
    return Boolean(key && ensureTaste().dismissed[key]);
  }

  function normalizeTags(tags) {
    const out = [];
    const seen = new Set();
    (tags || []).forEach((raw) => {
      String(raw || '')
        .split(/[·,/|&]+/)
        .map((t) => t.trim())
        .filter((t) => t.length >= 2 && t.length <= 36)
        .forEach((t) => {
          const low = t.toLowerCase();
          if (!seen.has(low)) {
            seen.add(low);
            out.push(t);
          }
        });
    });
    return out;
  }

  function starWeight(stars) {
    if (stars >= 5) return 3.0;
    if (stars === 4) return 1.5;
    if (stars === 3) return 0.3;
    if (stars === 2) return -1.5;
    return -3.0;
  }

  function setRating({ key, stars, kind, title, tags = [], url = '' }) {
    if (!key) return;
    const cleanTags = normalizeTags(tags);
    S.mutate(() => {
      const taste = ensureTaste();
      const prev = taste.ratings[key];
      if (prev && prev.stars === stars) {
        delete taste.ratings[key];
        if (activeNoteKey === key) activeNoteKey = null;
      } else {
        taste.ratings[key] = {
          key,
          stars: Number(stars),
          kind: kind || 'Item',
          title: title || key,
          tags: cleanTags,
          url: url || '',
          note: prev?.note || '',
          date: S.prettyDate(),
          ts: Date.now()
        };
        activeNoteKey = key;
      }
    });
  }

  function setRatingNote(key, noteText) {
    if (!key) return;
    activeNoteKey = null;
    S.mutate(() => {
      const r = ensureTaste().ratings[key];
      if (r) {
        r.note = String(noteText || '').trim();
        r.ts = Date.now();
      }
    });
  }

  // Non-toggling upsert for syncing completed library/vault reviews straight into the Taste Brain
  function syncRating({ key, stars, kind, title, tags = [], note = '', url = '' }) {
    if (!key || !stars) return;
    const cleanTags = normalizeTags(tags);
    S.mutate(() => {
      const taste = ensureTaste();
      const prev = taste.ratings[key];
      taste.ratings[key] = {
        key,
        stars: Number(stars),
        kind: kind || prev?.kind || 'Item',
        title: title || prev?.title || key,
        tags: cleanTags.length ? cleanTags : (prev?.tags || []),
        url: url || prev?.url || '',
        note: String(note || prev?.note || '').trim(),
        date: S.prettyDate(),
        ts: Date.now()
      };
    });
  }

  function getRatingEntry(key) {
    return ensureTaste().ratings[key] || null;
  }

  function getRating(key) {
    return ensureTaste().ratings[key]?.stars || 0;
  }

  let activeNoteKey = null;

  // Passive signal learning (saves, reads, discussions) without cluttering star ratings
  function recordSignal(tags, weight = 0.7) {
    const clean = normalizeTags(tags);
    if (!clean.length) return;
    S.mutate(() => {
      const taste = ensureTaste();
      clean.forEach((tg) => {
        const low = tg.toLowerCase();
        const cur = taste.signals[low] || { label: tg, score: 0 };
        cur.score = Math.min(8, Math.round((cur.score + weight) * 10) / 10);
        taste.signals[low] = cur;
      });
    });
  }

  function getInterestKeywordSet() {
    const chosen = ensureTaste().interests || [];
    const kws = new Set();
    chosen.forEach((id) => {
      const pack = INTEREST_PACKS.find((p) => p.id === id);
      if (pack) pack.keywords.forEach((k) => kws.add(k.toLowerCase()));
    });
    return kws;
  }

  function getTagScores(kindFilter = null) {
    const st = S.getState();
    const taste = ensureTaste();
    const ratings = Object.values(taste.ratings);
    const map = {}; // low -> { label, score, count }

    const bump = (label, delta, countDelta = 0) => {
      const clean = String(label || '').trim();
      if (clean.length < 2) return;
      const low = clean.toLowerCase();
      if (!map[low]) map[low] = { label: clean, score: 0, count: 0 };
      map[low].score += delta;
      map[low].count += countDelta;
    };

    // 1. Seed from user's chosen Interest Stickers
    (taste.interests || []).forEach((id) => {
      const pack = INTEREST_PACKS.find((p) => p.id === id);
      if (!pack) return;
      const cleanLabel = pack.label.replace(/^[^\w]+/, '').trim();
      bump(cleanLabel, 2.5, 1);
    });

    // 2. Add passive reading/saving/dismissal signals
    if (!kindFilter) {
      Object.entries(taste.signals || {}).forEach(([, obj]) => {
        bump(obj.label, (obj.score || 0) * 0.7, 0);
      });
    }

    // 3. Learn automatically from "Currently Into" sidebar, Vault (Active / 4-5★), & Sports Teams!
    const cur = st.currentlyInto || {};
    const curSources = [];
    if (!kindFilter || kindFilter === 'Music') curSources.push(cur.listening);
    if (!kindFilter || kindFilter === 'Movie' || kindFilter === 'Series') curSources.push(cur.watching);
    if (!kindFilter) {
      Object.entries(cur).forEach(([k, v]) => {
        if (k !== 'listening' && k !== 'watching' && v) curSources.push(v);
      });
    }
    curSources.filter(Boolean).forEach((raw) => {
      normalizeTags([raw.replace(/—/g, '·')]).forEach((part) => bump(part, 1.8, 1));
    });

    (st.vault || []).forEach((v) => {
      if (v.status !== 'Active' && (v.rating || 0) < 4) return;
      if (kindFilter === 'Music') return;
      const w = (v.rating >= 5) ? 2.0 : (v.rating === 4 ? 1.3 : 1.1);
      bump(v.type, w * 0.6, 1);
      if (v.title && v.title.length <= 34) bump(v.title, w, 1);
    });

    if (!kindFilter || kindFilter === 'News') {
      (st.sports?.teams || []).forEach((tm) => {
        if (tm.name) bump(tm.name, 1.6, 1);
        if (tm.sport) bump(tm.sport, 1.2, 1);
      });
    }

    // 4. Add explicit 1–5 star ratings
    ratings.forEach((r) => {
      if (kindFilter && r.kind !== kindFilter) return;
      const w = starWeight(r.stars);
      (r.tags || []).forEach((tg) => bump(tg, w, 1));
    });
    return map;
  }

  function hasAnyTasteData() {
    const st = S.getState();
    const t = ensureTaste();
    const cur = st.currentlyInto || {};
    const hasCur = Object.values(cur).some((v) => Boolean(String(v || '').trim()));
    const hasVault = (st.vault || []).some((v) => v.status === 'Active' || (v.rating || 0) >= 4);
    return Object.keys(t.ratings).length > 0
      || (t.interests || []).length > 0
      || Object.keys(t.signals || {}).length > 0
      || hasCur
      || hasVault;
  }

  function scoreItemDetailed(tags, key = null, kindFilter = null, extraText = '') {
    const st = S.getState();
    const taste = ensureTaste();
    const scores = getTagScores(kindFilter);
    const allScores = kindFilter ? getTagScores(null) : scores;
    const kwSet = getInterestKeywordSet();
    let total = 0;
    const reasons = []; // { label, pts }

    const cleanTags = normalizeTags(tags);
    const hay = `${cleanTags.join(' ')} ${extraText || ''}`.toLowerCase();

    cleanTags.forEach((tg) => {
      const low = tg.toLowerCase();
      if (scores[low]) {
        const pts = scores[low].score * 1.15;
        total += pts;
        if (pts > 0.6) reasons.push({ label: scores[low].label, pts });
      } else if (allScores[low]) {
        const pts = allScores[low].score * 0.6;
        total += pts;
        if (pts > 0.6) reasons.push({ label: allScores[low].label, pts });
      }
    });

    // Keyword matching against user's chosen Interest Stickers (works immediately on visit #1!)
    if (kwSet.size > 0) {
      let kwHits = 0;
      const matchedPack = [];
      (taste.interests || []).forEach((id) => {
        const pack = INTEREST_PACKS.find((p) => p.id === id);
        if (!pack) return;
        const hit = pack.keywords.some((kw) => hay.includes(kw.toLowerCase()));
        if (hit) {
          kwHits += 1;
          matchedPack.push(pack.label.replace(/^[^\w]+/, '').trim());
        }
      });
      if (kwHits > 0) {
        const pts = Math.min(4.5, kwHits * 1.6);
        total += pts;
        if (matchedPack[0]) reasons.push({ label: matchedPack[0], pts });
      }
    }

    // Match against Currently Into text words (e.g. artist/show pinned in sidebar)
    const cur = st.currentlyInto || {};
    const curList = [cur.listening, cur.watching, cur.reading, cur.playing].filter(Boolean);
    curList.forEach((entry) => {
      const words = extractNoteWords(entry);
      if (words.some((w) => hay.includes(w))) {
        total += 2.2;
        reasons.push({ label: `Currently Into: ${entry.slice(0, 24)}`, pts: 2.2 });
      }
    });

    // Match against ALL written Review Notes (so "too slow" or "love synth" tunes Listen/Watch/History too!)
    Object.values(taste.ratings || {}).forEach((r) => {
      if (!r.note || r.key === key) return;
      if (kindFilter && r.kind && r.kind !== kindFilter && !(kindFilter === 'Series' && r.kind === 'Movie') && !(kindFilter === 'Movie' && r.kind === 'Series')) return;
      const w = starWeight(r.stars);
      const words = extractNoteWords(r.note);
      let hits = 0;
      let hitWord = '';
      words.forEach((wd) => {
        if (hay.includes(wd)) { hits += 1; if (!hitWord) hitWord = wd; }
      });
      if (hits >= 1) {
        const delta = w * Math.min(2, hits) * 0.65;
        total += delta;
        if (delta > 0.7) reasons.push({ label: `note “${hitWord}”`, pts: delta });
      }
    });

    if (key) {
      const existing = getRating(key);
      if (existing === 1 || existing === 2) total -= 5;
      if (isDismissed(key)) total -= 9;
    }

    reasons.sort((a, b) => b.pts - a.pts);
    const uniqueReasons = [];
    const seenR = new Set();
    reasons.forEach((r) => {
      const low = r.label.toLowerCase();
      if (!seenR.has(low)) { seenR.add(low); uniqueReasons.push(r.label); }
    });

    return { score: Math.round(total * 10) / 10, reasons: uniqueReasons.slice(0, 2) };
  }

  function scoreItem(tags, key = null, kindFilter = null, extraText = '') {
    return scoreItemDetailed(tags, key, kindFilter, extraText).score;
  }

  function explainPick(tags, key = null, kindFilter = null, extraText = '') {
    if (!hasAnyTasteData()) return '';
    const detail = scoreItemDetailed(tags, key, kindFilter, extraText);
    if (detail.reasons.length && detail.score >= 1.2) {
      return `🎯 Matches ${detail.reasons.join(' · ')}`;
    }
    return '🎲 Fresh wildcard discovery';
  }

  // Build smart live-API discovery queries from the user's actual taste + Currently Into + Vault
  function getDiscoverySeeds(domain = 'music') {
    const st = S.getState();
    const taste = ensureTaste();
    const cur = st.currentlyInto || {};
    const seeds = [];
    const addSeed = (q, label) => {
      const clean = String(q || '').trim();
      if (clean.length < 2) return;
      if (!seeds.some((x) => x.query.toLowerCase() === clean.toLowerCase())) {
        seeds.push({ query: clean, label: label || clean });
      }
    };

    if (domain === 'music') {
      if (cur.listening) {
        const artistPart = cur.listening.split(/—|-/)[0].trim();
        addSeed(artistPart || cur.listening, cur.listening);
      }
      Object.values(taste.ratings || {})
        .filter((r) => (r.kind === 'Music' || r.kind === 'Single') && r.stars >= 4)
        .sort((a, b) => b.stars - a.stars || (b.ts || 0) - (a.ts || 0))
        .slice(0, 5)
        .forEach((r) => {
          const artist = (r.title || '').split('—')[1]?.trim() || (r.tags || [])[1] || (r.tags || [])[0];
          if (artist) addSeed(artist, artist);
        });
      const packMap = {
        jazz_lofi: ['Nujabes', 'Japanese Jazz Fusion', 'lo-fi jazz hip hop', 'Uyama Hiroto'],
        indie_rock: ['Tame Impala', 'Radiohead', 'indie synth pop', 'Gorillaz'],
        anime: ['Joe Hisaishi', 'Japanese City Pop', 'Seatbelts anime soundtrack', 'RADWIMPS'],
        gaming: ['video game soundtrack', 'Hollow Knight soundtrack', 'synthwave'],
        indonesia: ['Efek Rumah Kaca', 'Indonesian indie', 'Reality Club', 'Sore band'],
        cinema: ['film score Hans Zimmer', 'Daft Punk', 'jazz noir']
      };
      (taste.interests || []).forEach((id) => {
        (packMap[id] || []).forEach((s) => addSeed(s, s));
      });
      ['city pop', 'jazz hop', 'neo soul', 'french house', 'indie rock', 'ambient electronic'].forEach((s) => addSeed(s, s));
    } else if (domain === 'movie') {
      if (cur.watching) addSeed(cur.watching.replace(/\(\d{4}.*\)/, '').trim(), cur.watching);
      Object.values(taste.ratings || {})
        .filter((r) => r.kind === 'Movie' && r.stars >= 4)
        .sort((a, b) => b.stars - a.stars || (b.ts || 0) - (a.ts || 0))
        .slice(0, 4)
        .forEach((r) => {
          const dir = (r.tags || []).find((tg) => tg && !['Movie', 'Series'].includes(tg) && tg.includes(' '));
          if (dir) addSeed(dir, dir);
        });
      (st.vault || [])
        .filter((v) => v.type === 'Movie' && (v.status === 'Active' || (v.rating || 0) >= 4))
        .slice(0, 3)
        .forEach((v) => addSeed(v.title, v.title));
      const packMap = {
        cinema: ['Christopher Nolan', 'Denis Villeneuve', 'Wes Anderson', 'Damien Chazelle'],
        anime: ['Studio Ghibli', 'Hayao Miyazaki', 'Makoto Shinkai'],
        soccer: ['football documentary', 'sports documentary'],
        basketball: ['basketball documentary', 'sports drama'],
        f1: ['racing documentary', 'Formula 1'],
        history: ['historical drama', 'world war documentary'],
        science: ['space documentary', 'science fiction'],
        ttrpg: ['fantasy adventure', 'mystery thriller']
      };
      (taste.interests || []).forEach((id) => {
        (packMap[id] || []).forEach((s) => addSeed(s, s));
      });
      ['Christopher Nolan', 'Denis Villeneuve', 'Wes Anderson', 'Studio Ghibli', 'sports documentary', 'mystery thriller'].forEach((s) => addSeed(s, s));
    }
    return seeds;
  }

  // Pick personalized starting item for today (rotates daily among top matches, never repeating yesterday!)
  function pickBestInitialIndex(items, getTagsFn, getKeyFn, kindFilter = null, getTextFn = null, dayHash = 0, excludeKey = null) {
    if (!items || !items.length) return 0;
    const mod = (n, m) => ((n % m) + m) % m;

    const allEntries = items.map((item, idx) => {
      const key = getKeyFn(item);
      const score = hasAnyTasteData()
        ? scoreItem(getTagsFn(item), key, kindFilter, getTextFn ? getTextFn(item) : '')
        : 0;
      return { idx, key, score };
    });

    let pool;
    if (!hasAnyTasteData()) {
      pool = allEntries;
    } else {
      const nonDisliked = allEntries.filter((e) => e.score > -2.5);
      const base = nonDisliked.length >= 2 ? nonDisliked : allEntries;
      const ranked = base.slice().sort((a, b) => (b.score - a.score) || (a.idx - b.idx));
      // Keep a generous daily rotation pool (up to 12 items) so every day rotates cleanly instead of getting stuck on 1-2 matches
      const poolSize = Math.min(12, ranked.length);
      pool = ranked.slice(0, poolSize);
    }

    let slot = mod(dayHash, pool.length);
    if (excludeKey && pool.length > 1 && pool[slot].key === excludeKey) {
      slot = (slot + 1) % pool.length;
    }
    return pool[slot].idx;
  }

  // Session-level non-repeating deck tracker so clicking "Next ↻" cycles through
  // the ENTIRE catalog (favorites first, fresh discoveries next) before ever repeating!
  const seenDeckMap = {};

  function resetSeenDeck(deckKey) {
    if (deckKey) delete seenDeckMap[deckKey];
  }

  function resetAllSeenDecks() {
    Object.keys(seenDeckMap).forEach((k) => delete seenDeckMap[k]);
  }

  function pickSmartNextIndex(items, currentIndex, getTagsFn, getKeyFn, kindFilter = null, getTextFn = null, deckKeyOverride = null) {
    if (!items || items.length <= 1) return 0;
    const curIdx = ((currentIndex % items.length) + items.length) % items.length;
    const deckKey = String(deckKeyOverride || kindFilter || 'default');
    if (!seenDeckMap[deckKey]) seenDeckMap[deckKey] = new Set();
    const seen = seenDeckMap[deckKey];

    const curItem = items[curIdx];
    const curKey = curItem ? getKeyFn(curItem) : null;
    if (curKey) seen.add(curKey);

    let unseen = items
      .map((item, idx) => ({ item, idx, key: getKeyFn(item) }))
      .filter((c) => c.idx !== curIdx && !seen.has(c.key));

    // Completed a full pass through every item? Reset cleanly (still excluding current)
    if (!unseen.length) {
      seen.clear();
      if (curKey) seen.add(curKey);
      unseen = items
        .map((item, idx) => ({ item, idx, key: getKeyFn(item) }))
        .filter((c) => c.idx !== curIdx);
    }

    if (!hasAnyTasteData()) {
      const pick = unseen[Math.floor(Math.random() * unseen.length)];
      seen.add(pick.key);
      return pick.idx;
    }

    const candidates = unseen.map(({ item, idx, key }) => {
      const rated = getRating(key);
      let s = scoreItem(getTagsFn(item), key, kindFilter, getTextFn ? getTextFn(item) : '');
      if (!rated) s += 1.0;
      else if (rated <= 2) s -= 6;
      s += Math.random() * 2.4;
      return { idx, key, score: s };
    });

    candidates.sort((a, b) => b.score - a.score);
    const chosen = candidates[0];
    seen.add(chosen.key);
    return chosen.idx;
  }

  function scoreNewsItem(newsItem) {
    const ratings = Object.values(ensureTaste().ratings);
    const newsRatings = ratings.filter((r) => r.kind === 'News');
    const hay = `${newsItem.title || ''} ${newsItem.summary || ''} ${newsItem.tag || ''} ${newsItem.source || ''}`.toLowerCase();
    let score = scoreItem([newsItem.tag, newsItem.source], 'news:' + newsItem.title, 'News', hay);

    newsRatings.forEach((r) => {
      const w = starWeight(r.stars);
      const words = `${r.title || ''} ${r.note || ''}`.toLowerCase().split(/[^a-z0-9]+/).filter((x) => x.length >= 4);
      let hits = 0;
      words.forEach((wd) => { if (hay.includes(wd)) hits += 1; });
      if (hits >= 1) score += (w * Math.min(2, hits) * 0.65);
    });
    return Math.round(score * 10) / 10;
  }

  function renderThumbsHTML({ key, kind, title, tags = [] }) {
    const cur = getRating(key);
    const payload = esc(JSON.stringify({ key, kind, title, tags }));
    return `
      <div class="taste-thumbs-bar" data-thumbs-payload="${payload}">
        <button type="button" class="btn btn-ghost btn-xs thumb-btn ${cur >= 4 ? 'is-up' : ''}" data-thumb-val="5" title="Like this fun fact">👍</button>
        <button type="button" class="btn btn-ghost btn-xs thumb-btn ${cur > 0 && cur <= 2 ? 'is-down' : ''}" data-thumb-val="1" title="Not for me">👎</button>
      </div>
    `;
  }

  function bindThumbsBars(scopeEl) {
    if (!scopeEl) return;
    scopeEl.querySelectorAll('.taste-thumbs-bar').forEach((bar) => {
      if (bar.dataset.bound) return;
      bar.dataset.bound = '1';
      bar.querySelectorAll('[data-thumb-val]').forEach((btn) => {
        btn.addEventListener('click', () => {
          try {
            const payload = JSON.parse(bar.dataset.thumbsPayload);
            const val = Number(btn.dataset.thumbVal);
            const prev = getRating(payload.key);
            // Toggle off if clicking same thumb again
            setRating(Object.assign({}, payload, { stars: val }));
            activeNoteKey = null; // keep Fun Fact thumbs super lightweight (no note popup!)
            if (window.AtelierUI) {
              if (prev === val) window.AtelierUI.toast('Vote cleared');
              else window.AtelierUI.toast(val >= 4 ? '👍 Noted!' : '👎 Got it!');
            }
          } catch {}
        });
      });
    });
  }

  function encodeTasteCode() {
    const st = S.getState();
    const taste = ensureTaste();
    const topTags = Object.values(getTagScores(null))
      .filter((x) => x.score > 0.8)
      .sort((a, b) => b.score - a.score)
      .slice(0, 6)
      .map((x) => x.label);

    // Also include up to 6 public favorites (4-5★ picks + Currently Into) so friends get real recs!
    const favs = [];
    const seenTitle = new Set();
    const pushFav = (kind, title, sub = '', url = '') => {
      const t = String(title || '').trim().slice(0, 64);
      if (!t || seenTitle.has(t.toLowerCase()) || favs.length >= 6) return;
      seenTitle.add(t.toLowerCase());
      favs.push({ k: kind, t, s: String(sub || '').slice(0, 48), u: String(url || '').slice(0, 140) });
    };

    Object.values(taste.ratings || {})
      .filter((r) => r.stars >= 4 && ['Music', 'Single', 'Movie', 'Series', 'History Article', 'Unique Read'].includes(r.kind))
      .sort((a, b) => b.stars - a.stars || (b.ts || 0) - (a.ts || 0))
      .forEach((r) => pushFav(r.kind, r.title, (r.tags || []).slice(0, 2).join(' · '), r.url || ''));

    const cur = st.currentlyInto || {};
    if (cur.listening) pushFav('Music', cur.listening, 'Currently Listening');
    if (cur.watching) pushFav('Watch', cur.watching, 'Currently Watching');
    if (cur.reading) pushFav('Book', cur.reading, 'Currently Reading');
    if (cur.playing) pushFav('Game', cur.playing, 'Currently Playing');

    const payload = {
      n: (st.userName || 'Friend').slice(0, 24),
      i: (taste.interests || []).slice(0, 14),
      t: topTags,
      f: favs
    };
    const json = JSON.stringify(payload);
    return 'ATELIER:' + btoa(unescape(encodeURIComponent(json)));
  }

  function decodeTasteCode(raw) {
    const clean = String(raw || '').trim();
    const b64 = clean.startsWith('ATELIER:') ? clean.slice(8).trim() : clean;
    const json = decodeURIComponent(escape(atob(b64)));
    const obj = JSON.parse(json);
    if (!obj || !Array.isArray(obj.i)) throw new Error('Invalid code');
    return obj;
  }

  function importFriendPicks(friendName, favs = []) {
    if (!Array.isArray(favs) || !favs.length) return 0;
    let added = 0;
    S.mutate(() => {
      const taste = ensureTaste();
      const existing = taste.friendPicks;
      favs.forEach((f) => {
        const title = String(f.t || '').trim();
        if (!title) return;
        const dup = existing.some((x) => x.title.toLowerCase() === title.toLowerCase() && x.from.toLowerCase() === friendName.toLowerCase());
        if (!dup) {
          existing.unshift({
            id: S.uid('fp'),
            from: friendName || 'Friend',
            kind: f.k || 'Pick',
            title,
            sub: f.s || '',
            url: f.u || '',
            addedAt: Date.now()
          });
          added += 1;
        }
      });
      taste.friendPicks = existing.slice(0, 30);
    });
    return added;
  }

  function removeFriendPick(id) {
    S.mutate(() => {
      const taste = ensureTaste();
      taste.friendPicks = taste.friendPicks.filter((x) => x.id !== id);
    });
  }

  function getFriendPicks() {
    return ensureTaste().friendPicks || [];
  }

  function computeFriendMatch(friendObj) {
    const myTaste = ensureTaste();
    const mySet = new Set(myTaste.interests || []);
    const frSet = new Set(friendObj.i || []);
    const sharedIds = [...mySet].filter((id) => frSet.has(id));
    const unionCount = new Set([...mySet, ...frSet]).size;

    const myTags = new Set(Object.values(getTagScores(null)).filter((x) => x.score > 0.5).map((x) => x.label.toLowerCase()));
    const frTags = new Set((friendObj.t || []).map((x) => String(x).toLowerCase()));
    const sharedTags = [...myTags].filter((t) => frTags.has(t));

    let pct = 50;
    if (unionCount > 0) {
      pct = Math.round(35 + (sharedIds.length / unionCount) * 60 + Math.min(5, sharedTags.length * 2));
    } else if (sharedTags.length) {
      pct = Math.min(95, 55 + sharedTags.length * 10);
    }
    pct = Math.max(25, Math.min(99, pct));

    const labelOf = (id) => INTEREST_PACKS.find((p) => p.id === id)?.label || id;
    const sharedLabels = sharedIds.map(labelOf);
    const onlyMe = [...mySet].filter((id) => !frSet.has(id)).slice(0, 3).map(labelOf);
    const onlyFriend = [...frSet].filter((id) => !mySet.has(id)).slice(0, 3).map(labelOf);

    const myRatedTitles = new Set(Object.values(myTaste.ratings || {}).map((r) => (r.title || '').toLowerCase()));
    const friendFavs = (Array.isArray(friendObj.f) ? friendObj.f : []).filter((f) => f && f.t && !myRatedTitles.has(String(f.t).toLowerCase()));

    let suggestion = 'Spin the Weekend Bucket Wheel or play a round of Geo-Detective together!';
    if (sharedIds.includes('cinema') || sharedIds.includes('anime')) suggestion = 'Movie night pick: Whiplash, Moneyball, or Spirited Away + late-night street food!';
    else if (sharedIds.includes('soccer') || sharedIds.includes('basketball') || sharedIds.includes('mma')) suggestion = 'Catch a live match together & sketch formations on the Tactics Chalkboard!';
    else if (sharedIds.includes('ttrpg') || sharedIds.includes('gaming')) suggestion = 'Run a wild 20-minute custom TTRPG session or compare Scoundrel high scores!';
    else if (sharedIds.includes('history') || sharedIds.includes('geography')) suggestion = 'Go head-to-head on Chronology Shuffle & Geo-Detective!';

    return { name: friendObj.n || 'Friend', pct, sharedLabels, onlyMe, onlyFriend, friendFavs, suggestion };
  }

  let lastFriendMatch = null;

  function renderStarsHTML({ key, kind, title, tags = [], url = '' }) {
    const entry = getRatingEntry(key);
    const current = entry?.stars || 0;
    const note = entry?.note || '';
    const isEditing = current > 0 && activeNoteKey === key;
    const dataPayload = esc(JSON.stringify({ key, kind, title, tags, url }));
    const label = current ? `${current}/5` : 'Rate';
    const notePlaceholder = current <= 2
      ? 'Why wasn’t this for you? (optional — helps tune your picks!)'
      : current === 3
        ? 'Quick thought or what felt mixed? (optional)'
        : 'What did you love about it? (optional)';

    return `
      <div class="taste-rate-wrap" data-rate-key="${esc(key)}">
        <div class="taste-rate-bar" data-rate-payload="${dataPayload}">
          <span class="taste-rate-label">${label}</span>
          <div class="stars">
            ${[1, 2, 3, 4, 5].map((n) => `
              <button type="button" class="star-btn ${current >= n ? 'lit' : ''}" data-rate-star="${n}" title="Rate ${n}/5 stars">★</button>
            `).join('')}
          </div>
          ${current > 0 ? `<button type="button" class="taste-note-toggle" data-edit-note="${esc(key)}" title="${note ? 'Edit your review note' : 'Add a quick note on why'}">${note ? '💬' : '✎'}</button>` : ''}
        </div>
        ${isEditing ? `
          <form class="taste-note-form" data-save-note="${esc(key)}">
            <input class="input taste-note-input" name="note" value="${esc(note)}" placeholder="${esc(notePlaceholder)}" autocomplete="off" />
            <button type="submit" class="btn btn-primary btn-xs">Save</button>
            <button type="button" class="btn btn-ghost btn-xs" data-cancel-note="1" title="Skip note">✕</button>
          </form>
        ` : (note ? `<div class="taste-note-preview" data-edit-note="${esc(key)}" title="Click to edit note">“${esc(note)}”</div>` : '')}
      </div>
    `;
  }

  function bindStarBars(scopeEl) {
    if (!scopeEl) return;
    scopeEl.querySelectorAll('.taste-rate-bar').forEach((bar) => {
      if (bar.dataset.bound) return;
      bar.dataset.bound = '1';
      bar.querySelectorAll('[data-rate-star]').forEach((btn) => {
        btn.addEventListener('click', () => {
          try {
            const payload = JSON.parse(bar.dataset.ratePayload);
            const stars = Number(btn.dataset.rateStar);
            const prev = getRating(payload.key);
            setRating(Object.assign({}, payload, { stars }));
            if (window.AtelierUI) {
              if (prev === stars) window.AtelierUI.toast('Rating cleared');
              else if (stars <= 2) window.AtelierUI.toast(`Rated ${stars}★ — Tell me why below (optional) so I tune your picks!`);
              else if (stars >= 4) window.AtelierUI.toast(`Rated ${stars}★ — Got it! Add a quick note below if you like.`);
              else window.AtelierUI.toast(`Rated ${stars}★ — Saved!`);
            }
          } catch {}
        });
      });
    });

    scopeEl.querySelectorAll('[data-edit-note]').forEach((btn) => {
      if (btn.dataset.noteBound) return;
      btn.dataset.noteBound = '1';
      btn.addEventListener('click', () => {
        const k = btn.dataset.editNote;
        activeNoteKey = activeNoteKey === k ? null : k;
        window.AtelierUI?.refreshCurrentView?.();
      });
    });

    scopeEl.querySelectorAll('[data-save-note]').forEach((form) => {
      if (form.dataset.noteBound) return;
      form.dataset.noteBound = '1';
      const inp = form.querySelector('.taste-note-input');
      if (inp) setTimeout(() => inp.focus(), 20);
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const k = form.dataset.saveNote;
        const val = (new FormData(form).get('note') || '').trim();
        setRatingNote(k, val);
        window.AtelierUI?.toast(val ? 'Review note saved to your Taste Profile! 💬' : 'Note cleared');
      });
      form.querySelector('[data-cancel-note]')?.addEventListener('click', () => {
        activeNoteKey = null;
        window.AtelierUI?.refreshCurrentView?.();
      });
    });
  }

  function getTasteSummaryText() {
    const taste = ensureTaste();
    const ratings = Object.values(taste.ratings);
    const pickedLabels = (taste.interests || []).map((id) => INTEREST_PACKS.find((p) => p.id === id)?.label).filter(Boolean);
    const scores = Object.values(getTagScores(null)).sort((a, b) => b.score - a.score);
    const lovedTags = scores.filter((x) => x.score > 0.5).slice(0, 8).map((x) => x.label);
    const dislikedTags = scores.filter((x) => x.score < -0.5).slice(-5).map((x) => x.label);
    const topFavorites = ratings.filter((r) => r.stars >= 4).sort((a, b) => b.stars - a.stars || b.ts - a.ts).slice(0, 6).map((r) => `${r.title} (${r.kind}, ${r.stars}★${r.note ? ` — "${r.note}"` : ''})`);
    const lowRatedNotes = ratings.filter((r) => r.stars <= 2).sort((a, b) => b.ts - a.ts).slice(0, 5).map((r) => `${r.title} (${r.stars}★${r.note ? ` — "${r.note}"` : ''})`);

    const lines = [];
    if (pickedLabels.length) lines.push(`Selected Interests: ${pickedLabels.join(', ')}`);
    if (lovedTags.length) lines.push(`Strongest Taste Affinities: ${lovedTags.join(', ')}`);
    if (dislikedTags.length) lines.push(`Prefers less of: ${dislikedTags.join(', ')}`);
    if (topFavorites.length) lines.push(`Top rated favorites: ${topFavorites.join('; ')}`);
    if (lowRatedNotes.length) lines.push(`Didn't click / Avoid: ${lowRatedNotes.join('; ')}`);
    return lines.join('\n');
  }

  /* -------------------------------------------------------
     10-SECOND PER-VISITOR INTEREST ONBOARDING / TUNER MODAL
     ------------------------------------------------------- */
  function openInterestPicker(isFirstVisit = false) {
    let root = document.getElementById('taste-onboard-root');
    if (!root) {
      root = document.createElement('div');
      root.id = 'taste-onboard-root';
      document.body.appendChild(root);
    }
    const st = S.getState();
    const taste = ensureTaste();
    const selected = new Set(taste.interests || []);
    let nick = st.userName || '';

    const renderModal = () => {
      root.innerHTML = `
        <div class="modal-backdrop" id="taste-ob-backdrop" role="dialog" aria-modal="true" aria-label="Personalize Your Recommendations">
          <div class="modal-card" style="max-width:560px;">
            <div class="modal-header">
              <div>
                <h2 style="margin:0;">${isFirstVisit ? 'Pick Your Interests' : 'Edit Interests'}</h2>
                <div class="text-muted" style="font-size:12px;">Stored locally on this device.</div>
              </div>
              <button class="icon-btn" id="taste-ob-close" aria-label="Close">✕</button>
            </div>
            <div class="modal-body" style="gap:14px;">
              <div class="field-group">
                <label class="field-label">Your Nickname (optional — stays only on your device)</label>
                <input class="input" id="taste-ob-nick" value="${esc(nick)}" placeholder="e.g., Alex, Budi, Mika..." />
              </div>
              <div>
                <div class="field-label" style="margin-bottom:8px;">Tap what you’re into (${selected.size} picked):</div>
                <div class="interest-grid">
                  ${INTEREST_PACKS.map((p) => `
                    <button type="button" class="interest-sticker ${selected.has(p.id) ? 'is-picked' : ''}" data-pick-interest="${p.id}">
                      ${esc(p.label)}
                    </button>
                  `).join('')}
                </div>
              </div>
              <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-top:4px;">
                <button type="button" class="btn btn-ghost btn-sm" id="taste-ob-skip">${isFirstVisit ? 'Skip for now' : 'Cancel'}</button>
                <button type="button" class="btn btn-primary" id="taste-ob-save">✨ Personalize My Desk →</button>
              </div>
            </div>
          </div>
        </div>
      `;

      const close = () => { root.innerHTML = ''; };
      const nickInp = root.querySelector('#taste-ob-nick');
      nickInp.addEventListener('input', () => { nick = nickInp.value; });

      root.querySelectorAll('[data-pick-interest]').forEach((b) => {
        b.addEventListener('click', () => {
          const id = b.dataset.pickInterest;
          if (selected.has(id)) selected.delete(id);
          else selected.add(id);
          renderModal();
        });
      });

      const dismiss = () => {
        if (isFirstVisit) S.mutate((s) => { ensureTaste().onboarded = true; });
        close();
      };
      root.querySelector('#taste-ob-close').addEventListener('click', dismiss);
      root.querySelector('#taste-ob-skip').addEventListener('click', dismiss);
      root.querySelector('#taste-ob-backdrop').addEventListener('click', (e) => { if (e.target.id === 'taste-ob-backdrop') dismiss(); });

      root.querySelector('#taste-ob-save').addEventListener('click', () => {
        const pickedArr = Array.from(selected);
        const radarFromInterests = pickedArr
          .map((id) => INTEREST_PACKS.find((p) => p.id === id)?.radar)
          .filter(Boolean)
          .slice(0, 6);

        S.mutate((s) => {
          const t = ensureTaste();
          t.interests = pickedArr;
          t.onboarded = true;
          s.userName = (nick || '').trim();
          if (radarFromInterests.length) {
            s.newsRadar = radarFromInterests;
          }
        });
        close();
        if (window.AtelierDiscoverView?.applyPersonalTasteToPicks) {
          window.AtelierDiscoverView.applyPersonalTasteToPicks();
        }
        window.AtelierUI?.toast(pickedArr.length ? `✨ Personalized your picks & news for ${pickedArr.length} interests!` : 'Preferences saved!');
      });
    };

    renderModal();
  }

  /* -------------------------------------------------------
     MY TASTE PROFILE VIEW (Home Tab: ♥ Saved → ⭐ My Taste)
     ------------------------------------------------------- */
  let profileFilter = 'All';

  function renderTasteProfile(hostEl) {
    if (!hostEl) return;
    const taste = ensureTaste();
    const ratings = Object.values(taste.ratings).sort((a, b) => (b.ts || 0) - (a.ts || 0));
    const tagList = Object.values(getTagScores(null)).sort((a, b) => b.score - a.score);
    const loved = tagList.filter((x) => x.score > 0).slice(0, 12);
    const lessOf = tagList.filter((x) => x.score < 0).reverse().slice(0, 8);
    const kinds = ['All', ...Array.from(new Set(ratings.map((r) => r.kind)))];
    const filtered = ratings.filter((r) => profileFilter === 'All' || r.kind === profileFilter);
    const pickedPacks = (taste.interests || []).map((id) => INTEREST_PACKS.find((p) => p.id === id)).filter(Boolean);

    hostEl.innerHTML = `
      <div class="open-section">
        <div class="section-head">
          <h2 class="section-heading">⭐ Your Personal Algorithm (${ratings.length} rated · ${pickedPacks.length} vibes)</h2>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="btn btn-primary btn-xs" id="btn-tune-interests">🎛️ Edit My Interests</button>
            <button class="btn btn-xs" id="btn-copy-taste" ${hasAnyTasteData() ? '' : 'disabled'}>📋 Copy Taste</button>
            <button class="btn btn-xs" id="btn-discuss-taste" ${hasAnyTasteData() ? '' : 'disabled'}>💬 Ask Bubble for Picks</button>
            ${hasAnyTasteData() ? '<button class="btn btn-ghost btn-xs text-danger" id="btn-reset-taste">Reset Algo</button>' : ''}
          </div>
        </div>

        <div class="card" style="border-color:var(--craft);padding:14px 18px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
            <span class="field-label">Your Picked Interest Stickers (Stored Privately on This Device)</span>
          </div>
          <div class="filter-bar">
            ${pickedPacks.length
              ? pickedPacks.map((p) => `<span class="pill pill-craft">${esc(p.label)}</span>`).join('')
              : '<span class="text-muted" style="font-size:13px;">No interests selected yet.</span>'}
          </div>
        </div>

        <div class="grid-2">
          <div class="card" style="border-color:var(--body);">
            <div class="card-header"><h3 class="card-title">💚 What Your Algorithm Boosts</h3></div>
            <div class="filter-bar">
              ${loved.length
                ? loved.map((t) => `<span class="pill pill-body">★ ${esc(t.label)} (+${t.score.toFixed(1)})</span>`).join('')
                : '<span class="text-muted" style="font-size:13px;">Rate or save items to build your taste profile.</span>'}
            </div>
          </div>

          <div class="card" style="border-color:var(--culture);">
            <div class="card-header"><h3 class="card-title">👎 Dialing Down</h3></div>
            <div class="filter-bar">
              ${lessOf.length
                ? lessOf.map((t) => `<span class="pill pill-danger">${esc(t.label)} (${t.score.toFixed(1)})</span>`).join('')
                : '<span class="text-muted" style="font-size:13px;">1–2★ ratings and skipped picks show here.</span>'}
            </div>
          </div>
        </div>

        <div class="card" style="border-color:var(--mind);">
          <div class="card-header" style="flex-wrap:wrap;">
            <h3 class="card-title">🤝 Taste Match With a Friend</h3>
            <button type="button" class="btn btn-primary btn-xs" id="btn-copy-taste-code">📋 Copy My Taste Code</button>
          </div>
          <p class="text-muted" style="font-size:12.5px;margin:0 0 10px;">
            Share your Taste Code (nickname, interests &amp; top picks—no private notes), or paste a friend’s code:
          </p>
          <form id="form-match-friend" class="inline-form">
            <input class="input" name="code" placeholder="Paste friend’s ATELIER:... Taste Code here" style="flex:1;padding:7px 10px;" required />
            <button type="submit" class="btn btn-xs">✨ Compare</button>
          </form>
          ${lastFriendMatch ? `
            <div class="oracle-answer-box" style="margin-top:12px;border-color:var(--body);">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                <strong style="font-size:17px;color:var(--body);">🤝 ${lastFriendMatch.pct}% Taste Match with ${esc(lastFriendMatch.name)}!</strong>
                <button type="button" class="btn btn-ghost btn-xs" id="btn-clear-match">✕</button>
              </div>
              <div style="margin-top:8px;display:flex;flex-direction:column;gap:6px;font-size:13px;">
                <div><strong>Shared vibes:</strong> ${lastFriendMatch.sharedLabels.length ? lastFriendMatch.sharedLabels.map((l) => `<span class="pill pill-body">${esc(l)}</span>`).join(' ') : 'Opposites attract! Fresh perspectives ahead.'}</div>
                ${lastFriendMatch.onlyFriend.length ? `<div><strong>${esc(lastFriendMatch.name)} can put you onto:</strong> ${lastFriendMatch.onlyFriend.map(esc).join(', ')}</div>` : ''}
                ${lastFriendMatch.onlyMe.length ? `<div><strong>You can put ${esc(lastFriendMatch.name)} onto:</strong> ${lastFriendMatch.onlyMe.map(esc).join(', ')}</div>` : ''}
                ${lastFriendMatch.friendFavs && lastFriendMatch.friendFavs.length ? `
                  <div style="margin-top:8px;padding:10px 0 4px 12px;border-left:3px solid var(--craft);">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
                      <strong>🎁 ${esc(lastFriendMatch.name)}’s Top Picks For You (${lastFriendMatch.friendFavs.length})</strong>
                      <button type="button" class="btn btn-primary btn-xs" id="btn-import-friend-picks">📥 Add All to My Today Feed</button>
                    </div>
                    <div class="stack" style="gap:5px;">
                      ${lastFriendMatch.friendFavs.map((f) => `
                        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:12.5px;">
                          <span><span class="pill pill-craft" style="font-size:10px;padding:1px 6px;">${esc(f.k)}</span> <strong>${esc(f.t)}</strong>${f.s ? ` <span class="text-muted">· ${esc(f.s)}</span>` : ''}</span>
                          ${f.u ? `<a class="ext-link-sm" href="${esc(f.u)}" target="_blank" rel="noopener noreferrer">Open ↗</a>` : ''}
                        </div>
                      `).join('')}
                    </div>
                  </div>
                ` : ''}
                <div class="text-muted" style="margin-top:2px;">💡 <strong>Hangout idea:</strong> ${esc(lastFriendMatch.suggestion)}</div>
              </div>
            </div>
          ` : ''}
          ${(taste.friendPicks || []).length ? `
            <div style="margin-top:12px;padding-top:10px;border-top:2px dashed var(--border);">
              <div class="field-label" style="margin-bottom:6px;">🎁 Saved Picks From Friends (${taste.friendPicks.length} — also shown in Today → Picks)</div>
              <div class="stack" style="gap:6px;">
                ${taste.friendPicks.map((fp) => `
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:12.5px;padding:8px 0;border-bottom:1px solid var(--border);">
                    <span><span class="pill pill-mind" style="font-size:10px;padding:1px 6px;">From ${esc(fp.from)}</span> <span class="pill pill-craft" style="font-size:10px;padding:1px 6px;">${esc(fp.kind)}</span> <strong>${esc(fp.title)}</strong>${fp.sub ? ` <span class="text-muted">· ${esc(fp.sub)}</span>` : ''}</span>
                    <button type="button" class="btn btn-ghost btn-xs text-danger" data-del-friend-pick="${esc(fp.id)}" title="Remove">✕</button>
                  </div>
                `).join('')}
              </div>
            </div>
          ` : ''}
        </div>

        <div class="card">
          <div class="card-header" style="flex-wrap:wrap;">
            <h3 class="card-title">Your Rated History</h3>
            <div class="filter-bar">
              ${kinds.map((k) => `<button type="button" class="filter-chip ${profileFilter === k ? 'active' : ''}" data-taste-kind="${esc(k)}">${esc(k)}</button>`).join('')}
            </div>
          </div>

          ${filtered.length ? `
            <div class="stack" style="gap:9px;">
              ${filtered.map((r) => `
                <div class="log-row">
                  <div class="log-left" style="flex:1;">
                    <div style="display:flex;gap:7px;align-items:center;flex-wrap:wrap;">
                      <span class="pill pill-craft">${esc(r.kind)}</span>
                      ${r.url
                        ? `<a class="ext-link-sm" href="${esc(r.url)}" target="_blank" rel="noopener noreferrer" style="font-size:14px;">${esc(r.title)} ↗</a>`
                        : `<strong style="font-size:14px;">${esc(r.title)}</strong>`}
                    </div>
                    <div class="text-muted" style="font-size:11.5px;">${(r.tags || []).map(esc).join(' · ')}</div>
                  </div>
                  <div class="log-right">
                    ${renderStarsHTML(r)}
                    <button class="btn btn-ghost btn-xs text-danger" data-clear-rate="${esc(r.key)}" title="Remove rating">✕</button>
                  </div>
                </div>
              `).join('')}
            </div>
          ` : `
            <div class="empty-state">
              No star ratings yet.
            </div>
          `}
        </div>
      </div>
    `;

    bindStarBars(hostEl);
    bindThumbsBars(hostEl);
    hostEl.querySelector('#btn-copy-taste-code')?.addEventListener('click', () => {
      const code = encodeTasteCode();
      navigator.clipboard?.writeText(code)
        .then(() => window.AtelierUI?.toast('Copied your Taste Code! Send it to a friend 🤝'))
        .catch(() => prompt('Copy your Taste Code:', code));
    });
    hostEl.querySelector('#form-match-friend')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const raw = (new FormData(e.target).get('code') || '').trim();
      try {
        const fObj = decodeTasteCode(raw);
        lastFriendMatch = computeFriendMatch(fObj);
        renderTasteProfile(hostEl);
      } catch {
        window.AtelierUI?.toast('Hmm, that Taste Code looks incomplete—ask your friend to copy it again!');
      }
    });
    hostEl.querySelector('#btn-clear-match')?.addEventListener('click', () => { lastFriendMatch = null; renderTasteProfile(hostEl); });
    hostEl.querySelector('#btn-import-friend-picks')?.addEventListener('click', () => {
      if (!lastFriendMatch?.friendFavs?.length) return;
      const n = importFriendPicks(lastFriendMatch.name, lastFriendMatch.friendFavs);
      window.AtelierUI?.toast(n ? `Added ${n} picks from ${lastFriendMatch.name} to your Today feed! 🎁` : 'Already saved those picks!');
      renderTasteProfile(hostEl);
    });
    hostEl.querySelectorAll('[data-del-friend-pick]').forEach((b) => {
      b.addEventListener('click', () => {
        removeFriendPick(b.dataset.delFriendPick);
        renderTasteProfile(hostEl);
      });
    });
    hostEl.querySelector('#btn-tune-interests')?.addEventListener('click', () => openInterestPicker(false));
    hostEl.querySelector('#btn-reset-taste')?.addEventListener('click', () => {
      if (!confirm('Reset your personal taste algorithm and ratings on this device?')) return;
      S.mutate((s) => { s.taste = { ratings: {}, interests: [], signals: {}, dismissed: {}, friendPicks: [], onboarded: true }; });
      window.AtelierUI?.toast('Personal algorithm reset!');
    });

    hostEl.querySelectorAll('[data-taste-kind]').forEach((b) => {
      b.addEventListener('click', () => { profileFilter = b.dataset.tasteKind; renderTasteProfile(hostEl); });
    });

    hostEl.querySelectorAll('[data-clear-rate]').forEach((b) => {
      b.addEventListener('click', () => {
        S.mutate(() => { delete ensureTaste().ratings[b.dataset.clearRate]; });
      });
    });

    hostEl.querySelector('#btn-copy-taste')?.addEventListener('click', () => {
      const txt = getTasteSummaryText();
      if (!txt) return;
      navigator.clipboard?.writeText(txt).then(() => {
        window.AtelierUI.toast('Copied your Taste Summary!');
      }).catch(() => prompt('Copy your Taste Summary:', txt));
    });

    hostEl.querySelector('#btn-discuss-taste')?.addEventListener('click', () => {
      const txt = getTasteSummaryText();
      if (window.AtelierBubble) {
        window.AtelierBubble.openWithPrompt(`Based on my Taste Profile below, recommend 3 fresh movies, 3 albums, and 2 rabbit-hole topics I'd probably love:\n\n${txt}`);
      }
    });
  }

  // Trigger the friendly 10-second onboarding once for brand-new visitors (if not locked!)
  setTimeout(() => {
    const taste = ensureTaste();
    if (!taste.onboarded && !window.AtelierLock?.isLocked?.()) {
      openInterestPicker(true);
    }
  }, 450);

  window.AtelierTaste = {
    INTEREST_PACKS,
    setRating,
    syncRating,
    setRatingNote,
    getRating,
    recordSignal,
    dismissItem,
    isDismissed,
    getTagScores,
    hasAnyTasteData,
    scoreItem,
    explainPick,
    getDiscoverySeeds,
    scoreNewsItem,
    pickBestInitialIndex,
    pickSmartNextIndex,
    resetSeenDeck,
    resetAllSeenDecks,
    importFriendPicks,
    removeFriendPick,
    getFriendPicks,
    openInterestPicker,
    renderStarsHTML,
    bindStarBars,
    renderThumbsHTML,
    bindThumbsBars,
    getTasteSummaryText,
    renderTasteProfile,
    getCount: () => Object.keys(ensureTaste().ratings).length
  };
})();

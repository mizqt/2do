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
    if (!st.taste) st.taste = { ratings: {}, interests: [], signals: {}, onboarded: false };
    if (!st.taste.ratings) st.taste.ratings = {};
    if (!Array.isArray(st.taste.interests)) st.taste.interests = [];
    if (!st.taste.signals) st.taste.signals = {};
    return st.taste;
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
    const taste = ensureTaste();
    const ratings = Object.values(taste.ratings);
    const map = {}; // low -> { label, score, count }

    // 1. Seed from user's chosen Interest Stickers
    (taste.interests || []).forEach((id) => {
      const pack = INTEREST_PACKS.find((p) => p.id === id);
      if (!pack) return;
      const cleanLabel = pack.label.replace(/^[^\w]+/, '').trim();
      const low = cleanLabel.toLowerCase();
      map[low] = { label: cleanLabel, score: 2.5, count: 1 };
    });

    // 2. Add passive reading/saving signals
    if (!kindFilter) {
      Object.entries(taste.signals || {}).forEach(([low, obj]) => {
        if (!map[low]) map[low] = { label: obj.label, score: 0, count: 0 };
        map[low].score += (obj.score || 0) * 0.7;
      });
    }

    // 3. Add explicit 1–5 star ratings
    ratings.forEach((r) => {
      if (kindFilter && r.kind !== kindFilter) return;
      const w = starWeight(r.stars);
      (r.tags || []).forEach((tg) => {
        const low = tg.toLowerCase();
        if (!map[low]) map[low] = { label: tg, score: 0, count: 0 };
        map[low].score += w;
        map[low].count += 1;
      });
    });
    return map;
  }

  function hasAnyTasteData() {
    const t = ensureTaste();
    return Object.keys(t.ratings).length > 0 || (t.interests || []).length > 0 || Object.keys(t.signals || {}).length > 0;
  }

  function scoreItem(tags, key = null, kindFilter = null, extraText = '') {
    const scores = getTagScores(kindFilter);
    const allScores = kindFilter ? getTagScores(null) : scores;
    const kwSet = getInterestKeywordSet();
    let total = 0;

    const cleanTags = normalizeTags(tags);
    cleanTags.forEach((tg) => {
      const low = tg.toLowerCase();
      if (scores[low]) total += scores[low].score * 1.15;
      else if (allScores[low]) total += allScores[low].score * 0.6;
    });

    // Keyword matching against user's chosen Interest Stickers (works immediately on visit #1!)
    if (kwSet.size > 0) {
      const hay = `${cleanTags.join(' ')} ${extraText || ''}`.toLowerCase();
      let kwHits = 0;
      kwSet.forEach((kw) => {
        if (hay.includes(kw)) kwHits += 1;
      });
      if (kwHits > 0) total += Math.min(4.5, kwHits * 1.6);
    }

    if (key) {
      const existing = getRating(key);
      if (existing === 1 || existing === 2) total -= 5;
    }
    return Math.round(total * 10) / 10;
  }

  // Pick personalized starting item for today (rotates daily among top-scoring matches!)
  function pickBestInitialIndex(items, getTagsFn, getKeyFn, kindFilter = null, getTextFn = null, dayHash = 0) {
    if (!items || !items.length) return 0;
    if (!hasAnyTasteData()) return dayHash % items.length;
    const scored = items.map((item, idx) => ({
      idx,
      score: scoreItem(getTagsFn(item), getKeyFn(item), kindFilter, getTextFn ? getTextFn(item) : '')
    })).sort((a, b) => b.score - a.score);
    const topPool = scored.slice(0, Math.min(4, scored.length)).filter((x) => x.score > 0.5);
    if (!topPool.length) return dayHash % items.length;
    return topPool[dayHash % topPool.length].idx;
  }

  // Session-level non-repeating deck tracker so clicking "Next ↻" cycles through
  // the ENTIRE catalog (favorites first, fresh discoveries next) before ever repeating!
  const seenDeckMap = {};

  function resetSeenDeck(deckKey) {
    if (deckKey) delete seenDeckMap[deckKey];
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
    const payload = {
      n: (st.userName || 'Friend').slice(0, 24),
      i: (taste.interests || []).slice(0, 14),
      t: topTags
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

    let suggestion = 'Spin the Weekend Bucket Wheel or play a round of Geo-Detective together!';
    if (sharedIds.includes('cinema') || sharedIds.includes('anime')) suggestion = 'Movie night pick: Whiplash, Moneyball, or Spirited Away + late-night street food!';
    else if (sharedIds.includes('soccer') || sharedIds.includes('basketball') || sharedIds.includes('mma')) suggestion = 'Catch a live match together & sketch formations on the Tactics Chalkboard!';
    else if (sharedIds.includes('ttrpg') || sharedIds.includes('gaming')) suggestion = 'Run a wild 20-minute custom TTRPG session or compare Scoundrel high scores!';
    else if (sharedIds.includes('history') || sharedIds.includes('geography')) suggestion = 'Go head-to-head on Chronology Shuffle & Geo-Detective!';

    return { name: friendObj.n || 'Friend', pct, sharedLabels, onlyMe, onlyFriend, suggestion };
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
                <h2 style="margin:0;">${isFirstVisit ? '👋 Welcome! Pick Your Vibes' : '🎛️ Tune Your Recommendation Algorithm'}</h2>
                <div class="text-muted" style="font-size:12px;">Saved privately on <strong>your</strong> device — everyone gets their own personal picks &amp; radar!</div>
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
              : '<span class="text-muted" style="font-size:13px;">No interest stickers picked yet—tap <strong>🎛️ Edit My Interests</strong> so recommendations match your vibe right away!</span>'}
          </div>
        </div>

        <div class="grid-2">
          <div class="card" style="border-color:var(--body);">
            <div class="card-header"><h3 class="card-title">💚 What Your Algorithm Boosts</h3></div>
            <div class="filter-bar">
              ${loved.length
                ? loved.map((t) => `<span class="pill pill-body">★ ${esc(t.label)} (+${t.score.toFixed(1)})</span>`).join('')
                : '<span class="text-muted" style="font-size:13px;">Pick interests or rate/save items and your personal patterns will appear here!</span>'}
            </div>
          </div>

          <div class="card" style="border-color:var(--culture);">
            <div class="card-header"><h3 class="card-title">👎 Dialing Down</h3></div>
            <div class="filter-bar">
              ${lessOf.length
                ? lessOf.map((t) => `<span class="pill pill-danger">${esc(t.label)} (${t.score.toFixed(1)})</span>`).join('')
                : '<span class="text-muted" style="font-size:13px;">Anything you rate 1–2★ shows up here so your recommendations show less of it.</span>'}
            </div>
          </div>
        </div>

        <div class="card" style="border-color:var(--mind);">
          <div class="card-header" style="flex-wrap:wrap;">
            <h3 class="card-title">🤝 Taste Match With a Friend</h3>
            <button type="button" class="btn btn-primary btn-xs" id="btn-copy-taste-code">📋 Copy My Taste Code</button>
          </div>
          <p class="text-muted" style="font-size:12.5px;margin:0 0 10px;">
            Send your Taste Code to a friend (only shares your nickname &amp; vibes—zero private notes!), or paste theirs below to see how well you match:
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
                <div class="text-muted" style="margin-top:2px;">💡 <strong>Hangout idea:</strong> ${esc(lastFriendMatch.suggestion)}</div>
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
              No star ratings yet! Rate any Music pick, Movie, Food spot, News story, History Article, or Unique Read—plus saving &amp; reading automatically trains your personal algorithm!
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
    hostEl.querySelector('#btn-tune-interests')?.addEventListener('click', () => openInterestPicker(false));
    hostEl.querySelector('#btn-reset-taste')?.addEventListener('click', () => {
      if (!confirm('Reset your personal taste algorithm and ratings on this device?')) return;
      S.mutate((s) => { s.taste = { ratings: {}, interests: [], signals: {}, onboarded: true }; });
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
    getRating,
    recordSignal,
    getTagScores,
    hasAnyTasteData,
    scoreItem,
    scoreNewsItem,
    pickBestInitialIndex,
    pickSmartNextIndex,
    resetSeenDeck,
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

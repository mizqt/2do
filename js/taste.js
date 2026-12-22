/* =========================================================
   My Atelier — Personal Taste Engine & Rating System
   Rate any recommendation or news story (1–5 ★) so Atelier
   learns your preferences, ranks news & picks "For You",
   and builds a live exportable Taste Profile.
   ========================================================= */

(function () {
  const S = window.AtelierStore;
  const esc = S.escapeHTML;

  function ensureTaste() {
    const st = S.getState();
    if (!st.taste) {
      st.taste = { ratings: {} };
    }
    if (!st.taste.ratings) st.taste.ratings = {};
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
      // Clicking the same star again clears the rating
      if (prev && prev.stars === stars) {
        delete taste.ratings[key];
      } else {
        taste.ratings[key] = {
          key,
          stars: Number(stars),
          kind: kind || 'Item',
          title: title || key,
          tags: cleanTags,
          url: url || '',
          date: S.prettyDate(),
          ts: Date.now()
        };
      }
    });
  }

  function getRating(key) {
    return ensureTaste().ratings[key]?.stars || 0;
  }

  function getTagScores(kindFilter = null) {
    const ratings = Object.values(ensureTaste().ratings);
    const map = {}; // low -> { label, score, count }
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

  function scoreItem(tags, key = null, kindFilter = null) {
    const scores = getTagScores(kindFilter);
    const allScores = kindFilter ? getTagScores(null) : scores;
    let total = 0;
    normalizeTags(tags).forEach((tg) => {
      const low = tg.toLowerCase();
      if (scores[low]) total += scores[low].score * 1.2;
      else if (allScores[low]) total += allScores[low].score * 0.6;
    });
    // Also check lightweight keyword overlap from loved news titles
    if (key) {
      const existing = getRating(key);
      if (existing === 1 || existing === 2) total -= 5;
    }
    return Math.round(total * 10) / 10;
  }

  // Pick next recommendation intelligently: prefer higher-affinity & unrated items while cycling cleanly
  function pickSmartNextIndex(items, currentIndex, getTagsFn, getKeyFn, kindFilter = null) {
    if (!items || items.length <= 1) return 0;
    const totalRatings = Object.keys(ensureTaste().ratings).length;
    if (totalRatings === 0) return (currentIndex + 1) % items.length;

    const candidates = items.map((item, idx) => {
      if (idx === currentIndex) return null;
      const key = getKeyFn(item);
      const rated = getRating(key);
      let s = scoreItem(getTagsFn(item), key, kindFilter);
      if (!rated) s += 1.2; // prefer fresh unrated discoveries
      else if (rated <= 2) s -= 6;
      // Add tiny randomness so cycling feels organic and never gets stuck bouncing between 2 items
      s += Math.random() * 1.6;
      return { idx, score: s };
    }).filter(Boolean);

    candidates.sort((a, b) => b.score - a.score);
    return candidates[0].idx;
  }

  // Score news articles using both tag weights and keywords from high-rated news headlines
  function scoreNewsItem(newsItem) {
    const ratings = Object.values(ensureTaste().ratings);
    const newsRatings = ratings.filter((r) => r.kind === 'News');
    let score = scoreItem([newsItem.tag, newsItem.source], 'news:' + newsItem.title, 'News');

    const hay = `${newsItem.title || ''} ${newsItem.summary || ''}`.toLowerCase();
    newsRatings.forEach((r) => {
      const w = starWeight(r.stars);
      const words = (r.title || '').toLowerCase().split(/[^a-z0-9]+/).filter((x) => x.length >= 4);
      let hits = 0;
      words.forEach((wd) => { if (hay.includes(wd)) hits += 1; });
      if (hits >= 1) score += (w * Math.min(2, hits) * 0.65);
    });
    return Math.round(score * 10) / 10;
  }

  // Compact reusable inline 5-star rating bar HTML
  function renderStarsHTML({ key, kind, title, tags = [], url = '' }) {
    const current = getRating(key);
    const dataPayload = esc(JSON.stringify({ key, kind, title, tags, url }));
    const label = current ? `${current}/5` : 'Rate';
    return `
      <div class="taste-rate-bar" data-rate-payload="${dataPayload}">
        <span class="taste-rate-label">${label}</span>
        <div class="stars">
          ${[1, 2, 3, 4, 5].map((n) => `
            <button type="button" class="star-btn ${current >= n ? 'lit' : ''}" data-rate-star="${n}" title="Rate ${n}/5 stars">★</button>
          `).join('')}
        </div>
      </div>
    `;
  }

  // Bind all .taste-rate-bar widgets inside any container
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
              else if (stars >= 4) window.AtelierUI.toast(`Rated ${stars}★ — Got it! I’ll recommend more like this.`);
              else if (stars <= 2) window.AtelierUI.toast(`Rated ${stars}★ — Noted! I’ll show less like this.`);
              else window.AtelierUI.toast(`Rated ${stars}★ — Saved to your Taste Profile!`);
            }
          } catch {}
        });
      });
    });
  }

  function getTasteSummaryText() {
    const ratings = Object.values(ensureTaste().ratings);
    if (!ratings.length) return '';
    const scores = Object.values(getTagScores(null)).sort((a, b) => b.score - a.score);
    const lovedTags = scores.filter((x) => x.score > 0.5).slice(0, 8).map((x) => x.label);
    const dislikedTags = scores.filter((x) => x.score < -0.5).slice(-5).map((x) => x.label);
    const topFavorites = ratings.filter((r) => r.stars >= 4).sort((a, b) => b.stars - a.stars || b.ts - a.ts).slice(0, 6).map((r) => `${r.title} (${r.kind}, ${r.stars}★)`);

    const lines = [];
    if (lovedTags.length) lines.push(`Likes / Preferred themes: ${lovedTags.join(', ')}`);
    if (dislikedTags.length) lines.push(`Prefers less of: ${dislikedTags.join(', ')}`);
    if (topFavorites.length) lines.push(`Top rated favorites: ${topFavorites.join('; ')}`);
    return lines.join('\n');
  }

  /* -------------------------------------------------------
     MY TASTE PROFILE VIEW (Home Tab: ⭐ My Taste)
     ------------------------------------------------------- */
  let profileFilter = 'All';

  function renderTasteProfile(hostEl) {
    if (!hostEl) return;
    const ratings = Object.values(ensureTaste().ratings).sort((a, b) => (b.ts || 0) - (a.ts || 0));
    const tagList = Object.values(getTagScores(null)).sort((a, b) => b.score - a.score);
    const loved = tagList.filter((x) => x.score > 0).slice(0, 12);
    const lessOf = tagList.filter((x) => x.score < 0).reverse().slice(0, 8);
    const kinds = ['All', ...Array.from(new Set(ratings.map((r) => r.kind)))];
    const filtered = ratings.filter((r) => profileFilter === 'All' || r.kind === profileFilter);

    hostEl.innerHTML = `
      <div class="open-section">
        <div class="section-head">
          <h2 class="section-heading">⭐ Your Taste Profile (${ratings.length} rated)</h2>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="btn btn-primary btn-xs" id="btn-copy-taste" ${ratings.length ? '' : 'disabled'}>📋 Copy My Taste Summary</button>
            <button class="btn btn-xs" id="btn-discuss-taste" ${ratings.length ? '' : 'disabled'}>💬 Ask Bubble for Custom Picks</button>
          </div>
        </div>

        <div class="grid-2">
          <div class="card" style="border-color:var(--body);">
            <div class="card-header"><h3 class="card-title">💚 What You Love More Of</h3></div>
            <div class="filter-bar">
              ${loved.length
                ? loved.map((t) => `<span class="pill pill-body">★ ${esc(t.label)} (+${t.score.toFixed(1)})</span>`).join('')
                : '<span class="text-muted" style="font-size:13px;">Rate a few songs, movies, news stories, food spots, or articles 4–5★ and your favorite patterns will appear here!</span>'}
            </div>
          </div>

          <div class="card" style="border-color:var(--culture);">
            <div class="card-header"><h3 class="card-title">👎 Dialing Down</h3></div>
            <div class="filter-bar">
              ${lessOf.length
                ? lessOf.map((t) => `<span class="pill pill-danger">${esc(t.label)} (${t.score.toFixed(1)})</span>`).join('')
                : '<span class="text-muted" style="font-size:13px;">Anything you rate 1–2★ shows up here so Atelier knows to recommend less of it.</span>'}
            </div>
          </div>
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
              No ratings yet! Click the <strong>★ ★ ★ ★ ★</strong> stars on any Music pick, Movie, Food spot, Daily News headline, History Article, or Unique Read—Atelier will learn your taste automatically.
            </div>
          `}
        </div>
      </div>
    `;

    bindStarBars(hostEl);

    hostEl.querySelectorAll('[data-taste-kind]').forEach((b) => {
      b.addEventListener('click', () => { profileFilter = b.dataset.tasteKind; renderTasteProfile(hostEl); });
    });

    hostEl.querySelectorAll('[data-clear-rate]').forEach((b) => {
      b.addEventListener('click', () => {
        S.mutate(() => { delete ensureTaste().ratings[b.dataset.clearRate]; });
      });
    });

    const copyBtn = hostEl.querySelector('#btn-copy-taste');
    if (copyBtn) {
      copyBtn.addEventListener('click', () => {
        const txt = getTasteSummaryText();
        if (!txt) return;
        navigator.clipboard?.writeText(txt).then(() => {
          window.AtelierUI.toast('Copied your Taste Summary! You can paste it anywhere.');
        }).catch(() => {
          prompt('Copy your Taste Summary:', txt);
        });
      });
    }

    const discBtn = hostEl.querySelector('#btn-discuss-taste');
    if (discBtn) {
      discBtn.addEventListener('click', () => {
        const txt = getTasteSummaryText();
        if (window.AtelierBubble) {
          window.AtelierBubble.openWithPrompt(`Based on my Taste Profile below, recommend 3 fresh movies, 3 albums, and 2 rabbit-hole topics I'd probably love:\n\n${txt}`);
        }
      });
    }
  }

  window.AtelierTaste = {
    setRating,
    getRating,
    getTagScores,
    scoreItem,
    scoreNewsItem,
    pickSmartNextIndex,
    renderStarsHTML,
    bindStarBars,
    getTasteSummaryText,
    renderTasteProfile,
    getCount: () => Object.keys(ensureTaste().ratings).length
  };
})();

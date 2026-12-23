/* =========================================================
   My Atelier — Wide Multi-Source Search & Guide Engine
   Searches far beyond Wikipedia:
   - Live Game Wikis (PoE 2 Wiki, BG3 Wiki, Minecraft Wiki, etc.)
   - StackExchange Q&A Guides (Arqade Gaming, RPG, Movies, History, Photo, Cooking, Music)
   - Hacker News Web Discussions & Tutorials
   - Wikipedia (Smart Cast, Plot, Soundtrack & Section Parser)
   - TVMaze (TV Cast w/ Photos) · Jikan (Anime) · Open Library (Books)
   - Context-Aware Wide-Web Guide Launchers (Maxroll, Mobalytics, YouTube, Reddit, Steam, Google)
   ========================================================= */

(function () {
  const S = window.AtelierStore;
  const esc = S.escapeHTML;

  const SCOPES = [
    { id: 'all',    label: '🌐 All Sources' },
    { id: 'mine',   label: '📁 My Stuff' },
    { id: 'guides', label: '🎮 Game Guides & Wikis' },
    { id: 'media',  label: '🎬 Movies, TV & Anime' },
    { id: 'books',  label: '📚 Books & Deep Reads' },
    { id: 'hobby',  label: '🎲 TTRPG & Hobbies' }
  ];

  function searchMyStuff(rawQuery) {
    const st = S.getState();
    const q = String(rawQuery || '').trim().toLowerCase();
    const hits = [];
    const check = (blob) => !q || String(blob || '').toLowerCase().includes(q);
    const add = (badge, title, detail, navFn, url = '') => {
      hits.push({ badge, title, detail, navFn, url });
    };

    // 1. Currently Into
    Object.entries(st.currentlyInto || {}).forEach(([k, val]) => {
      if (!val) return;
      const note = st.currentlyMeta?.[k] || '';
      const vibe = st.currentlyVibe?.[k] || '';
      if (check(`${k} ${val} ${note} ${vibe}`)) {
        add('📌 Currently Into', val, [k, note, vibe].filter(Boolean).join(' · '), () => window.AtelierUI.navigate('dashboard'));
      }
    });
    // 2. Books, Film & Games Library
    (st.vault || []).forEach((v) => {
      if (check(`${v.title} ${v.type} ${v.status} ${v.progress} ${v.takeaway}`)) {
        add(`📚 ${v.type}`, v.title, [v.status, v.rating ? `${v.rating}★` : '', v.takeaway || v.progress].filter(Boolean).join(' · '), () => {
          window.AtelierModuleViews?.openVaultTab?.('library');
          window.AtelierUI.navigate('vault');
        });
      }
    });
    // 3. Game Build & Guide Decks
    (st.gameDecks || []).forEach((d) => {
      if (check(`${d.game} ${d.buildTitle} ${d.classInfo} ${d.skillsNotes} ${d.bossTips}`)) {
        add('⚔️ Build Deck', `${d.game} — ${d.buildTitle}`, d.classInfo || d.skillsNotes || '', () => {
          window.AtelierModuleViews?.openVaultTab?.('guides');
          window.AtelierUI.navigate('vault');
        }, d.buildUrl || '');
      }
    });
    // 4. Read Later
    (st.readLater || []).forEach((rl) => {
      if (check(`${rl.title} ${rl.source} ${rl.summary}`)) {
        add('🔖 Read Later', rl.title, [rl.done ? '✓ Done' : 'Unread', rl.source].filter(Boolean).join(' · '), () => {
          window.AtelierDiscoverView?.setNewsSubTab?.('later');
          window.AtelierUI.navigate('discover');
        }, rl.url || '');
      }
    });
    // 5. Scrapbook
    (st.scrapbook || []).forEach((sc) => {
      if (check(`${sc.title} ${sc.kind} ${sc.subtitle} ${sc.body}`)) {
        add(`♥ ${sc.kind || 'Saved'}`, sc.title, sc.body || sc.subtitle || '', () => {
          window.AtelierCoreViews?.setHomeTab?.('saved');
          window.AtelierUI.navigate('dashboard');
        }, sc.url || '');
      }
    });
    // 6. Creative Projects & Sparks
    (st.projects || []).forEach((p) => {
      if (check(`${p.title} ${p.medium} ${p.status} ${p.notes}`)) {
        add(`🖌️ ${p.medium}`, p.title, `${p.status} · ${p.progress}%${p.notes ? ' · ' + p.notes : ''}`, () => window.AtelierUI.navigate('studio'));
      }
    });
    (st.sparks || []).forEach((sp) => {
      if (check(`${sp.text} ${sp.medium} ${sp.source}`)) {
        add('✨ Spark', sp.text.slice(0, 90), [sp.medium, sp.source].filter(Boolean).join(' · '), () => window.AtelierUI.navigate('studio'));
      }
    });
    // 7. Food & Brew Zine + Filmography
    (st.worldcraft?.foodZine || []).forEach((fz) => {
      if (check(`${fz.title} ${fz.spot} ${fz.tag} ${fz.note}`)) {
        add('🍜 Food Zine', fz.title, [fz.spot, fz.note].filter(Boolean).join(' · '), () => {
          window.AtelierWorldcraftView?.setTab?.('zine');
          window.AtelierUI.navigate('worldcraft');
        });
      }
    });
    (st.worldcraft?.filmTracks || []).forEach((ft) => {
      const titles = (ft.entries || []).map((e) => e.title).join(', ');
      if (check(`${ft.creator} ${ft.role} ${titles}`)) {
        add('🎬 Filmography', ft.creator, [ft.role, titles].filter(Boolean).join(' · '), () => {
          window.AtelierModuleViews?.openVaultTab?.('film');
          window.AtelierUI.navigate('vault');
        });
      }
    });
    // 8. Sports Following & Matchday Notes
    (st.sports?.following || []).forEach((f) => {
      if (check(`${f.name} ${f.sport}`)) {
        add(`⚽ ${f.sport}`, f.name, 'Followed team / player', () => window.AtelierUI.navigate('body'));
      }
    });
    (st.sports?.matchLog || []).forEach((m) => {
      if (check(`${m.title} ${m.sport} ${m.note}`)) {
        add('📈 Matchday', m.title, [m.sport, m.note].filter(Boolean).join(' · '), () => window.AtelierUI.navigate('body'));
      }
    });
    // 9. Solo TTRPG Stories & Codex
    (st.ttrpg?.campaigns || []).forEach((c) => {
      if (check(`${c.title} ${c.genre} ${c.character?.name} ${c.codex?.notes}`)) {
        add('🎲 TTRPG Story', c.title, `${c.genre} · Hero: ${c.character?.name || 'Traveler'}`, () => window.AtelierUI.navigate('ttrpg'));
      }
      (c.codex?.npcs || []).forEach((n) => {
        if (check(`${n.name} ${n.status} ${n.note}`)) {
          add('👥 Codex NPC', n.name, `${c.title} · ${n.status}${n.note ? ' · ' + n.note : ''}`, () => window.AtelierUI.navigate('ttrpg'));
        }
      });
      (c.codex?.locations || []).forEach((l) => {
        if (check(`${l.name} ${l.note}`)) {
          add('🗺️ Codex Place', l.name, `${c.title}${l.note ? ' · ' + l.note : ''}`, () => window.AtelierUI.navigate('ttrpg'));
        }
      });
    });
    // 10. Bucket List
    (st.bucketList || []).forEach((b) => {
      if (check(`${b.title} ${b.category}`)) {
        add('🎡 Bucket List', b.title, `${b.done ? '✓ Done' : 'To try'} · ${b.category}`, () => window.AtelierUI.navigate('routine'));
      }
    });

    return hits.slice(0, 30);
  }

  let lastMyStuffHits = [];

  function renderMyStuffBlock(query, fullPage = false) {
    lastMyStuffHits = searchMyStuff(query);
    if (!fullPage && !lastMyStuffHits.length) return '';
    return `
      <div class="search-section-box" style="border-color:var(--craft);">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
          <span class="pill pill-craft">📁 ${query ? `In Your Atelier (${lastMyStuffHits.length})` : `Your Saved Stuff (${lastMyStuffHits.length})`}</span>
          ${!fullPage ? '<button type="button" class="btn btn-ghost btn-xs" data-set-scope="mine">View Only My Stuff →</button>' : ''}
        </div>
        ${lastMyStuffHits.length ? `
          <div class="stack" style="gap:6px;">
            ${lastMyStuffHits.slice(0, fullPage ? 30 : 4).map((h, idx) => `
              <div class="log-row" style="padding:8px 10px;">
                <div class="log-left" style="flex:1;">
                  <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
                    <span class="pill" style="font-size:10.5px;padding:1px 7px;">${esc(h.badge)}</span>
                    <strong style="font-size:13.5px;">${esc(h.title)}</strong>
                  </div>
                  ${h.detail ? `<div class="text-muted" style="font-size:12px;margin-top:2px;">${esc(h.detail.slice(0, 140))}</div>` : ''}
                </div>
                <div class="log-right">
                  ${h.url ? `<a class="btn btn-ghost btn-xs" href="${esc(h.url)}" target="_blank" rel="noopener noreferrer">↗</a>` : ''}
                  <button type="button" class="btn btn-xs" data-mystuff-open="${idx}">Open →</button>
                </div>
              </div>
            `).join('')}
          </div>
        ` : `<div class="empty-state">${query ? `Nothing saved in your Atelier matching “${esc(query)}” yet.` : 'Nothing saved yet — add books, sparks, Read Later links, teams, or TTRPG stories and search them all right here!'}</div>`}
      </div>
    `;
  }

  // Auto-expand popular gaming/hobby shorthand across many genres
  const ABBREVIATIONS = [
    [/\bpoe\s*2\b/gi, 'Path of Exile 2'],
    [/\bpoe\s*1\b/gi, 'Path of Exile'],
    [/\bbg\s*3\b/gi, "Baldur's Gate 3"],
    [/\bfm\s*24\b|\bfm\s*25\b|\bfm\s*26\b/gi, 'Football Manager'],
    [/\bsts\b/gi, 'Slay the Spire'],
    [/\bcs2\b/gi, 'Counter-Strike 2'],
    [/\bd&d\b|\bdnd\b/gi, 'Dungeons & Dragons'],
    [/\bttrpg\b/gi, 'tabletop RPG'],
    [/\blotr\b/gi, 'Lord of the Rings'],
    [/\bmhw\b/gi, 'Monster Hunter Wilds']
  ];

  // Direct CORS-friendly community Game Wikis across many genres
  const GAME_WIKIS = [
    {
      name: 'PoE 2 Wiki',
      match: /\b(poe\s*2|path of exile 2)\b/i,
      strip: /\b(poe\s*2|path of exile 2|guide|build|tips|how to)\b/gi,
      api: 'https://www.poe2wiki.net/w/api.php',
      pageBase: 'https://www.poe2wiki.net/wiki/'
    },
    {
      name: 'BG3 Wiki',
      match: /\b(bg\s*3|baldur'?s gate 3)\b/i,
      strip: /\b(bg\s*3|baldur'?s gate 3|guide|build|tips)\b/gi,
      api: 'https://bg3.wiki/w/api.php',
      pageBase: 'https://bg3.wiki/wiki/'
    },
    {
      name: 'Minecraft Wiki',
      match: /\bminecraft\b/i,
      strip: /\b(minecraft|guide|tips|how to)\b/gi,
      api: 'https://minecraft.wiki/api.php',
      pageBase: 'https://minecraft.wiki/w/'
    },
    {
      name: 'Terraria Wiki',
      match: /\bterraria\b/i,
      strip: /\b(terraria|guide|build|tips|how to)\b/gi,
      api: 'https://terraria.wiki.gg/api.php',
      pageBase: 'https://terraria.wiki.gg/wiki/'
    },
    {
      name: 'Stardew Valley Wiki',
      match: /\bstardew(\s+valley)?\b/i,
      strip: /\b(stardew|valley|guide|tips|how to)\b/gi,
      api: 'https://stardewvalleywiki.com/mediawiki/api.php',
      pageBase: 'https://stardewvalleywiki.com/'
    },
    {
      name: 'Hollow Knight Wiki',
      match: /\bhollow knight\b/i,
      strip: /\b(hollow knight|guide|boss|tips)\b/gi,
      api: 'https://hollowknight.wiki/api.php',
      pageBase: 'https://hollowknight.wiki/w/'
    }
  ];

  const INTENT_PATTERNS = [
    { intent: 'guide',      regex: /\b(guide|build|leveling|walkthrough|boss|tips|how to|best|strategy|tier list|craft|crafting|ascendancy|starter|meta|panduan|cara|resep|build terbaik)\b/i, sectionMatch: /^(gameplay|mechanics|development|plot|cara bermain)$/i, hint: 'video game' },
    { intent: 'cast',       regex: /\b(cast|actors?|actress(?:es)?|starring|who plays|who played|voice cast|voice actors?|characters?|pemeran|pemain|aktor|aktris|tokoh)\b/i, sectionMatch: /^(cast|main cast|voice cast|cast and characters|characters|starring|pemeran|pemain|tokoh)$/i, hint: 'film' },
    { intent: 'plot',       regex: /\b(plot|synopsis|summary|ending|story|what happens|alur|sinopsis|cerita)\b/i, sectionMatch: /^(plot|synopsis|premise|story|storyline|alur|sinopsis|jalan cerita)$/i, hint: '' },
    { intent: 'soundtrack', regex: /\b(soundtrack|ost|music|songs?|score|composer|tracklist|lagu|musik)\b/i, sectionMatch: /^(music|soundtrack|score|track listing|songs|musik|jalur suara)$/i, hint: '' },
    { intent: 'episodes',   regex: /\b(episodes?|seasons?|episode|musim)\b/i, sectionMatch: /^(episodes|series overview|seasons|episode|daftar episode)$/i, hint: 'TV series' },
    { intent: 'book',       regex: /\b(book|novel|author|pages|read|buku|penulis)\b/i, sectionMatch: /^(plot|summary|background|themes|synopsis|sinopsis|tema)$/i, hint: 'novel' },
    { intent: 'anime',      regex: /\b(anime|manga|studio|va)\b/i, sectionMatch: /^(plot|characters|voice cast|cast|anime|pemeran|tokoh)$/i, hint: 'anime' }
  ];

  const SAMPLE_QUERIES = [
    'elden ring boss guide',
    'whiplash cast',
    'football manager tactics',
    'balatro joker synergy',
    'solo ttrpg tips',
    'sejarah majapahit'
  ];

  const searchState = {
    query: '',
    scope: 'all',
    lang: 'auto', // 'auto' | 'en' | 'id'
    loading: false,
    error: null,
    result: null,
    trail: [],
    homeInlineOpen: false,
    expandedSeAnswer: {} // question_id -> answer HTML/text
  };

  function detectSearchLang(raw) {
    if (searchState.lang === 'id') return 'id';
    if (searchState.lang === 'en') return 'en';
    // Prioritize English first unless the query clearly uses Indonesian words
    const low = ` ${String(raw || '').toLowerCase()} `;
    if (/\b(sejarah|pemeran|pemain|resep|panduan|cara|siapa|apa itu|wisata|makanan|minuman|majapahit|sriwijaya|nusantara|rumahan|terbaik|adalah)\b/.test(low)) {
      return 'id';
    }
    return 'en';
  }

  async function fetchJSON(url, ms = 7500) {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), ms);
    try {
      const res = await fetch(url, { signal: ctrl.signal });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } finally {
      clearTimeout(t);
    }
  }

  function expandQuery(raw) {
    let out = raw.trim();
    for (const [rx, rep] of ABBREVIATIONS) {
      out = out.replace(rx, rep);
    }
    return out;
  }

  function parseUserQuery(raw) {
    const expanded = expandQuery(raw);
    let intent = 'general';
    let sectionMatch = null;
    let hint = '';
    let subject = expanded;

    for (const rule of INTENT_PATTERNS) {
      if (rule.regex.test(expanded)) {
        intent = rule.intent;
        sectionMatch = rule.sectionMatch;
        hint = rule.hint;
        subject = expanded.replace(rule.regex, '').replace(/\s{2,}/g, ' ').trim();
        break;
      }
    }
    if (!subject) subject = expanded;

    // Detect matching specialized Game Wiki
    const matchedWiki = GAME_WIKIS.find((gw) => gw.match.test(raw) || gw.match.test(expanded)) || null;
    if (matchedWiki && intent === 'general') intent = 'guide';

    return { raw: raw.trim(), expanded, subject, intent, sectionMatch, hint, matchedWiki };
  }

  function chooseStackExchangeSite(parsed, scope) {
    const low = parsed.expanded.toLowerCase();
    if (scope === 'guides' || parsed.matchedWiki || /\b(poe|path of exile|elden ring|baldur|minecraft|zelda|build|boss|leveling|dps|quest|steam|game|gaming|terraria|hollow knight|monster hunter|diablo|cyberpunk)\b/.test(low)) {
      return { site: 'gaming', label: 'Arqade Gaming Guides & Q&A' };
    }
    if (/\b(ttrpg|dungeons|d&d|solo rpg|gm|oracle|dice|pathfinder|campaign|character sheet)\b/.test(low)) {
      return { site: 'rpg', label: 'Tabletop RPG Guides & Q&A' };
    }
    if (scope === 'media' || /\b(movie|film|ending|cast|scene|director|cinema|tv show)\b/.test(low)) {
      return { site: 'movies', label: 'Movies & TV Analysis' };
    }
    if (/\b(photo|camera|lens|aperture|iso|photography)\b/.test(low)) {
      return { site: 'photo', label: 'Photography Guides' };
    }
    if (/\b(cook|recipe|ramen|pasta|coffee|bake|kitchen|food)\b/.test(low)) {
      return { site: 'cooking', label: 'Cooking & Food Guides' };
    }
    if (/\b(music|guitar|piano|chord|synth|mix|beat|daw)\b/.test(low)) {
      return { site: 'music', label: 'Music Craft Q&A' };
    }
    if (/\b(history|ancient|empire|war|century|medieval|roman)\b/.test(low)) {
      return { site: 'history', label: 'History Deep Q&A' };
    }
    if (scope === 'hobby') return { site: 'rpg', label: 'Tabletop RPG Guides & Q&A' };
    return { site: 'gaming', label: 'Arqade Gaming Guides & Q&A' };
  }

  function decodeHTML(str) {
    const el = document.createElement('textarea');
    el.innerHTML = str || '';
    return el.value;
  }

  function stripTags(html) {
    const doc = new DOMParser().parseFromString(html || '', 'text/html');
    return (doc.body.textContent || '').replace(/\s+/g, ' ').trim();
  }

  function cleanWikiHTMLToListAndText(html) {
    const doc = new DOMParser().parseFromString(html || '', 'text/html');
    doc.querySelectorAll('.mw-editsection, sup.reference, style, script, .noprint, .thumb, table.infobox').forEach((el) => el.remove());

    const listItems = [];
    doc.querySelectorAll('ul > li').forEach((li) => {
      const txt = (li.textContent || '').replace(/\s+/g, ' ').trim();
      if (txt && txt.length > 2 && txt.length < 340) listItems.push(txt);
    });

    if (listItems.length < 3) {
      doc.querySelectorAll('table.wikitable tr').forEach((tr) => {
        const cells = Array.from(tr.querySelectorAll('td')).map((td) => (td.textContent || '').replace(/\s+/g, ' ').trim()).filter(Boolean);
        if (cells.length >= 2) listItems.push(`${cells[0]} — ${cells[1]}`);
      });
    }

    const paragraphs = [];
    doc.querySelectorAll('p').forEach((p) => {
      const txt = (p.textContent || '').replace(/\s+/g, ' ').trim();
      if (txt && txt.length > 25) paragraphs.push(txt);
    });

    return { items: listItems.slice(0, 40), paragraphs: paragraphs.slice(0, 5) };
  }

  async function fetchWikiPageDetails(title, preferredSectionRegex, wikiLang = 'en') {
    const host = wikiLang === 'id' ? 'id.wikipedia.org' : 'en.wikipedia.org';
    const encoded = encodeURIComponent(title);
    const [summaryRes, sectionsRes] = await Promise.allSettled([
      fetchJSON(`https://${host}/api/rest_v1/page/summary/${encoded}`),
      fetchJSON(`https://${host}/w/api.php?action=parse&page=${encoded}&prop=sections&format=json&origin=*`)
    ]);

    const summary = summaryRes.status === 'fulfilled' ? summaryRes.value : null;
    const rawSections = sectionsRes.status === 'fulfilled' ? (sectionsRes.value?.parse?.sections || []) : [];

    const usefulSections = rawSections.filter(
      (s) => Number(s.toclevel) <= 2 && !/^(references|external links|see also|notes|bibliography|further reading|citations|referensi|pranala luar|lihat pula|catatan|daftar pustaka)$/i.test(s.line.replace(/<[^>]+>/g, ''))
    );

    let targetSec = null;
    if (preferredSectionRegex) {
      targetSec = usefulSections.find((s) => preferredSectionRegex.test(s.line.replace(/<[^>]+>/g, '').trim()));
    }
    if (!targetSec) {
      targetSec = usefulSections.find((s) => /^(cast|voice cast|characters|gameplay|pemeran|pemain|sejarah)$/i.test(s.line.replace(/<[^>]+>/g, '').trim()));
    }

    let sectionData = { title: null, index: null, items: [], paragraphs: [] };
    if (targetSec) {
      sectionData = await fetchWikiSection(title, targetSec.index, targetSec.line.replace(/<[^>]+>/g, '').trim(), wikiLang);
    }

    return {
      wikiLang,
      title: summary?.title || title,
      description: summary?.description || '',
      extract: summary?.extract || '',
      thumbnail: summary?.thumbnail?.source || null,
      url: summary?.content_urls?.desktop?.page || `https://${host}/wiki/${encoded}`,
      sections: usefulSections.slice(0, 12),
      activeSection: sectionData
    };
  }

  async function fetchWikiSection(pageTitle, sectionIndex, sectionTitle, wikiLang = 'en') {
    const host = wikiLang === 'id' ? 'id.wikipedia.org' : 'en.wikipedia.org';
    try {
      const url = `https://${host}/w/api.php?action=parse&page=${encodeURIComponent(pageTitle)}&section=${encodeURIComponent(sectionIndex)}&prop=text&format=json&origin=*`;
      const data = await fetchJSON(url);
      const parsed = cleanWikiHTMLToListAndText(data?.parse?.text?.['*'] || '');
      return { title: sectionTitle, index: sectionIndex, items: parsed.items, paragraphs: parsed.paragraphs };
    } catch {
      return { title: sectionTitle, index: sectionIndex, items: [], paragraphs: [] };
    }
  }

  function buildWideWebLaunchers(parsed) {
    const q = parsed.expanded;
    const enc = encodeURIComponent(q);
    const links = [];

    // PoE 2 specific top guide hubs (all accessible without Reddit!)
    if (/\b(poe\s*2|path of exile 2)\b/i.test(parsed.raw) || /\bpath of exile 2\b/i.test(q)) {
      const cleanTerm = encodeURIComponent(q.replace(/path of exile 2/i, '').trim() || 'leveling guide');
      links.push({ label: 'Maxroll PoE 2 Guides', url: `https://www.google.com/search?q=site:maxroll.gg/poe2+${cleanTerm}`, badge: 'Build Guides' });
      links.push({ label: 'Mobalytics PoE 2 Builds', url: `https://www.google.com/search?q=site:mobalytics.gg/poe-2+${cleanTerm}`, badge: 'Meta Builds' });
      links.push({ label: 'PoE 2 Wiki', url: `https://www.poe2wiki.net/w/index.php?search=${cleanTerm}`, badge: 'Wiki' });
      links.push({ label: 'PoE2DB Database', url: `https://poe2db.tw/us/search?q=${cleanTerm}`, badge: 'Items/Gems' });
      links.push({ label: 'YouTube Video Guides', url: `https://www.youtube.com/results?search_query=${enc}`, badge: 'Video' });
      links.push({ label: 'Steam PoE 2 Guides', url: `https://www.google.com/search?q=site:steamcommunity.com/sharedfiles+path+of+exile+2+${cleanTerm}`, badge: 'Steam' });
    } else if (parsed.intent === 'guide' || searchState.scope === 'guides') {
      links.push({ label: 'YouTube Guides', url: `https://www.youtube.com/results?search_query=${enc}`, badge: 'Video' });
      links.push({ label: 'Maxroll / Icy Veins / Fextralife', url: `https://www.google.com/search?q=${enc}+site:maxroll.gg+OR+site:icy-veins.com+OR+site:fextralife.com`, badge: 'Guides' });
      links.push({ label: 'Steam Guides', url: `https://www.google.com/search?q=site:steamcommunity.com/sharedfiles+${enc}`, badge: 'Steam' });
      links.push({ label: 'IGN / Game8 Guides', url: `https://www.google.com/search?q=${enc}+site:ign.com+OR+site:game8.co`, badge: 'Walkthrough' });
      links.push({ label: 'Google Web', url: `https://www.google.com/search?q=${enc}`, badge: 'Web' });
    } else {
      links.push({ label: 'YouTube', url: `https://www.youtube.com/results?search_query=${enc}`, badge: 'Video' });
      links.push({ label: 'Google Web', url: `https://www.google.com/search?q=${enc}`, badge: 'Web' });
      links.push({ label: 'StackExchange Q&A', url: `https://stackexchange.com/search?q=${enc}`, badge: 'Q&A' });
      if (parsed.intent === 'cast' || parsed.intent === 'plot' || searchState.scope === 'media') {
        links.push({ label: 'IMDb', url: `https://www.imdb.com/find/?q=${encodeURIComponent(parsed.subject)}`, badge: 'Film/TV' });
        links.push({ label: 'Letterboxd', url: `https://letterboxd.com/search/${encodeURIComponent(parsed.subject)}/`, badge: 'Reviews' });
      }
    }
    return links;
  }

  async function runSearch(rawQuery, forcedWikiTitle = null, pushTrail = false) {
    const q = (rawQuery || '').trim();
    if (!q) return;

    if (pushTrail && searchState.result?.wiki?.title) {
      searchState.trail.push({ query: searchState.query, title: searchState.result.wiki.title });
      if (searchState.trail.length > 8) searchState.trail.shift();
    } else if (!forcedWikiTitle && !pushTrail) {
      searchState.trail = [];
    }

    const parsed = parseUserQuery(q);
    const scope = searchState.scope;
    const activeLang = detectSearchLang(q);
    const wikiHost = activeLang === 'id' ? 'id.wikipedia.org' : 'en.wikipedia.org';
    const seConfig = chooseStackExchangeSite(parsed, scope);

    searchState.query = q;
    searchState.loading = true;
    searchState.error = null;
    searchState.homeInlineOpen = true;
    searchState.expandedSeAnswer = {};

    S.mutate((s) => {
      if (!s.searchHistory) s.searchHistory = [];
      s.searchHistory = [q, ...s.searchHistory.filter((x) => x.toLowerCase() !== q.toLowerCase())].slice(0, 10);
    });

    if (window.AtelierUI) window.AtelierUI.refreshCurrentView();

    try {
      const wikiSearchTerms = ['cast', 'soundtrack', 'plot'].includes(parsed.intent)
        ? `${parsed.subject} ${parsed.hint || 'film'}`
        : parsed.expanded;

      // Specialized Game Wiki live query (e.g., PoE 2 Wiki!)
      const gameWikiPromise = parsed.matchedWiki
        ? (() => {
            const term = parsed.expanded.replace(parsed.matchedWiki.strip, '').replace(/\s{2,}/g, ' ').trim() || parsed.expanded;
            return fetchJSON(`${parsed.matchedWiki.api}?action=query&list=search&srsearch=${encodeURIComponent(term)}&srlimit=6&format=json&origin=*`, 6500);
          })()
        : Promise.resolve(null);

      // Live StackExchange Q&A / Guides search
      const sePromise = fetchJSON(
        `https://api.stackexchange.com/2.3/search/advanced?order=desc&sort=relevance&q=${encodeURIComponent(parsed.expanded)}&site=${seConfig.site}&pagesize=5`,
        6500
      );

      // Live Hacker News Algolia wide-web article & discussion search
      const hnPromise = fetchJSON(
        `https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(parsed.expanded)}&hitsPerPage=5`,
        5500
      );

      // Live Web-Search Bridge (uses /api/websearch on PC/Vercel, or CORS Google News rss2json on GitHub Pages!)
      const liveWebPromise = (!S.isStaticHost() && (location.protocol === 'http:' || location.protocol === 'https:'))
        ? fetchJSON(`/api/websearch?q=${encodeURIComponent(parsed.expanded)}&lang=${activeLang}`, 7500)
        : (() => {
            const loc = activeLang === 'id' ? 'hl=id&gl=ID&ceid=ID:id' : 'hl=en-US&gl=US&ceid=US:en';
            const gRss = `https://news.google.com/rss/search?q=${encodeURIComponent(parsed.expanded)}&${loc}`;
            return fetchJSON(`https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(gRss)}`, 7500).then((pub) => ({
              results: (pub?.items || []).filter((it) => !/reddit\.com/i.test(it.link || '')).slice(0, 6).map((it) => {
                let rawTitle = decodeHTML(it.title || '').trim();
                let host = 'Web';
                // Google News titles usually end with " - Publisher Name"
                const dashIdx = rawTitle.lastIndexOf(' - ');
                if (dashIdx > 12 && rawTitle.length - dashIdx < 42) {
                  host = rawTitle.slice(dashIdx + 3).trim();
                  rawTitle = rawTitle.slice(0, dashIdx).trim();
                } else {
                  try { host = new URL(it.link).hostname.replace(/^www\./, ''); } catch {}
                }
                let snippet = stripTags(it.description || '').replace(/\s+/g, ' ').trim();
                // Avoid repeating the exact title as the snippet on narrow mobile cards
                if (!snippet || snippet.toLowerCase().startsWith(rawTitle.slice(0, 32).toLowerCase())) {
                  snippet = '';
                } else {
                  snippet = snippet.slice(0, 150) + (snippet.length > 150 ? '…' : '');
                }
                return { title: rawTitle, url: it.link, host, snippet };
              })
            }));
          })();

      // Wikipedia (id.wikipedia.org or en.wikipedia.org) + TVMaze + Open Library + Jikan
      const [liveWebRes, gameWikiRes, seRes, hnRes, wikiPrimary, wikiRaw, tvRes, bookRes, animeRes] = await Promise.allSettled([
        liveWebPromise,
        gameWikiPromise,
        sePromise,
        hnPromise,
        fetchJSON(`https://${wikiHost}/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(wikiSearchTerms)}&srlimit=6&format=json&origin=*`),
        wikiSearchTerms !== parsed.subject
          ? fetchJSON(`https://${wikiHost}/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(parsed.subject)}&srlimit=5&format=json&origin=*`)
          : Promise.resolve(null),
        (scope === 'all' || scope === 'media') && ['cast', 'episodes', 'general'].includes(parsed.intent)
          ? fetchJSON(`https://api.tvmaze.com/singlesearch/shows?q=${encodeURIComponent(parsed.subject)}&embed=cast`, 4500)
          : Promise.resolve(null),
        (scope === 'all' || scope === 'books') && ['book', 'general'].includes(parsed.intent)
          ? fetchJSON(`https://openlibrary.org/search.json?q=${encodeURIComponent(parsed.subject)}&limit=3`, 4500)
          : Promise.resolve(null),
        (scope === 'all' || scope === 'media') && ['anime', 'cast'].includes(parsed.intent)
          ? fetchJSON(`https://api.jikan.moe/v4/anime?q=${encodeURIComponent(parsed.subject)}&limit=2`, 4500)
          : Promise.resolve(null)
      ]);

      // 0. Parse Live Full-Web Search results from server.py
      let liveWebHits = [];
      if (liveWebRes.status === 'fulfilled' && Array.isArray(liveWebRes.value?.results)) {
        liveWebHits = liveWebRes.value.results.slice(0, 6);
      }

      // 1. Parse specialized Game Wiki hits (e.g. PoE 2 Wiki!)
      let gameWikiHits = [];
      if (parsed.matchedWiki && gameWikiRes.status === 'fulfilled' && Array.isArray(gameWikiRes.value?.query?.search)) {
        gameWikiHits = gameWikiRes.value.query.search.map((x) => ({
          title: x.title,
          snippet: stripTags(x.snippet),
          url: parsed.matchedWiki.pageBase + encodeURIComponent(x.title.replace(/ /g, '_')),
          wikiName: parsed.matchedWiki.name
        }));
      }

      // 2. Parse StackExchange Q&A Guides
      let seHits = [];
      if (seRes.status === 'fulfilled' && Array.isArray(seRes.value?.items)) {
        seHits = seRes.value.items.map((it) => ({
          id: it.question_id,
          title: decodeHTML(it.title),
          score: it.score || 0,
          answers: it.answer_count || 0,
          answered: Boolean(it.is_answered),
          tags: (it.tags || []).slice(0, 4),
          link: it.link,
          site: seConfig.site
        }));
      }

      // 3. Parse Hacker News / Wide Web Discussions & Guides
      let webHits = [];
      if (hnRes.status === 'fulfilled' && Array.isArray(hnRes.value?.hits)) {
        webHits = hnRes.value.hits
          .filter((h) => h.title && (h.url || h.objectID))
          .slice(0, 4)
          .map((h) => {
            const url = h.url || `https://news.ycombinator.com/item?id=${h.objectID}`;
            let host = 'Hacker News';
            try { host = new URL(url).hostname.replace(/^www\./, ''); } catch {}
            return {
              title: h.title,
              url,
              host,
              points: h.points || 0,
              comments: h.num_comments || 0
            };
          });
      }

      // 4. Wikipedia merge & smart media selection
      const candidates = [];
      const seen = new Set();
      const pushHits = (res) => {
        const list = res.status === 'fulfilled' ? (res.value?.query?.search || []) : [];
        list.forEach((h) => {
          if (!seen.has(h.title)) { seen.add(h.title); candidates.push(h.title); }
        });
      };
      pushHits(wikiPrimary);
      pushHits(wikiRaw);

      let chosenTitle = forcedWikiTitle || candidates[0] || null;
      if (!forcedWikiTitle && candidates.length > 1 && ['cast', 'plot', 'soundtrack'].includes(parsed.intent)) {
        const subjLow = parsed.subject.toLowerCase();
        const mediaPick = candidates.find((t) => {
          const tl = t.toLowerCase();
          return tl.includes(subjLow) && /(film|tv series|television|miniseries|anime|video game)/.test(tl);
        });
        if (mediaPick) chosenTitle = mediaPick;
      }

      let wiki = null;
      if (chosenTitle) {
        wiki = await fetchWikiPageDetails(chosenTitle, parsed.sectionMatch, activeLang);
      }

      // 5. TVMaze Cast
      let tvCast = [];
      let tvShow = null;
      if (tvRes.status === 'fulfilled' && tvRes.value?.name) {
        const showName = tvRes.value.name.toLowerCase();
        const subjLow = parsed.subject.toLowerCase();
        if (showName.includes(subjLow) || subjLow.includes(showName)) {
          tvShow = {
            name: tvRes.value.name,
            premiered: (tvRes.value.premiered || '').slice(0, 4),
            url: tvRes.value.url
          };
          tvCast = (tvRes.value._embedded?.cast || []).slice(0, 18).map((c) => ({
            actor: c.person?.name || '',
            character: c.character?.name || '',
            image: c.person?.image?.medium || null
          })).filter((c) => c.actor);
        }
      }

      // 6. Books
      let books = [];
      if (bookRes.status === 'fulfilled' && Array.isArray(bookRes.value?.docs)) {
        books = bookRes.value.docs.slice(0, 3).map((b) => ({
          title: b.title,
          author: (b.author_name || []).slice(0, 2).join(', ') || 'Unknown Author',
          year: b.first_publish_year || '',
          cover: b.cover_i ? `https://covers.openlibrary.org/b/id/${b.cover_i}-M.jpg` : null,
          url: `https://openlibrary.org${b.key || ''}`
        }));
      }

      // 7. Anime
      let anime = [];
      if (animeRes.status === 'fulfilled' && Array.isArray(animeRes.value?.data)) {
        const subjLow = parsed.subject.toLowerCase();
        anime = animeRes.value.data
          .filter((a) => parsed.intent === 'anime' || (a.title || '').toLowerCase().includes(subjLow) || (a.title_english || '').toLowerCase().includes(subjLow))
          .slice(0, 2)
          .map((a) => ({
            title: a.title_english || a.title,
            episodes: a.episodes || '?',
            score: a.score || '—',
            studio: (a.studios || []).map((st) => st.name).join(', '),
            synopsis: (a.synopsis || '').slice(0, 220) + ((a.synopsis || '').length > 220 ? '…' : ''),
            image: a.images?.jpg?.image_url || null,
            url: a.url
          }));
      }

      searchState.result = {
        parsed,
        seLabel: seConfig.label,
        launchers: buildWideWebLaunchers(parsed),
        liveWebHits,
        gameWikiHits,
        seHits,
        webHits,
        wiki,
        alternates: candidates.filter((c) => c !== chosenTitle).slice(0, 5),
        tvShow,
        tvCast,
        books,
        anime
      };
    } catch {
      searchState.error = 'Could not reach live search databases right now—check your connection and try again.';
      searchState.result = null;
    } finally {
      searchState.loading = false;
      if (window.AtelierUI) window.AtelierUI.refreshCurrentView();
    }
  }

  async function loadStackExchangeTopAnswer(questionId, site) {
    searchState.expandedSeAnswer[questionId] = 'Loading top community answer…';
    if (window.AtelierUI) window.AtelierUI.refreshCurrentView();
    try {
      const data = await fetchJSON(
        `https://api.stackexchange.com/2.3/questions/${questionId}/answers?order=desc&sort=votes&site=${site}&filter=withbody&pagesize=1`,
        7000
      );
      const top = data?.items?.[0];
      if (top && top.body) {
        const clean = stripTags(top.body);
        searchState.expandedSeAnswer[questionId] = clean.slice(0, 650) + (clean.length > 650 ? '…' : '');
      } else {
        searchState.expandedSeAnswer[questionId] = 'No answer posted yet on this thread—open the link to view details.';
      }
    } catch {
      searchState.expandedSeAnswer[questionId] = 'Could not load answer right now—click the title to open directly.';
    }
    if (window.AtelierUI) window.AtelierUI.refreshCurrentView();
  }

  async function switchSection(sectionIndex, sectionTitle) {
    if (!searchState.result?.wiki) return;
    searchState.loading = true;
    if (window.AtelierUI) window.AtelierUI.refreshCurrentView();
    const data = await fetchWikiSection(searchState.result.wiki.title, sectionIndex, sectionTitle, searchState.result.wiki.wikiLang || 'en');
    searchState.result.wiki.activeSection = data;
    searchState.loading = false;
    if (window.AtelierUI) window.AtelierUI.refreshCurrentView();
  }

  function renderResultMarkup(res, compact = false) {
    if (!res) return '';
    const { parsed, seLabel, launchers, liveWebHits = [], gameWikiHits, seHits, webHits, wiki, alternates, tvShow, tvCast, books, anime } = res;
    const isGuideFirst = parsed.intent === 'guide' || searchState.scope === 'guides' || gameWikiHits.length > 0;

    // Live Full-Web Search Results (via local Python bridge — Maxroll, Mobalytics, YouTube, guides!)
    const liveWebHTML = liveWebHits.length ? `
      <div class="search-section-box web-guides-box" style="border-color:var(--mind);">
        <div class="web-guides-head">
          <span class="pill pill-mind">🌐 Live Web Guides &amp; Results (${liveWebHits.length})</span>
          <span class="text-muted" style="font-size:11.5px;">Direct web results (no Reddit)</span>
        </div>
        <div class="grid-2 web-guides-grid" style="gap:10px;">
          ${liveWebHits.map((w, idx) => `
            <div class="cast-chip web-guide-card">
              <a class="ext-link-sm web-guide-title" href="${esc(w.url)}" target="_blank" rel="noopener noreferrer">${esc(w.title)} ↗</a>
              ${w.snippet ? `<span class="text-muted web-guide-snippet">${esc(w.snippet)}</span>` : ''}
              <div class="web-guide-footer">
                <span class="pill web-guide-host">${esc(w.host)}</span>
                <div class="web-guide-actions">
                  <button type="button" class="btn btn-ghost btn-xs" data-later-liveweb="${idx}" title="Save to Read Later">🔖</button>
                  <a class="btn btn-xs" href="${esc(w.url)}" target="_blank" rel="noopener noreferrer">Open ↗</a>
                  <button type="button" class="btn btn-ghost btn-xs" data-read-liveweb="${idx}">${S.isStaticHost() ? '⚡ Summary' : '📖 Read'}</button>
                </div>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    ` : '';

    // Wide-Web Guide Launcher Strip (Maxroll, Mobalytics, PoE2Wiki, YouTube, Reddit, Steam, Google!)
    const launcherHTML = `
      <div class="launcher-strip">
        <span style="font-size:12px;font-weight:700;color:var(--text-muted);">🌐 Search guides across the web:</span>
        ${launchers.map((l) => `
          <a class="launcher-chip" href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">
            <span>${esc(l.label)}</span>
            <span class="launcher-badge">${esc(l.badge)} ↗</span>
          </a>
        `).join('')}
        <button type="button" class="btn btn-primary btn-xs" data-ask-bubble-guide="1">💬 Ask Bubble for a Guide</button>
      </div>
    `;

    // Specialized Game Wiki Results (e.g., PoE 2 Wiki, BG3 Wiki, Minecraft Wiki!)
    const gameWikiHTML = gameWikiHits.length ? `
      <div class="search-section-box" style="border-color:var(--craft);">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;flex-wrap:wrap;gap:6px;">
          <span class="pill pill-craft">⚔️ ${esc(gameWikiHits[0].wikiName)} (Live Game Wiki)</span>
          <span class="text-muted" style="font-size:11.5px;">Direct game mechanics, skills, bosses &amp; items</span>
        </div>
        <div class="grid-2" style="gap:10px;">
          ${gameWikiHits.map((g) => `
            <div class="cast-chip" style="gap:5px;">
              <a class="ext-link-sm" href="${esc(g.url)}" target="_blank" rel="noopener noreferrer" style="font-size:14px;">${esc(g.title)} ↗</a>
              <span class="text-muted" style="font-size:12px;">${esc(g.snippet)}…</span>
            </div>
          `).join('')}
        </div>
      </div>
    ` : '';

    // StackExchange Live Q&A / Guides (with inline "Read Answer"!)
    const seHTML = seHits.length ? `
      <div class="search-section-box" style="border-color:var(--body);">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;flex-wrap:wrap;gap:6px;">
          <span class="pill pill-body">🧭 ${esc(seLabel)}</span>
          <span class="text-muted" style="font-size:11.5px;">Community tips &amp; answered questions</span>
        </div>
        <div class="stack" style="gap:9px;">
          ${seHits.map((q) => {
            const expandedText = searchState.expandedSeAnswer[q.id];
            return `
              <div class="cast-chip" style="gap:6px;">
                <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap;">
                  <a class="ext-link-sm" href="${esc(q.link)}" target="_blank" rel="noopener noreferrer" style="font-size:14px;flex:1;">${esc(q.title)} ↗</a>
                  <div style="display:flex;gap:6px;align-items:center;">
                    <span class="pill" style="font-size:10.5px;">${q.answers} ${q.answers === 1 ? 'answer' : 'answers'} · ▲${q.score}</span>
                    ${q.answers > 0 && !expandedText ? `<button type="button" class="btn btn-xs" data-read-se="${q.id}" data-se-site="${esc(q.site)}">Read Answer</button>` : ''}
                  </div>
                </div>
                ${q.tags.length ? `<div class="filter-bar">${q.tags.map((tg) => `<span class="pill" style="font-size:10.5px;padding:1px 7px;">#${esc(tg)}</span>`).join('')}</div>` : ''}
                ${expandedText ? `<div class="se-answer-inline">${esc(expandedText)}</div>` : ''}
              </div>
            `;
          }).join('')}
        </div>
      </div>
    ` : '';

    // Hacker News / Wide-Web Articles & Discussions
    const webHTML = webHits.length ? `
      <div class="search-section-box" style="border-color:var(--wealth);">
        <span class="pill pill-wealth" style="margin-bottom:10px;">📰 Web Articles &amp; Discussions</span>
        <div class="grid-2" style="gap:9px;">
          ${webHits.map((w) => `
            <div class="cast-chip" style="gap:4px;">
              <a class="ext-link-sm" href="${esc(w.url)}" target="_blank" rel="noopener noreferrer" style="font-size:13.5px;">${esc(w.title)} ↗</a>
              <span class="text-muted" style="font-size:11.5px;">${esc(w.host)} · ${w.points} pts · ${w.comments} comments</span>
            </div>
          `).join('')}
        </div>
      </div>
    ` : '';

    // Wikipedia Section Box (Cast, Plot, Gameplay, etc.)
    let sectionHTML = '';
    if (wiki && wiki.activeSection && (wiki.activeSection.items.length || wiki.activeSection.paragraphs.length)) {
      const sec = wiki.activeSection;
      const isCastLike = /cast|character|starring/i.test(sec.title || '');
      sectionHTML = `
        <div class="search-section-box">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
            <span class="pill ${isCastLike ? 'pill-culture' : 'pill-mind'}">${isCastLike ? '🎭' : '📌'} ${esc(sec.title)} (${sec.items.length || sec.paragraphs.length})</span>
            <button class="btn btn-ghost btn-xs" data-spark-section="1">→ Save to Studio</button>
          </div>
          ${sec.items.length ? `
            <div class="${isCastLike ? 'cast-grid' : 'stack'}" style="gap:8px;">
              ${sec.items.map((line) => {
                const m = line.match(/^([^–—-]+?)\s+as\s+(.+)$/i);
                if (m && isCastLike) {
                  const actorName = m[1].trim();
                  return `<button type="button" class="cast-chip cast-clickable" data-chain-person="${esc(actorName)}" title="Look up ${esc(actorName)}"><strong>🔍 ${esc(actorName)}</strong><span class="text-muted">as ${esc(m[2].trim())}</span></button>`;
                }
                return `<div class="cast-chip">${esc(line)}</div>`;
              }).join('')}
            </div>
          ` : ''}
          ${sec.paragraphs.length ? `
            <div class="stack" style="gap:8px;margin-top:${sec.items.length ? '10px' : '0'};">
              ${sec.paragraphs.slice(0, 3).map((p) => `<p class="item-note" style="color:var(--text);font-size:13.5px;">${esc(p)}</p>`).join('')}
            </div>
          ` : ''}
        </div>
      `;
    }

    // TVMaze Cast
    const tvHTML = tvCast.length ? `
      <div class="search-section-box" style="border-color:var(--culture);">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;flex-wrap:wrap;gap:6px;">
          <span class="pill pill-culture">📺 TV Cast · ${esc(tvShow.name)} ${tvShow.premiered ? `(${esc(tvShow.premiered)})` : ''}</span>
          <a class="ext-link-sm" href="${esc(tvShow.url)}" target="_blank" rel="noopener noreferrer">TVMaze ↗</a>
        </div>
        <div class="cast-grid">
          ${tvCast.map((c) => `
            <button type="button" class="cast-chip cast-with-photo cast-clickable" data-chain-person="${esc(c.actor)}" title="Look up ${esc(c.actor)}">
              ${c.image ? `<img src="${esc(c.image)}" alt="${esc(c.actor)}" class="cast-avatar" />` : ''}
              <div style="text-align:left;">
                <strong style="display:block;">🔍 ${esc(c.actor)}</strong>
                <span class="text-muted" style="font-size:12px;">as ${esc(c.character)}</span>
              </div>
            </button>
          `).join('')}
        </div>
      </div>
    ` : '';

    // Anime & Books
    const animeHTML = anime.length ? `
      <div class="search-section-box" style="border-color:var(--mind);">
        <span class="pill pill-mind" style="margin-bottom:10px;">✨ Anime Database</span>
        <div class="grid-2">
          ${anime.map((a) => `
            <div class="log-row" style="align-items:flex-start;">
              ${a.image ? `<img src="${esc(a.image)}" alt="${esc(a.title)}" class="media-thumb" />` : ''}
              <div class="log-left" style="flex:1;">
                <a class="ext-link" href="${esc(a.url)}" target="_blank" rel="noopener noreferrer">${esc(a.title)} ↗</a>
                <div class="text-muted" style="font-size:12px;">${esc(a.episodes)} eps · Score ${esc(a.score)} ${a.studio ? `· ${esc(a.studio)}` : ''}</div>
                <p class="item-note" style="margin-top:4px;">${esc(a.synopsis)}</p>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    ` : '';

    const booksHTML = books.length && (parsed.intent === 'book' || searchState.scope === 'books' || !wiki) ? `
      <div class="search-section-box" style="border-color:var(--body);">
        <span class="pill pill-body" style="margin-bottom:10px;">📚 Books Found</span>
        <div class="grid-2">
          ${books.map((b) => `
            <div class="log-row" style="align-items:flex-start;">
              ${b.cover ? `<img src="${esc(b.cover)}" alt="${esc(b.title)}" class="media-thumb" />` : ''}
              <div class="log-left">
                <a class="ext-link-sm" href="${esc(b.url)}" target="_blank" rel="noopener noreferrer" style="font-size:13.5px;">${esc(b.title)} ↗</a>
                <div class="text-muted" style="font-size:12px;">${esc(b.author)} ${b.year ? `(${esc(b.year)})` : ''}</div>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    ` : '';

    // Wikipedia Overview Hero
    const wikiHeroHTML = wiki ? `
      <div class="search-hero">
        ${wiki.thumbnail ? `<img src="${esc(wiki.thumbnail)}" alt="${esc(wiki.title)}" class="search-poster" />` : ''}
        <div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:8px;">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap;">
            <div>
              <h3 class="item-title" style="font-size:20px;">${esc(wiki.title)}</h3>
              ${wiki.description ? `<div class="text-muted" style="font-size:13px;">${esc(wiki.description)}</div>` : ''}
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button class="btn btn-primary btn-xs" data-save-search-vault="1">+ Save to List</button>
              <a class="btn btn-xs" href="${esc(wiki.url)}" target="_blank" rel="noopener noreferrer">Wikipedia ↗</a>
              ${compact ? `<button class="btn btn-ghost btn-xs" data-close-inline="1">✕ Close</button>` : ''}
            </div>
          </div>
          <p class="item-note" style="color:var(--text);font-size:14px;">${esc(wiki.extract)}</p>
          ${wiki.sections.length ? `
            <div class="filter-bar">
              <span class="text-muted" style="font-size:12px;font-weight:700;">Sections:</span>
              ${wiki.sections.map((s) => {
                const label = s.line.replace(/<[^>]+>/g, '').trim();
                const isAct = wiki.activeSection?.index === s.index;
                return `<button class="filter-chip ${isAct ? 'active' : ''}" data-pick-section="${esc(s.index)}" data-pick-label="${esc(label)}">${esc(label)}</button>`;
              }).join('')}
            </div>
          ` : ''}
          ${alternates.length ? `
            <div class="filter-bar">
              <span class="text-muted" style="font-size:11.5px;">Also check:</span>
              ${alternates.map((alt) => `<button class="btn btn-ghost btn-xs" data-alt-title="${esc(alt)}">${esc(alt)}</button>`).join('')}
            </div>
          ` : ''}
        </div>
      </div>
    ` : '';

    const currentLabel = wiki?.title || parsed.expanded;
    const trailNodes = [...searchState.trail.map((t, i) => ({ label: t.title || t.query, query: t.query, title: t.title, idx: i })), { label: currentLabel, current: true }];

    const rabbitJumps = [];
    if (wiki) {
      const cleanT = wiki.title.replace(/\s*\([^)]+\)\s*$/, '');
      if (!/cast/i.test(parsed.raw)) rabbitJumps.push(`${cleanT} cast`);
      if (!/soundtrack|music/i.test(parsed.raw)) rabbitJumps.push(`${cleanT} soundtrack`);
      if (!/history|origin/i.test(parsed.raw)) rabbitJumps.push(`${cleanT} history`);
      if (!/guide|tactics/i.test(parsed.raw)) rabbitJumps.push(`${cleanT} guide`);
    }
    alternates.slice(0, 3).forEach((alt) => {
      if (!rabbitJumps.includes(alt)) rabbitJumps.push(alt);
    });

    const trailBackHTML = `
      <div class="rabbit-trail">
        <span class="pill pill-mind" style="font-size:10.5px;padding:1px 8px;">🐇 Trail</span>
        ${trailNodes.map((nd, i) => nd.current
          ? `<span class="rabbit-crumb is-current">${esc(nd.label)}</span>`
          : `<button type="button" class="rabbit-crumb" data-trail-jump="${nd.idx}">${esc(nd.label)}</button><span class="text-muted">→</span>`
        ).join('')}
        ${searchState.trail.length ? `<button type="button" class="btn btn-ghost btn-xs" data-save-trail="1" title="Save this Rabbit-Hole Trail to Scrapbook">♥ Save Trail</button>` : ''}
      </div>
    `;

    const jumpDeeperHTML = rabbitJumps.length ? `
      <div class="filter-bar" style="padding:8px 0;border-top:1px solid var(--border);">
        <span class="text-muted" style="font-size:11.5px;font-weight:700;">🐇 Jump Deeper →</span>
        ${rabbitJumps.slice(0, 6).map((jq) => `<button type="button" class="btn btn-ghost btn-xs" data-chain-person="${esc(jq)}">${esc(jq)}</button>`).join('')}
      </div>
    ` : '';

    // Smart ordering: surface matching personal items from My Stuff first, then guides/wiki!
    const myStuffInline = searchState.scope === 'all' ? renderMyStuffBlock(parsed.raw, false) : '';
    const orderedBody = isGuideFirst
      ? `${myStuffInline}${launcherHTML}${liveWebHTML}${gameWikiHTML}${seHTML}${webHTML}${wikiHeroHTML}${sectionHTML}${jumpDeeperHTML}`
      : `${myStuffInline}${launcherHTML}${wikiHeroHTML}${sectionHTML}${jumpDeeperHTML}${tvHTML}${animeHTML}${booksHTML}${liveWebHTML}${gameWikiHTML}${seHTML}${webHTML}`;

    return `
      <div class="item-card search-result-card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
          ${trailBackHTML}
          ${compact && !wiki ? `<button class="btn btn-ghost btn-xs" data-close-inline="1">✕ Close</button>` : ''}
        </div>
        ${orderedBody}
      </div>
    `;
  }

  function bindResultEvents(scopeEl) {
    scopeEl.querySelectorAll('[data-mystuff-open]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const hit = lastMyStuffHits[Number(btn.dataset.mystuffOpen)];
        if (hit && typeof hit.navFn === 'function') hit.navFn();
      });
    });

    const res = searchState.result;
    if (!res) return;

    scopeEl.querySelectorAll('[data-pick-section]').forEach((btn) => {
      btn.addEventListener('click', () => switchSection(btn.dataset.pickSection, btn.dataset.pickLabel));
    });

    scopeEl.querySelectorAll('[data-alt-title]').forEach((btn) => {
      btn.addEventListener('click', () => runSearch(searchState.query, btn.dataset.altTitle, false));
    });

    scopeEl.querySelectorAll('[data-chain-person]').forEach((btn) => {
      btn.addEventListener('click', () => runSearch(btn.dataset.chainPerson, null, true));
    });

    scopeEl.querySelectorAll('[data-later-liveweb]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const w = res.liveWebHits?.[Number(btn.dataset.laterLiveweb)];
        if (!w) return;
        const added = S.toggleReadLater?.({ title: w.title, url: w.url, source: w.host, summary: w.snippet || '' });
        window.AtelierUI?.toast(added ? 'Saved guide to 🔖 Read Later' : 'Removed from Read Later');
      });
    });

    scopeEl.querySelectorAll('[data-read-liveweb]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const w = res.liveWebHits?.[Number(btn.dataset.readLiveweb)];
        if (w && window.AtelierReader) window.AtelierReader.open(w.url, w.title, w.snippet || '');
      });
    });

    scopeEl.querySelectorAll('[data-read-se]').forEach((btn) => {
      btn.addEventListener('click', () => loadStackExchangeTopAnswer(btn.dataset.readSe, btn.dataset.seSite));
    });

    scopeEl.querySelectorAll('[data-trail-jump]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.trailJump);
        const target = searchState.trail[idx];
        if (!target) return;
        searchState.trail = searchState.trail.slice(0, idx);
        runSearch(target.query, target.title, false);
      });
    });

    const saveTrailBtn = scopeEl.querySelector('[data-save-trail]');
    if (saveTrailBtn) {
      saveTrailBtn.addEventListener('click', () => {
        const labels = [...searchState.trail.map((t) => t.title || t.query), res.wiki?.title || res.parsed.expanded];
        const pathStr = labels.join(' → ');
        S.toggleScrapbook({
          key: 'trail:' + pathStr,
          kind: 'Rabbit Hole',
          title: `🐇 ${labels[0]} → ${labels[labels.length - 1]}`,
          subtitle: `${labels.length} stops`,
          body: pathStr,
          url: res.wiki?.url || ''
        });
        window.AtelierUI.toast('Saved Rabbit-Hole Trail to Scrapbook ♥');
      });
    }

    const backBtn = scopeEl.querySelector('[data-trail-back]');
    if (backBtn) {
      backBtn.addEventListener('click', () => {
        const prev = searchState.trail.pop();
        if (prev) runSearch(prev.query, prev.title, false);
      });
    }

    const closeBtn = scopeEl.querySelector('[data-close-inline]');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => {
        searchState.homeInlineOpen = false;
        if (window.AtelierUI) window.AtelierUI.refreshCurrentView();
      });
    }

    const bubbleGuideBtn = scopeEl.querySelector('[data-ask-bubble-guide]');
    if (bubbleGuideBtn) {
      bubbleGuideBtn.addEventListener('click', () => {
        if (window.AtelierBubble) {
          window.AtelierBubble.openWithPrompt(`Give me a clear, practical guide and breakdown for: ${res.parsed.expanded}`);
        }
      });
    }

    const saveVaultBtn = scopeEl.querySelector('[data-save-search-vault]');
    if (saveVaultBtn && res.wiki) {
      saveVaultBtn.addEventListener('click', () => {
        const desc = (res.wiki.description || '').toLowerCase();
        let type = 'Movie';
        if (/novel|book|non-fiction/.test(desc)) type = 'Book';
        else if (/anime|manga/.test(desc)) type = 'Anime';
        else if (/video game|game/.test(desc)) type = 'Game';
        const pillar = (type === 'Book' || type === 'Course') ? 'mind' : 'culture';
        const cleanTitle = res.wiki.title.replace(/\s*\([^)]+\)\s*$/, '');
        S.mutate((s) => {
          s.vault.unshift({
            id: S.uid('vlt'),
            type,
            pillar,
            title: cleanTitle,
            status: 'Backlog',
            progress: res.wiki.description || 'Added from Search',
            rating: 0,
            takeaway: (res.wiki.extract || '').slice(0, 220)
          });
        });
        window.AtelierUI.toast(`Saved "${cleanTitle}" to Books, Film & Games!`);
      });
    }

    const sparkSecBtn = scopeEl.querySelector('[data-spark-section]');
    if (sparkSecBtn && res.wiki?.activeSection) {
      sparkSecBtn.addEventListener('click', () => {
        const sec = res.wiki.activeSection;
        const snippet = sec.items.length
          ? `${res.wiki.title} — ${sec.title}: ${sec.items.slice(0, 8).join('; ')}`
          : `${res.wiki.title} — ${sec.title}: ${(sec.paragraphs[0] || '').slice(0, 240)}`;
        S.mutate((s) => {
          s.sparks.unshift({ id: S.uid('spk'), text: snippet, medium: 'Writing', source: res.wiki.title, date: S.todayISO() });
        });
        window.AtelierUI.toast('Saved notes to Creative Studio!');
      });
    }
  }

  function scopePillsHTML() {
    const langLabel = searchState.lang === 'id' ? '🇮🇩 Bahasa ID' : searchState.lang === 'en' ? '🇬🇧 English' : '🌐 Auto EN/ID';
    return `
      <div class="filter-bar search-chips-scroll" style="margin-bottom:10px;">
        ${SCOPES.map((sc) => `<button type="button" class="filter-chip ${searchState.scope === sc.id ? 'active' : ''}" data-set-scope="${sc.id}">${sc.label}</button>`).join('')}
        <button type="button" class="btn btn-xs" data-toggle-search-lang="1" title="Switch Search Language (Auto / Bahasa Indonesia / English)">${langLabel}</button>
      </div>
    `;
  }

  function bindScopePills(scopeEl) {
    scopeEl.querySelectorAll('[data-set-scope]').forEach((b) => {
      b.addEventListener('click', () => {
        searchState.scope = b.dataset.setScope;
        if (searchState.scope === 'mine') {
          if (window.AtelierUI) window.AtelierUI.refreshCurrentView();
        } else if (searchState.query && (searchState.homeInlineOpen || searchState.result)) {
          runSearch(searchState.query);
        } else if (window.AtelierUI) {
          window.AtelierUI.refreshCurrentView();
        }
      });
    });
    const langBtn = scopeEl.querySelector('[data-toggle-search-lang]');
    if (langBtn) {
      langBtn.addEventListener('click', () => {
        searchState.lang = searchState.lang === 'auto' ? 'id' : searchState.lang === 'id' ? 'en' : 'auto';
        if (searchState.query && (searchState.homeInlineOpen || searchState.result)) runSearch(searchState.query);
        else if (window.AtelierUI) window.AtelierUI.refreshCurrentView();
      });
    }
  }

  /* -------------------------------------------------------
     COMPACT SEARCH BAR WIDGET FOR HOME
     ------------------------------------------------------- */
  function renderHomeSearchWidget(hostEl) {
    if (!hostEl) return;
    hostEl.innerHTML = `
      <div class="open-section">
        <div class="search-bar-card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:8px;">
            <div style="font-weight:700;font-size:15.5px;">🔍 Wide Search — Game Guides, Casts, Books, Wikis &amp; Web</div>
            <button class="btn btn-ghost btn-xs" id="home-open-search-page">Open Full Search →</button>
          </div>
          ${scopePillsHTML()}
          <form id="home-search-form" class="inline-form search-input-row">
            <input class="input" id="home-search-input" value="${esc(searchState.query)}" placeholder="Search any game guide, movie cast, sports tactics, book, or topic..." style="flex:1;min-width:0;" />
            <button class="btn btn-primary" type="submit" ${searchState.loading ? 'disabled' : ''}>
              ${searchState.loading ? 'Searching…' : 'Search'}
            </button>
          </form>
          <div class="filter-bar" style="margin-top:9px;">
            <span class="text-muted" style="font-size:11.5px;">Try:</span>
            ${SAMPLE_QUERIES.slice(0, 6).map((sq) => `<button type="button" class="btn btn-ghost btn-xs" data-try-q="${esc(sq)}">${esc(sq)}</button>`).join('')}
          </div>
        </div>

        ${searchState.error && searchState.homeInlineOpen ? `<div class="empty-state">${esc(searchState.error)}</div>` : ''}
        ${searchState.result && searchState.homeInlineOpen ? renderResultMarkup(searchState.result, true) : ''}
      </div>
    `;

    bindScopePills(hostEl);
    hostEl.querySelector('#home-search-form').addEventListener('submit', (e) => {
      e.preventDefault();
      runSearch(hostEl.querySelector('#home-search-input').value);
    });
    hostEl.querySelector('#home-open-search-page').addEventListener('click', () => window.AtelierUI.navigate('search'));
    hostEl.querySelectorAll('[data-try-q]').forEach((b) => {
      b.addEventListener('click', () => runSearch(b.dataset.tryQ));
    });

    bindResultEvents(hostEl);
  }

  /* -------------------------------------------------------
     DEDICATED SEARCH & LOOKUP PAGE
     ------------------------------------------------------- */
  function renderSearchPage(container) {
    const st = S.getState();
    const history = st.searchHistory || [];

    container.innerHTML = `
      <section class="search-bar-card">
        <div style="font-weight:700;font-size:17px;margin-bottom:8px;">🔍 Search Guides, Casts, Books &amp; Wikis</div>
        ${scopePillsHTML()}
        <form id="page-search-form" class="inline-form search-input-row">
          <input class="input" id="page-search-input" value="${esc(searchState.query)}" placeholder="Search game builds, boss guides, sports tactics, movie casts, books, history..." style="flex:1;min-width:0;" autofocus />
          <button class="btn btn-primary" type="submit" ${searchState.loading ? 'disabled' : ''}>
            ${searchState.loading ? 'Searching…' : 'Search'}
          </button>
        </form>
        <div class="filter-bar search-chips-scroll" style="margin-top:11px;">
          <span class="text-muted" style="font-size:12px;font-weight:700;">Try:</span>
          ${SAMPLE_QUERIES.map((sq) => `<button type="button" class="filter-chip" data-try-q="${esc(sq)}">${esc(sq)}</button>`).join('')}
        </div>
        ${history.length ? `
          <div class="filter-bar" style="margin-top:10px;padding-top:10px;border-top:1.5px dashed var(--border);">
            <span class="text-muted" style="font-size:12px;font-weight:700;">Recent:</span>
            ${history.map((h) => `<button type="button" class="btn btn-ghost btn-xs" data-try-q="${esc(h)}">${esc(h)}</button>`).join('')}
          </div>
        ` : ''}
      </section>

      ${searchState.scope === 'mine'
        ? renderMyStuffBlock(searchState.query, true)
        : `
          ${searchState.loading ? `<div class="empty-state">Searching game wikis, community guides, and databases for “${esc(searchState.query)}”…</div>` : ''}
          ${searchState.error ? `<div class="empty-state">${esc(searchState.error)}</div>` : ''}
          ${searchState.result ? renderResultMarkup(searchState.result, false) : (!searchState.loading && !searchState.error ? `
            <div class="empty-state">
              Try a game guide, movie cast, book, or topic above — or tap <strong>📁 My Stuff</strong> to search everything you’ve saved.
            </div>
          ` : '')}
        `}
    `;

    bindScopePills(container);
    const pageInput = container.querySelector('#page-search-input');
    if (searchState.scope === 'mine' && pageInput) {
      pageInput.addEventListener('input', () => {
        searchState.query = pageInput.value;
        const pos = pageInput.selectionStart;
        renderSearchPage(container);
        const fresh = container.querySelector('#page-search-input');
        if (fresh) { fresh.focus(); try { fresh.setSelectionRange(pos, pos); } catch {} }
      });
    }
    container.querySelector('#page-search-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const q = container.querySelector('#page-search-input').value;
      if (searchState.scope === 'mine') {
        searchState.query = q;
        renderSearchPage(container);
      } else {
        runSearch(q);
      }
    });
    container.querySelectorAll('[data-try-q]').forEach((b) => {
      b.addEventListener('click', () => runSearch(b.dataset.tryQ));
    });

    bindResultEvents(container);
  }

  window.AtelierSearchView = {
    renderHomeSearchWidget,
    renderSearchPage,
    runSearch
  };
})();

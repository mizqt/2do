/* =========================================================
   My Atelier — Modular "Currently Into" Similar Engine
   Cleanly decomposed by single-responsibility functions:
   1. fetchJson / cache helpers (6h localStorage TTL)
   2. parseSlotInput / isSameWork / domain inference
   3. matchCuratedNeighbors (semantic artist/director/game/topic graph)
   4. extractWikiProfile (live genre/theme DNA for ANY title)
   5. Domain engines: findSimilarMusic, findSimilarWatch,
      findSimilarBooks, findSimilarGames, findSimilarGeneral
   6. getSimilarForSlot (unified orchestrator + Taste Brain DNA sync)
   7. UI renderers: openSimilarModal & renderTodaySimilarStrip
   ========================================================= */

(function () {
  const S = window.AtelierStore;
  const esc = S.escapeHTML;

  const CACHE_KEY = 'atelier_similar_cache_v3';
  const CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours
  const resolvedDnaMap = {}; // slotKey -> { seed, tags: [] }
  let activePreviewAudio = null;
  let activePreviewUrl = '';

  /* -------------------------------------------------------
     1. NETWORK & CACHE HELPERS
     ------------------------------------------------------- */
  async function fetchJson(url, timeoutMs = 6500) {
    const ctrl = new AbortController();
    const tid = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(url, { signal: ctrl.signal });
      clearTimeout(tid);
      if (!res.ok) return null;
      return await res.json();
    } catch {
      clearTimeout(tid);
      return null;
    }
  }

  function loadCache() {
    try {
      const raw = JSON.parse(localStorage.getItem(CACHE_KEY) || '{}');
      return raw && typeof raw === 'object' ? raw : {};
    } catch {
      return {};
    }
  }

  function getCached(cacheKey) {
    const store = loadCache();
    const entry = store[cacheKey];
    if (!entry || !Array.isArray(entry.items)) return null;
    if ((Date.now() - (entry.ts || 0)) > CACHE_TTL_MS) return null;
    return entry;
  }

  function setCached(cacheKey, payload) {
    try {
      const store = loadCache();
      store[cacheKey] = Object.assign({ ts: Date.now() }, payload);
      // Keep cache compact (max 24 most-recent slot queries)
      const keys = Object.keys(store).sort((a, b) => (store[b].ts || 0) - (store[a].ts || 0));
      keys.slice(24).forEach((k) => delete store[k]);
      localStorage.setItem(CACHE_KEY, JSON.stringify(store));
    } catch {}
  }

  function stopPreviewAudio() {
    if (activePreviewAudio) {
      try { activePreviewAudio.pause(); } catch {}
      activePreviewAudio = null;
      activePreviewUrl = '';
    }
  }

  function togglePreviewAudio(url, onUpdate) {
    if (!url) return;
    if (activePreviewAudio && activePreviewUrl === url) {
      stopPreviewAudio();
      if (onUpdate) onUpdate();
      return;
    }
    stopPreviewAudio();
    activePreviewAudio = new Audio(url);
    activePreviewUrl = url;
    activePreviewAudio.volume = 0.72;
    activePreviewAudio.onended = () => {
      activePreviewAudio = null;
      activePreviewUrl = '';
      if (onUpdate) onUpdate();
    };
    activePreviewAudio.play().then(() => { if (onUpdate) onUpdate(); }).catch(() => {
      activePreviewAudio = null;
      activePreviewUrl = '';
      if (onUpdate) onUpdate();
    });
  }

  /* -------------------------------------------------------
     2. INPUT PARSING & DEDUPLICATION HELPERS
     ------------------------------------------------------- */
  function normalizeText(str) {
    return String(str || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function inferDomain(slotKey, rawValue) {
    const k = String(slotKey || '').toLowerCase();
    if (/listen|music|song|album|vinyl|track|podcast/.test(k)) return 'music';
    if (/watch|movie|film|series|anime|show|tv/.test(k)) return 'watch';
    if (/read|book|manga|article|essay|novel/.test(k)) return 'read';
    if (/play|game|gaming|ttrpg/.test(k)) return 'game';
    const v = String(rawValue || '').toLowerCase();
    if (/\b(album|ep|lp|ost|soundtrack|ft\.|feat\.)\b/.test(v)) return 'music';
    if (/\b(season|episode|ep\s?\d|movie|film|anime)\b/.test(v)) return 'watch';
    if (/\b(chapter|ch\.\s?\d|book|novel|vol\.)\b/.test(v)) return 'read';
    return 'general';
  }

  function parseSlotInput(slotKey, rawValue) {
    const raw = String(rawValue || '').trim();
    const cleaned = raw.replace(/\(\s*\d{4}[^)]*\)/g, '').replace(/\s+/g, ' ').trim();
    const parts = cleaned.split(/\s+[—–-]\s+/).map((x) => x.trim()).filter(Boolean);
    const domain = inferDomain(slotKey, raw);
    // Strip trailing sequel numerals for broader series discovery ("Dune 3" -> base "Dune")
    const baseQuery = cleaned.replace(/\s+(?:part\s*)?(?:\d+|ii|iii|iv|v)\s*$/i, '').trim() || cleaned;
    return {
      slotKey,
      domain,
      raw,
      cleaned,
      baseQuery,
      primary: parts[0] || cleaned,
      secondary: parts[1] || '',
      norm: normalizeText(cleaned),
      baseNorm: normalizeText(baseQuery)
    };
  }

  function isSameWork(candidateTitle, candidateSub, seed) {
    const cNorm = normalizeText(candidateTitle);
    const cSubNorm = normalizeText(candidateSub);
    if (!cNorm) return true;
    if (cNorm === seed.norm || cNorm === seed.baseNorm) return true;
    if (seed.baseNorm.length >= 4 && (cNorm.includes(seed.baseNorm) || seed.baseNorm.includes(cNorm))) return true;
    if (seed.domain === 'music') {
      const pNorm = normalizeText(seed.primary);
      if (pNorm.length >= 3 && (cSubNorm === pNorm || cSubNorm.includes(pNorm) || cNorm.includes(pNorm))) return true;
    }
    return false;
  }

  function stripHtml(html) {
    return String(html || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  }

  /* -------------------------------------------------------
     3. SEMANTIC NEIGHBOR GRAPH (INSTANT COUSIN DISCOVERY)
     ------------------------------------------------------- */
  const MUSIC_NEIGHBORS = [
    { match: /radiohead|thom yorke|the smile|portishead|massive attack|bjork/, label: 'Art Rock & Atmospheric Electronic', queries: ['Thom Yorke', 'Portishead', 'Grizzly Bear', 'Sigur Ros', 'Boards of Canada', 'Air'] },
    { match: /frank ocean|sza|daniel caesar|solange|steve lacy|blood orange|d angelo|erykah badu/, label: 'Alt-R&B & Neo-Soul', queries: ['Blood Orange', 'Sampha', 'Solange', 'Syd', 'Kelela', 'Hiatus Kaiyote'] },
    { match: /nujabes|j dilla|uyama hiroto|mf doom|madlib|lo fi|lofi|jazz hop/, label: 'Jazz-Hop & Instrumental Beats', queries: ['Uyama Hiroto', 'J Dilla', 'Fat Jon', 'Robert Glasper', 'Alfa Mist', 'Kamaal Williams'] },
    { match: /tame impala|mgmt|pond|unknown mortal|khruangbin|mac demarco|men i trust|beach house/, label: 'Dream Pop & Psychedelic Indie', queries: ['Khruangbin', 'Men I Trust', 'Beach House', 'Unknown Mortal Orchestra', 'Parcels', 'Crumb'] },
    { match: /phoebe bridgers|mitski|elliott smith|sufjan|bon iver|clairo|fiona apple|big thief/, label: 'Intimate Indie Folk & Confessional', queries: ['Big Thief', 'Sufjan Stevens', 'Adrianne Lenker', 'Japanese Breakfast', 'Weyes Blood', 'Faye Webster'] },
    { match: /daft punk|justice|kaytranada|disclosure|fred again|jamie xx|four tet|floating points/, label: 'French House & Club Electronic', queries: ['Jamie xx', 'Kaytranada', 'Four Tet', 'Floating Points', 'Caribou', 'Roosevelt'] },
    { match: /kendrick|tyler the creator|kanye|little simz|nas|a tribe called quest|outkast|anderson paak/, label: 'Conscious & Jazz-Inflected Hip-Hop', queries: ['Little Simz', 'Anderson Paak', 'A Tribe Called Quest', 'Saba', 'Noname', 'Freddie Gibbs'] },
    { match: /city pop|tatsuro yamashita|mariya takeuchi|lamp|ichiko aoba|joe hisaishi|casiopea|masayoshi takanaka/, label: 'Japanese City Pop, Fusion & Folk', queries: ['Lamp', 'Casiopea', 'Masayoshi Takanaka', 'Ichiko Aoba', 'Ryuichi Sakamoto', 'Haruomi Hosono'] },
    { match: /hindia|feast|efek rumah kaca|reality club|sore|barasuara|tulus|nadin amizah|sheila on 7|payung teduh|pamungkas|perunggu/, label: 'Indonesian Indie & Nusantara Pop', queries: ['Efek Rumah Kaca', 'Sore', 'Reality Club', 'Perunggu', 'Nadin Amizah', 'Lomba Sihir'] },
    { match: /laufey|chet baker|bill evans|miles davis|norah jones|kamasi|badbadnotgood|jazz/, label: 'Warm Acoustic & Modern Jazz', queries: ['Bill Evans', 'Chet Baker', 'BADBADNOTGOOD', 'Yussef Dayes', 'Nubya Garcia', 'Samara Joy'] },
    { match: /arctic monkeys|the strokes|interpol|fontaines|blur|oasis|the smiths|nirvana|deftones/, label: 'Post-Punk & Alt-Rock', queries: ['The Strokes', 'Fontaines D.C.', 'Interpol', 'Alvvays', 'Turnover', 'Slowdive'] },
    { match: /explosions in the sky|godspeed|mogwai|hans zimmer|ludwig goransson|max richter|nils frahm/, label: 'Post-Rock & Cinematic Scores', queries: ['Mogwai', 'Nils Frahm', 'Olafur Arnalds', 'Max Richter', 'Jóhann Jóhannsson', 'This Will Destroy You'] }
  ];

  const WATCH_NEIGHBORS = [
    { match: /dune|blade runner|arrival|interstellar|2001|ex machina|children of men|annihilation|foundation|expanse|scavengers reign/, label: 'Cerebral & Visually Sweeping Sci-Fi', queries: ['Arrival', 'Blade Runner 2049', 'Ex Machina', 'Children of Men', 'Annihilation', 'Gattaca'], genres: ['Science-Fiction', 'Drama', 'Thriller'] },
    { match: /severance|dark|mr robot|silo|declassified|twin peaks|black mirror|westworld|lost|shining girls/, label: 'Mind-Bending Mystery & Psychological Sci-Fi', queries: ['Mr. Robot', 'Dark', 'Silo', 'Counterpart', 'Devs', 'Twin Peaks'], genres: ['Thriller', 'Mystery', 'Science-Fiction'] },
    { match: /whiplash|black swan|tar|social network|nightcrawler|uncut gems|the bear|sound of metal/, label: 'Obsession, Craft & High-Tension Drama', queries: ['Sound of Metal', 'Nightcrawler', 'The Social Network', 'Black Swan', 'Tár', 'Uncut Gems'], genres: ['Drama', 'Music', 'Thriller'] },
    { match: /parasite|oldboy|memories of murder|handmaiden|decision to leave|burning|shoplifters|drive my car/, label: 'Korean & Japanese Masterpiece Cinema', queries: ['Memories of Murder', 'Decision to Leave', 'Burning', 'Drive My Car', 'Shoplifters', 'The Handmaiden'], genres: ['Drama', 'Thriller', 'Mystery'] },
    { match: /ghibli|spirited away|princess mononoke|howl|totoro|your name|suzume|frieren|mushishi|cowboy bebop|perfect blue|paprika|akira/, label: 'Acclaimed Anime & Animated Worlds', queries: ['Paprika', 'Perfect Blue', 'Wolf Children', 'Millennium Actress', 'A Silent Voice', 'Redline'], genres: ['Anime', 'Fantasy', 'Adventure'] },
    { match: /succession|the wire|sopranos|better call saul|breaking bad|andor|chernobyl|true detective|fargo/, label: 'Prestige Sharp-Writing Drama', queries: ['Better Call Saul', 'Chernobyl', 'Andor', 'Fargo', 'The Wire', 'Mindhunter'], genres: ['Drama', 'Crime', 'Thriller'] },
    { match: /wes anderson|grand budapest|amelie|in the mood for love|past lives|before sunrise|chungking express|lost in translation/, label: 'Poetic, Stylistic & Human Cinema', queries: ['Before Sunrise', 'Past Lives', 'Chungking Express', 'Lost in Translation', 'The Holdovers', 'Aftersun'], genres: ['Drama', 'Romance', 'Comedy'] },
    { match: /ted lasso|fleabag|the bear|atlanta|barry|reservation dogs|abbott|schitt/, label: 'Sharp Character Comedy-Drama', queries: ['Atlanta', 'Barry', 'Fleabag', 'The Bear', 'Ted Lasso', 'Reservation Dogs'], genres: ['Comedy', 'Drama'] },
    { match: /oppenheimer|nolan|inception|tenet|prestige|memento|zodiac|prisoners|sicario/, label: 'Puzzle-Box Thrillers & Big-Canvas Cinema', queries: ['The Prestige', 'Zodiac', 'Prisoners', 'Sicario', 'Memento', 'Shutter Island'], genres: ['Thriller', 'Mystery', 'Crime'] },
    { match: /football|soccer|f1|formula 1|rush|senna|moneyball|ford v ferrari|last dance|sunderland/, label: 'Sports Drama & Behind-the-Scenes Docs', queries: ['Moneyball', 'Rush', 'Ford v Ferrari', 'Senna', 'The Damned United', 'Free Solo'], genres: ['Sports', 'Drama', 'Documentary'] }
  ];

  const GAME_CLUSTERS = [
    {
      id: 'sports_sim',
      match: /football manager|fm\s?\d|fifa|ea fc|efootball|f1 manager|motorsport manager|out of the park|ootp|basketball gm|sports sim|soccer/,
      label: 'Deep Sports Management & Tactics Sims',
      recs: [
        { title: 'Motorsport Manager', sub: 'Team Strategy & Race-Day Tactics Sim', why: 'Same deep scouting, pit-wall tactics, and underdog club-building loop.' },
        { title: 'Out of the Park Baseball', sub: 'Ultra-Deep Sports Franchise Management', why: 'The gold-standard spreadsheet & roster strategy cousin to Football Manager.' },
        { title: 'F1 Manager 24', sub: 'Formula 1 Constructor & Driver Sim', why: 'Live race strategy calls, R&D budgets, and driver morale management.' },
        { title: 'New Star GP', sub: 'Retro-Modern Career & Pit Strategy', why: 'Snappier, playful motorsport management + arcade race tension.' },
        { title: 'Football, Tactics & Glory', sub: 'Turn-Based Tactical Football Club Sim', why: 'Turns matchday positioning and transfers into crisp turn-based chess.' },
        { title: 'Basketball GM', sub: 'Free Browser Franchise Dynasty Sim', why: 'Instant zero-install salary cap, draft, and playoff dynasty building.' }
      ]
    },
    {
      id: 'souls',
      match: /elden ring|dark souls|sekiro|bloodborne|lies of p|armored core|hollow knight|blasphemous|nine sols|remnant|nioh/,
      label: 'Precision Action RPGs & Boss-Mastery Worlds',
      recs: [
        { title: 'Lies of P', sub: 'Tight Parry-Focused Soulslike', why: 'Crisp combat timing, inventive weapon assembly, and atmospheric gothic world.' },
        { title: 'Nine Sols', sub: '2D Sekiro-Inspired Deflection Action', why: 'Razor-sharp parry rhythm paired with hand-drawn Taopunk art.' },
        { title: 'Sekiro: Shadows Die Twice', sub: 'Pure Rhythm-Blade Combat', why: 'Unmatched boss duel choreography built around posture and deflects.' },
        { title: 'Hollow Knight', sub: 'Atmospheric Hand-Drawn Metroidvania', why: 'Quiet environmental storytelling, interconnected exploration, and tough bosses.' },
        { title: 'Tunic', sub: 'Secret-Packed Isometric Zelda-Soulslike', why: 'Discovery through an in-game illustrated manual you piece together yourself.' },
        { title: 'Blasphemous 2', sub: 'Gothic Pixel-Art Metroidvania', why: 'Weighty combat, haunting art direction, and rewarding build paths.' }
      ]
    },
    {
      id: 'roguelike',
      match: /balatro|slay the spire|hades|dead cells|inscryption|monster train|into the breach|ftl|vampire survivors|binding of isaac|roguelike|deckbuilder/,
      label: 'Synergy-Driven Roguelikes & Deckbuilders',
      recs: [
        { title: 'Slay the Spire', sub: 'Tactical Deckbuilding Benchmark', why: 'Pure synergy crafting where every single card pick reshapes your run.' },
        { title: 'Into the Breach', sub: 'Compact Turn-Based Mech Tactics', why: 'Zero-luck tactical chess puzzles with bite-sized, endlessly replayable runs.' },
        { title: 'Inscryption', sub: 'Spooky Card-Game Mystery Roguelike', why: 'Clever deckbuilding that keeps unfolding wild mechanical surprises.' },
        { title: 'Monster Train', sub: 'Multi-Floor Combo Deckbuilder', why: 'Big multiplicative combo chains and dual-clan build experimentation.' },
        { title: 'Hades', sub: 'Fast Action Roguelike & Character Story', why: 'Snappy combat boons woven into a warm, razor-sharp story between runs.' },
        { title: 'Slice & Dice', sub: 'Tactical Dice-Building Roguelike', why: 'Clean, inventive dice-face upgrades with huge strategic depth.' }
      ]
    },
    {
      id: 'crpg',
      match: /baldur|disco elysium|divinity|pillars of eternity|pathfinder|pentiment|citizen sleeper|fallout|witcher|mass effect|cyberpunk|persona|metaphor/,
      label: 'Choice-Driven RPGs & Rich Worldbuilding',
      recs: [
        { title: 'Disco Elysium', sub: 'Literary Detective RPG', why: 'Unforgettable writing where your inner personality skills argue in dialogue.' },
        { title: 'Pentiment', sub: 'Illuminated-Manuscript Murder Mystery', why: 'Handcrafted 16th-century historical mystery where every choice leaves a mark.' },
        { title: 'Citizen Sleeper', sub: 'Tabletop Dice-Driven Sci-Fi Narrative', why: 'Cozy-melancholic space-station survival inspired directly by indie TTRPGs.' },
        { title: 'Divinity: Original Sin 2', sub: 'Tactical Sandbox CRPG', why: 'Creative elemental combat combos and reactive party storytelling.' },
        { title: 'Wildermyth', sub: 'Procedural Storybook Tactical RPG', why: 'Heroes age, change, and pass legends down across tabletop-style chapters.' },
        { title: 'Metaphor: ReFantazio', sub: 'Stylized Fantasy Turn-Based RPG', why: 'Crisp calendar pacing, bold art direction, and flexible party archetypes.' }
      ]
    },
    {
      id: 'mystery',
      match: /outer wilds|obra dinn|golden idol|lorelei|blue prince|return of the|chants of sennaar|her story|ace attorney|danganronpa|detective|puzzle/,
      label: 'Brainy Mystery, Deduction & Discovery Games',
      recs: [
        { title: 'Return of the Obra Dinn', sub: '1-Bit Maritime Deduction Mystery', why: 'Pure observation & logic — no hand-holding, massive eureka moments.' },
        { title: 'The Case of the Golden Idol', sub: 'Scene-by-Scene Deduction Puzzle', why: 'Piecing together twisted conspiracies from frozen diorama clues.' },
        { title: 'Chants of Sennaar', sub: 'Language-Deciphering Adventure', why: 'Learn unfamiliar scripts from context alone as you climb a mythic tower.' },
        { title: 'Outer Wilds', sub: 'Curiosity-Powered Solar System Mystery', why: 'Knowledge is the only upgrade in one of gaming’s most unforgettable mysteries.' },
        { title: 'Lorelei and the Laser Eyes', sub: 'Surreal Noir Puzzle Manor', why: 'Notebook-worthy ciphers, film-noir mood, and interlocking architectural puzzles.' },
        { title: 'A Short Hike', sub: 'Breezy Exploration & Pocket Secrets', why: 'Warm, relaxed curiosity-first exploration you can finish in an afternoon.' }
      ]
    },
    {
      id: 'cozy',
      match: /stardew|animal crossing|dave the diver|dredge|spiritfarer|coffee talk|unpacking|a short hike|minami lane|dorfromantik|tiny glade|minecraft|terraria/,
      label: 'Cozy, Crafty & Chill Loop Games',
      recs: [
        { title: 'Dave the Diver', sub: 'Daytime Diving + Nighttime Sushi Bar', why: 'Addictive chill dual loop packed with humor, charm, and surprises.' },
        { title: 'Dredge', sub: 'Cozy-Eerie Fishing & Archipelago Mystery', why: 'Relaxing boat upgrades and fishing with a whisper of lovecraftian fog.' },
        { title: 'Dorfromantik', sub: 'Peaceful Tile-Placement Village Builder', why: 'Pure meditative flow crafting pastoral landscapes piece by piece.' },
        { title: 'Coffee Talk', sub: 'Late-Night Rainy Lo-Fi Cafe Story', why: 'Brew warm drinks and listen to quiet late-night stories in Seattle.' },
        { title: 'Tiny Glade', sub: 'Zero-Stress Diorama Castle Builder', why: 'No grid, no combat — just painterly stone walls, ivy, and sheep.' },
        { title: 'Spiritfarer', sub: 'Warm Hand-Animated Management Journey', why: 'Build a cozy boat village and share heartfelt stories on calm seas.' }
      ]
    },
    {
      id: 'strategy',
      match: /civilization|civ\s?\d|crusader kings|europa|stellaris|xcom|factorio|rimworld|age of empires|chess|total war|manor lords|frostpunk/,
      label: 'Systems, Grand Strategy & Tactics',
      recs: [
        { title: 'Crusader Kings III', sub: 'Dynasty Drama & Medieval Strategy', why: 'Emergent character stories and political scheming on a grand map.' },
        { title: 'RimWorld', sub: 'Sci-Fi Colony Story Generator', why: 'Every settlement becomes an unpredictable, memorable survival saga.' },
        { title: 'XCOM 2', sub: 'High-Stakes Squad Turn-Based Tactics', why: 'Tense cover positioning, custom soldiers, and clutch tactical saves.' },
        { title: 'Frostpunk', sub: 'Atmospheric City-Survival Strategy', why: 'Tough moral decisions wrapped in stark steampunk winter tension.' },
        { title: 'Old World', sub: 'Character-Driven Historical 4X', why: 'Blends Civilization empire building with Crusader Kings family politics.' },
        { title: 'Manor Lords', sub: 'Organic Medieval Town & Tactics Builder', why: 'Gridless historic villages, seasonal trade, and grounded skirmishes.' }
      ]
    },
    {
      id: 'tactical_fps',
      match: /cs2|counter strike|valorant|apex|overwatch|rainbow six|doom|ultrakill|titanfall|cyberpunk|helldivers|halo|cod/,
      label: 'High-Skill Shooters & Kinetic Action',
      recs: [
        { title: 'Titanfall 2', sub: 'Fluid Movement FPS Campaign', why: 'One of the sharpest, most inventive single-player shooter campaigns ever made.' },
        { title: 'ULTRAKILL', sub: 'Hyper-Kinetic Stylish Arena FPS', why: 'Relentless movement tech and weapon-combo skill expression.' },
        { title: 'Neon White', sub: 'Card-Powered Speedrun FPS', why: 'Pure flow-state route optimization with crisp 30-second stages.' },
        { title: 'Helldivers 2', sub: 'Chaotic Tactical Co-op Shooter', why: 'Cinematic team coordination, stratagems, and hilarious clutch extractions.' },
        { title: 'Ghostrunner', sub: 'One-Hit Cyberpunk Parkour Action', why: 'Instant restarts and razor-sharp sword movement flow.' },
        { title: 'Superhot', sub: 'Time-Moves-When-You-Move Tactical FPS', why: 'Turns every gunfight into a stylish slow-motion action puzzle.' }
      ]
    }
  ];

  function matchCuratedNeighbors(domain, seed) {
    const hay = `${seed.norm} ${seed.baseNorm}`;
    if (domain === 'music') {
      return MUSIC_NEIGHBORS.find((g) => g.match.test(hay)) || null;
    }
    if (domain === 'watch') {
      return WATCH_NEIGHBORS.find((g) => g.match.test(hay)) || null;
    }
    if (domain === 'game') {
      return GAME_CLUSTERS.find((g) => g.match.test(hay)) || null;
    }
    return null;
  }

  /* -------------------------------------------------------
     4. LIVE WIKIPEDIA PROFILE EXTRACTOR (FOR ANY TITLE!)
     ------------------------------------------------------- */
  async function extractWikiProfile(query, hint = '') {
    const searchQ = hint ? `${query} ${hint}` : query;
    const sData = await fetchJson(
      `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(searchQ)}&srlimit=3&format=json&origin=*`,
      5500
    );
    const hit = sData?.query?.search?.[0];
    if (!hit?.title) return null;

    const pData = await fetchJson(
      `https://en.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(hit.title)}&prop=extracts|pageimages|categories&exintro=1&explaintext=1&exchars=520&piprop=thumbnail&pithumbsize=320&cllimit=12&format=json&origin=*`,
      5500
    );
    const pages = pData?.query?.pages || {};
    const page = Object.values(pages)[0];
    if (!page || page.missing) return null;

    const extract = String(page.extract || '').trim();
    const cats = (page.categories || [])
      .map((c) => String(c.title || '').replace(/^Category:/i, ''))
      .filter((c) => !/articles|wikipedia|wikidata|pages|stubs|short description|cs1|use dmy|use mdy|all /i.test(c));

    return {
      title: page.title || hit.title,
      extract,
      cats,
      thumb: page.thumbnail?.source || '',
      url: `https://en.wikipedia.org/wiki/${encodeURIComponent((page.title || hit.title).replace(/ /g, '_'))}`
    };
  }

  /* -------------------------------------------------------
     5A. SIMILAR MUSIC ENGINE (iTunes + Semantic Neighbors)
     ------------------------------------------------------- */
  async function findSimilarMusic(seed, opts = {}) {
    const neighbor = matchCuratedNeighbors('music', seed);
    let genre = '';
    let resolvedArtist = seed.primary;

    // Step 1: Identify exact artist & genre from iTunes
    const lookup = await fetchJson(
      `https://itunes.apple.com/search?term=${encodeURIComponent(seed.cleaned)}&country=us&media=music&entity=song&limit=4`,
      6000
    );
    const topHit = (lookup?.results || []).find((r) => r.artistName);
    if (topHit) {
      genre = topHit.primaryGenreName || '';
      resolvedArtist = topHit.artistName || seed.primary;
    }

    // Step 2: Build diverse queries that avoid returning the exact same artist
    const queries = [];
    if (neighbor) {
      neighbor.queries.forEach((q) => {
        if (!isSameWork(q, q, seed)) queries.push({ term: q, exactArtist: true, why: `Same ${neighbor.label} lane as ${seed.cleaned}` });
      });
    }
    if (genre && !/^(music|pop|unknown)$/i.test(genre)) {
      queries.push({ term: `${genre} indie essential`, exactArtist: false, why: `Same ${genre} sound as ${resolvedArtist}` });
      queries.push({ term: `${genre} album`, exactArtist: false, why: `Explores the ${genre} vibe of ${resolvedArtist}` });
    }
    if (!queries.length) {
      const wiki = await extractWikiProfile(seed.cleaned, 'band OR musician OR album');
      const wikiGenres = (wiki?.cats || []).filter((c) => /rock|jazz|pop|hip hop|soul|electronic|folk|metal|indie|ambient|r&b|funk|classical/i.test(c)).slice(0, 2);
      if (wikiGenres.length) {
        wikiGenres.forEach((g) => queries.push({ term: g.replace(/\b(albums|bands|musicians|singers|groups)\b/gi, '').trim(), exactArtist: false, why: `Related ${g} vibe to ${seed.cleaned}` }));
      } else {
        queries.push({ term: `${seed.primary} acoustic indie`, exactArtist: false, why: `Mood companion to ${seed.cleaned}` });
      }
    }

    // Rotate starting query when user clicks "More ↻" (pull 1 signature track per distinct artist!)
    const offset = opts.offset || 0;
    const batchCount = neighbor ? Math.min(6, queries.length) : Math.min(3, queries.length);
    const pickedQueries = [];
    for (let i = 0; i < batchCount; i++) {
      pickedQueries.push(queries[(offset + i) % queries.length]);
    }

    const batches = await Promise.all(
      pickedQueries.map(async (qObj) => {
        const attr = qObj.exactArtist ? '&attribute=artistTerm' : '';
        const res = await fetchJson(
          `https://itunes.apple.com/search?term=${encodeURIComponent(qObj.term)}&country=us&media=music&entity=song${attr}&limit=8`,
          6500
        );
        return { qObj, results: res?.results || [] };
      })
    );

    const seenArtist = new Set([normalizeText(resolvedArtist), normalizeText(seed.primary)]);
    const items = [];
    batches.forEach(({ qObj, results }) => {
      const qNorm = normalizeText(qObj.term);
      const sorted = qObj.exactArtist
        ? [...results].sort((a, b) => {
            const am = normalizeText(a.artistName) === qNorm ? 2 : (normalizeText(a.artistName).includes(qNorm) ? 1 : 0);
            const bm = normalizeText(b.artistName) === qNorm ? 2 : (normalizeText(b.artistName).includes(qNorm) ? 1 : 0);
            return bm - am;
          })
        : results;
      let addedFromQuery = 0;
      const capPerQuery = qObj.exactArtist ? 1 : 3;
      for (const r of sorted) {
        if (!r.trackName || !r.artistName) continue;
        if (qObj.exactArtist && !normalizeText(r.artistName).includes(qNorm)) continue;
        if (isSameWork(r.trackName, r.artistName, seed)) continue;
        const aKey = normalizeText(r.artistName);
        if (seenArtist.has(aKey)) continue;
        if (window.AtelierTaste?.isDismissed?.('music:' + r.trackName)) continue;
        seenArtist.add(aKey);
        const yr = r.releaseDate ? r.releaseDate.slice(0, 4) : '';
        items.push({
          id: `sim_mus_${normalizeText(r.artistName + '_' + r.trackName).slice(0, 40)}`,
          domain: 'music',
          slotKey: seed.slotKey,
          seedTitle: seed.raw,
          kind: 'Music Single',
          title: r.trackName,
          sub: `${r.artistName}${r.primaryGenreName ? ' · ' + r.primaryGenreName : ''}${yr ? ' · ' + yr : ''}`,
          why: qObj.why,
          art: r.artworkUrl100 ? r.artworkUrl100.replace('100x100bb', '200x200bb') : '',
          previewUrl: r.previewUrl || '',
          url: `https://www.youtube.com/results?search_query=${encodeURIComponent(r.artistName + ' ' + r.trackName)}`,
          secondaryUrl: `https://open.spotify.com/search/${encodeURIComponent(r.artistName + ' ' + r.trackName)}`,
          pinValue: `${r.artistName} — ${r.trackName}`,
          pinSlot: 'listening'
        });
        addedFromQuery += 1;
        if (addedFromQuery >= capPerQuery || items.length >= 6) break;
      }
    });

    const dnaTags = [genre, neighbor?.label].filter(Boolean);
    return { items: items.slice(0, 6), dnaTags, summary: neighbor?.label || genre || 'Music' };
  }

  /* -------------------------------------------------------
     5B. SIMILAR WATCH ENGINE (TVMaze + iTunes Movies + Wiki)
     ------------------------------------------------------- */
  async function findSimilarWatch(seed, opts = {}) {
    const neighbor = matchCuratedNeighbors('watch', seed);
    const [tvHit, movieLookup] = await Promise.all([
      fetchJson(`https://api.tvmaze.com/singlesearch/shows?q=${encodeURIComponent(seed.baseQuery)}`, 5000),
      fetchJson(`https://itunes.apple.com/search?term=${encodeURIComponent(seed.baseQuery)}&country=us&media=all&limit=8`, 5500)
    ]);

    const featureHit = (movieLookup?.results || []).find((r) => r.kind === 'feature-movie');
    const isSeries = Boolean(tvHit && tvHit.name && !featureHit) || /\b(series|season|ep\.?\s?\d|s\d+e\d+|anime)\b/i.test(seed.raw);
    let genres = Array.isArray(tvHit?.genres) && tvHit.genres.length ? tvHit.genres : [];
    const director = featureHit?.artistName || '';
    if (!genres.length && featureHit?.primaryGenreName) genres = [featureHit.primaryGenreName];
    if (!genres.length && neighbor?.genres) genres = neighbor.genres;

    let wikiProfile = null;
    if (!neighbor && !genres.length) {
      wikiProfile = await extractWikiProfile(seed.baseQuery, 'film OR television series OR anime');
      const wText = `${wikiProfile?.extract || ''} ${(wikiProfile?.cats || []).join(' ')}`.toLowerCase();
      const detected = [];
      [['Science-Fiction', /sci-fi|science fiction|cyberpunk|dystop|space/],
       ['Thriller', /thriller|suspense|noir|psychological/],
       ['Mystery', /mystery|detective|whodunit|crime/],
       ['Fantasy', /fantasy|myth|magic|medieval/],
       ['Drama', /drama|biographical|historical/],
       ['Comedy', /comedy|satire|sitcom/],
       ['Horror', /horror|supernatural|slasher/],
       ['Anime', /anime|manga|japanese animated/],
       ['Action', /action|martial arts|heist/],
       ['Documentary', /documentary|docuseries/]].forEach(([lbl, rx]) => {
        if (rx.test(wText)) detected.push(lbl);
      });
      if (detected.length) genres = detected.slice(0, 3);
    }

    const items = [];
    const seen = new Set();
    const pushUnique = (item) => {
      const k = normalizeText(item.title);
      if (!k || seen.has(k) || isSameWork(item.title, item.sub, seed)) return;
      if (window.AtelierTaste?.isDismissed?.('movie:' + item.title)) return;
      seen.add(k);
      items.push(item);
    };

    const offset = opts.offset || 0;

    // Path 1: Neighbor titles resolved live with real posters via iTunes + TVMaze
    if (neighbor && neighbor.queries.length) {
      const slice = [];
      for (let i = 0; i < Math.min(4, neighbor.queries.length); i++) {
        slice.push(neighbor.queries[(offset + i) % neighbor.queries.length]);
      }
      const resolved = await Promise.all(
        slice.map(async (q) => {
          const [mRes, tRes] = await Promise.all([
            fetchJson(`https://itunes.apple.com/search?term=${encodeURIComponent(q)}&country=us&media=all&limit=5`, 5500),
            fetchJson(`https://api.tvmaze.com/singlesearch/shows?q=${encodeURIComponent(q)}`, 4500)
          ]);
          const qNorm = normalizeText(q);
          const movies = (mRes?.results || []).filter((r) => r.kind === 'feature-movie' && r.trackName);
          const mv = movies.find((r) => normalizeText(r.trackName) === qNorm);
          const exactTv = tRes && tRes.name && normalizeText(tRes.name) === qNorm;
          if (mv && (!isSeries || !exactTv)) {
            const yr = (mv.releaseDate || '').slice(0, 4);
            return {
              id: `sim_mov_${normalizeText(mv.trackName).slice(0, 36)}`,
              domain: 'watch',
              slotKey: seed.slotKey,
              seedTitle: seed.raw,
              kind: 'Movie',
              title: `${mv.trackName}${yr ? ` (${yr})` : ''}`,
              sub: `${mv.artistName || 'Feature Film'} · ${mv.primaryGenreName || 'Cinema'}`,
              why: `Same ${neighbor.label} vibe as ${seed.cleaned}`,
              art: mv.artworkUrl100 ? mv.artworkUrl100.replace('100x100bb', '200x200bb') : '',
              url: `https://letterboxd.com/search/${encodeURIComponent(mv.trackName)}/`,
              secondaryUrl: `https://www.imdb.com/find/?q=${encodeURIComponent(mv.trackName + ' ' + yr)}`,
              pinValue: `${mv.trackName}${yr ? ` (${yr})` : ''}`,
              pinSlot: 'watching'
            };
          }
          if (exactTv) {
            const yr = (tRes.premiered || '').slice(0, 4);
            return {
              id: `sim_tv_${normalizeText(tRes.name).slice(0, 36)}`,
              domain: 'watch',
              slotKey: seed.slotKey,
              seedTitle: seed.raw,
              kind: 'Series',
              title: `${tRes.name}${yr ? ` (${yr})` : ''}`,
              sub: `${(tRes.genres || []).slice(0, 2).join(' · ') || 'TV Series'}${tRes.rating?.average ? ` · ★ ${tRes.rating.average}` : ''}`,
              why: `Same ${neighbor.label} vibe as ${seed.cleaned}`,
              art: tRes.image?.medium || '',
              url: tRes.externals?.imdb ? `https://www.imdb.com/title/${tRes.externals.imdb}/` : `https://www.imdb.com/find/?q=${encodeURIComponent(tRes.name)}`,
              secondaryUrl: `https://www.themoviedb.org/search?query=${encodeURIComponent(tRes.name)}`,
              pinValue: tRes.name,
              pinSlot: 'watching'
            };
          }
          // Fallback to Wikipedia when iTunes omits major studio films (e.g., Arrival, Blade Runner 2049, Children of Men)
          const wk = await extractWikiProfile(q, isSeries ? 'TV series OR film' : 'film');
          const yrMatch = (wk?.extract || '').match(/\b(19[5-9]\d|20[0-2]\d)\b/);
          const yr = yrMatch ? yrMatch[1] : '';
          const cleanBlurb = (wk?.extract || '').split(/(?<=[.!?])\s+/)[0] || '';
          const kindLbl = /\b(television series|tv series|miniseries|anime series)\b/i.test(wk?.extract || '') ? 'Series' : 'Movie';
          return {
            id: `sim_wk_${normalizeText(q).slice(0, 36)}`,
            domain: 'watch',
            slotKey: seed.slotKey,
            seedTitle: seed.raw,
            kind: kindLbl,
            title: `${q}${yr ? ` (${yr})` : ''}`,
            sub: cleanBlurb ? cleanBlurb.slice(0, 105) + (cleanBlurb.length > 105 ? '…' : '') : (neighbor.genres?.slice(0, 2).join(' · ') || 'Cinema'),
            why: `Same ${neighbor.label} vibe as ${seed.cleaned}`,
            art: wk?.thumb || '',
            url: kindLbl === 'Series' ? `https://www.imdb.com/find/?q=${encodeURIComponent(q)}` : `https://letterboxd.com/search/${encodeURIComponent(q)}/`,
            secondaryUrl: wk?.url || `https://www.imdb.com/find/?q=${encodeURIComponent(q)}`,
            pinValue: `${q}${yr ? ` (${yr})` : ''}`,
            pinSlot: 'watching'
          };
        })
      );
      resolved.filter(Boolean).forEach(pushUnique);
    }

    // Path 2: Same Director on iTunes (fantastic for movies!)
    if (director && items.length < 5) {
      const dRes = await fetchJson(`https://itunes.apple.com/search?term=${encodeURIComponent(director)}&country=us&media=all&limit=12`, 5500);
      (dRes?.results || [])
        .filter((r) => r.kind === 'feature-movie' && r.trackName && normalizeText(r.artistName) === normalizeText(director))
        .slice(0, 3)
        .forEach((mv) => {
          const yr = (mv.releaseDate || '').slice(0, 4);
          pushUnique({
            id: `sim_dir_${normalizeText(mv.trackName).slice(0, 36)}`,
            domain: 'watch',
            slotKey: seed.slotKey,
            seedTitle: seed.raw,
            kind: 'Movie',
            title: `${mv.trackName}${yr ? ` (${yr})` : ''}`,
            sub: `Dir. ${director} · ${mv.primaryGenreName || 'Cinema'}`,
            why: `Also directed by ${director}`,
            art: mv.artworkUrl100 ? mv.artworkUrl100.replace('100x100bb', '200x200bb') : '',
            url: `https://letterboxd.com/search/${encodeURIComponent(mv.trackName)}/`,
            secondaryUrl: `https://www.imdb.com/find/?q=${encodeURIComponent(mv.trackName + ' ' + yr)}`,
            pinValue: `${mv.trackName}${yr ? ` (${yr})` : ''}`,
            pinSlot: 'watching'
          });
        });
    }

    // Path 3: Live TVMaze genre-overlap matcher (for Series OR filling out to 6 picks!)
    if (items.length < 6) {
      const page = (offset + Math.abs(seed.baseNorm.charCodeAt(0) || 1)) % 14;
      const shows = await fetchJson(`https://api.tvmaze.com/shows?page=${page}`, 6000);
      if (Array.isArray(shows)) {
        const gLow = genres.map((g) => g.toLowerCase());
        const ranked = shows
          .filter((sh) => sh && sh.name && (sh.rating?.average || 0) >= 7.5 && !isSameWork(sh.name, '', seed))
          .map((sh) => {
            const sg = (sh.genres || []).map((x) => x.toLowerCase());
            const overlap = gLow.filter((g) => sg.some((x) => x.includes(g) || g.includes(x)));
            return { sh, overlap, score: overlap.length * 4 + (sh.rating?.average || 0) * 0.5 };
          })
          .filter((x) => x.overlap.length >= 1 || !gLow.length)
          .sort((a, b) => b.score - a.score);

        ranked.slice(0, 6).forEach(({ sh, overlap }) => {
          const yr = (sh.premiered || '').slice(0, 4);
          const whyGenres = overlap.length ? overlap.map((g) => g[0].toUpperCase() + g.slice(1)).join(' · ') : (sh.genres || []).slice(0, 2).join(' · ');
          pushUnique({
            id: `sim_tvm_${sh.id}`,
            domain: 'watch',
            slotKey: seed.slotKey,
            seedTitle: seed.raw,
            kind: 'Series',
            title: `${sh.name}${yr ? ` (${yr})` : ''}`,
            sub: `${(sh.genres || []).slice(0, 2).join(' · ') || 'Series'} · ★ ${sh.rating.average}`,
            why: whyGenres ? `Matches ${whyGenres} vibe of ${seed.cleaned}` : `Top-rated series companion to ${seed.cleaned}`,
            art: sh.image?.medium || '',
            url: sh.externals?.imdb ? `https://www.imdb.com/title/${sh.externals.imdb}/` : `https://www.imdb.com/find/?q=${encodeURIComponent(sh.name)}`,
            secondaryUrl: `https://www.themoviedb.org/search?query=${encodeURIComponent(sh.name)}`,
            pinValue: sh.name,
            pinSlot: 'watching'
          });
        });
      }
    }

    const dnaTags = [...genres, director, neighbor?.label].filter(Boolean);
    return { items: items.slice(0, 6), dnaTags, summary: neighbor?.label || genres.slice(0, 2).join(' · ') || 'Watch' };
  }

  /* -------------------------------------------------------
     5C. SIMILAR BOOKS & READS ENGINE (Open Library + Wiki)
     ------------------------------------------------------- */
  async function findSimilarBooks(seed, opts = {}) {
    const lookup = await fetchJson(
      `https://openlibrary.org/search.json?q=${encodeURIComponent(seed.cleaned)}&limit=4&fields=title,author_name,subject,cover_i,first_publish_year`,
      6500
    );
    const docs = lookup?.docs || [];
    const topBook = docs.find((d) => Array.isArray(d.subject) && d.subject.length) || docs[0] || null;
    const rawSubjects = (topBook?.subject || [])
      .filter((s) => typeof s === 'string' && s.length >= 4 && s.length <= 36 && !/nyt:|accessible book|protected daisy|in library|overdrive|large type|fiction, general|general/i.test(s));

    let topics = rawSubjects.slice(0, 4);
    const author = topBook?.author_name?.[0] || '';

    // Fallback to Wikipedia keywords if the user pinned an article or topic (e.g., "Antikythera Mechanism")
    if (!topics.length) {
      const wiki = await extractWikiProfile(seed.cleaned);
      const cats = (wiki?.cats || [])
        .map((c) => c.replace(/\b(articles|history of)\b/gi, '').trim())
        .filter((c) => c.length >= 4 && c.length <= 36);
      topics = cats.slice(0, 3);
      if (!topics.length) topics = [seed.cleaned];
    }

    const offset = opts.offset || 0;
    const chosenTopic = topics[offset % topics.length] || seed.cleaned;
    const secondTopic = topics[(offset + 1) % topics.length];

    const queries = [
      { url: `https://openlibrary.org/search.json?subject=${encodeURIComponent(chosenTopic)}&sort=rating&limit=14&fields=key,title,author_name,first_publish_year,cover_i,subject`, why: `Shares topic “${chosenTopic}” with ${seed.cleaned}` }
    ];
    if (author) {
      queries.push({ url: `https://openlibrary.org/search.json?author=${encodeURIComponent(author)}&limit=8&fields=key,title,author_name,first_publish_year,cover_i`, why: `Also by ${author}` });
    } else if (secondTopic && secondTopic !== chosenTopic) {
      queries.push({ url: `https://openlibrary.org/search.json?q=${encodeURIComponent(secondTopic)}&limit=10&fields=key,title,author_name,first_publish_year,cover_i`, why: `Related deep read on “${secondTopic}”` });
    }

    const batches = await Promise.all(queries.map(async (q) => ({ q, res: await fetchJson(q.url, 6500) })));
    const seen = new Set();
    const items = [];
    batches.forEach(({ q, res }) => {
      (res?.docs || []).forEach((b) => {
        if (!b.title || !b.author_name?.length) return;
        if (isSameWork(b.title, b.author_name[0], seed)) return;
        const k = normalizeText(b.title);
        if (seen.has(k)) return;
        seen.add(k);
        const yr = b.first_publish_year ? ` · ${b.first_publish_year}` : '';
        items.push({
          id: `sim_bk_${k.slice(0, 36)}`,
          domain: 'read',
          slotKey: seed.slotKey,
          seedTitle: seed.raw,
          kind: 'Book',
          title: b.title,
          sub: `${b.author_name[0]}${yr}`,
          why: q.why,
          art: b.cover_i ? `https://covers.openlibrary.org/b/id/${b.cover_i}-M.jpg` : '',
          url: b.key ? `https://openlibrary.org${b.key}` : `https://openlibrary.org/search?q=${encodeURIComponent(b.title)}`,
          secondaryUrl: `https://www.goodreads.com/search?q=${encodeURIComponent(b.title + ' ' + b.author_name[0])}`,
          pinValue: `${b.title} — ${b.author_name[0]}`,
          pinSlot: 'reading'
        });
      });
    });

    return { items: items.slice(0, 6), dnaTags: [...topics.slice(0, 3), author].filter(Boolean), summary: chosenTopic };
  }

  /* -------------------------------------------------------
     5D. SIMILAR GAMES ENGINE (Subgenre Clusters + Wiki)
     ------------------------------------------------------- */
  async function findSimilarGames(seed, opts = {}) {
    let cluster = matchCuratedNeighbors('game', seed);
    let wiki = null;

    if (!cluster) {
      wiki = await extractWikiProfile(seed.baseQuery, 'video game');
      const wikiHay = normalizeText(`${wiki?.extract || ''} ${(wiki?.cats || []).join(' ')}`);
      if (wikiHay) {
        if (/soccer|football|sports management|racing management/.test(wikiHay)) cluster = GAME_CLUSTERS.find((c) => c.id === 'sports_sim');
        else if (/soulslike|metroidvania|action role playing|fromsoftware/.test(wikiHay)) cluster = GAME_CLUSTERS.find((c) => c.id === 'souls');
        else if (/roguelike|roguelite|deck building|card game/.test(wikiHay)) cluster = GAME_CLUSTERS.find((c) => c.id === 'roguelike');
        else if (/role playing|crpg|narrative|choice|visual novel/.test(wikiHay)) cluster = GAME_CLUSTERS.find((c) => c.id === 'crpg');
        else if (/detective|mystery|deduction|puzzle adventure/.test(wikiHay)) cluster = GAME_CLUSTERS.find((c) => c.id === 'mystery');
        else if (/life simulation|farming|cozy|relaxing|sandbox/.test(wikiHay)) cluster = GAME_CLUSTERS.find((c) => c.id === 'cozy');
        else if (/strategy|4x|tactical|city building|management/.test(wikiHay)) cluster = GAME_CLUSTERS.find((c) => c.id === 'strategy');
        else if (/first person shooter|tactical shooter|arena shooter/.test(wikiHay)) cluster = GAME_CLUSTERS.find((c) => c.id === 'tactical_fps');
      }
    }

    const offset = opts.offset || 0;
    const items = [];
    const seen = new Set();

    if (cluster) {
      const pool = cluster.recs.filter((r) => !isSameWork(r.title, r.sub, seed));
      const rotated = pool.map((_, i) => pool[(i + offset) % pool.length]);
      // Fetch thumbnails in parallel from Wikipedia REST summary for crisp visuals
      const enriched = await Promise.all(
        rotated.slice(0, 5).map(async (g) => {
          const sum = await fetchJson(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(g.title.replace(/ /g, '_'))}`, 4000);
          return {
            id: `sim_gm_${normalizeText(g.title).slice(0, 36)}`,
            domain: 'game',
            slotKey: seed.slotKey,
            seedTitle: seed.raw,
            kind: 'Game',
            title: g.title,
            sub: g.sub,
            why: g.why,
            art: sum?.thumbnail?.source || '',
            url: `https://store.steampowered.com/search/?term=${encodeURIComponent(g.title)}`,
            secondaryUrl: `https://en.wikipedia.org/wiki/Special:Search?search=${encodeURIComponent(g.title + ' video game')}`,
            pinValue: g.title,
            pinSlot: 'playing'
          };
        })
      );
      enriched.forEach((it) => {
        const k = normalizeText(it.title);
        if (!seen.has(k)) { seen.add(k); items.push(it); }
      });
    } else {
      // Live Wikipedia related-game discovery for anything outside the 8 clusters
      const catHint = (wiki?.cats || []).find((c) => /video games$/i.test(c) && !/windows|playstation|xbox|nintendo|steam|20\d\d|19\d\d/i.test(c)) || 'indie video games';
      const wSearch = await fetchJson(
        `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(catHint)}&srlimit=10&format=json&origin=*`,
        5500
      );
      (wSearch?.query?.search || []).forEach((hit) => {
        const cleanTitle = hit.title.replace(/\s*\(video game\)$/i, '');
        if (isSameWork(cleanTitle, '', seed)) return;
        const k = normalizeText(cleanTitle);
        if (seen.has(k)) return;
        seen.add(k);
        items.push({
          id: `sim_gm_${k.slice(0, 36)}`,
          domain: 'game',
          slotKey: seed.slotKey,
          seedTitle: seed.raw,
          kind: 'Game',
          title: cleanTitle,
          sub: catHint,
          why: stripHtml(hit.snippet).slice(0, 110) + '…',
          art: '',
          url: `https://store.steampowered.com/search/?term=${encodeURIComponent(cleanTitle)}`,
          secondaryUrl: `https://en.wikipedia.org/wiki/${encodeURIComponent(hit.title.replace(/ /g, '_'))}`,
          pinValue: cleanTitle,
          pinSlot: 'playing'
        });
      });
    }

    const dnaTags = [cluster?.label || 'Video Games'].filter(Boolean);
    return { items: items.slice(0, 6), dnaTags, summary: cluster?.label || 'Games' };
  }

  /* -------------------------------------------------------
     5E. GENERAL / CUSTOM SLOT RABBIT-HOLE ENGINE
     ------------------------------------------------------- */
  async function findSimilarGeneral(seed) {
    const [wRes, bRes] = await Promise.all([
      fetchJson(`https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(seed.cleaned)}&srlimit=6&format=json&origin=*`, 5500),
      fetchJson(`https://openlibrary.org/search.json?q=${encodeURIComponent(seed.cleaned)}&limit=4&fields=key,title,author_name,cover_i,first_publish_year`, 5500)
    ]);
    const items = [];
    const seen = new Set();

    (wRes?.query?.search || []).forEach((hit) => {
      if (isSameWork(hit.title, '', seed)) return;
      const k = normalizeText(hit.title);
      if (seen.has(k)) return;
      seen.add(k);
      items.push({
        id: `sim_gen_${k.slice(0, 36)}`,
        domain: 'general',
        slotKey: seed.slotKey,
        seedTitle: seed.raw,
        kind: 'Deep Dive',
        title: hit.title,
        sub: 'Wikipedia Rabbit Hole',
        why: stripHtml(hit.snippet).slice(0, 120) + '…',
        art: '',
        url: `https://en.wikipedia.org/wiki/${encodeURIComponent(hit.title.replace(/ /g, '_'))}`,
        pinValue: hit.title,
        pinSlot: seed.slotKey || 'obsessed'
      });
    });

    (bRes?.docs || []).slice(0, 3).forEach((b) => {
      if (!b.title || isSameWork(b.title, '', seed)) return;
      const k = normalizeText(b.title);
      if (seen.has(k)) return;
      seen.add(k);
      items.push({
        id: `sim_gbk_${k.slice(0, 36)}`,
        domain: 'read',
        slotKey: seed.slotKey,
        seedTitle: seed.raw,
        kind: 'Book',
        title: b.title,
        sub: `${b.author_name?.[0] || 'Book'}${b.first_publish_year ? ' · ' + b.first_publish_year : ''}`,
        why: `Related reading for “${seed.cleaned}”`,
        art: b.cover_i ? `https://covers.openlibrary.org/b/id/${b.cover_i}-M.jpg` : '',
        url: b.key ? `https://openlibrary.org${b.key}` : `https://openlibrary.org/search?q=${encodeURIComponent(b.title)}`,
        pinValue: b.title,
        pinSlot: 'reading'
      });
    });

    return { items: items.slice(0, 6), dnaTags: [seed.cleaned], summary: 'Related Rabbit Holes' };
  }

  /* -------------------------------------------------------
     6. UNIFIED ORCHESTRATOR + TASTE DNA BRIDGE
     ------------------------------------------------------- */
  async function getSimilarForSlot(slotKey, rawValue, opts = {}) {
    const seed = parseSlotInput(slotKey, rawValue);
    if (!seed.cleaned) return { seed, items: [], dnaTags: [], summary: '' };

    const offset = opts.offset || 0;
    const cacheKey = `${seed.domain}|${seed.norm}|${offset}`;
    if (!opts.forceRefresh) {
      const cached = getCached(cacheKey);
      if (cached) {
        resolvedDnaMap[slotKey] = { seed: seed.raw, tags: cached.dnaTags || [] };
        return Object.assign({ seed, fromCache: true }, cached);
      }
    }

    let res;
    if (seed.domain === 'music') res = await findSimilarMusic(seed, opts);
    else if (seed.domain === 'watch') res = await findSimilarWatch(seed, opts);
    else if (seed.domain === 'read') res = await findSimilarBooks(seed, opts);
    else if (seed.domain === 'game') res = await findSimilarGames(seed, opts);
    else res = await findSimilarGeneral(seed, opts);

    const payload = {
      items: Array.isArray(res?.items) ? res.items : [],
      dnaTags: Array.isArray(res?.dnaTags) ? res.dnaTags : [],
      summary: res?.summary || ''
    };
    if (payload.items.length) setCached(cacheKey, payload);
    resolvedDnaMap[slotKey] = { seed: seed.raw, tags: payload.dnaTags };
    return Object.assign({ seed, fromCache: false }, payload);
  }

  function getResolvedTags() {
    const tags = [];
    Object.values(resolvedDnaMap).forEach((entry) => {
      (entry.tags || []).forEach((t) => { if (t) tags.push(t); });
    });
    return Array.from(new Set(tags));
  }

  /* -------------------------------------------------------
     7. SHARED CARD RENDERER & ACTIONS (MODAL + TODAY STRIP)
     ------------------------------------------------------- */
  function saveSimilarToLibrary(item) {
    if (item.domain === 'music') {
      S.toggleScrapbook?.({
        key: 'sim:' + item.title,
        kind: 'Music',
        title: item.pinValue || item.title,
        note: item.why || item.sub,
        url: item.url || ''
      });
      window.AtelierUI?.toast(`Saved "${item.title}" to Scrapbook! ♥`);
      return;
    }
    const typeMap = { Movie: 'Movie', Series: 'Series', Book: 'Book', Game: 'Game' };
    const vType = typeMap[item.kind] || (item.domain === 'game' ? 'Game' : item.domain === 'read' ? 'Book' : 'Movie');
    let existed = false;
    S.mutate((s) => {
      if (!Array.isArray(s.vault)) s.vault = [];
      if (s.vault.some((v) => normalizeText(v.title) === normalizeText(item.title))) {
        existed = true;
        return;
      }
      s.vault.unshift({
        id: S.uid('vlt'),
        type: vType,
        pillar: vType === 'Book' ? 'mind' : 'culture',
        title: item.title,
        status: 'Backlog',
        progress: item.sub || `Similar to ${item.seedTitle}`,
        rating: 0,
        takeaway: item.why || ''
      });
    });
    window.AtelierUI?.toast(existed ? `"${item.title}" is already in your Library!` : `Added "${item.title}" to Books, Film & Games! 📚`);
  }

  function renderSimilarCardsHTML(items) {
    if (!items.length) {
      return '<div class="text-muted" style="font-size:13px;padding:10px 0;">No live matches returned for that exact title — try a shorter title or click Refresh ↻.</div>';
    }
    return `
      <div class="similar-list">
        ${items.map((it, idx) => {
          const isPlaying = Boolean(it.previewUrl && activePreviewUrl === it.previewUrl);
          const linkLabel = it.domain === 'music' ? 'YouTube ↗'
            : it.domain === 'watch' ? (it.kind === 'Series' ? 'IMDb ↗' : 'Letterboxd ↗')
            : it.domain === 'read' ? 'Open Library ↗'
            : it.domain === 'game' ? 'Steam ↗'
            : 'Open ↗';
          return `
            <div class="similar-row">
              ${it.art ? `<img class="similar-art" src="${esc(it.art)}" alt="${esc(it.title)}" loading="lazy" onerror="this.style.display='none'" />` : ''}
              <div class="similar-body">
                <div class="similar-head">
                  <span class="pill ${it.domain === 'music' ? 'pill-craft' : it.domain === 'read' ? 'pill-mind' : it.domain === 'game' ? 'pill-body' : 'pill-culture'}">${esc(it.kind)}</span>
                  <strong class="similar-title">${esc(it.title)}</strong>
                </div>
                <div class="text-muted" style="font-size:12px;">${esc(it.sub)}</div>
                <div class="similar-why">${esc(it.why)}</div>
                <div class="similar-actions">
                  ${it.previewUrl ? `<button type="button" class="btn btn-xs ${isPlaying ? 'btn-primary' : ''}" data-sim-prev="${idx}">${isPlaying ? '⏸ Stop' : '▶ 30s'}</button>` : ''}
                  <a class="ext-link-sm" href="${esc(it.url)}" target="_blank" rel="noopener noreferrer">${linkLabel}</a>
                  <button type="button" class="btn btn-ghost btn-xs" data-sim-pin="${idx}" title="Pin to Currently Into">📌 Pin</button>
                  <button type="button" class="btn btn-ghost btn-xs" data-sim-lib="${idx}" title="Save to Library / Scrapbook">${it.domain === 'music' ? '♥ Save' : '+ List'}</button>
                  <button type="button" class="btn btn-ghost btn-xs" data-sim-gift="${idx}" title="Send as a Gift Postcard">🎁</button>
                  <button type="button" class="btn btn-ghost btn-xs" data-sim-chat="${idx}" title="Ask about this pick">💬</button>
                </div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  function bindSimilarCardActions(container, items, rerenderFn) {
    container.querySelectorAll('[data-sim-prev]').forEach((b) => {
      b.addEventListener('click', () => {
        const it = items[Number(b.dataset.simPrev)];
        if (it?.previewUrl) togglePreviewAudio(it.previewUrl, rerenderFn);
      });
    });
    container.querySelectorAll('[data-sim-pin]').forEach((b) => {
      b.addEventListener('click', () => {
        const it = items[Number(b.dataset.simPin)];
        if (!it) return;
        S.pinCurrentlyInto?.(it.pinSlot || it.slotKey, it.pinValue || it.title, `Similar to ${it.seedTitle}`);
        window.AtelierUI?.toast(`Pinned "${it.title}" to Currently Into! 📌`);
      });
    });
    container.querySelectorAll('[data-sim-lib]').forEach((b) => {
      b.addEventListener('click', () => {
        const it = items[Number(b.dataset.simLib)];
        if (it) saveSimilarToLibrary(it);
      });
    });
    container.querySelectorAll('[data-sim-gift]').forEach((b) => {
      b.addEventListener('click', () => {
        const it = items[Number(b.dataset.simGift)];
        if (!it) return;
        window.AtelierUI?.openSendPick?.({
          title: it.title,
          kind: it.kind,
          sub: it.sub,
          note: it.why,
          url: it.url
        });
      });
    });
    container.querySelectorAll('[data-sim-chat]').forEach((b) => {
      b.addEventListener('click', () => {
        const it = items[Number(b.dataset.simChat)];
        if (!it) return;
        window.AtelierBubble?.openWithPrompt?.(`I’m currently into "${it.seedTitle}" and got recommended "${it.title}" (${it.kind}). Spoiler-free: why do people who like "${it.seedTitle}" enjoy "${it.title}"?`);
      });
    });
  }

  /* -------------------------------------------------------
     7A. SIDEBAR 1-TAP "✨ SIMILAR TO <TITLE>" MODAL
     ------------------------------------------------------- */
  function openSimilarModal(slotKey, rawValue) {
    const cleanVal = String(rawValue || '').trim();
    if (!cleanVal) return;
    let root = document.getElementById('similar-modal-root');
    if (!root) {
      root = document.createElement('div');
      root.id = 'similar-modal-root';
      document.body.appendChild(root);
    }

    let offset = 0;
    let loading = true;
    let result = { items: [], summary: '' };

    const paint = () => {
      root.innerHTML = `
        <div class="modal-backdrop" id="sim-modal-bg" role="dialog" aria-modal="true" aria-label="Similar Recommendations">
          <div class="modal-card" style="max-width:600px;">
            <div class="modal-header">
              <div>
                <h2 style="margin:0;">✨ Similar to “${esc(cleanVal)}”</h2>
                <div class="text-muted" style="font-size:12px;">${result.summary ? esc(result.summary) : 'Finding live matches from your Currently Into pin…'}</div>
              </div>
              <div style="display:flex;gap:6px;align-items:center;">
                <button type="button" class="btn btn-xs" id="sim-modal-more" ${loading ? 'disabled' : ''}>${loading ? '⏳' : 'More ↻'}</button>
                <button class="icon-btn" id="sim-modal-close" aria-label="Close">✕</button>
              </div>
            </div>
            <div class="modal-body" style="gap:10px;max-height:68vh;overflow-y:auto;">
              ${loading ? '<div class="text-muted" style="padding:18px 0;font-size:13px;">⏳ Exploring similar artists, genres &amp; titles…</div>' : renderSimilarCardsHTML(result.items)}
            </div>
          </div>
        </div>
      `;

      const closeM = () => { stopPreviewAudio(); root.innerHTML = ''; };
      root.querySelector('#sim-modal-close').addEventListener('click', closeM);
      root.querySelector('#sim-modal-bg').addEventListener('click', (e) => { if (e.target.id === 'sim-modal-bg') closeM(); });
      root.querySelector('#sim-modal-more').addEventListener('click', () => {
        offset += 1;
        loadBatch(true);
      });
      if (!loading) bindSimilarCardActions(root, result.items, paint);
    };

    const loadBatch = async (forceRefresh = false) => {
      loading = true;
      paint();
      result = await getSimilarForSlot(slotKey, cleanVal, { offset, forceRefresh });
      loading = false;
      paint();
    };

    loadBatch(false);
  }

  /* -------------------------------------------------------
     7B. TODAY -> PICKS "BECAUSE YOU'RE CURRENTLY INTO..." STRIP
     ------------------------------------------------------- */
  const stripState = {
    activeSlot: '',
    offsetBySlot: {},
    loading: false,
    lastQueryKey: '',
    data: null
  };

  function renderTodaySimilarStrip(hostEl) {
    if (!hostEl) return;
    const st = S.getState();
    const cur = st.currentlyInto || {};
    const slotsCfg = Array.isArray(st.currentlySlots) && st.currentlySlots.length
      ? st.currentlySlots
      : [
          { key: 'listening', icon: '♫', label: 'Listening' },
          { key: 'watching', icon: '🎬', label: 'Watching' },
          { key: 'reading', icon: '📖', label: 'Reading' },
          { key: 'playing', icon: '🎮', label: 'Playing' },
          { key: 'obsessed', icon: '✨', label: 'Into' }
        ];

    const filled = slotsCfg
      .map((sl) => ({ key: sl.key, icon: sl.icon || '📌', label: sl.label || sl.key, value: String(cur[sl.key] || '').trim() }))
      .filter((x) => x.value);

    if (!filled.length) {
      hostEl.innerHTML = '';
      return;
    }

    if (!filled.some((x) => x.key === stripState.activeSlot)) {
      stripState.activeSlot = filled[0].key;
    }
    const active = filled.find((x) => x.key === stripState.activeSlot) || filled[0];
    const offset = stripState.offsetBySlot[active.key] || 0;
    const queryKey = `${active.key}|${active.value.toLowerCase()}|${offset}`;

    const paintStrip = () => {
      const items = (stripState.lastQueryKey === queryKey && stripState.data?.items) ? stripState.data.items.slice(0, 4) : [];
      const summary = (stripState.lastQueryKey === queryKey && stripState.data?.summary) ? stripState.data.summary : '';

      hostEl.innerHTML = `
        <section class="similar-strip">
          <div class="similar-strip-head">
            <div style="display:flex;align-items:baseline;gap:8px;flex-wrap:wrap;">
              <h3 class="similar-strip-title">✨ Because You’re Currently Into…</h3>
              ${summary ? `<span class="text-muted" style="font-size:12px;">${esc(summary)}</span>` : ''}
            </div>
            <div style="display:flex;gap:6px;align-items:center;">
              <button type="button" class="btn btn-ghost btn-xs" id="btn-sim-strip-more" ${stripState.loading ? 'disabled' : ''}>${stripState.loading ? '⏳' : 'More ↻'}</button>
              <button type="button" class="btn btn-xs" id="btn-sim-strip-all">See All →</button>
            </div>
          </div>

          <div class="filter-bar" style="margin-bottom:10px;">
            ${filled.map((sl) => `
              <button type="button" class="filter-chip ${sl.key === active.key ? 'active' : ''}" data-sim-slot="${esc(sl.key)}">
                ${sl.icon} ${esc(sl.value.length > 26 ? sl.value.slice(0, 26) + '…' : sl.value)}
              </button>
            `).join('')}
          </div>

          ${stripState.loading
            ? `<div class="text-muted" style="font-size:12.5px;padding:8px 0;">⏳ Finding picks similar to “${esc(active.value)}”…</div>`
            : renderSimilarCardsHTML(items)}
        </section>
      `;

      hostEl.querySelectorAll('[data-sim-slot]').forEach((b) => {
        b.addEventListener('click', () => {
          stripState.activeSlot = b.dataset.simSlot;
          renderTodaySimilarStrip(hostEl);
        });
      });

      hostEl.querySelector('#btn-sim-strip-more')?.addEventListener('click', () => {
        stripState.offsetBySlot[active.key] = (stripState.offsetBySlot[active.key] || 0) + 1;
        renderTodaySimilarStrip(hostEl);
      });

      hostEl.querySelector('#btn-sim-strip-all')?.addEventListener('click', () => {
        openSimilarModal(active.key, active.value);
      });

      if (!stripState.loading) bindSimilarCardActions(hostEl, items, paintStrip);
    };

    if (stripState.lastQueryKey === queryKey && stripState.data) {
      paintStrip();
      return;
    }

    stripState.loading = true;
    stripState.lastQueryKey = queryKey;
    paintStrip();

    getSimilarForSlot(active.key, active.value, { offset, forceRefresh: offset > 0 }).then((res) => {
      if (stripState.lastQueryKey !== queryKey) return;
      stripState.loading = false;
      stripState.data = res;
      paintStrip();
    });
  }

  window.AtelierSimilar = {
    parseSlotInput,
    getSimilarForSlot,
    getResolvedTags,
    openSimilarModal,
    renderTodaySimilarStrip
  };
})();

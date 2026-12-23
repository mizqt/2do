/* =========================================================
   Atelier OS — Core Modules
   Creative Studio · Sports Hub · Books, Film & Games Vault
   ========================================================= */

(function () {
  const S = window.AtelierStore;
  const esc = S.escapeHTML;

  // Local UI filter state (remembers active tabs per device!)
  const filters = {
    studioTool: S.getNavPref('studioTool', 'projects'), // 'projects' | 'sketch' | 'beat'
    studioMedium: 'All',
    showAddProject: false,
    showAddSpark: false,
    bodyTab: ['sports', 'tactics', 'learn'].includes(S.getNavPref('bodyTab', 'sports')) ? S.getNavPref('bodyTab', 'sports') : 'sports', // 'sports' | 'tactics' | 'learn'
    sportFeedCat: 'Soccer',
    scoreLeague: S.getNavPref('scoreLeague', 'epl'),
    sportsTrackerOpen: false,
    learnSportIdx: 0,
    vaultTab: S.getNavPref('vaultTab', 'library'), // 'library' | 'guides'
    vaultType: 'All',
    vaultStatus: 'All',
    vaultQuery: '',
    showAddVault: false,
    showAddDeck: false,
    vaultRoulettePick: null,
    vaultReviewId: null,
    vaultReviewStars: 0,
    vaultReviewDraft: ''
  };

  const SCOREBOARD_LEAGUES = {
    epl:    { label: '⚽ Premier League',  kind: 'team', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/eng.1/scoreboard' },
    ucl:    { label: '⭐ Champions League', kind: 'team', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/uefa.champions/scoreboard' },
    laliga: { label: '🇪🇸 La Liga',        kind: 'team', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/esp.1/scoreboard' },
    nba:    { label: '🏀 NBA',             kind: 'team', url: 'https://site.api.espn.com/apis/site/v2/sports/basketball/nba/scoreboard' },
    ufc:    { label: '🥊 UFC / MMA',       kind: 'mma',  url: 'https://site.api.espn.com/apis/site/v2/sports/mma/ufc/scoreboard' },
    f1:     { label: '🏎️ Formula 1',       kind: 'f1',   url: 'https://site.api.espn.com/apis/site/v2/sports/racing/f1/scoreboard' }
  };
  const sportsScoreCache = {};

  function formatLocalKickoff(isoStr) {
    if (!isoStr) return 'Scheduled';
    const d = new Date(isoStr);
    if (isNaN(d.getTime())) return 'Scheduled';
    return d.toLocaleString(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  }

  function parseEspnScoreboard(cfg, data) {
    const events = Array.isArray(data?.events) ? data.events : [];
    if (cfg.kind === 'mma') {
      return events.slice(0, 2).map((ev) => {
        const comps = Array.isArray(ev.competitions) ? ev.competitions : [];
        const bouts = comps.slice(-6).reverse().map((c, idx) => {
          const c0 = c.competitors?.[0];
          const c1 = c.competitors?.[1];
          const n0 = c0?.athlete?.displayName || c0?.team?.shortDisplayName || 'TBA';
          const n1 = c1?.athlete?.displayName || c1?.team?.shortDisplayName || 'TBA';
          const st = c.status?.type?.state || ev.status?.type?.state || 'pre';
          const det = st === 'in'
            ? `🔴 LIVE · ${c.status?.type?.shortDetail || 'Live'}`
            : (st === 'post' ? (c.status?.type?.shortDetail || 'Final') : formatLocalKickoff(c.date || ev.date));
          return {
            isMain: idx === 0,
            weight: c.type?.abbreviation || 'Bout',
            f1: n0, f1Win: !!c0?.winner,
            f2: n1, f2Win: !!c1?.winner,
            state: st,
            detail: det,
            searchText: `${n0} ${n1} ${ev.name || ''}`.toLowerCase()
          };
        });
        return { kind: 'mma', eventName: ev.name || 'UFC Event', eventDate: formatLocalKickoff(ev.date), bouts };
      });
    }
    if (cfg.kind === 'f1') {
      return events.slice(0, 1).map((ev) => {
        const comps = Array.isArray(ev.competitions) ? ev.competitions : [];
        const race = comps.find((c) => /race/i.test(c.type?.abbreviation || c.type?.text || '')) || comps[comps.length - 1];
        const st = race?.status?.type?.state || ev.status?.type?.state || 'pre';
        const det = st === 'in'
          ? `🔴 LIVE · ${race?.status?.type?.shortDetail || 'Racing'}`
          : (st === 'post' ? (race?.status?.type?.shortDetail || 'Final') : formatLocalKickoff(race?.date || ev.date));
        const drivers = (race?.competitors || [])
          .slice()
          .sort((a, b) => (a.order || 99) - (b.order || 99))
          .slice(0, 6)
          .map((cm, idx) => ({
            pos: cm.order || (idx + 1),
            name: cm.athlete?.displayName || cm.team?.shortDisplayName || 'Driver',
            winner: !!cm.winner || idx === 0
          }));
        return {
          kind: 'f1',
          eventName: ev.name || 'Formula 1 Grand Prix',
          session: race?.type?.abbreviation || 'Race',
          state: st,
          detail: det,
          drivers,
          searchText: `${ev.name || ''} ${drivers.map((d) => d.name).join(' ')}`.toLowerCase()
        };
      });
    }
    // Team sports: Soccer & NBA
    return events.slice(0, 14).map((ev) => {
      const comp = ev.competitions?.[0];
      const comps = comp?.competitors || [];
      const home = comps.find((c) => c.homeAway === 'home') || comps[0] || {};
      const away = comps.find((c) => c.homeAway === 'away') || comps[1] || {};
      const hTeam = home.team || {};
      const aTeam = away.team || {};
      const st = ev.status?.type?.state || 'pre';
      const det = st === 'in'
        ? `🔴 LIVE · ${ev.status?.type?.shortDetail || 'Live'}`
        : (st === 'post' ? (ev.status?.type?.shortDetail || 'Final') : formatLocalKickoff(ev.date));
      const hName = hTeam.shortDisplayName || hTeam.displayName || 'Home';
      const aName = aTeam.shortDisplayName || aTeam.displayName || 'Away';
      return {
        kind: 'team',
        id: ev.id,
        name: ev.shortName || `${aName} @ ${hName}`,
        state: st,
        detail: det,
        homeName: hName,
        homeAbbr: hTeam.abbreviation || '',
        homeScore: st === 'pre' ? '—' : (home.score ?? '0'),
        homeWin: !!home.winner,
        awayName: aName,
        awayAbbr: aTeam.abbreviation || '',
        awayScore: st === 'pre' ? '—' : (away.score ?? '0'),
        awayWin: !!away.winner,
        searchText: `${hName} ${aName} ${hTeam.displayName || ''} ${aTeam.displayName || ''} ${hTeam.abbreviation || ''} ${aTeam.abbreviation || ''}`.toLowerCase()
      };
    });
  }

  async function loadScoreboard(leagueKey, force = false) {
    const cfg = SCOREBOARD_LEAGUES[leagueKey];
    if (!cfg) return;
    if (!force && sportsScoreCache[leagueKey] && !sportsScoreCache[leagueKey].error) return;
    sportsScoreCache[leagueKey] = { loading: true, items: [] };
    if (window.AtelierUI) window.AtelierUI.refreshCurrentView();
    try {
      const ctrl = new AbortController();
      const tid = setTimeout(() => ctrl.abort(), 8500);
      const res = await fetch(cfg.url, { signal: ctrl.signal });
      clearTimeout(tid);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      sportsScoreCache[leagueKey] = { loading: false, items: parseEspnScoreboard(cfg, data), updatedAt: Date.now() };
    } catch {
      sportsScoreCache[leagueKey] = { loading: false, items: [], error: 'Live scoreboard temporarily unavailable.' };
    }
    if (window.AtelierUI) window.AtelierUI.refreshCurrentView();
  }

  function resetSportsScoreCache() {
    Object.keys(sportsScoreCache).forEach((k) => delete sportsScoreCache[k]);
  }

  const SPORTS_FEEDS = {
    Soccer:     { label: '⚽ Soccer',     url: 'https://feeds.bbci.co.uk/sport/football/rss.xml' },
    Basketball: { label: '🏀 Basketball', url: 'https://www.espn.com/espn/rss/nba/news' },
    MMA:        { label: '🥊 MMA',        url: 'https://www.espn.com/espn/rss/mma/news' },
    Esports:    { label: '🎮 Esports',    url: 'https://www.hltv.org/rss/news' },
    Other:      { label: '🌍 All Sports', url: 'https://feeds.bbci.co.uk/sport/rss.xml' }
  };

  const LEARN_SPORTS_DECK = [
    {
      name: 'Formula 1 (Motorsport Strategy)',
      tag: 'High-Speed Chess',
      basics: '20 drivers race ~305 km across circuits worldwide. Cars must use at least two dry tire compounds (Soft = fast but wears out, Medium = balanced, Hard = durable).',
      tactics: 'The real battle is the "undercut" and "overcut"—pitting a lap earlier for fresh tires to jump a rival, managing battery deployment (ERS), and gambling on sudden rain or Safety Cars.',
      watch: 'Watch: Senna (2010) or Rush (2013)'
    },
    {
      name: 'Bouldering (Indoor Climbing)',
      tag: 'Physical Puzzle-Solving',
      basics: 'Short, rope-free climbing walls (up to ~4.5 m) above thick crash pads. Routes are color-coded by difficulty (V0 beginner → V10+ pro) and called "problems."',
      tactics: 'Pure build-crafting for your body: weight shifting, heel hooks, flagging a leg for balance, and "reading beta" (planning your sequence before leaving the mat).',
      watch: 'Watch: Free Solo (2018) or The Dawn Wall (2017)'
    },
    {
      name: 'Badminton (Doubles & Singles Tactics)',
      tag: 'Fastest Racket Sport',
      basics: 'Best of 3 games to 21 points (rally scoring). Shuttlecocks leave the racket at over 400 km/h—faster than any ball sport—yet decelerate sharply in midair.',
      tactics: 'Singles is a marathon of four-corner deception (clear, drop, net-kill); doubles is lightning front-and-back attack vs. side-by-side defense.',
      watch: 'Search: Hendra Setiawan / Kevin Sanjaya highlights'
    },
    {
      name: 'Rugby Union',
      tag: 'Controlled Chaos & Territory',
      basics: '15 vs 15; you can run forward and kick forward, but you may ONLY pass the ball backwards! Touching the ball down past the try line scores 5 pts (+2 conversion kick).',
      tactics: 'A constant trade-off between territory (kicking for field position), breakdown battles ("rucks") over possession, and set-piece chess in scrums and lineouts.',
      watch: 'Watch: Invictus (2009) or All Blacks Haka highlights'
    },
    {
      name: 'Tennis (Mental & Geometry Battle)',
      tag: '1v1 Psychological Duel',
      basics: 'Points go 15 → 30 → 40 → Game (must win by 2 at Deuce), 6 games win a Set, best of 3 or 5 sets. Played on Clay (slow/high bounce), Grass (fast/low), or Hard courts.',
      tactics: 'Every rally is angle geometry and pattern-breaking—targeting backhands, disguising drop shots, and surviving razor-thin momentum swings alone with zero timeout coaching.',
      watch: 'Watch: Challengers (2024) or Borg vs McEnroe'
    },
    {
      name: 'Baseball (Moneyball & Pitching Chess)',
      tag: 'Stats & Micro-Duels',
      basics: '9 innings; offense tries to circle 4 bases before 3 outs. Every single pitch is a mind game between Pitcher (fastball, slider, curveball, changeup) and Batter.',
      tactics: 'The ultimate analytics sport—pitch tunneling (making two pitches look identical for the first 40 feet), defensive shifts, and bullpen matchup management.',
      watch: 'Watch: Moneyball (2011) or Jon Bois "History of the Seattle Mariners"'
    },
    {
      name: 'Sumo Wrestling',
      tag: 'Ancient Ritual & 5-Second Explosions',
      basics: 'Two rikishi clash inside a 4.55 m clay ring (dohyo). First person to step out OR touch the ground with anything other than the soles of their feet loses immediately.',
      tactics: 'Zero weight classes! Tiny nimble wrestlers use throws, sidesteps (henka), and belt grips (mawashi) to topple 200 kg giants in explosive 4-second bouts.',
      watch: 'Search: Hakuho or Enho sumo highlights'
    },
    {
      name: 'Table Tennis (Spin Physics)',
      tag: 'Microsecond Spin Warfare',
      basics: 'Games to 11 points; players alternate 2 serves each. Modern rubber paddles generate insane topspin, backspin, and sidespin that bend the ball sharply through the air.',
      tactics: 'Reading your opponent’s wrist angle at serve contact determines everything—misread heavy underspin by 5 degrees and your return shoots straight into the net.',
      watch: 'Watch: Ping Pong the Animation (anime!)'
    }
  ];

  const sportsFeedCache = {}; // cat -> { loading, items }

  // Tactics Chalkboard local state (draggable tokens + drawn arrows)
  const tacticsUI = {
    field: 'soccer', // 'soccer' | 'basketball' | 'esports'
    formation: '4-3-3',
    tokens: [],
    arrows: [],
    dragIdx: -1
  };

  function getPresetTokens(field, formation) {
    if (field === 'basketball') {
      return [
        { n: 'PG', x: 0.50, y: 0.78, team: 'a' }, { n: 'SG', x: 0.18, y: 0.58, team: 'a' },
        { n: 'SF', x: 0.82, y: 0.58, team: 'a' }, { n: 'PF', x: 0.30, y: 0.32, team: 'a' },
        { n: 'C',  x: 0.68, y: 0.28, team: 'a' },
        { n: '1',  x: 0.50, y: 0.64, team: 'b' }, { n: '2',  x: 0.26, y: 0.50, team: 'b' },
        { n: '3',  x: 0.74, y: 0.50, team: 'b' }, { n: '4',  x: 0.38, y: 0.35, team: 'b' },
        { n: '5',  x: 0.60, y: 0.24, team: 'b' }
      ];
    }
    if (field === 'esports') {
      return [
        { n: 'A1', x: 0.22, y: 0.78, team: 'a' }, { n: 'A2', x: 0.34, y: 0.68, team: 'a' },
        { n: 'MID', x: 0.50, y: 0.52, team: 'a' }, { n: 'B1', x: 0.72, y: 0.72, team: 'a' },
        { n: 'IGL', x: 0.50, y: 0.84, team: 'a' },
        { n: 'E1', x: 0.24, y: 0.24, team: 'b' }, { n: 'E2', x: 0.48, y: 0.28, team: 'b' },
        { n: 'E3', x: 0.76, y: 0.25, team: 'b' }
      ];
    }
    // Soccer formations
    if (formation === '3-5-2') {
      return [
        { n: 'GK', x: 0.50, y: 0.90, team: 'a' },
        { n: 'CB', x: 0.28, y: 0.74, team: 'a' }, { n: 'CB', x: 0.50, y: 0.76, team: 'a' }, { n: 'CB', x: 0.72, y: 0.74, team: 'a' },
        { n: 'WB', x: 0.14, y: 0.50, team: 'a' }, { n: 'CM', x: 0.35, y: 0.54, team: 'a' }, { n: 'DM', x: 0.50, y: 0.60, team: 'a' }, { n: 'CM', x: 0.65, y: 0.54, team: 'a' }, { n: 'WB', x: 0.86, y: 0.50, team: 'a' },
        { n: 'ST', x: 0.38, y: 0.24, team: 'a' }, { n: 'ST', x: 0.62, y: 0.24, team: 'a' }
      ];
    }
    // Default 4-3-3 High Press
    return [
      { n: 'GK', x: 0.50, y: 0.90, team: 'a' },
      { n: 'LB', x: 0.16, y: 0.72, team: 'a' }, { n: 'CB', x: 0.38, y: 0.76, team: 'a' }, { n: 'CB', x: 0.62, y: 0.76, team: 'a' }, { n: 'RB', x: 0.84, y: 0.72, team: 'a' },
      { n: 'CM', x: 0.32, y: 0.50, team: 'a' }, { n: 'DM', x: 0.50, y: 0.58, team: 'a' }, { n: 'CM', x: 0.68, y: 0.50, team: 'a' },
      { n: 'LW', x: 0.20, y: 0.26, team: 'a' }, { n: 'ST', x: 0.50, y: 0.20, team: 'a' }, { n: 'RW', x: 0.80, y: 0.26, team: 'a' }
    ];
  }

  function drawTacticsBoard(canvas) {
    if (!canvas) return;
    if (!tacticsUI.tokens.length) tacticsUI.tokens = getPresetTokens(tacticsUI.field, tacticsUI.formation);
    const w = canvas.width, h = canvas.height;
    const ctx = canvas.getContext('2d');

    if (tacticsUI.field === 'basketball') {
      ctx.fillStyle = '#33251d';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(255, 224, 178, 0.55)';
      ctx.lineWidth = 2;
      ctx.strokeRect(16, 16, w - 32, h - 32);
      // Key / paint & 3-point arc
      ctx.strokeRect(w * 0.35, 16, w * 0.30, h * 0.42);
      ctx.beginPath(); ctx.arc(w * 0.5, 16 + h * 0.42, w * 0.11, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(w * 0.5, 42, w * 0.38, 0.12 * Math.PI, 0.88 * Math.PI); ctx.stroke();
      ctx.beginPath(); ctx.arc(w * 0.5, 40, 9, 0, Math.PI * 2); ctx.stroke();
    } else if (tacticsUI.field === 'esports') {
      ctx.fillStyle = '#181a2a';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(130, 148, 255, 0.35)';
      ctx.lineWidth = 2;
      // 3-lane tactical map sketch (A Site, Mid, B Site)
      ctx.strokeRect(16, 16, w - 32, h - 32);
      ctx.strokeRect(40, 40, 120, 95);
      ctx.strokeRect(w - 160, 40, 120, 95);
      ctx.strokeRect(w / 2 - 55, h / 2 - 40, 110, 80);
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.font = 'bold 13px "Montserrat", sans-serif';
      ctx.fillText('SITE A', 75, 92);
      ctx.fillText('MID', w / 2 - 14, h / 2 + 5);
      ctx.fillText('SITE B', w - 124, 92);
    } else {
      // Soccer pitch
      ctx.fillStyle = '#183828';
      ctx.fillRect(0, 0, w, h);
      // Subtle mowed grass stripes
      ctx.fillStyle = 'rgba(255,255,255,0.035)';
      for (let i = 0; i < 8; i += 2) ctx.fillRect(0, (i * h) / 8, w, h / 8);
      ctx.strokeStyle = 'rgba(235, 255, 240, 0.55)';
      ctx.lineWidth = 2;
      ctx.strokeRect(16, 16, w - 32, h - 32);
      ctx.beginPath(); ctx.moveTo(16, h / 2); ctx.lineTo(w - 16, h / 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(w / 2, h / 2, 42, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeRect(w * 0.28, 16, w * 0.44, 58);
      ctx.strokeRect(w * 0.28, h - 74, w * 0.44, 58);
    }

    // Draw player tokens
    tacticsUI.tokens.forEach((tk) => {
      const px = tk.x * w, py = tk.y * h;
      ctx.beginPath();
      ctx.arc(px, py, 16, 0, Math.PI * 2);
      ctx.fillStyle = tk.team === 'b' ? '#ff6fa5' : '#ff9b4a';
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = '#18141e';
      ctx.stroke();
      ctx.fillStyle = '#18141e';
      ctx.font = 'bold 11px "Montserrat", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(tk.n, px, py + 1);
    });
  }

  const SIM_OPPONENTS = ['Ironport United', 'Crown City', 'Harbor Wolves', 'Northvale Athletic', 'Red Lantern FC', 'Skyline Titans', 'Saltwind Rovers', 'Gilded Eagles'];
  const SIM_DRAMA = [
    'Your 19-year-old academy sub came off the bench and pulled off a stunned last-minute miracle play!',
    'Torrential rain turned the arena chaotic—your high-press underdog tactic completely rattled the favorites.',
    'Controversial late referee call sparked a roaring home-crowd comeback!',
    'Exhaustion caught up in the final ten minutes, but your rookie goalkeeper/anchor earned cult-hero status.',
    'A bizarre tactical experiment (inverted wingbacks / small-ball lineup) worked like pure Moneyball magic!',
    'The traveling fans sang nonstop in the rain; local papers are calling this a Cinderella run.'
  ];

  async function loadSportsFeed(cat, force = false) {
    const cfg = SPORTS_FEEDS[cat];
    if (!cfg) return;
    sportsFeedCache[cat] = { loading: true, items: [] };
    if (window.AtelierUI) window.AtelierUI.refreshCurrentView();
    try {
      let items = [];
      if (window.AtelierDiscoverView?.fetchRssCached) {
        items = await window.AtelierDiscoverView.fetchRssCached(cfg.url, 6, force);
      } else {
        const pubRes = await fetch(`https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(cfg.url)}`);
        const pub = await pubRes.json();
        items = (pub?.items || []).filter((it) => !/reddit\.com/i.test(it.link || '')).slice(0, 6).map((it) => ({
          title: it.title,
          url: it.link,
          snippet: String(it.description || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 170)
        }));
      }
      sportsFeedCache[cat] = { loading: false, items };
    } catch {
      sportsFeedCache[cat] = { loading: false, items: [], error: 'Could not reach sports feed right now.' };
    }
    if (window.AtelierUI) window.AtelierUI.refreshCurrentView();
  }

  const sketchUI = {
    color: '#fff7ec',
    size: 4,
    erasing: false,
    strokes: [] // array of { color, size, pts: [[x,y]...] }
  };

  /* --- Cozy 8-Step Lo-Fi Beat Toy (100% offline Web Audio API) --- */
  const BEAT_PRESETS = {
    lofi:  { bpm: 78, grid: [[1,0,0,0,1,0,1,0], [0,0,1,0,0,0,1,0], [1,1,1,1,1,1,1,1], [1,0,0,0,0,0,1,0]] },
    jazz:  { bpm: 88, grid: [[1,0,0,1,0,0,1,0], [0,0,1,0,0,1,0,0], [1,0,1,1,1,0,1,1], [1,0,0,1,0,0,0,0]] },
    drift: { bpm: 70, grid: [[1,0,0,0,0,0,0,0], [0,0,0,0,1,0,0,0], [0,1,0,1,0,1,0,1], [1,0,1,0,1,0,1,0]] }
  };
  const BEAT_ROWS = [
    { name: '🥁 Kick',  color: '#ff9b4a' },
    { name: '👏 Snare', color: '#ff6fa5' },
    { name: '✨ Hat',   color: '#4ae3a8' },
    { name: '🎹 Chord', color: '#8fa2ff' }
  ];
  const CHORD_VOICINGS = [
    [261.63, 329.63, 392.00, 493.88], // Cmaj7
    [220.00, 261.63, 329.63, 392.00], // Am7
    [174.61, 220.00, 261.63, 329.63], // Fmaj7
    [196.00, 246.94, 293.66, 349.23]  // G7
  ];
  const beatUI = {
    playing: false,
    bpm: 78,
    step: -1,
    bar: 0,
    timer: null,
    ctx: null,
    grid: BEAT_PRESETS.lofi.grid.map((r) => r.slice())
  };

  function getBeatCtx() {
    if (!beatUI.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) beatUI.ctx = new AC();
    }
    if (beatUI.ctx && beatUI.ctx.state === 'suspended') beatUI.ctx.resume();
    return beatUI.ctx;
  }

  function playBeatStep(stepIdx) {
    const ctx = getBeatCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Kick
    if (beatUI.grid[0][stepIdx]) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(140, now);
      o.frequency.exponentialRampToValueAtTime(42, now + 0.13);
      g.gain.setValueAtTime(0.36, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
      o.connect(g); g.connect(ctx.destination);
      o.start(now); o.stop(now + 0.18);
    }
    // Snare
    if (beatUI.grid[1][stepIdx]) {
      const buf = ctx.createBuffer(1, ctx.sampleRate * 0.12, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
      const n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      n.buffer = buf; f.type = 'bandpass'; f.frequency.value = 1450;
      g.gain.setValueAtTime(0.22, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      n.connect(f); f.connect(g); g.connect(ctx.destination);
      n.start(now);
    }
    // Hi-Hat
    if (beatUI.grid[2][stepIdx]) {
      const buf = ctx.createBuffer(1, ctx.sampleRate * 0.045, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
      const n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      n.buffer = buf; f.type = 'highpass'; f.frequency.value = 6500;
      g.gain.setValueAtTime(0.11, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
      n.connect(f); f.connect(g); g.connect(ctx.destination);
      n.start(now);
    }
    // Warm Lo-Fi Electric Piano Chord
    if (beatUI.grid[3][stepIdx]) {
      const chord = CHORD_VOICINGS[beatUI.bar % CHORD_VOICINGS.length];
      chord.forEach((freq) => {
        const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
        o.type = 'triangle';
        o.frequency.setValueAtTime(freq, now);
        f.type = 'lowpass'; f.frequency.value = 950;
        g.gain.setValueAtTime(0.055, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
        o.connect(f); f.connect(g); g.connect(ctx.destination);
        o.start(now); o.stop(now + 0.56);
      });
    }
  }

  function highlightBeatCol(stepIdx) {
    document.querySelectorAll('.beat-pad').forEach((el) => {
      el.classList.toggle('is-playhead', Number(el.dataset.beatCol) === stepIdx);
    });
  }

  function startBeatLoop() {
    stopBeatLoop();
    beatUI.playing = true;
    const ms = Math.round((60 / beatUI.bpm / 2) * 1000);
    const tick = () => {
      beatUI.step = (beatUI.step + 1) % 8;
      if (beatUI.step === 0) beatUI.bar += 1;
      playBeatStep(beatUI.step);
      highlightBeatCol(beatUI.step);
    };
    tick();
    beatUI.timer = setInterval(tick, ms);
  }

  function stopBeatLoop() {
    beatUI.playing = false;
    if (beatUI.timer) { clearInterval(beatUI.timer); beatUI.timer = null; }
    beatUI.step = -1;
    highlightBeatCol(-1);
  }

  function redrawSketchCanvas(canvas) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#14101b';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    // Subtle chalkboard dot grid
    ctx.fillStyle = 'rgba(255, 240, 220, 0.08)';
    for (let y = 18; y < canvas.height; y += 22) {
      for (let x = 18; x < canvas.width; x += 22) {
        ctx.fillRect(x, y, 1.5, 1.5);
      }
    }
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    sketchUI.strokes.forEach((st) => {
      if (!st.pts.length) return;
      ctx.strokeStyle = st.color;
      ctx.lineWidth = st.size;
      ctx.beginPath();
      ctx.moveTo(st.pts[0][0], st.pts[0][1]);
      for (let i = 1; i < st.pts.length; i++) ctx.lineTo(st.pts[i][0], st.pts[i][1]);
      ctx.stroke();
    });
  }

  /* -------------------------------------------------------
     3. CREATIVE STUDIO (CRAFT + CHALK SKETCHPAD)
     ------------------------------------------------------- */
  function renderStudio(container) {
    const st = S.getState();
    const mediums = ['All', 'Writing', 'Music', 'Art', 'Photography', 'Video'];
    const filteredProjects = st.projects.filter(
      (p) => filters.studioMedium === 'All' || p.medium === filters.studioMedium
    );
    const sketches = st.sketches || [];
    const CHALK_COLORS = [
      { hex: '#fff7ec', name: 'Cream Chalk' },
      { hex: '#ff9b4a', name: 'Tangerine' },
      { hex: '#ff6fa5', name: 'Berry Pink' },
      { hex: '#4ae3a8', name: 'Mint' },
      { hex: '#8fa2ff', name: 'Periwinkle' },
      { hex: '#ffd166', name: 'Warm Gold' },
      { hex: '#49e0d4', name: 'Teal' }
    ];

    const projectCards = filteredProjects.map((p) => `
      <div class="item-card">
        <div class="item-top">
          <div>
            <span class="pill pill-craft">${esc(p.medium)}</span>
            <span class="pill" style="margin-left:4px;">${esc(p.status)}</span>
          </div>
          <button class="btn btn-ghost btn-xs text-danger" data-del-proj="${p.id}" title="Delete project">✕</button>
        </div>
        <h3 class="item-title">${esc(p.title)}</h3>
        <p class="item-note">${esc(p.notes || 'No project notes yet.')}</p>
        <div>
          <div style="display:flex;justify-content:space-between;font-size:11.5px;margin-bottom:4px;">
            <span class="text-muted">Progress</span>
            <span class="mono">${p.progress}% · ${p.sessions} sessions</span>
          </div>
          <input type="range" min="0" max="100" step="5" value="${p.progress}" data-prog-proj="${p.id}" style="width:100%;" />
        </div>
        <div class="item-footer">
          <select class="select" data-status-proj="${p.id}" style="width:130px;padding:4px 8px;font-size:12px;">
            ${['Idea', 'In Progress', 'Polishing', 'Shipped'].map((opt) => `<option ${p.status === opt ? 'selected' : ''}>${opt}</option>`).join('')}
          </select>
          <button class="btn btn-primary btn-xs" data-log-session="${p.id}">+ Log Session</button>
        </div>
      </div>
    `).join('') || '<div class="empty-state">No projects in this medium yet. Start one below!</div>';

    const sparksList = st.sparks.map((sp) => `
      <div class="log-row">
        <div class="log-left">
          <div style="font-weight:600;">${esc(sp.text)}</div>
          <div class="text-muted" style="font-size:11.5px;">
            <span class="pill pill-craft" style="padding:1px 7px;">${esc(sp.medium)}</span>
            <span style="margin-left:6px;">Source: ${esc(sp.source || 'Original')} · ${esc(sp.date)}</span>
          </div>
        </div>
        <button class="btn btn-ghost btn-xs text-danger" data-del-spark="${sp.id}">✕</button>
      </div>
    `).join('') || '<div class="empty-state">No creative sparks captured yet.</div>';

    const tool = filters.studioTool || 'projects';
    const studioSwitcherHTML = `
      <div class="filter-bar" style="justify-content:space-between;">
        <div class="filter-bar">
          <button type="button" class="filter-chip ${tool === 'projects' ? 'active' : ''}" data-studio-tool="projects">✦ Projects &amp; Sparks (${st.projects.length})</button>
          <button type="button" class="filter-chip ${tool === 'sketch' ? 'active' : ''}" data-studio-tool="sketch">🖌️ Sketchpad${sketches.length ? ` (${sketches.length})` : ''}</button>
          <button type="button" class="filter-chip ${tool === 'beat' ? 'active' : ''}" data-studio-tool="beat">🎛️ Beat Toy${beatUI.playing ? ' ●' : ''}</button>
        </div>
        <button type="button" class="btn btn-xs" id="studio-compile-zine">📘 Compile Zine</button>
      </div>
    `;

    container.innerHTML = `
      ${studioSwitcherHTML}

      ${tool === 'projects' ? `
        <section class="card">
          <div class="card-header" style="flex-wrap:wrap;">
            <h2 class="card-title">Creative Projects</h2>
            <div class="filter-bar">
              ${mediums.map((m) => `<button class="filter-chip ${filters.studioMedium === m ? 'active' : ''}" data-medium-filter="${m}">${m}</button>`).join('')}
              <button type="button" class="btn btn-xs" id="btn-export-studio-md" title="Export all Projects &amp; Sparks as Markdown (.md)">⬇ .md</button>
              <button type="button" class="btn btn-primary btn-xs" id="btn-toggle-add-proj">${filters.showAddProject ? '✕ Close' : '+ New Project'}</button>
            </div>
          </div>
          ${filters.showAddProject ? `
            <form id="form-add-project" class="oracle-answer-box stack" style="gap:10px;margin-bottom:14px;border-color:var(--craft);">
              <div class="form-grid">
                <div class="field-group" style="grid-column:span 2;">
                  <label class="field-label">Project Title</label>
                  <input class="input" name="title" placeholder="e.g., Midnight Rain Short Film / 5-Track Beat Tape" required autofocus />
                </div>
                <div class="field-group">
                  <label class="field-label">Medium</label>
                  <select class="select" name="medium">${mediums.slice(1).map((m) => `<option>${m}</option>`).join('')}</select>
                </div>
                <div class="field-group">
                  <label class="field-label">Status</label>
                  <select class="select" name="status">
                    <option>Idea</option>
                    <option selected>In Progress</option>
                    <option>Polishing</option>
                    <option>Shipped</option>
                  </select>
                </div>
              </div>
              <div class="field-group">
                <label class="field-label">Concept / Notes</label>
                <textarea class="textarea" name="notes" rows="2" placeholder="Mood, references, next milestone..."></textarea>
              </div>
              <div style="display:flex;justify-content:flex-end;gap:6px;">
                <button type="button" class="btn btn-ghost btn-xs" id="btn-cancel-add-proj">Cancel</button>
                <button class="btn btn-primary btn-xs" type="submit">+ Create Project</button>
              </div>
            </form>
          ` : ''}
          <div class="grid-2">${projectCards}</div>
        </section>

        <section class="card">
          <div class="card-header" style="flex-wrap:wrap;">
            <div style="display:flex;gap:8px;align-items:center;">
              <h2 class="card-title">Idea Scratchpad &amp; Sparks</h2>
              <span class="pill pill-craft">${st.sparks.length}</span>
            </div>
            <button type="button" class="btn btn-xs" id="btn-toggle-add-spark">${filters.showAddSpark ? '✕ Close' : '+ Add Spark'}</button>
          </div>
          ${filters.showAddSpark ? `
            <form id="form-add-spark" class="stack" style="gap:8px;margin-bottom:14px;">
              <textarea class="textarea" name="text" rows="2" placeholder="Capture a lyric, photo idea, plot hook, or design inspiration..." required autofocus></textarea>
              <div class="inline-form">
                <select class="select" name="medium" style="width:130px;">
                  ${mediums.slice(1).map((m) => `<option>${m}</option>`).join('')}
                </select>
                <input class="input" name="source" placeholder="Inspired by (e.g., Photo-walk, Book, Anime)" style="flex:1;" />
                <button class="btn btn-primary btn-sm" type="submit">Save Spark</button>
              </div>
            </form>
          ` : ''}
          <div class="stack" style="gap:8px;max-height:360px;overflow-y:auto;">${sparksList}</div>
        </section>
      ` : ''}

      ${tool === 'sketch' ? `
        <section class="card" style="border-color:var(--culture);">
          <div class="card-header" style="flex-wrap:wrap;">
            <h2 class="card-title">🖌️ Cozy Chalk &amp; Ink Sketchpad</h2>
            <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
              <button type="button" class="btn btn-xs" id="sk-undo">↩ Undo</button>
              <button type="button" class="btn btn-ghost btn-xs text-danger" id="sk-clear">Clear</button>
              <button type="button" class="btn btn-xs" id="sk-png">⬇ PNG</button>
              <button type="button" class="btn btn-primary btn-xs" id="sk-save">💾 Save to Gallery</button>
            </div>
          </div>
          <div class="filter-bar" style="margin-bottom:10px;">
            ${CHALK_COLORS.map((c) => `
              <button type="button" class="swatch-btn ${!sketchUI.erasing && sketchUI.color === c.hex ? 'active' : ''}" data-sk-color="${c.hex}" title="${c.name}" style="background:${c.hex};"></button>
            `).join('')}
            <button type="button" class="filter-chip ${sketchUI.erasing ? 'active' : ''}" id="sk-eraser" style="padding:3px 10px;">Eraser</button>
            <span class="text-muted" style="margin:0 4px;">|</span>
            ${[[2, 'Fine'], [5, 'Marker'], [11, 'Chalk']].map(([sz, lbl]) => `
              <button type="button" class="filter-chip ${sketchUI.size === sz ? 'active' : ''}" data-sk-size="${sz}" style="padding:3px 10px;">${lbl}</button>
            `).join('')}
          </div>
          <div class="map-canvas-wrap" style="border-color:var(--culture);">
            <canvas id="studio-sketch-canvas" width="760" height="340" class="sketch-canvas"></canvas>
          </div>
          ${sketches.length ? `
            <div style="margin-top:14px;">
              <div class="field-label" style="margin-bottom:8px;">Saved Sketches (${sketches.length})</div>
              <div class="grid-2">
                ${sketches.map((sk) => `
                  <div class="item-card" style="padding:10px;gap:6px;transform:none;">
                    <img src="${esc(sk.dataUrl)}" alt="${esc(sk.title)}" class="zine-photo" style="height:130px;" />
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                      <span class="text-muted" style="font-size:11.5px;">${esc(sk.title)} · ${esc(sk.date)}</span>
                      <button class="btn btn-ghost btn-xs text-danger" data-del-sketch="${sk.id}">✕</button>
                    </div>
                  </div>
                `).join('')}
              </div>
            </div>
          ` : ''}
        </section>
      ` : ''}

      ${tool === 'beat' ? `
        <section class="card" style="border-color:var(--mind);">
          <div class="card-header" style="flex-wrap:wrap;">
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
              <h2 class="card-title">🎛️ Cozy Lo-Fi Beat Toy</h2>
              <span class="pill pill-mind">${beatUI.bpm} BPM</span>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
              <button type="button" class="btn btn-primary btn-xs" id="beat-toggle">${beatUI.playing ? '⏹ Stop' : '▶ Play Loop'}</button>
              <button type="button" class="btn btn-ghost btn-xs" data-beat-preset="lofi">🌧️ Lo-Fi</button>
              <button type="button" class="btn btn-ghost btn-xs" data-beat-preset="jazz">🎷 Boom-Bap</button>
              <button type="button" class="btn btn-ghost btn-xs" data-beat-preset="drift">🌙 Drift</button>
              <button type="button" class="btn btn-ghost btn-xs text-danger" id="beat-clear">Clear</button>
            </div>
          </div>
          <div class="beat-grid">
            ${BEAT_ROWS.map((row, rIdx) => `
              <div class="beat-row">
                <span class="beat-label">${row.name}</span>
                <div class="beat-steps">
                  ${beatUI.grid[rIdx].map((on, cIdx) => `
                    <button type="button" class="beat-pad ${on ? 'is-on' : ''} ${beatUI.step === cIdx ? 'is-playhead' : ''}" data-beat-row="${rIdx}" data-beat-col="${cIdx}" style="--pad-color:${row.color};" aria-label="${row.name} step ${cIdx + 1}"></button>
                  `).join('')}
                </div>
              </div>
            `).join('')}
          </div>
          <div style="display:flex;align-items:center;gap:10px;margin-top:10px;flex-wrap:wrap;">
            <span class="text-muted" style="font-size:12px;">Tempo:</span>
            <input type="range" id="beat-bpm" min="60" max="124" step="2" value="${beatUI.bpm}" style="width:150px;" />
            <span class="text-muted" style="font-size:11.5px;">Tap pads to build a chill beat while sketching or writing (100% offline).</span>
          </div>
        </section>
      ` : ''}
    `;

    container.querySelectorAll('[data-studio-tool]').forEach((b) => {
      b.addEventListener('click', () => {
        filters.studioTool = b.dataset.studioTool;
        S.saveNavPref('studioTool', filters.studioTool);
        renderStudio(container);
      });
    });

    const compBtn = container.querySelector('#studio-compile-zine');
    if (compBtn) compBtn.addEventListener('click', () => window.AtelierZine?.openPrintableZine());

    container.querySelector('#btn-toggle-add-proj')?.addEventListener('click', () => {
      filters.showAddProject = !filters.showAddProject;
      renderStudio(container);
    });
    container.querySelector('#btn-export-studio-md')?.addEventListener('click', () => {
      const sNow = S.getState();
      const lines = [
        `# ${sNow.studioName || 'My Atelier'} — Creative Studio`,
        `Exported: ${S.prettyDate()}`,
        '',
        `## Projects (${(sNow.projects || []).length})`,
        ...(sNow.projects || []).map((p) => `- **${p.title}** (${p.medium || 'General'} · ${p.status || 'Idea'})${p.notes ? `\n  > ${p.notes}` : ''}`),
        '',
        `## Idea Sparks & Writing Notes (${(sNow.sparks || []).length})`,
        ...(sNow.sparks || []).map((sp) => `- **[${sp.medium || 'Note'}]** ${sp.date ? `(${sp.date}) ` : ''}${sp.text}${sp.source ? ` — _${sp.source}_` : ''}`)
      ];
      S.downloadMarkdown?.(`creative-studio-${S.todayISO()}.md`, lines.join('\n'));
      window.AtelierUI?.toast('Exported Creative Studio as Markdown (.md) ⬇');
    });
    container.querySelector('#btn-cancel-add-proj')?.addEventListener('click', () => {
      filters.showAddProject = false;
      renderStudio(container);
    });
    container.querySelector('#btn-toggle-add-spark')?.addEventListener('click', () => {
      filters.showAddSpark = !filters.showAddSpark;
      renderStudio(container);
    });

    container.querySelectorAll('[data-medium-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        filters.studioMedium = btn.dataset.mediumFilter;
        renderStudio(container);
      });
    });

    container.querySelectorAll('[data-prog-proj]').forEach((rng) => {
      rng.addEventListener('change', () => {
        const id = rng.dataset.progProj;
        S.mutate((s) => {
          const p = s.projects.find((x) => x.id === id);
          if (p) p.progress = Number(rng.value);
        });
      });
    });

    container.querySelectorAll('[data-status-proj]').forEach((sel) => {
      sel.addEventListener('change', () => {
        const id = sel.dataset.statusProj;
        S.mutate((s) => {
          const p = s.projects.find((x) => x.id === id);
          if (!p) return;
          p.status = sel.value;
          if (p.status === 'Shipped') {
            p.progress = 100;
            window.AtelierUI.toast(`Shipped "${p.title}"! 🎉`);
          }
        });
      });
    });

    container.querySelectorAll('[data-log-session]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.logSession;
        S.mutate((s) => {
          const p = s.projects.find((x) => x.id === id);
          if (!p) return;
          p.sessions += 1;
          p.progress = Math.min(100, p.progress + 10);
        });
        window.AtelierUI.toast('Creative session logged! ✨');
      });
    });

    container.querySelectorAll('[data-del-proj]').forEach((btn) => {
      btn.addEventListener('click', () => {
        S.mutate((s) => { s.projects = s.projects.filter((x) => x.id !== btn.dataset.delProj); });
      });
    });

    container.querySelectorAll('[data-del-spark]').forEach((btn) => {
      btn.addEventListener('click', () => {
        S.mutate((s) => { s.sparks = s.sparks.filter((x) => x.id !== btn.dataset.delSpark); });
      });
    });

    container.querySelector('#form-add-project')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      filters.showAddProject = false;
      S.mutate((s) => {
        s.projects.unshift({
          id: S.uid('prj'),
          title: fd.get('title').trim(),
          medium: fd.get('medium'),
          status: fd.get('status'),
          progress: 5,
          sessions: 0,
          notes: fd.get('notes').trim()
        });
      });
      window.AtelierUI.toast('New project created!');
    });

    container.querySelector('#form-add-spark')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      filters.showAddSpark = false;
      S.mutate((s) => {
        s.sparks.unshift({
          id: S.uid('spk'),
          text: fd.get('text').trim(),
          medium: fd.get('medium'),
          source: fd.get('source').trim() || 'Scratchpad',
          date: S.todayISO()
        });
      });
      window.AtelierUI.toast('Creative spark saved! ✨');
    });

    // Wire Chalk & Ink Sketchpad
    const skCanvas = container.querySelector('#studio-sketch-canvas');
    if (skCanvas) {
      redrawSketchCanvas(skCanvas);
      let drawing = false;
      const getPos = (e) => {
        const rect = skCanvas.getBoundingClientRect();
        return [
          ((e.clientX - rect.left) / rect.width) * skCanvas.width,
          ((e.clientY - rect.top) / rect.height) * skCanvas.height
        ];
      };
      skCanvas.addEventListener('pointerdown', (e) => {
        skCanvas.setPointerCapture(e.pointerId);
        drawing = true;
        sketchUI.strokes.push({
          color: sketchUI.erasing ? '#14101b' : sketchUI.color,
          size: sketchUI.erasing ? sketchUI.size * 2.4 : sketchUI.size,
          pts: [getPos(e)]
        });
        redrawSketchCanvas(skCanvas);
      });
      skCanvas.addEventListener('pointermove', (e) => {
        if (!drawing) return;
        const cur = sketchUI.strokes[sketchUI.strokes.length - 1];
        if (cur) { cur.pts.push(getPos(e)); redrawSketchCanvas(skCanvas); }
      });
      const stopDraw = () => { drawing = false; };
      skCanvas.addEventListener('pointerup', stopDraw);
      skCanvas.addEventListener('pointercancel', stopDraw);

      container.querySelectorAll('[data-sk-color]').forEach((b) => {
        b.addEventListener('click', () => { sketchUI.color = b.dataset.skColor; sketchUI.erasing = false; renderStudio(container); });
      });
      container.querySelector('#sk-eraser').addEventListener('click', () => { sketchUI.erasing = !sketchUI.erasing; renderStudio(container); });
      container.querySelectorAll('[data-sk-size]').forEach((b) => {
        b.addEventListener('click', () => { sketchUI.size = Number(b.dataset.skSize); renderStudio(container); });
      });
      container.querySelector('#sk-undo').addEventListener('click', () => { sketchUI.strokes.pop(); redrawSketchCanvas(skCanvas); });
      container.querySelector('#sk-clear').addEventListener('click', () => { sketchUI.strokes = []; redrawSketchCanvas(skCanvas); });
      container.querySelector('#sk-png').addEventListener('click', () => {
        const a = document.createElement('a');
        a.download = `atelier-sketch-${S.todayISO()}.png`;
        a.href = skCanvas.toDataURL('image/png');
        a.click();
        window.AtelierUI.toast('Sketch PNG downloaded!');
      });
      container.querySelector('#sk-save').addEventListener('click', () => {
        if (!sketchUI.strokes.length) { window.AtelierUI.toast('Doodle something first!'); return; }
        const dataUrl = skCanvas.toDataURL('image/jpeg', 0.8);
        const title = prompt('Sketch title (optional):', `Doodle #${(st.sketches || []).length + 1}`) || 'Quick Doodle';
        S.mutate((s) => {
          if (!s.sketches) s.sketches = [];
          s.sketches.unshift({ id: S.uid('sk'), title: title.trim() || 'Quick Doodle', dataUrl, date: S.prettyDate() });
        });
        window.AtelierUI.toast('Sketch saved to Creative Studio gallery!');
      });
      container.querySelectorAll('[data-del-sketch]').forEach((b) => {
        b.addEventListener('click', () => S.mutate((s) => { s.sketches = (s.sketches || []).filter((x) => x.id !== b.dataset.delSketch); }));
      });
    }

    // Wire Cozy Lo-Fi Beat Toy
    const beatToggle = container.querySelector('#beat-toggle');
    if (beatToggle) {
      beatToggle.addEventListener('click', () => {
        if (beatUI.playing) stopBeatLoop(); else startBeatLoop();
        beatToggle.textContent = beatUI.playing ? '⏹ Stop' : '▶ Play Loop';
      });
    }
    container.querySelectorAll('.beat-pad').forEach((pad) => {
      pad.addEventListener('click', () => {
        const r = Number(pad.dataset.beatRow), c = Number(pad.dataset.beatCol);
        beatUI.grid[r][c] = beatUI.grid[r][c] ? 0 : 1;
        pad.classList.toggle('is-on', !!beatUI.grid[r][c]);
        if (beatUI.grid[r][c] && !beatUI.playing) playBeatStep(c);
      });
    });
    container.querySelectorAll('[data-beat-preset]').forEach((b) => {
      b.addEventListener('click', () => {
        const p = BEAT_PRESETS[b.dataset.beatPreset];
        if (!p) return;
        beatUI.bpm = p.bpm;
        beatUI.grid = p.grid.map((r) => r.slice());
        if (beatUI.playing) startBeatLoop();
        renderStudio(container);
      });
    });
    const beatClear = container.querySelector('#beat-clear');
    if (beatClear) {
      beatClear.addEventListener('click', () => {
        beatUI.grid = BEAT_ROWS.map(() => [0,0,0,0,0,0,0,0]);
        renderStudio(container);
      });
    }
    const beatBpm = container.querySelector('#beat-bpm');
    if (beatBpm) {
      beatBpm.addEventListener('change', () => {
        beatUI.bpm = Number(beatBpm.value);
        if (beatUI.playing) startBeatLoop();
        renderStudio(container);
      });
    }
  }

  /* -------------------------------------------------------
     4. SPORTS HUB (NEWS, TEAMS, TACTICS & LEARN)
     ------------------------------------------------------- */
  function renderBody(container) {
    const st = S.getState();
    if (!st.sports) st.sports = { following: [], matchLog: [] };
    if (!st.sports.clubSim) st.sports.clubSim = { name: 'Brinehaven Athletic', sport: 'Soccer', season: 1, matchday: 0, w: 0, d: 0, l: 0, events: [] };
    if (!['sports', 'tactics', 'learn'].includes(filters.bodyTab)) filters.bodyTab = 'sports';
    const sp = st.sports;
    const sim = sp.clubSim;

    const bodyTabsHTML = `
      <div class="home-tabs">
        <button class="home-tab ${filters.bodyTab === 'sports' ? 'active' : ''}" data-body-tab="sports">🏆 Sports News</button>
        <button class="home-tab ${filters.bodyTab === 'tactics' ? 'active' : ''}" data-body-tab="tactics">📋 Tactics &amp; Sim</button>
        <button class="home-tab ${filters.bodyTab === 'learn' ? 'active' : ''}" data-body-tab="learn">🎓 Learn a Sport</button>
      </div>
    `;

    /* --- TAB A: LIVE SCORES, SPORTS NEWS, TEAMS FOLLOWED & MATCHDAY LOG --- */
    if (filters.bodyTab === 'sports') {
      const cat = filters.sportFeedCat;
      if (!sportsFeedCache[cat]) loadSportsFeed(cat);
      const feedSlot = sportsFeedCache[cat] || { loading: true, items: [] };

      const lg = SCOREBOARD_LEAGUES[filters.scoreLeague] ? filters.scoreLeague : 'epl';
      if (!sportsScoreCache[lg]) loadScoreboard(lg);
      const scoreSlot = sportsScoreCache[lg] || { loading: true, items: [] };

      const followedTerms = (sp.following || [])
        .map((f) => String(f.name || '').trim().toLowerCase())
        .filter((s) => s.length >= 3);
      const matchesFollowed = (hay) => followedTerms.some((term) => hay.includes(term));

      let scoresHTML = '';
      if (scoreSlot.loading) {
        scoresHTML = '<div class="empty-state">Loading live scores &amp; fixtures…</div>';
      } else if (!scoreSlot.items?.length) {
        scoresHTML = `<div class="empty-state">${esc(scoreSlot.error || 'No matches scheduled in this window right now.')}</div>`;
      } else if (SCOREBOARD_LEAGUES[lg].kind === 'mma') {
        scoresHTML = scoreSlot.items.map((ev) => `
          <div style="margin-bottom:10px;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
              <strong style="font-size:15px;">🥊 ${esc(ev.eventName)}</strong>
              <span class="text-muted" style="font-size:12px;">${esc(ev.eventDate)}</span>
            </div>
            <div class="grid-2" style="gap:10px;">
              ${ev.bouts.map((b, bi) => {
                const isFav = matchesFollowed(b.searchText);
                return `
                  <div class="score-row ${isFav ? 'is-followed' : ''} ${b.state === 'in' ? 'is-live' : ''}">
                    <div class="score-row-top">
                      <span class="pill ${b.isMain ? 'pill-craft' : 'pill-culture'}" style="font-size:10.5px;">${b.isMain ? 'Main Event' : esc(b.weight)}</span>
                      <div style="display:flex;gap:5px;align-items:center;">
                        ${isFav ? '<span class="pill pill-body" style="font-size:10px;">★ Following</span>' : ''}
                        <span class="text-muted" style="font-size:11.5px;">${esc(b.detail)}</span>
                      </div>
                    </div>
                    <div class="score-teams-mma">
                      <span class="${b.f1Win ? 'score-winner' : ''}">${esc(b.f1)}${b.f1Win ? ' ✓' : ''}</span>
                      <span class="text-muted" style="font-size:11px;font-weight:700;">vs</span>
                      <span class="${b.f2Win ? 'score-winner' : ''}">${esc(b.f2)}${b.f2Win ? ' ✓' : ''}</span>
                    </div>
                    <div style="display:flex;justify-content:flex-end;margin-top:4px;">
                      <button type="button" class="btn btn-ghost btn-xs" data-score-discuss="${esc(`${b.f1} vs ${b.f2} (${ev.eventName})`)}">💬 Break Down</button>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        `).join('');
      } else if (SCOREBOARD_LEAGUES[lg].kind === 'f1') {
        scoresHTML = scoreSlot.items.map((ev) => `
          <div class="score-row ${ev.state === 'in' ? 'is-live' : ''}">
            <div class="score-row-top" style="margin-bottom:8px;">
              <div>
                <strong style="font-size:15.5px;">🏎️ ${esc(ev.eventName)}</strong>
                <span class="pill pill-craft" style="margin-left:6px;font-size:10.5px;">${esc(ev.session)}</span>
              </div>
              <span class="text-muted" style="font-size:12px;">${esc(ev.detail)}</span>
            </div>
            <div class="grid-2" style="gap:6px 18px;">
              ${ev.drivers.map((d) => {
                const isFav = matchesFollowed(d.name.toLowerCase());
                return `
                  <div style="display:flex;justify-content:space-between;align-items:center;padding:5px 0;border-bottom:1px solid var(--border);font-size:13px;">
                    <span><strong class="mono" style="color:var(--craft);margin-right:8px;">P${d.pos}</strong><span class="${d.pos === 1 && ev.state === 'post' ? 'score-winner' : ''}">${esc(d.name)}</span></span>
                    ${isFav ? '<span class="pill pill-body" style="font-size:10px;">★</span>' : ''}
                  </div>
                `;
              }).join('')}
            </div>
            <div style="display:flex;justify-content:flex-end;margin-top:8px;">
              <button type="button" class="btn btn-ghost btn-xs" data-score-discuss="${esc(ev.eventName + ' F1 race strategy and result')}">💬 Discuss Strategy</button>
            </div>
          </div>
        `).join('');
      } else {
        const stateOrder = { in: 0, pre: 1, post: 2 };
        const sortedMatches = scoreSlot.items
          .map((m) => Object.assign({}, m, { isFav: matchesFollowed(m.searchText) }))
          .sort((a, b) => (Number(b.isFav) - Number(a.isFav)) || ((stateOrder[a.state] ?? 2) - (stateOrder[b.state] ?? 2)));

        scoresHTML = `
          <div class="grid-2" style="gap:10px;">
            ${sortedMatches.map((m) => `
              <div class="score-row ${m.isFav ? 'is-followed' : ''} ${m.state === 'in' ? 'is-live' : ''}">
                <div class="score-row-top">
                  <span class="text-muted" style="font-size:11.5px;font-weight:700;${m.state === 'in' ? 'color:var(--danger);' : ''}">${esc(m.detail)}</span>
                  <div style="display:flex;gap:5px;align-items:center;">
                    ${m.isFav ? '<span class="pill pill-body" style="font-size:10px;">★ Following</span>' : ''}
                    <button type="button" class="btn btn-ghost btn-xs" data-score-discuss="${esc(`${m.homeName} vs ${m.awayName} (${SCOREBOARD_LEAGUES[lg].label.replace(/^[^\w]+/, '').trim()} · ${m.detail})`)}">💬</button>
                  </div>
                </div>
                <div class="score-line ${m.homeWin ? 'score-winner' : ''}">
                  <span>${esc(m.homeName)}</span>
                  <span class="mono score-num">${esc(m.homeScore)}</span>
                </div>
                <div class="score-line ${m.awayWin ? 'score-winner' : ''}">
                  <span>${esc(m.awayName)}</span>
                  <span class="mono score-num">${esc(m.awayScore)}</span>
                </div>
              </div>
            `).join('')}
          </div>
        `;
      }

      const feedHTML = feedSlot.loading
        ? '<div class="empty-state">Loading live headlines…</div>'
        : (feedSlot.items?.length
            ? feedSlot.items.map((it, idx) => `
                <div class="news-mini-row">
                  <a class="ext-link" href="${esc(it.url)}" target="_blank" rel="noopener noreferrer" style="font-size:14px;">${esc(it.title)} ↗</a>
                  ${it.snippet ? `<p class="item-note" style="font-size:12px;">${esc(it.snippet)}</p>` : ''}
                  <div style="display:flex;gap:6px;margin-top:4px;flex-wrap:wrap;">
                    <button type="button" class="btn btn-xs" data-sp-read="${idx}">📖 Read Here</button>
                    <button type="button" class="btn btn-ghost btn-xs" data-sp-discuss="${idx}">💬 Discuss Tactics</button>
                  </div>
                </div>
              `).join('')
            : `<div class="empty-state">${esc(feedSlot.error || 'No headlines loaded.')}</div>`);

      container.innerHTML = `
        ${bodyTabsHTML}

        <section class="card" style="border-color:var(--craft);">
          <div class="card-header" style="flex-wrap:wrap;">
            <h2 class="card-title">🏟️ Live Scores &amp; Fixtures</h2>
            <div class="filter-bar">
              ${Object.entries(SCOREBOARD_LEAGUES).map(([k, v]) => `
                <button type="button" class="filter-chip ${lg === k ? 'active' : ''}" data-score-lg="${k}">${v.label}</button>
              `).join('')}
              <button type="button" class="btn btn-ghost btn-xs" id="btn-score-refresh" title="Refresh live scores">↻</button>
            </div>
          </div>
          ${scoresHTML}
        </section>

        <section class="card" style="border-color:var(--body);">
          <div class="card-header" style="flex-wrap:wrap;">
            <h2 class="card-title">🏆 Live Sports Headlines</h2>
            <div class="filter-bar">
              ${Object.entries(SPORTS_FEEDS).map(([k, v]) => `
                <button type="button" class="filter-chip ${cat === k ? 'active' : ''}" data-sp-cat="${k}">${v.label}</button>
              `).join('')}
              <button type="button" class="btn btn-ghost btn-xs" id="btn-sp-refresh">↻</button>
            </div>
          </div>
          <div class="grid-2" style="gap:10px;">${feedHTML}</div>
        </section>

        <details class="atelier-drawer-card" id="sports-tracker-drawer" ${filters.sportsTrackerOpen ? 'open' : ''}>
          <summary>
            <span>⭐ My Teams &amp; Matchday Notes</span>
            <span class="drawer-meta">${(sp.following || []).length} followed · ${(sp.matchLog || []).length} notes</span>
          </summary>
          <div class="drawer-card-body">
            <section class="grid-2">
              <div class="stack" style="gap:10px;">
                <div class="field-label">⭐ Teams, Fighters &amp; Players</div>
                <div class="stack" style="gap:8px;">
                  ${(sp.following || []).map((f) => `
                    <div class="log-row" style="padding:8px 11px;">
                      <div style="display:flex;gap:7px;align-items:center;flex-wrap:wrap;">
                        <span class="pill pill-craft">${esc(f.sport)}</span>
                        <strong>${esc(f.name)}</strong>
                      </div>
                      <div style="display:flex;gap:5px;">
                        <button class="btn btn-xs" data-sp-search="${esc(f.name + ' ' + f.sport + ' news')}">🔍 Latest</button>
                        <button class="btn btn-ghost btn-xs text-danger" data-del-follow="${f.id}">✕</button>
                      </div>
                    </div>
                  `).join('') || '<div class="text-muted" style="font-size:12.5px;">Pin your favorite soccer club, NBA team, UFC fighter, or esports roster!</div>'}
                </div>
                <form id="form-add-follow" class="inline-form">
                  <select class="select" name="sport" style="width:125px;">
                    <option>Soccer</option><option>Basketball</option><option>MMA</option><option>Esports</option><option>F1</option><option>Badminton</option><option>Other</option>
                  </select>
                  <input class="input" name="name" placeholder="Team / Fighter / Player..." style="flex:1;" required />
                  <button class="btn btn-primary btn-xs" type="submit">+ Follow</button>
                </form>
              </div>

              <div class="stack" style="gap:10px;">
                <div class="field-label">📈 Matchday Notes</div>
                <div class="stack" style="gap:8px;max-height:240px;overflow-y:auto;">
                  ${(sp.matchLog || []).map((m) => `
                    <div class="log-row" style="align-items:flex-start;">
                      <div class="log-left">
                        <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
                          <span class="pill pill-mind">${esc(m.sport)}</span>
                          <strong>${esc(m.title)}</strong>
                        </div>
                        ${m.note ? `<div class="text-muted" style="font-size:12px;">${esc(m.note)}</div>` : ''}
                      </div>
                      <button class="btn btn-ghost btn-xs text-danger" data-del-match="${m.id}">✕</button>
                    </div>
                  `).join('') || '<div class="text-muted" style="font-size:12.5px;">Log a wild match, fight, or tournament takeaway!</div>'}
                </div>
                <form id="form-add-match" class="stack" style="gap:8px;">
                  <div class="inline-form">
                    <select class="select" name="sport" style="width:125px;">
                      <option>Soccer</option><option>Basketball</option><option>MMA</option><option>Esports</option><option>Other</option>
                    </select>
                    <input class="input" name="title" placeholder="Match or fight (e.g., Arsenal 2-1)" style="flex:1;" required />
                  </div>
                  <div class="inline-form">
                    <input class="input" name="note" placeholder="Tactical takeaway or favorite moment..." style="flex:1;" />
                    <button class="btn btn-primary btn-xs" type="submit">+ Log</button>
                  </div>
                </form>
              </div>
            </section>
          </div>
        </details>
      `;

      container.querySelector('#sports-tracker-drawer')?.addEventListener('toggle', (e) => {
        filters.sportsTrackerOpen = e.target.open;
      });

      container.querySelectorAll('[data-body-tab]').forEach((b) => b.addEventListener('click', () => { filters.bodyTab = b.dataset.bodyTab; S.saveNavPref('bodyTab', filters.bodyTab); renderBody(container); }));
      container.querySelectorAll('[data-score-lg]').forEach((b) => b.addEventListener('click', () => {
        filters.scoreLeague = b.dataset.scoreLg;
        S.saveNavPref('scoreLeague', filters.scoreLeague);
        renderBody(container);
      }));
      container.querySelector('#btn-score-refresh')?.addEventListener('click', () => loadScoreboard(lg, true));
      container.querySelectorAll('[data-score-discuss]').forEach((b) => {
        b.addEventListener('click', () => {
          window.AtelierBubble?.openWithPrompt(`Break down this matchup: ${b.dataset.scoreDiscuss}. Key tactics, players/fighters to watch, and storylines.`);
        });
      });
      container.querySelectorAll('[data-sp-cat]').forEach((b) => b.addEventListener('click', () => { filters.sportFeedCat = b.dataset.spCat; renderBody(container); }));
      container.querySelector('#btn-sp-refresh').addEventListener('click', () => loadSportsFeed(cat, true));
      container.querySelectorAll('[data-sp-read]').forEach((b) => {
        b.addEventListener('click', () => {
          const it = feedSlot.items?.[Number(b.dataset.spRead)];
          if (it && window.AtelierReader) window.AtelierReader.open(it.url, it.title, it.snippet);
        });
      });
      container.querySelectorAll('[data-sp-discuss]').forEach((b) => {
        b.addEventListener('click', () => {
          const it = feedSlot.items?.[Number(b.dataset.spDiscuss)];
          if (it && window.AtelierBubble) window.AtelierBubble.openWithPrompt(`Let's discuss this ${cat} headline: "${it.title}". ${it.snippet || ''} Break down the context, tactics, and why it's big.`);
        });
      });
      container.querySelectorAll('[data-sp-search]').forEach((b) => {
        b.addEventListener('click', () => {
          window.AtelierUI.navigate('search');
          window.AtelierSearchView?.runSearch(b.dataset.spSearch);
        });
      });
      container.querySelector('#form-add-follow').addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        S.mutate((s) => { s.sports.following.unshift({ id: S.uid('flw'), sport: fd.get('sport'), name: fd.get('name').trim() }); });
      });
      container.querySelectorAll('[data-del-follow]').forEach((b) => b.addEventListener('click', () => S.mutate((s) => { s.sports.following = s.sports.following.filter((x) => x.id !== b.dataset.delFollow); })));
      container.querySelector('#form-add-match').addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        S.mutate((s) => { s.sports.matchLog.unshift({ id: S.uid('mch'), sport: fd.get('sport'), title: fd.get('title').trim(), note: fd.get('note').trim(), date: S.todayISO() }); });
        window.AtelierUI.toast('Logged to Matchday Notes!');
      });
      container.querySelectorAll('[data-del-match]').forEach((b) => b.addEventListener('click', () => S.mutate((s) => { s.sports.matchLog = s.sports.matchLog.filter((x) => x.id !== b.dataset.delMatch); })));
      return;
    }

    /* --- TAB C: INTERACTIVE TACTICS CHALKBOARD & UNDERDOG CLUB SIM --- */
    if (filters.bodyTab === 'tactics') {
      container.innerHTML = `
        ${bodyTabsHTML}

        <section class="grid-2">
          <div class="card" style="border-color:var(--body);">
            <div class="card-header" style="flex-wrap:wrap;">
              <h2 class="card-title">📋 Tactics Chalkboard</h2>
              <div style="display:flex;gap:5px;flex-wrap:wrap;">
                ${[['soccer', '⚽ 4-3-3'], ['soccer352', '⚽ 3-5-2'], ['basketball', '🏀 Court'], ['esports', '🎮 Map']].map(([k, lbl]) => {
                  const isAct = (k === 'soccer' && tacticsUI.field === 'soccer' && tacticsUI.formation === '4-3-3')
                    || (k === 'soccer352' && tacticsUI.field === 'soccer' && tacticsUI.formation === '3-5-2')
                    || (k !== 'soccer' && k !== 'soccer352' && tacticsUI.field === k);
                  return `<button type="button" class="btn btn-xs ${isAct ? 'btn-primary' : ''}" data-tac-preset="${k}">${lbl}</button>`;
                }).join('')}
              </div>
            </div>
            <div class="map-canvas-wrap" style="border-color:var(--body);">
              <canvas id="tactics-canvas" width="520" height="330" class="sketch-canvas"></canvas>
            </div>
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:8px;flex-wrap:wrap;">
              <span class="text-muted" style="font-size:11.5px;">Drag any token to sketch formations or plays!</span>
              <button type="button" class="btn btn-ghost btn-xs" id="btn-tac-discuss">💬 Discuss Tactics</button>
            </div>
          </div>

          <div class="card" style="border-color:var(--culture);">
            <div class="card-header" style="flex-wrap:wrap;">
              <div>
                <span class="pill pill-culture">🎮 Season ${sim.season} · Matchday ${sim.matchday}</span>
                <h2 class="card-title" style="margin-top:4px;">${esc(sim.name)} (${sim.w}W-${sim.d}D-${sim.l}L)</h2>
              </div>
              <div style="display:flex;gap:6px;">
                <button type="button" class="btn btn-primary btn-xs" id="btn-sim-match">▶ Sim Matchday</button>
                <button type="button" class="btn btn-ghost btn-xs" id="btn-sim-reset">New Season</button>
              </div>
            </div>
            <div class="inline-form" style="margin-bottom:10px;">
              <input class="input" id="sim-club-name" value="${esc(sim.name)}" placeholder="Your underdog team name..." style="flex:1;padding:6px 10px;font-size:12.5px;" />
              <select class="select" id="sim-club-sport" style="width:125px;padding:6px 8px;font-size:12.5px;">
                ${['Soccer', 'Basketball', 'Esports'].map((sOpt) => `<option ${sim.sport === sOpt ? 'selected' : ''}>${sOpt}</option>`).join('')}
              </select>
            </div>
            <div class="stack" style="gap:7px;max-height:280px;overflow-y:auto;">
              ${(sim.events || []).map((ev) => `
                <div class="journal-entry ${ev.res === 'W' ? 'jrn-scene' : ev.res === 'D' ? 'jrn-oracle' : 'jrn-gen'}" style="padding:9px 11px;">
                  <div style="font-weight:700;font-size:13px;">${esc(ev.headline)}</div>
                  <div class="text-muted" style="font-size:12px;">${esc(ev.drama)}</div>
                </div>
              `).join('') || '<div class="empty-state" style="padding:18px;">Hit <strong>▶ Sim Matchday</strong> to start your underdog season story!</div>'}
            </div>
          </div>
        </section>
      `;

      container.querySelectorAll('[data-body-tab]').forEach((b) => b.addEventListener('click', () => { filters.bodyTab = b.dataset.bodyTab; S.saveNavPref('bodyTab', filters.bodyTab); renderBody(container); }));

      const tacCanvas = container.querySelector('#tactics-canvas');
      if (tacCanvas) {
        drawTacticsBoard(tacCanvas);
        const getXY = (e) => {
          const r = tacCanvas.getBoundingClientRect();
          return { x: Math.max(0.05, Math.min(0.95, (e.clientX - r.left) / r.width)), y: Math.max(0.06, Math.min(0.94, (e.clientY - r.top) / r.height)) };
        };
        tacCanvas.addEventListener('pointerdown', (e) => {
          const p = getXY(e);
          const idx = tacticsUI.tokens.findIndex((t) => Math.hypot((t.x - p.x) * tacCanvas.width, (t.y - p.y) * tacCanvas.height) < 22);
          if (idx >= 0) { tacticsUI.dragIdx = idx; tacCanvas.setPointerCapture(e.pointerId); }
        });
        tacCanvas.addEventListener('pointermove', (e) => {
          if (tacticsUI.dragIdx < 0) return;
          const p = getXY(e);
          tacticsUI.tokens[tacticsUI.dragIdx].x = p.x;
          tacticsUI.tokens[tacticsUI.dragIdx].y = p.y;
          drawTacticsBoard(tacCanvas);
        });
        const stopDrag = () => { tacticsUI.dragIdx = -1; };
        tacCanvas.addEventListener('pointerup', stopDrag);
        tacCanvas.addEventListener('pointercancel', stopDrag);

        container.querySelectorAll('[data-tac-preset]').forEach((b) => {
          b.addEventListener('click', () => {
            const k = b.dataset.tacPreset;
            if (k === 'soccer352') { tacticsUI.field = 'soccer'; tacticsUI.formation = '3-5-2'; }
            else if (k === 'soccer') { tacticsUI.field = 'soccer'; tacticsUI.formation = '4-3-3'; }
            else { tacticsUI.field = k; tacticsUI.formation = ''; }
            tacticsUI.tokens = getPresetTokens(tacticsUI.field, tacticsUI.formation);
            renderBody(container);
          });
        });
        const tacDisc = container.querySelector('#btn-tac-discuss');
        if (tacDisc) {
          tacDisc.addEventListener('click', () => {
            const label = tacticsUI.field === 'soccer' ? `Soccer ${tacticsUI.formation}` : tacticsUI.field === 'basketball' ? 'Basketball half-court offense & defense' : 'Esports 3-lane map control';
            window.AtelierBubble?.openWithPrompt(`Let's talk tactics for ${label}! Explain the strengths, weaknesses, counter-strategies, and a famous real-world team that mastered it.`);
          });
        }
      }

      container.querySelector('#sim-club-name').addEventListener('change', (e) => S.mutate((s) => { s.sports.clubSim.name = e.target.value.trim() || 'Underdog FC'; }));
      container.querySelector('#sim-club-sport').addEventListener('change', (e) => S.mutate((s) => { s.sports.clubSim.sport = e.target.value; }));
      container.querySelector('#btn-sim-match').addEventListener('click', () => {
        S.mutate((s) => {
          const cs = s.sports.clubSim;
          cs.matchday += 1;
          const opp = SIM_OPPONENTS[Math.floor(Math.random() * SIM_OPPONENTS.length)];
          const roll = Math.random();
          let res = 'W', scoreStr = '';
          if (cs.sport === 'Basketball') {
            const us = 92 + Math.floor(Math.random() * 28);
            const them = roll < 0.52 ? us - (1 + Math.floor(Math.random() * 14)) : us + (1 + Math.floor(Math.random() * 14));
            res = us > them ? 'W' : 'L';
            scoreStr = `${us}–${them}`;
          } else if (cs.sport === 'Esports') {
            res = roll < 0.54 ? 'W' : 'L';
            scoreStr = res === 'W' ? '2–1 Maps' : '1–2 Maps';
          } else {
            const us = Math.floor(Math.random() * 4);
            const them = Math.floor(Math.random() * 3);
            res = us > them ? 'W' : us === them ? 'D' : 'L';
            scoreStr = `${us}–${them}`;
          }
          if (res === 'W') cs.w += 1; else if (res === 'D') cs.d += 1; else cs.l += 1;
          const drama = SIM_DRAMA[Math.floor(Math.random() * SIM_DRAMA.length)];
          cs.events.unshift({ res, headline: `MD ${cs.matchday}: ${cs.name} ${scoreStr} vs ${opp} (${res})`, drama });
          cs.events = cs.events.slice(0, 12);
        });
      });
      container.querySelector('#btn-sim-reset').addEventListener('click', () => {
        S.mutate((s) => {
          const cs = s.sports.clubSim;
          cs.season += 1; cs.matchday = 0; cs.w = 0; cs.d = 0; cs.l = 0; cs.events = [];
        });
        window.AtelierUI.toast('Started a fresh underdog season!');
      });
      return;
    }

    /* --- TAB C: LEARN A NEW SPORT IN 3 MINUTES --- */
    if (filters.bodyTab === 'learn') {
      const pick = LEARN_SPORTS_DECK[filters.learnSportIdx % LEARN_SPORTS_DECK.length];
      container.innerHTML = `
        ${bodyTabsHTML}

        <section class="card" style="border-color:var(--culture);">
          <div class="card-header" style="flex-wrap:wrap;">
            <div>
              <span class="pill pill-culture">🎓 Learn a New Sport · ${esc(pick.tag)}</span>
              <h2 class="card-title" style="margin-top:6px;font-size:22px;">${esc(pick.name)}</h2>
            </div>
            <button class="btn btn-primary btn-sm" id="btn-next-learn-sport">Next Sport ↻</button>
          </div>
          <div class="grid-2" style="gap:16px;margin-bottom:14px;">
            <div class="item-card" style="transform:none;">
              <span class="pill pill-body" style="align-self:flex-start;">30-Second Rules</span>
              <p class="item-note" style="color:var(--text);font-size:14px;">${esc(pick.basics)}</p>
            </div>
            <div class="item-card" style="transform:none;">
              <span class="pill pill-craft" style="align-self:flex-start;">The Hidden Chess Match (Tactics)</span>
              <p class="item-note" style="color:var(--text);font-size:14px;">${esc(pick.tactics)}</p>
            </div>
          </div>
          <div class="item-footer">
            <span class="text-muted" style="font-size:13px;">🎬 <strong>${esc(pick.watch)}</strong></span>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button class="btn btn-xs" id="btn-search-learn-sport">🔍 Beginner Guide</button>
              <button class="btn btn-primary btn-xs" id="btn-bubble-learn-sport">💬 Teach Me More</button>
            </div>
          </div>
        </section>

        <section class="card">
          <div class="card-header"><h3 class="card-title">Browse All Sports to Explore</h3></div>
          <div class="filter-bar">
            ${LEARN_SPORTS_DECK.map((spItem, idx) => `
              <button type="button" class="filter-chip ${idx === (filters.learnSportIdx % LEARN_SPORTS_DECK.length) ? 'active' : ''}" data-pick-learn="${idx}">${esc(spItem.name)}</button>
            `).join('')}
          </div>
        </section>
      `;

      container.querySelectorAll('[data-body-tab]').forEach((b) => b.addEventListener('click', () => { filters.bodyTab = b.dataset.bodyTab; S.saveNavPref('bodyTab', filters.bodyTab); renderBody(container); }));
      container.querySelector('#btn-next-learn-sport').addEventListener('click', () => { filters.learnSportIdx = (filters.learnSportIdx + 1) % LEARN_SPORTS_DECK.length; renderBody(container); });
      container.querySelectorAll('[data-pick-learn]').forEach((b) => b.addEventListener('click', () => { filters.learnSportIdx = Number(b.dataset.pickLearn); renderBody(container); }));
      container.querySelector('#btn-search-learn-sport').addEventListener('click', () => {
        window.AtelierUI.navigate('search');
        window.AtelierSearchView?.runSearch(`${pick.name} beginner guide rules tactics`);
      });
      container.querySelector('#btn-bubble-learn-sport').addEventListener('click', () => {
        window.AtelierBubble?.openWithPrompt(`Teach me ${pick.name} like a fun friend! Explain the key strategies, famous rivalries, and what to watch for in my very first match.`);
      });
      return;
    }
  }

  /* -------------------------------------------------------
     5. BOOKS, FILM & GAMES (+ GAME BUILD & GUIDE COMPANION)
     ------------------------------------------------------- */
  function renderVault(container) {
    const st = S.getState();
    const decks = st.gameDecks || [];
    const filmCount = (st.worldcraft?.filmTracks || []).length;

    const tabsBarHTML = `
      <div class="filter-bar">
        <button class="filter-chip ${filters.vaultTab === 'library' ? 'active' : ''}" data-vault-tab="library">📚 My Library (${st.vault.length})</button>
        <button class="filter-chip ${filters.vaultTab === 'guides' ? 'active' : ''}" data-vault-tab="guides">⚔️ Game Build &amp; Guide Deck (${decks.length})</button>
        <button class="filter-chip ${filters.vaultTab === 'film' ? 'active' : ''}" data-vault-tab="film">🎬 Filmography (${filmCount})</button>
      </div>
    `;

    if (filters.vaultTab === 'film') {
      container.innerHTML = `${tabsBarHTML}<div id="vault-film-host" class="stack"></div>`;
      container.querySelectorAll('[data-vault-tab]').forEach((b) => b.addEventListener('click', () => { filters.vaultTab = b.dataset.vaultTab; S.saveNavPref('vaultTab', filters.vaultTab); renderVault(container); }));
      window.AtelierWorldcraftView?.renderSingleTab?.(container.querySelector('#vault-film-host'), 'film');
      return;
    }

    if (filters.vaultTab === 'guides') {
      const decksHTML = decks.map((d) => `
        <div class="card" style="border-color:var(--craft);">
          <div class="card-header" style="flex-wrap:wrap;">
            <div>
              <span class="pill pill-craft">⚔️ ${esc(d.game)}</span>
              <h3 class="card-title" style="margin-top:6px;">${esc(d.buildTitle)}</h3>
              <div class="text-muted" style="font-size:12.5px;">${esc(d.classInfo)}</div>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              ${d.buildUrl ? `<a class="btn btn-primary btn-xs" href="${esc(d.buildUrl)}" target="_blank" rel="noopener noreferrer">Open Build Guide ↗</a>` : ''}
              <button class="btn btn-xs" data-search-game="${esc(d.game + ' ' + d.classInfo + ' guide')}">🔍 Search Guides</button>
              <button class="btn btn-ghost btn-xs text-danger" data-del-deck="${d.id}">✕</button>
            </div>
          </div>

          <div class="grid-2" style="gap:14px;margin-bottom:14px;">
            <div class="field-group">
              <label class="field-label">Skills, Gems &amp; Gear Notes</label>
              <textarea class="textarea" data-edit-deck="${d.id}" data-field="skillsNotes" rows="3">${esc(d.skillsNotes || '')}</textarea>
            </div>
            <div class="field-group">
              <label class="field-label">Boss Tips &amp; Reminders</label>
              <textarea class="textarea" data-edit-deck="${d.id}" data-field="bossTips" rows="3">${esc(d.bossTips || '')}</textarea>
            </div>
          </div>

          <div>
            <div class="field-label" style="margin-bottom:8px;">Progression / Leveling Checklist</div>
            <div class="routine-list" style="margin-bottom:10px;">
              ${(d.checklist || []).map((step) => `
                <div class="routine-item ${step.done ? 'done' : ''}">
                  <button class="check-box ${step.done ? 'checked' : ''}" data-toggle-step="${d.id}|${step.id}">${step.done ? '✓' : ''}</button>
                  <div class="routine-body"><div class="routine-title">${esc(step.text)}</div></div>
                  <button class="btn btn-ghost btn-xs text-danger" data-del-step="${d.id}|${step.id}">✕</button>
                </div>
              `).join('') || '<div class="text-muted" style="font-size:12px;">No checklist steps yet.</div>'}
            </div>
            <form class="inline-form" data-add-step="${d.id}">
              <input class="input" name="text" placeholder="Add leveling milestone, boss, or gear goal..." style="flex:1;padding:7px 11px;" required />
              <button class="btn btn-xs" type="submit">+ Add Step</button>
            </form>
          </div>
        </div>
      `).join('') || '<div class="empty-state">No game decks yet—pick a template or track any game, sim career, or build below!</div>';

      const QUICK_TEMPLATES = [
        { game: 'Football Manager / Sports Sim', buildTitle: 'Underdog Club Tactics & Career Log', classInfo: 'Formation · Mentality · Season', buildUrl: 'https://www.guidetofm.com/', skillsNotes: 'Core formation, pressing triggers, wonderkid watchlist, and transfer targets.', bossTips: 'Adapt defensive line vs. pacey counter-attacking sides away from home.' },
        { game: 'Balatro / Roguelike', buildTitle: 'Synergy & Run Theorycraft', classInfo: 'Deck / Archetype / Stake', buildUrl: 'https://balatrogame.fandom.com/wiki/Balatro_Wiki', skillsNotes: 'Core economy engine → scaling flat bonus → multiplicative finisher order.', bossTips: 'Always scout the upcoming Boss condition before spending all currency.' },
        { game: 'Action RPG / Souls-like', buildTitle: 'Character Build & Boss Progression', classInfo: 'Class / Weapon / Playstyle', buildUrl: 'https://fextralife.com/', skillsNotes: 'Core weapon/skills, stat breakpoints, resistances, and key gear upgrades.', bossTips: 'Learn phase-2 openings and stay patient on delayed attacks.' },
        { game: 'Slay the Spire / Deckbuilder', buildTitle: 'Ascension Archetype Notes', classInfo: 'Hero / Strategy', buildUrl: 'https://slay-the-spire.fandom.com/wiki/Slay_the_Spire_Wiki', skillsNotes: 'Keep deck lean; draft front-loaded damage early before late-game scaling.', bossTips: 'Save potions specifically for Act 1 Elites and key Boss turns.' },
        { game: 'Competitive / Esports', buildTitle: 'Main Roster, Strats & Warmup', classInfo: 'Role / Mains / Rank Goal', buildUrl: 'https://www.hltv.org/', skillsNotes: 'Hero/agent pool, key utility lineups, macro timings, and patch changes.', bossTips: 'Review 1 lost round or teamfight after each session to spot habits.' },
        { game: 'CRPG / Tabletop Sim', buildTitle: 'Party Comp & Quest Tracker', classInfo: 'Class / Multiclass / Party', buildUrl: 'https://bg3.wiki/', skillsNotes: 'Party synergy combos, key feats, and gear spikes by act.', bossTips: 'Check enemy resistances and terrain height before initiating.' }
      ];

      container.innerHTML = `
        <div class="filter-bar" style="justify-content:space-between;">
          ${tabsBarHTML}
          <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
            <button type="button" class="btn btn-xs" id="btn-export-decks-md" title="Export all Game Build &amp; Guide Decks as Markdown (.md)">⬇ .md</button>
            <button type="button" class="btn btn-primary btn-xs" id="btn-toggle-add-deck">${filters.showAddDeck ? '✕ Close' : '+ New Build Sheet'}</button>
          </div>
        </div>
        ${filters.showAddDeck ? `
          <section class="card" style="border-color:var(--craft);">
            <div class="card-header"><h2 class="card-title">Pin a Game Build, Tactics or Career Sheet</h2></div>
            <form id="form-add-deck" class="form-grid">
              <div class="field-group"><label class="field-label">Game</label><input class="input" name="game" placeholder="e.g., Football Manager, Elden Ring, Balatro, CS2..." required autofocus /></div>
              <div class="field-group"><label class="field-label">Build / Career / Guide Title</label><input class="input" name="buildTitle" placeholder="e.g., Underdog 4-3-3 Press / Dex Bleed Build" required /></div>
              <div class="field-group"><label class="field-label">Class / Team / Role</label><input class="input" name="classInfo" placeholder="e.g., Club, Hero, Class, or Playstyle" /></div>
              <div class="field-group"><label class="field-label">Guide / Wiki Link (optional)</label><input class="input" type="url" name="buildUrl" placeholder="https://..." /></div>
              <div class="field-group" style="grid-column:1 / -1;flex-direction:row;justify-content:flex-end;gap:6px;">
                <button type="button" class="btn btn-ghost btn-sm" id="btn-cancel-add-deck">Cancel</button>
                <button class="btn btn-primary btn-sm" type="submit">+ Create Game Sheet</button>
              </div>
            </form>
          </section>
        ` : ''}
        <details class="atelier-drawer" ${decks.length === 0 ? 'open' : ''}>
          <summary>🎮 1-Click Starter Templates (${QUICK_TEMPLATES.length})</summary>
          <div class="filter-bar" style="margin-top:10px;">
            ${QUICK_TEMPLATES.map((t, idx) => `<button type="button" class="btn btn-xs" data-quick-deck="${idx}">+ ${esc(t.game)}</button>`).join('')}
          </div>
        </details>
        <section class="stack">${decksHTML}</section>
      `;

      container.querySelector('#btn-toggle-add-deck')?.addEventListener('click', () => { filters.showAddDeck = !filters.showAddDeck; renderVault(container); });
      container.querySelector('#btn-export-decks-md')?.addEventListener('click', () => {
        const list = S.getState().gameDecks || [];
        if (!list.length) { window.AtelierUI?.toast('Add a build sheet first to export.'); return; }
        const lines = [`# Game Build & Guide Decks`, `Exported: ${S.prettyDate()}`, ''];
        list.forEach((d) => {
          lines.push(`## ${d.game} — ${d.buildTitle}`);
          if (d.classInfo) lines.push(`- **Class / Role:** ${d.classInfo}`);
          if (d.buildUrl) lines.push(`- **Guide Link:** ${d.buildUrl}`);
          if (d.skillsNotes) lines.push(`\n### Skills, Gems & Gear\n${d.skillsNotes}`);
          if (d.bossTips) lines.push(`\n### Boss Tips & Reminders\n${d.bossTips}`);
          if ((d.checklist || []).length) {
            lines.push(`\n### Checklist`);
            d.checklist.forEach((c) => lines.push(`- [${c.done ? 'x' : ' '}] ${c.text}`));
          }
          lines.push('');
        });
        S.downloadMarkdown?.(`game-build-decks-${S.todayISO()}.md`, lines.join('\n'));
        window.AtelierUI?.toast('Exported Build Decks as Markdown (.md) ⬇');
      });
      container.querySelector('#btn-cancel-add-deck')?.addEventListener('click', () => { filters.showAddDeck = false; renderVault(container); });

      container.querySelectorAll('[data-vault-tab]').forEach((b) => b.addEventListener('click', () => { filters.vaultTab = b.dataset.vaultTab; S.saveNavPref('vaultTab', filters.vaultTab); renderVault(container); }));
      container.querySelectorAll('[data-quick-deck]').forEach((b) => {
        b.addEventListener('click', () => {
          const t = QUICK_TEMPLATES[Number(b.dataset.quickDeck)];
          if (!t) return;
          S.mutate((s) => {
            if (!s.gameDecks) s.gameDecks = [];
            s.gameDecks.unshift({ id: S.uid('gd'), game: t.game, buildTitle: t.buildTitle, classInfo: t.classInfo, buildUrl: t.buildUrl, skillsNotes: t.skillsNotes, bossTips: t.bossTips, checklist: [] });
          });
          window.AtelierUI.toast(`Added ${t.game} build deck!`);
        });
      });
      container.querySelectorAll('[data-search-game]').forEach((b) => b.addEventListener('click', () => {
        window.AtelierUI.navigate('search');
        if (window.AtelierSearchView) window.AtelierSearchView.runSearch(b.dataset.searchGame);
      }));
      container.querySelectorAll('[data-edit-deck]').forEach((ta) => {
        ta.addEventListener('change', () => {
          S.mutate((s) => {
            const dk = (s.gameDecks || []).find((x) => x.id === ta.dataset.editDeck);
            if (dk) dk[ta.dataset.field] = ta.value;
          });
        });
      });
      container.querySelectorAll('[data-toggle-step]').forEach((b) => {
        b.addEventListener('click', () => {
          const [did, sid] = b.dataset.toggleStep.split('|');
          S.mutate((s) => {
            const dk = (s.gameDecks || []).find((x) => x.id === did);
            const stp = dk?.checklist?.find((x) => x.id === sid);
            if (stp) stp.done = !stp.done;
          });
        });
      });
      container.querySelectorAll('[data-del-step]').forEach((b) => {
        b.addEventListener('click', () => {
          const [did, sid] = b.dataset.delStep.split('|');
          S.mutate((s) => {
            const dk = (s.gameDecks || []).find((x) => x.id === did);
            if (dk) dk.checklist = (dk.checklist || []).filter((x) => x.id !== sid);
          });
        });
      });
      container.querySelectorAll('[data-add-step]').forEach((frm) => {
        frm.addEventListener('submit', (e) => {
          e.preventDefault();
          const txt = new FormData(e.target).get('text').trim();
          if (!txt) return;
          S.mutate((s) => {
            const dk = (s.gameDecks || []).find((x) => x.id === frm.dataset.addStep);
            if (dk) { if (!dk.checklist) dk.checklist = []; dk.checklist.push({ id: S.uid('chk'), text: txt, done: false }); }
          });
        });
      });
      container.querySelectorAll('[data-del-deck]').forEach((b) => {
        b.addEventListener('click', () => S.mutate((s) => { s.gameDecks = (s.gameDecks || []).filter((x) => x.id !== b.dataset.delDeck); }));
      });
      container.querySelector('#form-add-deck')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const gameName = fd.get('game').trim();
        filters.showAddDeck = false;
        S.mutate((s) => {
          if (!s.gameDecks) s.gameDecks = [];
          s.gameDecks.unshift({
            id: S.uid('gd'),
            game: gameName,
            buildTitle: fd.get('buildTitle').trim(),
            classInfo: fd.get('classInfo').trim(),
            buildUrl: fd.get('buildUrl').trim(),
            skillsNotes: '',
            bossTips: '',
            checklist: []
          });
          if (gameName) {
            if (!s.currentlyInto) s.currentlyInto = { listening: '', watching: '', reading: '', playing: '' };
            s.currentlyInto.playing = gameName;
          }
        });
        window.AtelierUI.toast(gameName ? `Created sheet & pinned "${gameName}" to 🎮 Playing! 📌` : 'Pinned new Game Build Deck!');
      });
      return;
    }

    const syncVaultItemToTaste = (item, starsOverride = null, noteOverride = null) => {
      const T = window.AtelierTaste;
      if (!T?.syncRating || !item) return false;
      const stars = Number(starsOverride ?? item.rating ?? 0);
      if (stars < 1) return false;
      const isWatch = item.type === 'Movie' || item.type === 'Series' || item.type === 'Anime';
      const key = isWatch ? ('movie:' + item.title) : ('vault:' + item.title.toLowerCase());
      const progressBits = String(item.progress || '').split(/[·,]+/).map((x) => x.trim()).filter((x) => x.length >= 2 && !/^(started|not started|ch\.|ep\.)/i.test(x));
      const tags = [item.type, ...progressBits, item.title];
      const note = noteOverride !== null ? noteOverride : (item.takeaway || '');
      T.syncRating({ key, stars, kind: item.type, title: item.title, tags, note });
      return true;
    };

    const pinVaultToCurrentlyInto = (s, item) => {
      if (!s.currentlyInto) s.currentlyInto = { listening: '', watching: '', reading: '', playing: '' };
      if (item.type === 'Movie' || item.type === 'Series' || item.type === 'Anime') s.currentlyInto.watching = item.title;
      else if (item.type === 'Game') s.currentlyInto.playing = item.title;
      else s.currentlyInto.reading = item.title;
    };

    const types = ['All', 'Book', 'Course', 'Game', 'Movie', 'Series', 'Anime'];
    const statuses = ['All', 'Active', 'Backlog', 'Completed'];

    const filtered = st.vault.filter((v) => {
      const matchType = filters.vaultType === 'All' || v.type === filters.vaultType;
      const matchStatus = filters.vaultStatus === 'All' || v.status === filters.vaultStatus;
      const q = filters.vaultQuery.trim().toLowerCase();
      const matchQuery = !q || v.title.toLowerCase().includes(q) || (v.takeaway || '').toLowerCase().includes(q);
      return matchType && matchStatus && matchQuery;
    });

    const backlogPool = st.vault.filter((v) => v.status === 'Backlog' && (filters.vaultType === 'All' || v.type === filters.vaultType));
    const roulettePool = backlogPool.length
      ? backlogPool
      : filtered.filter((v) => v.status !== 'Completed');
    const rouletteLabel = filters.vaultType === 'All'
      ? (backlogPool.length ? `🎲 Pick From Backlog (${backlogPool.length})` : '🎲 Pick Tonight’s Watch/Game')
      : `🎲 Pick ${filters.vaultType} (${roulettePool.length})`;

    const vaultCards = filtered.map((v) => {
      const isMind = v.type === 'Book' || v.type === 'Course';
      const pillClass = isMind ? 'pill-mind' : 'pill-culture';
      const isReviewing = filters.vaultReviewId === v.id;
      const reviewStars = isReviewing ? (filters.vaultReviewStars || v.rating || 0) : (v.rating || 0);
      const starsHTML = [1, 2, 3, 4, 5].map((n) => `
        <button class="star-btn ${v.rating >= n ? 'lit' : ''}" data-rate-vault="${v.id}" data-stars="${n}" title="Rate ${n}/5 &amp; sync to Taste Brain">★</button>
      `).join('');

      return `
        <div class="item-card">
          <div class="item-top">
            <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
              <span class="pill ${pillClass}">${esc(v.type)}</span>
              <span class="pill ${v.status === 'Completed' ? 'pill-body' : ''}">${esc(v.status)}</span>
              ${v.rating > 0 ? '<span class="text-muted" style="font-size:11px;" title="Synced to your Taste Brain">★ Synced</span>' : ''}
            </div>
            <div style="display:flex;gap:4px;">
              <button class="btn btn-ghost btn-xs" data-gift-vault="${v.id}" title="Send this pick to a friend as a postcard link">🎁</button>
              <button class="btn btn-ghost btn-xs" data-open-review="${v.id}" title="Write a short review &amp; sync to Taste Brain">✎ Review</button>
              <button class="btn btn-ghost btn-xs text-danger" data-del-vault="${v.id}">✕</button>
            </div>
          </div>
          <h3 class="item-title">${esc(v.title)}</h3>
          <div class="mono text-muted" style="font-size:12px;">Progress: ${esc(v.progress || 'Not started')}${v.completedDate ? ` · Finished ${esc(v.completedDate)}` : ''}</div>
          <p class="item-note">${esc(v.takeaway || 'No notes yet — add a quick review after finishing.')}</p>
          ${isReviewing ? `
            <form class="oracle-answer-box" data-vault-review-form="${v.id}" style="margin:4px 0;border-color:var(--body);display:flex;flex-direction:column;gap:8px;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                <span class="pill pill-body">★ Quick Finished Review</span>
                <div class="stars">
                  ${[1, 2, 3, 4, 5].map((n) => `
                    <button type="button" class="star-btn ${reviewStars >= n ? 'lit' : ''}" data-rev-star="${n}" title="${n}/5">★</button>
                  `).join('')}
                </div>
              </div>
              <input class="input" name="note" value="${esc(filters.vaultReviewDraft)}" placeholder="1-line review (what you loved or didn’t like — tunes Today’s Picks)..." style="padding:7px 10px;font-size:12.5px;" autofocus />
              <div style="display:flex;justify-content:flex-end;gap:6px;flex-wrap:wrap;">
                <button type="button" class="btn btn-ghost btn-xs" data-close-review="${v.id}">Cancel</button>
                <button type="submit" class="btn btn-primary btn-xs">Save &amp; Sync to Taste ★</button>
              </div>
            </form>
          ` : ''}
          <div class="item-footer">
            <div class="stars">${starsHTML}</div>
            <div style="display:flex;gap:6px;align-items:center;">
              <select class="select" data-status-vault="${v.id}" style="width:110px;padding:3px 6px;font-size:11.5px;">
                ${['Active', 'Backlog', 'Completed'].map((sOpt) => `<option ${v.status === sOpt ? 'selected' : ''}>${sOpt}</option>`).join('')}
              </select>
              <button class="btn btn-xs" data-send-spark="${v.id}" title="Turn takeaway into a Creative Studio Spark">→ Studio</button>
            </div>
          </div>
        </div>
      `;
    }).join('') || `
      <div class="empty-state" style="display:flex;flex-direction:column;align-items:center;gap:10px;">
        <span>No library items match your filters yet.</span>
        <button type="button" class="btn btn-primary btn-xs" id="btn-empty-add-vault">+ Add Book, Film, Series or Game</button>
      </div>`;

    const rouletteItem = filters.vaultRoulettePick
      ? st.vault.find((v) => v.id === filters.vaultRoulettePick) || null
      : null;

    container.innerHTML = `
      ${tabsBarHTML}
      <section class="card">
        <div class="card-header" style="flex-wrap:wrap;">
          <h2 class="card-title">Books, Film &amp; Games (${filtered.length})</h2>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
            <button type="button" class="btn btn-primary btn-xs" id="btn-toggle-add-vault">${filters.showAddVault ? '✕ Close' : '+ Add Item'}</button>
            <button type="button" class="btn btn-xs" id="btn-import-vault-csv" title="Import Letterboxd, Goodreads, or CSV list to train Taste Brain">📥 Import CSV</button>
            <button type="button" class="btn btn-xs" id="btn-export-vault-md" title="Export Library &amp; Reviews as Markdown (.md)">⬇ .md</button>
            <button type="button" class="btn btn-xs" id="btn-vault-pick" ${roulettePool.length || filtered.length ? '' : 'disabled'}>${rouletteLabel}</button>
            <input class="input" id="vault-search" placeholder="Search titles or reviews..." value="${esc(filters.vaultQuery)}" style="max-width:200px;" />
          </div>
        </div>
        ${filters.showAddVault ? `
          <form id="form-add-vault" class="oracle-answer-box form-grid" style="margin-bottom:14px;border-color:var(--craft);">
            <div class="field-group">
              <label class="field-label">Type</label>
              <select class="select" name="type">
                <option>Book</option>
                <option>Course</option>
                <option>Game</option>
                <option>Movie</option>
                <option>Series</option>
                <option>Anime</option>
              </select>
            </div>
            <div class="field-group" style="grid-column: span 2;">
              <label class="field-label">Title</label>
              <input class="input" name="title" placeholder="e.g., Atomic Habits, Elden Ring, Spirited Away..." required autofocus />
            </div>
            <div class="field-group">
              <label class="field-label">Status</label>
              <select class="select" name="status">
                <option>Active</option>
                <option selected>Backlog</option>
                <option>Completed</option>
              </select>
            </div>
            <div class="field-group">
              <label class="field-label">Progress</label>
              <input class="input" name="progress" placeholder="e.g., Ch. 3 / Ep. 12 / 15 hrs" />
            </div>
            <div class="field-group" style="grid-column: span 2;">
              <label class="field-label">Short Note / Takeaway</label>
              <input class="input" name="takeaway" placeholder="Why it caught your eye, or what stood out..." />
            </div>
            <div class="field-group" style="flex-direction:row;justify-content:flex-end;align-items:flex-end;gap:6px;">
              <button type="button" class="btn btn-ghost btn-xs" id="btn-cancel-add-vault">Cancel</button>
              <button class="btn btn-primary btn-xs" type="submit">+ Save to Library</button>
            </div>
          </form>
        ` : ''}
        ${rouletteItem ? `
          <div class="oracle-answer-box" style="margin-bottom:12px;border-color:var(--culture);display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
            <div style="min-width:0;flex:1;">
              <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
                <span class="pill pill-culture">🎲 Tonight’s Pick · ${esc(rouletteItem.type)}</span>
                <span class="pill">${esc(rouletteItem.status)}</span>
              </div>
              <div style="font-size:17px;font-weight:700;margin-top:5px;">${esc(rouletteItem.title)}</div>
              ${rouletteItem.takeaway ? `<div class="text-muted" style="font-size:12.5px;margin-top:2px;">${esc(rouletteItem.takeaway)}</div>` : ''}
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              ${rouletteItem.status !== 'Active' ? '<button type="button" class="btn btn-primary btn-xs" id="btn-vault-pick-start">▶ Start Now</button>' : ''}
              <button type="button" class="btn btn-xs" id="btn-vault-pick-search">🔍 Look Up</button>
              <button type="button" class="btn btn-ghost btn-xs" id="btn-vault-pick-discuss">💬</button>
              <button type="button" class="btn btn-xs" id="btn-vault-pick-again">↻ Roll Again</button>
              <button type="button" class="btn btn-ghost btn-xs" id="btn-vault-pick-close">✕</button>
            </div>
          </div>
        ` : ''}
        <div class="filter-bar" style="margin-bottom:10px;">
          ${types.map((t) => `<button class="filter-chip ${filters.vaultType === t ? 'active' : ''}" data-vtype="${t}">${t}</button>`).join('')}
          <span class="text-muted" style="margin:0 4px;">|</span>
          ${statuses.map((stOpt) => `<button class="filter-chip ${filters.vaultStatus === stOpt ? 'active' : ''}" data-vstatus="${stOpt}">${stOpt}</button>`).join('')}
        </div>
        <div class="grid-2">${vaultCards}</div>
      </section>
    `;

    container.querySelector('#btn-toggle-add-vault')?.addEventListener('click', () => { filters.showAddVault = !filters.showAddVault; renderVault(container); });
    container.querySelector('#btn-cancel-add-vault')?.addEventListener('click', () => { filters.showAddVault = false; renderVault(container); });
    container.querySelector('#btn-empty-add-vault')?.addEventListener('click', () => { filters.showAddVault = true; renderVault(container); });

    // 1-Click Obsidian/Notion-ready Markdown (.md) Export for Library
    container.querySelector('#btn-export-vault-md')?.addEventListener('click', () => {
      const sNow = S.getState();
      const items = sNow.vault || [];
      if (!items.length) { window.AtelierUI?.toast('Your library is empty — add or import items first.'); return; }
      const groups = {};
      items.forEach((v) => {
        const g = v.type || 'Other';
        if (!groups[g]) groups[g] = [];
        groups[g].push(v);
      });
      const lines = [
        `# ${sNow.studioName || 'My Atelier'} — Books, Film & Games`,
        `Exported: ${S.prettyDate()} · ${items.length} items`,
        ''
      ];
      Object.keys(groups).forEach((g) => {
        lines.push(`## ${g} (${groups[g].length})`);
        groups[g].forEach((v) => {
          const stars = v.rating > 0 ? ` ${'★'.repeat(v.rating)}${'☆'.repeat(5 - v.rating)}` : '';
          lines.push(`- **${v.title}** [${v.status || 'Backlog'}]${stars}${v.progress ? ` · ${v.progress}` : ''}`);
          if (v.takeaway) lines.push(`  > ${v.takeaway}`);
        });
        lines.push('');
      });
      S.downloadMarkdown?.(`atelier-library-${S.todayISO()}.md`, lines.join('\n'));
      window.AtelierUI?.toast(`Exported ${items.length} library items as Markdown (.md) ⬇`);
    });

    // Letterboxd / Goodreads / Generic CSV Importer -> Vault + Taste Brain Sync
    function parseCsvRows(text) {
      const rows = [];
      let row = [];
      let field = '';
      let inQuotes = false;
      const src = String(text || '').replace(/^\uFEFF/, '');
      for (let i = 0; i < src.length; i++) {
        const ch = src[i];
        if (inQuotes) {
          if (ch === '"') {
            if (src[i + 1] === '"') { field += '"'; i++; }
            else inQuotes = false;
          } else {
            field += ch;
          }
        } else if (ch === '"') {
          inQuotes = true;
        } else if (ch === ',') {
          row.push(field.trim());
          field = '';
        } else if (ch === '\r' || ch === '\n') {
          if (ch === '\r' && src[i + 1] === '\n') i++;
          row.push(field.trim());
          if (row.some((cell) => cell !== '')) rows.push(row);
          row = [];
          field = '';
        } else {
          field += ch;
        }
      }
      if (field !== '' || row.length) {
        row.push(field.trim());
        if (row.some((cell) => cell !== '')) rows.push(row);
      }
      return rows;
    }

    function importCsvText(rawText) {
      const rows = parseCsvRows(rawText);
      if (rows.length < 2) throw new Error('CSV needs a header row and at least 1 entry.');
      const headers = rows[0].map((h) => h.toLowerCase().trim());
      const col = (...names) => {
        for (const n of names) {
          const idx = headers.indexOf(n.toLowerCase());
          if (idx >= 0) return idx;
        }
        return -1;
      };

      const isGoodreads = headers.includes('author') && (headers.includes('my rating') || headers.includes('exclusive shelf') || headers.includes('book id'));
      const isLetterboxd = headers.includes('letterboxd uri') || (headers.includes('name') && headers.includes('year') && (headers.includes('rating') || headers.includes('watched date') || headers.includes('date')));

      const titleIdx = col('title', 'name');
      if (titleIdx < 0) throw new Error('Could not find a "Title" or "Name" column in this CSV.');
      const yearIdx = col('year', 'year published', 'original publication year');
      const authorIdx = col('author', 'author l-f', 'director', 'creator');
      const ratingIdx = col('my rating', 'rating', 'stars');
      const statusIdx = col('exclusive shelf', 'status', 'shelf');
      const dateIdx = col('watched date', 'date read', 'date');
      const reviewIdx = col('my review', 'review', 'note', 'takeaway', 'notes');
      const typeIdx = col('type', 'kind', 'format', 'category');

      const parsed = [];
      for (let i = 1; i < rows.length && parsed.length < 250; i++) {
        const r = rows[i];
        const rawTitle = (r[titleIdx] || '').trim();
        if (!rawTitle) continue;
        const yr = yearIdx >= 0 ? (r[yearIdx] || '').trim() : '';
        const author = authorIdx >= 0 ? (r[authorIdx] || '').trim() : '';
        const rawRating = ratingIdx >= 0 ? parseFloat(r[ratingIdx]) : 0;
        const stars = Number.isFinite(rawRating) && rawRating > 0 ? Math.max(1, Math.min(5, Math.round(rawRating))) : 0;
        const rawStatus = statusIdx >= 0 ? (r[statusIdx] || '').toLowerCase().trim() : '';
        const rawDate = dateIdx >= 0 ? (r[dateIdx] || '').trim() : '';
        const rawReview = reviewIdx >= 0 ? (r[reviewIdx] || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 260) : '';
        const rawType = typeIdx >= 0 ? (r[typeIdx] || '').trim() : '';

        let type = isGoodreads ? 'Book' : isLetterboxd ? 'Movie' : 'Movie';
        if (rawType) {
          if (/book|novel/i.test(rawType)) type = 'Book';
          else if (/series|tv|show/i.test(rawType)) type = 'Series';
          else if (/anime/i.test(rawType)) type = 'Anime';
          else if (/game/i.test(rawType)) type = 'Game';
          else if (/course/i.test(rawType)) type = 'Course';
          else if (/movie|film/i.test(rawType)) type = 'Movie';
        }

        let status = 'Completed';
        if (/to-read|watchlist|backlog|want/i.test(rawStatus)) status = 'Backlog';
        else if (/currently|active|watching|reading|playing/i.test(rawStatus)) status = 'Active';
        else if (!rawStatus && !stars && !rawDate && isLetterboxd && headers.includes('letterboxd uri') && !headers.includes('rating') && !headers.includes('watched date')) {
          status = 'Backlog';
        }

        const title = (isLetterboxd && yr && !rawTitle.includes(yr)) ? `${rawTitle} (${yr})` : rawTitle;
        const progressBits = [author, (!isLetterboxd && yr) ? yr : '', rawDate ? `Logged ${rawDate}` : ''].filter(Boolean);
        parsed.push({
          title,
          type,
          pillar: (type === 'Book' || type === 'Course') ? 'mind' : 'culture',
          status,
          progress: progressBits.join(' · ') || (status === 'Completed' ? 'Imported' : 'Backlog'),
          rating: stars,
          takeaway: rawReview,
          completedDate: status === 'Completed' ? (rawDate || S.todayISO()) : ''
        });
      }

      if (!parsed.length) throw new Error('No valid entries found in CSV.');

      let added = 0;
      let updated = 0;
      const toSyncTaste = [];
      S.mutate((s) => {
        if (!Array.isArray(s.vault)) s.vault = [];
        parsed.forEach((p) => {
          const existing = s.vault.find((v) => (v.title || '').toLowerCase() === p.title.toLowerCase());
          if (existing) {
            let changed = false;
            if (p.rating > 0 && !existing.rating) { existing.rating = p.rating; changed = true; }
            if (p.takeaway && !existing.takeaway) { existing.takeaway = p.takeaway; changed = true; }
            if (changed) {
              updated++;
              if (existing.rating > 0) toSyncTaste.push(Object.assign({}, existing));
            }
          } else {
            const created = Object.assign({ id: S.uid('vlt') }, p);
            s.vault.unshift(created);
            added++;
            if (created.rating > 0) toSyncTaste.push(created);
          }
        });
      });

      toSyncTaste.forEach((it) => syncVaultItemToTaste(it));
      if (toSyncTaste.length && window.AtelierDiscoverView?.applyPersonalTasteToPicks) {
        window.AtelierDiscoverView.applyPersonalTasteToPicks();
      }
      const sourceLabel = isLetterboxd ? 'Letterboxd' : isGoodreads ? 'Goodreads' : 'CSV';
      return { sourceLabel, added, updated, ratedSynced: toSyncTaste.length };
    }

    function openCsvImportModal() {
      let root = document.getElementById('csv-import-modal-root');
      if (!root) {
        root = document.createElement('div');
        root.id = 'csv-import-modal-root';
        document.body.appendChild(root);
      }
      root.innerHTML = `
        <div class="modal-backdrop" id="csv-imp-bg" role="dialog" aria-modal="true" aria-label="Import Letterboxd or Goodreads CSV">
          <div class="modal-card" style="max-width:520px;">
            <div class="modal-header">
              <h2>📥 Import Letterboxd / Goodreads CSV</h2>
              <button class="icon-btn" id="csv-imp-close" aria-label="Close">✕</button>
            </div>
            <div class="modal-body" style="gap:12px;">
              <p class="text-muted" style="font-size:12.5px;margin:0;line-height:1.5;">
                Drop your <strong>Letterboxd</strong> (<code>ratings.csv</code>, <code>watched.csv</code>, <code>watchlist.csv</code>), <strong>Goodreads</strong> library export, or any CSV with <code>Title, Type, Rating, Status, Note</code>. Rated entries sync straight into your Taste Brain!
              </p>
              <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
                <label class="btn btn-primary btn-sm" style="cursor:pointer;">
                  📂 Choose .csv File
                  <input type="file" id="csv-file-input" accept=".csv,text/csv,text/plain" hidden />
                </label>
                <span class="text-muted" style="font-size:11.5px;">Processed 100% locally — never uploaded.</span>
              </div>
              <form id="form-csv-paste" class="stack" style="gap:8px;padding-top:10px;border-top:1px solid var(--border);">
                <label class="field-label">Or Paste CSV Rows Directly</label>
                <textarea class="textarea mono" id="csv-paste-input" rows="5" placeholder="Name,Year,Rating&#10;Whiplash,2014,5&#10;Parasite,2019,5&#10;Dune: Part Two,2024,4.5" style="font-size:12px;"></textarea>
                <div id="csv-imp-err" class="text-danger hidden" style="font-size:12px;"></div>
                <div style="display:flex;justify-content:flex-end;gap:8px;">
                  <button type="button" class="btn btn-ghost btn-sm" id="csv-imp-cancel">Cancel</button>
                  <button type="submit" class="btn btn-primary btn-sm">✨ Import &amp; Train Taste Brain</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      `;
      const closeM = () => { root.innerHTML = ''; };
      const errEl = root.querySelector('#csv-imp-err');
      const runImportText = (txt) => {
        errEl.classList.add('hidden');
        try {
          const res = importCsvText(txt);
          closeM();
          renderVault(container);
          const msg = `📥 ${res.sourceLabel}: added ${res.added}${res.updated ? `, updated ${res.updated}` : ''}${res.ratedSynced ? ` & synced ${res.ratedSynced} ratings to Taste Brain!` : '!'}`;
          window.AtelierUI?.toast(msg);
        } catch (err) {
          errEl.textContent = String(err?.message || 'Could not parse CSV.');
          errEl.classList.remove('hidden');
        }
      };

      root.querySelector('#csv-imp-close').addEventListener('click', closeM);
      root.querySelector('#csv-imp-cancel').addEventListener('click', closeM);
      root.querySelector('#csv-imp-bg').addEventListener('click', (e) => { if (e.target.id === 'csv-imp-bg') closeM(); });
      root.querySelector('#csv-file-input').addEventListener('change', (e) => {
        const f = e.target.files?.[0];
        if (!f) return;
        const reader = new FileReader();
        reader.onload = () => runImportText(reader.result);
        reader.readAsText(f);
      });
      root.querySelector('#form-csv-paste').addEventListener('submit', (e) => {
        e.preventDefault();
        runImportText(root.querySelector('#csv-paste-input').value);
      });
    }

    container.querySelector('#btn-import-vault-csv')?.addEventListener('click', openCsvImportModal);

    container.querySelectorAll('[data-vault-tab]').forEach((b) => b.addEventListener('click', () => { filters.vaultTab = b.dataset.vaultTab; S.saveNavPref('vaultTab', filters.vaultTab); renderVault(container); }));

    const pickFromVault = () => {
      const src = roulettePool.length ? roulettePool : filtered;
      if (!src.length) return;
      const nonRepeat = src.length > 1 ? src.filter((v) => v.id !== filters.vaultRoulettePick) : src;
      const chosen = nonRepeat[Math.floor(Math.random() * nonRepeat.length)];
      filters.vaultRoulettePick = chosen.id;
      renderVault(container);
    };
    container.querySelector('#btn-vault-pick')?.addEventListener('click', pickFromVault);
    container.querySelector('#btn-vault-pick-again')?.addEventListener('click', pickFromVault);
    container.querySelector('#btn-vault-pick-close')?.addEventListener('click', () => { filters.vaultRoulettePick = null; renderVault(container); });
    container.querySelector('#btn-vault-pick-start')?.addEventListener('click', () => {
      if (!rouletteItem) return;
      const picked = rouletteItem;
      filters.vaultRoulettePick = null;
      S.mutate((s) => {
        const it = s.vault.find((x) => x.id === picked.id);
        if (!it) return;
        it.status = 'Active';
        pinVaultToCurrentlyInto(s, it);
      });
      window.AtelierUI.toast(`Started "${picked.title}" & pinned to Currently Into! 📌`);
    });
    container.querySelector('#btn-vault-pick-search')?.addEventListener('click', () => {
      if (!rouletteItem) return;
      window.AtelierUI.navigate('search');
      window.AtelierSearchView?.runSearch(rouletteItem.title);
    });
    container.querySelector('#btn-vault-pick-discuss')?.addEventListener('click', () => {
      if (!rouletteItem) return;
      window.AtelierBubble?.openWithPrompt(`Tell me about ${rouletteItem.title} (${rouletteItem.type}) — what makes it great and what to expect without major spoilers.`);
    });

    container.querySelector('#vault-search').addEventListener('input', (e) => {
      filters.vaultQuery = e.target.value;
      renderVault(container);
      const inp = container.querySelector('#vault-search');
      if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
    });

    container.querySelectorAll('[data-vtype]').forEach((b) => {
      b.addEventListener('click', () => { filters.vaultType = b.dataset.vtype; renderVault(container); });
    });
    container.querySelectorAll('[data-vstatus]').forEach((b) => {
      b.addEventListener('click', () => { filters.vaultStatus = b.dataset.vstatus; renderVault(container); });
    });

    container.querySelectorAll('[data-open-review]').forEach((b) => {
      b.addEventListener('click', () => {
        const it = st.vault.find((x) => x.id === b.dataset.openReview);
        filters.vaultReviewId = filters.vaultReviewId === b.dataset.openReview ? null : b.dataset.openReview;
        filters.vaultReviewStars = it?.rating || 0;
        filters.vaultReviewDraft = it?.takeaway || '';
        renderVault(container);
      });
    });
    container.querySelectorAll('[data-close-review]').forEach((b) => {
      b.addEventListener('click', () => { filters.vaultReviewId = null; filters.vaultReviewDraft = ''; renderVault(container); });
    });
    container.querySelectorAll('[data-vault-review-form] input[name="note"]').forEach((inp) => {
      inp.addEventListener('input', () => { filters.vaultReviewDraft = inp.value; });
    });
    container.querySelectorAll('[data-rev-star]').forEach((b) => {
      b.addEventListener('click', () => {
        filters.vaultReviewStars = Number(b.dataset.revStar);
        renderVault(container);
      });
    });
    container.querySelectorAll('[data-vault-review-form]').forEach((frm) => {
      frm.addEventListener('submit', (e) => {
        e.preventDefault();
        const id = frm.dataset.vaultReviewForm;
        const noteVal = new FormData(frm).get('note').trim();
        const chosenStars = filters.vaultReviewStars;
        let savedItem = null;
        filters.vaultReviewId = null;
        filters.vaultReviewStars = 0;
        filters.vaultReviewDraft = '';
        S.mutate((s) => {
          const item = s.vault.find((x) => x.id === id);
          if (!item) return;
          item.takeaway = noteVal;
          if (chosenStars > 0) item.rating = chosenStars;
          savedItem = Object.assign({}, item);
        });
        if (savedItem && savedItem.rating > 0) {
          syncVaultItemToTaste(savedItem, savedItem.rating, noteVal);
          window.AtelierUI.toast(`★ Saved review for "${savedItem.title}" & synced to Taste Brain!`);
        } else {
          window.AtelierUI.toast('Review note saved! Tap ★ anytime to sync it to your Taste Brain.');
        }
      });
    });

    container.querySelectorAll('[data-rate-vault]').forEach((b) => {
      b.addEventListener('click', () => {
        const id = b.dataset.rateVault;
        const stars = Number(b.dataset.stars);
        const existing = st.vault.find((x) => x.id === id);
        if (!existing) return;
        filters.vaultReviewId = id;
        filters.vaultReviewStars = stars;
        filters.vaultReviewDraft = existing.takeaway || '';
        let updatedItem = null;
        S.mutate((s) => {
          const item = s.vault.find((x) => x.id === id);
          if (item) {
            item.rating = stars;
            updatedItem = Object.assign({}, item);
          }
        });
        if (updatedItem) {
          syncVaultItemToTaste(updatedItem, stars, updatedItem.takeaway || '');
          window.AtelierUI.toast(`★ Rated "${updatedItem.title}" ${stars}/5 & synced to Taste Brain!`);
        }
      });
    });

    container.querySelectorAll('[data-status-vault]').forEach((sel) => {
      sel.addEventListener('change', () => {
        const id = sel.dataset.statusVault;
        const nextStatus = sel.value;
        const existing = st.vault.find((x) => x.id === id);
        if (nextStatus === 'Completed' && existing) {
          filters.vaultReviewId = id;
          filters.vaultReviewStars = existing.rating || 0;
          filters.vaultReviewDraft = existing.takeaway || '';
        }
        let completedItem = null;
        S.mutate((s) => {
          const item = s.vault.find((x) => x.id === id);
          if (!item) return;
          item.status = nextStatus;
          if (nextStatus === 'Active') {
            pinVaultToCurrentlyInto(s, item);
            window.AtelierUI.toast(`Pinned "${item.title}" to Currently Into! 📌`);
          } else if (nextStatus === 'Completed') {
            item.completedDate = S.prettyDate();
            completedItem = Object.assign({}, item);
          }
        });
        if (completedItem) {
          if (completedItem.rating > 0) syncVaultItemToTaste(completedItem);
          window.AtelierUI.toast(`Completed "${completedItem.title}"! Drop a quick ★ & review below to tune your Taste Brain.`);
        }
      });
    });

    container.querySelectorAll('[data-send-spark]').forEach((b) => {
      b.addEventListener('click', () => {
        const item = st.vault.find((x) => x.id === b.dataset.sendSpark);
        if (!item) return;
        S.mutate((s) => {
          s.sparks.unshift({
            id: S.uid('spk'),
            text: item.takeaway || `Explore ideas inspired by ${item.title}`,
            medium: item.type === 'Book' ? 'Writing' : 'Art',
            source: item.title,
            date: S.todayISO()
          });
        });
        window.AtelierUI.toast(`Sent "${item.title}" takeaway to Creative Studio! ✨`);
      });
    });

    container.querySelectorAll('[data-gift-vault]').forEach((b) => {
      b.addEventListener('click', () => {
        const item = st.vault.find((x) => x.id === b.dataset.giftVault);
        if (!item) return;
        window.AtelierUI?.openSendPick?.({
          title: item.title,
          kind: item.type || 'Pick',
          sub: item.progress || '',
          note: item.takeaway || ''
        });
      });
    });

    container.querySelectorAll('[data-del-vault]').forEach((b) => {
      b.addEventListener('click', () => {
        const id = b.dataset.delVault;
        if (filters.vaultRoulettePick === id) filters.vaultRoulettePick = null;
        if (filters.vaultReviewId === id) {
          filters.vaultReviewId = null;
          filters.vaultReviewStars = 0;
          filters.vaultReviewDraft = '';
        }
        S.mutate((s) => { s.vault = s.vault.filter((x) => x.id !== id); });
      });
    });

    container.querySelector('#form-add-vault')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const type = fd.get('type');
      const status = fd.get('status');
      const title = fd.get('title').trim();
      const takeaway = fd.get('takeaway').trim();
      const pillar = (type === 'Book' || type === 'Course') ? 'mind' : 'culture';
      const newId = S.uid('vlt');
      filters.showAddVault = false;
      if (status === 'Completed') {
        filters.vaultReviewId = newId;
        filters.vaultReviewStars = 0;
        filters.vaultReviewDraft = takeaway;
      }
      S.mutate((s) => {
        const item = {
          id: newId,
          type,
          pillar,
          title,
          status,
          progress: fd.get('progress').trim() || (status === 'Completed' ? 'Done' : 'Started'),
          rating: 0,
          takeaway
        };
        if (status === 'Completed') item.completedDate = S.prettyDate();
        s.vault.unshift(item);
        if (status === 'Active') pinVaultToCurrentlyInto(s, item);
      });
      window.AtelierUI.toast(
        status === 'Active' ? `Added & pinned "${title}" to Currently Into! 📌`
          : status === 'Completed' ? `Added "${title}" as Completed — drop a ★ below to tune your Taste Brain!`
            : 'Added to Books, Film & Games!'
      );
    });
  }

  window.AtelierModuleViews = {
    renderStudio,
    renderBody,
    renderVault,
    openVaultTab: (tab) => { filters.vaultTab = tab; },
    openVaultReview: (id, draft = '') => {
      filters.vaultTab = 'library';
      filters.vaultType = 'All';
      filters.vaultStatus = 'All';
      filters.vaultQuery = '';
      filters.vaultReviewId = id;
      filters.vaultReviewStars = 0;
      filters.vaultReviewDraft = draft || '';
    },
    openBodyTab: (tab) => { filters.bodyTab = ['sports', 'tactics', 'learn'].includes(tab) ? tab : 'sports'; },
    resetSportsScoreCache
  };
})();

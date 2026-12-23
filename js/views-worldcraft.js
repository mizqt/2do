/* =========================================================
   My Atelier — Play & Worldcraft Hub
   1. 🗺️ Procedural Fantasy Mapmaker & Lore Pin Builder
   2. 🌍 Playable Geo-Detective (3-Clue World Mystery Game)
   3. 🍜 Food & Neighborhood Field Journal (Mini Zine)
   4. 🎬 Filmography & Soundtrack Micro-Review Tracker
   ========================================================= */

(function () {
  const S = window.AtelierStore;
  const esc = S.escapeHTML;

  const DAILY_MINI_KEY = 'atelier_daily_minigames_v1';

  function localDayNumber() {
    const now = new Date();
    return Math.floor((new Date(now.getFullYear(), now.getMonth(), now.getDate()) - new Date(2020, 0, 1)) / 86400000);
  }

  function daySeed(salt = 0) {
    const d = localDayNumber();
    return Math.abs(Math.imul(d + 17 + salt * 31, 2654435761) >>> 0);
  }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function seededShuffle(arr, seed) {
    const out = arr.slice();
    const rng = mulberry32(seed);
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = out[i]; out[i] = out[j]; out[j] = tmp;
    }
    return out;
  }

  function formatMiniResetCountdown() {
    const now = new Date();
    const nextMid = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0);
    const diffMs = Math.max(0, nextMid.getTime() - now.getTime());
    const mins = Math.ceil(diffMs / 60000);
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return h > 0 ? `Resets in ${h}h ${m}m` : `Resets in ${m}m`;
  }

  const ui = {
    tab: S.getNavPref('wcTab', 'map'), // 'map' | 'codex' | 'geo' | 'zine' | 'film'
    selectedIcon: '🗼',
    pendingPin: null, // { x, y }
    selectedPinId: null,
    activeCodexId: null,
    codexEditing: false,
    codexQuery: '',
    timelineFilter: 'All',
    activeDay: '',
    dailyDecks: { geo: [], chrono: [], clues: [] },
    dailyState: null,
    geoPos: 0,       // 0 = Today's Daily Case, 1+ = Bonus Practice
    geoCluesShown: 1,
    geoAnswered: null,
    miniTab: S.getNavPref('miniTab', 'geo'), // 'scoundrel' | 'geo' | 'chrono' | 'clues'
    chronoPos: 0,    // 0 = Today's Daily Timeline, 1+ = Bonus Practice
    chronoOrder: null,
    chronoChecked: false,
    chronoSel: -1,
    cluePos: 0,      // 0 = Today's Daily 3-Clue Guess, 1+ = Bonus Practice
    clueShown: 1,
    clueAnswered: null,
    scoundrel: null, // Scoundrel 44-card solo dungeon state
    zineDraftPhoto: ''
  };

  /* --- SCOUNDREL: Iconic Solo 52-Card Dungeon Crawler --- */
  function createScoundrelDeck(seed = null) {
    const deck = [];
    const face = (v) => v === 11 ? 'J' : v === 12 ? 'Q' : v === 13 ? 'K' : v === 14 ? 'A' : String(v);
    // Spades & Clubs: Monsters (2..14)
    ['♠', '♣'].forEach((suit) => {
      for (let v = 2; v <= 14; v++) deck.push({ id: `${suit}${v}`, suit, val: v, rank: face(v), kind: 'monster' });
    });
    // Diamonds: Weapons (2..10)
    for (let v = 2; v <= 10; v++) deck.push({ id: `♦${v}`, suit: '♦', val: v, rank: face(v), kind: 'weapon' });
    // Hearts: Potions (2..10)
    for (let v = 2; v <= 10; v++) deck.push({ id: `♥${v}`, suit: '♥', val: v, rank: face(v), kind: 'potion' });
    const rng = seed !== null ? mulberry32(seed) : Math.random;
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = deck[i]; deck[i] = deck[j]; deck[j] = tmp;
    }
    return deck;
  }

  function startScoundrel(isDaily = true) {
    const seed = isDaily ? daySeed(97) : null;
    const deck = createScoundrelDeck(seed);
    const room = deck.splice(0, 4);
    ui.scoundrel = {
      isDaily,
      day: S.todayISO(),
      deck,
      room,
      hp: 20,
      maxHp: 20,
      weapon: null,      // number or null
      lastSlain: null,   // monster val last slain by current weapon
      healedThisRoom: false,
      actedThisRoom: false,
      avoidedPrev: false,
      roomsCleared: 0,
      status: 'playing', // 'playing' | 'won' | 'lost'
      log: isDaily
        ? `📅 Today’s Daily Dungeon (${S.prettyDate()})! Clear 3 of the 4 cards in each room.`
        : 'A fresh random 44-card dungeon opens before you. Clear 3 of the 4 cards in each room!'
    };
  }

  function advanceScoundrelIfReady(sc) {
    if (sc.hp <= 0) {
      sc.hp = 0;
      sc.status = 'lost';
      sc.log = `Defeated with ${sc.deck.length + sc.room.length} dungeon cards left. Try another run!`;
      return;
    }
    if (sc.deck.length === 0 && sc.room.length === 0) {
      sc.status = 'won';
      sc.log = `🏆 VICTORY! You survived the entire ${sc.isDaily ? 'Daily ' : ''}Scoundrel dungeon with ${sc.hp} HP remaining!`;
      if (sc.isDaily && ui.dailyState) {
        ui.dailyState.solved.scoundrel = true;
        saveDailyMiniState();
      }
      S.mutate(() => { ensureWC().geoScore = (ensureWC().geoScore || 0) + 50; });
      return;
    }
    if (sc.room.length <= 1 && sc.deck.length > 0) {
      const need = Math.min(4 - sc.room.length, sc.deck.length);
      sc.room.push(...sc.deck.splice(0, need));
      sc.healedThisRoom = false;
      sc.actedThisRoom = false;
      sc.avoidedPrev = false;
      sc.roomsCleared += 1;
    }
  }

  function renderScoundrelGame(host, wc) {
    syncDailyMiniGames();
    if (!ui.scoundrel || (ui.scoundrel.isDaily && ui.scoundrel.day !== S.todayISO())) startScoundrel(true);
    const sc = ui.scoundrel;
    const canAvoid = sc.status === 'playing' && !sc.actedThisRoom && !sc.avoidedPrev && sc.room.length === 4 && sc.deck.length > 0;
    const canUseWeaponOn = (card) => sc.weapon !== null && (sc.lastSlain === null || card.val < sc.lastSlain);

    host.innerHTML = `
      <section class="card" style="border-color:var(--craft);">
        <div class="card-header" style="flex-wrap:wrap;">
          <div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
              <span class="pill pill-craft">${sc.isDaily ? '📅 Daily Scoundrel Dungeon' : '🎲 Random Scoundrel Run'}</span>
              ${ui.dailyState?.solved?.scoundrel ? '<span class="pill pill-body">✓ Daily Cleared</span>' : ''}
            </div>
            <h2 class="card-title" style="margin-top:6px;">Room #${sc.roomsCleared + 1} · ${sc.deck.length} Cards Left</h2>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
            <button type="button" class="btn btn-xs" id="btn-sc-avoid" ${canAvoid ? '' : 'disabled'} title="Put all 4 cards on the bottom of the deck (cannot avoid two rooms in a row)">🏃 Avoid Room</button>
            <button type="button" class="btn btn-xs" id="btn-sc-daily" title="Play today's seeded daily 44-card dungeon">📅 Daily Deal</button>
            <button type="button" class="btn btn-primary btn-xs" id="btn-sc-reset">🎲 Random Deal</button>
          </div>
        </div>

        <div class="vitals-row" style="gap:10px;margin-bottom:14px;">
          <div class="vital-box" style="border-color:var(--culture);">
            <div class="field-label">❤️ HP</div>
            <div class="vital-val" style="color:${sc.hp <= 6 ? 'var(--culture)' : 'var(--body)'};">${sc.hp} / ${sc.maxHp}</div>
          </div>
          <div class="vital-box" style="border-color:var(--craft);">
            <div class="field-label">⚔️ Equipped Weapon</div>
            <div class="vital-val">${sc.weapon !== null ? `♦${sc.weapon}` : 'Barehanded'}</div>
          </div>
          <div class="vital-box" style="border-color:var(--mind);">
            <div class="field-label">💀 Weapon Limit</div>
            <div class="vital-val" style="font-size:15px;">${sc.weapon === null ? '—' : (sc.lastSlain === null ? 'Any Monster' : `< ${sc.lastSlain}`)}</div>
          </div>
        </div>

        <div class="oracle-answer-box" style="margin-bottom:14px;padding:10px 14px;border-color:${sc.status === 'won' ? 'var(--body)' : sc.status === 'lost' ? 'var(--culture)' : 'var(--border-strong)'};">
          <strong style="font-size:13.5px;">${esc(sc.log)}</strong>
        </div>

        <div class="sc-room">
          ${sc.room.map((card, idx) => {
            const isRed = card.suit === '♥' || card.suit === '♦';
            const useWep = card.kind === 'monster' && canUseWeaponOn(card);
            const wepDmg = useWep ? Math.max(0, card.val - sc.weapon) : card.val;
            const roleLabel = card.kind === 'monster' ? `Monster (${card.val} dmg)` : card.kind === 'weapon' ? `Weapon (${card.val} atk)` : `Potion (+${card.val} HP)`;
            return `
              <div class="sc-card ${isRed ? 'sc-red' : 'sc-dark'}">
                <div class="sc-corner">${card.rank}${card.suit}</div>
                <div class="sc-center">${card.suit}</div>
                <div class="sc-role">${roleLabel}</div>
                ${sc.status === 'playing' ? (
                  card.kind === 'monster' ? `
                    <div class="sc-actions">
                      ${useWep ? `<button type="button" class="btn btn-primary btn-xs" data-sc-act="${idx}|weapon">⚔️ Fight (−${wepDmg} HP)</button>` : ''}
                      <button type="button" class="btn btn-xs" data-sc-act="${idx}|bare">👊 Bare (−${card.val} HP)</button>
                    </div>
                  ` : `
                    <div class="sc-actions">
                      <button type="button" class="btn btn-primary btn-xs" data-sc-act="${idx}|take">
                        ${card.kind === 'weapon' ? '⚔️ Equip' : (sc.healedThisRoom ? '💧 Discard (1/room)' : '❤️ Drink')}
                      </button>
                    </div>
                  `
                ) : ''}
              </div>
            `;
          }).join('')}
        </div>

        <p class="text-muted" style="font-size:12px;margin:12px 0 0;line-height:1.5;">
          <strong>Rules:</strong> ♠♣ Monsters deal damage · ♦ Weapons reduce damage (but each weapon can only slay progressively <em>smaller</em> monsters after its first kill!) · ♥ Potions heal (1 per room, max 20 HP). Clear 3 cards to enter the next room!
        </p>
      </section>
    `;

    host.querySelector('#btn-sc-daily').addEventListener('click', () => { startScoundrel(true); renderScoundrelGame(host, wc); });
    host.querySelector('#btn-sc-reset').addEventListener('click', () => { startScoundrel(false); renderScoundrelGame(host, wc); });
    const avoidBtn = host.querySelector('#btn-sc-avoid');
    if (avoidBtn && canAvoid) {
      avoidBtn.addEventListener('click', () => {
        sc.deck.push(...sc.room);
        sc.room = sc.deck.splice(0, Math.min(4, sc.deck.length));
        sc.avoidedPrev = true;
        sc.actedThisRoom = false;
        sc.healedThisRoom = false;
        sc.log = 'You slipped past the room—those 4 cards wait at the bottom of the dungeon!';
        renderScoundrelGame(host, wc);
      });
    }
    host.querySelectorAll('[data-sc-act]').forEach((b) => {
      b.addEventListener('click', () => {
        if (sc.status !== 'playing') return;
        const [idxStr, mode] = b.dataset.scAct.split('|');
        const idx = Number(idxStr);
        const card = sc.room[idx];
        if (!card) return;
        sc.room.splice(idx, 1);
        sc.actedThisRoom = true;

        if (card.kind === 'weapon') {
          sc.weapon = card.val;
          sc.lastSlain = null;
          sc.log = `Equipped ♦${card.val} weapon! Ready for battle.`;
        } else if (card.kind === 'potion') {
          if (sc.healedThisRoom) {
            sc.log = `Discarded ♥${card.val} (only 1 potion heals per room).`;
          } else {
            const before = sc.hp;
            sc.hp = Math.min(sc.maxHp, sc.hp + card.val);
            sc.healedThisRoom = true;
            sc.log = `Drank ♥${card.val} potion (+${sc.hp - before} HP).`;
          }
        } else if (card.kind === 'monster') {
          if (mode === 'weapon' && canUseWeaponOn(card)) {
            const dmg = Math.max(0, card.val - sc.weapon);
            sc.hp -= dmg;
            sc.lastSlain = card.val;
            sc.log = `Slew ${card.rank}${card.suit} with ♦${sc.weapon} (${dmg ? `−${dmg} HP` : 'no damage!'}). Weapon now hits monsters < ${card.val}.`;
          } else {
            sc.hp -= card.val;
            sc.log = `Fought ${card.rank}${card.suit} barehanded (−${card.val} HP).`;
          }
        }
        advanceScoundrelIfReady(sc);
        renderScoundrelGame(host, wc);
      });
    });
  }

  const CHRONO_ROUNDS = [
    {
      theme: 'History & Sports',
      items: [
        { year: 1891, label: 'James Naismith invents Basketball with peach baskets' },
        { year: 1930, label: 'Uruguay hosts and wins the very first FIFA World Cup' },
        { year: 1950, label: 'First Formula 1 World Championship race at Silverstone' },
        { year: 1969, label: 'Apollo 11 lands the first humans on the Moon' }
      ]
    },
    {
      theme: 'Nusantara & World History',
      items: [
        { year: 825,  label: 'Borobudur temple completed in Central Java' },
        { year: 1293, label: 'Founding of the Majapahit Empire in East Java' },
        { year: 1667, label: 'Dutch trade Manhattan for the nutmeg island of Run' },
        { year: 1815, label: 'Mount Tambora erupts, causing the Year Without a Summer' }
      ]
    },
    {
      theme: 'Cinema & Games',
      items: [
        { year: 1974, label: 'Original Dungeons & Dragons tabletop box set releases' },
        { year: 1989, label: 'Studio Ghibli releases Kiki’s Delivery Service' },
        { year: 2001, label: 'Spirited Away debuts in Japanese theaters' },
        { year: 2014, label: 'Whiplash electrifies Sundance and wins 3 Oscars' }
      ]
    },
    {
      theme: 'Sports Underdogs & Legends',
      items: [
        { year: 1904, label: 'The chaotic St. Louis Olympic Marathon takes place' },
        { year: 1993, label: 'First Ultimate Fighting Championship (UFC 1) event' },
        { year: 2002, label: 'Oakland A’s “Moneyball” 20-game winning streak' },
        { year: 2016, label: 'Leicester City completes the 5,000-to-1 Premier League miracle' }
      ]
    },
    {
      theme: 'Tech & Culture',
      items: [
        { year: 1440, label: 'Johannes Gutenberg develops the movable-type printing press' },
        { year: 1977, label: 'Voyager 1 launches toward interstellar space' },
        { year: 1989, label: 'Tim Berners-Lee proposes the World Wide Web' },
        { year: 2009, label: 'Minecraft early alpha first released to players' }
      ]
    },
    {
      theme: 'Video Game Milestones',
      items: [
        { year: 1984, label: 'Alexey Pajitnov creates Tetris in Moscow' },
        { year: 1995, label: 'Chrono Trigger debuts on the Super Nintendo' },
        { year: 2011, label: 'Dark Souls launches and reshapes action RPG design' },
        { year: 2020, label: 'Supergiant Games launches Hades 1.0' }
      ]
    },
    {
      theme: 'Football / Soccer History',
      items: [
        { year: 1863, label: 'The Football Association codifies modern soccer rules in London' },
        { year: 1955, label: 'Inaugural European Cup (now UEFA Champions League) kicks off' },
        { year: 1992, label: 'The English Premier League launches its first season' },
        { year: 2022, label: 'Argentina defeats France on penalties in Lusail’s World Cup final' }
      ]
    },
    {
      theme: 'Basketball Eras',
      items: [
        { year: 1946, label: 'First NBA season tips off (originally as the BAA)' },
        { year: 1979, label: 'NBA adopts the 3-point line from the ABA' },
        { year: 1992, label: 'The Olympic “Dream Team” takes Barcelona by storm' },
        { year: 2011, label: 'Dirk Nowitzki leads the Dallas Mavericks to an underdog title' }
      ]
    },
    {
      theme: 'Space Exploration',
      items: [
        { year: 1957, label: 'Sputnik 1 becomes humanity’s first artificial satellite' },
        { year: 1961, label: 'Yuri Gagarin completes the first crewed orbit of Earth' },
        { year: 1990, label: 'Hubble Space Telescope deploys into low Earth orbit' },
        { year: 2021, label: 'James Webb Space Telescope launches on Christmas Day' }
      ]
    },
    {
      theme: 'Music & Vinyl Eras',
      items: [
        { year: 1959, label: 'Miles Davis records the modal jazz classic Kind of Blue' },
        { year: 1979, label: 'Sony introduces the portable TPS-L2 Walkman' },
        { year: 2001, label: 'Daft Punk releases Discovery' },
        { year: 2003, label: 'Nujabes releases Metaphorical Music, shaping lo-fi hip-hop' }
      ]
    },
    {
      theme: 'Ancient Wonders & Empires',
      items: [
        { year: -2560, label: 'Great Pyramid of Giza completed in Egypt (~2560 BCE)' },
        { year: -312,  label: 'Nabataeans establish Petra as a desert trade hub (~312 BCE)' },
        { year: 80,    label: 'The Roman Colosseum opens in Rome' },
        { year: 1150,  label: 'Angkor Wat rises in Cambodia (~1150 CE)' }
      ]
    },
    {
      theme: 'Anime Classics',
      items: [
        { year: 1988, label: 'Akira transforms hand-drawn cyberpunk animation' },
        { year: 1993, label: 'Slam Dunk TV anime ignites a basketball boom across Asia' },
        { year: 1998, label: 'Cowboy Bebop premieres with Yoko Kanno’s jazz soundtrack' },
        { year: 2014, label: 'Haikyu!! debuts its first volleyball season' }
      ]
    },
    {
      theme: 'Food & Coffee Origins',
      items: [
        { year: 1555, label: 'First recorded coffeehouses open in Istanbul' },
        { year: 1696, label: 'Dutch colonists plant the first Java coffee trees near Batavia' },
        { year: 1958, label: 'Momofuku Ando invents instant ramen (Chikin Ramen) in Japan' },
        { year: 1971, label: 'First Starbucks coffee bean shop opens at Pike Place Market' }
      ]
    },
    {
      theme: 'Scientific Breakthroughs',
      items: [
        { year: 1687, label: 'Isaac Newton publishes Principia Mathematica' },
        { year: 1859, label: 'Charles Darwin publishes On the Origin of Species' },
        { year: 1928, label: 'Alexander Fleming accidentally discovers penicillin' },
        { year: 1953, label: 'Double-helix structure of DNA is published' }
      ]
    },
    {
      theme: 'Motorsport Milestones',
      items: [
        { year: 1923, label: 'First 24 Hours of Le Mans endurance race runs in France' },
        { year: 1929, label: 'Inaugural Monaco Grand Prix winds through Monte Carlo streets' },
        { year: 1976, label: 'James Hunt and Niki Lauda duel in F1’s dramatic title finale' },
        { year: 1988, label: 'Ayrton Senna wins his first Formula 1 World Championship' }
      ]
    },
    {
      theme: 'Board Games & TTRPGs',
      items: [
        { year: 1935, label: 'Monopoly is published commercially by Parker Brothers' },
        { year: 1993, label: 'Magic: The Gathering invents the trading card game genre' },
        { year: 1995, label: 'The Settlers of Catan kicks off modern Eurogame design' },
        { year: 2017, label: 'Blades in the Dark popularizes Progress Clocks in TTRPGs' }
      ]
    },
    {
      theme: 'Great Architecture',
      items: [
        { year: 537,  label: 'Hagia Sophia’s vast dome opens in Constantinople' },
        { year: 1436, label: 'Brunelleschi finishes Florence Cathedral’s brick dome' },
        { year: 1648, label: 'The Taj Mahal mausoleum is completed in Agra' },
        { year: 1973, label: 'Sydney Opera House officially opens on Bennelong Point' }
      ]
    },
    {
      theme: 'Combat Sports & Martial Arts',
      items: [
        { year: 1882, label: 'Jigoro Kano founds Kodokan Judo in Tokyo' },
        { year: 1974, label: 'Muhammad Ali wins “The Rumble in the Jungle” in Kinshasa' },
        { year: 1997, label: 'PRIDE Fighting Championships holds its first event in Tokyo Dome' },
        { year: 2020, label: 'Khabib Nurmagomedov retires undefeated at 29–0' }
      ]
    },
    {
      theme: 'Esports History',
      items: [
        { year: 1998, label: 'StarCraft launches and sparks South Korea’s pro gaming leagues' },
        { year: 2011, label: 'Valve hosts the first $1 million Dota 2 International' },
        { year: 2013, label: 'Faker wins his first League of Legends World Championship' },
        { year: 2023, label: 'Esports debuts as an official medal event at the Asian Games' }
      ]
    },
    {
      theme: 'Cinema Revolutions',
      items: [
        { year: 1895, label: 'Lumière brothers hold the first paid public movie screening' },
        { year: 1927, label: 'The Jazz Singer ushers in synchronized-sound “talkies”' },
        { year: 1995, label: 'Toy Story becomes the first fully computer-animated feature' },
        { year: 2019, label: 'Parasite becomes the first non-English film to win Best Picture' }
      ]
    }
  ];

  const THREE_CLUE_ROUNDS = [
    {
      category: 'Movie',
      answer: 'Whiplash',
      choices: ['Whiplash', 'La La Land', 'Black Swan', 'Soul'],
      clues: [
        'Shot in just 19 days after the director turned one explosive scene into a short film to fund the feature.',
        'Its famous recurring line asks whether the drummer is rushing or dragging the tempo.',
        'J. K. Simmons won an Oscar playing ruthless jazz conductor Terence Fletcher.'
      ],
      reveal: 'Damien Chazelle’s 2014 jazz thriller turned rehearsal-room obsession into one of the most intense endings in cinema.'
    },
    {
      category: 'Sports Miracle',
      answer: 'Leicester City (2015–16)',
      choices: ['Leicester City (2015–16)', 'Greece (Euro 2004)', 'Nottingham Forest (1978)', 'Porto (2004)'],
      clues: [
        'Bookmakers gave this squad 5,000-to-1 odds before the season started.',
        'Powered by relentless counter-attacks, a tireless French midfielder, and a striker who once played non-league football.',
        'Managed by Claudio Ranieri, they shocked England by lifting the Premier League trophy.'
      ],
      reveal: 'N’Golo Kanté, Riyad Mahrez, and Jamie Vardy led arguably the wildest underdog title in modern sports history.'
    },
    {
      category: 'Video Game',
      answer: 'Balatro',
      choices: ['Balatro', 'Slay the Spire', 'Hades', 'Inscryption'],
      clues: [
        'Created by a solo developer who originally built it just to share with a few friends.',
        'You bend the rules of a classic card game using 150 eccentric modifiers, Tarot cards, and Planet cards.',
        'Combining Jokers to turn a humble pair into millions of chips made it an instant 2024 indie obsession.'
      ],
      reveal: 'LocalThunk’s poker-roguelike proved pure synergy theorycrafting and juicy sound design can be endlessly replayable.'
    },
    {
      category: 'Sports Legend',
      answer: 'Ayrton Senna',
      choices: ['Ayrton Senna', 'Niki Lauda', 'Michael Schumacher', 'Lewis Hamilton'],
      clues: [
        'Famous for an uncanny sixth sense in torrential rain, lapping rivals in treacherous wet conditions.',
        'At Monaco in 1988, he described feeling as if he were driving in a tunnel beyond conscious thought.',
        'Three-time Brazilian Formula 1 World Champion whose rivalry with Alain Prost defined an era.'
      ],
      reveal: 'The 2010 documentary "Senna" captures his fierce intensity and unmatched wet-weather mastery.'
    },
    {
      category: 'Ancient Wonder',
      answer: 'Antikythera Mechanism',
      choices: ['Antikythera Mechanism', 'Rosetta Stone', 'Phaistos Disc', 'Astrolabe of Toledo'],
      clues: [
        'Sponge divers pulled this corroded bronze lump from a Roman-era shipwreck off a tiny Greek island in 1901.',
        'X-rays revealed over 30 precision interlocking gears hidden inside.',
        'Built around 100 BCE to predict eclipses and count down the 4-year cycle of the ancient Olympics.'
      ],
      reveal: 'Often called the world’s first analog computer—nothing mechanically comparable appeared again for over a thousand years.'
    },
    {
      category: 'Anime Film',
      answer: 'Spirited Away',
      choices: ['Spirited Away', 'Howl’s Moving Castle', 'Your Name', 'Princess Mononoke'],
      clues: [
        'Features a quiet, wordless train journey across a flooded sea that has inspired countless indie games.',
        'A bathhouse for weary spirits is run by a witch who steals the names of her workers.',
        'Hayao Miyazaki’s 2001 masterpiece following 10-year-old Chihiro and the masked spirit No-Face.'
      ],
      reveal: 'Paired with Joe Hisaishi’s unforgettable score, it remains the only hand-drawn non-English film to win Best Animated Feature.'
    },
    {
      category: 'Sport',
      answer: 'Bouldering',
      choices: ['Bouldering', 'Parkour', 'Slacklining', 'Fencing'],
      clues: [
        'Every route on the wall is literally called a "problem," and planning your sequence is called "reading beta."',
        'Uses no ropes or harnesses—just chalk, sticky rubber shoes, and thick crash pads underneath.',
        'Graded from V0 for beginners up to V17, blending gymnastics, balance, and physical puzzle-solving.'
      ],
      reveal: 'Indoor bouldering turns climbing into build-crafting for your own body!'
    },
    {
      category: 'Video Game',
      answer: 'Hades',
      choices: ['Hades', 'Dead Cells', 'Bastion', 'Hollow Knight'],
      clues: [
        'Dying isn’t a setback—it returns you to a bustling hub where characters react to how you fell and advance the story.',
        'Olympian gods offer glowing Boons that combine into wild Duo synergies for six infernal weapons.',
        'Supergiant Games’ roguelike stars Prince Zagreus fighting his way out of the Greek Underworld.'
      ],
      reveal: 'With over 20,000 voice lines, Hades turned failure loops into one of gaming’s sharpest storytelling engines.'
    },
    {
      category: 'Video Game',
      answer: 'Hollow Knight',
      choices: ['Hollow Knight', 'Ori and the Blind Forest', 'Celeste', 'Blasphemous'],
      clues: [
        'Built by a tiny 3-person Australian studio using hand-drawn 2D art and haunting piano-and-strings music.',
        'You navigate a ruined subterranean insect kingdom with a compass charm, a nail, and a map-maker humming nearby.',
        'Its melancholic underground world is called Hallownest.'
      ],
      reveal: 'Team Cherry’s Metroidvania proved an atmospheric, interconnected world can feel huge without a single quest marker.'
    },
    {
      category: 'Video Game',
      answer: 'Elden Ring',
      choices: ['Elden Ring', 'Skyrim', 'The Witcher 3', 'Dragon’s Dogma'],
      clues: [
        'Its world lore was co-crafted by Hidetaka Miyazaki and A Song of Ice and Fire author George R. R. Martin.',
        'A towering luminous golden tree visible from almost everywhere acts as a natural landmark across the map.',
        'Players ride a spectral steed named Torrent across the Lands Between.'
      ],
      reveal: 'FromSoftware translated its tight dungeon combat into a vast open world driven by curiosity rather than map icons.'
    },
    {
      category: 'Video Game',
      answer: 'Shadow of the Colossus',
      choices: ['Shadow of the Colossus', 'Ico', 'Journey', 'Zelda: Breath of the Wild'],
      clues: [
        'Features almost no regular enemies—only a vast, silent forbidden land, a horse named Agro, and 16 towering encounters.',
        'You hold your sword aloft so focused beams of sunlight point toward your next target.',
        'Every boss is a living climbing puzzle of fur, stone, and glowing weak sigils.'
      ],
      reveal: 'Fumito Ueda’s 2005 PlayStation 2 masterpiece showed that emptiness and quiet atmosphere can tell an unforgettable tragedy.'
    },
    {
      category: 'Video Game',
      answer: 'Tetris',
      choices: ['Tetris', 'Pac-Man', 'Minesweeper', 'Breakout'],
      clues: [
        'Named by blending the Greek word for “four” with its inventor’s favorite sport, tennis.',
        'Created in 1984 on an Electronika 60 computer in Moscow before becoming the Game Boy’s killer pack-in title.',
        'Seven four-block shapes (tetrominoes) fall faster and faster until you clear horizontal lines.'
      ],
      reveal: 'Alexey Pajitnov’s pure geometric puzzle remains one of the best-selling and most psychologically sticky games ever made.'
    },
    {
      category: 'Movie',
      answer: 'Parasite',
      choices: ['Parasite', 'Memories of Murder', 'Oldboy', 'Minari'],
      clues: [
        'Uses architecture—specifically stairs, rain, and a semi-basement window—as a visual metaphor for class divide.',
        'Begins as a razor-sharp con-artist comedy before pivoting into a pitch-black basement thriller.',
        'Bong Joon-ho’s 2019 South Korean masterpiece became the first non-English film to win the Oscar for Best Picture.'
      ],
      reveal: 'Every frame of the Park family house was actually built from scratch on a soundstage so the camera could choreograph its vertical storytelling.'
    },
    {
      category: 'Animated Film',
      answer: 'Spider-Man: Into the Spider-Verse',
      choices: ['Spider-Man: Into the Spider-Verse', 'Arcane', 'Puss in Boots: The Last Wish', 'The Mitchells vs. the Machines'],
      clues: [
        'Animators deliberately animated the rookie hero at 12 frames per second (“on twos”) until he masters his powers and shifts to 24 fps.',
        'Uses halftone Ben-Day dots, comic speech bubbles, and chromatic aberration to look like a living comic book.',
        'Follows Brooklyn teenager Miles Morales taking his “leap of faith.”'
      ],
      reveal: 'Its painterly frame-rate storytelling broke the glossy CGI mold and reshaped modern animation across film and TV.'
    },
    {
      category: 'Anime',
      answer: 'Cowboy Bebop',
      choices: ['Cowboy Bebop', 'Samurai Champloo', 'Trigun', 'Ghost in the Shell'],
      clues: [
        'Each episode is called a “Session” and jumps effortlessly between noir, western, horror, and slapstick comedy.',
        'Anchored by Yoko Kanno and The Seatbelts’ electrifying big-band jazz opening theme, “Tank!”',
        'Follows bounty hunters Spike Spiegel, Jet Black, Faye Valentine, Ed, and a super-smart corgi named Ein.'
      ],
      reveal: 'Shinichirō Watanabe’s 26-episode space western ended with one of anime’s most iconic parting lines: “See you space cowboy...”'
    },
    {
      category: 'Anime',
      answer: 'Haikyu!!',
      choices: ['Haikyu!!', 'Slam Dunk', 'Blue Lock', 'Ping Pong the Animation'],
      clues: [
        'Treats every opponent squad with empathy and backstory instead of casting them as cartoon villains.',
        'Centers on an undersized middle blocker nicknamed “The Little Giant’s heir” and a genius setter perfecting a freak quick attack.',
        'Follows Karasuno High’s “flightless crows” soaring back to the Japanese volleyball nationals.'
      ],
      reveal: 'Haruichi Furudate’s obsession with realistic volleyball rotations, receive angles, and tempo makes every rally feel like chess at 100 km/h.'
    },
    {
      category: 'Sports Underdog',
      answer: '2011 Dallas Mavericks',
      choices: ['2011 Dallas Mavericks', '2004 Detroit Pistons', '2019 Toronto Raptors', '2014 San Antonio Spurs'],
      clues: [
        'Swept the defending back-to-back champion Lakers in the second round before facing a star-studded Miami superteam.',
        'Deployed clever zone defense schemes and lethal three-point shooting around a 7-foot German power forward.',
        'Dirk Nowitzki’s unstoppable one-legged fadeaway delivered one of the toughest championship runs in NBA history.'
      ],
      reveal: 'With only one active All-Star on the roster, Dallas knocked off Kobe Bryant, Kevin Durant, and LeBron James in a single playoff run.'
    },
    {
      category: 'Esports Legend',
      answer: 'Faker (Lee Sang-hyeok)',
      choices: ['Faker (Lee Sang-hyeok)', 's1mple', 'Daigo Umehara', 'Flash (Lee Young-ho)'],
      clues: [
        'Nicknamed “The Unkillable Demon King” after a legendary 2013 Zed-vs-Zed mirror outplay.',
        'Has stayed loyal to a single South Korean organization (SKT T1 / T1) for over a decade.',
        'Widely considered the greatest League of Legends mid-laner in history with multiple World Championship titles.'
      ],
      reveal: 'Even a decade after his rookie debut, Faker’s longevity, shot-calling, and clutch Worlds runs remain unmatched in esports.'
    },
    {
      category: 'MMA Legend',
      answer: 'Khabib Nurmagomedov',
      choices: ['Khabib Nurmagomedov', 'Georges St-Pierre', 'Jon Jones', 'Islam Makhachev'],
      clues: [
        'Grew up training sambo and wrestling in the mountains of Dagestan under his father Abdulmanap.',
        'Famously chained cage-side takedowns with relentless top-control pressure that broke opponents round by round.',
        'Retired as UFC Lightweight Champion with a spotless 29–0 professional MMA record.'
      ],
      reveal: 'Over 29 pro fights, “The Eagle” barely ever bled and lost only two official rounds in his entire UFC career.'
    },
    {
      category: 'Sports Miracle',
      answer: 'Miracle on Ice (1980)',
      choices: ['Miracle on Ice (1980)', 'Denmark Euro 1992', 'Japan 2015 Rugby World Cup', 'Buster Douglas vs. Tyson'],
      clues: [
        'A roster of American college amateurs with an average age of 21 faced a seasoned dynasty that had won four straight Olympic golds.',
        'Played at Lake Placid during the height of the Cold War, ending in a stunning 4–3 upset.',
        'Broadcaster Al Michaels famously shouted, “Do you believe in miracles? YES!”'
      ],
      reveal: 'Coach Herb Brooks conditioned the young US ice hockey squad relentlessly so they could out-skate the Soviet powerhouse in the third period.'
    },
    {
      category: 'Space Artifact',
      answer: 'Voyager Golden Record',
      choices: ['Voyager Golden Record', 'Pioneer Plaque', 'Arecibo Message', 'Rosetta Disk'],
      clues: [
        'Curated by a committee chaired by Carl Sagan and mounted on two spacecraft launched in 1977.',
        'Carries spoken greetings in 55 languages (including Indonesian and Javanese), whale songs, Bach, Chuck Berry, and Javanese gamelan.',
        'A 12-inch gold-plated copper phonograph disc now drifting in interstellar space beyond our solar system.'
      ],
      reveal: 'Its etched cover even includes a pulsar map showing extraterrestrials how to locate Earth—and a cartridge + needle to play it!'
    },
    {
      category: 'History Event',
      answer: '1815 Mount Tambora Eruption',
      choices: ['1815 Mount Tambora Eruption', '1883 Krakatoa Eruption', '79 CE Mount Vesuvius', '1991 Mount Pinatubo'],
      clues: [
        'Blasted over 1,200 meters off the top of a volcano on Sumbawa Island in Indonesia, heard 2,600 km away.',
        'Injected so much sulfate aerosol into the stratosphere that 1816 became known as the “Year Without a Summer.”',
        'Gloomy wet skies in Switzerland that summer trapped Mary Shelley indoors—inspiring her to write Frankenstein.'
      ],
      reveal: 'The largest volcanic eruption in recorded human history reshaped global weather, art, and literature from Indonesia to Europe.'
    },
    {
      category: 'Music Duo',
      answer: 'Daft Punk',
      choices: ['Daft Punk', 'Justice', 'Disclosure', 'The Chemical Brothers'],
      clues: [
        'Started out as a Paris indie-rock trio whose bad review called their music “a daft punky thrash.”',
        'Famous for hiding behind sleek chrome-and-gold robot helmets and staging a legendary glowing pyramid tour in 2007.',
        'French electronic duo behind “Around the World,” “One More Time,” and the Tron: Legacy score.'
      ],
      reveal: 'Thomas Bangalter and Guy-Manuel de Homem-Christo fused French house, funk sampling, and sci-fi theater across 28 iconic years.'
    },
    {
      category: 'Music Producer',
      answer: 'Nujabes',
      choices: ['Nujabes', 'J Dilla', 'Flying Lotus', 'MF DOOM'],
      clues: [
        'His stage name is simply his real Japanese name (Jun Seba) spelled backwards.',
        'Ran independent Shibuya record shops and blended warm jazz flute, piano loops, and boom-bap drums.',
        'Scored much of Samurai Champloo and became the spiritual godfather of modern lo-fi chillhop.'
      ],
      reveal: 'Tracks like “Aruarian Dance” and “Feather” still anchor millions of late-night study, art, and rain-walk playlists worldwide.'
    },
    {
      category: 'Food Icon',
      answer: 'Rendang',
      choices: ['Rendang', 'Massaman Curry', 'Rawon', 'Birria'],
      clues: [
        'Originates with the Minangkabau people of West Sumatra and was historically slow-cooked so travelers could carry it for weeks without spoiling.',
        'Not actually a soup or wet curry—coconut milk, lemongrass, galangal, and chilies are caramelized until the spices cling dry and dark to the meat.',
        'Frequently voted one of the most delicious dishes in the world.'
      ],
      reveal: 'True Minang rendang moves through three stages—gulai, kalio, and finally deep, toasted dry rendang—often taking 4+ hours of patient stirring.'
    },
    {
      category: 'Movie',
      answer: 'Everything Everywhere All at Once',
      choices: ['Everything Everywhere All at Once', 'The Matrix', 'Inception', 'Eternal Sunshine'],
      clues: [
        'Its dazzling multiverse visual effects were built largely by a core VFX team of just five friends using tutorials and off-the-shelf software.',
        'Characters “verse-jump” by doing something statistically bizarre, from eating lip balm to declaring love to an enemy.',
        'Follows laundromat owner Evelyn Wang (Michelle Yeoh) auditing taxes while fighting an existential everything bagel.'
      ],
      reveal: 'Directed by Daniel Kwan and Daniel Scheinert, it swept 7 Oscars by pairing absurdist kung-fu sci-fi with raw family tenderness.'
    },
    {
      category: 'Ancient Place',
      answer: 'Library of Alexandria',
      choices: ['Library of Alexandria', 'House of Wisdom (Baghdad)', 'Library of Pergamum', 'Nalanda University'],
      clues: [
        'Ships docking in this Egyptian port reportedly had to surrender any scrolls on board so scribes could copy them before returning the copies.',
        'Its chief librarian Eratosthenes calculated the circumference of the Earth using shadows in two cities and a stick.',
        'Built under the Ptolemaic dynasty in the 3rd century BCE to gather all human knowledge under one roof.'
      ],
      reveal: 'Rather than vanishing in one single fire, scholars believe the great library gradually declined over centuries of funding cuts and conflicts.'
    },
    {
      category: 'Video Game',
      answer: 'Chrono Trigger',
      choices: ['Chrono Trigger', 'Final Fantasy VI', 'EarthBound', 'Secret of Mana'],
      clues: [
        'Assembled a “Dream Team” featuring Dragon Quest’s Yuji Horii, Final Fantasy’s Hironobu Sakaguchi, and Dragon Ball’s Akira Toriyama.',
        'Eliminated random encounters and introduced Combo Techs, New Game+, and over a dozen distinct endings.',
        'A medieval fair teleportation accident sends a silent spiky-haired hero hopping from 65,000,000 BC to a ruined 2300 AD.'
      ],
      reveal: 'Released in 1995, Chrono Trigger’s tight pacing and Yasunori Mitsuda’s melodies remain the gold standard for time-travel RPGs.'
    },
    {
      category: 'Anime & Manga',
      answer: 'Slam Dunk',
      choices: ['Slam Dunk', 'Kuroko’s Basketball', 'Hajime no Ippo', 'Ashita no Joe'],
      clues: [
        'Starts with a hot-headed red-haired delinquent joining his high school team purely to impress a girl—before genuinely falling in love with rebounds.',
        'Its creator Takehiko Inoue later founded a real scholarship sending Japanese student players to train in the United States.',
        'Follows Shohoku High’s underdog run led by Hanamichi Sakuragi and Kaede Rukawa.'
      ],
      reveal: 'The 2022 film The First Slam Dunk reimagined its climactic Sannoh game from Ryota Miyagi’s perspective with breathtaking court animation.'
    }
  ];

  const PIN_ICONS = ['🗼', '🏰', '⚓', '🌲', '⛰️', '🕯️', '❓', '🐉'];

  const GEO_CASES = [
    {
      answer: 'Yogyakarta, Indonesia',
      choices: ['Yogyakarta, Indonesia', 'Chiang Mai, Thailand', 'Hoi An, Vietnam', 'Penang, Malaysia'],
      lat: -7.7956, lon: 110.3695, zoom: 11,
      clues: [
        'Low tiled rooftops sit in the shadow of one of Earth’s most active conical volcanoes just to the north; scooters weave past batik workshops.',
        'At night, street stalls serve sweet jackfruit stew (gudeg) and charcoal-heated coffee (kopi joss) on woven mats along a famous avenue.',
        'Home to a living royal sultan’s palace (Kraton) and close to two colossal 9th-century stone temples: Borobudur and Prambanan.'
      ],
      reveal: 'Yogyakarta blends royal Javanese heritage, vibrant indie art & street-food culture, and dramatic volcanic geography.'
    },
    {
      answer: 'Reykjavík, Iceland',
      choices: ['Reykjavík, Iceland', 'Tromsø, Norway', 'Tórshavn, Faroe Islands', 'Nuuk, Greenland'],
      lat: 64.1466, lon: -21.9426, zoom: 11,
      clues: [
        'Corrugated-iron houses painted bright mustard, cobalt, and crimson line treeless coastal streets warmed underground by volcanic steam.',
        'Even in freezing snowstorms, locals gather in outdoor geothermal pools and grab hot dogs topped with crispy fried onions.',
        'The world’s northernmost capital of a sovereign state, crowned by a towering concrete church shaped like basalt lava columns.'
      ],
      reveal: 'Reykjavík runs almost entirely on geothermal & hydro energy, sitting right where the North American and Eurasian plates drift apart.'
    },
    {
      answer: 'Chefchaouen, Morocco',
      choices: ['Chefchaouen, Morocco', 'Jodhpur, India', 'Santorini, Greece', 'Valparaíso, Chile'],
      lat: 35.1688, lon: -5.2636, zoom: 13,
      clues: [
        'Steep cobbled stairways, arched doorways, and flower-pot-lined alleys are washed head-to-toe in powdery sky-blue and cobalt.',
        'Cats nap on woven wool rugs while the scent of fresh mint tea, warm flatbread, and mountain spices drifts from tiny doorways.',
        'Tucked high inside the Rif Mountains of North Africa, founded in 1471 as a small fortress town.'
      ],
      reveal: 'Known as the "Blue Pearl," Chefchaouen’s cobalt alleys reflect light softly and create one of the most dreamlike palettes on Earth.'
    },
    {
      answer: 'Kyoto, Japan',
      choices: ['Kyoto, Japan', 'Kanazawa, Japan', 'Gyeongju, South Korea', 'Tainan, Taiwan'],
      lat: 35.0116, lon: 135.7681, zoom: 12,
      clues: [
        'Dark cedar latticework townhouses sit beside narrow willow-lined canals; misty green hills wrap three sides of the city like a bowl.',
        'Thousands of vermilion gates wind up a forested mountain trail while quiet cafés serve whisked matcha and warm yuba tofu.',
        'Served as Japan’s imperial capital for over a thousand years (794–1868) and still holds more than 1,600 Buddhist temples.'
      ],
      reveal: 'Kyoto was intentionally laid out in a grid inspired by ancient Tang-dynasty Chang’an and preserves centuries of craft and garden architecture.'
    },
    {
      answer: 'Istanbul, Turkey',
      choices: ['Istanbul, Turkey', 'Athens, Greece', 'Lisbon, Portugal', 'Naples, Italy'],
      lat: 41.0082, lon: 28.9784, zoom: 11,
      clues: [
        'Commuter ferries cut constantly across a busy deep-blue strait while seagulls chase passengers tossing sesame bread rings.',
        'Spices, copper coffee pots, and glowing mosaic lamps fill one of the world’s oldest vaulted covered bazaars.',
        'The only major metropolis straddling both Europe and Asia—formerly Byzantium and Constantinople.'
      ],
      reveal: 'Istanbul’s Bosphorus Strait links the Black Sea to the Mediterranean, making it a 2,500-year crossroads of empires, food, and cats.'
    },
    {
      answer: 'Cusco, Peru',
      choices: ['Cusco, Peru', 'La Paz, Bolivia', 'Quito, Ecuador', 'Oaxaca, Mexico'],
      lat: -13.5319, lon: -71.9675, zoom: 12,
      clues: [
        'At 3,400 meters above sea level, thin crisp mountain air meets steep alleys lined with massive interlocking stone walls fitted without mortar.',
        'Locals sip warm coca tea for the altitude while colorful woven alpaca textiles brighten red-tiled colonial plazas.',
        'Once shaped like a giant puma and revered as the historic capital of the Inca Empire—gateway to Machu Picchu.'
      ],
      reveal: 'Inca stonework in Cusco is so precisely cut that even earthquakes leave the polygonal stone blocks locked tightly together.'
    },
    {
      answer: 'Baarle-Hertog / Baarle-Nassau',
      choices: ['Baarle-Hertog / Baarle-Nassau', 'Andorra la Vella', 'Gibraltar', 'San Marino'],
      lat: 51.443, lon: 4.931, zoom: 14,
      clues: [
        'White painted crosses and tiny steel studs cut straight across flat brick sidewalks, parking lots, and café patios.',
        'House numbers carry tiny national flags beside them because the country you live in depends strictly on where your front door opens.',
        'A quirky medieval land-swap left 26 jigsaw enclaves shared between Belgium and the Netherlands.'
      ],
      reveal: 'Baarle is the world’s most tangled international border—you can literally sip coffee in Belgium and walk to the bathroom in the Netherlands.'
    },
    {
      answer: 'Queenstown, New Zealand',
      choices: ['Queenstown, New Zealand', 'Banff, Canada', 'Interlaken, Switzerland', 'Bariloche, Argentina'],
      lat: -45.0312, lon: 168.6626, zoom: 11,
      clues: [
        'Jagged, snow-dusted peaks plunge straight into a lightning-bolt-shaped glacial lake of impossibly clear turquoise water.',
        'Hikers, mountain bikers, and bungee jumpers line up for legendary giant gourmet burgers after sunset.',
        'Set on the South Island’s Otago region—surrounded by landscapes famously used as Middle-earth in The Lord of the Rings.'
      ],
      reveal: 'Queenstown sits along Lake Wakatipu, whose 80 km basin actually rises and falls ~20 cm every 27 minutes due to a natural standing wave (seiche).'
    },
    {
      answer: 'Petra, Jordan',
      choices: ['Petra, Jordan', 'Luxor, Egypt', 'Persepolis, Iran', 'AlUla, Saudi Arabia'],
      lat: 30.3285, lon: 35.4444, zoom: 13,
      clues: [
        'You walk more than a kilometer down a towering, winding sandstone slot canyon that narrows to just a few meters wide.',
        'Ancient water engineers carved hidden terracotta pipes, dams, and cisterns directly into desert cliffs to supply lush gardens.',
        'Opens dramatically onto Al-Khazneh (“The Treasury”), a rose-red façade chiseled straight into solid rock by the Nabataeans.'
      ],
      reveal: 'Over 2,000 years ago, Petra grew wealthy taxing frankincense and spice caravans crossing the arid desert between Arabia and the Mediterranean.'
    },
    {
      answer: 'Venice, Italy',
      choices: ['Venice, Italy', 'Bruges, Belgium', 'Amsterdam, Netherlands', 'Dubrovnik, Croatia'],
      lat: 45.4408, lon: 12.3155, zoom: 12,
      clues: [
        'Not a single car drives down its narrow stone alleys; even ambulances, delivery vans, and garbage collectors are boats.',
        'Built across 118 tiny lagoon islands stitched together by over 400 arched footbridges and rested on millions of submerged alder timber piles.',
        'Famous for St. Mark’s Square, painted carnival masks, and an S-shaped Grand Canal.'
      ],
      reveal: 'Submerged in oxygen-poor lagoon mud, Venice’s centuries-old wooden foundation pilings actually mineralized over time and hardened almost like stone.'
    },
    {
      answer: 'Lisbon, Portugal',
      choices: ['Lisbon, Portugal', 'San Francisco, USA', 'Valparaíso, Chile', 'Porto, Portugal'],
      lat: 38.7223, lon: -9.1393, zoom: 12,
      clues: [
        'Vintage yellow streetcars screech around hairpin corners on seven steep hills while pastel houses gleam with hand-painted blue-and-white tiles.',
        'Melancholic acoustic guitar songs called fado drift out of tiny neighborhood taverns alongside warm custard tarts dusted with cinnamon.',
        'Overlooks the wide Tagus River estuary near Europe’s westernmost edge, linked by a towering red suspension bridge.'
      ],
      reveal: 'After the devastating 1755 earthquake, Lisbon pioneered some of Europe’s earliest earthquake-resistant wooden cage (“gaiola”) building frames.'
    },
    {
      answer: 'Prague, Czechia',
      choices: ['Prague, Czechia', 'Vienna, Austria', 'Kraków, Poland', 'Budapest, Hungary'],
      lat: 50.0755, lon: 14.4378, zoom: 12,
      clues: [
        'Nicknamed the “City of a Hundred Spires,” its cobbled Old Town curves around the wide Vltava River under a massive hilltop castle complex.',
        'Every hour on the hour, crowds gather beneath a 1410 astronomical clock to watch miniature wooden apostles march past tiny windows.',
        'Its famous 14th-century pedestrian stone bridge is lined with 30 dark Baroque statues.'
      ],
      reveal: 'Prague’s Orloj is the oldest astronomical clock in the world still operating—tracking zodiac positions, sunrise, and medieval Bohemian time.'
    },
    {
      answer: 'Samarkand, Uzbekistan',
      choices: ['Samarkand, Uzbekistan', 'Bukhara, Uzbekistan', 'Isfahan, Iran', 'Baku, Azerbaijan'],
      lat: 39.6542, lon: 66.9597, zoom: 12,
      clues: [
        'Fluted turquoise domes and intricate cobalt-and-gold tilework shimmer against dry Central Asian sunlight.',
        'Freshly baked round flatbread stamped with swirling patterns and steaming cauldrons of spiced rice pilaf anchor bustling bazaars.',
        'A legendary Silk Road jewel centered on Registan Square and the 15th-century observatory of astronomer-king Ulugh Beg.'
      ],
      reveal: 'Ulugh Beg’s giant underground marble sextant in Samarkand calculated the length of the year to within less than a single minute—without a telescope.'
    },
    {
      answer: 'Hoi An, Vietnam',
      choices: ['Hoi An, Vietnam', 'Luang Prabang, Laos', 'George Town, Malaysia', 'Huế, Vietnam'],
      lat: 15.8801, lon: 108.338, zoom: 13,
      clues: [
        'Mustard-yellow shophouses with mossy wooden shutters line a tranquil riverfront where thousands of silk lanterns glow after dusk.',
        'A 16th-century covered wooden bridge built by Japanese merchants connects old trading quarters; tailor shops stitch custom garments overnight.',
        'Set on Vietnam’s central coast, famous for chewy cao lầu noodles made with water from an ancient local well.'
      ],
      reveal: 'Once Southeast Asia’s busiest spice and ceramics port, Hoi An’s river silted up in the 18th century—freezing its historic town center in time.'
    },
    {
      answer: 'Tana Toraja, Indonesia',
      choices: ['Tana Toraja, Indonesia', 'Lake Toba, Indonesia', 'Ubud, Indonesia', 'Wae Rebo, Indonesia'],
      lat: -2.9761, lon: 119.8986, zoom: 11,
      clues: [
        'Highland rice terraces and misty bamboo forests surround ancestral wooden houses topped with sweeping, boat-shaped curved roofs called tongkonan.',
        'Deeply revered cliffside burial caves watch over the valleys while aromatic dark mountain coffee dries along village paths.',
        'Located in the lush southern highlands of Sulawesi, famed for elaborate community ceremonies honoring ancestors.'
      ],
      reveal: 'Toraja’s soaring tongkonan roofs are aligned strictly north–south and built with interlocking timber joinery without a single metal nail.'
    },
    {
      answer: 'Banda Neira, Indonesia',
      choices: ['Banda Neira, Indonesia', 'Ternate, Indonesia', 'Raja Ampat, Indonesia', 'Komodo, Indonesia'],
      lat: -4.5256, lon: 129.8998, zoom: 12,
      clues: [
        'A near-perfect volcanic cone rises straight out of crystal-clear Maluku coral waters across a narrow harbor from a pentagonal 17th-century stone fort.',
        'For centuries, this tiny archipelago was the ONLY place on Earth where nutmeg and mace grew natively.',
        'So prized for its spices that in 1667 the Dutch famously traded Manhattan Island in New York for one tiny neighboring isle here (Run).'
      ],
      reveal: 'In the 1600s, a handful of Banda nutmeg could literally buy a house in Europe—making these tiny Indonesian islands the center of world geopolitics.'
    },
    {
      answer: 'Bukittinggi, Indonesia',
      choices: ['Bukittinggi, Indonesia', 'Bandung, Indonesia', 'Malang, Indonesia', 'Padang, Indonesia'],
      lat: -0.3056, lon: 100.3692, zoom: 12,
      clues: [
        'Cool highland air sweeps across a dramatic steep-walled green canyon (Ngarai Sianok) flanked by two looming Sumatran volcanoes.',
        'A crisp white clock tower crowned with a horned Minangkabau roof stands proudly at the heart of town—with “IIII” instead of “IV” on its dial.',
        'Cultural heart of West Sumatra’s Minangkabau highlands and home to fiery nasi kapau street feasts.'
      ],
      reveal: 'Jam Gadang’s mechanical clockworks were built by the same German maker as London’s Big Ben, gifted by Queen Wilhelmina in 1926.'
    },
    {
      answer: 'Valparaíso, Chile',
      choices: ['Valparaíso, Chile', 'Rio de Janeiro, Brazil', 'Medellín, Colombia', 'Lisbon, Portugal'],
      lat: -33.0472, lon: -71.6127, zoom: 12,
      clues: [
        'A natural amphitheater of 42 steep hills overlooks the Pacific Ocean, packed with corrugated-metal houses splashed in murals and primary colors.',
        'Creaky century-old wooden funicular elevators haul commuters up vertical cliffs past stray dogs and bohemian stairways.',
        'Chile’s historic port city where poet Pablo Neruda built his ship-inspired hilltop house, La Sebastiana.'
      ],
      reveal: 'Before the Panama Canal opened in 1914, Valparaíso was called the “Jewel of the Pacific” because every ship rounding Cape Horn stopped here.'
    },
    {
      answer: 'Oaxaca, Mexico',
      choices: ['Oaxaca, Mexico', 'San Miguel de Allende, Mexico', 'Antigua, Guatemala', 'Mérida, Mexico'],
      lat: 17.0732, lon: -96.7266, zoom: 12,
      clues: [
        'Warm stone courtyards glow green-tinted from local cantera volcanic rock while bustling markets steam with seven distinct styles of complex mole sauce.',
        'Wood-carvers paint surreal dreamlike animals (alebrijes) and artisans distill smoky agave mezcal in earthen hillside pits.',
        'Set in a southern Mexican valley overlooked by the ancient Zapotec hilltop ruins of Monte Albán.'
      ],
      reveal: 'Oaxaca is widely considered Mexico’s culinary soul—blending indigenous Zapotec and Mixtec foodways with vibrant street printmaking.'
    },
    {
      answer: 'Stone Town, Zanzibar',
      choices: ['Stone Town, Zanzibar', 'Lamu, Kenya', 'Muscat, Oman', 'Essaouira, Morocco'],
      lat: -6.1659, lon: 39.1887, zoom: 13,
      clues: [
        'Labyrinthine coral-stone alleys wind past towering teak doors studded with brass spikes, opening onto breezy Indian Ocean dhows at sunset.',
        'Every evening, seaside food stalls grill spiced seafood, Zanzibar pizza, and sugarcane-ginger juice at Forodhani Gardens.',
        'Historic heart of Tanzania’s legendary “Spice Island” archipelago—and birthplace of Queen frontman Freddie Mercury.'
      ],
      reveal: 'Centuries of monsoon trade fused Swahili, Omani, Indian, and Persian craftsmanship into one of East Africa’s most distinctive coastlines.'
    },
    {
      answer: 'Edinburgh, Scotland',
      choices: ['Edinburgh, Scotland', 'Dublin, Ireland', 'York, England', 'Bath, England'],
      lat: 55.9533, lon: -3.1883, zoom: 12,
      clues: [
        'A medieval stone fortress perches atop an extinct volcanic plug right in the middle of the city, towering over terraced Georgian avenues.',
        'Narrow atmospheric stairways called “closes” plunge down from the Royal Mile, and hikers climb an ancient grassy volcano (Arthur’s Seat) for sunset.',
        'Scotland’s capital—host of the world’s largest arts festival every August and inspiration for countless Gothic novels.'
      ],
      reveal: 'Edinburgh’s contrasting medieval Old Town and neoclassical New Town were built literally side by side across a drained loch that is now a green park.'
    },
    {
      answer: 'Bergen, Norway',
      choices: ['Bergen, Norway', 'Reykjavík, Iceland', 'Ålesund, Norway', 'Tromsø, Norway'],
      lat: 60.3913, lon: 5.3221, zoom: 12,
      clues: [
        'Rows of leaning, ochre-and-crimson wooden merchant warehouses line a deep harbor framed by seven misty green mountains.',
        'Locals joke that babies are born holding umbrellas here—it rains over 230 days a year, yet cable cars climb into crisp alpine trails in minutes.',
        'Norway’s historic Hanseatic wharf city (Bryggen) and gateway to the western fjords.'
      ],
      reveal: 'Bryggen’s wooden wharf has been rebuilt in the exact same medieval layout after fires for nearly 900 years, keeping its narrow timber alleyways alive.'
    },
    {
      answer: 'Hallstatt, Austria',
      choices: ['Hallstatt, Austria', 'Interlaken, Switzerland', 'Bled, Slovenia', 'Zermatt, Austria'],
      lat: 47.5622, lon: 13.6493, zoom: 13,
      clues: [
        'Pastel alpine chalets cling to a sheer limestone mountainside with barely enough flat shore for one narrow lakeside lane.',
        'High above the village lies the world’s oldest known salt mine, worked continuously for over 7,000 years—complete with wooden miners’ slides.',
        'A storybook Austrian lake village so iconic that a full-scale architectural replica of it was built in Guangdong, China.'
      ],
      reveal: 'Salt was so valuable in prehistoric Europe that Hallstatt gave its name to an entire era of early Iron Age Celtic culture.'
    },
    {
      answer: 'Marrakesh, Morocco',
      choices: ['Marrakesh, Morocco', 'Fez, Morocco', 'Cairo, Egypt', 'Seville, Spain'],
      lat: 31.6295, lon: -7.9811, zoom: 12,
      clues: [
        'Terracotta-pink ramparts glow ember-red at dusk against the distant snow-capped peaks of the High Atlas Mountains.',
        'Each sunset transforms its massive main square (Jemaa el-Fnaa) into a whirlwind of sizzling grill smoke, Gnawa drummers, and storytellers.',
        'Known as Morocco’s “Red City,” famous for hidden courtyard riads and the cobalt-blue Majorelle Garden.'
      ],
      reveal: 'Founded in 1070, Marrakesh’s name is actually the origin of the English word “Morocco” itself.'
    },
    {
      answer: 'Cape Town, South Africa',
      choices: ['Cape Town, South Africa', 'Sydney, Australia', 'Rio de Janeiro, Brazil', 'Auckland, New Zealand'],
      lat: -33.9249, lon: 18.4241, zoom: 11,
      clues: [
        'A massive, ruler-flat sandstone mountain rises a full kilometer behind the harbor, often draped in a white waterfall of clouds called the “tablecloth.”',
        'Wild African penguins waddle along granite boulders at nearby Boulders Beach while colorful Bo-Kaap houses brighten steep cobbled streets.',
        'Set near the dramatic rocky tip of Africa where the Atlantic and Indian Ocean currents swirl.'
      ],
      reveal: 'The Cape Floristic Region around Table Mountain packs more unique plant species into one mountain than the entire United Kingdom.'
    },
    {
      answer: 'Banff, Canada',
      choices: ['Banff, Canada', 'Queenstown, New Zealand', 'Chamonix, France', 'Jackson Hole, USA'],
      lat: 51.1784, lon: -115.5708, zoom: 11,
      clues: [
        'Sawtooth limestone Rockies tower over glacial lakes tinted impossibly electric turquoise by fine suspended rock flour.',
        'Elk casually graze along downtown sidewalks, and railway workers discovered natural steaming sulfur hot springs here in 1883.',
        'Set inside Canada’s oldest national park in Alberta, right near Lake Louise and Moraine Lake.'
      ],
      reveal: 'Banff’s wildlife highway overpasses—covered in real forest and grass—have safely guided bears, wolves, and elk over traffic more than 200,000 times.'
    },
    {
      answer: 'New Orleans, USA',
      choices: ['New Orleans, USA', 'Havana, Cuba', 'Charleston, USA', 'Savannah, USA'],
      lat: 29.9511, lon: -90.0715, zoom: 12,
      clues: [
        'Wrought-iron balconies draped in ferns overlook streets where brass bands lead joyful “second line” parades and streetcars rattle under oak trees.',
        'Locals dust powdered sugar over hot square beignets, sip chicory coffee, and argue passionately over gumbo roux color.',
        'Built in a crescent bend of the Mississippi River—the undisputed birthplace of jazz.'
      ],
      reveal: 'New Orleans’ unique blend of West African, French, Spanish, Caribbean, and Indigenous cultures forged both jazz music and Creole/Cajun cuisine.'
    },
    {
      answer: 'Seoul, South Korea',
      choices: ['Seoul, South Korea', 'Tokyo, Japan', 'Taipei, Taiwan', 'Busan, South Korea'],
      lat: 37.5665, lon: 126.978, zoom: 11,
      clues: [
        '600-year-old wooden royal palaces and tiled hanok villages sit minutes away from neon cyberpunk alleys, PC bangs, and forested mountain hikes.',
        'A restored 11 km sunken urban stream winds right through downtown where an elevated highway once roared overhead.',
        'Bisexed by the wide Han River and home to 24-hour markets serving sizzling tteokbokki, bibimbap, and fried chicken.'
      ],
      reveal: 'You can ride Seoul’s subway straight to the trailhead of Bukhansan National Park—making granite mountain summits part of a weekend afternoon.'
    },
    {
      answer: 'Taipei, Taiwan',
      choices: ['Taipei, Taiwan', 'Hong Kong', 'Osaka, Japan', 'Singapore'],
      lat: 25.033, lon: 121.5654, zoom: 12,
      clues: [
        'Scooters swarm green traffic lights under lush subtropical mountains while a bamboo-segmented supertall skyscraper pierces the skyline.',
        'After dark, steamy night markets serve pepper buns baked inside clay ovens, beef noodle soup, stinky tofu, and freshly shaken bubble tea.',
        'Ringing garbage trucks literally play Beethoven’s “Für Elise” to tell residents it’s time to bring out sorted recycling.'
      ],
      reveal: 'Taipei 101’s giant 660-metric-ton golden steel sphere suspended between floors 87 and 92 visibly sways to counter typhoons and earthquakes.'
    },
    {
      answer: 'Ljubljana, Slovenia',
      choices: ['Ljubljana, Slovenia', 'Zagreb, Croatia', 'Salzburg, Austria', 'Ghent, Belgium'],
      lat: 46.0569, lon: 14.5058, zoom: 13,
      clues: [
        'Four fierce green copper dragons guard a bridge over an emerald river lined with willow trees, riverside cafés, and car-free pastel alleys.',
        'Architect Jože Plečnik redesigned its triple bridges, colonnaded market, and leafy promenades as one cohesive open-air living room.',
        'One of Europe’s greenest and coziest capitals, tucked halfway between the Alps and the Adriatic Sea.'
      ],
      reveal: 'According to local myth, Jason and the Argonauts slew a dragon in the marshes here—making the dragon Ljubljana’s proud emblem ever since.'
    }
  ];

  function readDailyMiniRaw() {
    try { return JSON.parse(localStorage.getItem(DAILY_MINI_KEY) || 'null'); } catch { return null; }
  }

  function saveDailyMiniState() {
    if (!ui.dailyState) return;
    try { localStorage.setItem(DAILY_MINI_KEY, JSON.stringify(ui.dailyState)); } catch {}
  }

  function buildNonRepeatingOrder(len, salt, prevFirstIdx) {
    const indices = Array.from({ length: len }, (_, i) => i);
    const order = seededShuffle(indices, daySeed(salt));
    if (prevFirstIdx !== null && prevFirstIdx !== undefined && order.length > 1 && order[0] === prevFirstIdx) {
      const swapIdx = 1 + (daySeed(salt + 19) % (order.length - 1));
      const tmp = order[0]; order[0] = order[swapIdx]; order[swapIdx] = tmp;
    }
    return order;
  }

  function syncDailyMiniGames(forceReset = false) {
    const today = S.todayISO();
    if (!forceReset && ui.activeDay === today && ui.dailyState && ui.dailyState.day === today && ui.dailyDecks.geo.length) {
      return false;
    }
    const saved = readDailyMiniRaw();
    const isSameDay = !forceReset && saved && saved.day === today;

    const prevGeoIdx = isSameDay ? saved.prevGeoIdx : (saved ? saved.todayGeoIdx : null);
    const prevChronoIdx = isSameDay ? saved.prevChronoIdx : (saved ? saved.todayChronoIdx : null);
    const prevClueIdx = isSameDay ? saved.prevClueIdx : (saved ? saved.todayClueIdx : null);

    ui.dailyDecks = {
      geo: buildNonRepeatingOrder(GEO_CASES.length, 31, prevGeoIdx),
      chrono: buildNonRepeatingOrder(CHRONO_ROUNDS.length, 59, prevChronoIdx),
      clues: buildNonRepeatingOrder(THREE_CLUE_ROUNDS.length, 83, prevClueIdx)
    };

    if (isSameDay) {
      ui.dailyState = saved;
      if (!ui.dailyState.solved) ui.dailyState.solved = { geo: false, chrono: false, clues: false, scoundrel: false };
      if (!ui.dailyState.geoDaily) ui.dailyState.geoDaily = { cluesShown: 1, answered: null };
      if (!ui.dailyState.clueDaily) ui.dailyState.clueDaily = { cluesShown: 1, answered: null };
      if (!ui.dailyState.chronoDaily) ui.dailyState.chronoDaily = { checked: false, order: null };
    } else {
      ui.dailyState = {
        day: today,
        prevGeoIdx,
        prevChronoIdx,
        prevClueIdx,
        todayGeoIdx: ui.dailyDecks.geo[0],
        todayChronoIdx: ui.dailyDecks.chrono[0],
        todayClueIdx: ui.dailyDecks.clues[0],
        solved: { geo: false, chrono: false, clues: false, scoundrel: false },
        geoDaily: { cluesShown: 1, answered: null },
        clueDaily: { cluesShown: 1, answered: null },
        chronoDaily: { checked: false, order: null }
      };
      saveDailyMiniState();
      // Reset active session cursors to today's fresh daily challenges!
      ui.geoPos = 0;
      ui.geoCluesShown = 1;
      ui.geoAnswered = null;
      ui.chronoPos = 0;
      ui.chronoOrder = null;
      ui.chronoChecked = false;
      ui.chronoSel = -1;
      ui.cluePos = 0;
      ui.clueShown = 1;
      ui.clueAnswered = null;
      ui.scoundrel = null;
    }

    // Hydrate daily challenge progress when on position 0
    if (ui.geoPos === 0 && ui.dailyState.geoDaily) {
      ui.geoCluesShown = ui.dailyState.geoDaily.cluesShown || 1;
      ui.geoAnswered = ui.dailyState.geoDaily.answered ?? null;
    }
    if (ui.cluePos === 0 && ui.dailyState.clueDaily) {
      ui.clueShown = ui.dailyState.clueDaily.cluesShown || 1;
      ui.clueAnswered = ui.dailyState.clueDaily.answered ?? null;
    }
    if (ui.chronoPos === 0 && ui.dailyState.chronoDaily?.order) {
      ui.chronoOrder = ui.dailyState.chronoDaily.order;
      ui.chronoChecked = !!ui.dailyState.chronoDaily.checked;
    }

    ui.activeDay = today;
    return !isSameDay;
  }

  function ensureWC() {
    const st = S.getState();
    if (!st.worldcraft) {
      st.worldcraft = {
        mapName: 'The Brinehaven Archipelago',
        mapSeed: 4217,
        mapStyle: 'parchment',
        pins: [],
        geoScore: 0,
        geoStreak: 0,
        foodZine: [],
        filmTracks: [],
        codex: []
      };
    }
    if (!Array.isArray(st.worldcraft.codex)) st.worldcraft.codex = [];
    if (!Array.isArray(st.worldcraft.timeline)) st.worldcraft.timeline = [];
    return st.worldcraft;
  }

  /* -------------------------------------------------------
     PROCEDURAL FANTASY MAP RENDERER (HTML5 Canvas)
     ------------------------------------------------------- */
  function hash2D(x, y, seed) {
    let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
    n = (n ^ (n >>> 13)) * 1274126177;
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  }

  function smoothNoise(x, y, seed) {
    const xi = Math.floor(x), yi = Math.floor(y);
    const xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf);
    const v = yf * yf * (3 - 2 * yf);
    const a = hash2D(xi, yi, seed);
    const b = hash2D(xi + 1, yi, seed);
    const c = hash2D(xi, yi + 1, seed);
    const d = hash2D(xi + 1, yi + 1, seed);
    return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
  }

  function fbm(x, y, seed) {
    let val = 0, amp = 0.52, freq = 1;
    for (let o = 0; o < 4; o++) {
      val += smoothNoise(x * freq, y * freq, seed + o * 97) * amp;
      freq *= 2.05;
      amp *= 0.5;
    }
    return val;
  }

  function drawFantasyMap(canvas, wc) {
    if (!canvas) return;
    const w = canvas.width;
    const h = canvas.height;
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(w, h);
    const data = img.data;
    const seed = wc.mapSeed || 4217;
    const style = wc.mapStyle || 'parchment';

    const palettes = {
      parchment: {
        deep: [28, 42, 62], shallow: [48, 76, 98], coast: [194, 174, 134],
        low: [148, 166, 114], mid: [110, 132, 86], high: [138, 120, 96], peak: [232, 224, 210]
      },
      darkink: {
        deep: [18, 15, 28], shallow: [32, 34, 58], coast: [219, 155, 92],
        low: [62, 118, 96], mid: [44, 86, 78], high: [108, 86, 120], peak: [248, 232, 210]
      },
      vivid: {
        deep: [16, 62, 92], shallow: [28, 118, 146], coast: [244, 214, 142],
        low: [78, 176, 118], mid: [48, 138, 92], high: [142, 116, 102], peak: [250, 248, 244]
      }
    };
    const pal = palettes[style] || palettes.parchment;

    for (let py = 0; py < h; py++) {
      for (let px = 0; px < w; px++) {
        const nx = (px / w) * 4.4;
        const ny = (py / h) * 3.0;
        // Island falloff from center so coastlines frame beautifully
        const dx = (px / w - 0.5) * 2.05;
        const dy = (py / h - 0.5) * 2.15;
        const dist = Math.sqrt(dx * dx + dy * dy);
        let e = fbm(nx, ny, seed) - dist * 0.42 + 0.14;

        let col;
        if (e < 0.36) col = pal.deep;
        else if (e < 0.44) col = pal.shallow;
        else if (e < 0.475) col = pal.coast;
        else if (e < 0.59) col = pal.low;
        else if (e < 0.70) col = pal.mid;
        else if (e < 0.80) col = pal.high;
        else col = pal.peak;

        // Subtle coastline ink contour line
        const isCoast = Math.abs(e - 0.442) < 0.009;
        const idx = (py * w + px) * 4;
        data[idx]     = isCoast ? 24 : col[0];
        data[idx + 1] = isCoast ? 18 : col[1];
        data[idx + 2] = isCoast ? 22 : col[2];
        data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);

    // Subtle vintage rhumb grid lines & compass rose
    ctx.strokeStyle = 'rgba(255, 245, 225, 0.12)';
    ctx.lineWidth = 1;
    for (let gx = 80; gx < w; gx += 80) {
      ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke();
    }
    for (let gy = 80; gy < h; gy += 80) {
      ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke();
    }

    // Compass rose in bottom-left
    ctx.save();
    ctx.translate(42, h - 42);
    ctx.strokeStyle = 'rgba(255, 242, 214, 0.78)';
    ctx.fillStyle = 'rgba(255, 242, 214, 0.85)';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(5, 0); ctx.lineTo(0, 22); ctx.lineTo(-5, 0); ctx.closePath(); ctx.fill();
    ctx.font = 'bold 11px "Montserrat", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('N', 0, -27);
    ctx.restore();

    // Map title cartouche in top-left
    ctx.save();
    ctx.fillStyle = 'rgba(20, 15, 26, 0.78)';
    ctx.strokeStyle = '#ff9b4a';
    ctx.lineWidth = 2;
    const title = wc.mapName || 'Uncharted Realm';
    ctx.font = 'bold 14px "Montserrat", sans-serif';
    const tw = Math.min(w - 40, ctx.measureText(title).width + 26);
    ctx.fillRect(14, 14, tw, 30);
    ctx.strokeRect(14, 14, tw, 30);
    ctx.fillStyle = '#fff7ec';
    ctx.fillText(title, 26, 34);
    ctx.restore();

    // Draw saved pins directly onto canvas (for PNG export too!)
    (wc.pins || []).forEach((pin) => {
      const px = pin.x * w;
      const py = pin.y * h;
      const isSel = pin.id === ui.selectedPinId;
      ctx.save();
      ctx.beginPath();
      ctx.arc(px, py, isSel ? 17 : 14, 0, Math.PI * 2);
      ctx.fillStyle = isSel ? '#ff9b4a' : 'rgba(24, 20, 30, 0.88)';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = isSel ? '#fff7ec' : '#ff9b4a';
      ctx.stroke();
      ctx.font = '15px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(pin.icon || '📍', px, py + 1);

      ctx.font = 'bold 11.5px "Montserrat", sans-serif';
      const lw = ctx.measureText(pin.name).width + 12;
      ctx.fillStyle = 'rgba(20, 15, 26, 0.82)';
      ctx.fillRect(px - lw / 2, py + 17, lw, 18);
      ctx.fillStyle = '#fff7ec';
      ctx.fillText(pin.name, px, py + 26);
      ctx.restore();
    });
  }

  function resizePhoto(file, cb) {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxW = 420;
        const scale = Math.min(1, maxW / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        cb(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  function osmEmbed(lat, lon, zoom) {
    const delta = 180 / Math.pow(2, zoom);
    return `https://www.openstreetmap.org/export/embed.html?bbox=${(lon - delta).toFixed(4)},${(lat - delta * 0.55).toFixed(4)},${(lon + delta).toFixed(4)},${(lat + delta * 0.55).toFixed(4)}&layer=mapnik&marker=${lat.toFixed(4)},${lon.toFixed(4)}`;
  }

  /* -------------------------------------------------------
     MAIN HUB RENDERER
     ------------------------------------------------------- */
  function renderWorldcraft(container) {
    const wc = ensureWC();

    container.innerHTML = `
      <div class="home-bar">
        <div class="home-tabs">
          <button class="home-tab ${ui.tab === 'map' ? 'active' : ''}" data-wc-tab="map">🗺️ Mapmaker</button>
          <button class="home-tab ${ui.tab === 'codex' ? 'active' : ''}" data-wc-tab="codex">📖 Codex (${(wc.codex || []).length})</button>
          <button class="home-tab ${ui.tab === 'timeline' ? 'active' : ''}" data-wc-tab="timeline">🕰️ Timeline (${(wc.timeline || []).length})</button>
          <button class="home-tab ${ui.tab === 'geo' ? 'active' : ''}" data-wc-tab="geo">🌍 Geo-Detective (${wc.geoScore || 0})</button>
          <button class="home-tab ${ui.tab === 'zine' ? 'active' : ''}" data-wc-tab="zine">🍜 Food Zine (${(wc.foodZine || []).length})</button>
          <button class="home-tab ${ui.tab === 'film' ? 'active' : ''}" data-wc-tab="film">🎬 Filmography (${(wc.filmTracks || []).length})</button>
        </div>
        <button class="btn btn-primary btn-xs" id="wc-compile-zine" title="Export your maps, stories, codex, timeline & zine as a printable booklet">📘 Compile Zine</button>
      </div>
      <div id="wc-body"></div>
    `;

    container.querySelectorAll('[data-wc-tab]').forEach((b) => {
      b.addEventListener('click', () => { ui.tab = b.dataset.wcTab; renderWorldcraft(container); });
    });
    container.querySelector('#wc-compile-zine').addEventListener('click', () => {
      if (window.AtelierZine) window.AtelierZine.openPrintableZine();
    });

    const host = container.querySelector('#wc-body');
    if (ui.tab === 'map') renderMapTab(host, wc);
    else if (ui.tab === 'codex') renderCodexTab(host, wc);
    else if (ui.tab === 'timeline') renderTimelineTab(host, wc);
    else if (ui.tab === 'geo') renderGeoTab(host, wc);
    else if (ui.tab === 'zine') renderZineTab(host, wc);
    else if (ui.tab === 'film') renderFilmTab(host, wc);
  }

  /* -------------------------------------------------------
     TAB 1C: FICTIONAL & HISTORICAL TIMELINE BUILDER
     ------------------------------------------------------- */
  function renderTimelineTab(host, wc) {
    const events = wc.timeline || [];
    const eras = ['All', 'Myth', 'Discovery', 'Catastrophe', 'Turning Point', 'Real History'];
    const filtered = events.filter((e) => ui.timelineFilter === 'All' || e.era === ui.timelineFilter);

    const eraPill = (era) => {
      if (era === 'Catastrophe') return 'pill-danger';
      if (era === 'Discovery') return 'pill-body';
      if (era === 'Real History') return 'pill-wealth';
      if (era === 'Turning Point') return 'pill-culture';
      return 'pill-craft';
    };

    host.innerHTML = `
      <section class="grid-dashboard">
        <div class="card" style="border-color:var(--craft);">
          <div class="card-header" style="flex-wrap:wrap;">
            <h2 class="card-title">🕰️ Era &amp; Event Timeline (${filtered.length})</h2>
            <div class="filter-bar">
              ${eras.map((er) => `<button type="button" class="filter-chip ${ui.timelineFilter === er ? 'active' : ''}" data-tl-filter="${esc(er)}" style="padding:3px 10px;font-size:11.5px;">${esc(er)}</button>`).join('')}
            </div>
          </div>

          ${filtered.length ? `
            <div class="timeline-spine">
              ${filtered.map((ev) => `
                <div class="timeline-node">
                  <div class="timeline-dot"></div>
                  <div class="timeline-card">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px;">
                      <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
                        <span class="history-year">${esc(ev.year)}</span>
                        <span class="pill ${eraPill(ev.era)}">${esc(ev.era)}</span>
                      </div>
                      <div style="display:flex;gap:5px;">
                        <button class="btn btn-ghost btn-xs" data-tl-ttrpg="${ev.id}" title="Send to Solo TTRPG Journal">🎲 → TTRPG</button>
                        <button class="btn btn-ghost btn-xs text-danger" data-del-tl="${ev.id}">✕</button>
                      </div>
                    </div>
                    <strong style="font-size:15px;">${esc(ev.title)}</strong>
                    <p class="item-note" style="color:var(--text);margin-top:3px;">${esc(ev.desc)}</p>
                  </div>
                </div>
              `).join('')}
            </div>
          ` : '<div class="empty-state">No timeline events in this category yet—add a fictional era or real historical milestone on the right!</div>'}
        </div>

        <div class="card" style="border-color:var(--mind);">
          <div class="card-header"><h3 class="card-title">+ Add Timeline Moment</h3></div>
          <form id="form-add-tl" class="stack" style="gap:10px;">
            <div class="form-grid">
              <div class="field-group"><label class="field-label">Year / Age</label><input class="input" name="year" placeholder="e.g., Year 412 / 1667 CE" required /></div>
              <div class="field-group">
                <label class="field-label">Category</label>
                <select class="select" name="era">
                  <option>Myth</option>
                  <option>Discovery</option>
                  <option>Catastrophe</option>
                  <option>Turning Point</option>
                  <option>Real History</option>
                </select>
              </div>
            </div>
            <div class="field-group"><label class="field-label">Event Title</label><input class="input" name="title" placeholder="e.g., The Treaty of Breda / The Flood of Spire Gate" required /></div>
            <div class="field-group"><label class="field-label">What Happened?</label><textarea class="textarea" name="desc" placeholder="Describe what changed the world forever..." required></textarea></div>
            <button class="btn btn-primary" type="submit">+ Pin to Timeline</button>
          </form>
        </div>
      </section>
    `;

    host.querySelectorAll('[data-tl-filter]').forEach((b) => {
      b.addEventListener('click', () => { ui.timelineFilter = b.dataset.tlFilter; renderTimelineTab(host, wc); });
    });
    host.querySelectorAll('[data-del-tl]').forEach((b) => {
      b.addEventListener('click', () => S.mutate(() => { const w = ensureWC(); w.timeline = w.timeline.filter((x) => x.id !== b.dataset.delTl); }));
    });
    host.querySelectorAll('[data-tl-ttrpg]').forEach((b) => {
      b.addEventListener('click', () => {
        const ev = events.find((x) => x.id === b.dataset.tlTtrpg);
        if (!ev) return;
        S.mutate((s) => {
          const camp = Array.isArray(s.ttrpg?.campaigns)
            ? (s.ttrpg.campaigns.find((c) => c.id === s.ttrpg.activeCampaignId) || s.ttrpg.campaigns[0])
            : s.ttrpg;
          if (camp && Array.isArray(camp.journal)) {
            camp.journal.push({ id: S.uid('jrn'), kind: 'gen', time: `🕰 ${ev.year}`, text: `**${ev.title}** (${ev.era}): ${ev.desc}` });
          }
        });
        window.AtelierUI.toast(`Sent "${ev.title}" to Solo TTRPG Journal!`);
      });
    });
    host.querySelector('#form-add-tl').addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      S.mutate(() => {
        ensureWC().timeline.push({
          id: S.uid('tl'),
          year: fd.get('year').trim(),
          era: fd.get('era'),
          title: fd.get('title').trim(),
          desc: fd.get('desc').trim()
        });
      });
      window.AtelierUI.toast('Added to Timeline!');
    });
  }

  /* -------------------------------------------------------
     TAB 1B: PERSONAL [[WIKI]] WORLD CODEX
     ------------------------------------------------------- */
  function formatWikiBody(rawText, allPages) {
    const escaped = esc(rawText || '');
    return escaped
      .replace(/\[\[([^\]]+)\]\]/g, (_, target) => {
        const clean = target.trim();
        const exists = allPages.some((p) => p.title.toLowerCase() === clean.toLowerCase());
        return `<button type="button" class="wiki-link ${exists ? 'is-existing' : 'is-missing'}" data-wiki-jump="${esc(clean)}" title="${exists ? 'Jump to Codex page' : 'Create new Codex page'}">${esc(clean)}</button>`;
      })
      .replace(/\n/g, '<br />');
  }

  function renderCodexTab(host, wc) {
    const pages = wc.codex || [];
    const q = ui.codexQuery.trim().toLowerCase();
    const filtered = pages.filter((p) => !q || p.title.toLowerCase().includes(q) || (p.body || '').toLowerCase().includes(q) || (p.category || '').toLowerCase().includes(q));
    let active = pages.find((p) => p.id === ui.activeCodexId) || filtered[0] || pages[0] || null;
    if (active) ui.activeCodexId = active.id;

    // Find backlinks mentioning [[Active Title]]
    const backlinks = active
      ? pages.filter((p) => p.id !== active.id && (p.body || '').toLowerCase().includes(`[[${active.title.toLowerCase()}]]`))
      : [];

    host.innerHTML = `
      <section class="grid-dashboard" style="grid-template-columns: 0.85fr 1.55fr;">
        <!-- Codex Page Index -->
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">📖 Codex Pages</h3>
            <button class="btn btn-primary btn-xs" id="cdx-new">+ Page</button>
          </div>
          <input class="input" id="cdx-search" value="${esc(ui.codexQuery)}" placeholder="Filter pages..." style="margin-bottom:10px;padding:7px 10px;" />
          <div class="stack" style="gap:6px;max-height:420px;overflow-y:auto;">
            ${filtered.map((p) => `
              <button type="button" class="nav-item ${active && active.id === p.id ? 'active' : ''}" data-cdx-open="${p.id}" style="padding:8px 10px;">
                <span style="flex:1;font-size:13.5px;">${esc(p.title)}</span>
                <span class="pill" style="font-size:10px;padding:1px 7px;">${esc(p.category || 'Lore')}</span>
              </button>
            `).join('') || '<div class="empty-state">No pages yet—click + Page!</div>'}
          </div>
        </div>

        <!-- Active Wiki Page Reader / Editor -->
        <div class="card" style="border-color:var(--mind);">
          ${active ? (ui.codexEditing ? `
            <form id="form-edit-codex" class="stack" style="gap:10px;">
              <div class="form-grid">
                <div class="field-group"><label class="field-label">Page Title</label><input class="input" name="title" value="${esc(active.title)}" required /></div>
                <div class="field-group">
                  <label class="field-label">Category</label>
                  <select class="select" name="category">
                    ${['City', 'Landmark', 'Faction', 'Character', 'Relic', 'Legend', 'History'].map((c) => `<option ${active.category === c ? 'selected' : ''}>${c}</option>`).join('')}
                  </select>
                </div>
              </div>
              <div class="field-group">
                <label class="field-label">Lore Entry — wrap words in [[Double Brackets]] to link or create pages!</label>
                <textarea class="textarea writing-pad" name="body" rows="8" required>${esc(active.body || '')}</textarea>
              </div>
              <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;">
                <button type="button" class="btn btn-ghost btn-xs text-danger" id="cdx-del">Delete Page</button>
                <div style="display:flex;gap:8px;">
                  <button type="button" class="btn btn-sm" id="cdx-cancel">Cancel</button>
                  <button type="submit" class="btn btn-primary btn-sm">Save Page ✓</button>
                </div>
              </div>
            </form>
          ` : `
            <div class="card-header" style="flex-wrap:wrap;">
              <div>
                <span class="pill pill-mind">${esc(active.category || 'Lore')}</span>
                <h2 class="card-title" style="margin-top:6px;font-size:21px;">${esc(active.title)}</h2>
              </div>
              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                <button class="btn btn-xs" id="cdx-to-ttrpg">🎲 → TTRPG</button>
                <button class="btn btn-primary btn-xs" id="cdx-edit">✎ Edit</button>
              </div>
            </div>
            <div class="codex-prose">${formatWikiBody(active.body, pages)}</div>
            <div class="text-muted" style="font-size:11.5px;margin-top:14px;padding-top:10px;border-top:1.5px dashed var(--border);">
              Tip: Click any highlighted <strong>[[Wiki Link]]</strong> above to jump there—or click a dashed orange link to instantly create that missing page!
            </div>
            ${backlinks.length ? `
              <div class="filter-bar" style="margin-top:10px;">
                <span class="text-muted" style="font-size:12px;font-weight:700;">Linked from:</span>
                ${backlinks.map((bl) => `<button type="button" class="btn btn-ghost btn-xs" data-cdx-open="${bl.id}">← ${esc(bl.title)}</button>`).join('')}
              </div>
            ` : ''}
          `) : '<div class="empty-state">Create your first World Codex page on the left!</div>'}
        </div>
      </section>
    `;

    host.querySelector('#cdx-search').addEventListener('input', (e) => {
      ui.codexQuery = e.target.value;
      renderCodexTab(host, wc);
      const inp = host.querySelector('#cdx-search');
      if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
    });

    host.querySelector('#cdx-new').addEventListener('click', () => {
      const title = prompt('New Codex page title (e.g., The Lantern & Salt, Harbor Guild):');
      if (!title || !title.trim()) return;
      const np = { id: S.uid('cdx'), title: title.trim(), category: 'Landmark', body: `Notes about ${title.trim()}. Connected to [[Brinehaven Port]].` };
      ui.activeCodexId = np.id;
      ui.codexEditing = true;
      S.mutate(() => { ensureWC().codex.unshift(np); });
    });

    host.querySelectorAll('[data-cdx-open]').forEach((b) => {
      b.addEventListener('click', () => { ui.activeCodexId = b.dataset.cdxOpen; ui.codexEditing = false; renderCodexTab(host, wc); });
    });

    host.querySelectorAll('[data-wiki-jump]').forEach((b) => {
      b.addEventListener('click', () => {
        const target = b.dataset.wikiJump;
        const found = pages.find((p) => p.title.toLowerCase() === target.toLowerCase());
        if (found) {
          ui.activeCodexId = found.id;
          ui.codexEditing = false;
          renderCodexTab(host, wc);
        } else {
          const np = { id: S.uid('cdx'), title: target, category: 'Lore', body: `Mentioned in [[${active.title}]]. Write the legend of ${target} here...` };
          ui.activeCodexId = np.id;
          ui.codexEditing = true;
          S.mutate(() => { ensureWC().codex.unshift(np); });
          window.AtelierUI.toast(`Created new Codex page "${target}"!`);
        }
      });
    });

    const editBtn = host.querySelector('#cdx-edit');
    if (editBtn) editBtn.addEventListener('click', () => { ui.codexEditing = true; renderCodexTab(host, wc); });

    const cancelBtn = host.querySelector('#cdx-cancel');
    if (cancelBtn) cancelBtn.addEventListener('click', () => { ui.codexEditing = false; renderCodexTab(host, wc); });

    const delBtn = host.querySelector('#cdx-del');
    if (delBtn && active) {
      delBtn.addEventListener('click', () => {
        if (!confirm(`Delete Codex page "${active.title}"?`)) return;
        ui.codexEditing = false;
        ui.activeCodexId = null;
        S.mutate(() => { const w = ensureWC(); w.codex = w.codex.filter((x) => x.id !== active.id); });
      });
    }

    const editForm = host.querySelector('#form-edit-codex');
    if (editForm && active) {
      editForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        ui.codexEditing = false;
        S.mutate(() => {
          const pg = ensureWC().codex.find((x) => x.id === active.id);
          if (pg) { pg.title = fd.get('title').trim(); pg.category = fd.get('category'); pg.body = fd.get('body').trim(); }
        });
        window.AtelierUI.toast('Codex page saved!');
      });
    }

    const toTtrpg = host.querySelector('#cdx-to-ttrpg');
    if (toTtrpg && active) {
      toTtrpg.addEventListener('click', () => {
        S.mutate((s) => {
          const camp = Array.isArray(s.ttrpg?.campaigns)
            ? (s.ttrpg.campaigns.find((c) => c.id === s.ttrpg.activeCampaignId) || s.ttrpg.campaigns[0])
            : s.ttrpg;
          if (camp && Array.isArray(camp.journal)) {
            camp.journal.push({ id: S.uid('jrn'), kind: 'gen', time: `📖 Codex`, text: `**${active.title}** (${active.category}): ${active.body.replace(/\[\[|\]\]/g, '')}` });
          }
        });
        window.AtelierUI.toast(`Sent "${active.title}" to your Solo TTRPG Journal!`);
      });
    }
  }

  /* -------------------------------------------------------
     TAB 1: FANTASY MAPMAKER & LORE BUILDER
     ------------------------------------------------------- */
  function renderMapTab(host, wc) {
    const selectedPin = (wc.pins || []).find((p) => p.id === ui.selectedPinId) || null;

    host.innerHTML = `
      <section class="grid-dashboard">
        <div class="card" style="border-color:var(--craft);">
          <div class="card-header" style="flex-wrap:wrap;">
            <input class="input" id="wc-map-name" value="${esc(wc.mapName)}" style="max-width:280px;font-weight:700;" />
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <select class="select" id="wc-map-style" style="width:128px;padding:5px 8px;font-size:12px;">
                <option value="parchment" ${wc.mapStyle === 'parchment' ? 'selected' : ''}>📜 Parchment</option>
                <option value="darkink" ${wc.mapStyle === 'darkink' ? 'selected' : ''}>🌌 Dark Ink</option>
                <option value="vivid" ${wc.mapStyle === 'vivid' ? 'selected' : ''}>🏝 Vivid Atlas</option>
              </select>
              <button class="btn btn-primary btn-xs" id="wc-gen-map">🎲 New World</button>
              <button class="btn btn-xs" id="wc-export-map">⬇ Save PNG</button>
            </div>
          </div>

          <div class="filter-bar" style="margin-bottom:10px;">
            <span class="text-muted" style="font-size:12px;font-weight:700;">Click map to place pin:</span>
            ${PIN_ICONS.map((ic) => `<button type="button" class="filter-chip ${ui.selectedIcon === ic ? 'active' : ''}" data-pin-icon="${ic}" style="padding:3px 9px;">${ic}</button>`).join('')}
          </div>

          <div class="map-canvas-wrap">
            <canvas id="fantasy-map-canvas" width="680" height="430" class="map-canvas"></canvas>
          </div>
          <div class="text-muted" style="font-size:12px;margin-top:8px;">
            Tip: Click anywhere on the map to drop a landmark pin, or click an existing pin to inspect &amp; send it to your Solo TTRPG!
          </div>
        </div>

        <div class="stack">
          ${ui.pendingPin ? `
            <div class="card" style="border-color:var(--body);">
              <div class="card-header"><h3 class="card-title">📍 New Landmark (${ui.selectedIcon})</h3></div>
              <form id="form-save-pin" class="stack" style="gap:9px;">
                <input class="input" name="name" placeholder="Landmark name (e.g., Lantern Reef, Whisperwood)..." required autofocus />
                <textarea class="textarea" name="lore" placeholder="Write a short legend, secret, or local rumor about this place..." required></textarea>
                <div style="display:flex;gap:6px;">
                  <button class="btn btn-primary btn-sm" type="submit">Pin to Map</button>
                  <button class="btn btn-ghost btn-sm" type="button" id="btn-cancel-pin">Cancel</button>
                </div>
              </form>
            </div>
          ` : ''}

          <div class="card">
            <div class="card-header">
              <h3 class="card-title">📜 World Lore Pins (${(wc.pins || []).length})</h3>
            </div>
            <div class="stack" style="gap:9px;max-height:420px;overflow-y:auto;">
              ${(wc.pins || []).map((p) => `
                <div class="log-row ${p.id === ui.selectedPinId ? 'combat-active' : ''}" style="flex-direction:column;align-items:stretch;gap:6px;">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                    <strong style="cursor:pointer;" data-focus-pin="${p.id}">${esc(p.icon)} ${esc(p.name)}</strong>
                    <div style="display:flex;gap:5px;">
                      <button class="btn btn-xs" data-pin-ttrpg="${p.id}" title="Send landmark to Solo TTRPG Journal">🎲 → TTRPG</button>
                      <button class="btn btn-ghost btn-xs text-danger" data-del-pin="${p.id}">✕</button>
                    </div>
                  </div>
                  <div class="text-muted" style="font-size:12.5px;">${esc(p.lore)}</div>
                </div>
              `).join('') || '<div class="empty-state">Click anywhere on the map to add your first landmark &amp; lore entry!</div>'}
            </div>
          </div>
        </div>
      </section>
    `;

    const canvas = host.querySelector('#fantasy-map-canvas');
    drawFantasyMap(canvas, wc);

    canvas.addEventListener('click', (e) => {
      const rect = canvas.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width;
      const y = (e.clientY - rect.top) / rect.height;
      // Check if clicking an existing pin first
      const hit = (wc.pins || []).find((p) => Math.hypot((p.x - x) * rect.width, (p.y - y) * rect.height) < 18);
      if (hit) {
        ui.selectedPinId = hit.id;
        ui.pendingPin = null;
      } else {
        ui.pendingPin = { x, y };
      }
      renderMapTab(host, wc);
    });

    host.querySelector('#wc-map-name').addEventListener('change', (e) => {
      S.mutate(() => { ensureWC().mapName = e.target.value.trim() || 'Uncharted Realm'; });
    });
    host.querySelector('#wc-map-style').addEventListener('change', (e) => {
      S.mutate(() => { ensureWC().mapStyle = e.target.value; });
    });
    host.querySelector('#wc-gen-map').addEventListener('click', () => {
      ui.pendingPin = null;
      S.mutate(() => { ensureWC().mapSeed = Math.floor(Math.random() * 99999); });
      window.AtelierUI.toast('Generated a fresh coastline!');
    });
    host.querySelector('#wc-export-map').addEventListener('click', () => {
      const a = document.createElement('a');
      a.download = `${(wc.mapName || 'atelier-map').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
      a.href = canvas.toDataURL('image/png');
      a.click();
      window.AtelierUI.toast('Map PNG downloaded!');
    });
    host.querySelectorAll('[data-pin-icon]').forEach((b) => {
      b.addEventListener('click', () => { ui.selectedIcon = b.dataset.pinIcon; renderMapTab(host, wc); });
    });

    if (ui.pendingPin) {
      host.querySelector('#btn-cancel-pin').addEventListener('click', () => { ui.pendingPin = null; renderMapTab(host, wc); });
      host.querySelector('#form-save-pin').addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const newPin = { id: S.uid('pin'), x: ui.pendingPin.x, y: ui.pendingPin.y, icon: ui.selectedIcon, name: fd.get('name').trim(), lore: fd.get('lore').trim() };
        ui.pendingPin = null;
        ui.selectedPinId = newPin.id;
        S.mutate(() => { ensureWC().pins.push(newPin); });
        window.AtelierUI.toast(`Pinned "${newPin.name}" to your world!`);
      });
    }

    host.querySelectorAll('[data-focus-pin]').forEach((el) => {
      el.addEventListener('click', () => { ui.selectedPinId = el.dataset.focusPin; renderMapTab(host, wc); });
    });
    host.querySelectorAll('[data-del-pin]').forEach((b) => {
      b.addEventListener('click', () => S.mutate(() => { const w = ensureWC(); w.pins = w.pins.filter((p) => p.id !== b.dataset.delPin); }));
    });
    host.querySelectorAll('[data-pin-ttrpg]').forEach((b) => {
      b.addEventListener('click', () => {
        const pin = (wc.pins || []).find((p) => p.id === b.dataset.pinTtrpg);
        if (!pin) return;
        S.mutate((s) => {
          const camp = Array.isArray(s.ttrpg?.campaigns)
            ? (s.ttrpg.campaigns.find((c) => c.id === s.ttrpg.activeCampaignId) || s.ttrpg.campaigns[0])
            : s.ttrpg;
          if (camp && Array.isArray(camp.journal)) {
            camp.journal.push({ id: S.uid('jrn'), kind: 'gen', time: `🗺 ${pin.icon} Landmark`, text: `**${pin.name}** (${wc.mapName}): ${pin.lore}` });
          }
        });
        window.AtelierUI.toast(`Sent "${pin.name}" to your Solo TTRPG Journal!`);
      });
    });
  }

  /* -------------------------------------------------------
     TAB 2: PLAYABLE GEO-DETECTIVE GAME
     ------------------------------------------------------- */
  function renderGeoTab(host, wc) {
    syncDailyMiniGames();
    const deck = ui.dailyDecks.geo;
    const isDaily = ui.geoPos === 0;
    const caseIdx = deck[ui.geoPos % deck.length];
    const c = GEO_CASES[caseIdx];
    const shuffledChoices = seededShuffle(c.choices, daySeed(131) + caseIdx * 7919);
    const solved = ui.geoAnswered !== null;
    const isRight = ui.geoAnswered === c.answer;
    const potentialPts = ui.geoCluesShown === 1 ? 30 : ui.geoCluesShown === 2 ? 20 : 10;

    host.innerHTML = `
      <section class="grid-dashboard">
        <div class="card" style="border-color:var(--body);">
          <div class="card-header" style="flex-wrap:wrap;">
            <div>
              <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
                <span class="pill pill-body">${isDaily ? `📅 Today’s Geo-Detective` : `🎲 Bonus Case #${ui.geoPos} of ${GEO_CASES.length - 1}`}</span>
                ${isDaily && ui.dailyState?.solved?.geo ? '<span class="pill pill-craft">✓ Daily Done</span>' : ''}
                ${!isDaily ? '<button type="button" class="btn btn-ghost btn-xs" id="btn-geo-back-daily">↩ Today’s Daily</button>' : ''}
              </div>
              <h2 class="card-title" style="margin-top:6px;">Where in the World Are You?</h2>
            </div>
            <div style="display:flex;gap:8px;align-items:center;">
              <span class="pill pill-craft">Score: ${wc.geoScore || 0}</span>
              <span class="pill pill-mind">Streak: ${wc.geoStreak || 0} 🔥</span>
            </div>
          </div>

          <div class="stack" style="gap:10px;margin-bottom:14px;">
            ${c.clues.slice(0, solved ? 3 : ui.geoCluesShown).map((cl, idx) => `
              <div class="journal-entry ${idx === 0 ? 'jrn-scene' : idx === 1 ? 'jrn-oracle' : 'jrn-gen'}">
                <span class="pill" style="margin-bottom:4px;">Clue ${idx + 1}</span>
                <div style="font-size:14px;">${esc(cl)}</div>
              </div>
            `).join('')}
          </div>

          ${!solved && ui.geoCluesShown < 3 ? `
            <button class="btn btn-sm" id="btn-more-clue" style="margin-bottom:14px;">🔎 Reveal Next Clue (worth ${ui.geoCluesShown === 1 ? 20 : 10} pts instead of ${potentialPts})</button>
          ` : ''}

          <div class="grid-2" style="gap:10px;">
            ${shuffledChoices.map((ch) => {
              let cls = 'trivia-choice';
              if (solved) {
                if (ch === c.answer) cls += ' is-correct';
                else if (ch === ui.geoAnswered) cls += ' is-wrong';
              }
              return `<button type="button" class="${cls}" data-geo-guess="${esc(ch)}" ${solved ? 'disabled' : ''}>${esc(ch)}</button>`;
            }).join('')}
          </div>

          ${solved ? `
            <div class="oracle-answer-box" style="margin-top:14px;border-color:${isRight ? 'var(--body)' : 'var(--culture)'};">
              <div class="oracle-verdict" style="color:${isRight ? 'var(--body)' : 'var(--culture)'};">
                ${isRight ? `🎯 Nailed it! (+${potentialPts} pts)` : `Almost! It was ${esc(c.answer)}`}
              </div>
              <p class="item-note" style="color:var(--text);margin-top:6px;">${esc(c.reveal)}</p>
              <div style="display:flex;gap:8px;align-items:center;margin-top:10px;flex-wrap:wrap;">
                <button class="btn btn-primary btn-sm" id="btn-next-geo">${isDaily ? '🎲 Play Bonus Location →' : 'Next Bonus Location →'}</button>
                <span class="text-muted" style="font-size:12px;">Next daily location: <span data-daily-countdown>${esc(formatMiniResetCountdown())}</span></span>
              </div>
            </div>
          ` : ''}
        </div>

        <div class="card" style="border-color:var(--wealth);">
          <div class="card-header">
            <h3 class="card-title">🛰️ Map Evidence</h3>
            <span class="pill pill-wealth">${solved ? esc(c.answer) : 'Locked until guessed'}</span>
          </div>
          ${solved ? `
            <div class="geo-map-wrap">
              <iframe class="geo-map-frame" style="height:320px;" src="${osmEmbed(c.lat, c.lon, c.zoom)}" title="Map of ${esc(c.answer)}"></iframe>
            </div>
            <div style="margin-top:10px;display:flex;justify-content:space-between;align-items:center;">
              <span class="text-muted" style="font-size:12px;">Coordinates: ${c.lat.toFixed(2)}, ${c.lon.toFixed(2)}</span>
              <button class="btn btn-xs" id="btn-geo-discuss">💬 Discuss this place</button>
            </div>
          ` : `
            <div class="empty-state" style="padding:48px 18px;">
              <div style="font-size:38px;margin-bottom:8px;">🗺️</div>
              Read the clues on the left and make your guess to reveal the exact live world map pin!<br /><br />
              <span class="pill pill-craft">Current Guess Value: +${potentialPts} pts</span>
            </div>
          `}
        </div>
      </section>
    `;

    const backDaily = host.querySelector('#btn-geo-back-daily');
    if (backDaily) {
      backDaily.addEventListener('click', () => {
        ui.geoPos = 0;
        ui.geoCluesShown = ui.dailyState?.geoDaily?.cluesShown || 1;
        ui.geoAnswered = ui.dailyState?.geoDaily?.answered ?? null;
        renderGeoTab(host, wc);
      });
    }

    const moreBtn = host.querySelector('#btn-more-clue');
    if (moreBtn) {
      moreBtn.addEventListener('click', () => {
        ui.geoCluesShown = Math.min(3, ui.geoCluesShown + 1);
        if (isDaily && ui.dailyState) {
          ui.dailyState.geoDaily.cluesShown = ui.geoCluesShown;
          saveDailyMiniState();
        }
        renderGeoTab(host, wc);
      });
    }

    host.querySelectorAll('[data-geo-guess]').forEach((b) => {
      b.addEventListener('click', () => {
        if (ui.geoAnswered !== null) return;
        const guess = b.dataset.geoGuess;
        ui.geoAnswered = guess;
        const ok = guess === c.answer;
        if (isDaily && ui.dailyState) {
          ui.dailyState.geoDaily = { cluesShown: ui.geoCluesShown, answered: guess };
          ui.dailyState.solved.geo = true;
          saveDailyMiniState();
        }
        S.mutate(() => {
          const w = ensureWC();
          if (ok) { w.geoScore = (w.geoScore || 0) + potentialPts; w.geoStreak = (w.geoStreak || 0) + 1; }
          else { w.geoStreak = 0; }
        });
      });
    });

    const nextBtn = host.querySelector('#btn-next-geo');
    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        ui.geoPos = ui.geoPos + 1;
        if (ui.geoPos >= deck.length) ui.geoPos = 1;
        ui.geoCluesShown = 1;
        ui.geoAnswered = null;
        renderGeoTab(host, wc);
      });
    }
    const discBtn = host.querySelector('#btn-geo-discuss');
    if (discBtn) {
      discBtn.addEventListener('click', () => {
        if (window.AtelierBubble) window.AtelierBubble.openWithPrompt(`Tell me the most fascinating hidden history, food, and geography quirks of ${c.answer}!`);
      });
    }
  }

  /* -------------------------------------------------------
     TAB 3: FOOD & NEIGHBORHOOD FIELD JOURNAL (MINI ZINE)
     ------------------------------------------------------- */
  function renderZineTab(host, wc) {
    const entries = wc.foodZine || [];
    const cardsHTML = entries.map((e) => `
      <article class="item-card pick-food" style="transform:none;">
        <span class="washi-tape tape-craft" aria-hidden="true"></span>
        ${e.photo ? `<img src="${esc(e.photo)}" alt="${esc(e.place)}" class="zine-photo" />` : ''}
        <div class="item-top">
          <div>
            <span class="pill pill-craft">${esc(e.area || 'Local')}</span>
            <span class="pill pill-body">${'★'.repeat(e.rating || 5)}</span>
          </div>
          <button class="btn btn-ghost btn-xs text-danger" data-del-zine="${e.id}">✕</button>
        </div>
        <h3 class="item-title">${esc(e.place)}</h3>
        ${e.dish ? `<div class="text-muted" style="font-size:12.5px;">Ordered: <strong>${esc(e.dish)}</strong></div>` : ''}
        <p class="item-note" style="color:var(--text);">${esc(e.story)}</p>
        <div class="item-footer">
          <span class="text-muted" style="font-size:11.5px;">Logged ${esc(e.date)}</span>
          <a class="ext-link-sm" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(e.place + ' ' + (e.area || ''))}" target="_blank" rel="noopener noreferrer">Maps ↗</a>
        </div>
      </article>
    `).join('');

    host.innerHTML = `
      <section class="card" style="border-color:var(--craft);margin-bottom:18px;">
        <div class="card-header"><h2 class="card-title">🍜 Log a Food Spot, Coffee Brew or Cooking Lab</h2></div>
        <form id="form-add-zine" class="stack" style="gap:10px;">
          <div class="form-grid">
            <div class="field-group"><label class="field-label">Place / Café / Recipe Name</label><input class="input" name="place" placeholder="e.g., Bakmi Corner, Home V60 Gayo, Spicy Ramen Test #2" required /></div>
            <div class="field-group"><label class="field-label">Neighborhood / Vibe</label><input class="input" name="area" placeholder="e.g., Old Town, Home Kitchen, Post-Game" /></div>
            <div class="field-group"><label class="field-label">Dish / Brew Specs</label><input class="input" name="dish" placeholder="e.g., Dry Ramen / 15g:250ml 92°C pour-over" /></div>
            <div class="field-group">
              <label class="field-label">Vibe Rating</label>
              <select class="select" name="rating">
                <option value="5">★★★★★ Unforgettable</option>
                <option value="4" selected>★★★★☆ Really good</option>
                <option value="3">★★★☆☆ Solid</option>
                <option value="2">★★☆☆☆ Meh</option>
              </select>
            </div>
          </div>
          <div class="field-group">
            <label class="field-label">Field Note (taste, atmosphere, recipe tweak, or street story)</label>
            <textarea class="textarea" name="story" placeholder="What made this memorable? Flavor notes, broth, lighting, music, or what to tweak next time..." required></textarea>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <label class="btn btn-sm" style="cursor:pointer;">
                📸 ${ui.zineDraftPhoto ? 'Photo Ready ✓' : 'Take Photo'}
                <input type="file" id="zine-cam-input" accept="image/*" capture="environment" hidden />
              </label>
              <label class="btn btn-ghost btn-sm" style="cursor:pointer;">
                🖼 Gallery
                <input type="file" id="zine-photo-input" accept="image/*" hidden />
              </label>
            </div>
            <button class="btn btn-primary" type="submit">+ Add to Field Zine</button>
          </div>
        </form>
      </section>

      ${entries.length
        ? `<section class="grid-2">${cardsHTML}</section>`
        : `<div class="empty-state">No field zine entries yet.</div>`}
    `;

    const handleZinePhoto = (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      resizePhoto(f, (dataUrl) => {
        ui.zineDraftPhoto = dataUrl;
        renderZineTab(host, wc);
      });
    };
    host.querySelector('#zine-photo-input')?.addEventListener('change', handleZinePhoto);
    host.querySelector('#zine-cam-input')?.addEventListener('change', handleZinePhoto);

    host.querySelector('#form-add-zine').addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      S.mutate(() => {
        ensureWC().foodZine.unshift({
          id: S.uid('zn'),
          place: fd.get('place').trim(),
          area: fd.get('area').trim(),
          dish: fd.get('dish').trim(),
          rating: Number(fd.get('rating')) || 5,
          story: fd.get('story').trim(),
          photo: ui.zineDraftPhoto || '',
          date: S.prettyDate()
        });
      });
      ui.zineDraftPhoto = '';
      window.AtelierUI.toast('Added to your Food & Place Field Zine!');
    });

    host.querySelectorAll('[data-del-zine]').forEach((b) => {
      b.addEventListener('click', () => S.mutate(() => { const w = ensureWC(); w.foodZine = w.foodZine.filter((x) => x.id !== b.dataset.delZine); }));
    });
  }

  /* -------------------------------------------------------
     TAB 4: FILMOGRAPHY & SOUNDTRACK MICRO-REVIEWS
     ------------------------------------------------------- */
  function renderFilmTab(host, wc) {
    const tracks = wc.filmTracks || [];
    const tracksHTML = tracks.map((tr) => {
      const watchedCount = (tr.entries || []).filter((e) => e.watched).length;
      return `
        <div class="card" style="border-color:var(--culture);">
          <div class="card-header" style="flex-wrap:wrap;">
            <div>
              <span class="pill pill-culture">${esc(tr.role)}</span>
              <h3 class="card-title" style="margin-top:5px;">${esc(tr.creator)} (${watchedCount}/${(tr.entries || []).length})</h3>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button class="btn btn-xs" data-film-search="${esc(tr.creator + ' filmography')}">🔍 Look Up Works</button>
              <button class="btn btn-ghost btn-xs text-danger" data-del-track="${tr.id}">✕</button>
            </div>
          </div>

          <div class="stack" style="gap:9px;margin-bottom:12px;">
            ${(tr.entries || []).map((en) => `
              <div class="routine-item ${en.watched ? '' : ''}" style="flex-direction:column;align-items:stretch;gap:6px;">
                <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
                  <button class="check-box ${en.watched ? 'checked' : ''}" data-toggle-fe="${tr.id}|${en.id}">${en.watched ? '✓' : ''}</button>
                  <strong style="flex:1;font-size:14.5px;">${esc(en.title)}</strong>
                  <div class="stars">
                    ${[1, 2, 3, 4, 5].map((n) => `<button type="button" class="star-btn ${en.rating >= n ? 'lit' : ''}" data-rate-fe="${tr.id}|${en.id}|${n}">★</button>`).join('')}
                  </div>
                  <button class="btn btn-ghost btn-xs text-danger" data-del-fe="${tr.id}|${en.id}">✕</button>
                </div>
                <input class="input" data-rev-fe="${tr.id}|${en.id}" value="${esc(en.review || '')}" placeholder="Write a 1-sentence Letterboxd-style micro-review..." style="padding:6px 10px;font-size:12.5px;" />
              </div>
            `).join('') || '<div class="text-muted" style="font-size:12.5px;">Add films, albums, or shows below!</div>'}
          </div>

          <form class="inline-form" data-add-fe="${tr.id}">
            <input class="input" name="title" placeholder="Add film or album (e.g., Arrival 2016)..." style="flex:1;padding:7px 10px;" required />
            <button class="btn btn-xs" type="submit">+ Add Title</button>
          </form>
        </div>
      `;
    }).join('');

    host.innerHTML = `
      <section class="stack" style="margin-bottom:18px;">${tracksHTML}</section>
      <section class="card">
        <div class="card-header"><h2 class="card-title">+ Start a New Filmography / Discography Rabbit Hole</h2></div>
        <form id="form-add-track" class="inline-form">
          <input class="input" name="creator" placeholder="Director, Actor, or Composer (e.g., Denis Villeneuve, J. K. Simmons, Joe Hisaishi)..." style="flex:1;min-width:240px;" required />
          <select class="select" name="role" style="width:140px;">
            <option>Director</option>
            <option>Actor</option>
            <option>Composer / Artist</option>
            <option>Studio</option>
          </select>
          <button class="btn btn-primary" type="submit">+ Start Track</button>
        </form>
      </section>
    `;

    host.querySelectorAll('[data-film-search]').forEach((b) => {
      b.addEventListener('click', () => {
        window.AtelierUI.navigate('search');
        if (window.AtelierSearchView) window.AtelierSearchView.runSearch(b.dataset.filmSearch);
      });
    });
    host.querySelectorAll('[data-del-track]').forEach((b) => {
      b.addEventListener('click', () => S.mutate(() => { const w = ensureWC(); w.filmTracks = w.filmTracks.filter((x) => x.id !== b.dataset.delTrack); }));
    });
    host.querySelectorAll('[data-add-fe]').forEach((frm) => {
      frm.addEventListener('submit', (e) => {
        e.preventDefault();
        const title = new FormData(e.target).get('title').trim();
        if (!title) return;
        S.mutate(() => {
          const tr = ensureWC().filmTracks.find((x) => x.id === frm.dataset.addFe);
          if (tr) tr.entries.push({ id: S.uid('fe'), title, rating: 0, review: '', watched: false });
        });
      });
    });
    host.querySelectorAll('[data-toggle-fe]').forEach((b) => {
      b.addEventListener('click', () => {
        const [tid, eid] = b.dataset.toggleFe.split('|');
        S.mutate(() => {
          const en = ensureWC().filmTracks.find((x) => x.id === tid)?.entries?.find((y) => y.id === eid);
          if (en) en.watched = !en.watched;
        });
      });
    });
    host.querySelectorAll('[data-rate-fe]').forEach((b) => {
      b.addEventListener('click', () => {
        const [tid, eid, stars] = b.dataset.rateFe.split('|');
        S.mutate(() => {
          const en = ensureWC().filmTracks.find((x) => x.id === tid)?.entries?.find((y) => y.id === eid);
          if (en) { en.rating = Number(stars); en.watched = true; }
        });
      });
    });
    host.querySelectorAll('[data-rev-fe]').forEach((inp) => {
      inp.addEventListener('change', () => {
        const [tid, eid] = inp.dataset.revFe.split('|');
        S.mutate(() => {
          const en = ensureWC().filmTracks.find((x) => x.id === tid)?.entries?.find((y) => y.id === eid);
          if (en) en.review = inp.value;
        });
      });
    });
    host.querySelectorAll('[data-del-fe]').forEach((b) => {
      b.addEventListener('click', () => {
        const [tid, eid] = b.dataset.delFe.split('|');
        S.mutate(() => {
          const tr = ensureWC().filmTracks.find((x) => x.id === tid);
          if (tr) tr.entries = tr.entries.filter((y) => y.id !== eid);
        });
      });
    });
    host.querySelector('#form-add-track').addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      S.mutate(() => {
        ensureWC().filmTracks.unshift({ id: S.uid('ft'), creator: fd.get('creator').trim(), role: fd.get('role'), entries: [] });
      });
      window.AtelierUI.toast('New filmography track started!');
    });
  }

  function renderWorldHub(container) {
    const wc = ensureWC();
    if (!['map', 'codex', 'timeline'].includes(ui.tab)) ui.tab = 'map';
    container.innerHTML = `
      <div class="filter-bar" style="justify-content:space-between;margin-bottom:12px;">
        <div class="filter-bar">
          <button class="filter-chip ${ui.tab === 'map' ? 'active' : ''}" data-wh-tab="map">🗺️ Mapmaker</button>
          <button class="filter-chip ${ui.tab === 'codex' ? 'active' : ''}" data-wh-tab="codex">📖 Codex (${(wc.codex || []).length})</button>
          <button class="filter-chip ${ui.tab === 'timeline' ? 'active' : ''}" data-wh-tab="timeline">🕰️ Timeline (${(wc.timeline || []).length})</button>
        </div>
        <button class="btn btn-xs" id="wc-compile-zine" title="Export your maps, stories, codex & zine as a printable booklet">📘 Compile Zine</button>
      </div>
      <div id="wc-body"></div>
    `;
    container.querySelectorAll('[data-wh-tab]').forEach((b) => {
      b.addEventListener('click', () => { ui.tab = b.dataset.whTab; S.saveNavPref('wcTab', ui.tab); renderWorldHub(container); });
    });
    container.querySelector('#wc-compile-zine').addEventListener('click', () => {
      if (window.AtelierZine) window.AtelierZine.openPrintableZine();
    });
    const host = container.querySelector('#wc-body');
    if (ui.tab === 'map') renderMapTab(host, wc);
    else if (ui.tab === 'codex') renderCodexTab(host, wc);
    else renderTimelineTab(host, wc);
  }

  function initChronoOrder(roundIdx, isDaily = false) {
    const items = CHRONO_ROUNDS[roundIdx % CHRONO_ROUNDS.length].items.map((x, idx) => Object.assign({ origIdx: idx }, x));
    const arr = seededShuffle(items, isDaily ? (daySeed(173) + roundIdx * 31) : Math.floor(Math.random() * 1e9));
    if (arr.every((it, i) => it.origIdx === i)) {
      const tmp = arr[0]; arr[0] = arr[arr.length - 1]; arr[arr.length - 1] = tmp;
    }
    ui.chronoOrder = arr;
    ui.chronoChecked = false;
    ui.chronoSel = -1;
  }

  function renderChronoGame(host, wc) {
    syncDailyMiniGames();
    const deck = ui.dailyDecks.chrono;
    const isDaily = ui.chronoPos === 0;
    const roundIdx = deck[ui.chronoPos % deck.length];
    const round = CHRONO_ROUNDS[roundIdx];
    if (!ui.chronoOrder) initChronoOrder(roundIdx, isDaily);
    const list = ui.chronoOrder;
    const correctCount = list.filter((it, idx) => it.origIdx === idx).length;
    const fmtYear = (y) => y < 0 ? `${Math.abs(y)} BCE` : String(y);

    host.innerHTML = `
      <section class="card" style="border-color:var(--craft);">
        <div class="card-header" style="flex-wrap:wrap;">
          <div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
              <span class="pill pill-craft">${isDaily ? `📅 Today’s Timeline · ${esc(round.theme)}` : `🎲 Bonus #${ui.chronoPos} · ${esc(round.theme)}`}</span>
              ${isDaily && ui.dailyState?.solved?.chrono ? '<span class="pill pill-body">✓ Daily Done</span>' : ''}
              ${!isDaily ? '<button type="button" class="btn btn-ghost btn-xs" id="btn-chrono-back-daily">↩ Today’s Daily</button>' : ''}
            </div>
            <h2 class="card-title" style="margin-top:6px;">Order Earliest → Latest</h2>
          </div>
          <div style="display:flex;gap:8px;align-items:center;">
            <span class="pill pill-mind">Mini-Game Score: ${wc.geoScore || 0}</span>
          </div>
        </div>
        <p class="text-muted" style="font-size:13px;margin:0 0 12px;">Click any two cards to swap them (or use ↑ / ↓), putting the <strong>oldest event on top</strong> and the <strong>newest on bottom</strong>.</p>
        <div class="stack" style="gap:8px;margin-bottom:14px;">
          ${list.map((it, idx) => {
            const isRight = ui.chronoChecked && it.origIdx === idx;
            const isWrong = ui.chronoChecked && it.origIdx !== idx;
            const isSel = !ui.chronoChecked && ui.chronoSel === idx;
            return `
              <div class="chrono-row ${isRight ? 'is-correct' : ''} ${isWrong ? 'is-wrong' : ''} ${isSel ? 'is-selected' : ''}" data-chrono-pick="${idx}">
                <span class="pill ${isRight ? 'pill-body' : isWrong ? 'pill-culture' : 'pill-craft'}">#${idx + 1}</span>
                <div style="flex:1;font-weight:700;font-size:14px;">${esc(it.label)}</div>
                ${ui.chronoChecked
                  ? `<span class="pill pill-wealth">${fmtYear(it.year)}</span>`
                  : `<div style="display:flex;gap:4px;">
                      <button type="button" class="btn btn-ghost btn-xs" data-chrono-up="${idx}" ${idx === 0 ? 'disabled' : ''}>↑</button>
                      <button type="button" class="btn btn-ghost btn-xs" data-chrono-down="${idx}" ${idx === list.length - 1 ? 'disabled' : ''}>↓</button>
                    </div>`}
              </div>
            `;
          }).join('')}
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
          ${ui.chronoChecked
            ? `<div style="font-weight:700;color:${correctCount === 4 ? 'var(--body)' : 'var(--craft)'};">
                ${correctCount === 4 ? '🎯 Perfect timeline! (+25 pts)' : `Got ${correctCount}/4 in the right spot (+${correctCount * 5} pts)`}
               </div>
               <button class="btn btn-primary btn-sm" id="btn-chrono-next">${isDaily ? '🎲 Play Bonus Timeline →' : 'Next Bonus Timeline →'}</button>`
            : `<span class="text-muted" style="font-size:12px;">Tip: Click two rows to swap them quickly!</span>
               <button class="btn btn-primary btn-sm" id="btn-chrono-check">✓ Check Order</button>`}
        </div>
      </section>
    `;

    const backDaily = host.querySelector('#btn-chrono-back-daily');
    if (backDaily) {
      backDaily.addEventListener('click', () => {
        ui.chronoPos = 0;
        if (ui.dailyState?.chronoDaily?.order) {
          ui.chronoOrder = ui.dailyState.chronoDaily.order;
          ui.chronoChecked = !!ui.dailyState.chronoDaily.checked;
        } else {
          initChronoOrder(deck[0], true);
        }
        renderChronoGame(host, wc);
      });
    }

    const swap = (a, b) => {
      const t = ui.chronoOrder[a]; ui.chronoOrder[a] = ui.chronoOrder[b]; ui.chronoOrder[b] = t;
      ui.chronoSel = -1;
      if (isDaily && ui.dailyState) {
        ui.dailyState.chronoDaily = { checked: ui.chronoChecked, order: ui.chronoOrder };
        saveDailyMiniState();
      }
      renderChronoGame(host, wc);
    };
    host.querySelectorAll('[data-chrono-up]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); const i = Number(b.dataset.chronoUp); if (i > 0) swap(i, i - 1); }));
    host.querySelectorAll('[data-chrono-down]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); const i = Number(b.dataset.chronoDown); if (i < list.length - 1) swap(i, i + 1); }));
    host.querySelectorAll('[data-chrono-pick]').forEach((row) => {
      row.addEventListener('click', () => {
        if (ui.chronoChecked) return;
        const idx = Number(row.dataset.chronoPick);
        if (ui.chronoSel < 0) { ui.chronoSel = idx; renderChronoGame(host, wc); }
        else if (ui.chronoSel === idx) { ui.chronoSel = -1; renderChronoGame(host, wc); }
        else { swap(ui.chronoSel, idx); }
      });
    });

    const checkBtn = host.querySelector('#btn-chrono-check');
    if (checkBtn) {
      checkBtn.addEventListener('click', () => {
        ui.chronoChecked = true;
        if (isDaily && ui.dailyState) {
          ui.dailyState.chronoDaily = { checked: true, order: ui.chronoOrder };
          ui.dailyState.solved.chrono = true;
          saveDailyMiniState();
        }
        const hits = ui.chronoOrder.filter((it, idx) => it.origIdx === idx).length;
        const pts = hits === 4 ? 25 : hits * 5;
        if (pts > 0) S.mutate(() => { ensureWC().geoScore = (ensureWC().geoScore || 0) + pts; });
        else if (isDaily && host.parentElement) renderMiniGamesHub(host.parentElement);
        else renderChronoGame(host, wc);
      });
    }
    const nextBtn = host.querySelector('#btn-chrono-next');
    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        ui.chronoPos = ui.chronoPos + 1;
        if (ui.chronoPos >= deck.length) ui.chronoPos = 1;
        initChronoOrder(deck[ui.chronoPos], false);
        renderChronoGame(host, wc);
      });
    }
  }

  function renderThreeClueGame(host, wc) {
    syncDailyMiniGames();
    const deck = ui.dailyDecks.clues;
    const isDaily = ui.cluePos === 0;
    const roundIdx = deck[ui.cluePos % deck.length];
    const r = THREE_CLUE_ROUNDS[roundIdx];
    const shuffledChoices = seededShuffle(r.choices, daySeed(211) + roundIdx * 6151);
    const solved = ui.clueAnswered !== null;
    const isRight = ui.clueAnswered === r.answer;
    const pts = ui.clueShown === 1 ? 30 : ui.clueShown === 2 ? 20 : 10;

    host.innerHTML = `
      <section class="card" style="border-color:var(--culture);">
        <div class="card-header" style="flex-wrap:wrap;">
          <div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
              <span class="pill pill-culture">${isDaily ? `📅 Today’s 3-Clue Guess · ${esc(r.category)}` : `🎲 Bonus #${ui.cluePos} · ${esc(r.category)}`}</span>
              ${isDaily && ui.dailyState?.solved?.clues ? '<span class="pill pill-body">✓ Daily Done</span>' : ''}
              ${!isDaily ? '<button type="button" class="btn btn-ghost btn-xs" id="btn-3c-back-daily">↩ Today’s Daily</button>' : ''}
            </div>
            <h2 class="card-title" style="margin-top:6px;">Who or What Is It?</h2>
          </div>
          <div style="display:flex;gap:8px;align-items:center;">
            <span class="pill pill-craft">Score: ${wc.geoScore || 0}</span>
          </div>
        </div>
        <div class="stack" style="gap:9px;margin-bottom:14px;">
          ${r.clues.slice(0, solved ? 3 : ui.clueShown).map((cl, i) => `
            <div class="journal-entry ${i === 0 ? 'jrn-scene' : i === 1 ? 'jrn-oracle' : 'jrn-gen'}">
              <span class="pill" style="margin-bottom:4px;">Clue ${i + 1}</span>
              <div style="font-size:14px;">${esc(cl)}</div>
            </div>
          `).join('')}
        </div>
        ${!solved && ui.clueShown < 3 ? `<button class="btn btn-sm" id="btn-3c-more" style="margin-bottom:14px;">🔎 Reveal Clue ${ui.clueShown + 1} (${ui.clueShown === 1 ? 20 : 10} pts instead of ${pts})</button>` : ''}
        <div class="grid-2" style="gap:10px;">
          ${shuffledChoices.map((ch) => {
            let cls = 'trivia-choice';
            if (solved) {
              if (ch === r.answer) cls += ' is-correct';
              else if (ch === ui.clueAnswered) cls += ' is-wrong';
            }
            return `<button type="button" class="${cls}" data-3c-guess="${esc(ch)}" ${solved ? 'disabled' : ''}>${esc(ch)}</button>`;
          }).join('')}
        </div>
        ${solved ? `
          <div class="oracle-answer-box" style="margin-top:14px;border-color:${isRight ? 'var(--body)' : 'var(--culture)'};">
            <div class="oracle-verdict" style="color:${isRight ? 'var(--body)' : 'var(--culture)'};">
              ${isRight ? `🎯 Nailed it! (+${pts} pts)` : `Close! It was ${esc(r.answer)}`}
            </div>
            <p class="item-note" style="color:var(--text);margin-top:6px;">${esc(r.reveal)}</p>
            <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap;align-items:center;">
              <button class="btn btn-primary btn-sm" id="btn-3c-next">${isDaily ? '🎲 Play Bonus Mystery →' : 'Next Bonus Mystery →'}</button>
              <button class="btn btn-xs" id="btn-3c-search">🔍 Look Up "${esc(r.answer)}"</button>
              <span class="text-muted" style="font-size:12px;">Next daily: <span data-daily-countdown>${esc(formatMiniResetCountdown())}</span></span>
            </div>
          </div>
        ` : ''}
      </section>
    `;

    const backDaily = host.querySelector('#btn-3c-back-daily');
    if (backDaily) {
      backDaily.addEventListener('click', () => {
        ui.cluePos = 0;
        ui.clueShown = ui.dailyState?.clueDaily?.cluesShown || 1;
        ui.clueAnswered = ui.dailyState?.clueDaily?.answered ?? null;
        renderThreeClueGame(host, wc);
      });
    }

    const more = host.querySelector('#btn-3c-more');
    if (more) {
      more.addEventListener('click', () => {
        ui.clueShown = Math.min(3, ui.clueShown + 1);
        if (isDaily && ui.dailyState) {
          ui.dailyState.clueDaily.cluesShown = ui.clueShown;
          saveDailyMiniState();
        }
        renderThreeClueGame(host, wc);
      });
    }
    host.querySelectorAll('[data-3c-guess]').forEach((b) => {
      b.addEventListener('click', () => {
        if (ui.clueAnswered !== null) return;
        ui.clueAnswered = b.dataset['3cGuess'];
        const ok = ui.clueAnswered === r.answer;
        if (isDaily && ui.dailyState) {
          ui.dailyState.clueDaily = { cluesShown: ui.clueShown, answered: ui.clueAnswered };
          ui.dailyState.solved.clues = true;
          saveDailyMiniState();
        }
        if (ok) S.mutate(() => { ensureWC().geoScore = (ensureWC().geoScore || 0) + pts; });
        else if (isDaily && host.parentElement) renderMiniGamesHub(host.parentElement);
        else renderThreeClueGame(host, wc);
      });
    });
    const next = host.querySelector('#btn-3c-next');
    if (next) {
      next.addEventListener('click', () => {
        ui.cluePos = ui.cluePos + 1;
        if (ui.cluePos >= deck.length) ui.cluePos = 1;
        ui.clueShown = 1;
        ui.clueAnswered = null;
        renderThreeClueGame(host, wc);
      });
    }
    const srch = host.querySelector('#btn-3c-search');
    if (srch) srch.addEventListener('click', () => { window.AtelierUI.navigate('search'); window.AtelierSearchView?.runSearch(r.answer); });
  }

  function renderMiniGamesHub(container) {
    syncDailyMiniGames();
    const wc = ensureWC();
    const sol = ui.dailyState?.solved || {};
    const solvedTodayCount = ['geo', 'chrono', 'clues', 'scoundrel'].filter((k) => sol[k]).length;

    container.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:6px;">
        <div class="filter-bar">
          <button class="filter-chip ${ui.miniTab === 'geo' ? 'active' : ''}" data-mini-tab="geo">🌍 Geo-Detective${sol.geo ? ' ✓' : ''}</button>
          <button class="filter-chip ${ui.miniTab === 'clues' ? 'active' : ''}" data-mini-tab="clues">🎭 3-Clue Guess${sol.clues ? ' ✓' : ''}</button>
          <button class="filter-chip ${ui.miniTab === 'chrono' ? 'active' : ''}" data-mini-tab="chrono">📅 Chronology${sol.chrono ? ' ✓' : ''}</button>
          <button class="filter-chip ${ui.miniTab === 'scoundrel' ? 'active' : ''}" data-mini-tab="scoundrel">🃏 Scoundrel${sol.scoundrel ? ' ✓' : ''}</button>
        </div>
        <div class="text-muted" style="font-size:12px;">
          Daily puzzles (${solvedTodayCount}/4) · <span data-daily-countdown>${esc(formatMiniResetCountdown())}</span>
        </div>
      </div>
      <div id="mini-game-host"></div>
    `;
    container.querySelectorAll('[data-mini-tab]').forEach((b) => {
      b.addEventListener('click', () => { ui.miniTab = b.dataset.miniTab; S.saveNavPref('miniTab', ui.miniTab); renderMiniGamesHub(container); });
    });
    const host = container.querySelector('#mini-game-host');
    if (ui.miniTab === 'scoundrel') renderScoundrelGame(host, wc);
    else if (ui.miniTab === 'chrono') renderChronoGame(host, wc);
    else if (ui.miniTab === 'clues') renderThreeClueGame(host, wc);
    else renderGeoTab(host, wc);
  }

  function renderSingleTab(container, tabKey) {
    const wc = ensureWC();
    if (tabKey === 'geo') renderMiniGamesHub(container);
    else if (tabKey === 'zine') renderZineTab(container, wc);
    else if (tabKey === 'film') renderFilmTab(container, wc);
    else if (tabKey === 'codex') renderCodexTab(container, wc);
    else if (tabKey === 'timeline') renderTimelineTab(container, wc);
    else renderMapTab(container, wc);
  }

  window.AtelierWorldcraftView = {
    renderWorldcraft,
    renderWorldHub,
    renderMiniGamesHub,
    renderSingleTab,
    syncDailyMiniGames,
    getTab: () => ui.tab,
    setTab: (t) => { ui.tab = t; },
    setMiniTab: (m) => { ui.miniTab = m; },
    openCodexPage: (id) => { ui.tab = 'codex'; ui.activeCodexId = id; ui.codexEditing = false; }
  };
})();

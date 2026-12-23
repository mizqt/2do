/* =========================================================
   My Atelier — Solo TTRPG Tabletop (Deluxe Edition)
   Multi-Campaign Save Slots · Visual SVG Progress Clocks ·
   Initiative & Combat Tracker · Polyhedral Dice ·
   Mythic Oracle · Genre Generators · Adventure Journal
   ========================================================= */

(function () {
  const S = window.AtelierStore;
  const esc = S.escapeHTML;

  const ACTIONS = [
    'Uncover', 'Betray', 'Protect', 'Follow', 'Bargain', 'Shatter', 'Whisper', 'Infiltrate',
    'Rescue', 'Awaken', 'Forge', 'Conceal', 'Escape', 'Decode', 'Summon', 'Mend',
    'Ambush', 'Navigate', 'Challenge', 'Borrow', 'Reveal', 'Sabotage', 'Befriend', 'Endure'
  ];

  const THEMES = [
    'Lantern', 'Crown', 'Harbor', 'Secret', 'Oath', 'Signal', 'Relic', 'Shadow',
    'Key', 'Archive', 'Storm', 'Debt', 'Mirror', 'Border', 'Map', 'Echo',
    'Clockwork', 'Sanctuary', 'Mask', 'Bridge', 'Rumor', 'Flame', 'Memory', 'Keyhole'
  ];

  // Illustrated 12-Card Story Oracle Deck (inline woodcut SVG glyphs!)
  const STORY_CARDS = [
    { name: 'The Sunken Lighthouse', upright: 'A hidden truth beckons through fog', reversed: 'A false beacon lures you off course', svg: '<path d="M24 8 L29 18 L19 18 Z M21 18 L27 18 L29 38 L19 38 Z M12 38 Q24 33 36 38 M24 3 L24 6 M13 11 L16 13 M35 11 L32 13" />' },
    { name: 'The Broken Crown',      upright: 'Power changes hands; an authority falters', reversed: 'Pride or an old oath refuses to bend', svg: '<path d="M10 34 L13 16 L21 24 L24 12 L27 24 L35 16 L38 34 Z M23 26 L26 34" />' },
    { name: 'The Lantern Moth',      upright: 'Fragile beauty drawn to danger', reversed: 'Obsession blinds someone to a trap', svg: '<path d="M24 12 L24 36 M24 16 C12 10 8 22 24 25 C40 22 36 10 24 16 M24 25 C14 27 14 37 24 33 C34 37 34 27 24 25" />' },
    { name: 'The Hollow Compass',    upright: 'A strange destination calls beyond maps', reversed: 'Lost bearings; time or space twists', svg: '<circle cx="24" cy="24" r="14"/><polygon points="24,13 28,24 24,35 20,24"/>' },
    { name: 'The Clockwork Key',     upright: 'A clever mechanism or secret door opens', reversed: 'Something locked was meant to stay shut', svg: '<circle cx="17" cy="24" r="7"/><path d="M24 24 L39 24 M33 24 L33 30 M37 24 L37 29"/>' },
    { name: 'The Crossing Bridge',   upright: 'A threshold, bargain, or safe passage', reversed: 'A toll demanded or bridge burned behind', svg: '<path d="M8 32 L40 32 M10 32 Q24 14 38 32 M16 26 L16 32 M24 23 L24 32 M32 26 L32 32"/>' },
    { name: 'The Veiled Stranger',   upright: 'An unexpected ally arrives in disguise', reversed: 'Hidden motives behind a warm smile', svg: '<path d="M14 38 C14 22 18 10 24 10 C30 10 34 22 34 38 Z M18 22 Q24 26 30 22"/>' },
    { name: 'The Salt Tide',         upright: 'Old things wash ashore; renewal arrives', reversed: 'Time runs short; something is swept away', svg: '<path d="M8 20 Q16 14 24 20 T40 20 M8 28 Q16 22 24 28 T40 28 M8 36 Q16 30 24 36 T40 36"/>' },
    { name: 'The Burning Archive',   upright: 'Forbidden knowledge illuminates the dark', reversed: 'Evidence or history is being erased', svg: '<path d="M12 34 L12 16 Q18 13 24 16 Q30 13 36 16 L36 34 Q30 31 24 34 Q18 31 12 34 Z M24 16 L24 34 M24 6 Q28 10 24 13 Q20 10 24 6"/>' },
    { name: 'The Mirror Gate',       upright: 'Reflection reveals a twin or parallel path', reversed: 'Illusion, doppelganger, or self-doubt', svg: '<rect x="13" y="9" width="22" height="30" rx="11"/><path d="M19 18 L27 14 M19 25 L29 20"/>' },
    { name: 'The Wandering Cat',     upright: 'Luck, curiosity, and quiet independence', reversed: 'A mischievous detour steals attention', svg: '<path d="M14 36 L14 20 L18 12 L22 18 L26 18 L30 12 L34 20 L34 36 Z M20 25 L20 27 M28 25 L28 27 M22 30 Q24 32 26 30"/>' },
    { name: 'The Iron Bell',         upright: 'A warning rings out; a faction awakens', reversed: 'Eerie silence right before the storm', svg: '<path d="M14 33 L34 33 L31 26 C31 18 28 12 24 12 C20 12 17 18 17 26 Z M24 9 L24 12 M22 33 A2 2 0 0 0 26 33"/>' }
  ];

  const HERO_SIGILS = ['🧭', '🗡️', '🔮', '📜', '🦊', '🕯️'];

  const TABLES = {
    Fantasy: {
      npcs: [
        'Bramwell the Ink-Stained — soft-spoken cartographer who refuses to look at mirrors',
        'Sera of the Glass Loom — brisk tavern brewer secretly smuggling old royal letters',
        'Vesper Kael — cheerful bounty hunter with a tiny clockwork sparrow on her shoulder',
        'Brother Oren — retired bridge-keeper who remembers everyone’s true name',
        'Mina Thorn — street musician whose lute strings glow faint blue near magic',
        'Captain Haldor — gruff riverboat pilot searching for a sunken bell tower'
      ],
      locations: [
        'A misty terraced market built directly into the ribs of an ancient stone viaduct',
        'The Amber Conservatory — an overgrown glasshouse where lantern-moths nest',
        'A crooked cliffside lighthouse whose beacon shines emerald only at midnight',
        'Sunken Bell Square — ankle-deep tidewater reflecting rows of paper lanterns',
        'The Winding Archive — a spiral tower where ladders slide on brass rails'
      ],
      twists: [
        'The item you were looking for was already swapped for a clever forgery hours ago.',
        'A friendly face from earlier suddenly appears—and they are being chased.',
        'A strange fog rolls in and muffles all sound beyond ten paces.',
        'Someone left a coded message written specifically for you on the wall.',
        'What looked like a monster is actually guarding something fragile.'
      ],
      loot: [
        'Silver Pocket Astrolabe (points toward the nearest hidden doorway once per day)',
        'Vial of Phosphor Ink (glows warmly when writing true statements)',
        'Wax-Sealed Letter bearing a broken crown emblem',
        'Warm Hearthstone Pebble (keeps your cloak dry and warm through any storm)',
        'Brass Skeleton Key missing one tooth'
      ],
      hooks: [
        'A courier collapses at your table, pressing a damp leather tube into your hand: "Don’t let the harbor master see it."',
        'Every clock in the town square stops at 11:14, and a stray black hound tugs gently at your sleeve.',
        'You discover your own name sketched in the margin of a 200-year-old map at a market stall.'
      ]
    },
    'Sci-Fi / Neon': {
      npcs: [
        'Kira-9 — gentle repair android who collects vintage cassette tapes',
        'Juno Park — hyper-caffeinated data courier with glowing chrome knuckles',
        'Dr. Solis Vance — ex-orbital botanist running an illegal rooftop greenhouse',
        'Rico "Static" — noodle-stand chef who hears every encrypted frequency on the block',
        'Nadia Cross — corporate archivist trying to erase one specific memory file'
      ],
      locations: [
        'Rain-slicked Neon Alley beneath a towering holographic koi fish',
        'Deck 14 Tramway — half-abandoned sky-train station suspended above the clouds',
        'The Quiet Laundromat — 24/7 hum of dryers hiding an underground hacker lounge',
        'Orbital Junkyard Dock — drifting hulls lit by welding arcs and distant starlight',
        'Sunken Metro Bazaar — glowing paper stalls selling salvaged starship parts'
      ],
      twists: [
        'Your communicator buzzes with a message timestamped 40 minutes in the future.',
        'Facility power flickers—security locks disengage, but backup drones wake up.',
        'The AI controlling the building politely asks you for a favor instead of sounding the alarm.',
        'Someone on the same frequency is mimicking your voice.',
        'A quiet bystander reveals they’ve been tracking the exact same signal.'
      ],
      loot: [
        'Encrypted Obsidian Data-Shard (hums softly when held near a terminal)',
        'Single-Use Holo-Decoy Coin',
        'Cracked Visor Lens that highlights heat trails for 10 minutes',
        'VIP Transit Pass for the Upper Ring Maglev',
        'Warm Tin of Real Earth-Grown Coffee Beans'
      ],
      hooks: [
        'At 3 AM, every vending machine on the street prints the same set of coordinates on its receipt paper.',
        'An old orbital distress beacon pings directly from the basement of a sleepy downtown bakery.',
        'A stranger leaves a sleek silver briefcase on your booth seat and whispers, "It wakes up at sunrise."'
      ]
    },
    'Cozy Mystery': {
      npcs: [
        'Ms. Evelyn Hart — sharp-eyed bookshop owner who notices muddy shoe prints instantly',
        'Toby Lin — local pastry chef who knows every rumor before the morning paper prints',
        'Arthur Pendelton — retired watchmaker with an uncanny memory for train timetables',
        'Clara Moss — botanical illustrator always sketching in the park pavilion',
        'Inspector Reyes — weary detective who secretly loves solving puzzles over hot tea'
      ],
      locations: [
        'A creaky seaside bookshop where rain taps softly against bay windows',
        'The Old Botanical Greenhouse at dusk, smelling of damp earth and jasmine',
        'Platform 3 of a sleepy countryside train station with flickering warm lamps',
        'The Clocktower Café overlooking a cobbled square',
        'An eccentric collector’s attic packed with postcards, globes, and brass telescopes'
      ],
      twists: [
        'The alibi checks out—except the train mentioned was delayed by twenty minutes that night.',
        'A stray ginger cat drops a shiny missing key right next to your boot.',
        'Two suspects who claimed they never met share the exact same handwriting.',
        'The missing heirloom wasn’t stolen—it was hidden on purpose to protect someone.',
        'An overlooked postcard tucked inside a library book changes the entire timeline.'
      ],
      loot: [
        'Torn Ticket Stub from the 8:15 Coastal Express',
        'Brass Magnifying Glass with initials "M.V." engraved on the handle',
        'Half-burned Recipe Card with a cipher written in pencil on the back',
        'Vintage Postcard postmarked from a town that no longer appears on maps',
        'Small Velvet Pouch containing a mismatched cufflink'
      ],
      hooks: [
        'During the autumn lantern festival, the town’s prized brass weathervane vanishes—leaving behind a single origami crane.',
        'Inside a secondhand mystery novel you just bought, someone underlined twelve words that spell an address down the street.',
        'The café’s regular 4 PM pianist leaves mid-song without taking their coat or sheet music.'
      ]
    }
  };

  const tableUI = {
    mode: S.getNavPref('ttrpgMode', 'gm'), // 'gm' | 'manual'
    gmThinking: false,
    modifier: 0,
    d20Mode: 'normal',
    lastRoll: null,
    lastOracle: null,
    lastSpark: null,
    lastDraw: null,
    lastGen: null,
    draftScene: '',
    autoLogRolls: true,
    drawers: { tarot: false, clocks: false, gen: false, combat: false }
  };

  /* -------------------------------------------------------
     BACK-AND-FORTH INTERACTIVE GM ENGINE
     Works 100% offline/zero-key AND upgrades automatically
     if a Gemini API key is saved in Discussion Bubble ⚙️!
     ------------------------------------------------------- */
  function isIndonesianMsg(text) {
    return /\b(aku|saya|buka|tanya|periksa|cek|lari|serang|lawan|sembunyi|ikuti|bicara|ambil|lihat|masuk|keluar|cari|tolong|coba|pakai|pelan|diam|siapa|apa|dimana|kenapa|gimana)\b/i.test(` ${text} `);
  }

  const CUSTOM_SETTINGS = [
    { id: 'Blank Custom',       icon: '✏️', hook: '' },
    { id: 'Cozy Fantasy',       icon: '⚔️', hook: 'Rain taps against the lanterns of a hillside inn. A courier drops a sealed letter on your table with a single message: “Meet me at the old watchtower before midnight.”' },
    { id: 'Nusantara Folklore', icon: '🌋', hook: 'Monsoon mist rolls over an ancient coastal temple as gamelan echoes from an empty courtyard—and a weathered brass kris hums warmly at your belt.' },
    { id: 'Sports Underdog',    icon: '⚽', hook: 'Five minutes left in the cup semifinal. Your tiny neighborhood squad is tied 1–1 against the league giants, the rain is pouring, and the crowd is screaming your name.' },
    { id: 'Noir Detective',     icon: '🕵️', hook: 'Neon reflects off wet asphalt outside your cramped 4th-floor office when a stranger drops a vintage brass key on your desk: “Find who owns this before sunrise.”' },
    { id: 'Zombie Survival',    icon: '🔦', hook: 'The mall generator sputters out at 2:11 AM. Somewhere down the darkened escalator, a radio crackles with a human voice asking if anyone is still alive.' },
    { id: 'Space Pirates',      icon: '🚀', hook: 'Your battered freighter drops out of warp inside an asteroid graveyard—just as a gilded imperial courier ship drifts past with its engines dead.' }
  ];

  function createCustomStoryRecord({ heroName, heroRole, genreTitle, opening, mode = 'gm' }) {
    const cleanHero = (heroName || '').trim() || 'Traveler';
    const cleanRole = (heroRole || '').trim() || 'Adventurer';
    const cleanGenreTitle = (genreTitle || '').trim() || 'Original Story';
    const cleanOpening = (opening || '').trim() || `The first chapter of ${cleanGenreTitle} begins. Everything is quiet—for now.`;
    const baseGenre = /space|sci|cyber|neon/i.test(cleanGenreTitle)
      ? 'Sci-Fi / Neon'
      : /mystery|noir|detective|sports|zombie/i.test(cleanGenreTitle)
        ? 'Cozy Mystery'
        : 'Fantasy';

    S.mutate(() => {
      const { root: r } = ensureStoreTtrpg();
      const nc = createCampaign(`${cleanHero} — ${cleanGenreTitle}`, baseGenre);
      nc.character.name = cleanHero;
      nc.character.role = cleanRole;
      nc.character.hook = `Starring in ${cleanGenreTitle}`;
      nc.gmChat = [{
        id: S.uid('gm'),
        role: 'gm',
        text: `${cleanOpening}\n\n**${cleanHero}** (${cleanRole}), the spotlight is on you. What do you do?`,
        choices: ['Investigate the immediate clue closely', 'Talk to the nearest person or ally', 'Take a bold, risky first move']
      }];
      nc.journal = [{ id: S.uid('jrn'), kind: 'scene', time: 'Scene 1', text: cleanOpening }];
      r.campaigns.unshift(nc);
      r.activeCampaignId = nc.id;
    });
    tableUI.mode = mode;
    S.saveNavPref('ttrpgMode', mode);
    window.AtelierUI?.toast(`Started "${cleanHero} — ${cleanGenreTitle}"! 🎭`);
  }

  function openCustomStoryModal(onCreated) {
    let root = document.getElementById('ttrpg-custom-root');
    if (!root) {
      root = document.createElement('div');
      root.id = 'ttrpg-custom-root';
      document.body.appendChild(root);
    }
    let pickedSetting = 'Blank Custom';
    let genreVal = '';
    let customHook = '';
    let heroVal = '';
    let roleVal = '';

    const renderM = () => {
      root.innerHTML = `
        <div class="modal-backdrop" id="ttrpg-cs-bg" role="dialog" aria-modal="true" aria-label="Start New Story">
          <div class="modal-card" style="max-width:540px;">
            <div class="modal-header">
              <h2>✨ Start a New Solo Story</h2>
              <button class="icon-btn" id="ttrpg-cs-close" aria-label="Close">✕</button>
            </div>
            <form id="form-custom-story" class="modal-body" style="gap:12px;">
              <div class="form-grid">
                <div class="field-group">
                  <label class="field-label">Hero Name</label>
                  <input class="input" name="heroName" value="${esc(heroVal)}" placeholder="e.g., Budi, Aria, Kai" required autofocus />
                </div>
                <div class="field-group">
                  <label class="field-label">Role / Vibe</label>
                  <input class="input" name="heroRole" value="${esc(roleVal)}" placeholder="e.g., Rookie Striker, Street Mage" required />
                </div>
              </div>
              <div>
                <div class="field-label" style="margin-bottom:6px;">Optional Quick Vibe Starter (or stay blank and write your own):</div>
                <div class="filter-bar">
                  ${CUSTOM_SETTINGS.map((s) => `
                    <button type="button" class="filter-chip ${pickedSetting === s.id ? 'active' : ''}" data-cs-preset="${esc(s.id)}" style="padding:4px 10px;font-size:12px;">${s.icon} ${esc(s.id)}</button>
                  `).join('')}
                </div>
              </div>
              <div class="field-group">
                <label class="field-label">Story / World Title</label>
                <input class="input" name="genreTitle" value="${esc(genreVal)}" placeholder="e.g., Midnight Jakarta, The Last Cup, Starfall..." required />
              </div>
              <div class="field-group">
                <label class="field-label">Opening Scene</label>
                <textarea class="textarea" name="opening" rows="3" placeholder="Set the opening moment—where are you and what just happened?" required>${esc(customHook)}</textarea>
              </div>
              <button class="btn btn-primary" type="submit">🎭 Launch Turn 1 With GM →</button>
            </form>
          </div>
        </div>
      `;
      const closeM = () => { root.innerHTML = ''; };
      const form = root.querySelector('#form-custom-story');
      const syncFields = () => {
        heroVal = form.querySelector('[name="heroName"]')?.value || '';
        roleVal = form.querySelector('[name="heroRole"]')?.value || '';
        genreVal = form.querySelector('[name="genreTitle"]')?.value || '';
        customHook = form.querySelector('[name="opening"]')?.value || '';
      };
      root.querySelector('#ttrpg-cs-close').addEventListener('click', closeM);
      root.querySelector('#ttrpg-cs-bg').addEventListener('click', (e) => { if (e.target.id === 'ttrpg-cs-bg') closeM(); });
      root.querySelectorAll('[data-cs-preset]').forEach((b) => {
        b.addEventListener('click', () => {
          syncFields();
          const hit = CUSTOM_SETTINGS.find((x) => x.id === b.dataset.csPreset);
          if (!hit) return;
          pickedSetting = hit.id;
          genreVal = hit.id === 'Blank Custom' ? '' : hit.id;
          customHook = hit.hook;
          renderM();
        });
      });
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        createCustomStoryRecord({
          heroName: fd.get('heroName'),
          heroRole: fd.get('heroRole'),
          genreTitle: fd.get('genreTitle'),
          opening: fd.get('opening'),
          mode: 'gm'
        });
        closeM();
        if (onCreated) onCreated();
      });
    };
    renderM();
  }

  function createOpeningGmChat(camp) {
    const ch = camp.character;
    if (camp.genre === 'Sci-Fi / Neon') {
      return [{
        id: S.uid('gm'),
        role: 'gm',
        text: `Rain hisses against the glowing glass of Neon Alley. Every vending machine on the block has just printed the exact same set of coordinates—and a battered repair drone hovers outside your booth, projecting a faint blue symbol meant for **${ch.name}**.\n\nAcross the street, two corporate spotters scan the crowd. What do you do?`,
        choices: ['Grab a receipt and decode the coordinates', 'Wave the repair drone inside quietly', 'Slip out the back alley before the spotters look over']
      }];
    }
    if (camp.genre === 'Cozy Mystery') {
      return [{
        id: S.uid('gm'),
        role: 'gm',
        text: `Warm autumn rain taps against the bay windows of the seaside bookshop. The town’s prized brass weathervane vanished during the lantern festival—leaving only a folded **origami crane** on the counter and faint muddy footprints leading toward the pier.\n\n**${ch.name}**, Ms. Evelyn Hart glances nervously over her spectacles. What do you do?`,
        choices: ['Unfold and inspect the origami crane', 'Ask Ms. Hart who visited just before closing', 'Follow the muddy footprints toward the foggy pier']
      }];
    }
    return [{
      id: S.uid('gm'),
      role: 'gm',
      text: `Rain drums against the crooked eaves of **The Lantern & Salt** tavern. On the scarred oak table before **${ch.name}** sits a damp wax-sealed envelope with no sender—only a charcoal sketch of a **sunken lighthouse**.\n\nBy the hearth, a hooded harbor sailor watches your hands without blinking, while the tavern keeper wipes the same mug twice. What do you do?`,
      choices: ['Break the wax seal and read the letter', 'Quietly study the hooded sailor by the hearth', 'Ask the tavern keeper who left this envelope']
    }];
  }

  function detectActionMove(actionText) {
    const low = ` ${String(actionText || '').toLowerCase()} `;
    if (/\b(rest|heal|breathe|drink|sleep|camp|patch|tend|istirahat|tidur|minum|obati)\b/.test(low)) {
      return { stat: 'Rest', dc: 0, kind: 'rest' };
    }
    if (/\b(attack|fight|strike|hit|slash|shoot|kick|punch|break|smash|force|push|charge|block|draw|sword|dagger|serang|lawan|pukul|dobrak|tebas|hantam)\b/.test(low)) {
      return { stat: 'Might', dc: 14, kind: 'combat' };
    }
    if (/\b(sneak|hide|slip|climb|jump|dodge|run|chase|escape|follow|shadow|steal|pickpocket|leap|endap|sembunyi|kabur|lari|ikuti|panjat|curi)\b/.test(low)) {
      return { stat: 'Agility', dc: 13, kind: 'stealth' };
    }
    if (/\b(ask|talk|speak|question|persuade|convince|bluff|lie|bribe|charm|negotiate|flirt|barter|greet|calm|tanya|bicara|ngobrol|bujuk|bohong|suap|rayu)\b/.test(low)) {
      return { stat: 'Charm', dc: 13, kind: 'social' };
    }
    if (/\b(read|open|inspect|examine|search|check|study|decode|investigate|look|scan|unfold|map|clue|track|analyze|baca|buka|periksa|cek|selidiki|lihat|cari|amati)\b/.test(low)) {
      return { stat: 'Mind', dc: 12, kind: 'investigate' };
    }
    return { stat: 'Luck', dc: 13, kind: 'wild' };
  }

  function buildOfflineGmCall(camp, actionText, move) {
    const isId = isIndonesianMsg(actionText);
    const ch = camp.character;
    const mod = Number(ch.stats?.[move.stat] || 0);
    if (move.kind === 'rest') {
      const hpGain = Math.min(2, (ch.maxHp || 12) - (ch.hp || 0));
      const resGain = Math.min(1, (ch.maxResolve || 6) - (ch.resolve || 0));
      ch.hp = Math.min(ch.maxHp || 12, (ch.hp || 0) + 2);
      ch.resolve = Math.min(ch.maxResolve || 6, (ch.resolve || 0) + 1);
      const tbl = TABLES[camp.genre] || TABLES.Fantasy;
      const rumor = pick(tbl.twists);
      const text = isId
        ? `Kamu mengambil napas sejenak di tengah suasana yang tenang (+${hpGain} HP, +${resGain} Resolve). Namun tak lama kemudian, terdengar bisikan baru: *${rumor}*\n\nApa langkahmu selanjutnya?`
        : `You catch your breath and steady your nerves (+${hpGain} HP, +${resGain} Resolve). As quiet settles, a new detail catches your ear: *${rumor}*\n\nWhat do you do next?`;
      return {
        direct: true,
        msg: {
          id: S.uid('gm'),
          role: 'gm',
          text,
          badge: `+${hpGain} HP · +${resGain} Resolve`,
          choices: isId
            ? ['Selidiki rumor itu lebih dalam', 'Cari sekutu atau informan terdekat', 'Bergerak menuju lokasi utama']
            : ['Investigate that rumor right away', 'Seek out a local ally or informant', 'Head out toward the main lead']
        }
      };
    }

    const promptsEn = {
      investigate: `You lean in closely as you try to **${actionText}**. Something subtle is hidden beneath the surface—let’s see if your sharp eyes catch every detail.`,
      social: `Your words hang in the air as you attempt to **${actionText}**. Eyes narrow, weighing whether to trust **${ch.name}** or hold back the truth.`,
      stealth: `Shadows stretch across the floor as you move to **${actionText}**. One loose board or stray glance could give you away.`,
      combat: `Tension snaps! As you surge forward to **${actionText}**, steel and instinct collide in a split second.`,
      wild: `Fate tilts on a knife’s edge as **${ch.name}** tries to **${actionText}**. Roll the dice and see which way the story bends!`
    };
    const promptsId = {
      investigate: `Kamu mendekat dengan saksama saat mencoba **${actionText}**. Ada petunjuk halus tersembunyi di sana—mari lihat apakah matamu cukup jeli!`,
      social: `Kata-katamu menggantung di udara saat kamu mencoba **${actionText}**. Tatapan tajam menilai apakah **${ch.name}** bisa dipercaya.`,
      stealth: `Bayangan memanjang saat kamu bergerak untuk **${actionText}**. Satu langkah keliru bisa langsung ketahuan!`,
      combat: `Suasana langsung pecah! Saat kamu maju untuk **${actionText}**, refleks dan kekuatanmu langsung diuji.`,
      wild: `Takdir berada di ujung tanduk saat **${ch.name}** mencoba **${actionText}**. Lempar dadu untuk melihat hasilnya!`
    };

    return {
      direct: false,
      pendingRoll: {
        action: actionText,
        stat: move.stat,
        mod,
        dc: move.dc,
        kind: move.kind,
        isId
      },
      msg: {
        id: S.uid('gm'),
        role: 'gm',
        text: (isId ? promptsId : promptsEn)[move.kind] || promptsEn.wild,
        pendingRoll: { action: actionText, stat: move.stat, mod, dc: move.dc, kind: move.kind, isId }
      }
    };
  }

  function resolveOfflineGmOutcome(camp, pending, rollRes) {
    const ch = camp.character;
    const tbl = TABLES[camp.genre] || TABLES.Fantasy;
    const isId = pending.isId;
    const total = rollRes.total;
    const nat20 = rollRes.raw === 20;
    const nat1 = rollRes.raw === 1;

    const tier = nat20 ? 'crit' : (!nat1 && total >= 15) ? 'success' : (!nat1 && total >= 10) ? 'mixed' : 'fail';
    const newLoc = pick(tbl.locations);
    const newNpc = pick(tbl.npcs);
    const newLoot = pick(tbl.loot);
    const newTwist = pick(tbl.twists);
    const card = pick(STORY_CARDS);

    let badge = '';
    let narration = '';
    let choices = [];

    const questClock = (camp.clocks || []).find((c) => c.tone !== 'culture') || camp.clocks?.[0];
    const dangerClock = (camp.clocks || []).find((c) => c.tone === 'culture');

    if (tier === 'crit') {
      if (questClock) questClock.filled = Math.min(questClock.segments, questClock.filled + 2);
      ch.gold = (ch.gold || 0) + 10;
      const itemShort = newLoot.split(' (')[0];
      if (!ch.inventory.includes(itemShort)) ch.inventory.push(itemShort);
      badge = `🌟 NAT 20! +10 Coin · Found ${itemShort}`;
      narration = isId
        ? `**Keberhasilan Sempurna!** Usaha **${ch.name}** untuk *${pending.action}* berjalan tanpa celah. Bukan cuma berhasil, kamu menemukan **${newLoot}** dan membuka jalan menuju **${newLoc}**!\n\nSosok menarik muncul di jalurmu: **${newNpc}**.`
        : `**Brilliant Triumph!** **${ch.name}** pulls off *${pending.action}* with effortless style. Beyond succeeding cleanly, you uncover **${newLoot}** and spot a clear lead pointing straight to **${newLoc}**!\n\nJust ahead, a figure crosses your path: **${newNpc}**.`;
      choices = isId
        ? [`Temui ${newNpc.split(' — ')[0]}`, `Pergi menuju ${newLoc.split(' — ')[0]}`, `Periksa ${itemShort} lebih dekat`]
        : [`Approach ${newNpc.split(' — ')[0]}`, `Head straight for ${newLoc.split(' — ')[0]}`, `Inspect the ${itemShort} closely`];
    } else if (tier === 'success') {
      if (questClock) questClock.filled = Math.min(questClock.segments, questClock.filled + 1);
      badge = questClock ? `✓ Clean Success · ${questClock.label} +1` : '✓ Clean Success';
      const lead = pending.kind === 'social' ? `**${newNpc}** leans closer and shares a crucial clue pointing toward **${newLoc}**.`
        : pending.kind === 'combat' ? `You outmaneuver the threat cleanly, forcing them back and clearing the path toward **${newLoc}**.`
        : `You succeed cleanly—revealing a hidden detail echoing *${card.name}* (${card.upright.toLowerCase()}) and leading straight to **${newLoc}**.`;
      narration = isId
        ? `**Berhasil mulus!** Saat kamu mencoba *${pending.action}*, semuanya berjalan sesuai rencana. Petunjuk baru terbuka menuju **${newLoc}**, dan kamu berpapasan dengan **${newNpc}**.\n\nSuasana semakin dalam—apa langkahmu?`
        : `**Clean Success!** ${lead}\n\nThe trail grows warmer. What does **${ch.name}** do next?`;
      choices = isId
        ? [`Lanjut ke ${newLoc.split(' — ')[0]}`, `Ngobrol dengan ${newNpc.split(' — ')[0]}`, 'Cari jejak tersembunyi di sekitar sini']
        : [`Press onward to ${newLoc.split(' — ')[0]}`, `Talk to ${newNpc.split(' — ')[0]}`, 'Search the shadows for hidden clues'];
    } else if (tier === 'mixed') {
      if (questClock) questClock.filled = Math.min(questClock.segments, questClock.filled + 1);
      if (dangerClock) dangerClock.filled = Math.min(dangerClock.segments, dangerClock.filled + 1);
      else ch.resolve = Math.max(0, (ch.resolve || 1) - 1);
      badge = dangerClock ? `⚠ Success at a Cost · ${dangerClock.label} +1` : '⚠ Success at a Cost (−1 Resolve)';
      narration = isId
        ? `**Berhasil, tapi ada harganya!** Kamu berhasil melakukan *${pending.action}*, namun muncul kejutan tak terduga: **${newTwist}**\n\nDi tengah ketegangan itu, **${newNpc}** memperhatikan gerak-gerikmu. Bagaimana kamu merespons?`
        : `**Success, with a complication!** You pull off *${pending.action}*, yet danger closes in: **${newTwist}**\n\nNearby, **${newNpc}** catches sight of the commotion. How do you handle it?`;
      choices = isId
        ? ['Tetap tenang dan ajak bernegosiasi', 'Menyelinap mundur mencari posisi aman', 'Hadapi langsung sebelum terlambat']
        : ['Stay cool and try to talk your way through', 'Slip into cover and reposition', 'Confront the threat head-on'];
    } else {
      const dmg = nat1 ? 2 : 1;
      ch.hp = Math.max(0, (ch.hp || 1) - dmg);
      if (dangerClock) dangerClock.filled = Math.min(dangerClock.segments, dangerClock.filled + 1);
      badge = `💥 Complication (−${dmg} HP${dangerClock ? ` · ${dangerClock.label} +1` : ''})`;
      narration = isId
        ? `**Gawat!** Upayamu untuk *${pending.action}* meleset di saat genting (−${dmg} HP). Situasi berbalik cepat: **${newTwist}**\n\nNamun belum berakhir—kamu melihat celah pelarian atau bantuan tak terduga dekat **${newLoc}**. Apa tindakanmu?`
        : `**Things go sideways!** Your attempt to *${pending.action}* falters at the worst possible second (−${dmg} HP). Suddenly: **${newTwist}**\n\nEven so, an opening flickers near **${newLoc}**—and you’re still standing. How do you turn the tide?`;
      choices = isId
        ? ['Coba aksi nekat untuk membalikkan keadaan', 'Mundur sebentar untuk atur napas (+Rest)', 'Alihkan perhatian musuh dan menyelinap']
        : ['Pull a daring stunt to turn the tables', 'Fall back and catch your breath (Rest)', 'Create a distraction and slip away'];
    }

    // Also auto-record a compact turn summary to the campaign Adventure Journal
    camp.journal.push({
      id: S.uid('jrn'),
      kind: 'scene',
      time: `🎭 Turn (${rollRes.total})`,
      text: `**${ch.name}:** ${pending.action} → *${rollRes.summary}*\n${narration.replace(/\*\*/g, '')}`
    });

    return { id: S.uid('gm'), role: 'gm', text: narration, badge, choices };
  }

  async function tryGeminiGmReply(camp, playerAction, rollSummary = null) {
    const disc = S.getState().discussion;
    const apiKey = (disc?.apiKey || '').trim();
    if (!apiKey) return null;
    const model = disc?.model || 'gemini-3.8-flash';
    const ch = camp.character;
    const recent = (camp.gmChat || []).slice(-8).map((m) => `${m.role === 'player' ? 'PLAYER' : 'GM'}: ${m.text}`).join('\n');
    const clocksDesc = (camp.clocks || []).map((c) => `${c.label} (${c.filled}/${c.segments})`).join(', ');
    const codexNpcs = (camp.codex?.npcs || []).slice(0, 8).map((n) => `${n.name} [${n.status || 'Neutral'}]${n.note ? ': ' + n.note : ''}`).join('; ');
    const codexLocs = (camp.codex?.locations || []).slice(0, 6).map((l) => `${l.name}${l.note ? ' (' + l.note + ')' : ''}`).join('; ');
    const sysPrompt = `You are a vivid, fun, interactive Solo TTRPG Game Master running a "${camp.genre}" campaign titled "${camp.title}".
Hero: ${ch.name} (${ch.role}) | Hook: ${ch.hook} | HP ${ch.hp}/${ch.maxHp}, Resolve ${ch.resolve}/${ch.maxResolve}, Coin ${ch.gold}.
Stats: ${JSON.stringify(ch.stats)}. Pack: ${(ch.inventory || []).join(', ')}. Clocks: ${clocksDesc}.${codexNpcs ? `\nKnown NPCs: ${codexNpcs}.` : ''}${codexLocs ? `\nKnown Locations: ${codexLocs}.` : ''}${camp.codex?.notes ? `\nStory Notes: ${camp.codex.notes.slice(0, 260)}` : ''}
Match the player's language (English or Bahasa Indonesia).
Keep narration punchy (2-4 immersive sentences), reactive to their exact action and dice roll.
Return STRICT JSON ONLY with this shape:
{"text":"GM narration here (markdown bold ok)","badge":"optional short status like ✓ Clean Success or ⚠ −1 HP","hpDelta":0,"resolveDelta":0,"goldDelta":0,"clockTick":"","newItem":"","choices":["Choice 1","Choice 2","Choice 3"]}
If rollSummary is null and the action is risky, instead ask for a roll by returning:
{"text":"Brief tense setup asking for a roll","needRoll":{"stat":"Mind|Might|Agility|Charm|Luck","dc":13}}`;

    const userMsg = rollSummary
      ? `Recent log:\n${recent}\n\nPlayer action: "${playerAction}"\nDice Roll Result: ${rollSummary}\nNarrate the dramatic outcome and give 3 choices!`
      : `Recent log:\n${recent}\n\nPlayer says: "${playerAction}"\nEither call for a stat roll (needRoll) if risky, or narrate directly with 3 choices if simple exploration/dialogue.`;

    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 14000);
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: ctrl.signal,
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: sysPrompt }] },
          contents: [{ role: 'user', parts: [{ text: userMsg }] }],
          generationConfig: { responseMimeType: 'application/json', temperature: 0.85 }
        })
      });
      clearTimeout(t);
      if (!res.ok) return null;
      const data = await res.json();
      const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!raw) return null;
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  function drawThreeCards() {
    const deck = STORY_CARDS.slice();
    const slots = ['I. Situation', 'II. Obstacle', 'III. Twist'];
    const drawn = [];
    for (let i = 0; i < 3; i++) {
      const idx = Math.floor(Math.random() * deck.length);
      const card = deck.splice(idx, 1)[0];
      const reversed = Math.random() < 0.35;
      drawn.push({
        slot: slots[i],
        name: card.name,
        reversed,
        meaning: reversed ? card.reversed : card.upright,
        svg: card.svg
      });
    }
    tableUI.lastDraw = drawn;
  }

  function resizePortraitFile(file, cb) {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 160;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const c = canvas.getContext('2d');
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        c.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        cb(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  function rand(max) { return Math.floor(Math.random() * max) + 1; }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

  function createCampaign(title, genre = 'Fantasy') {
    const tbl = TABLES[genre] || TABLES.Fantasy;
    return {
      id: S.uid('cmp'),
      title: title || `${genre} Story`,
      genre,
      chaos: 5,
      character: {
        name: 'Traveler',
        role: 'Adventurer',
        hook: 'Stepping into chapter one.',
        hp: 12, maxHp: 12, resolve: 6, maxResolve: 6, gold: 25,
        stats: { Might: 1, Agility: 2, Mind: 2, Charm: 1, Luck: 2 },
        inventory: [pick(tbl.loot).split(' (')[0], 'Notebook & Pencil'],
        npcs: []
      },
      clocks: [
        { id: S.uid('clk'), label: 'Main Mystery', segments: 6, filled: 0, tone: 'mind' },
        { id: S.uid('clk'), label: 'Rising Danger', segments: 4, filled: 0, tone: 'culture' }
      ],
      codex: {
        npcs: [],
        locations: [],
        notes: ''
      },
      combat: {
        turnIdx: 0,
        round: 1,
        combatants: []
      },
      gmChat: null,
      journal: [
        { id: S.uid('jrn'), kind: 'scene', time: 'Scene 1', text: pick(tbl.hooks) }
      ],
      rollLog: []
    };
  }

  function isUntouchedDefaultRowan(c) {
    if (!c) return false;
    const isRowan = (c.character?.name || '').toLowerCase() === 'rowan vale';
    const hasPlayerTurn = Array.isArray(c.gmChat) && c.gmChat.some((m) => m.role === 'player');
    const hasRolls = Array.isArray(c.rollLog) && c.rollLog.length > 0;
    const hasCustomJournal = Array.isArray(c.journal) && c.journal.length > 1;
    return isRowan && !hasPlayerTurn && !hasRolls && !hasCustomJournal;
  }

  // Clean multi-campaign save slots — starts empty so everyone creates their own story!
  function ensureStoreTtrpg() {
    const st = S.getState();
    if (!st.ttrpg) {
      st.ttrpg = { activeCampaignId: '', campaigns: [] };
    } else if (!Array.isArray(st.ttrpg.campaigns)) {
      const legacy = st.ttrpg;
      if (isUntouchedDefaultRowan(legacy)) {
        st.ttrpg = { activeCampaignId: '', campaigns: [] };
      } else {
        const migrated = {
          id: 'cmp_legacy',
          title: `${legacy.character?.name || 'Hero'}’s Chronicle`,
          genre: legacy.genre || 'Fantasy',
          chaos: legacy.chaos || 5,
          character: legacy.character || createCampaign('Hero', 'Fantasy').character,
          clocks: legacy.clocks || [],
          combat: legacy.combat || { turnIdx: 0, round: 1, combatants: [] },
          journal: legacy.journal || [],
          rollLog: legacy.rollLog || []
        };
        st.ttrpg = { activeCampaignId: migrated.id, campaigns: [migrated] };
      }
    } else {
      // Remove untouched legacy Rowan Vale starter automatically (never deletes any played story!)
      const cleaned = st.ttrpg.campaigns.filter((c) => !isUntouchedDefaultRowan(c));
      if (cleaned.length !== st.ttrpg.campaigns.length) {
        st.ttrpg.campaigns = cleaned;
      }
    }
    if (!st.ttrpg.campaigns.length) {
      st.ttrpg.activeCampaignId = '';
      return { root: st.ttrpg, camp: null };
    }
    const active = st.ttrpg.campaigns.find((c) => c.id === st.ttrpg.activeCampaignId) || st.ttrpg.campaigns[0];
    st.ttrpg.activeCampaignId = active.id;
    if (!active.clocks) active.clocks = [];
    if (!active.codex) active.codex = { npcs: [], locations: [], notes: '' };
    if (!Array.isArray(active.codex.npcs)) active.codex.npcs = [];
    if (!Array.isArray(active.codex.locations)) active.codex.locations = [];
    if (typeof active.codex.notes !== 'string') active.codex.notes = '';
    // One-way helper migration so legacy character.npcs entries appear in Story Codex automatically
    if (!active.codex.npcs.length && Array.isArray(active.character?.npcs) && active.character.npcs.length) {
      active.codex.npcs = active.character.npcs.map((raw) => {
        const parts = String(raw || '').split(/\s+—\s+|\s+-\s+/);
        return { id: S.uid('npc'), name: (parts[0] || raw).trim(), status: 'Neutral', note: (parts.slice(1).join(' — ') || '').trim() };
      });
    }
    if (!active.combat) active.combat = { turnIdx: 0, round: 1, combatants: [] };
    if (!Array.isArray(active.gmChat) || !active.gmChat.length) active.gmChat = createOpeningGmChat(active);
    return { root: st.ttrpg, camp: active };
  }

  function buildChronicleMarkdown(camp) {
    const ch = camp.character || {};
    const codex = camp.codex || { npcs: [], locations: [], notes: '' };
    const lines = [
      `# ${camp.title || 'Solo TTRPG Chronicle'}`,
      `> **Genre:** ${camp.genre || 'Fantasy'} · **Hero:** ${ch.name || 'Traveler'} (${ch.role || 'Adventurer'})`,
      ch.hook ? `> **Drive:** ${ch.hook}` : '',
      '',
      `## Character Sheet`,
      `- **Vitals:** HP ${ch.hp ?? 12}/${ch.maxHp ?? 12} · Resolve ${ch.resolve ?? 6}/${ch.maxResolve ?? 6} · Coin ${ch.gold ?? 0}`,
      `- **Stats:** ${Object.entries(ch.stats || {}).map(([k, v]) => `${k} ${v >= 0 ? '+' : ''}${v}`).join(' · ')}`,
      `- **Inventory:** ${(ch.inventory || []).length ? ch.inventory.join(', ') : 'Empty'}`,
      ''
    ];
    if ((camp.clocks || []).length) {
      lines.push('## Progress Clocks');
      camp.clocks.forEach((ck) => {
        const bar = '█'.repeat(ck.filled) + '░'.repeat(Math.max(0, ck.segments - ck.filled));
        lines.push(`- **${ck.label}** \`[${bar}]\` ${ck.filled}/${ck.segments}`);
      });
      lines.push('');
    }
    if ((codex.npcs || []).length || (codex.locations || []).length || codex.notes) {
      lines.push('## Story Codex');
      if ((codex.npcs || []).length) {
        lines.push('### NPCs & Allies');
        codex.npcs.forEach((n) => lines.push(`- **${n.name}** (${n.status || 'Neutral'})${n.note ? ` — ${n.note}` : ''}`));
        lines.push('');
      }
      if ((codex.locations || []).length) {
        lines.push('### Locations');
        codex.locations.forEach((l) => lines.push(`- **${l.name}** [${l.tag || 'Place'}]${l.note ? ` — ${l.note}` : ''}`));
        lines.push('');
      }
      if (codex.notes && codex.notes.trim()) {
        lines.push('### Notes & Threads', codex.notes.trim(), '');
      }
    }
    if ((camp.gmChat || []).length) {
      lines.push('## Interactive GM Story Log');
      camp.gmChat.forEach((m) => {
        if (m.role === 'player') lines.push(`**${ch.name || 'Player'}:** ${m.text}`);
        else if (m.role === 'roll') lines.push(`*🎲 ${m.text}*`);
        else lines.push(`**GM${m.badge ? ` (${m.badge})` : ''}:** ${m.text}`);
        lines.push('');
      });
    }
    if ((camp.journal || []).length) {
      lines.push('## Adventure Journal');
      camp.journal.forEach((j) => lines.push(`- **[${j.time}]** ${j.text}`));
      lines.push('');
    }
    return lines.filter((l, i, arr) => !(l === '' && arr[i - 1] === '')).join('\n');
  }

  function exportCampaignMarkdown(camp) {
    const md = buildChronicleMarkdown(camp);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(camp.title || 'solo-ttrpg').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.md`;
    a.click();
    URL.revokeObjectURL(url);
    window.AtelierUI?.toast('Exported Story Chronicle (.md) ⬇');
  }

  function printCampaignChronicle(camp) {
    const ch = camp.character || {};
    const codex = camp.codex || { npcs: [], locations: [], notes: '' };
    const fmt = (t) => esc(t || '').replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\*(.+?)\*/g, '<em>$1</em>').replace(/\n/g, '<br/>');
    const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>${esc(camp.title)} — Chronicle</title>
<link href="https://fonts.googleapis.com/css2?family=Montserrat:ital,wght@0,400;0,600;0,700;0,800;1,400&display=swap" rel="stylesheet" />
<style>
  body { font-family: 'Montserrat', sans-serif; background: #faf6ee; color: #201d19; max-width: 780px; margin: 0 auto; padding: 34px 28px 60px; line-height: 1.65; }
  .bar { display: flex; justify-content: flex-end; gap: 8px; margin-bottom: 20px; }
  .btn { font-family: inherit; font-weight: 700; padding: 8px 16px; border: 2px solid #201d19; background: #d96b38; color: #fff; border-radius: 6px; cursor: pointer; }
  h1 { margin: 0 0 6px; font-size: 30px; }
  h2 { margin: 28px 0 10px; font-size: 18px; border-bottom: 1.5px solid #201d19; padding-bottom: 4px; text-transform: uppercase; letter-spacing: 0.04em; }
  .meta { color: #5b544c; font-size: 13px; margin-bottom: 20px; }
  .entry { padding: 10px 0; border-bottom: 1px solid #e2dacd; font-size: 14px; }
  .roll { font-size: 12.5px; color: #5b544c; font-style: italic; padding: 4px 0; }
  .pill { display: inline-block; font-size: 11px; font-weight: 700; padding: 2px 8px; border: 1px solid #201d19; border-radius: 4px; margin-right: 6px; }
  @media print { body { background: #fff; padding: 10px; } .bar { display: none; } }
</style>
</head>
<body>
  <div class="bar"><button class="btn" onclick="window.print()">🖨️ Print / Save as PDF</button></div>
  <h1>${esc(camp.title)}</h1>
  <div class="meta">${esc(camp.genre)} · Hero: <strong>${esc(ch.name)}</strong> (${esc(ch.role)}) · HP ${ch.hp}/${ch.maxHp} · Resolve ${ch.resolve}/${ch.maxResolve} · Coin ${ch.gold}</div>
  ${(ch.inventory || []).length ? `<p><strong>Pack:</strong> ${ch.inventory.map((i) => `<span class="pill">${esc(i)}</span>`).join(' ')}</p>` : ''}
  ${(camp.clocks || []).length ? `<h2>Progress Clocks</h2>${camp.clocks.map((ck) => `<div class="entry"><strong>${esc(ck.label)}</strong> — ${ck.filled} / ${ck.segments}</div>`).join('')}` : ''}
  ${(codex.npcs || []).length ? `<h2>NPCs &amp; Allies</h2>${codex.npcs.map((n) => `<div class="entry"><span class="pill">${esc(n.status || 'Neutral')}</span><strong>${esc(n.name)}</strong>${n.note ? ` — ${esc(n.note)}` : ''}</div>`).join('')}` : ''}
  ${(codex.locations || []).length ? `<h2>Locations</h2>${codex.locations.map((l) => `<div class="entry"><span class="pill">${esc(l.tag || 'Place')}</span><strong>${esc(l.name)}</strong>${l.note ? ` — ${esc(l.note)}` : ''}</div>`).join('')}` : ''}
  ${codex.notes ? `<h2>Story Notes</h2><p>${fmt(codex.notes)}</p>` : ''}
  <h2>Chronicle Transcript</h2>
  ${(camp.gmChat || []).map((m) => m.role === 'roll'
    ? `<div class="roll">🎲 ${esc(m.text)}</div>`
    : `<div class="entry"><strong>${m.role === 'player' ? esc(ch.name) : 'Game Master'}</strong>${m.badge ? ` <span class="pill">${esc(m.badge)}</span>` : ''}<br/>${fmt(m.text)}</div>`
  ).join('')}
</body>
</html>`;
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const win = window.open(url, '_blank');
    if (!win) exportCampaignMarkdown(camp);
  }

  function pushJournal(kind, label, text) {
    S.mutate(() => {
      const { camp } = ensureStoreTtrpg();
      camp.journal.push({ id: S.uid('jrn'), kind, time: label, text });
    });
  }

  function rollDie(sides, modOverride = null, label = null) {
    const mod = modOverride !== null ? modOverride : Number(tableUI.modifier) || 0;
    let raw = rand(sides);
    let detail = `${raw}`;
    let tag = '';

    if (sides === 20 && tableUI.d20Mode !== 'normal') {
      const r2 = rand(20);
      raw = tableUI.d20Mode === 'adv' ? Math.max(raw, r2) : Math.min(raw, r2);
      detail = `${tableUI.d20Mode === 'adv' ? 'Adv' : 'Dis'} [${detail}, ${r2}] → ${raw}`;
    }

    if (sides === 20 && raw === 20) tag = 'NAT 20! Critical!';
    else if (sides === 20 && raw === 1) tag = 'NAT 1! Complication!';

    const total = raw + mod;
    const modStr = mod > 0 ? ` + ${mod}` : mod < 0 ? ` - ${Math.abs(mod)}` : '';
    const summary = `${label ? label + ' · ' : ''}d${sides}${modStr} = ${total} (${detail})${tag ? ' · ' + tag : ''}`;

    tableUI.lastRoll = { sides, raw, mod, total, detail, tag, label, summary };
    S.mutate(() => {
      const { camp } = ensureStoreTtrpg();
      camp.rollLog = [summary, ...(camp.rollLog || [])].slice(0, 8);
      if (tableUI.autoLogRolls) {
        camp.journal.push({ id: S.uid('jrn'), kind: 'roll', time: '🎲 Roll', text: summary });
      }
    });
  }

  function askOracle(question, likelihood) {
    const { camp } = ensureStoreTtrpg();
    const chaos = Number(camp.chaos) || 5;
    const baseOdds = { 'Very Unlikely': 15, 'Unlikely': 35, '50 / 50': 50, 'Likely': 65, 'Very Likely': 85 };
    const threshold = Math.min(95, Math.max(5, (baseOdds[likelihood] || 50) + (chaos - 5) * 6));
    const roll = rand(100);
    const exYes = Math.max(2, Math.floor(threshold * 0.2));
    const exNo = Math.min(98, 100 - Math.floor((100 - threshold) * 0.2));

    let answer = 'No';
    if (roll <= exYes) answer = 'Exceptional YES!';
    else if (roll <= threshold - 6) answer = 'Yes';
    else if (roll <= threshold) answer = 'Yes, but…';
    else if (roll <= threshold + 6) answer = 'No, and…';
    else if (roll < exNo) answer = 'No';
    else answer = 'Exceptional NO!';

    const isDouble = roll % 11 === 0 && roll <= 99;
    const randomEvent = isDouble && (roll / 11) <= chaos;
    const twist = randomEvent ? `${pick(ACTIONS)} + ${pick(THEMES)}` : null;

    tableUI.lastOracle = { question: question.trim() || 'Fate Question', likelihood, roll, threshold, answer, twist };
    const logText = `Q: "${tableUI.lastOracle.question}" (${likelihood}) → **${answer}** (rolled ${roll}/${threshold})${twist ? ` ⚡ RANDOM TWIST: ${twist}!` : ''}`;
    pushJournal('oracle', '🔮 Oracle', logText);
  }

  // Render crisp SVG Pie Progress Clock (Blades in the Dark / Ironsworn style!)
  function renderClockSVG(segments, filled, tone) {
    const colorMap = { mind: 'var(--mind)', culture: 'var(--culture)', craft: 'var(--craft)', body: 'var(--body)' };
    const fillCol = colorMap[tone] || 'var(--craft)';
    const cx = 36, cy = 36, r = 31;
    let wedges = '';
    for (let i = 0; i < segments; i++) {
      const a0 = (i / segments) * Math.PI * 2 - Math.PI / 2;
      const a1 = ((i + 1) / segments) * Math.PI * 2 - Math.PI / 2;
      const x0 = cx + r * Math.cos(a0);
      const y0 = cy + r * Math.sin(a0);
      const x1 = cx + r * Math.cos(a1);
      const y1 = cy + r * Math.sin(a1);
      const largeArc = (a1 - a0) > Math.PI ? 1 : 0;
      const d = `M ${cx} ${cy} L ${x0.toFixed(2)} ${y0.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${x1.toFixed(2)} ${y1.toFixed(2)} Z`;
      wedges += `<path d="${d}" fill="${i < filled ? fillCol : 'var(--bg)'}" stroke="var(--text)" stroke-width="2" />`;
    }
    return `<svg viewBox="0 0 72 72" width="68" height="68" class="clock-svg">${wedges}</svg>`;
  }

  let blankDraft = { preset: 'Blank Custom', heroName: '', heroRole: '', genreTitle: '', opening: '' };

  function renderCleanStarter(container) {
    if (window.AtelierTtrpgDraftHook) {
      blankDraft.opening = window.AtelierTtrpgDraftHook;
      window.AtelierTtrpgDraftHook = '';
    }
    const hasAiKey = !!(S.getState().discussion?.apiKey || '').trim();
    container.innerHTML = `
      <section class="card" style="border-color:var(--mind);">
        <span class="washi-tape tape-mind" aria-hidden="true"></span>
        <div class="card-header" style="align-items:flex-start;">
          <div>
            <span class="pill ${hasAiKey ? 'pill-body' : 'pill-mind'}">${hasAiKey ? '🤖 AI GM Ready' : '🎭 Built-in GM (EN / ID)'}</span>
            <h2 class="card-title" style="font-size:21px;margin-top:6px;">Start a Solo Story</h2>
          </div>
        </div>

        <form id="form-fresh-story" class="stack" style="gap:12px;">
          <div class="form-grid">
            <div class="field-group">
              <label class="field-label">Your Character’s Name</label>
              <input class="input" name="heroName" value="${esc(blankDraft.heroName)}" placeholder="e.g., Budi, Aria, Kai..." required />
            </div>
            <div class="field-group">
              <label class="field-label">Role / Vibe</label>
              <input class="input" name="heroRole" value="${esc(blankDraft.heroRole)}" placeholder="e.g., Rookie Striker, Detective, Wandering Mage..." required />
            </div>
          </div>

          <div>
            <div class="field-label" style="margin-bottom:6px;">Optional Quick Vibe Starter (click any, or keep Blank):</div>
            <div class="filter-bar">
              ${CUSTOM_SETTINGS.map((s) => `
                <button type="button" class="filter-chip ${blankDraft.preset === s.id ? 'active' : ''}" data-fresh-preset="${esc(s.id)}" style="padding:4px 10px;font-size:12px;">
                  ${s.icon} ${esc(s.id)}
                </button>
              `).join('')}
            </div>
          </div>

          <div class="field-group">
            <label class="field-label">Story / World Title</label>
            <input class="input" name="genreTitle" value="${esc(blankDraft.genreTitle)}" placeholder="e.g., Midnight Jakarta, The Underdog Cup, Starfall..." required />
          </div>

          <div class="field-group">
            <label class="field-label">Opening Scene</label>
            <textarea class="textarea writing-pad" name="opening" rows="3" placeholder="Where does chapter one begin? Describe the place, mood, or strange moment..." required>${esc(blankDraft.opening)}</textarea>
          </div>

          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;justify-content:space-between;">
            <button class="btn btn-primary" type="submit">🎭 Start Playing With GM →</button>
            <button class="btn btn-ghost btn-sm" type="button" id="btn-fresh-manual">🎲 Start in Manual Table Mode</button>
          </div>
        </form>
      </section>
    `;

    const form = container.querySelector('#form-fresh-story');
    const syncBlank = () => {
      blankDraft.heroName = form.querySelector('[name="heroName"]')?.value || '';
      blankDraft.heroRole = form.querySelector('[name="heroRole"]')?.value || '';
      blankDraft.genreTitle = form.querySelector('[name="genreTitle"]')?.value || '';
      blankDraft.opening = form.querySelector('[name="opening"]')?.value || '';
    };

    container.querySelectorAll('[data-fresh-preset]').forEach((b) => {
      b.addEventListener('click', () => {
        syncBlank();
        const hit = CUSTOM_SETTINGS.find((x) => x.id === b.dataset.freshPreset);
        if (!hit) return;
        blankDraft.preset = hit.id;
        blankDraft.genreTitle = hit.id === 'Blank Custom' ? '' : hit.id;
        blankDraft.opening = hit.hook;
        renderCleanStarter(container);
      });
    });

    const launch = (mode) => {
      syncBlank();
      if (!blankDraft.heroName.trim() || !blankDraft.genreTitle.trim()) {
        form.reportValidity();
        return;
      }
      createCustomStoryRecord({
        heroName: blankDraft.heroName,
        heroRole: blankDraft.heroRole || 'Adventurer',
        genreTitle: blankDraft.genreTitle,
        opening: blankDraft.opening,
        mode
      });
      blankDraft = { preset: 'Blank Custom', heroName: '', heroRole: '', genreTitle: '', opening: '' };
      renderTtrpg(container);
    };

    form.addEventListener('submit', (e) => { e.preventDefault(); launch('gm'); });
    container.querySelector('#btn-fresh-manual').addEventListener('click', () => launch('manual'));
  }

  let pendingDeleteId = null;
  let pendingDeleteTimer = null;

  function requestDeleteStory(campId, campTitle, container) {
    if (!campId) return;
    if (pendingDeleteId !== campId) {
      pendingDeleteId = campId;
      clearTimeout(pendingDeleteTimer);
      pendingDeleteTimer = setTimeout(() => {
        pendingDeleteId = null;
        if (container) renderTtrpg(container);
      }, 4500);
      window.AtelierUI?.toast(`Tap Delete again to permanently delete "${campTitle}" 🗑️`);
      if (container) renderTtrpg(container);
      return;
    }
    pendingDeleteId = null;
    clearTimeout(pendingDeleteTimer);
    S.mutate(() => {
      const { root: r } = ensureStoreTtrpg();
      r.campaigns = r.campaigns.filter((c) => c.id !== campId);
      r.activeCampaignId = r.campaigns[0]?.id || '';
    });
    window.AtelierUI?.toast(`Deleted "${campTitle}".`);
    if (container) renderTtrpg(container);
  }

  function renderTtrpg(container) {
    const { root, camp } = ensureStoreTtrpg();
    if (!camp) {
      renderCleanStarter(container);
      return;
    }
    const ch = camp.character;
    const genres = Object.keys(TABLES);
    const activeTable = TABLES[camp.genre] || TABLES.Fantasy;

    const statsHTML = Object.entries(ch.stats || {}).map(([stat, val]) => `
      <div class="stat-pill-box">
        <button class="btn btn-xs stat-roll-btn" data-roll-stat="${esc(stat)}" data-roll-val="${val}" title="Click to roll d20 + ${stat}">
          🎲 ${esc(stat)} <strong>${val >= 0 ? '+' + val : val}</strong>
        </button>
        <div style="display:flex;gap:3px;justify-content:center;margin-top:4px;">
          <button class="btn btn-ghost btn-xs" data-stat-adj="${esc(stat)}" data-delta="-1">−</button>
          <button class="btn btn-ghost btn-xs" data-stat-adj="${esc(stat)}" data-delta="1">+</button>
        </div>
      </div>
    `).join('');

    const clocksHTML = (camp.clocks || []).map((clk) => `
      <div class="clock-card">
        <button type="button" class="clock-click" data-tick-clock="${clk.id}" data-delta="1" title="Click to fill next segment">
          ${renderClockSVG(clk.segments, clk.filled, clk.tone)}
        </button>
        <div style="flex:1;min-width:0;">
          <div style="font-weight:700;font-size:13.5px;">${esc(clk.label)}</div>
          <div class="text-muted" style="font-size:12px;">${clk.filled} / ${clk.segments}${clk.filled >= clk.segments ? ' · COMPLETE!' : ''}</div>
          <div style="display:flex;gap:4px;margin-top:5px;">
            <button class="btn btn-ghost btn-xs" data-tick-clock="${clk.id}" data-delta="-1">−1</button>
            <button class="btn btn-xs" data-tick-clock="${clk.id}" data-delta="1">+1</button>
            <button class="btn btn-ghost btn-xs text-danger" data-del-clock="${clk.id}">✕</button>
          </div>
        </div>
      </div>
    `).join('') || '<div class="text-muted" style="font-size:12.5px;">No progress clocks yet—add one for a quest, countdown, or boss!</div>';

    const combatants = camp.combat?.combatants || [];
    const combatHTML = combatants.length ? combatants.map((c, idx) => {
      const isActive = idx === (camp.combat.turnIdx % combatants.length);
      return `
        <div class="log-row ${isActive ? 'combat-active' : ''}" style="padding:8px 11px;">
          <div style="display:flex;align-items:center;gap:8px;min-width:0;">
            <span class="pill ${c.isHero ? 'pill-body' : 'pill-culture'}" style="font-size:11px;">Init ${c.init}</span>
            <strong style="font-size:13.5px;">${isActive ? '▶ ' : ''}${esc(c.name)}</strong>
            <span class="text-muted" style="font-size:12px;">HP ${c.hp}/${c.maxHp}</span>
          </div>
          <div style="display:flex;gap:4px;align-items:center;">
            <button class="btn btn-ghost btn-xs" data-cmb-hp="${c.id}" data-delta="-3">−3</button>
            <button class="btn btn-ghost btn-xs" data-cmb-hp="${c.id}" data-delta="-1">−1</button>
            <button class="btn btn-ghost btn-xs" data-cmb-hp="${c.id}" data-delta="1">+1</button>
            <button class="btn btn-ghost btn-xs text-danger" data-del-cmb="${c.id}">✕</button>
          </div>
        </div>
      `;
    }).join('') : '<div class="text-muted" style="font-size:12.5px;">No active fight—add your hero &amp; foes when combat starts!</div>';

    const journalHTML = (camp.journal || []).slice().reverse().map((j) => {
      const cls = j.kind === 'oracle' ? 'jrn-oracle' : j.kind === 'roll' ? 'jrn-roll' : j.kind === 'gen' ? 'jrn-gen' : 'jrn-scene';
      const formatted = esc(j.text).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\n/g, '<br />');
      return `
        <div class="journal-entry ${cls}">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:4px;">
            <span class="pill ${j.kind === 'oracle' ? 'pill-mind' : j.kind === 'roll' ? 'pill-craft' : j.kind === 'gen' ? 'pill-culture' : 'pill-body'}">${esc(j.time)}</span>
            <button class="btn btn-ghost btn-xs text-danger" data-del-jrn="${j.id}" title="Remove entry">✕</button>
          </div>
          <div style="font-size:13.5px;line-height:1.6;">${formatted}</div>
        </div>
      `;
    }).join('') || '<div class="empty-state">Your adventure log is blank—roll a Scene Hook or write below!</div>';

    const hasAiKey = !!(S.getState().discussion?.apiKey || '').trim();
    const codexCount = (camp.codex?.npcs?.length || 0) + (camp.codex?.locations?.length || 0) + (camp.clocks?.length || 0);
    const gmModeBarHTML = `
      <div class="filter-bar" style="justify-content:space-between;">
        <div class="filter-bar">
          <button type="button" class="filter-chip ${tableUI.mode === 'gm' ? 'active' : ''}" data-ttrpg-mode="gm">🎭 Play with GM</button>
          <button type="button" class="filter-chip ${tableUI.mode === 'codex' ? 'active' : ''}" data-ttrpg-mode="codex">📖 Story Codex (${codexCount})</button>
          <button type="button" class="filter-chip ${tableUI.mode === 'manual' ? 'active' : ''}" data-ttrpg-mode="manual">🎲 Manual Table</button>
        </div>
        <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
          <span class="pill ${hasAiKey ? 'pill-body' : 'pill-mind'}" title="${hasAiKey ? 'Powered by your Gemini key from Discussion Bubble' : 'Built-in interactive GM (add a free Gemini key in Bubble ⚙️ for full AI GM!)'}">
            ${hasAiKey ? '🤖 AI GM' : '🎭 Built-in GM'}
          </span>
          <button class="btn btn-primary btn-xs" id="btn-custom-story">✨ + New</button>
          <button class="btn btn-xs" id="btn-ttrpg-export" title="Download full Markdown chronicle">⬇ .md</button>
          <button class="btn btn-ghost btn-xs" id="btn-ttrpg-print" title="Open printable Story Chronicle">🖨️ Print</button>
          <button class="btn btn-danger-soft btn-xs" id="btn-del-campaign" title="Delete this story">${pendingDeleteId === camp.id ? '⚠️ Confirm Delete' : '🗑️ Delete'}</button>
        </div>
      </div>
    `;

    /* --- MODE B: STORY CODEX (NPCs, LOCATIONS, CLOCKS, INVENTORY & NOTES) --- */
    if (tableUI.mode === 'codex') {
      const codex = camp.codex;
      const NPC_STATUSES = ['Ally', 'Neutral', 'Rival', 'Unknown'];
      const statusPill = (st) => st === 'Ally' ? 'pill-body' : st === 'Rival' ? 'pill-culture' : st === 'Unknown' ? 'pill-mind' : 'pill-craft';

      container.innerHTML = `
        ${gmModeBarHTML}

        <div class="filter-bar" style="padding:10px 0;border-bottom:1px solid var(--border);">
          <span class="pill pill-culture">📚 Story</span>
          ${root.campaigns.map((c) => `
            <span class="story-chip-wrap">
              <button class="filter-chip ${c.id === camp.id ? 'active' : ''}" data-switch-camp="${c.id}" style="padding:3px 10px;font-size:12px;">${esc(c.title)}</button>
              <button type="button" class="btn btn-danger-soft btn-xs story-chip-del" data-del-story-id="${c.id}" data-del-story-title="${esc(c.title)}" title="Delete ${esc(c.title)}">${pendingDeleteId === c.id ? 'Sure?' : '✕'}</button>
            </span>
          `).join('')}
        </div>

        <section class="grid-2" style="gap:24px;">
          <!-- 1. NPCs & Allies -->
          <div class="card" style="border-color:var(--body);">
            <div class="card-header" style="flex-wrap:wrap;">
              <h2 class="card-title">👥 NPCs &amp; Factions (${codex.npcs.length})</h2>
              <button type="button" class="btn btn-ghost btn-xs" id="btn-codex-roll-npc">🎲 Roll NPC</button>
            </div>
            <div class="stack" style="gap:7px;margin-bottom:12px;">
              ${codex.npcs.map((n) => `
                <div class="log-row" style="padding:8px 10px;align-items:flex-start;">
                  <div class="log-left" style="flex:1;">
                    <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
                      <button type="button" class="pill ${statusPill(n.status)}" data-cycle-npc="${n.id}" title="Tap to change stance" style="cursor:pointer;">${esc(n.status || 'Neutral')}</button>
                      <strong>${esc(n.name)}</strong>
                    </div>
                    ${n.note ? `<div class="text-muted" style="font-size:12px;margin-top:2px;">${esc(n.note)}</div>` : ''}
                  </div>
                  <button type="button" class="btn btn-ghost btn-xs text-danger" data-del-codex-npc="${n.id}">✕</button>
                </div>
              `).join('') || '<div class="text-muted" style="font-size:12.5px;">No NPCs logged yet—add characters you meet or roll a random one.</div>'}
            </div>
            <form id="form-codex-npc" class="stack" style="gap:8px;">
              <div class="inline-form">
                <input class="input" name="name" placeholder="NPC or faction name..." style="flex:1;padding:6px 10px;" required />
                <select class="select" name="status" style="width:110px;padding:6px 8px;">
                  ${NPC_STATUSES.map((s) => `<option>${s}</option>`).join('')}
                </select>
              </div>
              <div class="inline-form">
                <input class="input" name="note" placeholder="Role, secret, or vibe..." style="flex:1;padding:6px 10px;" />
                <button class="btn btn-primary btn-xs" type="submit">+ Add NPC</button>
              </div>
            </form>
          </div>

          <!-- 2. Locations & Clues -->
          <div class="card" style="border-color:var(--mind);">
            <div class="card-header" style="flex-wrap:wrap;">
              <h2 class="card-title">🗺️ Locations (${codex.locations.length})</h2>
              <button type="button" class="btn btn-ghost btn-xs" id="btn-codex-roll-loc">🎲 Roll Place</button>
            </div>
            <div class="stack" style="gap:7px;margin-bottom:12px;">
              ${codex.locations.map((l) => `
                <div class="log-row" style="padding:8px 10px;align-items:flex-start;">
                  <div class="log-left" style="flex:1;">
                    <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
                      <span class="pill pill-mind">${esc(l.tag || 'Place')}</span>
                      <strong>${esc(l.name)}</strong>
                    </div>
                    ${l.note ? `<div class="text-muted" style="font-size:12px;margin-top:2px;">${esc(l.note)}</div>` : ''}
                  </div>
                  <button type="button" class="btn btn-ghost btn-xs text-danger" data-del-codex-loc="${l.id}">✕</button>
                </div>
              `).join('') || '<div class="text-muted" style="font-size:12.5px;">Track taverns, ruins, clues, and landmarks as your story grows.</div>'}
            </div>
            <form id="form-codex-loc" class="stack" style="gap:8px;">
              <div class="inline-form">
                <input class="input" name="name" placeholder="Location name..." style="flex:1;padding:6px 10px;" required />
                <select class="select" name="tag" style="width:110px;padding:6px 8px;">
                  <option>Landmark</option><option>Safe</option><option>Mystery</option><option>Danger</option>
                </select>
              </div>
              <div class="inline-form">
                <input class="input" name="note" placeholder="Atmosphere, clue, or hook..." style="flex:1;padding:6px 10px;" />
                <button class="btn btn-primary btn-xs" type="submit">+ Add Place</button>
              </div>
            </form>
          </div>
        </section>

        <section class="grid-2" style="gap:24px;">
          <!-- 3. Blades-Style SVG Progress & Tension Clocks -->
          <div class="card" style="border-color:var(--wealth);">
            <div class="card-header">
              <h2 class="card-title">⏳ Progress &amp; Tension Clocks</h2>
              <span class="text-muted" style="font-size:12px;">Click a wheel to tick +1</span>
            </div>
            <div class="stack" style="gap:10px;margin-bottom:12px;">${clocksHTML}</div>
            <form id="form-codex-clock" class="inline-form">
              <input class="input" name="label" placeholder="Clock name (e.g., Guard Alert, Ritual)..." style="flex:1;min-width:150px;padding:6px 10px;" required />
              <select class="select" name="segments" style="width:88px;padding:6px 8px;">
                <option value="4">4 seg</option><option value="6" selected>6 seg</option><option value="8">8 seg</option><option value="12">12 seg</option>
              </select>
              <select class="select" name="tone" style="width:96px;padding:6px 8px;">
                <option value="mind">Quest</option><option value="culture">Danger</option><option value="craft">Faction</option><option value="body">Ally</option>
              </select>
              <button class="btn btn-primary btn-xs" type="submit">+ Clock</button>
            </form>
          </div>

          <!-- 4. Pack & Active Threads Scratchpad -->
          <div class="card" style="border-color:var(--craft);">
            <div class="card-header"><h2 class="card-title">🎒 Inventory &amp; Story Notes</h2></div>
            <div class="filter-bar" style="margin-bottom:10px;">
              ${(ch.inventory || []).map((item, idx) => `<span class="pill pill-craft">${esc(item)} <button class="tag-x" data-del-inv="${idx}">✕</button></span>`).join('') || '<span class="text-muted" style="font-size:12px;">Empty pack</span>'}
            </div>
            <form id="form-codex-inv" class="inline-form" style="margin-bottom:14px;">
              <input class="input" name="item" placeholder="Add gear, key, or clue..." style="flex:1;padding:6px 10px;" required />
              <button class="btn btn-xs" type="submit">+ Add Item</button>
            </form>
            <div class="field-group">
              <label class="field-label">Active Quests, Secrets &amp; Threads</label>
              <textarea class="textarea writing-pad" id="codex-notes-input" rows="5" placeholder="Jot down mysteries, promises, debts, or next-session reminders...">${esc(codex.notes || '')}</textarea>
            </div>
          </div>
        </section>
      `;

      container.querySelectorAll('[data-ttrpg-mode]').forEach((b) => b.addEventListener('click', () => { tableUI.mode = b.dataset.ttrpgMode; S.saveNavPref('ttrpgMode', tableUI.mode); renderTtrpg(container); }));
      container.querySelectorAll('[data-switch-camp]').forEach((b) => b.addEventListener('click', () => S.mutate(() => { ensureStoreTtrpg().root.activeCampaignId = b.dataset.switchCamp; })));
      container.querySelector('#btn-custom-story')?.addEventListener('click', () => openCustomStoryModal(() => renderTtrpg(container)));
      container.querySelector('#btn-ttrpg-export')?.addEventListener('click', () => exportCampaignMarkdown(camp));
      container.querySelector('#btn-ttrpg-print')?.addEventListener('click', () => printCampaignChronicle(camp));
      container.querySelector('#btn-del-campaign')?.addEventListener('click', () => requestDeleteStory(camp.id, camp.title, container));
      container.querySelectorAll('[data-del-story-id]').forEach((b) => b.addEventListener('click', () => requestDeleteStory(b.dataset.delStoryId, b.dataset.delStoryTitle, container)));

      container.querySelector('#form-codex-npc').addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        S.mutate(() => { ensureStoreTtrpg().camp.codex.npcs.unshift({ id: S.uid('npc'), name: fd.get('name').trim(), status: fd.get('status'), note: fd.get('note').trim() }); });
      });
      container.querySelector('#btn-codex-roll-npc').addEventListener('click', () => {
        const raw = pick(activeTable.npcs);
        const parts = raw.split(/\s+—\s+/);
        S.mutate(() => { ensureStoreTtrpg().camp.codex.npcs.unshift({ id: S.uid('npc'), name: parts[0], status: 'Unknown', note: parts.slice(1).join(' — ') }); });
        window.AtelierUI?.toast(`Rolled NPC: ${parts[0]}`);
      });
      container.querySelectorAll('[data-cycle-npc]').forEach((b) => {
        b.addEventListener('click', () => {
          S.mutate(() => {
            const npc = ensureStoreTtrpg().camp.codex.npcs.find((x) => x.id === b.dataset.cycleNpc);
            if (!npc) return;
            const i = NPC_STATUSES.indexOf(npc.status || 'Neutral');
            npc.status = NPC_STATUSES[(i + 1) % NPC_STATUSES.length];
          });
        });
      });
      container.querySelectorAll('[data-del-codex-npc]').forEach((b) => b.addEventListener('click', () => S.mutate(() => { const c = ensureStoreTtrpg().camp; c.codex.npcs = c.codex.npcs.filter((x) => x.id !== b.dataset.delCodexNpc); })));

      container.querySelector('#form-codex-loc').addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        S.mutate(() => { ensureStoreTtrpg().camp.codex.locations.unshift({ id: S.uid('loc'), name: fd.get('name').trim(), tag: fd.get('tag'), note: fd.get('note').trim() }); });
      });
      container.querySelector('#btn-codex-roll-loc').addEventListener('click', () => {
        const raw = pick(activeTable.locations);
        const parts = raw.split(/\s+—\s+/);
        S.mutate(() => { ensureStoreTtrpg().camp.codex.locations.unshift({ id: S.uid('loc'), name: parts[0], tag: 'Mystery', note: parts.slice(1).join(' — ') }); });
        window.AtelierUI?.toast('Rolled new location into Codex!');
      });
      container.querySelectorAll('[data-del-codex-loc]').forEach((b) => b.addEventListener('click', () => S.mutate(() => { const c = ensureStoreTtrpg().camp; c.codex.locations = c.codex.locations.filter((x) => x.id !== b.dataset.delCodexLoc); })));

      container.querySelectorAll('[data-tick-clock]').forEach((b) => {
        b.addEventListener('click', () => {
          const delta = Number(b.dataset.delta) || 1;
          S.mutate(() => {
            const ck = ensureStoreTtrpg().camp.clocks.find((x) => x.id === b.dataset.tickClock);
            if (ck) ck.filled = Math.max(0, Math.min(ck.segments, ck.filled + delta));
          });
        });
      });
      container.querySelectorAll('[data-del-clock]').forEach((b) => b.addEventListener('click', () => S.mutate(() => { const c = ensureStoreTtrpg().camp; c.clocks = c.clocks.filter((x) => x.id !== b.dataset.delClock); })));
      container.querySelector('#form-codex-clock').addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        S.mutate(() => {
          ensureStoreTtrpg().camp.clocks.push({
            id: S.uid('clk'),
            label: fd.get('label').trim(),
            segments: Number(fd.get('segments')) || 6,
            filled: 0,
            tone: fd.get('tone')
          });
        });
      });
      container.querySelector('#form-codex-inv').addEventListener('submit', (e) => {
        e.preventDefault();
        const val = new FormData(e.target).get('item').trim();
        if (val) S.mutate(() => { ensureStoreTtrpg().camp.character.inventory.push(val); });
      });
      container.querySelectorAll('[data-del-inv]').forEach((b) => b.addEventListener('click', () => S.mutate(() => { ensureStoreTtrpg().camp.character.inventory.splice(Number(b.dataset.delInv), 1); })));
      container.querySelector('#codex-notes-input').addEventListener('change', (e) => {
        S.mutate(() => { ensureStoreTtrpg().camp.codex.notes = e.target.value; });
      });
      return;
    }

    /* --- MODE A: BACK-AND-FORTH INTERACTIVE GM --- */
    if (tableUI.mode === 'gm') {
      const gmMsgs = camp.gmChat || [];
      const lastMsg = gmMsgs[gmMsgs.length - 1] || null;
      const pending = lastMsg && lastMsg.role === 'gm' ? lastMsg.pendingRoll : null;

      const formatGmText = (t) => esc(t || '')
        .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.+?)\*/g, '<em>$1</em>')
        .replace(/\n/g, '<br />');

      const chatHTML = gmMsgs.map((m, idx) => {
        if (m.role === 'player') {
          return `<div class="gm-msg gm-msg-player"><div class="gm-sender">🧙 ${esc(ch.name)}</div><div>${formatGmText(m.text)}</div></div>`;
        }
        if (m.role === 'roll') {
          return `<div class="gm-roll-pill">🎲 ${esc(m.text)}</div>`;
        }
        const isLatest = idx === gmMsgs.length - 1;
        return `
          <div class="gm-msg gm-msg-nar">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:4px;">
              <span class="gm-sender" style="color:var(--mind);">🎭 Game Master</span>
              ${m.badge ? `<span class="pill pill-craft" style="font-size:10.5px;padding:1px 8px;">${esc(m.badge)}</span>` : ''}
            </div>
            <div style="line-height:1.65;">${formatGmText(m.text)}</div>
            ${isLatest && m.pendingRoll ? `
              <div class="gm-roll-cta">
                <button type="button" class="btn btn-primary btn-sm" id="btn-gm-roll-now">
                  🎲 Roll ${esc(m.pendingRoll.stat)} (d20 ${m.pendingRoll.mod >= 0 ? '+' : ''}${m.pendingRoll.mod})
                </button>
                ${ch.resolve > 0 ? `
                  <button type="button" class="btn btn-xs" id="btn-gm-roll-adv" title="Spend 1 Resolve to roll 2d20 and take the higher!">
                    ✨ Advantage (−1 Resolve)
                  </button>
                ` : ''}
              </div>
            ` : ''}
          </div>
        `;
      }).join('');

      const quickChoices = (!pending && !tableUI.gmThinking && Array.isArray(lastMsg?.choices)) ? lastMsg.choices : [];

      container.innerHTML = `
        ${gmModeBarHTML}

        <!-- Compact Story & Genre Bar -->
        <div class="filter-bar" style="padding:10px 0;border-bottom:1px solid var(--border);">
          <span class="pill pill-culture">📚 Story</span>
          ${root.campaigns.map((c) => `
            <span class="story-chip-wrap">
              <button class="filter-chip ${c.id === camp.id ? 'active' : ''}" data-switch-camp="${c.id}" style="padding:3px 10px;font-size:12px;">
                ${esc(c.title)}
              </button>
              <button type="button" class="btn btn-danger-soft btn-xs story-chip-del" data-del-story-id="${c.id}" data-del-story-title="${esc(c.title)}" title="Delete ${esc(c.title)}">${pendingDeleteId === c.id ? 'Sure?' : '✕'}</button>
            </span>
          `).join('')}
          <span class="text-muted" style="margin:0 4px;">|</span>
          ${genres.map((g) => `<button class="btn btn-ghost btn-xs ${camp.genre === g ? 'pill-craft' : ''}" data-set-genre="${esc(g)}">${esc(g)}</button>`).join('')}
        </div>

        <section class="grid-dashboard">
          <!-- Interactive Back-and-Forth GM Stage -->
          <div class="card gm-stage-card" style="border-color:var(--mind);">
            <div class="card-header" style="margin-bottom:8px;flex-wrap:wrap;gap:8px;">
              <div>
                <h2 class="card-title">🎭 ${esc(camp.title)}</h2>
                <span class="text-muted" style="font-size:12px;">Act as <strong>${esc(ch.name)}</strong> — type anything (EN / ID) or click a choice!</span>
              </div>
              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                <button type="button" class="btn btn-ghost btn-xs" id="btn-gm-restart" title="Start a fresh opening scene">↻ Restart</button>
                <button type="button" class="btn btn-danger-soft btn-xs" id="btn-gm-delete" title="Delete this story">${pendingDeleteId === camp.id ? '⚠️ Confirm Delete' : '🗑️ Delete'}</button>
              </div>
            </div>

            <div class="gm-chat-log" id="gm-chat-log">
              ${chatHTML}
              ${tableUI.gmThinking ? '<div class="gm-msg gm-msg-nar"><em>🎭 Game Master is weaving what happens next…</em></div>' : ''}
            </div>

            ${quickChoices.length ? `
              <div class="gm-choices-bar">
                ${quickChoices.map((opt) => `<button type="button" class="gm-choice-chip" data-gm-choice="${esc(opt)}">▸ ${esc(opt)}</button>`).join('')}
              </div>
            ` : ''}

            <form id="form-gm-action" class="inline-form" style="margin-top:10px;">
              <input class="input" id="gm-action-input" name="action" placeholder="${pending ? 'Roll the check above first (or type a different move)...' : `What does ${esc(ch.name)} do next?`}" style="flex:1;" ${tableUI.gmThinking ? 'disabled' : ''} autocomplete="off" />
              <button class="btn btn-primary" type="submit" ${tableUI.gmThinking ? 'disabled' : ''}>Act →</button>
            </form>
          </div>

          <!-- Compact Live Hero Sheet & Clocks -->
          <div class="stack">
            <div class="card" style="border-color:var(--body);">
              <div style="display:flex;align-items:center;gap:12px;margin-bottom:10px;">
                <div class="hero-portrait-frame" style="width:54px;height:54px;cursor:default;">
                  ${ch.portrait ? `<img src="${esc(ch.portrait)}" alt="${esc(ch.name)}" class="hero-portrait-img" />` : `<span style="font-size:26px;">${esc(ch.sigil || '🧭')}</span>`}
                </div>
                <div style="min-width:0;flex:1;">
                  <div style="font-weight:700;font-size:16px;">${esc(ch.name)}</div>
                  <div class="text-muted" style="font-size:12px;">${esc(ch.role)}</div>
                </div>
              </div>
              <div class="vitals-row" style="margin-bottom:10px;">
                <div class="vital-box" style="padding:7px 4px;">
                  <div class="field-label">❤️ HP</div>
                  <div class="vital-val" style="font-size:15px;">${ch.hp}/${ch.maxHp}</div>
                  <div class="vital-btns">
                    <button class="btn btn-ghost btn-xs" data-vital="hp" data-delta="-1">−</button>
                    <button class="btn btn-ghost btn-xs" data-vital="hp" data-delta="1">+</button>
                  </div>
                </div>
                <div class="vital-box" style="padding:7px 4px;">
                  <div class="field-label">✨ Resolve</div>
                  <div class="vital-val" style="font-size:15px;">${ch.resolve}/${ch.maxResolve}</div>
                  <div class="vital-btns">
                    <button class="btn btn-ghost btn-xs" data-vital="resolve" data-delta="-1">−</button>
                    <button class="btn btn-ghost btn-xs" data-vital="resolve" data-delta="1">+</button>
                  </div>
                </div>
                <div class="vital-box" style="padding:7px 4px;">
                  <div class="field-label">🪙 Coin</div>
                  <div class="vital-val" style="font-size:15px;">${ch.gold}</div>
                  <div class="vital-btns">
                    <button class="btn btn-ghost btn-xs" data-vital="gold" data-delta="-5">−5</button>
                    <button class="btn btn-ghost btn-xs" data-vital="gold" data-delta="5">+5</button>
                  </div>
                </div>
              </div>
              <div class="filter-bar" style="margin-bottom:8px;">
                ${Object.entries(ch.stats || {}).map(([k, v]) => `<span class="pill" style="font-size:11px;">${esc(k)} ${v >= 0 ? '+' : ''}${v}</span>`).join('')}
              </div>
              <div class="field-label" style="margin-bottom:4px;">🎒 Pack</div>
              <div class="filter-bar">
                ${(ch.inventory || []).map((it) => `<span class="pill pill-craft" style="font-size:11px;">${esc(it)}</span>`).join('') || '<span class="text-muted" style="font-size:11.5px;">Empty</span>'}
              </div>
            </div>

            <div class="card" style="border-color:var(--wealth);">
              <div class="card-header" style="margin-bottom:8px;">
                <h3 class="card-title">⏱ Story Clocks</h3>
                <button type="button" class="btn btn-ghost btn-xs" data-ttrpg-mode="codex">📖 Codex (${codexCount}) →</button>
              </div>
              <div class="stack" style="gap:8px;margin-bottom:10px;">${clocksHTML}</div>
              <form id="form-gm-add-clock" class="inline-form">
                <input class="input" name="label" placeholder="Add clock..." style="flex:1;min-width:100px;padding:5px 8px;font-size:12px;" required />
                <select class="select" name="segments" style="width:66px;padding:5px 6px;font-size:12px;">
                  <option value="4">4</option><option value="6" selected>6</option><option value="8">8</option>
                </select>
                <button class="btn btn-xs" type="submit">+</button>
              </form>
            </div>
          </div>
        </section>
      `;

      // Auto-scroll GM chat log to bottom
      const chatLogEl = container.querySelector('#gm-chat-log');
      if (chatLogEl) chatLogEl.scrollTop = chatLogEl.scrollHeight;

      const submitPlayerAction = async (rawText) => {
        const text = (rawText || '').trim();
        if (!text || tableUI.gmThinking) return;
        const move = detectActionMove(text);

        // Clear any stale pendingRoll on previous GM msg and push player msg
        S.mutate(() => {
          const c = ensureStoreTtrpg().camp;
          c.gmChat.forEach((m) => { if (m.pendingRoll) delete m.pendingRoll; });
          c.gmChat.push({ id: S.uid('pl'), role: 'player', text });
        });

        // If Gemini API key exists, ask AI GM first!
        if (hasAiKey) {
          tableUI.gmThinking = true;
          renderTtrpg(container);
          const curCamp = ensureStoreTtrpg().camp;
          const ai = await tryGeminiGmReply(curCamp, text, null);
          tableUI.gmThinking = false;
          if (ai && ai.text) {
            S.mutate(() => {
              const c = ensureStoreTtrpg().camp;
              if (ai.needRoll && ai.needRoll.stat) {
                const stKey = ai.needRoll.stat;
                const mod = Number(c.character.stats?.[stKey] || 0);
                c.gmChat.push({ id: S.uid('gm'), role: 'gm', text: ai.text, pendingRoll: { action: text, stat: stKey, mod, dc: Number(ai.needRoll.dc) || 13, kind: move.kind, isId: isIndonesianMsg(text) } });
              } else {
                if (ai.hpDelta) c.character.hp = Math.max(0, Math.min(c.character.maxHp, c.character.hp + Number(ai.hpDelta)));
                if (ai.resolveDelta) c.character.resolve = Math.max(0, Math.min(c.character.maxResolve, c.character.resolve + Number(ai.resolveDelta)));
                if (ai.goldDelta) c.character.gold = Math.max(0, c.character.gold + Number(ai.goldDelta));
                if (ai.newItem && !c.character.inventory.includes(ai.newItem)) c.character.inventory.push(ai.newItem);
                c.gmChat.push({ id: S.uid('gm'), role: 'gm', text: ai.text, badge: ai.badge || '', choices: Array.isArray(ai.choices) ? ai.choices.slice(0, 3) : [] });
              }
            });
            return;
          }
        }

        // Offline / Built-in Interactive GM Engine
        S.mutate(() => {
          const c = ensureStoreTtrpg().camp;
          const reply = buildOfflineGmCall(c, text, move);
          c.gmChat.push(reply.msg);
        });
      };

      const executeGmRoll = async (withAdvantage = false) => {
        if (!pending || tableUI.gmThinking) return;
        const r1 = rand(20);
        const r2 = withAdvantage ? rand(20) : null;
        const raw = withAdvantage ? Math.max(r1, r2) : r1;
        const total = raw + pending.mod;
        const detail = withAdvantage ? `Adv [${r1}, ${r2}] → ${raw}` : `${raw}`;
        const modStr = pending.mod >= 0 ? `+${pending.mod}` : `${pending.mod}`;
        const tag = raw === 20 ? ' · NAT 20!' : raw === 1 ? ' · NAT 1!' : '';
        const summary = `${pending.stat} Check: d20(${detail}) ${modStr} = ${total}${tag}`;
        const rollRes = { raw, total, summary };

        S.mutate(() => {
          const c = ensureStoreTtrpg().camp;
          if (withAdvantage && c.character.resolve > 0) c.character.resolve -= 1;
          c.gmChat.forEach((m) => { if (m.pendingRoll) delete m.pendingRoll; });
          c.gmChat.push({ id: S.uid('rl'), role: 'roll', text: summary });
        });

        if (hasAiKey) {
          tableUI.gmThinking = true;
          renderTtrpg(container);
          const curCamp = ensureStoreTtrpg().camp;
          const ai = await tryGeminiGmReply(curCamp, pending.action, summary);
          tableUI.gmThinking = false;
          if (ai && ai.text) {
            S.mutate(() => {
              const c = ensureStoreTtrpg().camp;
              if (ai.hpDelta) c.character.hp = Math.max(0, Math.min(c.character.maxHp, c.character.hp + Number(ai.hpDelta)));
              if (ai.resolveDelta) c.character.resolve = Math.max(0, Math.min(c.character.maxResolve, c.character.resolve + Number(ai.resolveDelta)));
              if (ai.goldDelta) c.character.gold = Math.max(0, c.character.gold + Number(ai.goldDelta));
              if (ai.newItem && !c.character.inventory.includes(ai.newItem)) c.character.inventory.push(ai.newItem);
              if (ai.clockTick) {
                const ck = (c.clocks || []).find((x) => x.label.toLowerCase().includes(ai.clockTick.toLowerCase()));
                if (ck) ck.filled = Math.min(ck.segments, ck.filled + 1);
              }
              c.gmChat.push({ id: S.uid('gm'), role: 'gm', text: ai.text, badge: ai.badge || '', choices: Array.isArray(ai.choices) ? ai.choices.slice(0, 3) : [] });
              c.journal.push({ id: S.uid('jrn'), kind: 'scene', time: `🎭 Turn (${total})`, text: `**${c.character.name}:** ${pending.action} → *${summary}*\n${ai.text.replace(/\*\*/g, '')}` });
            });
            return;
          }
        }

        S.mutate(() => {
          const c = ensureStoreTtrpg().camp;
          const out = resolveOfflineGmOutcome(c, pending, rollRes);
          c.gmChat.push(out);
        });
      };

      container.querySelectorAll('[data-ttrpg-mode]').forEach((b) => {
        b.addEventListener('click', () => { tableUI.mode = b.dataset.ttrpgMode; S.saveNavPref('ttrpgMode', tableUI.mode); renderTtrpg(container); });
      });
      container.querySelectorAll('[data-switch-camp]').forEach((b) => {
        b.addEventListener('click', () => S.mutate(() => { ensureStoreTtrpg().root.activeCampaignId = b.dataset.switchCamp; }));
      });
      container.querySelectorAll('[data-set-genre]').forEach((b) => {
        b.addEventListener('click', () => {
          S.mutate(() => {
            const c = ensureStoreTtrpg().camp;
            c.genre = b.dataset.setGenre;
            if ((c.gmChat || []).length <= 1) c.gmChat = createOpeningGmChat(c);
          });
        });
      });
      container.querySelector('#btn-custom-story')?.addEventListener('click', () => openCustomStoryModal(() => renderTtrpg(container)));
      container.querySelector('#btn-del-campaign')?.addEventListener('click', () => requestDeleteStory(camp.id, camp.title, container));
      container.querySelector('#btn-gm-delete')?.addEventListener('click', () => requestDeleteStory(camp.id, camp.title, container));
      container.querySelectorAll('[data-del-story-id]').forEach((b) => {
        b.addEventListener('click', () => requestDeleteStory(b.dataset.delStoryId, b.dataset.delStoryTitle, container));
      });
      container.querySelector('#btn-gm-restart').addEventListener('click', () => {
        if (!confirm('Restart this campaign’s GM chat from a fresh opening scene?')) return;
        S.mutate(() => {
          const c = ensureStoreTtrpg().camp;
          c.gmChat = createOpeningGmChat(c);
          c.character.hp = c.character.maxHp;
          c.character.resolve = c.character.maxResolve;
        });
      });
      container.querySelector('#btn-ttrpg-export').addEventListener('click', () => exportCampaignMarkdown(camp));
      container.querySelector('#btn-ttrpg-print')?.addEventListener('click', () => printCampaignChronicle(camp));

      container.querySelector('#form-gm-action').addEventListener('submit', (e) => {
        e.preventDefault();
        const inp = container.querySelector('#gm-action-input');
        const val = inp.value.trim();
        if (!val) return;
        inp.value = '';
        submitPlayerAction(val);
      });
      container.querySelectorAll('[data-gm-choice]').forEach((b) => {
        b.addEventListener('click', () => submitPlayerAction(b.dataset.gmChoice));
      });
      container.querySelector('#btn-gm-roll-now')?.addEventListener('click', () => executeGmRoll(false));
      container.querySelector('#btn-gm-roll-adv')?.addEventListener('click', () => executeGmRoll(true));

      container.querySelectorAll('[data-vital]').forEach((b) => {
        b.addEventListener('click', () => {
          S.mutate(() => {
            const c = ensureStoreTtrpg().camp.character;
            const d = Number(b.dataset.delta);
            if (b.dataset.vital === 'hp') c.hp = Math.max(0, Math.min(c.maxHp + 10, c.hp + d));
            else if (b.dataset.vital === 'resolve') c.resolve = Math.max(0, Math.min(c.maxResolve + 10, c.resolve + d));
            else if (b.dataset.vital === 'gold') c.gold = Math.max(0, c.gold + d);
          });
        });
      });
      container.querySelectorAll('[data-tick-clock]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const delta = Number(btn.dataset.delta) || 1;
          S.mutate(() => {
            const ck = ensureStoreTtrpg().camp.clocks.find((x) => x.id === btn.dataset.tickClock);
            if (!ck) return;
            ck.filled = Math.max(0, Math.min(ck.segments, ck.filled + delta));
          });
        });
      });
      container.querySelector('#form-gm-add-clock')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        S.mutate(() => {
          ensureStoreTtrpg().camp.clocks.push({
            id: S.uid('clk'),
            label: fd.get('label').trim(),
            segments: Number(fd.get('segments')) || 6,
            filled: 0,
            tone: 'mind'
          });
        });
      });
      container.querySelectorAll('[data-del-clock]').forEach((btn) => {
        btn.addEventListener('click', () => S.mutate(() => {
          const c = ensureStoreTtrpg().camp;
          c.clocks = c.clocks.filter((x) => x.id !== btn.dataset.delClock);
        }));
      });
      return;
    }

    container.innerHTML = `
      ${gmModeBarHTML}
      <!-- Campaign Save Slots Bar -->
      <section class="quest-banner" style="padding:15px 18px;transform:none;flex-direction:column;align-items:stretch;gap:12px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
          <div style="display:flex;gap:7px;align-items:center;flex-wrap:wrap;">
            <span class="pill pill-culture">📚 Campaigns</span>
            ${root.campaigns.map((c) => `
              <span class="story-chip-wrap">
                <button class="filter-chip ${c.id === camp.id ? 'active' : ''}" data-switch-camp="${c.id}">
                  ${esc(c.title)} (${esc(c.genre)})
                </button>
                <button type="button" class="btn btn-danger-soft btn-xs story-chip-del" data-del-story-id="${c.id}" data-del-story-title="${esc(c.title)}" title="Delete ${esc(c.title)}">${pendingDeleteId === c.id ? 'Sure?' : '✕'}</button>
              </span>
            `).join('')}
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button class="btn btn-primary btn-xs" id="btn-ttrpg-cogm">💬 Ask Bubble as Co-GM</button>
          </div>
        </div>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
          <span class="text-muted" style="font-size:12px;font-weight:700;">Genre:</span>
          ${genres.map((g) => `<button class="btn btn-ghost btn-xs ${camp.genre === g ? 'pill-craft' : ''}" data-set-genre="${esc(g)}">${esc(g)}</button>`).join('')}
        </div>
      </section>

      <!-- Main 2-Column Tabletop -->
      <section class="grid-dashboard">
        <div class="stack">
          <!-- 1. Dice Tray -->
          <div class="card">
            <div class="card-header">
              <h2 class="card-title">🎲 Dice Tray</h2>
              <label style="display:flex;align-items:center;gap:6px;font-size:12px;color:var(--text-muted);cursor:pointer;">
                <input type="checkbox" id="chk-autolog" ${tableUI.autoLogRolls ? 'checked' : ''} />
                Auto-log rolls
              </label>
            </div>
            <div class="dice-row">
              ${[4, 6, 8, 10, 12, 20, 100].map((d) => `<button class="die-btn" data-roll-die="${d}">d${d}</button>`).join('')}
            </div>
            <div class="inline-form" style="margin-top:12px;align-items:center;">
              <span class="text-muted" style="font-size:12.5px;font-weight:700;">Mod:</span>
              <input class="input" type="number" id="dice-mod" value="${tableUI.modifier}" min="-10" max="20" style="width:74px;padding:6px 10px;" />
              <div class="mode-pill" style="margin-left:auto;">
                ${[['normal', 'Normal'], ['adv', 'Adv'], ['dis', 'Dis']].map(([k, lbl]) => `
                  <button type="button" class="${tableUI.d20Mode === k ? 'active' : ''}" data-d20-mode="${k}">${lbl}</button>
                `).join('')}
              </div>
            </div>
            ${tableUI.lastRoll ? `
              <div class="dice-result-box">
                <div class="dice-big-num">${tableUI.lastRoll.total}</div>
                <div>
                  <div style="font-weight:700;">${esc(tableUI.lastRoll.summary)}</div>
                  <div class="text-muted" style="font-size:12px;">Latest roll${!tableUI.autoLogRolls ? ' · <button class="btn btn-ghost btn-xs" id="btn-manual-log-roll">+ Add to Journal</button>' : ''}</div>
                </div>
              </div>
            ` : ''}
          </div>

          <!-- 2. Mythic Solo GM Oracle -->
          <div class="card" style="border-color:var(--mind);">
            <div class="card-header">
              <h2 class="card-title">🔮 Solo GM Oracle</h2>
              <div style="display:flex;align-items:center;gap:6px;">
                <span class="text-muted" style="font-size:12px;font-weight:700;">Chaos: ${camp.chaos}</span>
                <button class="btn btn-ghost btn-xs" id="btn-chaos-down">−</button>
                <button class="btn btn-ghost btn-xs" id="btn-chaos-up">+</button>
              </div>
            </div>
            <form id="form-oracle" class="stack" style="gap:10px;">
              <input class="input" name="question" placeholder="Ask a Yes/No question (e.g., Is the secret door unlocked?)" required />
              <div class="inline-form">
                <select class="select" name="likelihood" style="flex:1;min-width:140px;">
                  <option>Very Unlikely</option>
                  <option>Unlikely</option>
                  <option selected>50 / 50</option>
                  <option>Likely</option>
                  <option>Very Likely</option>
                </select>
                <button class="btn btn-primary" type="submit">Ask Oracle</button>
                <button class="btn" type="button" id="btn-spark-oracle">⚡ Action + Theme</button>
              </div>
            </form>
            ${tableUI.lastOracle ? `
              <div class="oracle-answer-box">
                <div style="font-size:12px;color:var(--text-muted);">“${esc(tableUI.lastOracle.question)}” (${esc(tableUI.lastOracle.likelihood)} · ${tableUI.lastOracle.roll}/${tableUI.lastOracle.threshold})</div>
                <div class="oracle-verdict">${esc(tableUI.lastOracle.answer)}</div>
                ${tableUI.lastOracle.twist ? `<div class="pill pill-culture" style="margin-top:6px;">⚡ Random Twist: ${esc(tableUI.lastOracle.twist)}</div>` : ''}
              </div>
            ` : ''}
            ${tableUI.lastSpark ? `
              <div class="oracle-answer-box" style="border-color:var(--craft);margin-top:8px;">
                <div style="font-size:12px;color:var(--text-muted);">Inspiration Spark</div>
                <div class="oracle-verdict" style="color:var(--craft);">${esc(tableUI.lastSpark)}</div>
              </div>
            ` : ''}
          </div>

          <!-- 2B. Visual 3-Card Story Oracle -->
          <details class="atelier-drawer-card" data-ttrpg-drawer="tarot" ${tableUI.drawers?.tarot || tableUI.lastDraw ? 'open' : ''}>
            <summary>
              <span>🃏 3-Card Story Oracle</span>
              <span class="drawer-meta">${tableUI.lastDraw ? 'Spread drawn' : 'Situation · Obstacle · Twist'}</span>
            </summary>
            <div class="drawer-card-body">
              <div style="display:flex;gap:6px;margin-bottom:10px;flex-wrap:wrap;">
                <button class="btn btn-primary btn-xs" id="btn-draw-tarot">Draw 3 Cards</button>
                ${tableUI.lastDraw ? '<button class="btn btn-ghost btn-xs" id="btn-log-tarot">+ Journal</button>' : ''}
              </div>
              ${tableUI.lastDraw ? `
                <div class="tarot-spread">
                  ${tableUI.lastDraw.map((c) => `
                    <div class="tarot-card ${c.reversed ? 'is-reversed' : ''}">
                      <div class="tarot-slot">${esc(c.slot)}</div>
                      <svg class="tarot-svg" viewBox="0 0 48 48" width="52" height="52" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${c.svg}</svg>
                      <div class="tarot-name">${esc(c.name)}${c.reversed ? ' (Rev.)' : ''}</div>
                      <div class="tarot-meaning">${esc(c.meaning)}</div>
                    </div>
                  `).join('')}
                </div>
              ` : '<p class="text-muted" style="margin:0;font-size:13px;">Draw 3 illustrated cards for Situation, Obstacle &amp; Twist.</p>'}
            </div>
          </details>

          <!-- 3. Progress Clocks (Blades / Ironsworn Style) -->
          <details class="atelier-drawer-card" data-ttrpg-drawer="clocks" ${tableUI.drawers?.clocks || (camp.clocks || []).length ? 'open' : ''}>
            <summary>
              <span>⏱ Progress Clocks</span>
              <span class="drawer-meta">${(camp.clocks || []).length} active</span>
            </summary>
            <div class="drawer-card-body">
              <div class="grid-2" style="gap:12px;margin-bottom:12px;">${clocksHTML}</div>
              <form id="form-add-clock" class="inline-form">
                <input class="input" name="label" placeholder="New clock (e.g., Guard Alert, Boss Stagger)..." style="flex:1;min-width:160px;padding:7px 10px;" required />
                <select class="select" name="segments" style="width:95px;padding:7px 8px;">
                  <option value="4">4 seg</option>
                  <option value="6" selected>6 seg</option>
                  <option value="8">8 seg</option>
                  <option value="12">12 seg</option>
                </select>
                <select class="select" name="tone" style="width:105px;padding:7px 8px;">
                  <option value="mind">Quest</option>
                  <option value="culture">Danger</option>
                  <option value="craft">Craft</option>
                  <option value="body">Ally</option>
                </select>
                <button class="btn btn-sm" type="submit">+ Clock</button>
              </form>
            </div>
          </details>

          <!-- 4. Adventure Story Journal -->
          <div class="card">
            <div class="card-header">
              <h2 class="card-title">📖 Adventure Journal (${(camp.journal || []).length})</h2>
              <button class="btn btn-ghost btn-xs" id="btn-gen-hook">✨ Roll Scene Hook</button>
            </div>
            <form id="form-journal" class="stack" style="gap:8px;margin-bottom:14px;">
              <textarea class="textarea writing-pad" id="ttrpg-scene-input" placeholder="Narrate what happens next, dialogue, or discoveries...">${esc(tableUI.draftScene)}</textarea>
              <div style="display:flex;justify-content:flex-end;">
                <button class="btn btn-primary btn-sm" type="submit">+ Add to Story Log</button>
              </div>
            </form>
            <div class="stack" style="gap:10px;max-height:420px;overflow-y:auto;">${journalHTML}</div>
          </div>
        </div>

        <!-- Right Column: Generators, Initiative/Combat & Character Sheet -->
        <div class="stack">
          <!-- Generators -->
          <details class="atelier-drawer-card" data-ttrpg-drawer="gen" ${tableUI.drawers?.gen || tableUI.lastGen ? 'open' : ''}>
            <summary>
              <span>⚡ ${esc(camp.genre)} Generators</span>
              <span class="drawer-meta">NPC · Location · Twist · Loot</span>
            </summary>
            <div class="drawer-card-body">
              <div class="filter-bar">
                <button class="btn btn-xs" data-gen="npc">👤 NPC</button>
                <button class="btn btn-xs" data-gen="location">🗺 Location</button>
                <button class="btn btn-xs" data-gen="twist">🌪 Twist</button>
                <button class="btn btn-xs" data-gen="loot">🗝 Loot / Clue</button>
              </div>
              ${tableUI.lastGen ? `
                <div class="oracle-answer-box" style="margin-top:12px;border-color:var(--culture);">
                  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
                    <span class="pill pill-culture">${esc(tableUI.lastGen.label)}</span>
                    <div style="display:flex;gap:6px;">
                      <button class="btn btn-ghost btn-xs" id="btn-log-gen">+ Journal</button>
                      ${tableUI.lastGen.type === 'loot' ? '<button class="btn btn-ghost btn-xs" id="btn-add-gen-inv">+ Bag</button>' : ''}
                      ${tableUI.lastGen.type === 'npc' ? '<button class="btn btn-ghost btn-xs" id="btn-add-gen-npc">+ NPCs</button>' : ''}
                    </div>
                  </div>
                  <div style="font-size:13.5px;line-height:1.55;">${esc(tableUI.lastGen.text)}</div>
                </div>
              ` : ''}
            </div>
          </details>

          <!-- Initiative & Combat Tracker -->
          <details class="atelier-drawer-card" data-ttrpg-drawer="combat" ${tableUI.drawers?.combat || combatants.length ? 'open' : ''}>
            <summary>
              <span>⚔️ Combat &amp; Initiative</span>
              <span class="drawer-meta">${combatants.length ? `Round ${camp.combat.round} · ${combatants.length} active` : 'Idle'}</span>
            </summary>
            <div class="drawer-card-body">
              ${combatants.length ? `
                <div style="display:flex;justify-content:flex-end;gap:6px;margin-bottom:10px;">
                  <button class="btn btn-primary btn-xs" id="btn-next-turn">Next Turn →</button>
                </div>
              ` : ''}
              <div class="stack" style="gap:7px;margin-bottom:10px;">${combatHTML}</div>
              <form id="form-add-combatant" class="inline-form">
                <input class="input" name="name" placeholder="Enemy / Ally name" style="flex:1;min-width:120px;padding:6px 10px;" required />
                <input class="input" type="number" name="hp" value="10" min="1" placeholder="HP" style="width:68px;padding:6px 8px;" />
                <button class="btn btn-xs" type="submit">+ Foe</button>
                <button class="btn btn-xs" type="button" id="btn-add-hero-combat">+ Hero</button>
              </form>
            </div>
          </details>

          <!-- Character Sheet -->
          <div class="card" style="border-color:var(--body);">
            <div class="card-header">
              <h2 class="card-title">🧙 Character Sheet</h2>
              <span class="pill pill-body">Click stat to roll</span>
            </div>
            <div class="stack" style="gap:10px;">
              <div class="hero-portrait-row">
                <label class="hero-portrait-frame" title="Click to upload a custom hero portrait image">
                  ${ch.portrait
                    ? `<img src="${esc(ch.portrait)}" alt="${esc(ch.name)}" class="hero-portrait-img" />`
                    : `<span class="hero-sigil-big">${esc(ch.sigil || '🧭')}</span>`}
                  <input type="file" id="ch-portrait-upload" accept="image/*" hidden />
                </label>
                <div style="flex:1;min-width:160px;display:flex;flex-direction:column;gap:6px;">
                  <div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center;">
                    <span class="text-muted" style="font-size:11.5px;">Click portrait to upload, or pick sigil:</span>
                    ${ch.portrait ? '<button type="button" class="btn btn-ghost btn-xs text-danger" id="btn-clear-portrait">Clear</button>' : ''}
                  </div>
                  <div style="display:flex;gap:4px;flex-wrap:wrap;">
                    ${HERO_SIGILS.map((sg) => `<button type="button" class="btn btn-xs" data-pick-sigil="${sg}">${sg}</button>`).join('')}
                  </div>
                </div>
              </div>
              <div class="form-grid">
                <div class="field-group"><label class="field-label">Name</label><input class="input" id="ch-name" value="${esc(ch.name)}" /></div>
                <div class="field-group"><label class="field-label">Role / Class</label><input class="input" id="ch-role" value="${esc(ch.role)}" /></div>
              </div>
              <div class="field-group"><label class="field-label">Hook / Drive</label><input class="input" id="ch-hook" value="${esc(ch.hook)}" /></div>

              <div class="vitals-row" style="gap:10px;">
                <div class="vital-box">
                  <div class="field-label">❤️ HP</div>
                  <div class="vital-val">${ch.hp} / ${ch.maxHp}</div>
                  <div class="vital-btns">
                    <button class="btn btn-ghost btn-xs" data-vital="hp" data-delta="-1">−</button>
                    <button class="btn btn-ghost btn-xs" data-vital="hp" data-delta="1">+</button>
                  </div>
                </div>
                <div class="vital-box">
                  <div class="field-label">✨ Resolve</div>
                  <div class="vital-val">${ch.resolve} / ${ch.maxResolve}</div>
                  <div class="vital-btns">
                    <button class="btn btn-ghost btn-xs" data-vital="resolve" data-delta="-1">−</button>
                    <button class="btn btn-ghost btn-xs" data-vital="resolve" data-delta="1">+</button>
                  </div>
                </div>
                <div class="vital-box">
                  <div class="field-label">🪙 Coin</div>
                  <div class="vital-val">${ch.gold}</div>
                  <div class="vital-btns">
                    <button class="btn btn-ghost btn-xs" data-vital="gold" data-delta="-5">−5</button>
                    <button class="btn btn-ghost btn-xs" data-vital="gold" data-delta="5">+5</button>
                  </div>
                </div>
              </div>

              <div class="stats-grid">${statsHTML}</div>

              <div>
                <div class="field-label" style="margin-bottom:6px;">🎒 Pack &amp; Clues</div>
                <div class="filter-bar" style="margin-bottom:8px;">
                  ${(ch.inventory || []).map((item, idx) => `<span class="pill pill-craft">${esc(item)} <button class="tag-x" data-del-inv="${idx}">✕</button></span>`).join('') || '<span class="text-muted" style="font-size:12px;">Empty pack</span>'}
                </div>
                <form id="form-add-inv" class="inline-form">
                  <input class="input" name="item" placeholder="Add gear or clue..." style="flex:1;padding:6px 10px;" required />
                  <button class="btn btn-xs" type="submit">+ Add</button>
                </form>
              </div>

              <div>
                <div class="field-label" style="margin-bottom:6px;">👥 Met NPCs &amp; Threads</div>
                <div class="stack" style="gap:6px;margin-bottom:8px;">
                  ${(ch.npcs || []).map((npc, idx) => `
                    <div class="log-row" style="padding:7px 10px;">
                      <span style="font-size:12.5px;">${esc(npc)}</span>
                      <button class="btn btn-ghost btn-xs text-danger" data-del-npc="${idx}">✕</button>
                    </div>
                  `).join('') || '<span class="text-muted" style="font-size:12px;">No NPCs tracked yet</span>'}
                </div>
                <form id="form-add-npc" class="inline-form">
                  <input class="input" name="npc" placeholder="Add NPC name & note..." style="flex:1;padding:6px 10px;" required />
                  <button class="btn btn-xs" type="submit">+ Add</button>
                </form>
              </div>
            </div>
          </div>
        </div>
      </section>
    `;

    // Mode switch & Campaign Slot switching / creation / deletion
    container.querySelectorAll('[data-ttrpg-mode]').forEach((b) => {
      b.addEventListener('click', () => { tableUI.mode = b.dataset.ttrpgMode; S.saveNavPref('ttrpgMode', tableUI.mode); renderTtrpg(container); });
    });
    container.querySelectorAll('[data-switch-camp]').forEach((b) => {
      b.addEventListener('click', () => {
        tableUI.lastGen = null; tableUI.lastOracle = null; tableUI.lastRoll = null;
        S.mutate(() => { ensureStoreTtrpg().root.activeCampaignId = b.dataset.switchCamp; });
      });
    });
    container.querySelector('#btn-custom-story')?.addEventListener('click', () => openCustomStoryModal(() => renderTtrpg(container)));
    container.querySelector('#btn-del-campaign')?.addEventListener('click', () => requestDeleteStory(camp.id, camp.title, container));
    container.querySelectorAll('[data-del-story-id]').forEach((b) => {
      b.addEventListener('click', () => requestDeleteStory(b.dataset.delStoryId, b.dataset.delStoryTitle, container));
    });

    // Genre switch
    container.querySelectorAll('[data-set-genre]').forEach((b) => {
      b.addEventListener('click', () => {
        S.mutate(() => { ensureStoreTtrpg().camp.genre = b.dataset.setGenre; });
        tableUI.lastGen = null;
      });
    });

    // Dice
    container.querySelector('#chk-autolog').addEventListener('change', (e) => { tableUI.autoLogRolls = e.target.checked; });
    container.querySelector('#dice-mod').addEventListener('change', (e) => { tableUI.modifier = Number(e.target.value) || 0; });
    container.querySelectorAll('[data-d20-mode]').forEach((b) => {
      b.addEventListener('click', () => { tableUI.d20Mode = b.dataset.d20Mode; renderTtrpg(container); });
    });
    container.querySelectorAll('[data-roll-die]').forEach((b) => {
      b.addEventListener('click', () => rollDie(Number(b.dataset.rollDie)));
    });
    const manualLog = container.querySelector('#btn-manual-log-roll');
    if (manualLog && tableUI.lastRoll) manualLog.addEventListener('click', () => pushJournal('roll', '🎲 Roll', tableUI.lastRoll.summary));

    // Oracle
    container.querySelector('#btn-chaos-down').addEventListener('click', () => S.mutate(() => { const { camp: c } = ensureStoreTtrpg(); c.chaos = Math.max(1, (c.chaos || 5) - 1); }));
    container.querySelector('#btn-chaos-up').addEventListener('click', () => S.mutate(() => { const { camp: c } = ensureStoreTtrpg(); c.chaos = Math.min(9, (c.chaos || 5) + 1); }));
    container.querySelector('#form-oracle').addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      askOracle(fd.get('question'), fd.get('likelihood'));
    });
    container.querySelector('#btn-spark-oracle').addEventListener('click', () => {
      tableUI.lastSpark = `${pick(ACTIONS)} + ${pick(THEMES)}`;
      pushJournal('oracle', '⚡ Spark', `Action + Theme: **${tableUI.lastSpark}**`);
    });

    // 3-Card Story Oracle + Tool Drawers state persistence
    container.querySelectorAll('[data-ttrpg-drawer]').forEach((det) => {
      det.addEventListener('toggle', () => {
        if (!tableUI.drawers) tableUI.drawers = {};
        tableUI.drawers[det.dataset.ttrpgDrawer] = det.open;
      });
    });
    container.querySelector('#btn-draw-tarot').addEventListener('click', () => {
      tableUI.drawers.tarot = true;
      drawThreeCards();
      renderTtrpg(container);
    });
    const logTarotBtn = container.querySelector('#btn-log-tarot');
    if (logTarotBtn && tableUI.lastDraw) {
      logTarotBtn.addEventListener('click', () => {
        const txt = tableUI.lastDraw.map((c) => `**${c.slot}** — ${c.name}${c.reversed ? ' (Rev.)' : ''}: ${c.meaning}`).join('\n');
        pushJournal('oracle', '🃏 3-Card Draw', txt);
        window.AtelierUI.toast('3-Card draw logged to Journal!');
      });
    }

    // Hero Portrait Upload & Sigil Picker
    container.querySelector('#ch-portrait-upload').addEventListener('change', (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      resizePortraitFile(f, (dataUrl) => {
        S.mutate(() => { ensureStoreTtrpg().camp.character.portrait = dataUrl; });
        window.AtelierUI.toast('Hero portrait updated!');
      });
    });
    const clearPortBtn = container.querySelector('#btn-clear-portrait');
    if (clearPortBtn) {
      clearPortBtn.addEventListener('click', () => S.mutate(() => { ensureStoreTtrpg().camp.character.portrait = ''; }));
    }
    container.querySelectorAll('[data-pick-sigil]').forEach((b) => {
      b.addEventListener('click', () => {
        S.mutate(() => {
          const c = ensureStoreTtrpg().camp.character;
          c.portrait = '';
          c.sigil = b.dataset.pickSigil;
        });
      });
    });

    // Progress Clocks
    container.querySelectorAll('[data-tick-clock]').forEach((b) => {
      b.addEventListener('click', () => {
        const id = b.dataset.tickClock;
        const delta = Number(b.dataset.delta);
        S.mutate(() => {
          const clk = ensureStoreTtrpg().camp.clocks.find((x) => x.id === id);
          if (clk) clk.filled = Math.max(0, Math.min(clk.segments, clk.filled + delta));
        });
      });
    });
    container.querySelectorAll('[data-del-clock]').forEach((b) => {
      b.addEventListener('click', () => {
        S.mutate(() => {
          const { camp: c } = ensureStoreTtrpg();
          c.clocks = c.clocks.filter((x) => x.id !== b.dataset.delClock);
        });
      });
    });
    container.querySelector('#form-add-clock').addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      S.mutate(() => {
        ensureStoreTtrpg().camp.clocks.push({
          id: S.uid('clk'),
          label: fd.get('label').trim(),
          segments: Number(fd.get('segments')) || 6,
          filled: 0,
          tone: fd.get('tone')
        });
      });
    });

    // Combat & Initiative
    container.querySelector('#form-add-combatant').addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const hp = Number(fd.get('hp')) || 10;
      S.mutate(() => {
        const cmb = ensureStoreTtrpg().camp.combat;
        cmb.combatants.push({ id: S.uid('cmb'), name: fd.get('name').trim(), hp, maxHp: hp, init: rand(20), isHero: false });
        cmb.combatants.sort((a, b) => b.init - a.init);
      });
    });
    container.querySelector('#btn-add-hero-combat').addEventListener('click', () => {
      S.mutate(() => {
        const { camp: c } = ensureStoreTtrpg();
        const init = rand(20) + (c.character.stats?.Agility || 0);
        c.combat.combatants.push({ id: S.uid('cmb'), name: c.character.name || 'Hero', hp: c.character.hp, maxHp: c.character.maxHp, init, isHero: true });
        c.combat.combatants.sort((a, b) => b.init - a.init);
      });
    });
    const nextTurnBtn = container.querySelector('#btn-next-turn');
    if (nextTurnBtn) {
      nextTurnBtn.addEventListener('click', () => {
        S.mutate(() => {
          const cmb = ensureStoreTtrpg().camp.combat;
          if (!cmb.combatants.length) return;
          cmb.turnIdx += 1;
          if (cmb.turnIdx >= cmb.combatants.length) { cmb.turnIdx = 0; cmb.round += 1; }
        });
      });
    }
    container.querySelectorAll('[data-cmb-hp]').forEach((b) => {
      b.addEventListener('click', () => {
        S.mutate(() => {
          const foe = ensureStoreTtrpg().camp.combat.combatants.find((x) => x.id === b.dataset.cmbHp);
          if (foe) foe.hp = Math.max(0, foe.hp + Number(b.dataset.delta));
        });
      });
    });
    container.querySelectorAll('[data-del-cmb]').forEach((b) => {
      b.addEventListener('click', () => {
        S.mutate(() => {
          const cmb = ensureStoreTtrpg().camp.combat;
          cmb.combatants = cmb.combatants.filter((x) => x.id !== b.dataset.delCmb);
          if (!cmb.combatants.length) { cmb.turnIdx = 0; cmb.round = 1; }
        });
      });
    });

    // Generators
    container.querySelectorAll('[data-gen]').forEach((b) => {
      b.addEventListener('click', () => {
        const type = b.dataset.gen;
        const map = { npc: ['👤 NPC', activeTable.npcs], location: ['🗺 Location', activeTable.locations], twist: ['🌪 Twist', activeTable.twists], loot: ['🗝 Loot / Clue', activeTable.loot] };
        const [label, list] = map[type];
        tableUI.lastGen = { type, label, text: pick(list) };
        renderTtrpg(container);
      });
    });
    const logGenBtn = container.querySelector('#btn-log-gen');
    if (logGenBtn && tableUI.lastGen) logGenBtn.addEventListener('click', () => { pushJournal('gen', tableUI.lastGen.label, tableUI.lastGen.text); window.AtelierUI.toast('Added to Journal!'); });
    const addGenInv = container.querySelector('#btn-add-gen-inv');
    if (addGenInv && tableUI.lastGen) addGenInv.addEventListener('click', () => { S.mutate(() => { ensureStoreTtrpg().camp.character.inventory.push(tableUI.lastGen.text.split(' (')[0]); }); window.AtelierUI.toast('Added to Pack!'); });
    const addGenNpc = container.querySelector('#btn-add-gen-npc');
    if (addGenNpc && tableUI.lastGen) addGenNpc.addEventListener('click', () => { S.mutate(() => { ensureStoreTtrpg().camp.character.npcs.unshift(tableUI.lastGen.text); }); window.AtelierUI.toast('Added to NPCs!'); });

    // Journal
    const sceneInput = container.querySelector('#ttrpg-scene-input');
    sceneInput.addEventListener('input', () => { tableUI.draftScene = sceneInput.value; });
    container.querySelector('#btn-gen-hook').addEventListener('click', () => pushJournal('scene', `Scene ${(camp.journal || []).length + 1}`, pick(activeTable.hooks)));
    container.querySelector('#form-journal').addEventListener('submit', (e) => {
      e.preventDefault();
      const txt = sceneInput.value.trim();
      if (!txt) return;
      tableUI.draftScene = '';
      pushJournal('scene', `Scene ${(camp.journal || []).length + 1}`, txt);
    });
    container.querySelectorAll('[data-del-jrn]').forEach((b) => {
      b.addEventListener('click', () => S.mutate(() => { const { camp: c } = ensureStoreTtrpg(); c.journal = c.journal.filter((e) => e.id !== b.dataset.delJrn); }));
    });

    // Character Sheet
    const saveBio = () => {
      S.mutate(() => {
        const c = ensureStoreTtrpg().camp.character;
        c.name = container.querySelector('#ch-name').value;
        c.role = container.querySelector('#ch-role').value;
        c.hook = container.querySelector('#ch-hook').value;
      });
    };
    ['#ch-name', '#ch-role', '#ch-hook'].forEach((sel) => container.querySelector(sel).addEventListener('change', saveBio));
    container.querySelectorAll('[data-vital]').forEach((b) => {
      b.addEventListener('click', () => {
        S.mutate(() => {
          const c = ensureStoreTtrpg().camp.character;
          const d = Number(b.dataset.delta);
          if (b.dataset.vital === 'hp') c.hp = Math.max(0, Math.min(c.maxHp + 10, c.hp + d));
          else if (b.dataset.vital === 'resolve') c.resolve = Math.max(0, Math.min(c.maxResolve + 10, c.resolve + d));
          else if (b.dataset.vital === 'gold') c.gold = Math.max(0, c.gold + d);
        });
      });
    });
    container.querySelectorAll('[data-roll-stat]').forEach((b) => b.addEventListener('click', () => rollDie(20, Number(b.dataset.rollVal), b.dataset.rollStat)));
    container.querySelectorAll('[data-stat-adj]').forEach((b) => {
      b.addEventListener('click', () => S.mutate(() => { const c = ensureStoreTtrpg().camp.character; c.stats[b.dataset.statAdj] = Math.max(-3, Math.min(8, (c.stats[b.dataset.statAdj] || 0) + Number(b.dataset.delta))); }));
    });
    container.querySelector('#form-add-inv').addEventListener('submit', (e) => {
      e.preventDefault();
      const val = new FormData(e.target).get('item').trim();
      if (val) S.mutate(() => { ensureStoreTtrpg().camp.character.inventory.push(val); });
    });
    container.querySelectorAll('[data-del-inv]').forEach((b) => b.addEventListener('click', () => S.mutate(() => { ensureStoreTtrpg().camp.character.inventory.splice(Number(b.dataset.delInv), 1); })));
    container.querySelector('#form-add-npc').addEventListener('submit', (e) => {
      e.preventDefault();
      const val = new FormData(e.target).get('npc').trim();
      if (val) S.mutate(() => { ensureStoreTtrpg().camp.character.npcs.unshift(val); });
    });
    container.querySelectorAll('[data-del-npc]').forEach((b) => b.addEventListener('click', () => S.mutate(() => { ensureStoreTtrpg().camp.character.npcs.splice(Number(b.dataset.delNpc), 1); })));

    // Export Story (.md Chronicle + Print)
    container.querySelector('#btn-ttrpg-export').addEventListener('click', () => exportCampaignMarkdown(camp));
    container.querySelector('#btn-ttrpg-print')?.addEventListener('click', () => printCampaignChronicle(camp));

    // Co-GM in Discussion Bubble
    container.querySelector('#btn-ttrpg-cogm').addEventListener('click', () => {
      const lastEntries = (camp.journal || []).slice(-2).map((j) => `[${j.time}] ${j.text}`).join(' | ');
      const prompt = `Act as my Solo TTRPG Co-GM for "${camp.title}" (${camp.genre})! Hero: ${ch.name} (${ch.role}). Recent events: ${lastEntries || 'Starting fresh.'} Give me 3 vivid ways this scene could unfold next plus one unexpected sensory detail.`;
      if (window.AtelierBubble) window.AtelierBubble.openWithPrompt(prompt);
    });
  }

  window.AtelierTtrpgView = { renderTtrpg };
})();

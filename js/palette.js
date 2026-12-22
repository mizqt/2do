/* =========================================================
   My Atelier — ⚡ Ctrl+K Quick Jump & Instant Dice Palette
   Jump to any page/tab, search your own Scrapbook/Codex/
   Builds/Projects, switch palettes, or roll dice (2d6+3, d20)!
   ========================================================= */

(function () {
  const S = window.AtelierStore;
  const esc = S.escapeHTML;

  const ui = {
    open: false,
    query: '',
    selectedIdx: 0,
    diceBanner: null
  };

  const NAV_COMMANDS = [
    { icon: '☀',  title: 'Home',                    sub: 'Today’s Picks, Daily News & Search',         action: () => window.AtelierUI.navigate('dashboard') },
    { icon: '🎲', title: 'Solo TTRPG Table',        sub: 'Dice, Oracle, 3-Card Tarot, Clocks & Combat', action: () => window.AtelierUI.navigate('ttrpg') },
    { icon: '🗺️', title: 'Fantasy Mapmaker & Lore', sub: 'Procedural island canvas + landmark pins',    action: () => { window.AtelierWorldcraftView?.setTab?.('map'); window.AtelierUI.navigate('worldcraft'); } },
    { icon: '🌍', title: 'Geo-Detective Game',      sub: '3-clue mystery world locations',              action: () => { window.AtelierWorldcraftView?.setTab?.('geo'); window.AtelierUI.navigate('worldcraft'); } },
    { icon: '🍜', title: 'Food & Place Field Zine', sub: 'Cafés, street food & neighborhood photos',    action: () => { window.AtelierWorldcraftView?.setTab?.('zine'); window.AtelierUI.navigate('worldcraft'); } },
    { icon: '🎬', title: 'Filmography Micro-Reviews', sub: 'Directors, actors & Letterboxd-style notes',action: () => { window.AtelierWorldcraftView?.setTab?.('film'); window.AtelierUI.navigate('worldcraft'); } },
    { icon: '📖', title: 'World Codex ([[Wiki]])',  sub: 'Interlinked lore pages for TTRPG & writing',  action: () => { window.AtelierWorldcraftView?.setTab?.('codex'); window.AtelierUI.navigate('worldcraft'); } },
    { icon: '🕰️', title: 'World & History Timeline',sub: 'Chart fictional eras & historical moments',   action: () => { window.AtelierWorldcraftView?.setTab?.('timeline'); window.AtelierUI.navigate('worldcraft'); } },
    { icon: '📘', title: 'Compile My Personal Zine',sub: 'Printable PDF/HTML booklet of everything you made', action: () => window.AtelierZine?.openPrintableZine() },
    { icon: '🌤️', title: 'Local Weather & Vibe Sync', sub: 'Check sky & sync ambient vibes',            action: () => window.AtelierWeather?.open() },
    { icon: '🔍', title: 'Wide Search & Guides',    sub: 'Game guides, sports tactics, movie casts & wikis', action: () => window.AtelierUI.navigate('search') },
    { icon: '🗞', title: 'Newsstand & Trivia Desk', sub: 'Endless Trivia, custom RSS & links',          action: () => window.AtelierUI.navigate('discover') },
    { icon: '🎡', title: 'Weekend Bucket List & Spin Wheel', sub: 'Spin the anti-boredom wheel!',       action: () => window.AtelierUI.navigate('routine') },
    { icon: '🖌️', title: 'Creative Studio & Chalk Sketchpad', sub: 'Projects, sparks & drawing canvas', action: () => window.AtelierUI.navigate('studio') },
    { icon: '🌲', title: 'Body & Outdoors',         sub: 'Walks, workouts & field notes',               action: () => { window.AtelierModuleViews?.openBodyTab?.('movement'); window.AtelierUI.navigate('body'); } },
    { icon: '🏆', title: 'Sports News & Teams Followed', sub: 'Live Soccer, NBA, MMA & Esports headlines', action: () => { window.AtelierModuleViews?.openBodyTab?.('sports'); window.AtelierUI.navigate('body'); } },
    { icon: '📋', title: 'Tactics Chalkboard & Underdog Sim', sub: 'Drag formations & sim an underdog season', action: () => { window.AtelierModuleViews?.openBodyTab?.('tactics'); window.AtelierUI.navigate('body'); } },
    { icon: '🎓', title: 'Learn a New Sport',       sub: '3-minute rules & tactics (F1, Bouldering, Rugby, Sumo)', action: () => { window.AtelierModuleViews?.openBodyTab?.('learn'); window.AtelierUI.navigate('body'); } },
    { icon: '⚔️', title: 'Game Build & Guide Deck', sub: 'Builds, Football Manager tactics, roguelikes & esports', action: () => { window.AtelierModuleViews?.openVaultTab?.('guides'); window.AtelierUI.navigate('vault'); } },
    { icon: '📚', title: 'Books, Film & Games Library', sub: 'Your personal watchlist & reading list',  action: () => { window.AtelierModuleViews?.openVaultTab?.('library'); window.AtelierUI.navigate('vault'); } },
    { icon: '💰', title: 'Money & Reset',           sub: 'Budget envelopes & savings goals',            action: () => window.AtelierUI.navigate('finance') },
    { icon: '💬', title: 'Open Discussion Bubble',  sub: 'Chat & unpack any topic comprehensively',     action: () => window.AtelierBubble?.openWithPrompt('') },
    { icon: '🍵', title: 'Palette: Midnight Matcha',sub: 'Switch color palette to Matcha',              action: () => S.mutate((s) => { s.palette = 'matcha'; s.theme = 'dark'; }) },
    { icon: '🕹', title: 'Palette: Retro Arcade',   sub: 'Switch color palette to Arcade',              action: () => S.mutate((s) => { s.palette = 'arcade'; s.theme = 'dark'; }) },
    { icon: '☕', title: 'Palette: Cozy Coffee',    sub: 'Switch color palette to Coffee',              action: () => S.mutate((s) => { s.palette = 'coffee'; s.theme = 'dark'; }) },
    { icon: '🎨', title: 'Palette: Starlit Sketchbook', sub: 'Switch color palette to Sketchbook',     action: () => S.mutate((s) => { s.palette = 'sketchbook'; s.theme = 'dark'; }) }
  ];

  function parseDiceExpr(q) {
    const m = q.trim().match(/^(\d*)d(\d+)([+-]\d+)?$/i);
    if (!m) return null;
    const count = Math.min(20, Math.max(1, Number(m[1] || 1)));
    const sides = Math.min(1000, Math.max(2, Number(m[2])));
    const mod = Number(m[3] || 0);
    return { count, sides, mod, expr: `${count}d${sides}${mod > 0 ? '+' + mod : mod < 0 ? mod : ''}` };
  }

  function executeDice(spec) {
    const rolls = [];
    for (let i = 0; i < spec.count; i++) rolls.push(Math.floor(Math.random() * spec.sides) + 1);
    const total = rolls.reduce((a, b) => a + b, 0) + spec.mod;
    const msg = `🎲 ${spec.expr} = ${total} [${rolls.join(', ')}]${spec.mod ? (spec.mod > 0 ? ` + ${spec.mod}` : ` - ${Math.abs(spec.mod)}`) : ''}`;
    ui.diceBanner = msg;
    if (window.AtelierUI) window.AtelierUI.toast(msg);
    render();
  }

  function getMatches(rawQ) {
    const q = rawQ.trim().toLowerCase();
    const out = [];

    // 1. Instant Dice command if query looks like d20 / 2d6+3
    const dice = parseDiceExpr(rawQ);
    if (dice) {
      out.push({
        icon: '🎲',
        title: `Roll ${dice.expr} right now!`,
        sub: 'Instant polyhedral dice roll',
        keepOpen: true,
        action: () => executeDice(dice)
      });
    }

    // 2. Match built-in navigation & tool commands
    NAV_COMMANDS.forEach((cmd) => {
      if (!q || cmd.title.toLowerCase().includes(q) || cmd.sub.toLowerCase().includes(q)) {
        out.push(cmd);
      }
    });

    // 3. Search user's own Codex, Scrapbook, Game Decks & Bucket List when typing
    if (q.length >= 2) {
      const st = S.getState();
      (st.worldcraft?.codex || []).forEach((pg) => {
        if (pg.title.toLowerCase().includes(q) || (pg.body || '').toLowerCase().includes(q)) {
          out.push({
            icon: '📖',
            title: `Codex: ${pg.title}`,
            sub: pg.category || 'World Lore',
            action: () => {
              window.AtelierWorldcraftView?.openCodexPage?.(pg.id);
              window.AtelierUI.navigate('worldcraft');
            }
          });
        }
      });
      (st.gameDecks || []).forEach((dk) => {
        if (dk.game.toLowerCase().includes(q) || dk.buildTitle.toLowerCase().includes(q)) {
          out.push({
            icon: '⚔️',
            title: `Build Deck: ${dk.game} — ${dk.buildTitle}`,
            sub: dk.classInfo || 'Game Build Sheet',
            action: () => {
              window.AtelierModuleViews?.openVaultTab?.('guides');
              window.AtelierUI.navigate('vault');
            }
          });
        }
      });
      (st.scrapbook || []).forEach((sc) => {
        if (sc.title.toLowerCase().includes(q)) {
          out.push({
            icon: '♥',
            title: `Scrapbook: ${sc.title}`,
            sub: sc.kind,
            action: () => {
              if (sc.url) window.open(sc.url, '_blank', 'noopener');
              else window.AtelierUI.navigate('dashboard');
            }
          });
        }
      });
      // Always offer live Wide Search for whatever they typed
      out.push({
        icon: '🔍',
        title: `Wide Search for “${rawQ.trim()}”`,
        sub: 'Live game guides, sports, wikis, casts & Q&A',
        action: () => {
          window.AtelierUI.navigate('search');
          window.AtelierSearchView?.runSearch(rawQ.trim());
        }
      });
    }

    return out.slice(0, 12);
  }

  function ensureRoot() {
    let root = document.getElementById('cmd-palette-root');
    if (!root) {
      root = document.createElement('div');
      root.id = 'cmd-palette-root';
      document.body.appendChild(root);
    }
    return root;
  }

  function render() {
    const root = ensureRoot();
    if (!ui.open) {
      root.innerHTML = '';
      return;
    }

    const matches = getMatches(ui.query);
    if (ui.selectedIdx >= matches.length) ui.selectedIdx = 0;

    root.innerHTML = `
      <div class="cmd-backdrop" id="cmd-backdrop" role="dialog" aria-modal="true" aria-label="Quick Jump Palette">
        <div class="cmd-card">
          <div class="cmd-input-wrap">
            <span style="font-size:18px;">⚡</span>
            <input class="cmd-input" id="cmd-input" value="${esc(ui.query)}" placeholder="Jump anywhere, search your notes, or type d20 / 2d6+3 to roll..." autocomplete="off" />
            <span class="pill" style="font-size:10.5px;">Esc</span>
          </div>
          ${ui.diceBanner ? `<div class="cmd-dice-banner">${esc(ui.diceBanner)}</div>` : ''}
          <div class="cmd-list">
            ${matches.map((m, idx) => `
              <button type="button" class="cmd-row ${idx === ui.selectedIdx ? 'active' : ''}" data-cmd-idx="${idx}">
                <span class="cmd-icon">${m.icon}</span>
                <div style="flex:1;min-width:0;text-align:left;">
                  <div style="font-weight:700;font-size:13.5px;">${esc(m.title)}</div>
                  <div class="text-muted" style="font-size:11.5px;">${esc(m.sub)}</div>
                </div>
                <span class="text-muted" style="font-size:11px;">↵</span>
              </button>
            `).join('') || '<div class="empty-state" style="margin:12px;">No matches—try typing d20 or a page name!</div>'}
          </div>
        </div>
      </div>
    `;

    const inp = root.querySelector('#cmd-input');
    inp.focus();
    inp.setSelectionRange(inp.value.length, inp.value.length);

    inp.addEventListener('input', () => {
      ui.query = inp.value;
      ui.selectedIdx = 0;
      render();
    });

    inp.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        ui.selectedIdx = (ui.selectedIdx + 1) % Math.max(1, matches.length);
        render();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        ui.selectedIdx = (ui.selectedIdx - 1 + Math.max(1, matches.length)) % Math.max(1, matches.length);
        render();
      } else if (e.key === 'Enter' && matches[ui.selectedIdx]) {
        e.preventDefault();
        const chosen = matches[ui.selectedIdx];
        if (!chosen.keepOpen) close();
        chosen.action();
      }
    });

    root.querySelector('#cmd-backdrop').addEventListener('click', (e) => {
      if (e.target.id === 'cmd-backdrop') close();
    });

    root.querySelectorAll('[data-cmd-idx]').forEach((b) => {
      b.addEventListener('click', () => {
        const chosen = matches[Number(b.dataset.cmdIdx)];
        if (!chosen) return;
        if (!chosen.keepOpen) close();
        chosen.action();
      });
    });
  }

  function open() {
    ui.open = true;
    ui.query = '';
    ui.selectedIdx = 0;
    ui.diceBanner = null;
    render();
  }

  function close() {
    ui.open = false;
    render();
  }

  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      ui.open ? close() : open();
    } else if (e.key === 'Escape' && ui.open) {
      close();
    }
  });

  window.AtelierPalette = { open, close };
})();

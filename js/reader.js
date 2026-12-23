/* =========================================================
   My Atelier — Built-In Ad-Free Reader Mode Drawer
   Fetches clean readable text via local /api/read bridge
   with A-/A+ font sizing, ♥ Scrapbook, and 💬 Discuss
   ========================================================= */

(function () {
  const S = window.AtelierStore;
  const esc = S.escapeHTML;

  const readerUI = {
    open: false,
    loading: false,
    fontSize: 15.5,
    article: null,
    error: null
  };

  function ensureRoot() {
    let root = document.getElementById('reader-drawer-root');
    if (!root) {
      root = document.createElement('div');
      root.id = 'reader-drawer-root';
      document.body.appendChild(root);
    }
    return root;
  }

  function render() {
    const root = ensureRoot();
    if (!readerUI.open) {
      root.innerHTML = '';
      return;
    }

    const art = readerUI.article || { title: 'Article', url: '', host: '', blocks: [], fallback: '' };
    const savedKey = 'read:' + (art.title || art.url);
    const isSaved = S.isScrapbooked(savedKey);

    const bodyHTML = readerUI.loading
      ? `<div class="empty-state">Fetching clean ad-free text…</div>`
      : (art.blocks && art.blocks.length
          ? art.blocks.map((b) => {
              if (b.type === 'heading') return `<h3 class="reader-h">${esc(b.text)}</h3>`;
              if (b.type === 'quote') return `<blockquote class="reader-quote">${esc(b.text)}</blockquote>`;
              if (b.type === 'bullet') return `<div class="reader-bullet">• ${esc(b.text)}</div>`;
              return `<p class="reader-p">${esc(b.text)}</p>`;
            }).join('')
          : `
            <div class="empty-state">
              <div style="margin-bottom:8px;">${esc(readerUI.error || 'This site blocks automated clean-text extraction, or needs the local Python server.')}</div>
              ${art.fallback ? `<p style="color:var(--text);text-align:left;">${esc(art.fallback)}</p>` : ''}
              <a class="btn btn-primary btn-sm" href="${esc(art.url)}" target="_blank" rel="noopener noreferrer" style="margin-top:8px;">Open Original Article ↗</a>
            </div>
          `);

    root.innerHTML = `
      <div class="reader-backdrop" id="reader-backdrop" role="dialog" aria-modal="true" aria-label="Ad-Free Reader">
        <div class="reader-sheet">
          <div class="reader-header">
            <div style="min-width:0;flex:1;">
              <div class="pill pill-wealth" style="margin-bottom:4px;">📖 Ad-Free Reader · ${esc(art.host || 'Web')}</div>
              <h2 class="reader-title">${esc(art.title)}</h2>
            </div>
            <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
              <button class="btn btn-ghost btn-xs" id="rdr-smaller" title="Smaller text">A−</button>
              <button class="btn btn-ghost btn-xs" id="rdr-larger" title="Larger text">A+</button>
              <button class="btn btn-xs heart-btn ${isSaved ? 'is-saved' : ''}" id="rdr-save">${isSaved ? '♥ Saved' : '♡ Save'}</button>
              <a class="btn btn-xs" href="${esc(art.url)}" target="_blank" rel="noopener noreferrer">Original ↗</a>
              <button class="icon-btn" id="rdr-close" aria-label="Close Reader">✕</button>
            </div>
          </div>

          <div class="reader-body" style="font-size:${readerUI.fontSize}px;">
            ${bodyHTML}
          </div>

          <div class="reader-footer">
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button class="btn btn-xs" id="rdr-tldr" title="Get a 3-bullet TL;DR">⚡ TL;DR</button>
              <button class="btn btn-xs" id="rdr-context" title="Deep background & why it matters">🧠 Deep Context</button>
              <button class="btn btn-ghost btn-xs" id="rdr-hook" title="Turn this article into a Solo TTRPG / Fiction hook">🎲 Story Hook</button>
            </div>
            <button class="btn btn-primary btn-sm" id="rdr-discuss">💬 Discuss</button>
          </div>
        </div>
      </div>
    `;

    root.querySelector('#rdr-close').addEventListener('click', close);
    root.querySelector('#reader-backdrop').addEventListener('click', (e) => {
      if (e.target.id === 'reader-backdrop') close();
    });
    root.querySelector('#rdr-smaller').addEventListener('click', () => {
      readerUI.fontSize = Math.max(12.5, readerUI.fontSize - 1.5);
      render();
    });
    root.querySelector('#rdr-larger').addEventListener('click', () => {
      readerUI.fontSize = Math.min(22, readerUI.fontSize + 1.5);
      render();
    });
    root.querySelector('#rdr-save').addEventListener('click', () => {
      const snippet = (art.blocks?.[0]?.text || art.fallback || '').slice(0, 200);
      const added = S.toggleScrapbook({ key: savedKey, kind: 'Article', title: art.title, subtitle: art.host, body: snippet, url: art.url });
      if (window.AtelierUI) window.AtelierUI.toast(added ? 'Saved article to Scrapbook ♥' : 'Removed from Scrapbook');
      render();
    });
    const getExcerpt = () => (art.blocks || []).slice(0, 3).map((b) => b.text).join(' ').slice(0, 480) || art.fallback || '';
    root.querySelector('#rdr-tldr').addEventListener('click', () => {
      close();
      window.AtelierBubble?.openWithPrompt(`Give me a crisp 3-bullet TL;DR in plain language for: "${art.title}" (${art.host}). Excerpt: ${getExcerpt()}`);
    });
    root.querySelector('#rdr-context').addEventListener('click', () => {
      close();
      window.AtelierBubble?.openWithPrompt(`Explain the deeper background, history, and why this matters (and any link to Indonesia or global trends if relevant): "${art.title}" (${art.host}). Excerpt: ${getExcerpt()}`);
    });
    root.querySelector('#rdr-hook').addEventListener('click', () => {
      const hookText = `Rumors are swirling in the tavern inspired by "${art.title}" — what strange secret or rival faction is really behind it?`;
      S.mutate((s) => {
        const camp = Array.isArray(s.ttrpg?.campaigns)
          ? (s.ttrpg.campaigns.find((c) => c.id === s.ttrpg.activeCampaignId) || s.ttrpg.campaigns[0])
          : s.ttrpg;
        if (camp && Array.isArray(camp.journal)) {
          camp.journal.push({ id: S.uid('jrn'), kind: 'gen', time: '🎲 News Hook', text: hookText });
        }
        s.sparks.unshift({ id: S.uid('spk'), text: hookText, medium: 'Writing', source: `News Hook: ${art.title}`, date: S.todayISO() });
      });
      window.AtelierUI?.toast('Sent headline hook to Solo TTRPG Journal & Studio Sparks 🎲');
    });
    root.querySelector('#rdr-discuss').addEventListener('click', () => {
      const excerpt = getExcerpt();
      close();
      if (window.AtelierBubble) {
        window.AtelierBubble.openWithPrompt(`Let's discuss this article: "${art.title}" (${art.host}). Excerpt: ${excerpt}`);
      }
    });
  }

  function parseMarkdownToBlocks(mdText) {
    const blocks = [];
    const rawLines = String(mdText || '').split(/\r?\n/);
    let inBody = false;
    for (const raw of rawLines) {
      const ln = raw.trim();
      if (!ln) continue;
      if (/^(Title:|URL Source:|Published Time:|Markdown Content:)/i.test(ln)) {
        if (/^Markdown Content:/i.test(ln)) inBody = true;
        continue;
      }
      if (!inBody && blocks.length === 0 && /^[-=]{3,}$/.test(ln)) continue;
      // Skip bare image / nav links
      if (/^!\[.*\]\(.*\)$/.test(ln) || /^\[[^\]]+\]\(https?:\/\/[^)]+\)$/.test(ln)) continue;
      const clean = ln
        .replace(/!\[[^\]]*\]\([^)]+\)/g, '')
        .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
        .replace(/[*_`~]/g, '')
        .replace(/\s+/g, ' ')
        .trim();
      if (clean.length < 24) continue;
      if (/^#{1,3}\s+/.test(ln)) {
        blocks.push({ type: 'heading', text: clean.replace(/^#{1,3}\s+/, '') });
      } else if (/^>\s+/.test(ln)) {
        blocks.push({ type: 'quote', text: clean.replace(/^>\s+/, '') });
      } else if (/^[-*•]\s+/.test(ln)) {
        blocks.push({ type: 'bullet', text: clean.replace(/^[-*•]\s+/, '') });
      } else {
        blocks.push({ type: 'paragraph', text: clean });
      }
      if (blocks.length >= 28) break;
    }
    return blocks;
  }

  async function open(url, fallbackTitle = 'Article', fallbackSummary = '') {
    let host = '';
    try { host = new URL(url).hostname.replace(/^www\./, ''); } catch {}
    readerUI.open = true;
    readerUI.loading = true;
    readerUI.error = null;
    readerUI.article = { title: fallbackTitle, url, host, blocks: [], fallback: fallbackSummary };
    render();

    if (S.isStaticHost()) {
      try {
        const ctrl = new AbortController();
        const tid = setTimeout(() => ctrl.abort(), 7000);
        const res = await fetch(`https://r.jina.ai/${url}`, { headers: { Accept: 'text/plain' }, signal: ctrl.signal });
        clearTimeout(tid);
        if (res.ok) {
          const text = await res.text();
          const blocks = parseMarkdownToBlocks(text);
          if (blocks.length >= 2) {
            readerUI.article = { title: fallbackTitle, url, host, blocks, fallback: fallbackSummary };
            readerUI.loading = false;
            render();
            return;
          }
        }
      } catch {}
      readerUI.loading = false;
      readerUI.error = 'Quick preview mode — tap Open Original Article below, or use ⚡ TL;DR & 🧠 Deep Context!';
      render();
      return;
    }

    try {
      const res = await fetch(`/api/read?url=${encodeURIComponent(url)}`);
      const data = await res.json();
      if (!res.ok || !Array.isArray(data.blocks) || !data.blocks.length) {
        readerUI.error = data.error || 'Could not extract readable paragraphs from this page.';
      } else {
        readerUI.article = {
          title: fallbackTitle || data.title,
          url: data.url || url,
          host: data.host || host,
          blocks: data.blocks,
          fallback: fallbackSummary
        };
      }
    } catch {
      readerUI.error = 'Reader bridge unavailable — run Start My Atelier.bat or open the original link.';
    } finally {
      readerUI.loading = false;
      render();
    }
  }

  function close() {
    readerUI.open = false;
    render();
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && readerUI.open) close();
  });

  window.AtelierReader = { open, close };
})();

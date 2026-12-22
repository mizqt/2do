/* =========================================================
   My Atelier — 📘 1-Click "Compile My Zine" Booklet Exporter
   Gathers your Writing Sparks, Chalk Sketches, World Codex,
   World Timeline, Food Field Zine & Scrapbook into a single
   printable / downloadable standalone HTML Zine!
   ========================================================= */

(function () {
  const S = window.AtelierStore;
  const esc = S.escapeHTML;

  function buildZineHTML() {
    const st = S.getState();
    const wc = st.worldcraft || {};
    const cur = st.currentlyInto || {};
    const sparks = st.sparks || [];
    const sketches = st.sketches || [];
    const codex = wc.codex || [];
    const timeline = wc.timeline || [];
    const foodZine = wc.foodZine || [];
    const scrapbook = st.scrapbook || [];
    const ratings = Object.values(st.taste?.ratings || {}).filter((r) => r.stars >= 4);

    // Capture live Fantasy Map if currently mounted on page
    const mapCanvas = document.getElementById('fantasy-map-canvas');
    const mapDataUrl = mapCanvas ? mapCanvas.toDataURL('image/png') : '';

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>My Atelier Zine — ${esc(S.prettyDate())}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Montserrat:ital,wght@0,400;0,600;0,700;0,800;1,400&display=swap" rel="stylesheet" />
  <style>
    body {
      font-family: 'Montserrat', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      background: #fdf6ea;
      color: #261e1a;
      max-width: 860px;
      margin: 0 auto;
      padding: 36px 28px 64px;
      line-height: 1.65;
    }
    .toolbar {
      display: flex;
      gap: 10px;
      justify-content: flex-end;
      margin-bottom: 24px;
    }
    .btn {
      padding: 8px 16px;
      border-radius: 999px;
      border: 2px solid #261e1a;
      background: #ff9b4a;
      color: #18141e;
      font-weight: 700;
      font-family: inherit;
      cursor: pointer;
    }
    .cover {
      border: 3px dashed #e8681c;
      border-radius: 22px;
      padding: 32px;
      background: linear-gradient(135deg, #ffe8d2, #fffdf9, #ffe0ec);
      text-align: center;
      margin-bottom: 32px;
    }
    h1 { margin: 0 0 8px; font-size: 34px; }
    h2 {
      margin: 30px 0 12px;
      font-size: 22px;
      border-bottom: 3px dotted #e8681c;
      padding-bottom: 5px;
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
      gap: 14px;
    }
    .box {
      border: 2px solid #3a2d28;
      border-radius: 16px;
      padding: 14px 16px;
      background: #ffffff;
      box-shadow: 4px 4px 0 rgba(58,45,40,0.18);
      break-inside: avoid;
    }
    .tag {
      display: inline-block;
      font-size: 11px;
      font-weight: 700;
      padding: 2px 9px;
      border-radius: 999px;
      background: #ffe5cc;
      color: #c25210;
      margin-bottom: 6px;
    }
    img { max-width: 100%; border-radius: 12px; border: 2px solid #3a2d28; display: block; margin-bottom: 8px; }
    .muted { color: #6e5c52; font-size: 12.5px; }
    @media print {
      body { background: #fff; padding: 12px; }
      .toolbar { display: none; }
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <button class="btn" onclick="window.print()">🖨️ Print / Save as PDF</button>
  </div>

  <header class="cover">
    <div class="tag">Personal Issue · ${esc(S.prettyDate())}</div>
    <h1>✦ My Atelier Zine ✦</h1>
    <p class="muted">
      ${[
        cur.listening ? `♫ Listening: <strong>${esc(cur.listening)}</strong>` : '',
        cur.watching ? `🎬 Watching: <strong>${esc(cur.watching)}</strong>` : '',
        cur.reading ? `📖 Reading: <strong>${esc(cur.reading)}</strong>` : '',
        cur.playing ? `🎮 Playing: <strong>${esc(cur.playing)}</strong>` : ''
      ].filter(Boolean).join(' · ')}
    </p>
  </header>

  ${mapDataUrl ? `
    <h2>🗺️ ${esc(wc.mapName || 'My World Map')}</h2>
    <img src="${mapDataUrl}" alt="World Map" />
  ` : ''}

  ${sparks.length ? `
    <h2>✎ Stories, Writing Prompts &amp; Sparks</h2>
    <div class="grid">
      ${sparks.map((sp) => `
        <div class="box">
          <div class="tag">${esc(sp.medium)} · ${esc(sp.source || 'Studio')}</div>
          <div>${esc(sp.text).replace(/\n/g, '<br/>')}</div>
        </div>
      `).join('')}
    </div>
  ` : ''}

  ${sketches.length ? `
    <h2>🖌️ Sketchbook Gallery</h2>
    <div class="grid">
      ${sketches.map((sk) => `
        <div class="box">
          <img src="${esc(sk.dataUrl)}" alt="${esc(sk.title)}" />
          <strong>${esc(sk.title)}</strong> <span class="muted">(${esc(sk.date)})</span>
        </div>
      `).join('')}
    </div>
  ` : ''}

  ${codex.length ? `
    <h2>📖 World Codex &amp; Lore</h2>
    <div class="grid">
      ${codex.map((pg) => `
        <div class="box">
          <div class="tag">${esc(pg.category)}</div>
          <h3 style="margin:2px 0 6px;">${esc(pg.title)}</h3>
          <div>${esc((pg.body || '').replace(/\[\[|\]\]/g, ''))}</div>
        </div>
      `).join('')}
    </div>
  ` : ''}

  ${timeline.length ? `
    <h2>🕰️ World &amp; History Timeline</h2>
    <div class="grid">
      ${timeline.map((ev) => `
        <div class="box">
          <div class="tag">${esc(ev.year)} · ${esc(ev.era)}</div>
          <h3 style="margin:2px 0 5px;">${esc(ev.title)}</h3>
          <div class="muted">${esc(ev.desc)}</div>
        </div>
      `).join('')}
    </div>
  ` : ''}

  ${foodZine.length ? `
    <h2>🍜 Food &amp; Neighborhood Field Notes</h2>
    <div class="grid">
      ${foodZine.map((f) => `
        <div class="box">
          ${f.photo ? `<img src="${esc(f.photo)}" alt="${esc(f.place)}" />` : ''}
          <div class="tag">${esc(f.area || 'Local')} · ${'★'.repeat(f.rating || 5)}</div>
          <h3 style="margin:2px 0 4px;">${esc(f.place)}</h3>
          ${f.dish ? `<div class="muted">Ordered: ${esc(f.dish)}</div>` : ''}
          <p style="margin:6px 0 0;">${esc(f.story)}</p>
        </div>
      `).join('')}
    </div>
  ` : ''}

  ${scrapbook.length || ratings.length ? `
    <h2>♥ Saved Scrapbook &amp; Top Favorites</h2>
    <div class="grid">
      ${scrapbook.map((item) => `
        <div class="box">
          <div class="tag">♥ ${esc(item.kind)}</div>
          <h3 style="margin:2px 0 5px;">${esc(item.title)}</h3>
          <div class="muted">${esc(item.body || '')}</div>
        </div>
      `).join('')}
      ${ratings.slice(0, 8).map((r) => `
        <div class="box">
          <div class="tag">${'★'.repeat(r.stars)} ${esc(r.kind)}</div>
          <strong>${esc(r.title)}</strong>
        </div>
      `).join('')}
    </div>
  ` : ''}
</body>
</html>`;
  }

  function openPrintableZine() {
    const htmlStr = buildZineHTML();
    const blob = new Blob([htmlStr], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const win = window.open(url, '_blank');
    if (!win) {
      // Fallback to direct download if popup blocked
      downloadZine(htmlStr);
    } else if (window.AtelierUI) {
      window.AtelierUI.toast('📘 Compiled your Personal Zine — press Print / Save as PDF!');
    }
  }

  function downloadZine(preBuilt) {
    const htmlStr = preBuilt || buildZineHTML();
    const blob = new Blob([htmlStr], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `my-atelier-zine-${S.todayISO()}.html`;
    a.click();
    URL.revokeObjectURL(url);
    if (window.AtelierUI) window.AtelierUI.toast('📘 Downloaded My Atelier Zine (.html)!');
  }

  window.AtelierZine = {
    openPrintableZine,
    downloadZine
  };
})();

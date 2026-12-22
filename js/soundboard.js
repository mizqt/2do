/* =========================================================
   My Atelier — Cozy Ambient Soundboard + Persistent Mini
   YouTube / Lo-Fi Player (keeps playing across all tabs!)
   ========================================================= */

(function () {
  const S = window.AtelierStore;
  const esc = S.escapeHTML;

  let ctx = null;
  let crackleTimer = null;

  const CHANNELS = [
    { id: 'rain',  label: '🌧 Soft Rain',       vol: 0, active: false, node: null },
    { id: 'fire',  label: '🔥 Cozy Fireplace',  vol: 0, active: false, node: null },
    { id: 'cafe',  label: '☕ Café Hum',        vol: 0, active: false, node: null },
    { id: 'lofi',  label: '🌌 Lo-Fi Chord Pad', vol: 0, active: false, node: null }
  ];

  const YT_PRESETS = [
    { label: '🎧 Lo-Fi Beats',     embed: 'https://www.youtube.com/embed/jfKfPfyJRdk?autoplay=1' },
    { label: '🧙 Dungeon Synth',   embed: 'https://www.youtube.com/embed/4xDzrJKXOOY?autoplay=1' },
    { label: '☕ Jazz Café',        embed: 'https://www.youtube.com/embed/Dx5qFachd3A?autoplay=1' },
    { label: '🌧 Rainy Piano',      embed: 'https://www.youtube.com/embed/lTRiuFIWV54?autoplay=1' }
  ];

  const ui = {
    open: false,
    tab: 'ambient', // 'ambient' | 'youtube'
    ytEmbedUrl: '',
    ytInput: '',
    ytLabel: ''
  };

  function getAudioCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function createNoiseBuffer(audioCtx, type = 'pink', seconds = 3) {
    const len = audioCtx.sampleRate * seconds;
    const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
    const out = buf.getChannelData(0);
    if (type === 'brown') {
      let last = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        out[i] = (last + 0.02 * w) / 1.02;
        last = out[i];
        out[i] *= 3.0;
      }
    } else {
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + w * 0.0555179;
        b1 = 0.99332 * b1 + w * 0.0750759;
        b2 = 0.96900 * b2 + w * 0.1538520;
        b3 = 0.86650 * b3 + w * 0.3104856;
        b4 = 0.55000 * b4 + w * 0.5329522;
        b5 = -0.7616 * b5 - w * 0.0168980;
        out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.055;
        b6 = w * 0.115926;
      }
    }
    return buf;
  }

  function startChannel(ch) {
    const ac = getAudioCtx();
    const gain = ac.createGain();
    gain.gain.value = (ch.vol || 0.35) * 0.45;
    gain.connect(ac.destination);

    const sources = [];
    if (ch.id === 'rain') {
      const src = ac.createBufferSource();
      src.buffer = createNoiseBuffer(ac, 'pink', 3);
      src.loop = true;
      const bp = ac.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1100;
      bp.Q.value = 0.55;
      src.connect(bp).connect(gain);
      src.start();
      sources.push(src);
    } else if (ch.id === 'fire') {
      const src = ac.createBufferSource();
      src.buffer = createNoiseBuffer(ac, 'brown', 3);
      src.loop = true;
      const lp = ac.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 260;
      src.connect(lp).connect(gain);
      src.start();
      sources.push(src);

      if (!crackleTimer) {
        crackleTimer = setInterval(() => {
          const fireCh = CHANNELS.find((c) => c.id === 'fire');
          if (!fireCh || !fireCh.active || !ctx) return;
          if (Math.random() > 0.45) return;
          const pop = ctx.createOscillator();
          const pg = ctx.createGain();
          pop.type = 'triangle';
          pop.frequency.setValueAtTime(900 + Math.random() * 1400, ctx.currentTime);
          pop.frequency.exponentialRampToValueAtTime(140, ctx.currentTime + 0.035);
          pg.gain.setValueAtTime(fireCh.vol * 0.09, ctx.currentTime);
          pg.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.04);
          pop.connect(pg).connect(ctx.destination);
          pop.start();
          pop.stop(ctx.currentTime + 0.045);
        }, 280);
      }
    } else if (ch.id === 'cafe') {
      const src = ac.createBufferSource();
      src.buffer = createNoiseBuffer(ac, 'brown', 4);
      src.loop = true;
      const bp = ac.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 420;
      bp.Q.value = 0.7;
      src.connect(bp).connect(gain);
      src.start();
      sources.push(src);
    } else if (ch.id === 'lofi') {
      const freqs = [174.61, 220.0, 261.63, 329.63, 392.0];
      const lp = ac.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 620;
      lp.connect(gain);
      freqs.forEach((f, idx) => {
        const osc = ac.createOscillator();
        const og = ac.createGain();
        osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
        osc.frequency.value = f + (idx - 2) * 0.35;
        og.gain.value = 0.14;
        osc.connect(og).connect(lp);
        osc.start();
        sources.push(osc);
      });
    }

    ch.node = { gain, sources };
    ch.active = true;
  }

  function stopChannel(ch) {
    if (ch.node) {
      ch.node.sources.forEach((s) => { try { s.stop(); } catch {} });
      try { ch.node.gain.disconnect(); } catch {}
      ch.node = null;
    }
    ch.active = false;
  }

  function setChannelVol(ch, val) {
    ch.vol = Number(val);
    if (ch.vol <= 0) {
      stopChannel(ch);
    } else {
      if (!ch.active) startChannel(ch);
      if (ch.node && ctx) {
        ch.node.gain.gain.setTargetAtTime(ch.vol * 0.45, ctx.currentTime, 0.08);
      }
    }
  }

  function parseYouTubeToEmbed(raw) {
    const str = (raw || '').trim();
    if (!str) return null;
    try {
      const u = new URL(str);
      const list = u.searchParams.get('list');
      const v = u.searchParams.get('v');
      if (v) return `https://www.youtube.com/embed/${encodeURIComponent(v)}?autoplay=1${list ? `&list=${encodeURIComponent(list)}` : ''}`;
      if (list) return `https://www.youtube.com/embed/videoseries?list=${encodeURIComponent(list)}&autoplay=1`;
      if (u.hostname.includes('youtu.be')) {
        const id = u.pathname.replace(/^\//, '').split('/')[0];
        if (id) return `https://www.youtube.com/embed/${encodeURIComponent(id)}?autoplay=1`;
      }
      if (u.pathname.startsWith('/embed/')) return str;
    } catch {
      // Allow pasting raw 11-char video ID
      if (/^[a-zA-Z0-9_-]{11}$/.test(str)) {
        return `https://www.youtube.com/embed/${str}?autoplay=1`;
      }
    }
    return null;
  }

  function stopAll() {
    CHANNELS.forEach((c) => { c.vol = 0; stopChannel(c); });
    ui.ytEmbedUrl = '';
    ui.ytLabel = '';
    syncDom();
  }

  // Keep DOM shell persistent so closing the popover NEVER interrupts YouTube audio!
  let rootEl = null;
  function initShell() {
    if (rootEl) return;
    rootEl = document.getElementById('soundboard-root');
    if (!rootEl) {
      rootEl = document.createElement('div');
      rootEl.id = 'soundboard-root';
      document.body.appendChild(rootEl);
    }
    rootEl.innerHTML = `
      <div class="sound-popover hidden" id="snd-popover" role="dialog" aria-label="Cozy Vibes & Music Player">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;gap:6px;">
          <div style="display:flex;gap:5px;">
            <button type="button" class="btn btn-xs btn-primary" id="snd-tab-ambient">🌧 Ambient</button>
            <button type="button" class="btn btn-xs" id="snd-tab-yt">🎵 YouTube</button>
          </div>
          <div style="display:flex;gap:4px;">
            <button type="button" class="btn btn-ghost btn-xs text-danger" id="snd-mute">Stop All</button>
            <button type="button" class="btn btn-ghost btn-xs" id="snd-close">✕</button>
          </div>
        </div>

        <div id="snd-pane-ambient">
          <div class="stack" id="snd-channels" style="gap:9px;"></div>
          <div class="text-muted" style="font-size:11px;margin-top:8px;">Mix offline sounds &amp; even layer them over YouTube!</div>
        </div>

        <div id="snd-pane-yt" class="hidden">
          <div class="filter-bar" style="margin-bottom:8px;">
            ${YT_PRESETS.map((p, idx) => `<button type="button" class="btn btn-xs" data-yt-preset="${idx}">${p.label}</button>`).join('')}
          </div>
          <form id="snd-yt-form" class="inline-form" style="margin-bottom:8px;">
            <input class="input" id="snd-yt-input" placeholder="Paste any YouTube video or playlist URL..." style="flex:1;padding:6px 10px;font-size:12px;" />
            <button class="btn btn-primary btn-xs" type="submit">Play</button>
          </form>
          <div id="snd-yt-stage" class="yt-stage">
            <div class="text-muted" style="font-size:12px;padding:14px 4px;">Pick a preset or paste a YouTube URL.</div>
          </div>
        </div>
      </div>
    `;

    document.getElementById('btn-top-vibes')?.addEventListener('click', (e) => {
      e.stopPropagation();
      ui.open = !ui.open;
      syncDom();
    });
    document.addEventListener('click', (e) => {
      const topBtn = document.getElementById('btn-top-vibes');
      if (ui.open && rootEl && !rootEl.contains(e.target) && e.target !== topBtn && !topBtn?.contains(e.target)) {
        ui.open = false;
        syncDom();
      }
    });
    rootEl.querySelector('#snd-close').addEventListener('click', () => { ui.open = false; syncDom(); });
    rootEl.querySelector('#snd-mute').addEventListener('click', stopAll);
    rootEl.querySelector('#snd-tab-ambient').addEventListener('click', () => { ui.tab = 'ambient'; syncDom(); });
    rootEl.querySelector('#snd-tab-yt').addEventListener('click', () => { ui.tab = 'youtube'; syncDom(); });

    rootEl.querySelectorAll('[data-yt-preset]').forEach((b) => {
      b.addEventListener('click', () => {
        const p = YT_PRESETS[Number(b.dataset.ytPreset)];
        if (p) loadYouTube(p.embed, p.label);
      });
    });

    rootEl.querySelector('#snd-yt-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const raw = rootEl.querySelector('#snd-yt-input').value;
      const embed = parseYouTubeToEmbed(raw);
      if (!embed) {
        if (window.AtelierUI) window.AtelierUI.toast('Paste a valid YouTube video or playlist URL!');
        return;
      }
      loadYouTube(embed, 'Custom YouTube');
    });

    renderChannels();
    syncDom();
  }

  function loadYouTube(embedUrl, label) {
    ui.ytEmbedUrl = embedUrl;
    ui.ytLabel = label;
    const stage = rootEl.querySelector('#snd-yt-stage');
    stage.innerHTML = `
      <iframe class="yt-embed-frame" src="${esc(embedUrl)}" title="${esc(label)}" allow="autoplay; encrypted-media" allowfullscreen></iframe>
      <div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px;">
        <span class="text-muted" style="font-size:11.5px;">Playing: ${esc(label)} (minimize safely—keeps playing!)</span>
        <button type="button" class="btn btn-ghost btn-xs text-danger" id="snd-yt-stop">Stop</button>
      </div>
    `;
    stage.querySelector('#snd-yt-stop').addEventListener('click', () => {
      ui.ytEmbedUrl = '';
      ui.ytLabel = '';
      stage.innerHTML = `<div class="text-muted" style="font-size:12px;padding:14px 4px;">Stopped.</div>`;
      syncDom();
    });
    syncDom();
  }

  function renderChannels() {
    const host = rootEl.querySelector('#snd-channels');
    host.innerHTML = CHANNELS.map((c) => `
      <div class="sound-row">
        <button type="button" class="btn btn-xs ${c.active ? 'btn-primary' : ''}" data-snd-toggle="${c.id}" style="min-width:140px;justify-content:flex-start;">
          ${c.label}
        </button>
        <input type="range" min="0" max="1" step="0.05" value="${c.vol}" data-snd-vol="${c.id}" style="flex:1;" />
      </div>
    `).join('');

    host.querySelectorAll('[data-snd-toggle]').forEach((b) => {
      b.addEventListener('click', () => {
        const ch = CHANNELS.find((x) => x.id === b.dataset.sndToggle);
        if (!ch) return;
        setChannelVol(ch, ch.active ? 0 : 0.55);
        renderChannels();
        syncDom();
      });
    });

    host.querySelectorAll('[data-snd-vol]').forEach((rng) => {
      rng.addEventListener('input', () => {
        const ch = CHANNELS.find((x) => x.id === rng.dataset.sndVol);
        if (!ch) return;
        const was = ch.active;
        setChannelVol(ch, rng.value);
        if (was !== ch.active) renderChannels();
        syncDom();
      });
    });
  }

  function syncDom() {
    if (!rootEl) return;
    const pop = rootEl.querySelector('#snd-popover');
    // Keep mounted in DOM via CSS visibility/pointer-events when hidden so YouTube keeps playing!
    pop.classList.toggle('is-minimized', !ui.open);
    pop.classList.remove('hidden');

    rootEl.querySelector('#snd-pane-ambient').classList.toggle('hidden', ui.tab !== 'ambient');
    rootEl.querySelector('#snd-pane-yt').classList.toggle('hidden', ui.tab !== 'youtube');
    rootEl.querySelector('#snd-tab-ambient').classList.toggle('btn-primary', ui.tab === 'ambient');
    rootEl.querySelector('#snd-tab-yt').classList.toggle('btn-primary', ui.tab === 'youtube');

    const activeCount = CHANNELS.filter((c) => c.active).length + (ui.ytEmbedUrl ? 1 : 0);
    const topBtn = document.getElementById('btn-top-vibes');
    const topLbl = document.getElementById('top-vibes-label');
    if (topBtn) topBtn.classList.toggle('is-playing', activeCount > 0);
    if (topLbl) topLbl.textContent = activeCount > 0 ? `Vibes (${activeCount})` : 'Vibes';
  }

  window.AtelierSoundboard = { init: initShell, stopAll };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initShell);
  else initShell();
})();

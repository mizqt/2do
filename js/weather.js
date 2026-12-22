/* =========================================================
   My Atelier — Live Local Weather & Cozy Atmosphere Sync
   Uses 100% free Open-Meteo API (zero API key, CORS *)
   ========================================================= */

(function () {
  const S = window.AtelierStore;
  const esc = S.escapeHTML;

  const ui = {
    open: false,
    loading: false,
    data: null, // { temp, code, label, icon, vibeTip, soundPreset, foodHint, musicHint, city }
    error: null
  };

  function describeWeatherCode(code) {
    if (code === 0) return { icon: '☀️', label: 'Clear Sky', sound: 'cafe', food: 'Iced coffee, fresh pastry, or a bright noodle bowl', music: 'Sunny Japanese Fusion (Pacific) or Indie Pop' };
    if (code <= 3) return { icon: '⛅', label: 'Partly Cloudy', sound: 'cafe', food: 'Neighborhood café snack or a crispy katsu lunch', music: 'Warm Jazz-Hop (Nujabes — Modal Soul)' };
    if (code <= 48) return { icon: '🌫️', label: 'Misty / Foggy', sound: 'lofi', food: 'Steaming hot soup, soto, or herbal tea', music: 'Dreamy Ambient (Brian Eno) or Dungeon Synth' };
    if (code <= 67) return { icon: '🌧️', label: 'Rainy', sound: 'rain', food: 'Rich hot ramen, bakmi kuah, or warm martabak', music: 'Lo-Fi Beats, Rainy Piano, or Radiohead' };
    if (code <= 77) return { icon: '❄️', label: 'Snowy', sound: 'fire', food: 'Slow-cooked stew & hot cocoa', music: 'Cozy Fireplace + Acoustic Folk' };
    if (code <= 82) return { icon: '🌦️', label: 'Showers', sound: 'rain', food: 'Hot dumplings, ginger tea, or cozy curry', music: 'Mellow Jazz (Miles Davis — Kind of Blue)' };
    return { icon: '⛈️', label: 'Thunderstorm', sound: 'fire', food: 'Ultimate comfort bowl indoors & warm drink', music: 'Dark Atmospheric Fantasy / Blade Runner OST' };
  }

  async function fetchJSON(url, ms = 7000) {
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

  async function loadWeather(lat, lon, cityLabel) {
    ui.loading = true;
    ui.error = null;
    render();
    try {
      const w = await fetchJSON(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code&timezone=auto`);
      const cur = w?.current;
      if (!cur) throw new Error('No weather data');
      const info = describeWeatherCode(Number(cur.weather_code));
      ui.data = {
        temp: Math.round(cur.temperature_2m),
        code: cur.weather_code,
        icon: info.icon,
        label: info.label,
        soundPreset: info.sound,
        foodHint: info.food,
        musicHint: info.music,
        city: cityLabel || 'Local'
      };
      S.mutate((s) => { s.weatherLoc = { city: ui.data.city, lat, lon }; });
    } catch {
      ui.error = 'Could not fetch live weather right now.';
    } finally {
      ui.loading = false;
      render();
    }
  }

  async function setCityByName(city) {
    const q = (city || '').trim();
    if (!q) return;
    ui.loading = true;
    ui.error = null;
    render();
    try {
      const res = await fetchJSON(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=1&language=en&format=json`);
      const hit = res?.results?.[0];
      if (!hit) {
        ui.loading = false;
        ui.error = `Couldn’t find "${q}". Try a city name like Surabaya, Jakarta, or Tokyo.`;
        render();
        return;
      }
      await loadWeather(hit.latitude, hit.longitude, hit.name);
    } catch {
      ui.loading = false;
      ui.error = 'Geocoding unavailable right now.';
      render();
    }
  }

  function locateGPS() {
    if (!navigator.geolocation) { ui.error = 'GPS unavailable — type a city name!'; render(); return; }
    ui.loading = true;
    ui.error = null;
    render();
    navigator.geolocation.getCurrentPosition(
      (pos) => loadWeather(pos.coords.latitude, pos.coords.longitude, 'Your Area'),
      () => { ui.loading = false; ui.error = 'Location declined — type your city name below!'; render(); },
      { timeout: 7000 }
    );
  }

  function render() {
    const btn = document.getElementById('btn-weather');
    if (btn) {
      btn.textContent = ui.loading
        ? '🌤️ …'
        : (ui.data ? `${ui.data.icon} ${ui.data.temp}°C` : '🌤️ Weather');
    }

    let pop = document.getElementById('weather-popover-root');
    if (!pop) {
      pop = document.createElement('div');
      pop.id = 'weather-popover-root';
      document.body.appendChild(pop);
    }

    if (!ui.open) {
      pop.innerHTML = '';
      return;
    }

    pop.innerHTML = `
      <div class="weather-popover" role="dialog" aria-label="Local Weather Atmosphere">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
          <strong style="font-size:14.5px;">${ui.data ? `${ui.data.icon} ${esc(ui.data.city)} · ${ui.data.temp}°C` : '🌤️ Local Sky & Vibe Sync'}</strong>
          <button class="btn btn-ghost btn-xs" id="wth-close">✕</button>
        </div>

        ${ui.data ? `
          <div class="pill pill-wealth" style="margin-bottom:8px;">${esc(ui.data.label)}</div>
          <div class="stack" style="gap:6px;font-size:12.5px;margin-bottom:12px;">
            <div><strong>🍜 Food vibe:</strong> <span class="text-muted">${esc(ui.data.foodHint)}</span></div>
            <div><strong>♫ Music vibe:</strong> <span class="text-muted">${esc(ui.data.musicHint)}</span></div>
          </div>
          <div style="display:flex;gap:6px;margin-bottom:12px;flex-wrap:wrap;">
            <button class="btn btn-primary btn-xs" id="wth-sync-sound">🎧 Sync Ambient Sound</button>
            <button class="btn btn-xs" id="wth-refresh">↻ Refresh</button>
          </div>
        ` : '<p class="text-muted" style="font-size:12.5px;margin:0 0 10px;">Set your city or tap GPS to sync live weather + matching cozy food, music &amp; sound vibes!</p>'}

        ${ui.error ? `<div style="font-size:12px;color:var(--craft);margin-bottom:8px;">${esc(ui.error)}</div>` : ''}

        <form id="wth-city-form" class="inline-form">
          <input class="input" name="city" placeholder="City (e.g. Surabaya, Jakarta, Tokyo)" value="${esc(ui.data?.city && ui.data.city !== 'Your Area' ? ui.data.city : '')}" style="flex:1;padding:6px 10px;font-size:12px;" />
          <button class="btn btn-xs" type="submit">Set</button>
          <button class="btn btn-ghost btn-xs" type="button" id="wth-gps" title="Use GPS">📍</button>
        </form>
      </div>
    `;

    pop.querySelector('#wth-close').addEventListener('click', () => { ui.open = false; render(); });
    pop.querySelector('#wth-gps').addEventListener('click', locateGPS);
    pop.querySelector('#wth-city-form').addEventListener('submit', (e) => {
      e.preventDefault();
      setCityByName(new FormData(e.target).get('city'));
    });
    const refBtn = pop.querySelector('#wth-refresh');
    if (refBtn) {
      refBtn.addEventListener('click', () => {
        const loc = S.getState().weatherLoc;
        if (loc) loadWeather(loc.lat, loc.lon, loc.city);
      });
    }
    const syncBtn = pop.querySelector('#wth-sync-sound');
    if (syncBtn && ui.data) {
      syncBtn.addEventListener('click', () => {
        // Trigger the matching sound button in soundboard if available
        const fab = document.getElementById('snd-fab');
        const toggle = document.querySelector(`[data-snd-toggle="${ui.data.soundPreset}"]`);
        if (toggle) {
          if (!toggle.classList.contains('btn-primary')) toggle.click();
          if (window.AtelierUI) window.AtelierUI.toast(`🎧 Matched ambient sound to ${ui.data.label}!`);
        } else if (fab) {
          fab.click();
        }
      });
    }
  }

  function init() {
    const btn = document.getElementById('btn-weather');
    if (btn) {
      btn.addEventListener('click', () => { ui.open = !ui.open; render(); });
    }
    const st = S.getState();
    if (st.weatherLoc?.lat != null) {
      loadWeather(st.weatherLoc.lat, st.weatherLoc.lon, st.weatherLoc.city);
    } else if (st.savedFoodArea) {
      setCityByName(st.savedFoodArea);
    }
  }

  window.AtelierWeather = { init, open: () => { ui.open = true; render(); } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

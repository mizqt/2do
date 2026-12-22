/* =========================================================
   My Atelier — Food Recommendation Near Me (+ Why!)
   Combines Time-of-Day Mood Picks + Real Nearby Discovery via
   Browser Geolocation / City Search + OpenStreetMap Overpass
   ========================================================= */

(function () {
  const S = window.AtelierStore;
  const T = window.AtelierTaste;
  const esc = S.escapeHTML;

  const CURATED_FOODS = {
    early: [
      {
        name: 'Warm Chicken Congee (Bubur Ayam) or Soft-Boiled Eggs & Toast',
        tag: 'Late Night / Early Morning',
        query: 'bubur ayam or 24 hour diner near me',
        why: 'Gentle on the stomach at quiet hours, deeply warming, and comforting without making you feel overly heavy.'
      },
      {
        name: 'Rich Broth Ramen or Mie Kuah with Soft Egg',
        tag: 'Late Night Comfort',
        query: 'ramen or noodle soup near me',
        why: 'Savory hot broth + chewy noodles is the ultimate late-night reset—feels like a warm hug in a bowl.'
      },
      {
        name: 'Warm Martabak or Fresh Bakery Pastry + Hot Tea',
        tag: 'Cozy Treat',
        query: 'bakery or martabak near me',
        why: 'Crispy edges, soft center, and a hot drink turn a quiet late-night session into a proper mini ritual.'
      }
    ],
    morning: [
      {
        name: 'Specialty Pour-Over Coffee & Butter Croissant',
        tag: 'Morning Fuel',
        query: 'specialty coffee bakery near me',
        why: 'Crisp flaky pastry plus a bright cup of coffee wakes up your senses and gives you an excuse for a morning walk.'
      },
      {
        name: 'Savory Nasi Uduk / Warm Rice Bowl with Fried Egg',
        tag: 'Hearty Breakfast',
        query: 'breakfast rice bowl or nasi uduk near me',
        why: 'Balanced carbs, protein, and fragrant spices keep your energy steady for hours without a mid-morning crash.'
      }
    ],
    lunch: [
      {
        name: 'Crispy Chicken Katsu Curry or Nasi Padang',
        tag: 'Satisfying Lunch',
        query: 'japanese curry or nasi padang near me',
        why: 'Bold, layered spices and crispy texture snap you out of midday autopilot and reward a solid morning.'
      },
      {
        name: 'Fresh Vietnamese Pho or Soto Ayam',
        tag: 'Bright & Aromatic',
        query: 'pho or soto ayam near me',
        why: 'Fresh herbs, lime, and aromatic broth feel light yet deeply filling—no afternoon food coma.'
      },
      {
        name: 'Wood-Fired Sourdough Pizza or Street Tacos',
        tag: 'Fun Midday Pick',
        query: 'sourdough pizza or tacos near me',
        why: 'Charred crust, tangy sauce, and vibrant toppings make lunch feel like a mini break instead of a chore.'
      }
    ],
    afternoon: [
      {
        name: 'Iced Matcha Latte or Espresso Tonic + Banana Bread',
        tag: 'Afternoon Boost',
        query: 'aesthetic cafe matcha coffee near me',
        why: 'A calm caffeine lift without the jitters, paired with a cozy café seat—ideal for reading or sketching.'
      },
      {
        name: 'Crispy Dumplings / Dim Sum & Jasmine Tea',
        tag: 'Savory Snack',
        query: 'dim sum or dumplings near me',
        why: 'Bite-sized, hot, and shareable—just enough savory crunch to bridge the gap to dinner.'
      }
    ],
    evening: [
      {
        name: 'Charcoal-Grilled Satay / Yakitori & Cold Drink',
        tag: 'Dinner Favorite',
        query: 'satay or yakitori grill near me',
        why: 'Smoky charcoal aroma and rich dipping sauce feel celebratory and instantly mark the end of the workday.'
      },
      {
        name: 'Creamy Handmade Pasta or Spicy Dan Dan Noodles',
        tag: 'Cozy Dinner',
        query: 'handmade pasta or chinese noodles near me',
        why: 'Deep umami and slow-cooked sauce invite you to put your phone down and actually savor dinner.'
      },
      {
        name: 'Korean BBQ / Hotpot or Crispy Ayam Penyet',
        tag: 'Bold Flavor Night',
        query: 'korean bbq or ayam penyet near me',
        why: 'Big heat, crunch, and contrasting side dishes make dinner exciting when you want strong flavors.'
      }
    ]
  };

  function getMealSlot() {
    const h = new Date().getHours();
    if (h < 6 || h >= 22) return 'early';
    if (h < 11) return 'morning';
    if (h < 15) return 'lunch';
    if (h < 18) return 'afternoon';
    return 'evening';
  }

  function haversineMeters(lat1, lon1, lat2, lon2) {
    const R = 6371000;
    const toRad = (d) => (d * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
    return Math.round(2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
  }

  function formatDist(m) {
    if (m < 1000) return `${m} m (~${Math.max(1, Math.round(m / 80))} min walk)`;
    return `${(m / 1000).toFixed(1)} km`;
  }

  function buildWhyForRealPlace(place) {
    const reasons = [];
    const slot = getMealSlot();
    const cuisine = (place.cuisine || '').replace(/_/g, ' ').replace(/;/g, ', ');

    if (place.distance <= 600) {
      reasons.push(`It’s super close (${formatDist(place.distance)})—an easy stroll for fresh air without spending half an hour commuting.`);
    } else if (place.distance <= 1500) {
      reasons.push(`At ${formatDist(place.distance)}, it’s the sweet spot for a quick walk or short ride to change your scenery.`);
    } else {
      reasons.push(`Located ${formatDist(place.distance)} away—worth a quick mini-outing when you want to explore beyond your usual block.`);
    }

    if (cuisine) {
      reasons.push(`Serves ${cuisine} flavors, which hits the spot nicely when you want something more memorable than default takeout.`);
    } else if (place.amenity === 'cafe') {
      reasons.push(`A local café vibe—great for grabbing a drink, sitting with a book, or sketching for an hour.`);
    } else if (place.amenity === 'bakery') {
      reasons.push(`Fresh baked goods bring instant warmth and comfort with zero wait.`);
    } else if (place.amenity === 'fast_food') {
      reasons.push(`Quick, casual, and low-friction when you just want tasty food fast.`);
    } else {
      reasons.push(`A neighborhood restaurant pick that breaks up your routine and lets you discover a spot right in your own area.`);
    }

    if (place.outdoor) reasons.push(`Bonus: tagged with outdoor seating!`);
    if (slot === 'early') reasons.push(`Tip: double-check live hours on Maps since it’s off-peak hours.`);

    return reasons.join(' ');
  }

  const DAILY_FOOD_KEY = 'atelier_daily_food_v1';

  function localDayNumber() {
    const now = new Date();
    return Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000);
  }

  function pickDailyCuratedIndex(slot) {
    const deck = CURATED_FOODS[slot] || CURATED_FOODS.lunch;
    const today = S.todayISO();
    const dayNum = localDayNumber();
    let rec = { day: '', prevKey: '', todayKey: '' };
    try { rec = JSON.parse(localStorage.getItem(DAILY_FOOD_KEY) || '{}') || {}; } catch {}
    const excludeKey = rec.day === today ? rec.prevKey : rec.todayKey;
    const idx = (T && T.pickBestInitialIndex)
      ? T.pickBestInitialIndex(deck, (c) => [c.tag, c.name], (c) => 'food:' + c.name, 'Food', (c) => `${c.name} ${c.why}`, dayNum + 37, excludeKey || null)
      : ((dayNum + 37) % deck.length);
    const chosen = deck[idx % deck.length];
    if (chosen && rec.day !== today) {
      try {
        localStorage.setItem(DAILY_FOOD_KEY, JSON.stringify({
          day: today,
          prevKey: rec.todayKey || '',
          todayKey: 'food:' + chosen.name
        }));
      } catch {}
    }
    return idx;
  }

  const foodState = {
    curatedIndex: pickDailyCuratedIndex(getMealSlot()),
    activeDay: S.todayISO(),
    loading: false,
    error: null,
    areaLabel: '',
    coords: null,
    places: [],
    selectedIdx: 0
  };

  function syncDailyFood() {
    const slot = getMealSlot();
    foodState.activeDay = S.todayISO();
    foodState.curatedIndex = pickDailyCuratedIndex(slot);
    if (foodState.places.length > 1) {
      foodState.selectedIdx = (localDayNumber() + 11) % foodState.places.length;
    }
  }

  async function fetchJSON(url, opts = {}, ms = 9000) {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), ms);
    try {
      const res = await fetch(url, Object.assign({ signal: ctrl.signal }, opts));
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } finally {
      clearTimeout(t);
    }
  }

  async function fetchNearbyPlaces(lat, lon, labelOverride = null) {
    foodState.loading = true;
    foodState.error = null;
    foodState.coords = { lat, lon };
    if (window.AtelierUI) window.AtelierUI.refreshCurrentView();

    try {
      // Query OpenStreetMap Overpass for restaurants, cafes, bakeries & street food within 2.5km
      const query = `[out:json][timeout:10];(node["amenity"~"restaurant|cafe|fast_food|bakery|food_court"]["name"](around:2500,${lat},${lon});way["amenity"~"restaurant|cafe|fast_food|bakery|food_court"]["name"](around:2500,${lat},${lon}););out center 35;`;
      const overpassUrl = `https://overpass-api.de/api/interpreter?data=${encodeURIComponent(query)}`;

      const [overpassRes, revRes] = await Promise.allSettled([
        fetchJSON(overpassUrl, {}, 10000),
        labelOverride
          ? Promise.resolve({ display: labelOverride })
          : fetchJSON(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&zoom=14`, {}, 6000)
      ]);

      if (labelOverride) {
        foodState.areaLabel = labelOverride;
      } else if (revRes.status === 'fulfilled' && revRes.value?.address) {
        const a = revRes.value.address;
        foodState.areaLabel = a.suburb || a.neighbourhood || a.city_district || a.city || a.town || 'Near You';
      } else {
        foodState.areaLabel = 'Near You';
      }

      if (overpassRes.status !== 'fulfilled' || !Array.isArray(overpassRes.value?.elements)) {
        throw new Error('Could not reach nearby map data right now.');
      }

      const seenNames = new Set();
      const parsed = overpassRes.value.elements
        .map((el) => {
          const pLat = el.lat ?? el.center?.lat;
          const pLon = el.lon ?? el.center?.lon;
          const tags = el.tags || {};
          if (!tags.name || pLat == null || pLon == null) return null;
          const key = tags.name.toLowerCase();
          if (seenNames.has(key)) return null;
          seenNames.add(key);

          const distance = haversineMeters(lat, lon, pLat, pLon);
          const addr = [tags['addr:street'], tags['addr:housenumber']].filter(Boolean).join(' ');
          const place = {
            name: tags.name,
            amenity: tags.amenity || 'restaurant',
            cuisine: tags.cuisine || '',
            openingHours: tags.opening_hours || '',
            outdoor: tags.outdoor_seating === 'yes',
            address: addr,
            lat: pLat,
            lon: pLon,
            distance
          };
          place.why = buildWhyForRealPlace(place);
          return place;
        })
        .filter(Boolean)
        .sort((a, b) => a.distance - b.distance)
        .slice(0, 18);

      if (!parsed.length) {
        foodState.error = `No mapped eateries found within 2.5 km of ${foodState.areaLabel}. Try a nearby city center or use the Google Maps button below!`;
        foodState.places = [];
      } else {
        foodState.places = parsed;
        foodState.selectedIdx = 0;
        S.mutate((s) => { s.savedFoodArea = foodState.areaLabel; });
        if (window.AtelierUI) window.AtelierUI.toast(`Found ${parsed.length} food spots near ${foodState.areaLabel}!`);
      }
    } catch (err) {
      foodState.error = 'Nearby map lookup took too long or was offline—showing your curated food pick & Google Maps shortcut instead.';
    } finally {
      foodState.loading = false;
      if (window.AtelierUI) window.AtelierUI.refreshCurrentView();
    }
  }

  async function locateByAreaName(areaText) {
    const q = (areaText || '').trim();
    if (!q) return;
    foodState.loading = true;
    foodState.error = null;
    if (window.AtelierUI) window.AtelierUI.refreshCurrentView();
    try {
      const geo = await fetchJSON(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(q)}`, {}, 7000);
      if (!Array.isArray(geo) || !geo.length) {
        foodState.loading = false;
        foodState.error = `Couldn't locate "${q}". Try a city or district name like "Surabaya", "Jakarta", or "Bandung".`;
        if (window.AtelierUI) window.AtelierUI.refreshCurrentView();
        return;
      }
      const best = geo[0];
      const shortName = (best.display_name || q).split(',').slice(0, 2).join(', ');
      await fetchNearbyPlaces(Number(best.lat), Number(best.lon), shortName);
    } catch {
      foodState.loading = false;
      foodState.error = 'Could not reach location search right now. Try the Google Maps link below!';
      if (window.AtelierUI) window.AtelierUI.refreshCurrentView();
    }
  }

  function locateByGPS() {
    if (!navigator.geolocation) {
      foodState.error = 'Your browser does not support GPS location—type your city or neighborhood instead!';
      if (window.AtelierUI) window.AtelierUI.refreshCurrentView();
      return;
    }
    foodState.loading = true;
    foodState.error = null;
    if (window.AtelierUI) window.AtelierUI.refreshCurrentView();
    navigator.geolocation.getCurrentPosition(
      (pos) => fetchNearbyPlaces(pos.coords.latitude, pos.coords.longitude),
      () => {
        foodState.loading = false;
        foodState.error = 'Location permission was declined or unavailable—just type your city or neighborhood in the box!';
        if (window.AtelierUI) window.AtelierUI.refreshCurrentView();
      },
      { enableHighAccuracy: false, timeout: 8000 }
    );
  }

  function renderFoodWidget(hostEl) {
    if (!hostEl) return;
    const st = S.getState();
    const slot = getMealSlot();
    const deck = CURATED_FOODS[slot] || CURATED_FOODS.lunch;
    const curated = deck[foodState.curatedIndex % deck.length];
    const hasReal = foodState.places.length > 0;
    const picked = hasReal ? foodState.places[foodState.selectedIdx % foodState.places.length] : null;

    const mapsUrl = picked
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${picked.name} ${foodState.areaLabel}`)}`
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(curated.query + (st.savedFoodArea ? ' ' + st.savedFoodArea : ''))}`;

    const otherNearbyHTML = hasReal ? `
      <div class="filter-bar" style="margin-top:4px;">
        <span class="text-muted" style="font-size:11.5px;font-weight:700;">Also nearby:</span>
        ${foodState.places.slice(0, 6).map((p, idx) => `
          <button type="button" class="filter-chip ${idx === foodState.selectedIdx ? 'active' : ''}" data-pick-place="${idx}">
            ${esc(p.name)} (${p.distance < 1000 ? p.distance + 'm' : (p.distance / 1000).toFixed(1) + 'km'})
          </button>
        `).join('')}
      </div>
    ` : '';

    hostEl.innerHTML = `
      <div class="item-card pick-food" style="margin-top:10px;">
        <span class="washi-tape tape-craft" aria-hidden="true"></span>
        <div class="item-top" style="align-items:center;flex-wrap:wrap;">
          <div style="display:flex;gap:7px;align-items:center;flex-wrap:wrap;">
            <span class="pill pill-craft">🍜 Food Near You</span>
            ${hasReal
              ? `<span class="pill pill-body">📍 ${esc(foodState.areaLabel)} · ${formatDist(picked.distance)}</span>`
              : `<span class="pill pill-wealth">${esc(curated.tag)}</span>`}
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button class="btn btn-xs" id="btn-food-gps" ${foodState.loading ? 'disabled' : ''}>
              ${foodState.loading ? 'Locating…' : '📍 Use My Location'}
            </button>
            <button class="btn btn-ghost btn-xs" id="btn-food-next">Next Pick ↻</button>
          </div>
        </div>

        <form id="form-food-area" class="inline-form" style="margin-top:2px;">
          <input class="input" name="area" value="${esc(foodState.areaLabel || st.savedFoodArea || '')}" placeholder="Or type your city / neighborhood (e.g. Surabaya, Jakarta, Bandung, Tokyo)..." style="flex:1;min-width:200px;padding:7px 12px;" />
          <button class="btn btn-sm" type="submit" ${foodState.loading ? 'disabled' : ''}>Find Spots</button>
        </form>

        ${foodState.error ? `<div class="text-muted" style="font-size:12.5px;color:var(--craft);">${esc(foodState.error)}</div>` : ''}

        ${hasReal ? `
          <div>
            <h3 class="item-title" style="font-size:18px;">${esc(picked.name)}</h3>
            <div class="text-muted" style="font-size:12.5px;">
              ${esc(picked.amenity.replace(/_/g, ' '))}
              ${picked.cuisine ? ` · ${esc(picked.cuisine.replace(/_/g, ' ').replace(/;/g, ', '))}` : ''}
              ${picked.address ? ` · ${esc(picked.address)}` : ''}
            </div>
          </div>
          <p class="item-note" style="color:var(--text);font-size:14px;"><strong>Why here?</strong> ${esc(picked.why)}</p>
          ${otherNearbyHTML}
        ` : `
          <div>
            <h3 class="item-title" style="font-size:18px;">${esc(curated.name)}</h3>
          </div>
          <p class="item-note" style="color:var(--text);font-size:14px;"><strong>Why right now?</strong> ${esc(curated.why)}</p>
        `}

        <div class="item-footer">
          <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;">
            <a class="ext-link-sm" href="${mapsUrl}" target="_blank" rel="noopener noreferrer">Open in Google Maps ↗</a>
            ${T ? T.renderStarsHTML({
              key: 'food:' + (hasReal ? picked.name : curated.name),
              kind: 'Food',
              title: hasReal ? picked.name : curated.name,
              tags: hasReal ? [picked.cuisine || picked.amenity, foodState.areaLabel] : [curated.tag, curated.name],
              url: mapsUrl
            }) : ''}
          </div>
          <div style="display:flex;gap:6px;">
            <button class="btn btn-xs heart-btn ${S.isScrapbooked('food:' + (hasReal ? picked.name : curated.name)) ? 'is-saved' : ''}" id="btn-heart-food">
              ${S.isScrapbooked('food:' + (hasReal ? picked.name : curated.name)) ? '♥ Saved' : '♡ Save'}
            </button>
            <button class="btn btn-xs" id="btn-discuss-food">💬 Discuss food</button>
          </div>
        </div>
      </div>
    `;

    if (T) T.bindStarBars(hostEl);

    hostEl.querySelector('#btn-food-gps').addEventListener('click', locateByGPS);
    hostEl.querySelector('#form-food-area').addEventListener('submit', (e) => {
      e.preventDefault();
      const area = new FormData(e.target).get('area');
      locateByAreaName(area);
    });
    hostEl.querySelector('#btn-food-next').addEventListener('click', () => {
      if (hasReal) {
        foodState.selectedIdx = T
          ? T.pickSmartNextIndex(foodState.places, foodState.selectedIdx, (p) => [p.cuisine || p.amenity], (p) => 'food:' + p.name, 'Food')
          : (foodState.selectedIdx + 1) % foodState.places.length;
      } else {
        foodState.curatedIndex = T
          ? T.pickSmartNextIndex(deck, foodState.curatedIndex, (c) => [c.tag, c.name], (c) => 'food:' + c.name, 'Food')
          : (foodState.curatedIndex + 1) % deck.length;
      }
      renderFoodWidget(hostEl);
    });
    hostEl.querySelectorAll('[data-pick-place]').forEach((b) => {
      b.addEventListener('click', () => {
        foodState.selectedIdx = Number(b.dataset.pickPlace);
        renderFoodWidget(hostEl);
      });
    });
    hostEl.querySelector('#btn-heart-food').addEventListener('click', () => {
      const title = hasReal ? picked.name : curated.name;
      const body = hasReal ? picked.why : curated.why;
      const sub = hasReal ? `${foodState.areaLabel} · ${formatDist(picked.distance)}` : curated.tag;
      const added = S.toggleScrapbook({ key: 'food:' + title, kind: 'Food Spot', title, subtitle: sub, body, url: mapsUrl });
      window.AtelierUI.toast(added ? 'Saved food spot to Scrapbook ♥' : 'Removed from Scrapbook');
    });

    hostEl.querySelector('#btn-discuss-food').addEventListener('click', () => {
      const topic = hasReal
        ? `Help me decide what to order at ${picked.name} (${picked.cuisine || picked.amenity}) or suggest similar comfort food vibes.`
        : `Let's talk about ${curated.name} and what makes a great comfort meal right now.`;
      if (window.AtelierBubble) window.AtelierBubble.openWithPrompt(topic);
    });
  }

  function getRandomFoodIdea() {
    const all = Object.values(CURATED_FOODS).flat();
    return all[Math.floor(Math.random() * all.length)];
  }

  window.AtelierFoodView = {
    renderFoodWidget,
    getRandomFoodIdea,
    syncDailyFood
  };
})();

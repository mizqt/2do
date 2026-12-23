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
      { name: 'Warm Chicken Congee (Bubur Ayam)', tag: 'Late Night / Early Morning', query: 'bubur ayam near me', why: 'Gentle on the stomach at quiet hours, deeply warming, and comforting without feeling overly heavy.' },
      { name: 'Rich Tonkotsu Ramen or Mie Kuah Telur', tag: 'Late Night Comfort', query: 'ramen or mie kuah near me', why: 'Savory hot broth + chewy noodles is the ultimate late-night reset—feels like a warm hug in a bowl.' },
      { name: 'Warm Martabak Manis or Martabak Telor', tag: 'Midnight Classic', query: 'martabak near me', why: 'Crispy edges, rich filling, and hot tea turn a quiet late-night session into a proper mini ritual.' },
      { name: 'Smoky Nasi Goreng Kampung / Kambing', tag: 'Wok Hei Late Night', query: 'nasi goreng near me', why: 'High-heat wok aroma, crispy shallots, and fried egg hit different past midnight.' },
      { name: 'Bakmi Ayam Jamur + Pangsit Rebus', tag: 'Cozy Noodle Bowl', query: 'bakmi ayam near me', why: 'Springy egg noodles with savory braised mushrooms and clear broth—simple, warm, never misses.' },
      { name: 'Toast / Roti Bakar Keju Cokelat & Teh Tarik', tag: 'Warkop Classic', query: 'roti bakar or warkop near me', why: 'Buttery grilled toast and frothy sweet tea are low-effort comfort when you just want something warm.' },
      { name: 'Soto Betawi or Soto Lamongan', tag: 'Spiced Hot Soup', query: 'soto betawi or soto lamongan near me', why: 'Fragrant lemongrass, lime, and rich broth wake up tired taste buds right away.' },
      { name: 'Mie Tek-Tek / Indomie Warkop Special', tag: 'Street-Food Ritual', query: 'warkop or mie tek tek near me', why: 'Instant nostalgia—savory, garlicky, slightly spicy, and ready in minutes.' },
      { name: 'Taiwanese Beef Noodle Soup', tag: 'Deep Broth', query: 'taiwanese beef noodle soup near me', why: 'Slow-braised beef, star anise broth, and tender noodles feel restorative at late hours.' },
      { name: 'Warm Croissant / Brioche & Hot Chocolate', tag: 'Quiet Night Bake', query: '24 hour bakery or cafe near me', why: 'Flaky warm pastry and rich cocoa make a calm, unhurried late-night pairing.' }
    ],
    morning: [
      { name: 'Specialty Pour-Over Coffee & Butter Croissant', tag: 'Morning Fuel', query: 'specialty coffee bakery near me', why: 'Crisp flaky pastry plus a bright cup of coffee wakes up your senses and gives you an excuse for a morning walk.' },
      { name: 'Savory Nasi Uduk + Ayam Goreng & Sambal Kacang', tag: 'Hearty Breakfast', query: 'nasi uduk near me', why: 'Coconut-steamed rice, crunchy toppings, and warm protein keep your energy steady all morning.' },
      { name: 'Kaya Toast, Soft-Boiled Eggs & Kopi O', tag: 'Kopitiam Classic', query: 'kopitiam kaya toast near me', why: 'Sweet pandan kaya, crispy toast, runny eggs with soy sauce & pepper—timeless morning balance.' },
      { name: 'Lontong Sayur / Ketupat Sayur Padang', tag: 'Spiced Morning', query: 'lontong sayur near me', why: 'Creamy spiced curry over tender rice cakes with crisp kerupuk hits the comfort spot immediately.' },
      { name: 'Avocado Sourdough Toast & Poached Eggs', tag: 'Fresh & Bright', query: 'brunch cafe sourdough near me', why: 'Clean fats, crusty sourdough crunch, and bright lemon keep you light and focused.' },
      { name: 'Nasi Kuning Komplit (Orek Tempe & Perkedel)', tag: 'Nusantara Breakfast', query: 'nasi kuning near me', why: 'Turmeric-fragrant rice with sweet-savory tempe and crispy potato fritter feels festive even on a weekday.' },
      { name: 'Fresh Bagel with Cream Cheese & Iced Americano', tag: 'Quick Morning Run', query: 'bagel coffee shop near me', why: 'Chewy toasted crust + crisp iced coffee—zero fuss and easy to eat while planning the day.' },
      { name: 'Warm Steamed Bakpao / Dim Sum & Soy Milk', tag: 'Light & Soft', query: 'bakpao or morning dim sum near me', why: 'Fluffy steamed buns with warm soy milk are gentle, satisfying, and never heavy.' },
      { name: 'Shakshuka (Spiced Baked Eggs) & Crusty Bread', tag: 'Weekend Brunch', query: 'shakshuka brunch cafe near me', why: 'Rich roasted tomato-pepper sauce scooped up with warm toasted bread feels like a mini holiday.' },
      { name: 'Pisang Goreng Crispy & Kopi Tubruk', tag: 'Local Classic', query: 'pisang goreng kopi near me', why: 'Caramelized crispy banana alongside bold black coffee—simple Indonesian morning perfection.' }
    ],
    lunch: [
      { name: 'Crispy Chicken Katsu Curry', tag: 'Satisfying Lunch', query: 'japanese curry katsu near me', why: 'Golden panko crunch drenched in rich Japanese curry snaps you right out of midday autopilot.' },
      { name: 'Nasi Padang (Rendang & Sambal Ijo)', tag: 'Flavor Bomb', query: 'nasi padang near me', why: 'Layered spices, tender slow-cooked rendang, and vibrant green chili sauce—unbeatable midday reward.' },
      { name: 'Fresh Vietnamese Pho Bo', tag: 'Bright & Aromatic', query: 'vietnamese pho near me', why: 'Clear spiced beef broth, fresh basil, and lime feel deeply filling with zero afternoon food coma.' },
      { name: 'Wood-Fired Sourdough Pizza', tag: 'Fun Midday Pick', query: 'sourdough pizza near me', why: 'Blistered leopard-spotted crust and tangy tomato sauce turn lunch into a proper break.' },
      { name: 'Rawon Daging + Telur Asin & Tauge', tag: 'East Java Classic', query: 'rawon near me', why: 'Deep nutty kluwek broth paired with salted egg and fresh bean sprouts is bold, earthy, and unforgettable.' },
      { name: 'Hainanese Chicken Rice (Nasi Hainam)', tag: 'Clean & Fragrant', query: 'hainanese chicken rice near me', why: 'Silky poached or roasted chicken over ginger-scented rice with bright chili-garlic sauce.' },
      { name: 'Korean Bibimbap or Beef Bulgogi Bowl', tag: 'Balanced Bowl', query: 'korean bibimbap near me', why: 'Crispy-bottom rice, seasoned veggies, gochujang kick, and runny egg cover every texture at once.' },
      { name: 'Ayam Geprek / Ayam Bakar Madu + Lalapan', tag: 'Spicy & Smoky', query: 'ayam geprek or ayam bakar near me', why: 'Fresh smashed garlic chili or smoky honey-glazed chicken wakes up a sleepy afternoon.' },
      { name: 'Thai Pad Kra Pao (Basil Minced Meat & Crispy Egg)', tag: 'Fast & Punchy', query: 'thai food pad kra pao near me', why: 'Fiery holy basil, garlicky soy glaze, and lacy-edged fried egg over jasmine rice.' },
      { name: 'Juicy Smash Burger & Seasoned Fries', tag: 'Crispy Comfort', query: 'smash burger near me', why: 'Lacy caramelized beef edges, melted cheese, and pickles hit pure nostalgic satisfaction.' },
      { name: 'Gado-Gado / Pecel Madiun + Rempeyek', tag: 'Fresh & Nutty', query: 'gado gado or pecel near me', why: 'Blanched veggies drenched in freshly ground spiced peanut sauce with crunchy peanut crackers.' },
      { name: 'Salmon Poke Bowl or Chirashi Don', tag: 'Light & Fresh', query: 'poke bowl or sushi donburi near me', why: 'Fresh fish, sesame, avocado, and seasoned rice keep your brain sharp for the rest of the day.' }
    ],
    afternoon: [
      { name: 'Iced Matcha Latte or Espresso Tonic + Banana Bread', tag: 'Afternoon Boost', query: 'matcha coffee cafe near me', why: 'A calm caffeine lift without the jitters, paired with a cozy café seat for reading or sketching.' },
      { name: 'Crispy Gyoza / Dim Sum & Hot Jasmine Tea', tag: 'Savory Snack', query: 'dim sum or gyoza near me', why: 'Bite-sized, hot, and crisp—just enough savory crunch to bridge the gap to dinner.' },
      { name: 'Es Kopi Susu Gula Aren & Warm Cinnamon Roll', tag: 'Jakarta Café Vibe', query: 'kopi susu gula aren bakery near me', why: 'Caramelized palm-sugar iced coffee + spiced sweet roll is peak afternoon energy.' },
      { name: 'Siomay Bandung or Crispy Batagor', tag: 'Street-Food Snack', query: 'siomay batagor near me', why: 'Steamed or crisp fish dumplings with thick peanut sauce and a squeeze of jeruk limau.' },
      { name: 'Basque Burnt Cheesecake & Cold Brew', tag: 'Sweet Pause', query: 'burnt cheesecake cafe near me', why: 'Caramelized bitter-sweet top, creamy center, and crisp cold brew feel like a mini reward.' },
      { name: 'Pempek Palembang with Cuko Pedas', tag: 'Tangy & Crispy', query: 'pempek palembang near me', why: 'Crispy golden fishcake swimming in sweet-sour-spicy dark tamarind cuko wakes up your palate.' },
      { name: 'Crispy Vietnamese Banh Mi', tag: 'Crunchy Bite', query: 'banh mi near me', why: 'Airy shattering baguette packed with pickled carrots, herbs, and savory filling.' },
      { name: 'Japanese Fruit Sando or Matcha Tiramisu', tag: 'Light Dessert', query: 'japanese cafe dessert near me', why: 'Cloud-soft cream and bright fruit feel refreshing rather than cloying.' },
      { name: 'Hot Takoyaki or Street Okonomiyaki', tag: 'Savory Street Bite', query: 'takoyaki japanese snack near me', why: 'Crispy-soft batter, savory sauce, bonito flakes—fun, hot, and super shareable.' },
      { name: 'Artisanal Gelato or Iced Es Cendol Dawet', tag: 'Cool Down', query: 'gelato or es cendol near me', why: 'Instant tropical heat relief with rich pandan coconut or roasted pistachio notes.' }
    ],
    evening: [
      { name: 'Charcoal-Grilled Satay (Sate Ayam / Yakitori)', tag: 'Dinner Favorite', query: 'sate or yakitori grill near me', why: 'Smoky charcoal aroma and rich dipping sauce instantly mark the end of the workday.' },
      { name: 'Creamy Handmade Pasta (Carbonara / Cacio e Pepe)', tag: 'Cozy Dinner', query: 'handmade pasta italian near me', why: 'Silky sauce, cracked black pepper, and al dente pasta invite you to slow down and savor dinner.' },
      { name: 'Korean BBQ or Bubbling Shabu-Shabu Hotpot', tag: 'Social / Big Dinner', query: 'korean bbq or hotpot near me', why: 'Sizzling grill or steaming broth with endless sides turns dinner into an event.' },
      { name: 'Crispy Bebek Goreng Madura or Ayam Penyet', tag: 'Bold Flavor Night', query: 'bebek goreng madura or ayam penyet near me', why: 'Shatteringly crisp spiced duck with rich black bumbu and fiery sambal.' },
      { name: 'Spicy Sichuan Dan Dan Noodles or Mala Xiang Guo', tag: 'Numby & Bold', query: 'dan dan noodles or mala near me', why: 'Fragrant chili oil, toasted sesame, and Sichuan peppercorn tingle make every bite electric.' },
      { name: 'Sate Taichan + Lontong & Extra Sambal', tag: 'Night Hangout', query: 'sate taichan near me', why: 'Juicy lime-zested grilled chicken skewers with punchy fresh chili—light, smoky, addictive.' },
      { name: 'Iga Bakar (Grilled Ribs) or Sop Buntut', tag: 'Rich Comfort', query: 'sop buntut or iga bakar near me', why: 'Fall-off-the-bone slow-simmered beef with sweet soy glaze or spiced nutmeg broth.' },
      { name: 'Nasi Campur Bali (Sate Lilit & Sambal Matah)', tag: 'Island Flavors', query: 'nasi campur bali near me', why: 'Lemongrass-skewered satay and raw shallot-chili sambal matah bring bright aromatic heat.' },
      { name: 'Grilled Seafood (Ikan Bakar Jimbaran & Cumi)', tag: 'Smoky Feast', query: 'seafood bakar near me', why: 'Sweet-spiced char over fresh fish, calamari, and kangkung cah bawang putih.' },
      { name: 'Butter Chicken & Warm Garlic Naan', tag: 'Spiced & Lush', query: 'indian restaurant butter chicken near me', why: 'Velvety spiced tomato curry scooped up with blistered garlicky naan—pure cozy indulgence.' },
      { name: 'Birria Tacos with Hot Consommé Dip', tag: 'Fun Dinner', query: 'birria tacos mexican near me', why: 'Crispy griddled beef tacos dunked into rich spiced broth—messy in the best possible way.' },
      { name: 'Gyudon / Katsudon & Miso Soup (Izakaya Style)', tag: 'Quick Cozy Bowl', query: 'gyudon or izakaya japanese near me', why: 'Sweet-savory simmered beef or crisp pork/chicken cutlet over hot rice—effortless weeknight winner.' }
    ]
  };

  const ALL_CURATED_FOODS = Object.values(CURATED_FOODS).flat();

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

  function getCuratedDeck(mode, slot) {
    return mode === 'all' ? ALL_CURATED_FOODS : (CURATED_FOODS[slot] || CURATED_FOODS.lunch);
  }

  function pickDailyCuratedIndex(slot, mode = 'slot') {
    const deck = getCuratedDeck(mode, slot);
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
    foodMode: S.getNavPref ? S.getNavPref('foodMode', 'slot') : 'slot', // 'slot' | 'all'
    curatedIndex: pickDailyCuratedIndex(getMealSlot(), S.getNavPref ? S.getNavPref('foodMode', 'slot') : 'slot'),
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
    foodState.curatedIndex = pickDailyCuratedIndex(slot, foodState.foodMode);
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
        .slice(0, 35);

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
    const slotLabels = { early: 'Late Night', morning: 'Morning', lunch: 'Lunch', afternoon: 'Afternoon', evening: 'Dinner' };
    const deck = getCuratedDeck(foodState.foodMode, slot);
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
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
            ${!hasReal ? `
              <button type="button" class="filter-chip ${foodState.foodMode === 'slot' ? 'active' : ''}" data-food-mode="slot" style="padding:2px 8px;font-size:11px;">${slotLabels[slot] || 'Now'} (${(CURATED_FOODS[slot] || []).length})</button>
              <button type="button" class="filter-chip ${foodState.foodMode === 'all' ? 'active' : ''}" data-food-mode="all" style="padding:2px 8px;font-size:11px;">All (${ALL_CURATED_FOODS.length})</button>
            ` : ''}
            <button class="btn btn-xs" id="btn-food-gps" ${foodState.loading ? 'disabled' : ''}>
              ${foodState.loading ? 'Locating…' : '📍 Use My Location'}
            </button>
            <button class="btn btn-ghost btn-xs" id="btn-food-next" title="Next food pick (${hasReal ? foodState.places.length : deck.length} in deck)">Next Pick ↻</button>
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
    hostEl.querySelectorAll('[data-food-mode]').forEach((b) => {
      b.addEventListener('click', () => {
        const nextMode = b.dataset.foodMode;
        if (nextMode === foodState.foodMode) return;
        foodState.foodMode = nextMode;
        S.saveNavPref?.('foodMode', nextMode);
        foodState.curatedIndex = pickDailyCuratedIndex(slot, nextMode);
        renderFoodWidget(hostEl);
      });
    });

    hostEl.querySelector('#btn-food-next').addEventListener('click', () => {
      if (hasReal) {
        foodState.selectedIdx = T
          ? T.pickSmartNextIndex(foodState.places, foodState.selectedIdx, (p) => [p.cuisine || p.amenity], (p) => 'food:' + p.name, 'Food', (p) => `${p.name} ${p.why}`, 'Food:nearby')
          : (foodState.selectedIdx + 1) % foodState.places.length;
      } else {
        foodState.curatedIndex = T
          ? T.pickSmartNextIndex(deck, foodState.curatedIndex, (c) => [c.tag, c.name], (c) => 'food:' + c.name, 'Food', (c) => `${c.name} ${c.why}`, 'Food:' + foodState.foodMode + ':' + slot)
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
    getAllFoods: () => ALL_CURATED_FOODS,
    syncDailyFood
  };
})();

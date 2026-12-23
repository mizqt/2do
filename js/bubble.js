/* =========================================================
   My Atelier — Deep Discussion Bubble (v4 — Zero Dead-End Walls)
   Automatic 3-Tier Engine:
   1. Optional Free Cloud AI Key in ⚙️ (Gemini 3.8 Flash · Groq Llama 3.3 · OpenRouter Free)
   2. Zero-Key Chrome Built-in On-Device AI (`window.LanguageModel`) when available
   3. Smart Built-In Q&A & Discussion Engine:
      - Accent-free + stem-aware full-article Wikipedia Q&A ("why is the sky blue",
        "why do people procrastinate", "deja vu", "ending of Whiplash", "offside")
      - Decision Helper ("Should I X or Y?" / "Mending X atau Y?")
      - Live In-App Recommender (searches all 80 music, 46 movies/series, 54 foods!)
      - Multi-turn continuations (Brainstorm, Food, TTRPG Co-GM, Comparisons, ELI5, Lanjut)
      - Thoughtful multi-angle discussion on subjective/open-ended questions (zero error walls!)
   ========================================================= */

(function () {
  const S = window.AtelierStore;
  const esc = S.escapeHTML;

  const STARTER_PROMPTS = [
    'What happened at the ending of Whiplash?',
    'Why do people procrastinate?',
    'Should I learn guitar or piano?',
    'Rekomendasi film sci-fi atau misteri dong'
  ];

  const AI_PROVIDERS = {
    gemini: {
      label: 'Google Gemini (Free Key)',
      keyUrl: 'https://aistudio.google.com/apikey',
      placeholder: 'AIza...',
      models: ['gemini-3.8-flash', 'gemini-3.7-flash', 'gemini-3.6-flash', 'gemini-2.5-flash']
    },
    groq: {
      label: 'Groq (Free & Instant Llama 3.3)',
      keyUrl: 'https://console.groq.com/keys',
      placeholder: 'gsk_...',
      models: ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant', 'qwen-qwq-32b']
    },
    openrouter: {
      label: 'OpenRouter (Free Models)',
      keyUrl: 'https://openrouter.ai/keys',
      placeholder: 'sk-or-...',
      models: ['meta-llama/llama-3.3-70b-instruct:free', 'google/gemma-3-27b-it:free', 'deepseek/deepseek-r1:free']
    }
  };

  const ui = {
    open: false,
    expanded: false,
    showSettings: false,
    sending: false,
    replyLang: 'auto', // 'auto' | 'en' | 'id'
    articleCache: {},  // "host::title" -> parsed full article
    localAiReady: false,
    localAiSession: null
  };

  // Silently detect Chrome's built-in zero-key on-device AI (`window.LanguageModel`)
  (async function detectBuiltInBrowserAI() {
    try {
      if (typeof window.LanguageModel?.availability === 'function') {
        const avail = await window.LanguageModel.availability();
        if (avail === 'available' || avail === 'readily') {
          ui.localAiReady = true;
        }
      }
    } catch {}
  })();

  function normalizeText(str) {
    return String(str || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
  }

  function isIndonesianText(str) {
    if (ui.replyLang === 'id') return true;
    if (ui.replyLang === 'en') return false;
    const low = ` ${normalizeText(str)} `;
    const idWords = /\b(apa|siapa|kenapa|mengapa|bagaimana|gimana|jelasin|jelaskan|bahas|cerita|ceritain|sejarah|berita|dong|yuk|tolong|kasih|bikin|rekomendasi|makanan|yang|dan|atau|dengan|untuk|dari|tentang|menurutmu|menurutku|aku|saya|kamu|bisa|tidak|gak|nggak|ga|banget|hari ini|halo|hai|makasih|terima kasih|terus|lanjut|lagi|simpel|sederhana|singkat|pemeran|sutradara|alur|beda|bedanya|bandingkan|pengen|pedas|hangat|berkuah|misteri|tokoh|karakter|akhir|menang|mending|bagusan|cara|biar|bosen|bosan|bingung|lagu|film)\b/i;
    return idWords.test(low);
  }

  function defaultMeta() {
    return {
      lastTopicTitle: null,
      lastWikiHost: 'en.wikipedia.org',
      lastSummaryUrl: null,
      shownSections: [],
      shownParas: [],
      contextKind: null, // 'wiki' | 'article' | 'sports' | 'food' | 'brainstorm' | 'ttrpg' | 'decision' | 'recs' | 'open'
      contextData: null
    };
  }

  function getBubbleState() {
    const st = S.getState();
    if (!st.discussion) {
      st.discussion = {
        messages: [
          {
            role: 'assistant',
            text: 'Hey! Ask me anything — a movie, history event, everyday why/how question, decision ("A or B"), recommendation, news story, or creative idea. Works in English & Bahasa Indonesia!',
            followups: STARTER_PROMPTS
          }
        ],
        provider: 'gemini',
        apiKey: '',
        model: 'gemini-3.8-flash',
        meta: defaultMeta()
      };
    }
    if (!st.discussion.provider || !AI_PROVIDERS[st.discussion.provider]) st.discussion.provider = 'gemini';
    if (!st.discussion.meta) st.discussion.meta = defaultMeta();
    if (!Array.isArray(st.discussion.meta.shownSections)) st.discussion.meta.shownSections = [];
    if (!Array.isArray(st.discussion.meta.shownParas)) st.discussion.meta.shownParas = [];
    const validModels = AI_PROVIDERS[st.discussion.provider].models;
    if (!st.discussion.model || !validModels.includes(st.discussion.model)) {
      st.discussion.model = validModels[0];
    }
    return st.discussion;
  }

  function updateMeta(patch) {
    const disc = getBubbleState();
    Object.assign(disc.meta, patch);
  }

  async function fetchJSON(url, opts = {}, ms = 12000) {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), ms);
    try {
      const res = await fetch(url, Object.assign({ signal: ctrl.signal }, opts));
      if (!res.ok) {
        const errBody = await res.text().catch(() => '');
        throw new Error(`HTTP ${res.status}: ${errBody.slice(0, 120)}`);
      }
      return await res.json();
    } finally {
      clearTimeout(t);
    }
  }

  function stripHTML(html) {
    const doc = new DOMParser().parseFromString(html || '', 'text/html');
    return (doc.body.textContent || '').replace(/\s+/g, ' ').trim();
  }

  function splitIntoSentences(text) {
    return String(text || '')
      .replace(/\s+/g, ' ')
      .trim()
      .split(/(?<=[.!?])\s+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 18);
  }

  function buildSystemInstruction() {
    const tasteCtx = window.AtelierTaste ? window.AtelierTaste.getTasteSummaryText() : '';
    const langHint = ui.replyLang === 'id'
      ? 'Reply in natural, warm, conversational Bahasa Indonesia.'
      : ui.replyLang === 'en'
      ? 'Reply in natural, warm English.'
      : 'Match whichever language the user writes in (natural conversational Bahasa Indonesia if they write in Indonesian; warm English if they write in English).';
    return `You are a sharp, warm, direct discussion partner inside My Atelier. ${langHint} Always answer the user's exact question directly first, keep continuity with earlier turns in the conversation, unpack clear angles without fluff, and end with 1 engaging follow-up question.`
      + (tasteCtx ? `\n\nUser's Taste Profile:\n${tasteCtx}` : '');
  }

  /* -------------------------------------------------------
     TIER 1: Optional Cloud AI (Gemini / Groq / OpenRouter)
     ------------------------------------------------------- */
  async function askCloudAI(messages, provider, apiKey, model) {
    const sysText = buildSystemInstruction();
    const history = messages.filter((m) => m.role === 'user' || m.role === 'assistant').slice(-16);
    const useID = isIndonesianText(history[history.length - 1]?.text || '');

    if (provider === 'groq' || provider === 'openrouter') {
      const endpoint = provider === 'groq'
        ? 'https://api.groq.com/openai/v1/chat/completions'
        : 'https://openrouter.ai/api/v1/chat/completions';
      const headers = {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey.trim()}`
      };
      if (provider === 'openrouter') headers['X-Title'] = 'My Atelier';
      const payload = {
        model: (model || AI_PROVIDERS[provider].models[0]).trim(),
        messages: [
          { role: 'system', content: sysText },
          ...history.map((m) => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: m.rawPrompt || m.text }))
        ]
      };
      const data = await fetchJSON(endpoint, { method: 'POST', headers, body: JSON.stringify(payload) }, 22000);
      const text = data?.choices?.[0]?.message?.content?.trim() || 'Empty reply—try asking again!';
      return {
        text,
        followups: useID
          ? ['Jelasin lebih dalam bagian paling pentingnya', 'Kasih sudut pandang berbeda', 'Jelasin lebih singkat & simpel']
          : ['Go deeper on the key point', 'Play devil’s advocate on this', 'Explain that more simply']
      };
    }

    // Default: Google Gemini API (`gemini-3.8-flash` with fallback to `gemini-2.5-flash`)
    const chosenModel = (model || 'gemini-3.8-flash').trim();
    const callGemini = async (mName) => {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(mName)}:generateContent?key=${encodeURIComponent(apiKey.trim())}`;
      const contents = history.map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.rawPrompt || m.text }]
      }));
      return fetchJSON(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ systemInstruction: { parts: [{ text: sysText }] }, contents })
      }, 22000);
    };

    let data;
    try {
      data = await callGemini(chosenModel);
    } catch (err) {
      if (chosenModel !== 'gemini-2.5-flash' && /404|not found|deprecated|invalid/i.test(String(err.message || ''))) {
        data = await callGemini('gemini-2.5-flash');
      } else {
        throw err;
      }
    }
    const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text).join('\n') || 'Empty reply—try asking again!';
    return {
      text,
      followups: useID
        ? ['Jelasin lebih dalam bagian paling pentingnya', 'Kasih sudut pandang berbeda', 'Jelasin lebih singkat & simpel']
        : ['Go deeper on the key point', 'Play devil’s advocate on this', 'Explain that more simply']
    };
  }

  /* -------------------------------------------------------
     TIER 2: Zero-Key Chrome Built-In Local AI (`window.LanguageModel`)
     ------------------------------------------------------- */
  async function tryLocalBrowserAI(messages) {
    if (!ui.localAiReady || typeof window.LanguageModel?.create !== 'function') return null;
    try {
      const recent = messages.filter((m) => m.role === 'user' || m.role === 'assistant').slice(-8);
      if (!ui.localAiSession) {
        ui.localAiSession = await window.LanguageModel.create({
          initialPrompts: [{ role: 'system', content: buildSystemInstruction() }]
        });
      }
      const lastUser = recent[recent.length - 1];
      const replyText = await ui.localAiSession.prompt(lastUser.rawPrompt || lastUser.text);
      if (!replyText || !replyText.trim()) return null;
      const useID = isIndonesianText(lastUser.text);
      return {
        text: replyText.trim(),
        followups: useID
          ? ['Jelasin lebih dalam', 'Kasih sudut pandang berbeda', 'Jelasin lebih singkat & simpel']
          : ['Go deeper on this', 'Play devil’s advocate', 'Explain that more simply']
      };
    } catch {
      ui.localAiSession = null;
      return null;
    }
  }

  /* -------------------------------------------------------
     TIER 3: Smart Built-In Q&A, Recommender, Decision & Discussion Engine
     ------------------------------------------------------- */
  const STOPWORDS = new Set([
    'a','an','the','is','are','was','were','be','been','being','do','does','did','have','has','had',
    'can','could','should','would','will','shall','may','might','must','to','of','in','on','at','for',
    'from','by','with','about','into','through','during','before','after','above','below','between',
    'and','or','but','if','then','so','than','that','this','these','those','it','its','they','them',
    'their','we','us','our','you','your','i','me','my','he','she','him','her','his','who','what',
    'where','when','why','how','which','tell','explain','discuss','talk','give','show','make','help',
    'let','lets','please','really','very','just','more','some','any','all','also','too','much','many',
    'good','great','best','think','opinion','mean','means','actually','basically','pretty','kind','sort',
    'tbh','imo','lol','hmm','yeah','yes','no','nah','okay','ok','sure','right','well','like','want',
    'need','know','see','look','find','get','take','go','come','say','said','ask','question','answer',
    'news','story','article','summary','context','matters','angles','perspectives','plain','language',
    'crisp','bullet','tldr','break','down','key','background','work','works','working','happen','happened',
    'people','person','someone','things','thing','way','ways','feel','feels','keep','keeps','stay','stop',
    'apa','siapa','kenapa','mengapa','bagaimana','gimana','kapan','dimana','mana','yang','dan','atau',
    'tapi','tetapi','karena','kalau','jika','bila','dengan','untuk','buat','dari','ke','di','pada',
    'tentang','soal','mengenai','bahas','jelasin','jelaskan','cerita','ceritain','ceritakan','kasih',
    'tolong','coba','dong','sih','nih','deh','kan','ya','yah','yuk','kok','lah','pun','nya','aku',
    'saya','gue','gw','kamu','lo','lu','dia','kita','kami','mereka','ini','itu','tersebut','ada',
    'tidak','gak','nggak','ga','bukan','bisa','boleh','mau','ingin','perlu','harus','sudah','udah',
    'lagi','masih','baru','banget','sekali','sangat','lebih','paling','juga','sama','cuma','hanya',
    'terus','lalu','kemudian','jadi','menurut','menurutmu','menurutku','kira','sekarang','hari','berita',
    'lanjut','lanjutin','teruskan','selanjutnya','orang','berwarna','warna','cara','biar','supaya','agar',
    'gampang','mudah','susah','sulit','cepat','lambat','sering','kadang','selalu','bosen','bosan','bingung'
  ]);

  const QA_SYNONYMS = [
    [/\b(ending|end|finale|akhir|tamat|closing|last scene)\b/i, ['final', 'ending', 'concludes', 'climax', 'last', 'festival', 'returns', 'finally']],
    [/\b(director|directed|sutradara|creator|created|pencipta|pembuat)\b/i, ['directed', 'director', 'written', 'created', 'filmmaker', 'founded', 'creator']],
    [/\b(cast|actor|actress|played|starring|stars|pemeran|aktor|aktris|main)\b/i, ['starring', 'stars', 'played', 'cast', 'portrayed', 'character']],
    [/\b(oscar|oscars|award|awards|won|win|menang|piala|penghargaan|juara)\b/i, ['won', 'award', 'awards', 'academy', 'oscar', 'nominated', 'champion', 'prize']],
    [/\b(why|cause|caused|reason|kenapa|mengapa|penyebab|alasan|jatuh|runtuh|collapse|fall)\b/i, ['because', 'caused', 'cause', 'due to', 'led to', 'result', 'collapse', 'decline', 'reason', 'scattering']],
    [/\b(when|year|date|kapan|tahun|berdiri|founded|released|rilis)\b/i, ['founded', 'released', 'established', 'began', 'century', 'born', 'premiered']],
    [/\b(how|works|rule|rules|cara|aturan|taktik|tactics|strategy|strategi)\b/i, ['rules', 'tactics', 'strategy', 'method', 'system', 'formation', 'played', 'offside', 'mechanism', 'effect']],
    [/\b(theme|themes|meaning|symbol|tema|makna|pesan|filosofi)\b/i, ['theme', 'themes', 'explores', 'symbol', 'meaning', 'obsession', 'critique', 'message']],
    [/\b(procrastinat|tunda|menunda|males|malas)\b/i, ['procrastination', 'anxiety', 'avoidance', 'emotion', 'regulation', 'task', 'delay']],
    [/\b(sky|langit|blue|biru)\b/i, ['rayleigh', 'scattering', 'wavelength', 'atmosphere', 'sunlight', 'blue']]
  ];

  function tokenizeKeywords(str) {
    return normalizeText(str)
      .replace(/['’]s\b/g, '')
      .replace(/[^a-z0-9\s-]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 2 && !STOPWORDS.has(w));
  }

  function tokenMatchesText(tk, textNorm) {
    if (textNorm.includes(tk)) return true;
    // Stem match for longer words (e.g. "procrastinate" <-> "procrastination", "photographs" <-> "photography")
    if (tk.length >= 6 && textNorm.includes(tk.slice(0, Math.min(8, tk.length - 2)))) return true;
    return false;
  }

  function expandQuestionTokens(rawQ) {
    const base = tokenizeKeywords(rawQ);
    const expanded = new Set(base);
    QA_SYNONYMS.forEach(([rx, syns]) => {
      if (rx.test(rawQ)) syns.forEach((s) => expanded.add(s));
    });
    return { base, expanded: Array.from(expanded) };
  }

  function extractCoreTopic(userMsg) {
    const quoted = userMsg.match(/[“"]([^”"]{3,120})[”"]/);
    if (quoted && quoted[1]) return quoted[1].trim();
    return String(userMsg || '')
      .replace(/^(let['’]?s\s+discuss|discuss|tell me about|tell me more about|explain|what is|what are|what was|what were|what happened to|what happened in|what causes|who is|who was|who directed|who wrote|who won|who founded|who played|when did|when was|where is|where was|why did|why was|why do|why is|why are|how does|how did|how do|how to|what do you think about|can we talk about|unpack|analyze|deep dive into|help me understand|give me a clear,?\s*practical guide and breakdown for:?|teach me|break down|bahas|jelasin|jelaskan|ceritain|ceritakan|apa itu|apa penyebab|apa arti|siapa itu|siapa sutradara|siapa pemeran|siapa pemenang|kapan|dimana|kenapa|mengapa|tolong bahas|tolong jelasin|gimana cara kerja|bagaimana cara kerja|gimana|bagaimana)\s+/i, '')
      .replace(/\b(the\s+)?(themes?|symbolism|ending|plot|meaning|history|story|cast|director|origin|causes?|legacy|impact|rules?|tactics?|strategy)(\s*(?:&|and)\s*(?:themes?|ending|plot|meaning|history|cast|craft|symbolism|rules?|tactics?))*\s+of\b/gi, '')
      .replace(/\b(work in|works in|working in|happen|happened|founded|released|created|invented|fall|fell|collapse|collapsed|win|won|like a fun friend.*|break down.*|explain the.*|dong|ya|sih|nih|tentang|secara lengkap|dari berbagai sudut pandang)\b/gi, ' ')
      .replace(/[?!."“”'&]/g, ' ')
      .replace(/^(the|of|about|on|in|for|a|an|di|ke|dari|soal|tentang)\s+/i, '')
      .replace(/\s{2,}/g, ' ')
      .trim();
  }

  function scoreWikiHit(hit, rawQuery, queryTokens, intentText = '', rankIdx = 0) {
    if (!hit || !hit.title) return 0;
    const titleNorm = normalizeText(hit.title);
    const snipNorm = normalizeText(stripHTML(hit.snippet || ''));
    const qNorm = normalizeText(rawQuery).trim();
    const intentLow = normalizeText(intentText);

    if (/\(disambiguation\)/i.test(titleNorm) || /may refer to:|topics referred to by the same term/i.test(snipNorm)) {
      return -50;
    }

    let score = 0;
    if (titleNorm === qNorm) score = 96;
    else if (qNorm.length >= 4 && (titleNorm.includes(qNorm) || qNorm.includes(titleNorm))) score = 82;
    else if (queryTokens.length) {
      let titleHits = 0;
      let snipHits = 0;
      queryTokens.forEach((tk) => {
        if (tokenMatchesText(tk, titleNorm)) titleHits += 1;
        else if (tokenMatchesText(tk, snipNorm)) snipHits += 1;
      });
      const titleRatio = titleHits / queryTokens.length;
      const bothRatio = (titleHits + snipHits) / queryTokens.length;
      // Support both direct title hits AND strong Q&A snippet matches (e.g. "why is the sky blue" -> Diffuse sky radiation!)
      score = Math.round(Math.max(
        titleRatio * 68 + bothRatio * 32,
        bothRatio * 74 + (rankIdx === 0 ? 10 : 0)
      ));
    }

    const wantsFilm = /\b(film|movie|ending|plot|themes|director|cast|scene|cinema|series|show|anime|sutradara|pemeran|alur|oscar|fletcher)\b/i.test(intentLow);
    const wantsMusic = /\b(album|song|single|soundtrack|ost|track|band|singer|lagu|musik)\b/i.test(intentLow);
    const wantsSport = /\b(football|soccer|club|fc|league|champions|nba|basketball|ufc|mma|fighter|f1|formula|matchup|tactics|offside|team)\b/i.test(intentLow);

    if (wantsFilm) {
      if (/\(.*film.*\)|\(.*series.*\)|\(.*anime.*\)/i.test(titleNorm) || /\b(directed by|is a \d{4}.*film|television series)\b/i.test(snipNorm)) score += 22;
      if (/\(soundtrack\)|\(song\)|\(album\)|\(medicine\)|\(injury\)/i.test(titleNorm) || /neck injury|soundtrack album/i.test(snipNorm)) score -= 24;
    } else if (wantsMusic) {
      if (/\(.*album.*\)|\(.*song.*\)|\(soundtrack\)|\(band\)/i.test(titleNorm)) score += 18;
    } else if (wantsSport) {
      if (/\b(f\.?c\.?|c\.?f\.?|a\.?f\.?c\.?|football|soccer|basketball|nba|mixed martial artist|racing driver|association football)\b/i.test(`${titleNorm} ${snipNorm}`)) score += 24;
      if (/\b(comune|municipality|province|river|city in|town in)\b/i.test(snipNorm)) score -= 35;
    }

    // Avoid matching a random studio/company/song/movie when the user asked a science/psychology "why/how/what causes" question!
    if (/^(why|how|what causes|kenapa|mengapa|apa penyebab)\b/i.test(intentLow) && !wantsFilm && !wantsMusic && !wantsSport) {
      if (/\b(studios?|records|entertainment|company|corp|corporation|inc|airlines|band|song|album|film|character|novel|author)\b/i.test(`${titleNorm} ${snipNorm.slice(0, 120)}`)) {
        score -= 42;
      }
      // Prefer the broad root concept ("Procrastination") over a narrow subtype ("Bedtime procrastination") unless the subtype word was asked!
      const titleWords = titleNorm.split(/\s+/).filter(Boolean);
      const unmatchedTitleWords = titleWords.filter((tw) => tw.length >= 3 && !queryTokens.some((qt) => tokenMatchesText(qt, tw)));
      if (titleWords.length === 1 && queryTokens.some((qt) => tokenMatchesText(qt, titleNorm))) score += 16;
      else if (unmatchedTitleWords.length > 0 && titleWords.length <= 3) score -= unmatchedTitleWords.length * 6;
    }

    if (/^(list of|daftar)\s+/i.test(titleNorm)) score -= 50;
    if (score >= 42 && hit.wordcount) {
      score += Math.min(12, Math.round(Math.log10(hit.wordcount + 1) * 3));
    }
    return score;
  }

  async function searchVerifiedWiki(query, preferID = false, minScore = 48, intentText = '', rawForSearch = null) {
    const cleanQ = String(query || '').trim();
    const tokens = tokenizeKeywords(cleanQ);
    if (!cleanQ || !tokens.length) return null;
    const searchStr = (rawForSearch && /^(why|how|what causes)\b/i.test(rawForSearch.trim()))
      ? rawForSearch.replace(/[?!]/g, '').trim()
      : cleanQ;

    const tryHost = async (host, qStr, qToks) => {
      const searchRes = await fetchJSON(
        `https://${host}/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(qStr)}&srlimit=8&format=json&origin=*`,
        {},
        6500
      );
      const hits = searchRes?.query?.search || [];
      if (!hits.length) return null;
      const ranked = hits
        .map((h, idx) => ({ hit: h, score: scoreWikiHit(h, cleanQ, qToks, intentText, idx) }))
        .sort((a, b) => b.score - a.score);
      if (ranked[0].score < minScore) return null;
      return { host, title: ranked[0].hit.title, score: ranked[0].score };
    };

    try {
      if (preferID) {
        const idHit = await tryHost('id.wikipedia.org', searchStr, tokens);
        if (idHit) return idHit;
      }
      const enHit = await tryHost('en.wikipedia.org', searchStr, tokens);
      if (enHit) return enHit;

      // Second pass: try the strongest 1-3 content nouns (helps long everyday why/how questions!)
      if (tokens.length >= 2) {
        const core = tokens.slice().sort((a, b) => b.length - a.length).slice(0, 2);
        const shortQ = Array.from(new Set(core)).join(' ');
        if (shortQ && shortQ !== normalizeText(cleanQ)) {
          const retry = await tryHost(preferID ? 'id.wikipedia.org' : 'en.wikipedia.org', shortQ, core);
          if (retry) return retry;
          if (preferID) return await tryHost('en.wikipedia.org', shortQ, core);
        }
      }
      return null;
    } catch {
      return null;
    }
  }

  async function loadFullWikiArticle(host, title) {
    const cacheKey = `${host}::${title}`;
    if (ui.articleCache[cacheKey]) return ui.articleCache[cacheKey];

    const encTitle = encodeURIComponent(title);
    const [sumRes, fullRes] = await Promise.allSettled([
      fetchJSON(`https://${host}/api/rest_v1/page/summary/${encTitle}`, {}, 6500),
      fetchJSON(`https://${host}/w/api.php?action=query&titles=${encTitle}&prop=extracts&explaintext=1&redirects=1&format=json&origin=*`, {}, 7500)
    ]);

    const summary = sumRes.status === 'fulfilled' ? sumRes.value : null;
    const pages = fullRes.status === 'fulfilled' ? (fullRes.value?.query?.pages || {}) : {};
    const pageObj = Object.values(pages)[0] || {};
    const fullText = pageObj.extract || summary?.extract || '';

    const ignoredSections = /^(references|external links|see also|notes|bibliography|further reading|citations|sources|referensi|pranala luar|lihat pula|catatan|sumber|daftar pustaka)$/i;
    let curSection = 'Overview';
    const chunks = [];
    const secSet = new Set();

    String(fullText).split(/\n+/).forEach((line) => {
      const b = line.trim();
      if (!b) return;
      const m = b.match(/^={2,}\s*(.+?)\s*={2,}$/);
      if (m) { curSection = m[1].trim(); return; }
      if (ignoredSections.test(curSection)) return;
      if (b.length >= 45) {
        chunks.push({ idx: chunks.length, section: curSection, text: b });
        if (curSection !== 'Overview') secSet.add(curSection);
      }
    });

    const record = {
      host,
      title: summary?.title || pageObj.title || title,
      type: summary?.type || 'standard',
      desc: summary?.description || '',
      extract: summary?.extract || chunks[0]?.text || '',
      url: summary?.content_urls?.desktop?.page || `https://${host}/wiki/${encTitle}`,
      chunks,
      sections: Array.from(secSet)
    };
    ui.articleCache[cacheKey] = record;
    return record;
  }

  function findBestArticleAnswer(article, questionText, shownParas = [], shownSections = []) {
    if (!article || !article.chunks.length) return null;
    const lowQ = normalizeText(questionText);
    const { base, expanded } = expandQuestionTokens(questionText);
    const wantsEnding = /\b(ending|end|finale|akhir|tamat|last scene)\b/i.test(lowQ);
    const shownParaSet = new Set(shownParas || []);
    const shownSecSet = new Set((shownSections || []).map((s) => normalizeText(s)));

    const exactSec = article.sections.find((sec) => sec.length >= 4 && lowQ.includes(normalizeText(sec)));
    if (exactSec) {
      const secChunks = article.chunks.filter((c) => normalizeText(c.section) === normalizeText(exactSec));
      const unseenSecChunks = secChunks.filter((c) => !shownParaSet.has(c.idx));
      const picked = (unseenSecChunks.length ? unseenSecChunks : secChunks).slice(0, 2);
      if (picked.length) return { section: exactSec, chunks: picked, score: 100 };
    }

    const plotChunks = article.chunks.filter((c) => /plot|synopsis|story|alur|sinopsis/i.test(c.section));
    const lastPlotIdx = plotChunks.length ? plotChunks[plotChunks.length - 1].idx : -1;

    const scored = article.chunks.map((c) => {
      const textNorm = normalizeText(c.text);
      const secNorm = normalizeText(c.section);
      let score = 0;

      base.forEach((tk) => {
        if (tokenMatchesText(tk, textNorm)) score += 3.5;
        if (tokenMatchesText(tk, secNorm)) score += 4.0;
      });
      expanded.forEach((syn) => {
        if (!base.includes(syn)) {
          if (tokenMatchesText(syn, textNorm)) score += 1.6;
          if (tokenMatchesText(syn, secNorm)) score += 2.2;
        }
      });

      if (wantsEnding && c.idx === lastPlotIdx) score += 8;
      if (wantsEnding && lastPlotIdx >= 1 && c.idx === lastPlotIdx - 1) score += 4;
      if (shownParaSet.has(c.idx)) score -= 6;
      if (shownSecSet.has(secNorm) && !exactSec) score -= 1.5;

      return { chunk: c, score };
    }).sort((a, b) => b.score - a.score);

    const top = scored[0];
    if (!top || top.score < 2.0) return null;

    const picked = [top.chunk];
    const nextInSec = article.chunks.find((c) => c.idx === top.chunk.idx + 1 && c.section === top.chunk.section && !shownParaSet.has(c.idx));
    if (nextInSec && (top.chunk.text.length + nextInSec.text.length) < 1150) picked.push(nextInSec);
    return { section: top.chunk.section, chunks: picked, score: top.score };
  }

  function pickNextUnseenSection(article, shownSections = [], shownParas = []) {
    const shownSecSet = new Set((shownSections || []).map((s) => normalizeText(s)));
    const shownParaSet = new Set(shownParas || []);
    const nextSec = article.sections.find((s) => !shownSecSet.has(normalizeText(s)));
    if (nextSec) {
      const chunks = article.chunks.filter((c) => c.section === nextSec && !shownParaSet.has(c.idx)).slice(0, 2);
      if (chunks.length) return { section: nextSec, chunks };
    }
    const anyUnseen = article.chunks.filter((c) => !shownParaSet.has(c.idx)).slice(0, 2);
    if (anyUnseen.length) return { section: anyUnseen[0].section, chunks: anyUnseen };
    return null;
  }

  function buildWikiFollowups(article, shownSections, useID) {
    const shownSet = new Set((shownSections || []).map((s) => normalizeText(s)));
    const unseen = (article.sections || []).filter((s) => !shownSet.has(normalizeText(s)));
    const chips = [];
    if (unseen[0]) chips.push(useID ? `Bahas bagian ${unseen[0]}` : `Tell me about ${unseen[0]}`);
    if (unseen[1]) chips.push(useID ? `Lanjut ke ${unseen[1]}` : `What about ${unseen[1]}?`);
    chips.push(useID ? 'Jelasin lebih singkat & simpel' : 'Explain that more simply');
    if (chips.length < 3) chips.push(useID ? `Kasih sudut pandang kontra soal ${article.title}` : `Play devil’s advocate on ${article.title}`);
    return chips.slice(0, 3);
  }

  async function fetchLiveWebSnippets(query, useID = false, limit = 3) {
    const q = String(query || '').trim();
    if (!q) return [];
    const lang = useID ? 'id' : 'en';
    try {
      if (!S.isStaticHost() && (location.protocol === 'http:' || location.protocol === 'https:')) {
        const res = await fetchJSON(`/api/websearch?q=${encodeURIComponent(q)}&lang=${lang}&limit=${limit}`, { cache: 'no-store' }, 6500);
        if (Array.isArray(res?.results) && res.results.length) return res.results.slice(0, limit);
      }
      const loc = useID ? 'hl=id&gl=ID&ceid=ID:id' : 'hl=en-US&gl=US&ceid=US:en';
      const gRss = `https://news.google.com/rss/search?q=${encodeURIComponent(q)}&${loc}`;
      const pub = await fetchJSON(`https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(gRss)}`, {}, 6500);
      return (pub?.items || [])
        .filter((it) => !/reddit\.com/i.test(it.link || ''))
        .slice(0, limit)
        .map((it) => ({
          title: it.title,
          url: it.link,
          host: (it.author || 'News').trim(),
          snippet: stripHTML(it.description || '').slice(0, 170)
        }));
    } catch {
      return [];
    }
  }

  function extractHeadlineEntity(headline) {
    const clean = String(headline || '').replace(/['"“”‘’]/g, '').trim();
    const matches = clean.match(/\b[A-Z][a-zA-Z0-9]+(?:\s+[A-Z][a-zA-Z0-9]+){0,2}\b/g) || [];
    const skip = /^(The|This|That|These|Those|Why|How|What|When|Where|Who|New|After|Before|Inside|Watch|Live|Update|Report|Breaking|First|Second|Third|Last|Next|Today|Tomorrow|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|January|February|March|April|May|June|July|August|September|October|November|December|Christmas|Easter|New Year|Winter|Summer|Spring|Autumn|World|Global|National|International|President|Minister|Police|Court|Senate|House|Government|Official|Officials|Study|Scientists|Researchers)$/i;
    return matches.filter((m) => !skip.test(m.trim()))[0] || '';
  }

  /* --- NEW: Live In-App Recommender (searches 80 music + 46 watch + 54 foods!) --- */
  function handleInAppRecommend(userMsg, useID, offset = 0) {
    const low = normalizeText(userMsg);
    const cats = window.AtelierDiscoverView?.getCatalogs?.() || { music: [], movies: [], history: [] };
    const foods = window.AtelierFoodView?.getAllFoods?.() || [];
    const T = window.AtelierTaste;

    const wantsMusic = /\b(music|song|album|single|listen|playlist|lagu|musik|dengerin|dengar)\b/i.test(low);
    const wantsFood = /\b(food|eat|dinner|lunch|breakfast|snack|makan|makanan|kuliner|jajan|lapar)\b/i.test(low);
    const wantsWatch = /\b(movie|film|series|show|anime|watch|nonton|tontonan|serial|doc)\b/i.test(low) || (!wantsMusic && !wantsFood);

    const kws = tokenizeKeywords(userMsg).filter((w) => !/^(recommend|recommendation|rekomendasi|rekomendasiin|suggest|best|good|movie|film|series|show|music|song|album|food|eat|watch|listen|nonton|lagu|makanan)$/.test(w));

    const rankPool = (pool, textFn, tagsFn, keyFn, kind) => {
      return pool.map((it) => {
        const hay = normalizeText(textFn(it));
        let sc = 0;
        kws.forEach((k) => { if (tokenMatchesText(k, hay)) sc += 4; });
        if (T?.scoreItem) sc += T.scoreItem(tagsFn(it), keyFn(it), kind, hay) * 0.45;
        return { it, sc };
      }).sort((a, b) => b.sc - a.sc);
    };

    const kind = wantsMusic ? 'music' : wantsFood ? 'food' : 'watch';
    let ranked = [];
    if (kind === 'music') {
      ranked = rankPool(cats.music, (m) => `${m.title} ${m.artist} ${m.vibe} ${m.format} ${m.note}`, (m) => [m.format, m.vibe, m.artist], (m) => 'music:' + m.title, 'Music');
    } else if (kind === 'food') {
      ranked = rankPool(foods, (f) => `${f.name} ${f.tag} ${f.why}`, (f) => [f.tag, f.name], (f) => 'food:' + f.name, 'Food');
    } else {
      ranked = rankPool(cats.movies, (m) => `${m.title} ${m.genre} ${m.format} ${m.director} ${m.note}`, (m) => [m.format, m.genre, m.director], (m) => 'movie:' + m.title, null);
    }

    const slice = ranked.slice(offset, offset + 3);
    if (!slice.length) return null;

    updateMeta({
      lastTopicTitle: kind === 'music' ? slice[0].it.title : kind === 'food' ? slice[0].it.name : slice[0].it.title,
      contextKind: 'recs',
      contextData: { originalPrompt: userMsg, kind, offset: offset + 3 }
    });

    const lines = slice.map(({ it }, idx) => {
      if (kind === 'music') return `${idx + 1}. **${it.title}** — *${it.artist}* (${it.format} · ${it.vibe})\n   ${it.note}`;
      if (kind === 'food') return `${idx + 1}. **${it.name}** *(${it.tag})*\n   ${it.why}`;
      return `${idx + 1}. **${it.title} (${it.year})** — *${it.format} · ${it.genre}*\n   ${it.note}`;
    });

    const hdr = kind === 'music'
      ? (useID ? '🎵 **3 Rekomendasi Musik Untukmu:**' : '🎵 **3 Music Picks for You:**')
      : kind === 'food'
      ? (useID ? '🍜 **3 Ide Makanan Untukmu:**' : '🍜 **3 Food Picks for You:**')
      : (useID ? '🎬 **3 Rekomendasi Tontonan Untukmu:**' : '🎬 **3 Watch Picks for You:**');

    const topTitle = kind === 'food' ? slice[0].it.name : slice[0].it.title;
    return {
      text: `${hdr}\n\n${lines.join('\n\n')}\n\n${useID ? 'Ada yang bikin penasaran — atau mau lihat 3 pilihan lain?' : 'Do any of these catch your eye — or want 3 more picks?'}`,
      followups: useID
        ? ['Kasih 3 rekomendasi lagi', `Bahas lebih dalam soal ${topTitle}`, 'Rekomendasi vibe yang berbeda']
        : ['Show 3 more picks', `Tell me more about ${topTitle}`, 'Recommend a different vibe']
    };
  }

  /* --- NEW: Decision Helper ("Should I X or Y?" / "Mending X atau Y?") --- */
  async function handleDecision(optA, optB, fullPrompt, useID) {
    const cleanA = optA.replace(/[?!."“”']/g, '').trim();
    const cleanB = optB.replace(/[?!."“”']/g, '').trim();
    if (!cleanA || !cleanB) return null;

    const [hA, hB] = await Promise.all([
      searchVerifiedWiki(cleanA, useID, 52, cleanA),
      searchVerifiedWiki(cleanB, useID, 52, cleanB)
    ]);
    const [artA, artB] = await Promise.all([
      hA ? loadFullWikiArticle(hA.host, hA.title) : null,
      hB ? loadFullWikiArticle(hB.host, hB.title) : null
    ]);

    const descA = artA?.extract ? splitIntoSentences(artA.extract)[0] : '';
    const descB = artB?.extract ? splitIntoSentences(artB.extract)[0] : '';

    updateMeta({
      lastTopicTitle: `${cleanA} vs ${cleanB}`,
      contextKind: 'decision',
      contextData: { a: cleanA, b: cleanB, artA: artA?.title, artB: artB?.title }
    });

    if (useID) {
      return {
        text: [
          `**⚖️ Memilih: ${cleanA} vs. ${cleanB}**`,
          '',
          `• **Pilih ${cleanA} kalau:** kamu cari kelebihan khasnya${descA ? ` — *${descA}*` : ' dan paling nyambung dengan rutinitas atau budget kamu sekarang.'}`,
          `• **Pilih ${cleanB} kalau:** kamu lebih memprioritaskan karakter yang berbeda${descB ? ` — *${descB}*` : ' dan ingin opsi yang paling cepat bikin kamu konsisten memakainya.'}`,
          '',
          `**Pertanyaan Penentu:** Dari **${cleanA}** dan **${cleanB}**, mana yang masih bakal kamu nikmati 3 bulan dari sekarang — bukan cuma minggu pertama? Ceritain situasimu biar kita kerucutkan!`
        ].join('\n'),
        link: artA?.url || artB?.url || null,
        followups: [`Bahas lebih dalam soal ${cleanA}`, `Bahas lebih dalam soal ${cleanB}`, `Bandingkan ${cleanA} dan ${cleanB}`]
      };
    }

    return {
      text: [
        `**⚖️ Deciding: ${cleanA} vs. ${cleanB}**`,
        '',
        `• **Pick ${cleanA} if:** its core strengths fit your real routine best${descA ? ` — *${descA}*` : '.'}`,
        `• **Pick ${cleanB} if:** you want what it uniquely unlocks${descB ? ` — *${descB}*` : ' and lower friction to stick with weekly.'}`,
        '',
        `**The Tie-Breaker Question:** Which one — **${cleanA}** or **${cleanB}** — will you still be excited to use three months from now, not just on day one? Tell me your goal or budget and we’ll narrow it down!`
      ].join('\n'),
      link: artA?.url || artB?.url || null,
      followups: [`Tell me more about ${cleanA}`, `Tell me more about ${cleanB}`, `Compare ${cleanA} vs ${cleanB}`]
    };
  }

  /* --- Structured Handlers (Article, News, Matchup, Food, TTRPG, Brainstorm, Compare, Simpler) --- */
  async function handleArticleOrTldr(userMsg, useID) {
    const isTldr = /3-bullet\s+tl;?dr|tl;?dr/i.test(userMsg);
    const titleMatch = userMsg.match(/[“"]([^”"]{4,220})[”"]/);
    const sourceMatch = userMsg.match(/\(([^()]{2,50})\)/);
    const bodyMatch = userMsg.match(/(?:Summary|Excerpt):\s*([\s\S]+?)(?:\s*Break down|\s*Explain the|$)/i);

    const title = titleMatch ? titleMatch[1].trim() : extractCoreTopic(userMsg);
    const source = sourceMatch ? sourceMatch[1].trim() : '';
    let body = bodyMatch ? bodyMatch[1].trim() : '';
    if (!body && titleMatch) {
      const afterQuote = userMsg.slice(userMsg.indexOf(titleMatch[0]) + titleMatch[0].length)
        .replace(/^\s*\([^)]+\)\s*\.?\s*/, '')
        .replace(/Break down[\s\S]*$/i, '')
        .trim();
      if (afterQuote.length > 25) body = afterQuote;
    }

    const sentences = splitIntoSentences(body);
    const entity = extractHeadlineEntity(title);
    let bgNote = '';
    let bgLink = null;
    let wikiTitle = null;
    let wikiHost = useID ? 'id.wikipedia.org' : 'en.wikipedia.org';

    const needBg = !isTldr || sentences.length < 2;
    if (needBg && entity && entity.length >= 4) {
      const wHit = await searchVerifiedWiki(entity, useID, 78, title);
      if (wHit) {
        const art = await loadFullWikiArticle(wHit.host, wHit.title);
        if (art.type !== 'disambiguation' && art.extract) {
          bgNote = splitIntoSentences(art.extract).slice(0, 2).join(' ');
          bgLink = art.url;
          wikiTitle = art.title;
          wikiHost = wHit.host;
        }
      }
    }

    updateMeta({
      lastTopicTitle: wikiTitle || title,
      lastWikiHost: wikiHost,
      lastSummaryUrl: bgLink,
      shownSections: ['Overview'],
      shownParas: [0],
      contextKind: 'article',
      contextData: { title, source, body, entity, wikiTitle }
    });

    if (isTldr) {
      const bullets = [];
      bullets.push(`• **${useID ? 'Inti Berita' : 'Headline'}:** ${title}${source ? ` *(${source})*` : ''}`);
      if (sentences[0]) bullets.push(`• **${useID ? 'Ringkasan Utama' : 'What Happened'}:** ${sentences.slice(0, 2).join(' ')}`);
      if (bgNote) bullets.push(`• **${useID ? `Konteks (${entity})` : `Background (${entity})`}:** ${bgNote}`);
      else if (sentences[2]) bullets.push(`• **${useID ? 'Detail Penting' : 'Key Detail'}:** ${sentences[2]}`);
      else bullets.push(`• **${useID ? 'Lanjutan' : 'Next Step'}:** ${useID ? 'Tanyakan tokoh, tempat, atau bagian mana yang mau kita bedah lebih dalam.' : 'Ask about any person, place, or claim here to dig deeper.'}`);

      return {
        text: `${useID ? '**⚡ Ringkasan Singkat (TL;DR)**' : '**⚡ Quick TL;DR**'}\n\n${bullets.join('\n')}`,
        link: bgLink,
        followups: useID
          ? [entity ? `Jelasin latar belakang ${entity}` : 'Cari berita lanjutan soal ini', 'Kasih sudut pandang berbeda', 'Jelasin lebih singkat & simpel']
          : [entity ? `Background on ${entity}` : 'Find follow-up coverage on this', 'Play devil’s advocate on this', 'Explain that more simply']
      };
    }

    const parts = [`**${title}**${source ? ` — *${source}*` : ''}`];
    if (body) parts.push('', `${useID ? '**Inti Ceritanya:**' : '**Core Takeaway:**'}\n${sentences.slice(0, 3).join(' ') || body}`);
    if (bgNote) parts.push('', `${useID ? `**Konteks Tambahan (${entity}):**` : `**Useful Context (${entity}):**`}\n${bgNote}`);
    parts.push('', useID
      ? 'Mau lanjut gali latar belakangnya, cari update terbaru, atau bahas sudut pandang berbeda?'
      : 'Want to dig into the backstory, pull follow-up coverage, or test a counter-argument?');

    return {
      text: parts.join('\n'),
      link: bgLink,
      followups: useID
        ? [entity ? `Bahas lebih dalam soal ${entity}` : 'Cari update terbaru soal ini', 'Kasih sudut pandang kontra', 'Jelasin lebih singkat & simpel']
        : [entity ? `Dig deeper into ${entity}` : 'Find latest updates on this', 'Play devil’s advocate on this', 'Explain that more simply']
    };
  }

  async function handleTodayNewsQuestion(userMsg, useID) {
    const qMatch = userMsg.match(/Question about today[’']s news:\s*([^\n]+)/i);
    const userQ = qMatch ? qMatch[1].trim() : userMsg;
    const headlineLines = userMsg.split('\n').filter((l) => l.trim().startsWith('•')).map((l) => l.replace(/^•\s*/, '').trim());
    const qTokens = tokenizeKeywords(userQ);
    const matchedHeadlines = headlineLines.filter((h) => qTokens.some((t) => tokenMatchesText(t, normalizeText(h))));

    const [webRes, wikiHit] = await Promise.all([
      fetchLiveWebSnippets(userQ, useID, 3),
      searchVerifiedWiki(extractCoreTopic(userQ), useID, 52, userQ)
    ]);

    let wikiText = '';
    let wikiLink = null;
    if (wikiHit) {
      const art = await loadFullWikiArticle(wikiHit.host, wikiHit.title);
      const ans = findBestArticleAnswer(art, userQ);
      wikiText = ans ? ans.chunks[0].text : splitIntoSentences(art.extract).slice(0, 2).join(' ');
      wikiLink = art.url;
      updateMeta({
        lastTopicTitle: art.title,
        lastWikiHost: wikiHit.host,
        lastSummaryUrl: art.url,
        shownSections: [ans ? ans.section : 'Overview'],
        shownParas: ans ? ans.chunks.map((c) => c.idx) : [0],
        contextKind: 'wiki',
        contextData: null
      });
    }

    const parts = [`**${useID ? 'Menjawab soal berita hari ini' : 'Breaking down your news question'}:** *${userQ}*`];
    if (matchedHeadlines.length) {
      parts.push('', `**${useID ? 'Headline Terkait Hari Ini:' : 'Matching Headlines Today:'}**`);
      matchedHeadlines.slice(0, 3).forEach((h) => parts.push(`• ${h}`));
    }
    if (wikiText) parts.push('', `**${useID ? `Konteks (${wikiHit.title}):` : `Context (${wikiHit.title}):`}**\n${wikiText}`);
    if (webRes.length) {
      parts.push('', `**${useID ? 'Laporan Terbaru:' : 'Latest Coverage Found:'}**`);
      webRes.forEach((r) => parts.push(`• **${r.title}**${r.host ? ` *(${r.host})*` : ''}${r.snippet ? ` — ${r.snippet}` : ''}`));
    }
    if (!matchedHeadlines.length && !wikiText && !webRes.length) {
      parts.push('', useID
        ? 'Belum ada laporan persis untuk frasa itu di feed hari ini — sebutkan nama tokoh, negara, atau topiknya biar langsung aku telusuri.'
        : 'No headline matched that exact phrasing today — name the specific person, team, or country and I’ll pull it right up.');
    }

    return {
      text: parts.join('\n'),
      link: wikiLink || webRes[0]?.url || null,
      followups: useID
        ? ['Lanjut bahas latar belakangnya', 'Kasih sudut pandang kontra', 'Jelasin lebih singkat & simpel']
        : ['Continue with the background', 'Play devil’s advocate on this', 'Explain that more simply']
    };
  }

  async function handleMatchupOrSports(userMsg, useID) {
    const matchBreak = userMsg.match(/Break down this matchup:\s*([^.\n]+)/i);
    if (matchBreak) {
      const rawMatch = matchBreak[1].replace(/\([^)]*\)/g, '').trim();
      const vsParts = rawMatch.split(/\s+vs\.?\s+|\s+@\s+/i).map((s) => s.trim()).filter(Boolean);
      const rawNews = await fetchLiveWebSnippets(`${rawMatch} match preview recap tactics`, useID, 5);
      const cleanNews = rawNews.filter((n) => !/\b(odds|betting|prediction|tips and odds|pick|parlay)\b/i.test(n.title || ''));
      const news = (cleanNews.length ? cleanNews : rawNews).slice(0, 3);

      const sportHint = /nba|basketball/i.test(userMsg) ? 'basketball team'
        : /ufc|mma/i.test(userMsg) ? 'mixed martial artist'
        : /f1|formula/i.test(userMsg) ? 'Formula One'
        : 'football club';

      const teamNotes = [];
      for (const side of vsParts.slice(0, 2)) {
        const w = await searchVerifiedWiki(`${side} ${sportHint}`, false, 60, `${userMsg} ${sportHint}`);
        if (w) {
          const art = await loadFullWikiArticle(w.host, w.title);
          if (art.type !== 'disambiguation' && (art.desc || art.extract)) {
            const desc = art.desc || splitIntoSentences(art.extract)[0];
            if (!/topics referred to by the same term|comune in|municipality in/i.test(desc || '')) {
              teamNotes.push(`• **${art.title}:** ${desc}`);
            }
          }
        }
      }

      updateMeta({ lastTopicTitle: rawMatch, contextKind: 'sports', contextData: { rawMatch, vsParts, sportHint } });

      const parts = [`**🏟️ ${rawMatch}**`];
      if (teamNotes.length) parts.push('', `**${useID ? 'Profil Singkat:' : 'Matchup Snapshot:'}**\n${teamNotes.join('\n')}`);
      if (news.length) {
        parts.push('', `**${useID ? 'Update & Storyline Terbaru:' : 'Latest Coverage & Storylines:'}**`);
        news.forEach((n) => parts.push(`• **${n.title}**${n.snippet ? ` — ${n.snippet}` : ''}`));
      }
      parts.push('', `**${useID ? 'Hal Taktis yang Seru Diperhatikan:' : 'Tactical Angles to Watch:'}**`,
        useID
          ? '• **Tempo & Transisi:** Siapa yang lebih nyaman pegang kontrol vs mengandalkan serangan balik cepat?\n• **Duel Kunci:** Pertarungan lini tengah / matchup individu biasanya menentukan arah laga.\n• **Momentum Babak Akhir:** Pergantian pemain dan stamina di menit akhir sering jadi penentu.'
          : '• **Control vs. Transition:** Watch which side dictates tempo vs. punishes turnovers quickly.\n• **Key Individual Battles:** Winning one key flank, paint matchup, or striking range usually tilts the contest.\n• **Late-Game Adjustments:** Bench depth, tactical tweaks, and composure down the stretch.');

      return {
        text: parts.join('\n'),
        link: news[0]?.url || null,
        followups: vsParts.length >= 2
          ? [`Tell me about ${vsParts[0]} ${sportHint}`, `Tell me about ${vsParts[1]} ${sportHint}`, `Compare ${vsParts[0]} vs ${vsParts[1]}`]
          : ['Explain the key tactics behind this sport']
      };
    }

    const tacMatch = userMsg.match(/talk tactics for\s+([^!.\n]+)/i);
    const teachMatch = userMsg.match(/Teach me\s+(.+?)\s+like a fun friend/i);
    const subject = (tacMatch ? tacMatch[1] : teachMatch ? teachMatch[1] : extractCoreTopic(userMsg)).replace(/\([^)]*\)/g, '').trim();
    const wHit = await searchVerifiedWiki(subject, useID, 44, `${userMsg} sport tactics rules`);
    if (wHit) {
      const art = await loadFullWikiArticle(wHit.host, wHit.title);
      const ans = findBestArticleAnswer(art, 'tactics rules strategy formation');
      const shownSec = ['Overview', ...(ans ? [ans.section] : [])];
      updateMeta({
        lastTopicTitle: art.title,
        lastWikiHost: wHit.host,
        lastSummaryUrl: art.url,
        shownSections: shownSec,
        shownParas: [0, ...(ans ? ans.chunks.map((c) => c.idx) : [])],
        contextKind: 'wiki',
        contextData: null
      });
      const parts = [`**⚽ ${art.title}**`];
      if (art.extract) parts.push('', art.extract);
      if (ans && ans.section !== 'Overview') parts.push('', `**${ans.section}:**\n${ans.chunks.map((c) => c.text).join('\n\n')}`);
      return { text: parts.join('\n'), link: art.url, followups: buildWikiFollowups(art, shownSec, useID) };
    }
    return null;
  }

  function handleFoodContinuation(userMsg, useID) {
    const low = normalizeText(userMsg);
    const isWarm = /warm|broth|soup|hangat|berkuah|kuah|ramen|soto|pho/.test(low);
    const isSpicy = /spicy|bold|crispy|pedas|gurih|sambal|geprek|mala/.test(low);
    const isChill = /coffee|pastry|sweet|snack|kopi|camilan|santai|ringan|light|cafe/.test(low);

    if (isWarm || isSpicy || isChill) {
      const picks = isWarm
        ? (useID
            ? ['**Soto Betawi / Soto Lamongan** — kuah hangat berempah + perasan jeruk nipis & emping.', '**Ramen Tonkotsu / Bakmi Kuah Pangsit** — gurih, menenangkan, pas buat cuaca sejuk atau malam hari.', '**Rawon Daging + Telur Asin** — kuah kluwek dalam yang hangat dan mantap.']
            : ['**Rich Tonkotsu Ramen or Pho Bo** — aromatic hot broth + herbs or soft egg that resets your mood instantly.', '**Soto Betawi or Taiwanese Beef Noodle Soup** — deeply spiced, warming, and hearty.', '**Warm Chicken Congee (Bubur Ayam)** — gentle, comforting, and never overly heavy.'])
        : isSpicy
        ? (useID
            ? ['**Ayam Geprek / Bebek Goreng Madura** — renyah di luar + sambal pedas yang langsung bikin melek.', '**Nasi Padang (Rendang + Sambal Ijo)** — kombinasi gurih, pedas, dan kaya rempah.', '**Sate Taichan + Lontong** — gurih jeruk nipis + sambal rawit segar yang ringan tapi nendang.']
            : ['**Thai Pad Kra Pao + Crispy Fried Egg** — fiery holy basil, garlic, and lacy egg over hot rice.', '**Crispy Ayam Penyet or Sichuan Dan Dan Noodles** — serious crunch + fragrant chili heat.', '**Nasi Padang (Rendang & Sambal Ijo)** — layered spices and bold texture in every bite.'])
        : (useID
            ? ['**Es Kopi Susu Gula Aren + Cinnamon Roll / Croissant** — pas buat santai sambil baca atau kerja ringan.', '**Siomay Bandung / Dim Sum + Teh Melati Hangat** — gurih ringan dan gampang dinikmati pelan.', '**Basque Burnt Cheesecake + Cold Brew** — manis legit diseimbangkan kopi dingin yang bersih.']
            : ['**Pour-Over / Iced Matcha + Butter Croissant** — clean caffeine lift with crisp flaky pastry.', '**Crispy Gyoza / Dim Sum + Jasmine Tea** — hot, savory, bite-sized without a food coma.', '**Basque Burnt Cheesecake + Cold Brew** — caramelized sweetness balanced by crisp cold coffee.']);

      return {
        text: `${useID ? '**🍜 3 Rekomendasi yang Pas Banget Buat Mood Ini:**' : '**🍜 3 Picks That Fit That Exact Mood:**'}\n\n${picks.map((p, i) => `${i + 1}. ${p}`).join('\n')}\n\n${useID ? 'Mau pilih yang mana — atau mau cari pasangan minum & camilannya juga?' : 'Which one sounds closest — or want a drink / dessert pairing to go with it?'}`,
        followups: useID
          ? ['Pengen yang hangat & berkuah', 'Pengen yang pedas & gurih', 'Pengen camilan atau kopi santai']
          : ['Warm & brothy comfort food', 'Something spicy & crispy', 'Coffee + pastry chill vibe']
      };
    }

    const placeMatch = userMsg.match(/order at\s+([^(\n]+?)(?:\s*\(([^)]+)\))?\s+or suggest/i);
    const dishMatch = userMsg.match(/talk about\s+(.+?)\s+and what makes/i);
    const target = (placeMatch ? placeMatch[1] : dishMatch ? dishMatch[1] : extractCoreTopic(userMsg)).trim();
    const cuisine = placeMatch?.[2] ? placeMatch[2].replace(/_/g, ' ') : '';
    updateMeta({ lastTopicTitle: target, contextKind: 'food', contextData: { target, cuisine } });

    return {
      text: useID
        ? `**🍜 Panduan Pesan: ${target}**${cuisine ? ` *(${cuisine})*` : ''}\n\n• **Menu Andalan:** Pilih menu yang paling terkenal / jadi nama tempatnya — biasanya paling segar dan konsisten.\n• **Seimbangkan Tekstur:** Pasangkan menu gurih/berkuah dengan satu sisi renyah (kerupuk, acar, atau gorengan).\n• **Minuman:** Teh tawar atau jeruk segar paling pas buat menyeimbangkan rasa gurih.\n\nLagi mood yang hangat berkuah, pedas gurih, atau kopi santai?`
        : `**🍜 Ordering Guide: ${target}**${cuisine ? ` *(${cuisine})*` : ''}\n\n• **Lead with the house specialty:** Pick the signature dish the spot is known for — highest turnover, best consistency.\n• **Balance rich + bright:** Pair savory mains with something crisp or acidic (pickles, lime, herbs).\n• **Drink pairing:** Unsweetened tea or citrus cuts through rich comfort food cleanly.\n\nAre you craving warm & brothy, spicy & crispy, or coffee & light bites?`,
      followups: useID
        ? ['Pengen yang hangat & berkuah', 'Pengen yang pedas & gurih', 'Pengen camilan atau kopi santai']
        : ['Warm & brothy comfort food', 'Something spicy & crispy', 'Coffee + pastry chill vibe']
    };
  }

  function handleBrainstormContinuation(userMsg, useID, step = 0) {
    const low = normalizeText(userMsg);
    const meta = getBubbleState().meta;
    const prev = meta.contextData || { stage: 0, vibe: '', hero: '' };

    if (step === 0 && !prev.stage) {
      updateMeta({ lastTopicTitle: 'Story Brainstorm', contextKind: 'brainstorm', contextData: { stage: 1, vibe: '', hero: '' } });
      return {
        text: useID
          ? 'Yuk bangun ide cerita bareng! Pakai 3 lapis cepat ini:\n\n1. **Tabrakan Unik** — Gabungkan dua dunia yang jarang ketemu (misal: warung mie tengah malam + anomali waktu).\n2. **Keinginan Hari Ini** — Apa hal sederhana yang diinginkan tokoh utama?\n3. **Putaran (Twist)** — Hal yang dikira penghalang ternyata kuncinya.\n\nPilih vibe di bawah (atau tulis setting bebasmu sendiri) dan kita lanjut bangun adegan pembukanya!'
          : 'Let’s build a story premise together in 3 quick steps:\n\n1. **Unexpected Collision** — Combine two worlds that rarely meet (e.g. a late-night noodle stand + a quiet time glitch).\n2. **The Immediate Want** — What small, human thing does your hero want *today*?\n3. **The Turn** — The obstacle turns out to be the key.\n\nPick a vibe below (or type any setting you like) and we’ll build the character & opening scene!',
        followups: useID
          ? ['Vibe kota hujan tengah malam', 'Misteri sejarah Nusantara', 'Bikin karakter utama yang unik']
          : ['Cozy late-night city vibe', 'Weird historical mystery', 'Design a memorable main character']
      };
    }

    if (prev.stage === 1 || /vibe|misteri|mystery|city|kota|karakter|character|cozy|noir|sci-fi|fantasy|fantasi|nusantara/.test(low)) {
      const wantsChar = /karakter|character|tokoh|protagonist/.test(low);
      const vibeLabel = userMsg.trim();
      updateMeta({ contextKind: 'brainstorm', contextData: { stage: 2, vibe: vibeLabel } });

      if (wantsChar) {
        return {
          text: useID
            ? '**👤 Draf Karakter Utama:**\n\n• **Profesi Unik:** Teknisi jam tua / kolektor kaset bekas / kurir malam pelabuhan yang hafal semua jalan tikus.\n• **Kebiasaan Kecil:** Selalu mencatat suara aneh yang didengarnya di buku saku kecil.\n• **Rahasia / Konflik:** Pernah kehilangan sesuatu yang cuma dia yang ingat pernah ada.\n\nMau kita langsung tulis **adegan pembuka**, tambah **rival/sekutu**, atau kasih **plot twist**?'
            : '**👤 Protagonist Sketch:**\n\n• **Unusual Craft:** A late-shift ferry mechanic, vintage tape restorer, or quiet archivist who knows every shortcut in town.\n• **Telling Habit:** Keeps tiny sketches of strangers’ shadows or overheard lines in a battered pocket notebook.\n• **Hidden Tension:** Trying to recover one missing memory or debt nobody else believes is real.\n\nWant to write the **opening scene**, invent a **memorable ally/rival**, or add a **plot twist**?',
          followups: useID
            ? ['Tulis adegan pembuka ceritanya', 'Bikin karakter sekutu atau rival', 'Kasih plot twist yang tak terduga']
            : ['Write the opening scene beat', 'Invent a rival or unexpected ally', 'Give me an unexpected plot twist']
        };
      }

      const isHist = /sejarah|history|historical|nusantara|pelabuhan|kerajaan/.test(low);
      return {
        text: useID
          ? `**✨ Premis untuk “${vibeLabel}”:**\n\n• **Setting:** ${isHist ? 'Kota pelabuhan tua di masa peralihan era, penuh gudang rempah, lentera minyak, dan peta laut rahasia.' : 'Sudut kota yang basah sehabis hujan pukul 01.30 — neon memantul di aspal dan satu kedai kecil yang selalu buka.'}\n• **Pemicu Awal:** Seseorang meninggalkan sebuah benda tak bertuan (surat tersegel / kaset lama / kompas retak) tepat di meja tokoh utamamu.\n• **Pertanyaan Utama:** Kenapa benda itu tertulis nama tokoh utamamu dengan tulisan tangannya sendiri?\n\nLanjut ke langkah berikutnya — mau bikin **karakter utamanya**, **adegan pembuka**, atau **twist tengah cerita**?`
          : `**✨ Premise for “${vibeLabel}”:**\n\n• **Setting:** ${isHist ? 'A foggy port town on the edge of a shifting empire — spice warehouses, brass compasses, and sealed harbor ledgers.' : 'A rain-washed city corner at 1:30 AM — neon shimmering on wet asphalt outside a tiny shop that never closes.'}\n• **Inciting Spark:** Someone leaves an unmarked object (a wax-sealed map / a warm cassette tape / a cracked brass key) right on your hero’s table.\n• **The Hook:** Inside is a date three days from now — written in your protagonist’s own handwriting.\n\nWhere should we take it next — flesh out the **main character**, draft the **opening scene**, or drop a **twist**?`,
        followups: useID
          ? ['Bikin karakter utama yang unik', 'Tulis adegan pembuka ceritanya', 'Kasih plot twist yang tak terduga']
          : ['Design a memorable main character', 'Write the opening scene beat', 'Give me an unexpected plot twist']
      };
    }

    if (/twist|kejutan|tak terduga/.test(low)) {
      return {
        text: useID
          ? '**⚡ 3 Opsi Plot Twist:**\n\n1. **Cermin Terbalik:** Orang yang selama ini membantu tokoh utama ternyata adalah pihak yang awalnya menyembunyikan petunjuk itu — demi mencegah bahaya lebih besar.\n2. **Bukan Pencurian, Tapi Penyelamatan:** Benda atau orang yang dicari ternyata sengaja disembunyikan untuk melindunginya.\n3. **Pesan Kedua:** Petunjuk yang diikuti ternyata baru setengah — separuh lainnya dipegang oleh rival.\n\nPilih nomor 1, 2, atau 3 — atau tap **→ Spark** di atas untuk simpan ke Creative Studio!'
          : '**⚡ 3 Plot Twist Options:**\n\n1. **The Mirror Turn:** The quiet ally helping your hero is the one who hid the clue in the first place — to stop a worse outcome.\n2. **The Rescue Reversal:** The “stolen” artifact wasn’t stolen at all; it was smuggled out to protect someone powerless.\n3. **The Split Key:** Your hero only has half the trail — and the rival chasing them holds the missing half.\n\nPick 1, 2, or 3 (or tap **→ Spark** above to save this straight to your Creative Studio!).',
        followups: useID
          ? ['Tulis adegan pembuka ceritanya', 'Bikin karakter sekutu atau rival', 'Mulai ide cerita baru']
          : ['Write the opening scene beat', 'Invent a rival or unexpected ally', 'Start a fresh story idea']
      };
    }

    return {
      text: useID
        ? `**🎬 Draf Adegan Pembuka (${prev.vibe || 'Ceritamu'}):**\n\n*Hujan tipis turun sejak tengah malam, membuat lampu jalan memantul panjang di trotoar. Di sudut ruangan yang hampir kosong, hanya terdengar bunyi detak jam dan suara cangkir diletakkan perlahan. Tepat sebelum pintu menutup, seseorang menyelipkan amplop kecil berdebu di dekat tanganmu — tanpa menoleh sedikit pun.*\n\nKalimat pertama apa yang tertulis di dalam amplop itu menurutmu?`
        : `**🎬 Opening Scene Draft (${prev.vibe || 'Your Story'}):**\n\n*Fine rain has been falling since midnight, stretching streetlamp reflections across the wet pavement. Inside the almost-empty room, the only sounds are a ticking wall clock and the soft clink of a ceramic mug. Just before the door swings shut, a stranger slides a worn envelope across the table — never once looking back.*\n\nWhat’s the very first line written inside?`,
      followups: useID
        ? ['Kasih plot twist yang tak terduga', 'Bikin karakter sekutu atau rival', 'Mulai ide cerita baru']
        : ['Give me an unexpected plot twist', 'Invent a rival or unexpected ally', 'Start a fresh story idea']
    };
  }

  function handleTtrpgCoGm(userMsg, useID) {
    const low = normalizeText(userMsg);
    const meta = getBubbleState().meta;
    const prev = meta.contextData || {};
    const titleM = userMsg.match(/for\s+"([^"]+)"\s*\(([^)]+)\)/i);
    const heroM = userMsg.match(/Hero:\s*([^\n.]+)/i);
    const title = titleM ? titleM[1] : (prev.title || 'Your Campaign');
    const genre = titleM ? titleM[2] : (prev.genre || 'Adventure');
    const hero = heroM ? heroM[1].trim() : (prev.hero || 'your hero');
    updateMeta({ lastTopicTitle: title, contextKind: 'ttrpg', contextData: { title, genre, hero } });

    if (/twist|kejutan/.test(low) && !titleM) {
      return {
        text: useID
          ? `**⚡ Twist Baru untuk "${title}":**\n\n• Ternyata NPC yang baru memberi petunjuk sedang diawasi faksi lain dari seberang ruangan.\n• Jalur keluar utama mendadak tertutup, memaksa ${hero} memilih rute rahasia yang belum pernah dipetakan.\n• Barang yang dicari ternyata cuma umpan — petunjuk aslinya ada di detail kecil yang sempat terlewat.`
          : `**⚡ Fresh Twist for "${title}":**\n\n• The ally who just shared a lead is quietly being watched from across the room.\n• The main exit is suddenly blocked — forcing ${hero} onto an unmapped side route with a ticking clock.\n• The target object is a decoy; the real clue is hidden in a small detail from the last scene.`,
        followups: useID
          ? ['Bikin NPC misterius untuk adegan ini', 'Kasih 3 pilihan aksi selanjutnya']
          : ['Invent a memorable NPC for this scene', 'Give me 3 next action options']
      };
    }

    if (/npc|karakter misterius/.test(low) && !titleM) {
      return {
        text: useID
          ? `**👤 NPC Baru untuk "${title}":**\n\n• **Nama & Ciri:** *Kaelen / Sari*, membawa lentera tembaga redup dan berbicara tenang seolah sudah tahu akhir ceritanya.\n• **Tujuan:** Mencari seseorang yang hilang bertahun-tahun lalu di lokasi tujuan ${hero}.\n• **Rahasia:** Memegang kunci atau sandi jalur rahasia — tapi hanya mau berbagi jika ${hero} menepati janji kecil.`
          : `**👤 New NPC for "${title}":**\n\n• **Profile:** *Vesper*, a sharp-eyed local fixer carrying a tarnished brass compass and speaking as if they’re always two steps ahead.\n• **What They Want:** Quietly tracking a missing person connected to ${hero}’s current lead.\n• **Secret Leverage:** Holds a key, map, or password that shortcuts the next obstacle — for one risky favor.`,
        followups: useID
          ? ['Kasih twist tak terduga buat adegan ini', 'Kasih 3 pilihan aksi selanjutnya']
          : ['Give me a shocking plot twist', 'Give me 3 next action options']
      };
    }

    return {
      text: useID
        ? `**🎲 Ide Co-GM untuk "${title}" (${genre})**\n\n1. **Jalur Investigasi:** ${hero} melihat detail janggal — bekas kunci baru dibuka, catatan berkode, atau seseorang yang mendadak gelisah.\n2. **Jalur Negosiasi:** Seorang asing menawarkan bantuan atau informasi berharga, tapi meminta balas jasa kecil.\n3. **Jalur Aksi:** Situasi langsung memanas (lampu padam, langkah kaki mendekat, atau rival muncul lebih dulu).\n\n**Detail Sensorik:** Hujan rintik di atap, cahaya hangat yang bergetar, dan bau kertas tua bercampur besi basah.`
        : `**🎲 Co-GM Scene Ideas for "${title}" (${genre})**\n\n1. **The Clue Path:** ${hero} spots something off — a freshly forced lock, a coded margin note, or an NPC hiding a telling detail.\n2. **The Bargain Path:** A stranger offers exactly what you need, but asks for a favor that complicates your goal.\n3. **The Escalation Path:** Pressure spikes right now — footsteps in the hall, flickering lights, or a rival arriving first.\n\n**Sensory Anchor:** Rain tapping overhead, dim lantern haze, and the faint scent of ink and cold iron.`,
      followups: useID
        ? ['Kasih twist tak terduga buat adegan ini', 'Bikin NPC misterius untuk adegan ini']
        : ['Give me a shocking plot twist', 'Invent a memorable NPC for this scene']
    };
  }

  async function handleComparison(aRaw, bRaw, useID) {
    const aClean = aRaw.replace(/[?!."“”']/g, '').trim();
    const bClean = bRaw.replace(/[?!."“”']/g, '').trim();
    if (!aClean || !bClean) return null;

    const [hA, hB] = await Promise.all([
      searchVerifiedWiki(aClean, useID, 48, `${aClean} ${bClean}`),
      searchVerifiedWiki(bClean, useID, 48, `${aClean} ${bClean}`)
    ]);
    if (!hA && !hB) return null;

    const [artA, artB] = await Promise.all([
      hA ? loadFullWikiArticle(hA.host, hA.title) : null,
      hB ? loadFullWikiArticle(hB.host, hB.title) : null
    ]);

    const sumA = artA ? splitIntoSentences(artA.extract).slice(0, 2).join(' ') : (useID ? 'Belum ada ringkasan terverifikasi.' : 'No overview found.');
    const sumB = artB ? splitIntoSentences(artB.extract).slice(0, 2).join(' ') : (useID ? 'Belum ada ringkasan terverifikasi.' : 'No overview found.');
    const titleA = artA?.title || aClean;
    const titleB = artB?.title || bClean;

    if (artA) {
      updateMeta({
        lastTopicTitle: artA.title,
        lastWikiHost: artA.host,
        lastSummaryUrl: artA.url,
        shownSections: ['Overview'],
        shownParas: [0],
        contextKind: 'wiki',
        contextData: null
      });
    }

    return {
      text: `**⚖️ ${titleA} vs. ${titleB}**\n\n• **${titleA}:** ${sumA}\n\n• **${titleB}:** ${sumB}\n\n${useID ? 'Mau bedah lebih dalam salah satunya?' : 'Want to go deeper into either one?'}`,
      link: artA?.url || artB?.url || null,
      followups: useID
        ? [`Bahas lebih dalam soal ${titleA}`, `Bahas lebih dalam soal ${titleB}`, 'Jelasin lebih singkat & simpel']
        : [`Go deeper on ${titleA}`, `Go deeper on ${titleB}`, 'Explain that more simply']
    };
  }

  function handleSimplerRecap(useID) {
    const disc = getBubbleState();
    const lastBot = [...(disc.messages || [])].reverse().find((m) => m.role === 'assistant');
    if (!lastBot || !lastBot.text) return null;
    const plain = lastBot.text.replace(/\*\*/g, '').replace(/\*/g, '').replace(/•\s*/g, '');
    const sents = splitIntoSentences(plain).filter((s) => !/^(Overview|Gambaran|Next Angles|Continue Exploring|Lanjut Bedah|Want to|Mau )/i.test(s));
    if (!sents.length) return null;
    const shortBullets = sents.slice(0, 3).map((s) => `• ${s.length > 155 ? s.slice(0, 152).trim() + '…' : s}`);
    const topic = disc.meta?.lastTopicTitle || (useID ? 'Topik Tadi' : 'That Topic');
    return {
      text: `**${useID ? `Versi Simpel (${topic}):` : `In Plain Terms (${topic}):`}**\n\n${shortBullets.join('\n')}`,
      followups: useID
        ? ['Lanjut bahas bagian berikutnya', `Kasih sudut pandang kontra soal ${topic}`]
        : ['Continue to the next angle', `Play devil’s advocate on ${topic}`]
    };
  }

  // Constructive, non-deflecting synthesis for purely subjective / philosophical / personal prompts
  function buildOpenDiscussionReply(raw, useID, meta) {
    const clean = raw.replace(/[?!]+$/, '').trim();
    const isAdvice = /\b(how do i|how to|tips|advice|bored|stuck|focus|consistent|habit|cara|tips|saran|bosen|bosan|bingung|fokus|konsisten|malas|males)\b/i.test(raw);
    const active = meta.lastTopicTitle;

    updateMeta({ contextKind: 'open', contextData: { prompt: clean } });

    if (isAdvice) {
      if (useID) {
        return {
          text: [
            `**💡 Cara Praktis Soal “${clean}”:**`,
            '',
            '1. **Kecilkan Langkah Pertama:** Turunkan target awal jadi versi 5 menit — biasanya yang bikin macet itu mulai, bukan mengerjakannya.',
            '2. **Ubah Lingkungan, Bukan Niat:** Ganti tempat duduk, nyalakan audio ambient di **🎧 Vibes**, atau jauhkan hal yang paling sering bikin terdistraksi.',
            '3. **Pilih 1 Hal yang Seru Dulu:** Jangan langsung yang paling berat — mulai dari bagian kecil yang bikin kamu penasaran.',
            '',
            'Di kasusmu sekarang, bagian mana yang paling terasa menghambat — bingung mulai dari mana, cepat bosan, atau terlalu banyak pilihan?'
          ].join('\n'),
          followups: ['Bingung mulai dari mana', 'Cepat bosan di tengah jalan', 'Rekomendasi tontonan atau musik buat reset mood']
        };
      }
      return {
        text: [
          `**💡 Practical Ways Into “${clean}”:**`,
          '',
          '1. **Shrink the starting line:** Cut the first step down to a 5-minute version — starting is almost always harder than continuing.',
          '2. **Change the room, not your willpower:** Switch spots, put on background sound in **🎧 Vibes**, and remove the biggest friction.',
          '3. **Follow curiosity first:** Pick the smallest piece that actually feels interesting right now to build momentum.',
          '',
          'What’s tripping you up most right now — starting, staying interested halfway through, or too many options at once?'
        ].join('\n'),
        followups: ['Hard to get started', 'Getting bored halfway through', 'Recommend something to watch or listen to']
      };
    }

    if (useID) {
      return {
        text: [
          `**💭 Menanggapi “${clean}”${active ? ` *(${active})*` : ''}:**`,
          '',
          '• **Sudut Pandang Pertama (Inti):** Biasanya hal seperti ini terasa kuat karena menyentuh kontras antara apa yang kita harapkan vs kenyataan yang terjadi.',
          '• **Sudut Pandang Kedua (Lebih Dalam):** Kalau ditarik mundur, konteks, kebiasaan, dan waktu sering bikin jawabannya tidak hitam-putih.',
          '',
          'Menurutmu sendiri, kamu lebih condong ke sisi mana — atau ada contoh nyata yang lagi kamu pikirkan?'
        ].join('\n'),
        followups: active
          ? ['Lanjut bahas bagian berikutnya', `Kasih sudut pandang kontra soal ${active}`, 'Jelasin lebih singkat & simpel']
          : ['Kasih contoh konkretnya', 'Rekomendasi film atau musik terkait', 'Bantu brainstorm ide cerita']
      };
    }

    return {
      text: [
        `**💭 Unpacking “${clean}”${active ? ` *(${active})*` : ''}:**`,
        '',
        '• **First Angle (The Tension):** Questions like this stick with us because there’s a real pull between the obvious answer and what actually feels true in practice.',
        '• **Second Angle (Zooming Out):** Context and timing usually flip the answer — what works in one season or mood can backfire in another.',
        '',
        'Which side do you lean toward right now — or do you have a specific example in mind we can dissect?'
      ].join('\n'),
      followups: active
        ? ['Continue to the next angle', `Play devil’s advocate on ${active}`, 'Explain that more simply']
        : ['Give me a concrete example', 'Recommend something to watch or listen to', 'Help me brainstorm a story idea']
    };
  }

  async function askBuiltInCompanion(userMsg) {
    const raw = String(userMsg || '').trim();
    const low = normalizeText(raw);
    const useID = isIndonesianText(raw);
    const meta = getBubbleState().meta;

    // 1. Casual greetings & short reactions
    if (/^(hi|hey|hello|yo|sup|halo|hai|pagi|siang|sore|malam|good morning|good evening|thanks|thank you|thx|makasih|terima kasih|ok|okay|oke|sip|mantap|nice|cool|keren|wkwk+|haha+|test|testing)[!?. ]*$/i.test(low)) {
      return {
        text: useID
          ? 'Halo! Mau bahas apa nih? Bisa tanya soal film, sejarah, pertanyaan sehari-hari, pilihan A vs B, rekomendasi tontonan/lagu/makanan, atau brainstorm ide cerita!'
          : 'Hey! What’s on your mind? Ask about a movie, history event, why/how question, A-vs-B decision, watch/music/food picks, or a story idea!',
        followups: STARTER_PROMPTS.slice(0, 3)
      };
    }

    // 2. App-triggered structured prompts
    if (/^Question about today[’']s news:/i.test(raw)) return handleTodayNewsQuestion(raw, useID);
    if (/3-bullet\s+tl;?dr|Let['’]s discuss this (?:news story|article|fascinating article)|Explain the deeper background/i.test(raw)) {
      return handleArticleOrTldr(raw, useID);
    }
    if (/^Break down this matchup:|talk tactics for |^Teach me .+ like a fun friend/i.test(raw)) {
      const spReply = await handleMatchupOrSports(raw, useID);
      if (spReply) return spReply;
    }
    if (/^Help me decide what to order at |comfort meal right now/i.test(raw)) {
      return handleFoodContinuation(raw, useID);
    }
    if (/^Act as my Solo TTRPG Co-GM/i.test(raw)) return handleTtrpgCoGm(raw, useID);
    if (/^Based on my Taste Profile below/i.test(raw)) return handleInAppRecommend('recommend movie', useID, 0);

    // 3. "Explain simpler / ELI5"
    if (/explain.*simpl|eli5|in plain|shorter|jelasin.*simpel|lebih singkat|singkat.*simpel|maksudnya apa|gak ngerti/i.test(low)) {
      const simple = handleSimplerRecap(useID);
      if (simple) return simple;
    }

    // 4. Live In-App Recommendations & "Show 3 more picks" continuation
    if (meta.contextKind === 'recs' && /more picks|3 rekomendasi lagi|pilihan lain|lagi|different vibe|vibe yang berbeda/i.test(low)) {
      const prev = meta.contextData || {};
      const nextRec = handleInAppRecommend(prev.originalPrompt || raw, useID, prev.offset || 3);
      if (nextRec) return nextRec;
    }
    if (/\b(recommend|recommendation|rekomendasi|rekomendasiin|what should i watch|what should i listen|what should i eat|mau nonton apa|mau makan apa|dengerin lagu apa)\b/i.test(low)) {
      const rec = handleInAppRecommend(raw, useID, 0);
      if (rec) return rec;
    }

    // 5. Active mode continuations (Brainstorm / Food / TTRPG)
    if (/brainstorm|story idea|writing idea|creative idea|ide cerita|bikin cerita|ide kreatif|mulai ide cerita baru|start a fresh story idea/i.test(low) && !/about |tentang /.test(low)) {
      updateMeta({ contextKind: 'brainstorm', contextData: { stage: 0 } });
      return handleBrainstormContinuation(raw, useID, 0);
    }
    if (meta.contextKind === 'brainstorm' && /vibe|misteri|mystery|city|kota|karakter|character|adegan|scene|twist|kejutan|rival|ally|sekutu|cozy|noir|sci-fi|nusantara|lanjut|continue|next/i.test(low)) {
      return handleBrainstormContinuation(raw, useID, 1);
    }
    if (meta.contextKind === 'food' && /warm|broth|spicy|crispy|coffee|pastry|sweet|hangat|berkuah|pedas|gurih|camilan|kopi|santai|drink|minuman|pair/i.test(low)) {
      return handleFoodContinuation(raw, useID);
    }
    if (meta.contextKind === 'ttrpg' && /twist|kejutan|npc|karakter|aksi|action|pilihan|options|lanjut|continue/i.test(low)) {
      return handleTtrpgCoGm(raw, useID);
    }

    // 6. Decision queries ("Should I X or Y?", "Mending X atau Y?", "Bagusan X atau Y?")
    const decMatch = raw.match(/(?:should i(?:\s+(?:learn|buy|play|watch|pick|choose|try|get|eat|drink))?|mending(?:\s+(?:beli|belajar|main|nonton|pilih|makan|minum))?|bagusan|pilih mana|choose between)\s+(.+?)\s+(?:or|atau|vs\.?)\s+(.+)/i);
    if (decMatch) {
      const dec = await handleDecision(decMatch[1], decMatch[2], raw, useID);
      if (dec) return dec;
    }

    // 6B. Personal advice / motivation / boredom prompts — answer constructively BEFORE Wikipedia!
    if (/\b(biar gak|supaya gak|biar tidak|supaya tidak|gampang bosen|cepat bosan|lagi bosan|lagi bosen|lagi bingung|tips biar|cara biar|how do i stop feeling|i feel bored|i'm bored|im bored|feel stuck|stay consistent|stay focused|stay motivated)\b/i.test(low)) {
      return buildOpenDiscussionReply(raw, useID, meta);
    }

    // 7. Counterpoint / Devil's advocate on active topic
    if (/devil'?s advocate|counterpoint|other side|debate|sudut pandang berbeda|sudut pandang kontra|sisi lain|kontra/i.test(low) && meta.lastTopicTitle) {
      const topic = meta.lastTopicTitle;
      return {
        text: useID
          ? `**Sisi Kontra soal ${topic}:**\n\n• **Narasi populer:** Ringkasan umum sering menyederhanakan cerita jadi hitam-putih.\n• **Pertanyaan kritis:** Siapa yang paling diuntungkan dari narasi itu, faktor kecil apa yang sering terlewat, dan apa harga tersembunyinya?\n• **Cermin masa kini:** Kalau kejadian yang sama berlangsung hari ini, apakah kesimpulan orang bakal berbeda?\n\nBagian mana dari **${topic}** yang paling bikin kamu ragu atau tidak setuju?`
          : `**Counter-angle on ${topic}:**\n\n• **The default reading:** Popular summaries flatten complex motives into one simple narrative.\n• **The sharper lens:** Ask who benefited from that framing, what quiet factors get left out, and what hidden cost came with the outcome.\n• **Modern test:** If this happened today under current incentives, would people judge it the exact same way?\n\nWhich claim about **${topic}** do you push back on most?`,
        followups: useID
          ? ['Lanjut bahas bagian berikutnya', 'Jelasin lebih singkat & simpel', 'Mulai topik baru']
          : ['Continue to the next angle', 'Explain that more simply', 'Start a fresh topic']
      };
    }

    // 8. Comparison queries ("Compare X vs Y", "difference between X and Y", "beda X dan Y")
    const compMatch = raw.match(/(?:compare|difference between|beda(?:nya)?|bandingkan)\s+(.+?)\s+(?:vs\.?|and|with|or|dan|dengan|sama)\s+(.+)/i)
      || raw.match(/^([A-Za-z0-9\s-]{2,35})\s+vs\.?\s+([A-Za-z0-9\s-]{2,35})$/i);
    if (compMatch) {
      const cmp = await handleComparison(compMatch[1], compMatch[2], useID);
      if (cmp) return cmp;
    }

    // 9. TRUE MULTI-TURN CONTINUATION on the active Wikipedia topic
    const isContinueCmd = /^(continue|more|next|go on|keep going|what else|tell me more|continue to the next angle|lanjut|lanjutin|teruskan|terus|apa lagi|selanjutnya|lanjut bahas bagian berikutnya)[!?. ]*$/i.test(low);
    const hasActiveWiki = Boolean(meta.lastTopicTitle && (meta.contextKind === 'wiki' || meta.contextKind === 'article'));

    if (hasActiveWiki) {
      const art = await loadFullWikiArticle(meta.lastWikiHost || 'en.wikipedia.org', meta.lastTopicTitle).catch(() => null);
      if (art && art.chunks.length) {
        if (isContinueCmd) {
          const next = pickNextUnseenSection(art, meta.shownSections, meta.shownParas);
          if (next) {
            const newSecs = Array.from(new Set([...(meta.shownSections || []), next.section]));
            const newParas = Array.from(new Set([...(meta.shownParas || []), ...next.chunks.map((c) => c.idx)]));
            updateMeta({ shownSections: newSecs, shownParas: newParas });
            return {
              text: `**${art.title} — ${next.section}**\n\n${next.chunks.map((c) => c.text).join('\n\n')}`,
              link: art.url,
              followups: buildWikiFollowups(art, newSecs, useID)
            };
          }
        }

        const mentionsCurrent = low.includes(normalizeText(art.title).replace(/\s*\([^)]+\)/, '').trim());
        const explicitSectionMatch = art.sections.some((s) => s.length >= 4 && low.includes(normalizeText(s)));
        const hasPronounRef = /\b(it|he|she|they|him|her|them|that|this|the movie|the film|the ending|the scene|nya|dia|mereka|filmnya|ceritanya|akhirnya|bagian)\b/i.test(low);
        const qBaseTokens = tokenizeKeywords(raw);
        const artTextNorm = normalizeText(art.chunks.map((c) => c.text).join(' '));
        const hasTopicBaseOverlap = qBaseTokens.length > 0 && qBaseTokens.some((tk) => tokenMatchesText(tk, artTextNorm));
        const soundsLikeFollowup = mentionsCurrent || explicitSectionMatch || hasPronounRef
          || (hasTopicBaseOverlap && /^(why|how|who|when|where|what|did|does|was|were|is|are|tell me about|bahas bagian|lanjut ke|siapa|kenapa|kapan|gimana|apa|apakah|berapa)\b/i.test(low));

        if (soundsLikeFollowup) {
          const best = findBestArticleAnswer(art, raw, meta.shownParas, meta.shownSections);
          // Require actual base-keyword match (unless explicit section or pronoun reference!) so a brand-new question ("Why is the sky blue?") never gets trapped in the previous article!
          const matchedBaseInBest = best && qBaseTokens.some((tk) => tokenMatchesText(tk, normalizeText(best.chunks.map((c) => c.text).join(' '))));
          if (best && (explicitSectionMatch || (hasPronounRef && best.score >= 4.0) || (mentionsCurrent && best.score >= 2.5) || (matchedBaseInBest && best.score >= 6.5))) {
            const newSecs = Array.from(new Set([...(meta.shownSections || []), best.section]));
            const newParas = Array.from(new Set([...(meta.shownParas || []), ...best.chunks.map((c) => c.idx)]));
            updateMeta({ shownSections: newSecs, shownParas: newParas });
            return {
              text: `**${art.title} — ${best.section}**\n\n${best.chunks.map((c) => c.text).join('\n\n')}`,
              link: art.url,
              followups: buildWikiFollowups(art, newSecs, useID)
            };
          }
        }
      }
    }

    // 10. Live Verified Wikipedia Full-Article Lookup + Direct Question-Targeted Answer
    const topicQuery = extractCoreTopic(raw);
    const tokens = tokenizeKeywords(topicQuery);

    if (tokens.length >= 1) {
      const minScore = tokens.length >= 5 ? 56 : tokens.length >= 3 ? 50 : 46;
      let wHit = await searchVerifiedWiki(topicQuery, useID, minScore, raw, raw);

      if (!wHit && meta.lastTopicTitle && tokens.length <= 4) {
        const bridged = `${meta.lastTopicTitle.replace(/\s*\([^)]+\)/, '')} ${topicQuery}`;
        wHit = await searchVerifiedWiki(bridged, useID, 52, `${meta.lastTopicTitle} ${raw}`);
      }

      if (wHit) {
        const art = await loadFullWikiArticle(wHit.host, wHit.title);
        if (art.type !== 'disambiguation' && art.chunks.length) {
          const isSpecificQ = /\?|^(who|what|why|when|where|how|did|does|was|is|are|siapa|apa|kenapa|kapan|dimana|gimana|bagaimana|apakah)\b|\b(ending|oscar|award|director|cast|rules|tactics|cause|collapse|pemeran|sutradara|akhir|penyebab)\b/i.test(raw);
          const targeted = isSpecificQ ? findBestArticleAnswer(art, raw, [], []) : null;
          const fallbackNext = !targeted ? pickNextUnseenSection(art, ['Overview'], [0]) : null;
          const deep = targeted || fallbackNext;

          const shownSecs = ['Overview', ...(deep ? [deep.section] : [])];
          const shownParas = [0, ...(deep ? deep.chunks.map((c) => c.idx) : [])];
          updateMeta({
            lastTopicTitle: art.title,
            lastWikiHost: wHit.host,
            lastSummaryUrl: art.url,
            shownSections: shownSecs,
            shownParas,
            contextKind: 'wiki',
            contextData: null
          });

          const parts = [`**${art.title}**${art.desc ? ` — ${art.desc}` : ''}`];
          if (targeted && targeted.section !== 'Overview') {
            parts.push('', `**${targeted.section}:**\n${targeted.chunks.map((c) => c.text).join('\n\n')}`);
            if (art.extract) parts.push('', `**${useID ? 'Ringkasan Umum:' : 'Quick Context:'}**\n${splitIntoSentences(art.extract).slice(0, 2).join(' ')}`);
          } else {
            if (art.extract) parts.push('', `**${useID ? 'Gambaran Utama:' : 'Overview:'}**\n${art.extract}`);
            if (deep && deep.section !== 'Overview') {
              parts.push('', `**${deep.section}:**\n${deep.chunks.map((c) => c.text).join('\n\n')}`);
            }
          }

          const unseenAngles = art.sections.filter((s) => !shownSecs.includes(s)).slice(0, 5);
          if (unseenAngles.length) {
            parts.push('', `**${useID ? 'Lanjut Bedah:' : 'Continue Exploring:'}** ${unseenAngles.join(' · ')}`);
          }

          return { text: parts.join('\n'), link: art.url, followups: buildWikiFollowups(art, shownSecs, useID) };
        }
      }

      // 11. Context-enriched Live Web/News Lookup
      const webQuery = (meta.lastTopicTitle && tokens.length <= 3) ? `${meta.lastTopicTitle.replace(/\s*\([^)]+\)/, '')} ${topicQuery}` : topicQuery;
      const webSnips = await fetchLiveWebSnippets(webQuery, useID, 4);
      const relevantWeb = webSnips.filter((it) => {
        const hay = normalizeText(`${it.title || ''} ${it.snippet || ''}`);
        const hitCount = tokens.filter((tk) => tokenMatchesText(tk, hay)).length;
        return hitCount >= Math.min(2, tokens.length);
      }).slice(0, 3);

      if (relevantWeb.length) {
        updateMeta({
          lastTopicTitle: topicQuery,
          contextKind: 'article',
          contextData: { title: relevantWeb[0].title, body: relevantWeb[0].snippet }
        });
        const lines = relevantWeb.map((it) => `• **${it.title}**${it.host ? ` *(${it.host})*` : ''}${it.snippet ? ` — ${it.snippet}` : ''}`);
        return {
          text: (useID
            ? `**🔎 Hasil Live untuk “${topicQuery}”:**\n\n${lines.join('\n')}`
            : `**🔎 Live Results for “${topicQuery}”:**\n\n${lines.join('\n')}`),
          link: relevantWeb[0].url || null,
          followups: useID
            ? [`Bahas latar belakang ${topicQuery}`, 'Jelasin lebih singkat & simpel', 'Mulai topik baru']
            : [`Background on ${topicQuery}`, 'Explain that more simply', 'Start a fresh topic']
        };
      }
    }

    // 12. Constructive open-ended discussion reply (NEVER dumps an API-key excuse wall!)
    return buildOpenDiscussionReply(raw, useID, meta);
  }

  function cleanDisplayLabel(rawPrompt) {
    const t = String(rawPrompt || '').trim();
    const tldr = t.match(/3-bullet\s+tl;?dr[^"]*["“]([^"”]+)["”]/i);
    if (tldr) return `⚡ TL;DR: “${tldr[1]}”`;
    const disc = t.match(/Let['’]s discuss this (?:news story|article|fascinating article)[^"]*["“]([^"”]+)["”]/i);
    if (disc) return `💬 Discuss: “${disc[1]}”`;
    const newsQ = t.match(/^Question about today[’']s news:\s*([^\n]+)/i);
    if (newsQ) return `🗞 ${newsQ[1].trim()}`;
    return t;
  }

  async function sendMessage(rawText) {
    const text = (rawText || '').trim();
    if (!text || ui.sending) return;

    const disc = getBubbleState();
    const displayText = cleanDisplayLabel(text);
    ui.sending = true;
    S.mutate((s) => {
      if (!s.discussion) s.discussion = disc;
      s.discussion.messages.push({ role: 'user', text: displayText, rawPrompt: text });
    });
    renderBubble();

    try {
      let reply = null;
      // Tier 1: Saved Free Cloud API Key (Gemini / Groq / OpenRouter)
      if (disc.apiKey && disc.apiKey.trim()) {
        try {
          reply = await askCloudAI(disc.messages, disc.provider || 'gemini', disc.apiKey, disc.model);
        } catch (err) {
          const fallback = await askBuiltInCompanion(text);
          reply = {
            text: `⚠️ AI key error (${err.message}). Answered with built-in engine:\n\n` + fallback.text,
            link: fallback.link || null,
            followups: fallback.followups || []
          };
        }
      }
      // Tier 2: Zero-Key Chrome Built-in On-Device AI (if browser supports it)
      if (!reply && ui.localAiReady) {
        reply = await tryLocalBrowserAI(disc.messages);
      }
      // Tier 3: Smart Built-in Q&A, Recommender, Decision & Multi-Turn Engine
      if (!reply) {
        reply = await askBuiltInCompanion(text);
      }

      S.mutate((s) => {
        s.discussion.messages.push({
          role: 'assistant',
          text: reply.text,
          link: reply.link || null,
          followups: reply.followups || []
        });
        s.xp.mind += 5;
      });
    } finally {
      ui.sending = false;
      renderBubble();
      scrollChatToBottom();
    }
  }

  function formatBubbleText(str) {
    return esc(str)
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>')
      .replace(/\n/g, '<br />');
  }

  function scrollChatToBottom() {
    const body = document.getElementById('bubble-messages');
    if (body) body.scrollTop = body.scrollHeight;
  }

  function ensureBubbleRoot() {
    let root = document.getElementById('discussion-bubble-root');
    if (!root) {
      root = document.createElement('div');
      root.id = 'discussion-bubble-root';
      document.body.appendChild(root);
    }
    return root;
  }

  function renderBubble() {
    const root = ensureBubbleRoot();
    const disc = getBubbleState();
    const hasKey = Boolean(disc.apiKey && disc.apiKey.trim());
    const provKey = AI_PROVIDERS[disc.provider] ? disc.provider : 'gemini';
    const provCfg = AI_PROVIDERS[provKey];

    const topBtn = document.getElementById('btn-top-discuss');
    if (topBtn) {
      topBtn.classList.toggle('is-open', ui.open);
      if (!topBtn.dataset.bubbleBound) {
        topBtn.dataset.bubbleBound = '1';
        topBtn.addEventListener('click', () => {
          ui.open = !ui.open;
          renderBubble();
          if (ui.open) scrollChatToBottom();
        });
      }
    }

    if (!ui.open) {
      root.innerHTML = '';
      return;
    }

    const msgsHTML = disc.messages.map((m, idx) => {
      const isLast = idx === disc.messages.length - 1;
      return `
        <div class="bubble-msg ${m.role === 'user' ? 'msg-user' : 'msg-bot'}">
          <div class="bubble-msg-text">${formatBubbleText(m.text)}</div>
          ${m.link ? `<a class="ext-link-sm" href="${esc(m.link)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;margin-top:6px;">Read source article ↗</a>` : ''}
          ${isLast && m.role === 'assistant' && Array.isArray(m.followups) && m.followups.length ? `
            <div class="bubble-followups">
              ${m.followups.map((f) => `<button type="button" class="bubble-chip" data-followup="${esc(f)}">${esc(f)}</button>`).join('')}
            </div>
          ` : ''}
        </div>
      `;
    }).join('');

    const statusLine = hasKey
      ? `${provCfg.label.split(' (')[0]} (${esc(disc.model)})`
      : ui.localAiReady
      ? 'On-Device Chrome AI Active (Zero Key)'
      : (disc.meta?.lastTopicTitle ? `Thread: ${esc(disc.meta.lastTopicTitle)}` : 'Smart Q&A · Free AI keys supported in ⚙️');

    root.innerHTML = `
      <div class="bubble-panel ${ui.expanded ? 'expanded' : ''}" role="dialog" aria-label="Discussion Bubble">
        <div class="bubble-header">
          <div>
            <div style="font-weight:700;font-size:15.5px;">💬 Deep Discussion Bubble</div>
            <div style="font-size:11px;color:var(--text-muted);">${statusLine}</div>
          </div>
          <div style="display:flex;gap:5px;align-items:center;">
            <button class="btn btn-ghost btn-xs" id="bubble-lang-btn" title="Switch Bubble Language (Auto / EN / ID)">${ui.replyLang === 'id' ? '🇮🇩 ID' : ui.replyLang === 'en' ? '🇬🇧 EN' : '🌐 Auto'}</button>
            <button class="btn btn-ghost btn-xs" id="bubble-save-spark" title="Save this discussion to Creative Studio">→ Spark</button>
            <button class="btn btn-ghost btn-xs" id="bubble-new" title="Start fresh discussion">New</button>
            <button class="btn btn-ghost btn-xs" id="bubble-settings-btn" title="AI Provider Settings">⚙️</button>
            <button class="btn btn-ghost btn-xs" id="bubble-expand" title="Expand / Compact">${ui.expanded ? '↙' : '⤢'}</button>
            <button class="btn btn-ghost btn-xs" id="bubble-close" title="Minimize">✕</button>
          </div>
        </div>

        ${ui.showSettings ? `
          <form id="bubble-settings-form" class="bubble-settings">
            <div style="font-size:12.5px;font-weight:700;">Optional: Connect a Free AI Key (Unlimited Chat)</div>
            <div class="text-muted" style="font-size:11.5px;">
              Get a free key from <a class="ext-link-sm" href="${esc(provCfg.keyUrl)}" target="_blank" rel="noopener noreferrer">${esc(provCfg.label)} ↗</a> — stored only in your browser.
            </div>
            <div class="inline-form">
              <select class="select" name="provider" id="bubble-provider-sel" style="flex:1;">
                ${Object.entries(AI_PROVIDERS).map(([k, v]) => `<option value="${k}" ${provKey === k ? 'selected' : ''}>${esc(v.label)}</option>`).join('')}
              </select>
            </div>
            <input class="input" type="password" name="apiKey" value="${esc(disc.apiKey || '')}" placeholder="${esc(provCfg.placeholder)} (leave empty for built-in mode)" />
            <div class="inline-form">
              <select class="select" name="model" style="flex:1;">
                ${provCfg.models.map((m) => `<option value="${esc(m)}" ${disc.model === m ? 'selected' : ''}>${esc(m)}</option>`).join('')}
              </select>
              <button class="btn btn-primary btn-xs" type="submit">Save</button>
            </div>
          </form>
        ` : ''}

        <div class="bubble-messages" id="bubble-messages">
          ${msgsHTML}
          ${ui.sending ? `<div class="bubble-msg msg-bot"><div class="bubble-msg-text">Thinking…</div></div>` : ''}
        </div>

        <form id="bubble-input-form" class="bubble-input-bar">
          <textarea class="input bubble-textarea" id="bubble-input" rows="2" placeholder="Ask any question, compare A vs B, ask for recs, or say 'more / lanjut'..." ${ui.sending ? 'disabled' : ''}></textarea>
          <button class="btn btn-primary btn-sm" type="submit" ${ui.sending ? 'disabled' : ''}>Send</button>
        </form>
      </div>
    `;

    root.querySelector('#bubble-lang-btn').addEventListener('click', () => {
      ui.replyLang = ui.replyLang === 'auto' ? 'id' : ui.replyLang === 'id' ? 'en' : 'auto';
      renderBubble();
      if (window.AtelierUI) window.AtelierUI.toast(`Discussion language: ${ui.replyLang === 'id' ? '🇮🇩 Bahasa Indonesia' : ui.replyLang === 'en' ? '🇬🇧 English' : '🌐 Auto EN/ID'}`);
    });
    root.querySelector('#bubble-close').addEventListener('click', () => { ui.open = false; renderBubble(); });
    root.querySelector('#bubble-expand').addEventListener('click', () => { ui.expanded = !ui.expanded; renderBubble(); scrollChatToBottom(); });
    root.querySelector('#bubble-settings-btn').addEventListener('click', () => { ui.showSettings = !ui.showSettings; renderBubble(); });

    root.querySelector('#bubble-new').addEventListener('click', () => {
      ui.localAiSession = null;
      S.mutate((s) => {
        s.discussion.meta = defaultMeta();
        s.discussion.messages = [{
          role: 'assistant',
          text: 'Fresh page! Ask any question — a movie, history event, everyday why/how, decision ("A or B"), or recommendation.',
          followups: STARTER_PROMPTS
        }];
      });
      renderBubble();
    });

    root.querySelector('#bubble-save-spark').addEventListener('click', () => {
      const recent = disc.messages.slice(-4).map((m) => `${m.role === 'user' ? 'Me' : 'Notes'}: ${m.text.slice(0, 180)}`).join(' | ');
      S.mutate((s) => {
        s.sparks.unshift({
          id: S.uid('spk'),
          text: recent,
          medium: 'Writing',
          source: disc.meta?.lastTopicTitle ? `Discussion: ${disc.meta.lastTopicTitle}` : 'Discussion Bubble',
          date: S.todayISO()
        });
        s.xp.craft += 10;
      });
      if (window.AtelierUI) window.AtelierUI.toast('Saved discussion notes to Creative Studio (+10 Craft pts)!');
    });

    if (ui.showSettings) {
      root.querySelector('#bubble-provider-sel')?.addEventListener('change', (e) => {
        const nextProv = e.target.value;
        S.mutate((s) => {
          s.discussion.provider = nextProv;
          s.discussion.model = AI_PROVIDERS[nextProv].models[0];
        });
        renderBubble();
      });
      root.querySelector('#bubble-settings-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const prov = fd.get('provider') || 'gemini';
        S.mutate((s) => {
          s.discussion.provider = prov;
          s.discussion.apiKey = fd.get('apiKey').trim();
          s.discussion.model = fd.get('model');
        });
        ui.showSettings = false;
        renderBubble();
        if (window.AtelierUI) window.AtelierUI.toast(disc.apiKey ? `${AI_PROVIDERS[prov].label.split(' (')[0]} AI enabled!` : 'Switched to built-in Q&A mode.');
      });
    }

    root.querySelectorAll('[data-followup]').forEach((b) => {
      b.addEventListener('click', () => sendMessage(b.dataset.followup));
    });

    const inputEl = root.querySelector('#bubble-input');
    inputEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessage(inputEl.value);
      }
    });

    root.querySelector('#bubble-input-form').addEventListener('submit', (e) => {
      e.preventDefault();
      sendMessage(inputEl.value);
    });

    scrollChatToBottom();
  }

  function openWithPrompt(promptText) {
    ui.open = true;
    renderBubble();
    if (promptText) {
      sendMessage(promptText);
    }
  }

  function openSettings() {
    ui.open = true;
    ui.showSettings = true;
    renderBubble();
  }

  window.AtelierBubble = {
    init: renderBubble,
    openWithPrompt,
    openSettings
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', renderBubble);
  } else {
    renderBubble();
  }
})();

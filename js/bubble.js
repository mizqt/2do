/* =========================================================
   My Atelier — Deep Discussion Bubble (v3 — Direct Q&A + True Continuation)
   - Zero-key Grounded Research & Multi-Turn Discussion Engine:
     1. Full-article plain-text paragraph Q&A (answers specific questions
        like "why did Fletcher throw a chair?" or "what happened at the end?")
     2. Persistent multi-turn memory (`disc.meta`) with unseen-section tracking
        so "lanjut / more / continue" & follow-up chips always move forward
     3. Real interactive continuations for Brainstorming, Food, TTRPG Co-GM,
        News/TL;DR, Sports Matchups, Comparisons (X vs Y), and Simpler/ELI5
     4. Strict Wikipedia relevance gate + two-pass noun search + live web search
   - Optional Full Gemini AI Chat (`gemini-3.8-flash`) with your own free key
   ========================================================= */

(function () {
  const S = window.AtelierStore;
  const esc = S.escapeHTML;

  const STARTER_PROMPTS = [
    'Let’s discuss the themes & ending of Whiplash',
    'Explain why the Bronze Age Collapse happened',
    'Help me brainstorm a short story idea',
    'Bahas sejarah Majapahit & jalur rempah Nusantara dong'
  ];

  const GEMINI_MODELS = [
    'gemini-3.8-flash',
    'gemini-3.7-flash',
    'gemini-3.6-flash',
    'gemini-2.5-flash'
  ];

  const ui = {
    open: false,
    expanded: false,
    showSettings: false,
    sending: false,
    replyLang: 'auto', // 'auto' | 'en' | 'id'
    articleCache: {}   // "host::title" -> { title, desc, url, chunks: [{section, text}], sections: [] }
  };

  function isIndonesianText(str) {
    if (ui.replyLang === 'id') return true;
    if (ui.replyLang === 'en') return false;
    const low = ` ${String(str || '').toLowerCase()} `;
    const idWords = /\b(apa|siapa|kenapa|mengapa|bagaimana|gimana|jelasin|jelaskan|bahas|cerita|ceritain|sejarah|berita|dong|yuk|tolong|kasih|bikin|rekomendasi|makanan|yang|dan|atau|dengan|untuk|dari|tentang|menurutmu|menurutku|aku|saya|kamu|bisa|tidak|gak|nggak|ga|banget|hari ini|halo|hai|makasih|terima kasih|terus|lanjut|lagi|simpel|sederhana|singkat|pemeran|sutradara|alur|beda|bedanya|bandingkan|pengen|pedas|hangat|berkuah|misteri|tokoh|karakter|akhir|menang)\b/i;
    return idWords.test(low);
  }

  function defaultMeta() {
    return {
      lastTopicTitle: null,
      lastWikiHost: 'en.wikipedia.org',
      lastSummaryUrl: null,
      shownSections: [],
      shownParas: [],
      contextKind: null, // 'wiki' | 'article' | 'sports' | 'food' | 'brainstorm' | 'ttrpg'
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
            text: 'Hey! I’m your Atelier Discussion Bubble. Ask any specific question about a movie, history event, news story, sport, game, or story idea — and keep asking follow-ups to dig deeper (EN / ID).',
            followups: STARTER_PROMPTS
          }
        ],
        apiKey: '',
        model: 'gemini-3.8-flash',
        meta: defaultMeta()
      };
    }
    if (!st.discussion.meta) st.discussion.meta = defaultMeta();
    if (!Array.isArray(st.discussion.meta.shownSections)) st.discussion.meta.shownSections = [];
    if (!Array.isArray(st.discussion.meta.shownParas)) st.discussion.meta.shownParas = [];
    if (!st.discussion.model || st.discussion.model === 'gemini-3.5-flash' || st.discussion.model === 'gemini-2.5-pro') {
      st.discussion.model = 'gemini-3.8-flash';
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

  /* -------------------------------------------------------
     MODE A: Optional Full Gemini API (when user adds a key)
     ------------------------------------------------------- */
  async function askGeminiAPI(messages, apiKey, model) {
    const chosenModel = (model || 'gemini-3.8-flash').trim();
    const callModel = async (mName) => {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(mName)}:generateContent?key=${encodeURIComponent(apiKey.trim())}`;
      const contents = messages
        .filter((m) => m.role === 'user' || m.role === 'assistant')
        .slice(-16)
        .map((m) => ({
          role: m.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: m.rawPrompt || m.text }]
        }));

      const tasteCtx = window.AtelierTaste ? window.AtelierTaste.getTasteSummaryText() : '';
      const langHint = ui.replyLang === 'id'
        ? 'Reply in natural, warm, conversational Bahasa Indonesia.'
        : ui.replyLang === 'en'
        ? 'Reply in natural, warm English.'
        : 'The user speaks both English and Bahasa Indonesia. Automatically match whichever language the user writes in.';

      const payload = {
        systemInstruction: {
          parts: [{
            text: `You are a sharp, warm, direct discussion partner inside a personal studio app called My Atelier. ${langHint} Always answer the user's exact question directly first, keep continuity with earlier turns in the chat, then unpack context, craft, or counterpoints clearly and end with 1 crisp follow-up angle.`
              + (tasteCtx ? `\n\nUser's learned Taste Profile:\n${tasteCtx}` : '')
          }]
        },
        contents
      };

      return fetchJSON(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      }, 20000);
    };

    let data;
    try {
      data = await callModel(chosenModel);
    } catch (err) {
      if (chosenModel !== 'gemini-2.5-flash' && /404|not found|deprecated|invalid/i.test(String(err.message || ''))) {
        data = await callModel('gemini-2.5-flash');
      } else {
        throw err;
      }
    }

    const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text).join('\n') || 'I got an empty reply—try asking again!';
    const useID = isIndonesianText(messages[messages.length - 1]?.text || '');
    return {
      text,
      followups: useID
        ? ['Jelasin lebih dalam bagian paling pentingnya', 'Kasih sudut pandang berbeda / kontra', 'Jelasin lebih singkat & simpel']
        : ['Go deeper on the most important part', 'Play devil’s advocate on this', 'Explain that more simply']
    };
  }

  /* -------------------------------------------------------
     MODE B: Full-Article Q&A + Stateful Multi-Turn Companion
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
    'apa','siapa','kenapa','mengapa','bagaimana','gimana','kapan','dimana','mana','yang','dan','atau',
    'tapi','tetapi','karena','kalau','jika','bila','dengan','untuk','buat','dari','ke','di','pada',
    'tentang','soal','mengenai','bahas','jelasin','jelaskan','cerita','ceritain','ceritakan','kasih',
    'tolong','coba','dong','sih','nih','deh','kan','ya','yah','yuk','kok','lah','pun','nya','aku',
    'saya','gue','gw','kamu','lo','lu','dia','kita','kami','mereka','ini','itu','tersebut','ada',
    'tidak','gak','nggak','ga','bukan','bisa','boleh','mau','ingin','perlu','harus','sudah','udah',
    'lagi','masih','baru','banget','sekali','sangat','lebih','paling','juga','sama','cuma','hanya',
    'terus','lalu','kemudian','jadi','menurut','menurutmu','menurutku','kira','sekarang','hari','berita',
    'lanjut','lanjutin','teruskan','selanjutnya'
  ]);

  // Bilingual question-intent synonym expansion so EN & ID questions hit the exact right paragraph!
  const QA_SYNONYMS = [
    [/\b(ending|end|finale|akhir|tamat|closing|last scene)\b/i, ['final', 'ending', 'concludes', 'climax', 'last', 'festival', 'returns', 'finally']],
    [/\b(director|directed|sutradara|creator|created|pencipta|pembuat)\b/i, ['directed', 'director', 'written', 'created', 'filmmaker', 'founded', 'creator']],
    [/\b(cast|actor|actress|played|starring|stars|pemeran|aktor|aktris|main)\b/i, ['starring', 'stars', 'played', 'cast', 'portrayed', 'character']],
    [/\b(oscar|oscars|award|awards|won|win|menang|piala|penghargaan|juara)\b/i, ['won', 'award', 'awards', 'academy', 'oscar', 'nominated', 'champion', 'prize']],
    [/\b(why|cause|caused|reason|kenapa|mengapa|penyebab|alasan|jatuh|runtuh|collapse|fall)\b/i, ['because', 'caused', 'cause', 'due to', 'led to', 'result', 'collapse', 'decline', 'reason']],
    [/\b(when|year|date|kapan|tahun|berdiri|founded|released|rilis)\b/i, ['founded', 'released', 'established', 'began', 'century', 'born', 'premiered']],
    [/\b(how|works|rule|rules|cara|aturan|taktik|tactics|strategy|strategi)\b/i, ['rules', 'tactics', 'strategy', 'method', 'system', 'formation', 'played', 'offside', 'works']],
    [/\b(theme|themes|meaning|symbol|tema|makna|pesan|filosofi)\b/i, ['theme', 'themes', 'explores', 'symbol', 'meaning', 'obsession', 'critique', 'message']],
    [/\b(budget|box office|gross|money|biaya|pendapatan|laris)\b/i, ['budget', 'grossed', 'million', 'box office', 'revenue', 'cost']],
    [/\b(die|died|death|killed|meninggal|mati|wafat|tewas)\b/i, ['died', 'death', 'killed', 'assassinated', 'executed', 'passed away']]
  ];

  function tokenizeKeywords(str) {
    return String(str || '')
      .toLowerCase()
      .replace(/['’]s\b/g, '')
      .replace(/[^a-z0-9\u00c0-\u024f\s-]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 2 && !STOPWORDS.has(w));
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
    let cleaned = String(userMsg || '')
      .replace(/^(let['’]?s\s+discuss|discuss|tell me about|tell me more about|explain|what is|what are|what was|what were|what happened to|what happened in|what causes|who is|who was|who directed|who wrote|who won|who founded|who played|when did|when was|where is|where was|why did|why was|why do|why is|how does|how did|how do|how to|what do you think about|can we talk about|unpack|analyze|deep dive into|help me understand|give me a clear,?\s*practical guide and breakdown for:?|teach me|break down|bahas|jelasin|jelaskan|ceritain|ceritakan|apa itu|apa penyebab|apa arti|siapa itu|siapa sutradara|siapa pemeran|siapa pemenang|kapan|dimana|kenapa|mengapa|tolong bahas|tolong jelasin|gimana cara kerja|bagaimana cara kerja|gimana|bagaimana)\s+/i, '')
      .replace(/\b(the\s+)?(themes?|symbolism|ending|plot|meaning|history|story|cast|director|origin|causes?|legacy|impact|rules?|tactics?|strategy)(\s*(?:&|and)\s*(?:themes?|ending|plot|meaning|history|cast|craft|symbolism|rules?|tactics?))*\s+of\b/gi, '')
      .replace(/\b(work in|works in|working in|happen|happened|founded|released|created|invented|fall|fell|collapse|collapsed|win|won|like a fun friend.*|break down.*|explain the.*|dong|ya|sih|nih|tentang|secara lengkap|dari berbagai sudut pandang)\b/gi, ' ')
      .replace(/[?!."“”'&]/g, ' ')
      .replace(/^(the|of|about|on|in|for|a|an|di|ke|dari|soal|tentang)\s+/i, '')
      .replace(/\s{2,}/g, ' ')
      .trim();
    return cleaned;
  }

  function scoreWikiHit(hit, rawQuery, queryTokens, intentText = '') {
    if (!hit || !hit.title) return 0;
    const titleLow = hit.title.toLowerCase();
    const snipLow = stripHTML(hit.snippet || '').toLowerCase();
    const qLow = rawQuery.toLowerCase().trim();
    const intentLow = String(intentText || '').toLowerCase();

    if (/\(disambiguation\)/i.test(titleLow) || /may refer to:|topics referred to by the same term/i.test(snipLow)) {
      return -50;
    }

    let score = 0;
    if (titleLow === qLow) score = 96;
    else if (qLow.length >= 4 && (titleLow.includes(qLow) || qLow.includes(titleLow))) score = 82;
    else if (queryTokens.length) {
      let titleHits = 0;
      let snipHits = 0;
      queryTokens.forEach((tk) => {
        if (titleLow.includes(tk)) titleHits += 1;
        else if (snipLow.includes(tk)) snipHits += 1;
      });
      const titleRatio = titleHits / queryTokens.length;
      const totalRatio = (titleHits + snipHits * 0.65) / queryTokens.length;
      score = Math.round(titleRatio * 65 + totalRatio * 35);
    }

    const wantsFilm = /\b(film|movie|ending|plot|themes|director|cast|scene|cinema|series|show|anime|sutradara|pemeran|alur|oscar|fletcher)\b/i.test(intentLow);
    const wantsMusic = /\b(album|song|single|soundtrack|ost|track|band|singer|lagu|musik)\b/i.test(intentLow);
    const wantsSport = /\b(football|soccer|club|fc|league|champions|nba|basketball|ufc|mma|fighter|f1|formula|matchup|tactics|offside|team)\b/i.test(intentLow);

    if (wantsFilm) {
      if (/\(.*film.*\)|\(.*series.*\)|\(.*anime.*\)/i.test(titleLow) || /\b(directed by|is a \d{4}.*film|television series)\b/i.test(snipLow)) score += 22;
      if (/\(soundtrack\)|\(song\)|\(album\)|\(medicine\)|\(injury\)/i.test(titleLow) || /neck injury|soundtrack album/i.test(snipLow)) score -= 24;
    } else if (wantsMusic) {
      if (/\(.*album.*\)|\(.*song.*\)|\(soundtrack\)|\(band\)/i.test(titleLow)) score += 18;
    } else if (wantsSport) {
      if (/\b(f\.?c\.?|c\.?f\.?|a\.?f\.?c\.?|football|soccer|basketball|nba|mixed martial artist|racing driver|association football)\b/i.test(`${titleLow} ${snipLow}`)) score += 24;
      if (/\b(comune|municipality|province|river|city in|town in)\b/i.test(snipLow)) score -= 35;
    }

    if (/^list of /i.test(titleLow)) score -= 20;
    if (score >= 45 && hit.wordcount) {
      score += Math.min(12, Math.round(Math.log10(hit.wordcount + 1) * 3));
    }
    return score;
  }

  async function searchVerifiedWiki(query, preferID = false, minScore = 46, intentText = '') {
    const cleanQ = String(query || '').trim();
    const tokens = tokenizeKeywords(cleanQ);
    if (!cleanQ || !tokens.length) return null;

    const tryHost = async (host, qStr, qToks) => {
      const searchRes = await fetchJSON(
        `https://${host}/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(qStr)}&srlimit=8&format=json&origin=*`,
        {},
        6500
      );
      const hits = searchRes?.query?.search || [];
      if (!hits.length) return null;
      const ranked = hits
        .map((h) => ({ hit: h, score: scoreWikiHit(h, qStr, qToks, intentText) }))
        .sort((a, b) => b.score - a.score);
      if (ranked[0].score < minScore) return null;
      return { host, title: ranked[0].hit.title, score: ranked[0].score };
    };

    try {
      if (preferID) {
        const idHit = await tryHost('id.wikipedia.org', cleanQ, tokens);
        if (idHit) return idHit;
      }
      const enHit = await tryHost('en.wikipedia.org', cleanQ, tokens);
      if (enHit) return enHit;

      // Second pass for multi-word questions: extract top 2-3 longest/capitalized core nouns
      if (tokens.length >= 3) {
        const caps = (cleanQ.match(/\b[A-Z][a-zA-Z0-9]{2,}\b/g) || []).map((w) => w.toLowerCase());
        const core = (caps.length >= 1 ? caps : tokens.slice().sort((a, b) => b.length - a.length)).slice(0, 3);
        const shortQ = Array.from(new Set(core)).join(' ');
        if (shortQ && shortQ !== cleanQ.toLowerCase()) {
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

  // Fetch & cache the ENTIRE plain-text Wikipedia article split into clean { section, text } chunks!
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
      if (m) {
        curSection = m[1].trim();
        return;
      }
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

  // Score every paragraph in the full article against the user's exact question!
  function findBestArticleAnswer(article, questionText, shownParas = [], shownSections = []) {
    if (!article || !article.chunks.length) return null;
    const lowQ = String(questionText || '').toLowerCase();
    const { base, expanded } = expandQuestionTokens(questionText);
    const wantsEnding = /\b(ending|end|finale|akhir|tamat|last scene)\b/i.test(lowQ);
    const shownParaSet = new Set(shownParas || []);
    const shownSecSet = new Set((shownSections || []).map((s) => s.toLowerCase()));

    // Check if the user explicitly named a section heading
    const exactSec = article.sections.find((sec) => sec.length >= 4 && lowQ.includes(sec.toLowerCase()));
    if (exactSec) {
      const secChunks = article.chunks.filter((c) => c.section.toLowerCase() === exactSec.toLowerCase());
      const unseenSecChunks = secChunks.filter((c) => !shownParaSet.has(c.idx));
      const picked = (unseenSecChunks.length ? unseenSecChunks : secChunks).slice(0, 2);
      if (picked.length) return { section: exactSec, chunks: picked, score: 100 };
    }

    // Check if user wants the ending of a film/book/story -> boost the LAST paragraph of Plot/Synopsis!
    const plotChunks = article.chunks.filter((c) => /plot|synopsis|story|alur|sinopsis/i.test(c.section));
    const lastPlotIdx = plotChunks.length ? plotChunks[plotChunks.length - 1].idx : -1;

    const scored = article.chunks.map((c) => {
      const textLow = c.text.toLowerCase();
      const secLow = c.section.toLowerCase();
      let score = 0;

      // Exact question keywords weigh heavily
      base.forEach((tk) => {
        if (textLow.includes(tk)) score += 3.5;
        if (secLow.includes(tk)) score += 4.0;
      });
      // Expanded EN/ID synonyms add targeted precision
      expanded.forEach((syn) => {
        if (!base.includes(syn)) {
          if (textLow.includes(syn)) score += 1.6;
          if (secLow.includes(syn)) score += 2.2;
        }
      });

      if (wantsEnding && c.idx === lastPlotIdx) score += 8;
      if (wantsEnding && lastPlotIdx >= 1 && c.idx === lastPlotIdx - 1) score += 4;
      if (shownParaSet.has(c.idx)) score -= 6;
      if (shownSecSet.has(secLow) && !exactSec) score -= 1.5;

      return { chunk: c, score };
    }).sort((a, b) => b.score - a.score);

    const top = scored[0];
    if (!top || top.score < 2.2) return null;

    // Grab the winning paragraph + an adjacent paragraph from the same section if concise & unseen
    const picked = [top.chunk];
    const nextInSec = article.chunks.find((c) => c.idx === top.chunk.idx + 1 && c.section === top.chunk.section && !shownParaSet.has(c.idx));
    if (nextInSec && (top.chunk.text.length + nextInSec.text.length) < 1150) {
      picked.push(nextInSec);
    }
    return { section: top.chunk.section, chunks: picked, score: top.score };
  }

  function pickNextUnseenSection(article, shownSections = [], shownParas = []) {
    const shownSecSet = new Set((shownSections || []).map((s) => s.toLowerCase()));
    const shownParaSet = new Set(shownParas || []);
    const nextSec = article.sections.find((s) => !shownSecSet.has(s.toLowerCase()));
    if (nextSec) {
      const chunks = article.chunks.filter((c) => c.section === nextSec && !shownParaSet.has(c.idx)).slice(0, 2);
      if (chunks.length) return { section: nextSec, chunks };
    }
    const anyUnseen = article.chunks.filter((c) => !shownParaSet.has(c.idx)).slice(0, 2);
    if (anyUnseen.length) return { section: anyUnseen[0].section, chunks: anyUnseen };
    return null;
  }

  function buildWikiFollowups(article, shownSections, useID) {
    const shownSet = new Set((shownSections || []).map((s) => s.toLowerCase()));
    const unseen = (article.sections || []).filter((s) => !shownSet.has(s.toLowerCase()));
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
        if (Array.isArray(res?.results) && res.results.length) {
          return res.results.slice(0, limit);
        }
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
      ? 'Mau lanjut gali latar belakangnya, cari update berita terbaru, atau bahas sudut pandang berbeda?'
      : 'Want to dig into the backstory, pull follow-up headlines, or test a counter-argument?');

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
    const matchedHeadlines = headlineLines.filter((h) => qTokens.some((t) => h.toLowerCase().includes(t)));

    const [webRes, wikiHit] = await Promise.all([
      fetchLiveWebSnippets(userQ, useID, 3),
      searchVerifiedWiki(extractCoreTopic(userQ), useID, 56, userQ)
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

    const parts = [`**${useID ? 'Jawaban soal berita hari ini' : 'Breaking down your news question'}:** *${userQ}*`];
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
        ? 'Belum ada laporan yang persis cocok di feed sekarang. Sebutkan nama tokoh, klub, negara, atau peristiwa spesifiknya biar aku carikan langsung.'
        : 'Couldn’t match a live report to that exact phrasing. Name the specific person, team, country, or event and I’ll pull the details.');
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

      updateMeta({
        lastTopicTitle: rawMatch,
        contextKind: 'sports',
        contextData: { rawMatch, vsParts, sportHint }
      });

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
      return {
        text: parts.join('\n'),
        link: art.url,
        followups: buildWikiFollowups(art, shownSec, useID)
      };
    }
    return null;
  }

  function handleFoodContinuation(userMsg, useID) {
    const low = userMsg.toLowerCase();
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
    const low = userMsg.toLowerCase();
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

    // Stage 1 -> Turn their chosen vibe/setting into a concrete premise + character!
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

    // Stage 2+ -> Opening scene, rival/ally, or twist!
    if (/twist|kejutan|tak terduga/.test(low)) {
      return {
        text: useID
          ? '**⚡ 3 Opsi Plot Twist:**\n\n1. **Cermin Terbalik:** Orang yang selama ini membantu tokoh utama ternyata adalah versi masa depan / pihak yang awalnya menyembunyikan petunjuk itu.\n2. **Bukan Pencurian, Tapi Penyelamatan:** Benda atau orang yang dicari ternyata sengaja disembunyikan untuk melindungi kota dari bahaya lebih besar.\n3. **Pesan Kedua:** Petunjuk yang diikuti ternyata baru setengah — separuh lainnya dipegang oleh rival yang juga sedang mencari jawaban yang sama.\n\nPilih nomor 1, 2, atau 3 — atau langsung kirim ke **Creative Studio** pakai tombol **→ Spark** di atas!'
          : '**⚡ 3 Plot Twist Options:**\n\n1. **The Mirror Turn:** The quiet ally helping your hero is the very person who hid the clue in the first place — to stop a worse outcome.\n2. **The Rescue Reversal:** The “stolen” artifact wasn’t stolen at all; it was smuggled out to protect someone powerless.\n3. **The Split Key:** Your hero only has half the trail — and the rival chasing them holds the missing half.\n\nPick 1, 2, or 3 (or tap **→ Spark** above to save this straight to your Creative Studio!).',
        followups: useID
          ? ['Tulis adegan pembuka ceritanya', 'Bikin karakter sekutu atau rival', 'Mulai ide cerita baru']
          : ['Write the opening scene beat', 'Invent a rival or unexpected ally', 'Start a fresh story idea']
      };
    }

    return {
      text: useID
        ? `**🎬 Draf Adegan Pembuka (${prev.vibe || 'Ceritamu'}):**\n\n*Hujan tipis turun sejak tengah malam, membuat lampu jalan memantul panjang di trotoar. Di sudut ruangan yang hampir kosong, hanya terdengar bunyi detak jam dan suara cangkir diletakkan perlahan. Tepat sebelum pintu menutup, seseorang menyelipkan amplop kecil berdebu di dekat tanganmu — tanpa menoleh sedikit pun.*\n\nKalimat pertama apa yang tertulis di dalam amplop itu menurutmu? Tulis bebas, nanti kita kembangkan!`
        : `**🎬 Opening Scene Draft (${prev.vibe || 'Your Story'}):**\n\n*Fine rain has been falling since midnight, stretching streetlamp reflections across the wet pavement. Inside the almost-empty room, the only sounds are a ticking wall clock and the soft clink of a ceramic mug. Just before the door swings shut, a stranger slides a worn envelope across the table — never once looking back.*\n\nWhat’s the very first line written inside? Drop your idea and we’ll build from it!`,
      followups: useID
        ? ['Kasih plot twist yang tak terduga', 'Bikin karakter sekutu atau rival', 'Mulai ide cerita baru']
        : ['Give me an unexpected plot twist', 'Invent a rival or unexpected ally', 'Start a fresh story idea']
    };
  }

  function handleTtrpgCoGm(userMsg, useID) {
    const low = userMsg.toLowerCase();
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
          ? `**⚡ Twist Baru untuk "${title}":**\n\n• Ternyata NPC yang baru saja memberi petunjuk sedang diawasi oleh faksi lain dari seberang ruangan.\n• Jalur keluar utama mendadak tertutup (hujan badai / penjaga berpatroli), memaksa ${hero} memilih rute rahasia yang belum pernah dipetakan.\n• Barang yang dicari ternyata cuma umpan — petunjuk aslinya tersembunyi di detail kecil yang sempat terlewat.`
          : `**⚡ Fresh Twist for "${title}":**\n\n• The ally who just shared a lead is quietly being watched from across the room.\n• The main exit is suddenly blocked — forcing ${hero} onto an unmapped side route with a ticking clock.\n• The target object is a decoy; the real clue is hidden in a small detail from the last scene.`,
        followups: useID
          ? ['Bikin NPC misterius untuk adegan ini', 'Kasih 3 pilihan aksi selanjutnya']
          : ['Invent a memorable NPC for this scene', 'Give me 3 next action options']
      };
    }

    if (/npc|karakter misterius/.test(low) && !titleM) {
      return {
        text: useID
          ? `**👤 NPC Baru untuk "${title}":**\n\n• **Nama & Ciri:** *Kaelen / Sari*, selalu membawa lentera tembaga redup dan berbicara tenang seolah sudah tahu akhir ceritanya.\n• **Yang Mereka Inginkan:** Mencari seseorang yang hilang bertahun-tahun lalu di lokasi yang sama dengan tujuan ${hero}.\n• **Rahasia:** Mereka memegang satu kunci atau sandi yang bisa membuka jalur rahasia — tapi hanya mau berbagi jika ${hero} menepati janji kecil.`
          : `**👤 New NPC for "${title}":**\n\n• **Profile:** *Vesper*, a sharp-eyed local fixer carrying a tarnished brass compass and speaking as if they’re always two steps ahead.\n• **What They Want:** Quietly tracking a missing person connected to ${hero}’s current lead.\n• **Secret Leverage:** Holds a key, map, or password that shortcuts the next obstacle — in exchange for one risky favor.`,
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
      searchVerifiedWiki(aClean, useID, 48, aClean),
      searchVerifiedWiki(bClean, useID, 48, bClean)
    ]);
    if (!hA && !hB) return null;

    const [artA, artB] = await Promise.all([
      hA ? loadFullWikiArticle(hA.host, hA.title) : null,
      hB ? loadFullWikiArticle(hB.host, hB.title) : null
    ]);

    const sumA = artA ? splitIntoSentences(artA.extract).slice(0, 2).join(' ') : (useID ? 'Belum ada ringkasan terverifikasi.' : 'No verified overview found.');
    const sumB = artB ? splitIntoSentences(artB.extract).slice(0, 2).join(' ') : (useID ? 'Belum ada ringkasan terverifikasi.' : 'No verified overview found.');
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
      text: `**⚖️ ${titleA} vs. ${titleB}**\n\n• **${titleA}:** ${sumA}\n\n• **${titleB}:** ${sumB}\n\n${useID ? 'Mau bedah lebih dalam salah satunya atau lihat sejarah di baliknya?' : 'Want to go deeper into either one, or check the history behind them?'}`,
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
    const sents = splitIntoSentences(plain).filter((s) => !/^(Overview|Gambaran|Next Angles|Bisa Lanjut|Want to|Mau )/i.test(s));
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

  async function askBuiltInCompanion(userMsg) {
    const raw = String(userMsg || '').trim();
    const low = raw.toLowerCase();
    const useID = isIndonesianText(raw);
    const meta = getBubbleState().meta;

    // 1. Casual greetings & short acknowledgements
    if (/^(hi|hey|hello|yo|sup|halo|hai|pagi|siang|sore|malam|good morning|good evening|thanks|thank you|thx|makasih|terima kasih|ok|okay|oke|sip|mantap|nice|cool|keren|wkwk+|haha+|test|testing)[!?. ]*$/i.test(low)) {
      return {
        text: useID
          ? 'Halo! Mau bahas apa nih? Tanya langsung soal film, sejarah, taktik olahraga, berita hari ini, atau brainstorm ide cerita — aku bisa jawab spesifik & lanjut ngobrol bertahap.'
          : 'Hey! What do you want to unpack? Ask a specific question about a movie, history event, sports matchup, news story, or story idea — and keep asking follow-ups.',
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
    if (/^Act as my Solo TTRPG Co-GM/i.test(raw)) {
      return handleTtrpgCoGm(raw, useID);
    }
    if (/^Based on my Taste Profile below/i.test(raw)) {
      const tasteSummary = window.AtelierTaste?.getTasteSummaryText ? window.AtelierTaste.getTasteSummaryText() : '';
      return {
        text: (useID
          ? `**⭐ Profil Seleramu:**\n${tasteSummary || 'Belum banyak rating — beri bintang dulu di Today → Picks!'}\n\nTekan **🌐 Live** di Listen & Watch pada Today → Picks untuk menarik lagu, film, & serial real-time yang cocok dengan seleramu.`
          : `**⭐ Your Taste Profile:**\n${tasteSummary || 'Not enough ratings yet — star a few picks on Today → Picks first!'}\n\nTap **🌐 Live** on Listen & Watch in Today → Picks for live iTunes & TVMaze picks scored against these exact preferences.`),
        followups: STARTER_PROMPTS.slice(0, 3)
      };
    }

    // 3. "Explain simpler / ELI5" continuation on last answer
    if (/explain.*simpl|eli5|in plain|shorter|jelasin.*simpel|lebih singkat|singkat.*simpel|maksudnya apa|gak ngerti/i.test(low)) {
      const simple = handleSimplerRecap(useID);
      if (simple) return simple;
    }

    // 4. Active mode continuations (Brainstorm / Food / TTRPG — so clicking follow-ups NEVER jumps to random Wikipedia!)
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

    // 5. Counterpoint / Devil's advocate on active topic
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

    // 6. Comparison queries ("Compare X vs Y", "difference between X and Y", "beda X dan Y")
    const compMatch = raw.match(/(?:compare|difference between|beda(?:nya)?|bandingkan)\s+(.+?)\s+(?:vs\.?|and|with|or|dan|dengan|sama)\s+(.+)/i)
      || raw.match(/^([A-Za-z0-9\s-]{2,35})\s+vs\.?\s+([A-Za-z0-9\s-]{2,35})$/i);
    if (compMatch) {
      const cmp = await handleComparison(compMatch[1], compMatch[2], useID);
      if (cmp) return cmp;
    }

    // 7. TRUE MULTI-TURN CONTINUATION on the active Wikipedia topic!
    // Triggers when user asks a specific follow-up question, names a section, OR says "continue / more / lanjut / terus"!
    const isContinueCmd = /^(continue|more|next|go on|keep going|what else|tell me more|continue to the next angle|lanjut|lanjutin|teruskan|terus|apa lagi|selanjutnya|lanjut bahas bagian berikutnya)[!?. ]*$/i.test(low);
    const hasActiveWiki = Boolean(meta.lastTopicTitle && (meta.contextKind === 'wiki' || meta.contextKind === 'article'));

    if (hasActiveWiki) {
      const art = await loadFullWikiArticle(meta.lastWikiHost || 'en.wikipedia.org', meta.lastTopicTitle).catch(() => null);
      if (art && art.chunks.length) {
        // 7a. Explicit "continue / more / lanjut" -> automatically serve the next unseen section!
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

        // 7b. Specific question or section click about the current topic!
        // First check if user is clearly switching to a brand-new unrelated topic (explicit "tell me about X" where X != current topic)
        const mentionsCurrent = low.includes(art.title.toLowerCase().replace(/\s*\([^)]+\)/, '').trim());
        const explicitSectionMatch = art.sections.some((s) => s.length >= 4 && low.includes(s.toLowerCase()));
        const soundsLikeFollowup = mentionsCurrent || explicitSectionMatch
          || /\b(it|he|she|they|him|her|them|that|this|the movie|the film|the ending|the scene|nya|dia|mereka|filmnya|ceritanya|akhirnya|bagian)\b/i.test(low)
          || /^(why|how|who|when|where|what|did|does|was|were|is|are|tell me about|bahas bagian|lanjut ke|siapa|kenapa|kapan|gimana|apa|apakah|berapa)\b/i.test(low);

        if (soundsLikeFollowup) {
          const best = findBestArticleAnswer(art, raw, meta.shownParas, meta.shownSections);
          // Only answer from current article if it actually matches well (or user explicitly named a section / current topic!)
          if (best && (best.score >= 5.0 || explicitSectionMatch || (mentionsCurrent && best.score >= 2.5))) {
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

    // 8. Live Verified Wikipedia Full-Article Lookup + Direct Question-Targeted Answer!
    let topicQuery = extractCoreTopic(raw);
    const tokens = tokenizeKeywords(topicQuery);

    if (tokens.length >= 1) {
      const minScore = tokens.length >= 5 ? 62 : tokens.length >= 3 ? 52 : 46;
      let wHit = await searchVerifiedWiki(topicQuery, useID, minScore, raw);

      // If standalone lookup missed while a topic is active, try bridging `lastTopicTitle + userQuestion`!
      if (!wHit && meta.lastTopicTitle && tokens.length <= 4) {
        const bridged = `${meta.lastTopicTitle.replace(/\s*\([^)]+\)/, '')} ${topicQuery}`;
        wHit = await searchVerifiedWiki(bridged, useID, 52, `${meta.lastTopicTitle} ${raw}`);
      }

      if (wHit) {
        const art = await loadFullWikiArticle(wHit.host, wHit.title);
        if (art.type !== 'disambiguation' && art.chunks.length) {
          // Did the user ask a SPECIFIC question (who/why/when/how/ending/awards/cast/rules)? Pull the exact answering paragraph!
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
            // Put the DIRECT ANSWER first so the user gets their question answered immediately!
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

          return {
            text: parts.join('\n'),
            link: art.url,
            followups: buildWikiFollowups(art, shownSecs, useID)
          };
        }
      }

      // 9. Context-enriched Live Web/News Lookup (great for breaking events, recent sports, or niche guides!)
      const webQuery = (meta.lastTopicTitle && tokens.length <= 3) ? `${meta.lastTopicTitle.replace(/\s*\([^)]+\)/, '')} ${topicQuery}` : topicQuery;
      const webSnips = await fetchLiveWebSnippets(webQuery, useID, 4);
      const relevantWeb = webSnips.filter((it) => {
        const hay = `${it.title || ''} ${it.snippet || ''}`.toLowerCase();
        const hitCount = tokens.filter((tk) => hay.includes(tk)).length;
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
            ? `**🔎 Jawaban & Laporan Terbaru untuk “${topicQuery}”:**\n\n${lines.join('\n')}`
            : `**🔎 Live Results for “${topicQuery}”:**\n\n${lines.join('\n')}`),
          link: relevantWeb[0].url || null,
          followups: useID
            ? [`Bahas latar belakang ${topicQuery}`, 'Jelasin lebih singkat & simpel', 'Mulai topik baru']
            : [`Background on ${topicQuery}`, 'Explain that more simply', 'Start a fresh topic']
        };
      }
    }

    // 10. Honest continuation fallback (never returns random Wikipedia pages, still keeps the conversation moving!)
    const activeHint = meta.lastTopicTitle;
    if (useID) {
      return {
        text: [
          `Aku menangkap pertanyaanmu soal **"${raw}"**${activeHint ? ` (konteks: *${activeHint}*)` : ''}.`,
          'Mode built-in (tanpa API key) mencari jawaban langsung di isi artikel Wikipedia & berita live, jadi untuk pertanyaan opini bebas atau percakapan terbuka, pasang **Gemini API key gratis** di **⚙️** biar bisa ngobrol penuh dengan AI.',
          '',
          activeHint
            ? `Atau coba klik salah satu lanjutan soal **${activeHint}** di bawah, atau sebutkan nama topik/tokoh spesifik yang mau dibedah.`
            : 'Coba tulis nama topik, film, tokoh, atau perbandingan (misal: *"bandingkan Arsenal dan Liverpool"*, *"kapan Majapahit berdiri?"*, *"cara kerja offside"*).'
        ].join('\n'),
        followups: activeHint
          ? ['Lanjut bahas bagian berikutnya', `Kasih sudut pandang kontra soal ${activeHint}`, 'Jelasin lebih singkat & simpel']
          : STARTER_PROMPTS.slice(0, 3)
      };
    }

    return {
      text: [
        `Got your question about **"${raw}"**${activeHint ? ` (while discussing *${activeHint}*)` : ''}.`,
        'Built-in mode searches real Wikipedia sections & live web articles rather than guessing — for open-ended back-and-forth AI reasoning, paste a free **Gemini API key** in **⚙️** above.',
        '',
        activeHint
          ? `Or tap a continuation below for **${activeHint}**, or ask a specific factual/comparison question (e.g. *"compare X vs Y"*).`
          : 'Try asking a specific question or comparison (e.g. *"How does offside work in football?"*, *"Compare Dune vs Arrival"*, *"What happened at the ending of Whiplash?"*).'
      ].join('\n'),
      followups: activeHint
        ? ['Continue to the next angle', `Play devil’s advocate on ${activeHint}`, 'Explain that more simply']
        : STARTER_PROMPTS.slice(0, 3)
    };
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
      let reply;
      if (disc.apiKey && disc.apiKey.trim()) {
        try {
          reply = await askGeminiAPI(disc.messages, disc.apiKey, disc.model);
        } catch (err) {
          const fallback = await askBuiltInCompanion(text);
          reply = {
            text: `⚠️ Gemini API error (${err.message}). Using grounded built-in mode:\n\n` + fallback.text,
            link: fallback.link || null,
            followups: fallback.followups || ['Check my API key in ⚙️ settings']
          };
        }
      } else {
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

    root.innerHTML = `
      <div class="bubble-panel ${ui.expanded ? 'expanded' : ''}" role="dialog" aria-label="Discussion Bubble">
        <div class="bubble-header">
          <div>
            <div style="font-weight:700;font-size:15.5px;">💬 Deep Discussion Bubble</div>
            <div style="font-size:11px;color:var(--text-muted);">
              ${hasKey
                ? `Gemini AI (${esc(disc.model || 'gemini-3.8-flash')})`
                : (disc.meta?.lastTopicTitle ? `Thread: ${esc(disc.meta.lastTopicTitle)} · Add AI key in ⚙️` : 'Grounded Q&A Mode · Add free Gemini AI key in ⚙️')}
            </div>
          </div>
          <div style="display:flex;gap:5px;align-items:center;">
            <button class="btn btn-ghost btn-xs" id="bubble-lang-btn" title="Switch Bubble Language (Auto / EN / ID)">${ui.replyLang === 'id' ? '🇮🇩 ID' : ui.replyLang === 'en' ? '🇬🇧 EN' : '🌐 Auto'}</button>
            <button class="btn btn-ghost btn-xs" id="bubble-save-spark" title="Save this discussion to Creative Studio">→ Spark</button>
            <button class="btn btn-ghost btn-xs" id="bubble-new" title="Start fresh discussion">New</button>
            <button class="btn btn-ghost btn-xs" id="bubble-settings-btn" title="AI Settings">⚙️</button>
            <button class="btn btn-ghost btn-xs" id="bubble-expand" title="Expand / Compact">${ui.expanded ? '↙' : '⤢'}</button>
            <button class="btn btn-ghost btn-xs" id="bubble-close" title="Minimize">✕</button>
          </div>
        </div>

        ${ui.showSettings ? `
          <form id="bubble-settings-form" class="bubble-settings">
            <div style="font-size:12.5px;font-weight:700;">Unlock Full Gemini AI Chat (Free Tier)</div>
            <div class="text-muted" style="font-size:11.5px;">
              Built-in mode answers directly from full Wikipedia articles &amp; live web sources. Paste a free <a class="ext-link-sm" href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer">Google AI Studio key ↗</a> for unrestricted conversational AI (stored only on your device).
            </div>
            <input class="input" type="password" name="apiKey" value="${esc(disc.apiKey || '')}" placeholder="AIza... (leave empty for built-in Q&A)" />
            <div class="inline-form">
              <select class="select" name="model" style="flex:1;">
                ${GEMINI_MODELS.map((m) => `<option value="${m}" ${(disc.model || 'gemini-3.8-flash') === m ? 'selected' : ''}>${m}</option>`).join('')}
              </select>
              <button class="btn btn-primary btn-xs" type="submit">Save</button>
            </div>
          </form>
        ` : ''}

        <div class="bubble-messages" id="bubble-messages">
          ${msgsHTML}
          ${ui.sending ? `<div class="bubble-msg msg-bot"><div class="bubble-msg-text">Finding exact answer &amp; context…</div></div>` : ''}
        </div>

        <form id="bubble-input-form" class="bubble-input-bar">
          <textarea class="input bubble-textarea" id="bubble-input" rows="2" placeholder="Ask a specific question, compare two things, or type 'lanjut / more' to continue..." ${ui.sending ? 'disabled' : ''}></textarea>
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
      S.mutate((s) => {
        s.discussion.meta = defaultMeta();
        s.discussion.messages = [{
          role: 'assistant',
          text: 'Fresh page! Ask any specific question about a movie, history event, news story, sport, game, or story idea — and keep asking follow-ups to dig deeper.',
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
      root.querySelector('#bubble-settings-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        S.mutate((s) => {
          s.discussion.apiKey = fd.get('apiKey').trim();
          s.discussion.model = fd.get('model');
        });
        ui.showSettings = false;
        renderBubble();
        if (window.AtelierUI) window.AtelierUI.toast(disc.apiKey ? 'Gemini AI mode enabled!' : 'Switched to grounded Q&A mode.');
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

  window.AtelierBubble = {
    init: renderBubble,
    openWithPrompt
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', renderBubble);
  } else {
    renderBubble();
  }
})();

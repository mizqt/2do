/* =========================================================
   My Atelier — Deep Discussion Bubble (v2 — Grounded & On-Topic)
   - Zero-key Built-in Research & Discussion Companion:
     1. Structured handlers for News/Articles, TL;DR, Sports Matchups,
        Tactics, Food, TTRPG Co-GM, Taste Recs & Brainstorming
     2. Conversational memory & section-aware follow-ups (EN / ID)
     3. Strict Wikipedia relevance scoring (never returns random pages!)
     4. Live web/news fallback for breaking events & niche guides
   - Optional Full Gemini AI Chat (`gemini-3.8-flash`) with your own key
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
    lastTopicTitle: null,
    lastWikiHost: 'en.wikipedia.org',
    lastSections: [],
    lastContext: null // { kind, title, source, body, url }
  };

  function isIndonesianText(str) {
    if (ui.replyLang === 'id') return true;
    if (ui.replyLang === 'en') return false;
    const low = ` ${String(str || '').toLowerCase()} `;
    const idWords = /\b(apa|siapa|kenapa|mengapa|bagaimana|gimana|jelasin|jelaskan|bahas|cerita|ceritain|sejarah|berita|dong|yuk|tolong|kasih|bikin|rekomendasi|makanan|yang|dan|atau|dengan|untuk|dari|tentang|menurutmu|menurutku|aku|saya|kamu|bisa|tidak|gak|nggak|ga|banget|hari ini|halo|hai|makasih|terima kasih|terus|lagi|simpel|sederhana|singkat|pemeran|sutradara|alur|beda|bedanya)\b/i;
    return idWords.test(low);
  }

  function getBubbleState() {
    const st = S.getState();
    if (!st.discussion) {
      st.discussion = {
        messages: [
          {
            role: 'assistant',
            text: 'Hey! I’m your Atelier Discussion Bubble. Ask about any movie, history topic, news story, sports matchup, game guide, or creative idea — in English or Bahasa Indonesia.',
            followups: STARTER_PROMPTS
          }
        ],
        apiKey: '',
        model: 'gemini-3.8-flash'
      };
    }
    if (!st.discussion.model || st.discussion.model === 'gemini-3.5-flash' || st.discussion.model === 'gemini-2.5-pro') {
      st.discussion.model = 'gemini-3.8-flash';
    }
    return st.discussion;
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

  /* -------------------------------------------------------
     MODE A: Optional Full Gemini API (when user adds a key)
     ------------------------------------------------------- */
  async function askGeminiAPI(messages, apiKey, model) {
    const chosenModel = (model || 'gemini-3.8-flash').trim();
    const callModel = async (mName) => {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(mName)}:generateContent?key=${encodeURIComponent(apiKey.trim())}`;
      const contents = messages
        .filter((m) => m.role === 'user' || m.role === 'assistant')
        .slice(-14)
        .map((m) => ({
          role: m.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: m.rawPrompt || m.text }]
        }));

      const tasteCtx = window.AtelierTaste ? window.AtelierTaste.getTasteSummaryText() : '';
      const langHint = ui.replyLang === 'id'
        ? 'Reply in natural, warm, conversational Bahasa Indonesia.'
        : ui.replyLang === 'en'
        ? 'Reply in natural, warm English.'
        : 'The user speaks both English and Bahasa Indonesia. Automatically match whichever language the user writes in (natural conversational Bahasa Indonesia if they write in Indonesian; warm English if they write in English).';

      const payload = {
        systemInstruction: {
          parts: [{
            text: `You are a sharp, warm, direct discussion partner inside a personal studio app called My Atelier. ${langHint} Stay tightly focused on the user's exact question, answer directly first, then unpack context, craft, or counterpoints clearly without fluff.`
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
        ? ['Gali sudut pandang paling mengejutkan', 'Kasih sudut pandang kontra / berbeda', 'Ubah jadi ide cerita atau catatan']
        : ['Go deeper on the most surprising angle', 'Play devil’s advocate on this', 'Turn this into a creative idea']
    };
  }

  /* -------------------------------------------------------
     MODE B: Grounded Built-In Research & Discussion Companion
     (Zero API key required — strictly on-topic, never random!)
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
    'crisp','bullet','tldr','break','down','key','background','history','themes','ending','meaning',
    'apa','siapa','kenapa','mengapa','bagaimana','gimana','kapan','dimana','mana','yang','dan','atau',
    'tapi','tetapi','karena','kalau','jika','bila','dengan','untuk','buat','dari','ke','di','pada',
    'tentang','soal','mengenai','bahas','jelasin','jelaskan','cerita','ceritain','ceritakan','kasih',
    'tolong','coba','dong','sih','nih','deh','kan','ya','yah','yuk','kok','lah','pun','nya','aku',
    'saya','gue','gw','kamu','lo','lu','dia','kita','kami','mereka','ini','itu','tersebut','ada',
    'tidak','gak','nggak','ga','bukan','bisa','boleh','mau','ingin','perlu','harus','sudah','udah',
    'lagi','masih','baru','banget','sekali','sangat','lebih','paling','juga','sama','cuma','hanya',
    'terus','lalu','kemudian','jadi','menurut','menurutmu','menurutku','kira','sekarang','hari','berita'
  ]);

  function tokenizeKeywords(str) {
    return String(str || '')
      .toLowerCase()
      .replace(/['’]s\b/g, '')
      .replace(/[^a-z0-9\u00c0-\u024f\s-]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 2 && !STOPWORDS.has(w));
  }

  function extractCoreTopic(userMsg) {
    // 1. If the prompt contains a quoted title, prioritize it!
    const quoted = userMsg.match(/[“"]([^”"]{3,120})[”"]/);
    if (quoted && quoted[1]) {
      return quoted[1].trim();
    }
    let cleaned = String(userMsg || '')
      .replace(/^(let['’]?s\s+discuss|discuss|tell me about|explain|what is|what are|who is|who was|what do you think about|can we talk about|unpack|analyze|deep dive into|why did|how did|help me understand|give me a clear,?\s*practical guide and breakdown for:?|teach me|break down|bahas|jelasin|jelaskan|ceritain|ceritakan|apa itu|siapa itu|kenapa|mengapa|tolong bahas|tolong jelasin|gimana|bagaimana)\s+/i, '')
      .replace(/\b(the\s+)?(themes?|symbolism|ending|plot|meaning|history|story|cast|director|origin|causes?|legacy|impact)(\s*(?:&|and)\s*(?:themes?|ending|plot|meaning|history|cast|craft|symbolism))*\s+of\b/gi, '')
      .replace(/\b(compare|happen|happened|like a fun friend.*|break down.*|explain the.*|dong|ya|sih|nih|tentang|secara lengkap|dari berbagai sudut pandang)\b/gi, '')
      .replace(/[?!."“”'&]/g, ' ')
      .replace(/^(the|of|about|on|in|for|a|an)\s+/i, '')
      .replace(/\s{2,}/g, ' ')
      .trim();
    return cleaned;
  }

  function cleanSectionParagraphs(html) {
    const doc = new DOMParser().parseFromString(html || '', 'text/html');
    doc.querySelectorAll('.mw-editsection, sup.reference, style, script, table, .thumb').forEach((e) => e.remove());
    const out = [];
    doc.querySelectorAll('p').forEach((p) => {
      const t = (p.textContent || '').replace(/\s+/g, ' ').trim();
      if (t.length > 45) out.push(t);
    });
    return out;
  }

  function splitIntoSentences(text) {
    return String(text || '')
      .replace(/\s+/g, ' ')
      .trim()
      .split(/(?<=[.!?])\s+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 20);
  }

  // Score Wikipedia candidate relevance (with intent-aware boosting so "ending of Whiplash" picks the film, not soundtrack/disambiguation!)
  function scoreWikiHit(hit, rawQuery, queryTokens, intentText = '') {
    if (!hit || !hit.title) return 0;
    const titleLow = hit.title.toLowerCase();
    const snipLow = stripHTML(hit.snippet || '').toLowerCase();
    const qLow = rawQuery.toLowerCase().trim();
    const intentLow = String(intentText || '').toLowerCase();

    // Never pick disambiguation pages!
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

    // Intent-aware tie-breakers
    const wantsFilm = /\b(film|movie|ending|plot|themes|director|cast|scene|cinema|series|show|anime|sutradara|pemeran|alur)\b/i.test(intentLow);
    const wantsMusic = /\b(album|song|single|soundtrack|ost|track|band|singer|lagu|musik)\b/i.test(intentLow);
    const wantsSport = /\b(football|soccer|club|fc|league|champions|nba|basketball|ufc|mma|fighter|f1|formula|matchup|tactics|team)\b/i.test(intentLow);

    if (wantsFilm) {
      if (/\(.*film.*\)|\(.*series.*\)|\(.*anime.*\)/i.test(titleLow) || /\b(directed by|is a \d{4}.*film|television series)\b/i.test(snipLow)) score += 22;
      if (/\(soundtrack\)|\(song\)|\(album\)|\(medicine\)|\(injury\)/i.test(titleLow) || /neck injury|soundtrack album/i.test(snipLow)) score -= 24;
    } else if (wantsMusic) {
      if (/\(.*album.*\)|\(.*song.*\)|\(soundtrack\)|\(band\)/i.test(titleLow)) score += 18;
    } else if (wantsSport) {
      if (/\b(f\.?c\.?|c\.?f\.?|a\.?f\.?c\.?|football club|basketball|nba|mixed martial artist|racing driver)\b/i.test(`${titleLow} ${snipLow}`)) score += 24;
      if (/\b(comune|municipality|province|river|city in|town in)\b/i.test(snipLow)) score -= 35;
    }

    if (/^list of /i.test(titleLow)) score -= 20;
    // Favor substantive primary articles over tiny stubs (e.g., Whiplash (2014 film) 5,400w > 1959 TV stub 600w)
    if (score >= 45 && hit.wordcount) {
      score += Math.min(12, Math.round(Math.log10(hit.wordcount + 1) * 3));
    }
    return score;
  }

  async function searchVerifiedWiki(query, preferID = false, minScore = 48, intentText = '') {
    const cleanQ = String(query || '').trim();
    const tokens = tokenizeKeywords(cleanQ);
    if (!cleanQ || !tokens.length) return null;

    const tryHost = async (host) => {
      const searchRes = await fetchJSON(
        `https://${host}/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(cleanQ)}&srlimit=8&format=json&origin=*`,
        {},
        6500
      );
      const hits = searchRes?.query?.search || [];
      if (!hits.length) return null;
      const ranked = hits
        .map((h) => ({ hit: h, score: scoreWikiHit(h, cleanQ, tokens, intentText) }))
        .sort((a, b) => b.score - a.score);
      if (ranked[0].score < minScore) return null;
      return { host, title: ranked[0].hit.title, score: ranked[0].score };
    };

    try {
      if (preferID) {
        const idHit = await tryHost('id.wikipedia.org');
        if (idHit) return idHit;
      }
      return await tryHost('en.wikipedia.org');
    } catch {
      return null;
    }
  }

  async function fetchWikiArticleDetails(host, title, sectionHint = '') {
    const encTitle = encodeURIComponent(title);
    const [sumRes, secRes] = await Promise.allSettled([
      fetchJSON(`https://${host}/api/rest_v1/page/summary/${encTitle}`, {}, 6500),
      fetchJSON(`https://${host}/w/api.php?action=parse&page=${encTitle}&prop=sections&format=json&origin=*`, {}, 6500)
    ]);

    const summary = sumRes.status === 'fulfilled' ? sumRes.value : null;
    const rawSections = secRes.status === 'fulfilled' ? (secRes.value?.parse?.sections || []) : [];
    const sections = rawSections
      .map((s) => ({ index: s.index, line: String(s.line || '').replace(/<[^>]+>/g, '').trim() }))
      .filter((s) => s.line && !/^(references|external links|see also|notes|bibliography|further reading|referensi|pranala luar|lihat pula|catatan|sumber)$/i.test(s.line));

    let targetSec = null;
    if (sectionHint) {
      const hintLow = sectionHint.toLowerCase();
      targetSec = sections.find((s) => s.line.toLowerCase() === hintLow || s.line.toLowerCase().includes(hintLow));
    }
    if (!targetSec) {
      const low = sectionHint.toLowerCase();
      if (/cast|actor|starring|pemeran|aktor/.test(low)) {
        targetSec = sections.find((s) => /cast|starring|pemeran|aktor/i.test(s.line));
      } else if (/theme|symbol|meaning|craft|analysis|tema|makna/.test(low)) {
        targetSec = sections.find((s) => /theme|analysis|style|tema|makna|gaya/i.test(s.line));
      } else if (/ending|plot|story|alur|sinopsis/.test(low)) {
        targetSec = sections.find((s) => /plot|synopsis|story|alur|sinopsis/i.test(s.line));
      } else if (/why|cause|history|origin|context|sejarah|asal|latar/.test(low)) {
        targetSec = sections.find((s) => /cause|background|history|origin|sejarah|latar belakang|asal/i.test(s.line));
      } else if (/legacy|impact|reception|dampak|warisan|review/.test(low)) {
        targetSec = sections.find((s) => /legacy|impact|reception|dampak|warisan|penerimaan/i.test(s.line));
      } else if (/tactic|strategy|rule|gameplay|play|strategi|aturan/.test(low)) {
        targetSec = sections.find((s) => /tactic|strategy|rule|gameplay|play|strategi|aturan|format/i.test(s.line));
      }
    }
    if (!targetSec) {
      targetSec = sections.find((s) => /theme|background|cause|plot|history|overview|tactics|gameplay|sejarah|latar|alur|sinopsis/i.test(s.line));
    }

    let deepBlock = '';
    let deepHeading = '';
    if (targetSec) {
      deepHeading = targetSec.line;
      const secData = await fetchJSON(
        `https://${host}/w/api.php?action=parse&page=${encTitle}&section=${encodeURIComponent(targetSec.index)}&prop=text&format=json&origin=*`,
        {},
        6500
      ).catch(() => null);
      const paras = cleanSectionParagraphs(secData?.parse?.text?.['*'] || '');
      if (paras.length) deepBlock = paras.slice(0, 2).join('\n\n');
    }

    return { summary, sections, deepHeading, deepBlock };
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

  // Extract the primary specific entity from a headline (skips holidays, days, months & generic news words!)
  function extractHeadlineEntity(headline) {
    const clean = String(headline || '').replace(/['"“”‘’]/g, '').trim();
    const matches = clean.match(/\b[A-Z][a-zA-Z0-9]+(?:\s+[A-Z][a-zA-Z0-9]+){0,2}\b/g) || [];
    const skip = /^(The|This|That|These|Those|Why|How|What|When|Where|Who|New|After|Before|Inside|Watch|Live|Update|Report|Breaking|First|Second|Third|Last|Next|Today|Tomorrow|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|January|February|March|April|May|June|July|August|September|October|November|December|Christmas|Easter|New Year|Winter|Summer|Spring|Autumn|World|Global|National|International|President|Minister|Police|Court|Senate|House|Government|Official|Officials|Study|Scientists|Researchers)$/i;
    const filtered = matches.filter((m) => !skip.test(m.trim()));
    // Prefer the first strong entity in the headline (usually the actual subject, not a trailing date/holiday!)
    return filtered[0] || '';
  }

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

    ui.lastTopicTitle = title;
    ui.lastContext = { kind: 'article', title, source, body };
    ui.lastSections = [];

    const sentences = splitIntoSentences(body);
    const entity = extractHeadlineEntity(title);
    let bgNote = '';
    let bgLink = null;
    // Only pull Wikipedia background on deep discussions (or TL;DR when the excerpt is very short), and never disambiguation pages!
    const needBg = !isTldr || sentences.length < 2;
    if (needBg && entity && entity.length >= 4) {
      const wHit = await searchVerifiedWiki(entity, useID, 78, title);
      if (wHit) {
        const det = await fetchWikiArticleDetails(wHit.host, wHit.title);
        if (det.summary?.type !== 'disambiguation' && det.summary?.extract) {
          bgNote = splitIntoSentences(det.summary.extract).slice(0, 2).join(' ');
          bgLink = det.summary?.content_urls?.desktop?.page || null;
          ui.lastWikiHost = wHit.host;
          ui.lastSections = det.sections;
        }
      }
    }

    if (isTldr) {
      const bullets = [];
      bullets.push(`• **${useID ? 'Inti Berita' : 'Headline'}:** ${title}${source ? ` *(${source})*` : ''}`);
      if (sentences[0]) bullets.push(`• **${useID ? 'Ringkasan Utama' : 'What Happened'}:** ${sentences.slice(0, 2).join(' ')}`);
      if (bgNote) bullets.push(`• **${useID ? `Konteks (${entity})` : `Background (${entity})`}:** ${bgNote}`);
      else if (sentences[2]) bullets.push(`• **${useID ? 'Detail Penting' : 'Key Detail'}:** ${sentences[2]}`);
      else bullets.push(`• **${useID ? 'Kenapa Menarik' : 'Why It Matters'}:** ${useID ? 'Cek artikel lengkapnya di Reader atau tanyakan bagian spesifik yang mau dibedah.' : 'Open the full piece in the Reader or ask about a specific person, place, or claim in it.'}`);

      return {
        text: `${useID ? '**⚡ Ringkasan Singkat (TL;DR)**' : '**⚡ Quick TL;DR**'}\n\n${bullets.join('\n')}`,
        link: bgLink,
        followups: useID
          ? [entity ? `Jelasin latar belakang ${entity}` : 'Apa dampak paling pentingnya?', 'Kasih sudut pandang berbeda soal ini']
          : [entity ? `Tell me more background on ${entity}` : 'What is the bigger context here?', 'Play devil’s advocate on this story']
      };
    }

    const parts = [];
    parts.push(`**${title}**${source ? ` — *${source}*` : ''}`);
    if (body) {
      parts.push('', `${useID ? '**Inti Ceritanya:**' : '**Core Takeaway:**'}\n${sentences.slice(0, 3).join(' ') || body}`);
    }
    if (bgNote) {
      parts.push('', `${useID ? `**Konteks Tambahan (${entity}):**` : `**Useful Context (${entity}):**`}\n${bgNote}`);
    }
    parts.push('', useID
      ? 'Bagian mana yang paling pengen kamu bahas — penyebab utamanya, dampaknya ke depan, atau sudut pandang lain?'
      : 'Which angle do you want to unpack — what led up to this, who’s affected most, or the counter-argument?');

    return {
      text: parts.join('\n'),
      link: bgLink,
      followups: useID
        ? [entity ? `Bahas sejarah & profil ${entity}` : 'Kenapa ini penting?', 'Kasih sudut pandang kontra', 'Ubah jadi ide cerita / spark']
        : [entity ? `Background on ${entity}` : 'Why does this matter long-term?', 'Play devil’s advocate on this', 'Turn this into a creative spark']
    };
  }

  async function handleTodayNewsQuestion(userMsg, useID) {
    const qMatch = userMsg.match(/Question about today[’']s news:\s*([^\n]+)/i);
    const userQ = qMatch ? qMatch[1].trim() : userMsg;
    const headlineLines = userMsg.split('\n').filter((l) => l.trim().startsWith('•')).map((l) => l.replace(/^•\s*/, '').trim());
    const qTokens = tokenizeKeywords(userQ);

    const matchedHeadlines = headlineLines.filter((h) => {
      const low = h.toLowerCase();
      return qTokens.some((t) => low.includes(t));
    });

    const [webRes, wikiHit] = await Promise.all([
      fetchLiveWebSnippets(userQ, useID, 3),
      searchVerifiedWiki(extractCoreTopic(userQ), useID, 62)
    ]);

    let wikiText = '';
    let wikiLink = null;
    if (wikiHit) {
      const det = await fetchWikiArticleDetails(wikiHit.host, wikiHit.title, userQ);
      if (det.summary?.extract) {
        wikiText = splitIntoSentences(det.summary.extract).slice(0, 2).join(' ');
        wikiLink = det.summary?.content_urls?.desktop?.page || null;
        ui.lastTopicTitle = wikiHit.title;
        ui.lastWikiHost = wikiHit.host;
        ui.lastSections = det.sections;
      }
    }

    const parts = [`**${useID ? 'Menjawab soal berita hari ini' : 'Breaking down your news question'}:** *${userQ}*`];
    if (matchedHeadlines.length) {
      parts.push('', `**${useID ? 'Headline Terkait Hari Ini:' : 'Matching Headlines Today:'}**`);
      matchedHeadlines.slice(0, 3).forEach((h) => parts.push(`• ${h}`));
    }
    if (wikiText) {
      parts.push('', `**${useID ? `Latar Belakang (${wikiHit.title}):` : `Context (${wikiHit.title}):`}**\n${wikiText}`);
    }
    if (webRes.length) {
      parts.push('', `**${useID ? 'Laporan Terbaru dari Web:' : 'Latest Coverage Found:'}**`);
      webRes.forEach((r) => parts.push(`• **${r.title}**${r.host ? ` *(${r.host})*` : ''}${r.snippet ? ` — ${r.snippet}` : ''}`));
    }
    if (!matchedHeadlines.length && !wikiText && !webRes.length) {
      parts.push('', useID
        ? 'Aku belum menemukan laporan yang pas banget buat pertanyaan itu di feed saat ini. Coba sebutkan nama tokoh, negara, atau topiknya lebih spesifik (atau pasang Gemini API key gratis di ⚙️ untuk analisis AI bebas).'
        : 'I couldn’t match a live headline to that exact wording right now. Try naming the specific person, team, country, or topic (or add a free Gemini key in ⚙️ for open-ended AI analysis).');
    }

    return {
      text: parts.join('\n'),
      link: wikiLink || webRes[0]?.url || null,
      followups: useID
        ? ['Jelasin konteks lebih dalam', 'Kasih sudut pandang berbeda']
        : ['Explain the background simply', 'Show a counterpoint angle']
    };
  }

  async function handleMatchupOrSports(userMsg, useID) {
    const matchBreak = userMsg.match(/Break down this matchup:\s*([^.\n]+)/i);
    if (matchBreak) {
      const rawMatch = matchBreak[1].replace(/\([^)]*\)/g, '').trim();
      const vsParts = rawMatch.split(/\s+vs\.?\s+|\s+@\s+/i).map((s) => s.trim()).filter(Boolean);
      ui.lastTopicTitle = rawMatch;
      ui.lastContext = { kind: 'sports', title: rawMatch };

      const rawNews = await fetchLiveWebSnippets(`${rawMatch} match preview recap tactics`, useID, 5);
      // Prefer real tactical previews/recaps over betting-odds spam when available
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
          const det = await fetchWikiArticleDetails(w.host, w.title);
          if (det.summary?.type !== 'disambiguation' && (det.summary?.description || det.summary?.extract)) {
            const desc = det.summary.description || splitIntoSentences(det.summary.extract)[0];
            if (!/topics referred to by the same term|comune in|municipality in/i.test(desc || '')) {
              teamNotes.push(`• **${det.summary.title || side}:** ${desc}`);
            }
          }
        }
      }

      const parts = [`**🏟️ ${rawMatch}**`];
      if (teamNotes.length) parts.push('', `**${useID ? 'Profil Singkat:' : 'Matchup Snapshot:'}**\n${teamNotes.join('\n')}`);
      if (news.length) {
        parts.push('', `**${useID ? 'Update & Storyline Terbaru:' : 'Latest Coverage & Storylines:'}**`);
        news.forEach((n) => parts.push(`• **${n.title}**${n.snippet ? ` — ${n.snippet}` : ''}`));
      }
      parts.push('', `**${useID ? 'Hal Taktis yang Seru Diperhatikan:' : 'Tactical Angles to Watch:'}**`,
        useID
          ? '• **Tempo & Transisi:** Siapa yang lebih nyaman pegang kendali vs mengandalkan serangan balik cepat?\n• **Duel Kunci:** Pertarungan lini tengah / matchup individu biasanya menentukan arah laga.\n• **Momentum Babak Akhir:** Pergantian pemain dan stamina di 15 menit terakhir sering jadi penentu.'
          : '• **Control vs. Transition:** Watch which side dictates tempo and who looks sharper breaking quickly on turnovers.\n• **Key Individual Battles:** Winning one key flank, paint matchup, or striking range usually tilts the whole contest.\n• **Late-Game Adjustments:** Bench depth, tactical tweaks, and composure down the stretch.');

      return {
        text: parts.join('\n'),
        link: news[0]?.url || null,
        followups: vsParts.length >= 2
          ? [`Tell me about ${vsParts[0]}`, `Tell me about ${vsParts[1]}`, 'Explain the key tactics behind this sport']
          : ['Explain the key tactics behind this sport']
      };
    }

    // Tactics chalkboard or Learn a Sport prompt
    const tacMatch = userMsg.match(/talk tactics for\s+([^!.\n]+)/i);
    const teachMatch = userMsg.match(/Teach me\s+(.+?)\s+like a fun friend/i);
    const subject = (tacMatch ? tacMatch[1] : teachMatch ? teachMatch[1] : extractCoreTopic(userMsg)).replace(/\([^)]*\)/g, '').trim();
    const wHit = await searchVerifiedWiki(subject, useID, 45);
    if (wHit) {
      const det = await fetchWikiArticleDetails(wHit.host, wHit.title, 'tactics rules strategy');
      ui.lastTopicTitle = det.summary?.title || wHit.title;
      ui.lastWikiHost = wHit.host;
      ui.lastSections = det.sections;
      const parts = [`**⚽ ${det.summary?.title || subject}**`];
      if (det.summary?.extract) parts.push('', det.summary.extract);
      if (det.deepBlock) parts.push('', `**${det.deepHeading}:**\n${det.deepBlock}`);
      return {
        text: parts.join('\n'),
        link: det.summary?.content_urls?.desktop?.page || null,
        followups: [`Play devil’s advocate on ${ui.lastTopicTitle}`, `History of ${ui.lastTopicTitle}`]
      };
    }
    return null;
  }

  function handleFoodPrompt(userMsg, useID) {
    const placeMatch = userMsg.match(/order at\s+([^(\n]+?)(?:\s*\(([^)]+)\))?\s+or suggest/i);
    const dishMatch = userMsg.match(/talk about\s+(.+?)\s+and what makes/i);
    const target = (placeMatch ? placeMatch[1] : dishMatch ? dishMatch[1] : extractCoreTopic(userMsg)).trim();
    const cuisine = placeMatch?.[2] ? placeMatch[2].replace(/_/g, ' ') : '';
    ui.lastTopicTitle = target;
    ui.lastContext = { kind: 'food', title: target };

    if (useID) {
      return {
        text: [
          `**🍜 Ide Pesanan: ${target}**${cuisine ? ` *(${cuisine})*` : ''}`,
          '',
          '• **Pilih Menu Andalan:** Cari menu yang namanya paling sering muncul atau jadi nama tempatnya — biasanya itu yang paling konsisten enak.',
          '• **Seimbangkan Tekstur:** Pasangkan menu utama yang gurih/berkuah dengan satu sisi yang renyah (gorengan, acar, atau side dish segar).',
          '• **Pasangan Minuman:** Makanan kaya rempah atau berminyak paling cocok ditemani teh tawar hangat/es atau minuman jeruk segar biar rasa tetap bersih.',
          '',
          `Lagi pengen yang berkuah hangat, pedas, atau ringan hari ini?`
        ].join('\n'),
        followups: ['Pengen yang hangat & berkuah', 'Pengen yang pedas & gurih', 'Pengen camilan atau kopi santai']
      };
    }

    return {
      text: [
        `**🍜 Ordering Guide: ${target}**${cuisine ? ` *(${cuisine})*` : ''}`,
        '',
        '• **Lead with the house specialty:** Pick the dish the place is named after or famous for — it usually gets the freshest turnover.',
        '• **Balance rich + bright:** Pair something savory or saucy with one crunchy or acidic side (pickles, herbs, crisp greens) so every bite pops.',
        '• **Smart drink pairing:** Iced/hot unsweetened tea or citrus cuts through rich comfort food better than overly sweet drinks.',
        '',
        'Are you in the mood for warm & brothy, spicy & bold, or quick & light right now?'
      ].join('\n'),
      followups: ['Warm & brothy comfort food', 'Something spicy & crispy', 'Coffee + pastry chill vibe']
    };
  }

  function handleTtrpgCoGm(userMsg, useID) {
    const titleM = userMsg.match(/for\s+"([^"]+)"\s*\(([^)]+)\)/i);
    const heroM = userMsg.match(/Hero:\s*([^\n.]+)/i);
    const title = titleM ? titleM[1] : 'Your Campaign';
    const genre = titleM ? titleM[2] : 'Adventure';
    const hero = heroM ? heroM[1].trim() : 'your hero';
    ui.lastTopicTitle = title;

    return {
      text: useID
        ? [
            `**🎲 Ide Co-GM untuk "${title}" (${genre})**`,
            '',
            `1. **Jalur Investigasi:** ${hero} menemukan detail kecil yang janggal — bekas jejak, pesan tersembunyi, atau orang yang terlihat terlalu gugup.`,
            '2. **Jalur Sosial / Faksi:** Seseorang menawarkan bantuan atau informasi, tapi dengan syarat atau rahasia yang belum mereka buka.',
            '3. **Jalur Aksi / Eskalasi:** Situasi tiba-tiba berubah (hujan deras, alarm berbunyi, atau tamu tak diundang datang) sehingga harus ambil keputusan cepat.',
            '',
            '**Detail Sensorik:** Bau hujan bercampur besi tua dan lampu yang berkedip pelan di ujung ruangan.'
          ].join('\n')
        : [
            `**🎲 Co-GM Scene Ideas for "${title}" (${genre})**`,
            '',
            `1. **The Clue Path:** ${hero} spots something out of place — a freshly disturbed lock, a coded note, or an NPC hiding a telling detail.`,
            '2. **The Bargain Path:** A stranger offers exactly what you need, but asks for a favor that complicates your main goal.',
            '3. **The Escalation Path:** A ticking pressure erupts right now — footsteps in the hall, a sudden blackout, or a rival arriving first.',
            '',
            '**Sensory Anchor:** Distant rain tapping overhead, warm lantern haze, and the faint smell of salt and ink.'
          ].join('\n'),
      followups: useID
        ? ['Kasih twist tak terduga buat adegan ini', 'Bikin NPC misterius yang baru muncul']
        : ['Give me a shocking plot twist', 'Invent a memorable NPC for this scene']
    };
  }

  function handleTasteRecs(useID) {
    const tasteSummary = window.AtelierTaste?.getTasteSummaryText ? window.AtelierTaste.getTasteSummaryText() : '';
    const topMatches = tasteSummary
      ? tasteSummary.split('\n').slice(0, 6).join('\n')
      : (useID ? 'Belum banyak rating — coba beri bintang di Today → Picks dulu!' : 'Not enough ratings yet — star a few picks on Today → Picks first!');
    return {
      text: (useID
        ? `**⭐ Profil Seleramu Saat Ini:**\n${topMatches}\n\n**Cara dapat rekomendasi paling akurat:**\n• Tekan tombol **🌐 Live** di kartu Listen & Watch pada Today → Picks untuk menarik lagu & film/serial real-time yang langsung dicocokkan dengan seleramu.\n• Untuk diskusi rekomendasi AI bebas, kamu juga bisa pasang **Gemini API key gratis** di tombol ⚙️ di atas.`
        : `**⭐ Your Current Taste Profile:**\n${topMatches}\n\n**Best ways to get fresh picks right now:**\n• Tap **🌐 Live** on Listen & Watch in Today → Picks — it pulls live iTunes & TVMaze picks scored against these exact tags.\n• Paste a free **Gemini API key** in ⚙️ above if you want free-form AI recommendations tailored to your notes.`),
      followups: useID
        ? ['Bantu aku brainstorming ide cerita', 'Bahas film atau buku favoritku']
        : ['Help me brainstorm a story idea', 'Let’s discuss the themes & ending of Whiplash']
    };
  }

  async function askBuiltInCompanion(userMsg) {
    const raw = String(userMsg || '').trim();
    const low = raw.toLowerCase();
    const useID = isIndonesianText(raw);

    // 1. Casual greetings & short reactions — NEVER send these to Wikipedia!
    if (/^(hi|hey|hello|yo|sup|halo|hai|pagi|siang|sore|malam|good morning|good evening|thanks|thank you|thx|makasih|terima kasih|ok|okay|oke|sip|mantap|nice|cool|keren|wkwk+|haha+|test|testing)[!?. ]*$/i.test(low)) {
      return {
        text: useID
          ? 'Halo! Lagi mau bahas apa nih? Bisa topik sejarah, film, taktik olahraga, berita hari ini, atau brainstorm ide cerita — tinggal tulis topiknya langsung.'
          : 'Hey! What do you want to unpack? Drop a movie, historical event, sports matchup, news story, or creative idea and we’ll dig right in.',
        followups: STARTER_PROMPTS.slice(0, 3)
      };
    }

    // 2. App-triggered structured prompts (handled directly & on-topic!)
    if (/^Question about today[’']s news:/i.test(raw)) {
      return handleTodayNewsQuestion(raw, useID);
    }
    if (/3-bullet\s+tl;?dr|Let['’]s discuss this (?:news story|article|fascinating article)|Explain the deeper background/i.test(raw)) {
      return handleArticleOrTldr(raw, useID);
    }
    if (/^Break down this matchup:|talk tactics for |^Teach me .+ like a fun friend/i.test(raw)) {
      const spReply = await handleMatchupOrSports(raw, useID);
      if (spReply) return spReply;
    }
    if (/^Help me decide what to order at |comfort meal right now/i.test(raw)) {
      return handleFoodPrompt(raw, useID);
    }
    if (/^Act as my Solo TTRPG Co-GM/i.test(raw)) {
      return handleTtrpgCoGm(raw, useID);
    }
    if (/^Based on my Taste Profile below/i.test(raw)) {
      return handleTasteRecs(useID);
    }

    // 3. Brainstorm mode (EN / ID)
    if (/brainstorm|story idea|writing idea|creative idea|ide cerita|bikin cerita|ide kreatif/.test(low) && !/about |tentang /.test(low)) {
      if (useID) {
        return {
          text: [
            'Yuk bangun ide cerita dari nol! Pakai 3 lapis ini:',
            '',
            '1. **Tabrakan Unik** — Gabungkan dua dunia yang jarang bertemu (misal: warung mie tengah malam + anomali waktu, atau pelabuhan tua + misteri surat hilang).',
            '2. **Keinginan Sederhana** — Apa yang diinginkan tokoh utama *hari ini*?',
            '3. **Putaran (Twist)** — Hal yang awalnya jadi penghalang ternyata justru kuncinya.',
            '',
            'Kamu lagi pengen genre apa (cozy, misteri sejarah, sci-fi, atau slice-of-life)?'
          ].join('\n'),
          followups: ['Vibe kota hujan tengah malam', 'Misteri sejarah Nusantara', 'Bikin karakter utama yang unik']
        };
      }
      return {
        text: [
          'Let’s build a story premise with 3 quick layers:',
          '',
          '1. **Unexpected Collision** — Combine two worlds that rarely meet (e.g., a late-night noodle shop + a quiet time glitch).',
          '2. **The Immediate Want** — What small, human thing does the protagonist want *today*?',
          '3. **The Turn** — Halfway through, the obstacle turns out to be the key.',
          '',
          'Pick a vibe (cozy, noir, sci-fi, historical mystery, surreal) and we’ll sketch the opening scene!'
        ].join('\n'),
        followups: ['Cozy late-night city vibe', 'Weird historical mystery', 'Design a memorable main character']
      };
    }

    // 4. Counterpoint / Devil's advocate on active topic
    if (/devil'?s advocate|counterpoint|other side|debate|sudut pandang berbeda|sisi lain|kontra/.test(low) && ui.lastTopicTitle) {
      return {
        text: useID
          ? `**Sisi Kontra soal ${ui.lastTopicTitle}:**\n\n• **Narasi umum:** Orang biasanya hanya melihat versi ringkas atau sisi yang paling populer.\n• **Pertanyaan kritis:** Siapa yang paling diuntungkan dari cerita ini, detail kecil apa yang sering diabaikan, dan apa konsekuensi tersembunyinya?\n• **Cermin hari ini:** Kalau situasi yang sama terjadi sekarang, apakah penilaian kita bakal berubah?\n\nMenurutmu sendiri, klaim mana soal **${ui.lastTopicTitle}** yang paling layak dipertanyakan?`
          : `**Counter-angle on ${ui.lastTopicTitle}:**\n\n• **The default take:** Most summaries repeat the loudest consensus narrative.\n• **The sharper lens:** Ask who benefited from that framing, what quiet factors get overlooked, and what hidden cost came with the outcome.\n• **Modern test:** If this happened today under current incentives, would it play out completely differently?\n\nWhich part of **${ui.lastTopicTitle}** do you disagree with or find most debatable?`,
        followups: useID
          ? [`Gali konteks sejarah ${ui.lastTopicTitle}`, 'Mulai topik baru']
          : [`Explore the history of ${ui.lastTopicTitle}`, 'Switch to a new topic']
      };
    }

    // 5. Direct Section Follow-up on the CURRENT topic (e.g. clicking "Tell me about the Reception of Whiplash" or asking "who is in the cast?")
    if (ui.lastTopicTitle && ui.lastSections.length) {
      const mentionsLast = low.includes(ui.lastTopicTitle.toLowerCase())
        || /^(tell me about|bahas bagian|what about|gimana soal|who|siapa|what|apa|why|kenapa|how|gimana|more|lanjut|deeper|lebih dalam|simpler|simpel|cast|pemeran|ending|plot|alur|themes|tema|reception|legacy|history|sejarah)/i.test(low);
      const matchedSec = ui.lastSections.find((s) => low.includes(s.line.toLowerCase()) && s.line.length >= 4);
      const wantsCurrentFollowup = matchedSec || (mentionsLast && tokenizeKeywords(raw).length <= 4);

      if (wantsCurrentFollowup) {
        const det = await fetchWikiArticleDetails(ui.lastWikiHost, ui.lastTopicTitle, matchedSec ? matchedSec.line : raw);
        if (det.deepBlock) {
          const otherAngles = det.sections.map((s) => s.line).filter((l) => l !== det.deepHeading).slice(0, 4);
          return {
            text: `**${ui.lastTopicTitle} — ${det.deepHeading}**\n\n${det.deepBlock}${otherAngles.length ? `\n\n**${useID ? 'Bagian Lain:' : 'More Sections:'}** ${otherAngles.join(' · ')}` : ''}`,
            link: det.summary?.content_urls?.desktop?.page || null,
            followups: otherAngles.slice(0, 2).map((a) => useID ? `Bahas bagian ${a} dari ${ui.lastTopicTitle}` : `Tell me about the ${a} of ${ui.lastTopicTitle}`)
          };
        }
      }
    }

    // 6. Live Verified Wikipedia Deep-Dive (STRICT relevance threshold — NEVER returns unrelated pages!)
    let topicQuery = extractCoreTopic(raw);
    const tokens = tokenizeKeywords(topicQuery);

    if (tokens.length >= 1) {
      // Higher threshold for longer conversational sentences so random words never trigger bogus Wikipedia hits
      const minScore = tokens.length >= 5 ? 68 : tokens.length >= 3 ? 58 : 50;
      const wHit = await searchVerifiedWiki(topicQuery, useID, minScore, raw);

      if (wHit) {
        const det = await fetchWikiArticleDetails(wHit.host, wHit.title, raw);
        ui.lastTopicTitle = det.summary?.title || wHit.title;
        ui.lastWikiHost = wHit.host;
        ui.lastSections = det.sections;
        ui.lastContext = { kind: 'wiki', title: ui.lastTopicTitle };

        const otherAngles = det.sections.map((s) => s.line).filter((l) => l !== det.deepHeading).slice(0, 5);
        const parts = [];
        parts.push(`**${det.summary?.title || wHit.title}**${det.summary?.description ? ` — ${det.summary.description}` : ''}`);
        if (det.summary?.extract) {
          parts.push('', `${useID ? '**Gambaran Utama:**' : '**Overview:**'}\n${det.summary.extract}`);
        }
        if (det.deepBlock) {
          parts.push('', `**${det.deepHeading}:**\n${det.deepBlock}`);
        }
        if (otherAngles.length) {
          parts.push('', `**${useID ? 'Bisa Lanjut Bedah:' : 'Next Angles:'}** ${otherAngles.join(' · ')}`);
        }

        return {
          text: parts.join('\n'),
          link: det.summary?.content_urls?.desktop?.page || null,
          followups: useID
            ? [
                otherAngles[0] ? `Bahas bagian ${otherAngles[0]} dari ${ui.lastTopicTitle}` : `Gali lebih dalam soal ${ui.lastTopicTitle}`,
                `Kasih sudut pandang berbeda tentang ${ui.lastTopicTitle}`
              ]
            : [
                otherAngles[0] ? `Tell me about the ${otherAngles[0]} of ${ui.lastTopicTitle}` : `Dig deeper into ${ui.lastTopicTitle}`,
                `Play devil’s advocate on ${ui.lastTopicTitle}`
              ]
        };
      }

      // 7. If Wikipedia didn't have a high-confidence match, check Live Web/News for recent events/guides
      const webSnips = await fetchLiveWebSnippets(topicQuery, useID, 3);
      const relevantWeb = webSnips.filter((it) => {
        const hay = `${it.title || ''} ${it.snippet || ''}`.toLowerCase();
        const hitCount = tokens.filter((tk) => hay.includes(tk)).length;
        return hitCount >= Math.min(2, tokens.length);
      });

      if (relevantWeb.length) {
        ui.lastTopicTitle = topicQuery;
        const lines = relevantWeb.map((it) => `• **${it.title}**${it.host ? ` *(${it.host})*` : ''}${it.snippet ? ` — ${it.snippet}` : ''}`);
        return {
          text: (useID
            ? `**🔎 Hasil Live Terkait “${topicQuery}”:**\n\n${lines.join('\n')}\n\n*(Mode built-in mengambil sumber web/Wikipedia langsung. Untuk obrolan AI bebas & analisis opini, pasang **Gemini API key gratis** di ⚙️.)*`
            : `**🔎 Live Results for “${topicQuery}”:**\n\n${lines.join('\n')}\n\n*(Built-in mode pulls verified web & Wikipedia sources. Add a free **Gemini API key** in ⚙️ for full conversational AI chat.)*`),
          link: relevantWeb[0].url || null,
          followups: STARTER_PROMPTS.slice(0, 2)
        };
      }
    }

    // 8. Honest conversational fallback (NEVER hallucinate an unrelated Wikipedia article!)
    if (useID) {
      return {
        text: [
          `Aku menangkap pertanyaanmu soal **"${raw}"**, tapi mode built-in (tanpa API key) hanya bisa menjawab secara akurat dari referensi Wikipedia & berita live — bukan ngobrol bebas seperti AI.`,
          '',
          '**Biar langsung nyambung:**',
          '• Tulis nama topik, tokoh, film, game, atau peristiwa spesifiknya (misal: *"sejarah Majapahit"*, *"ending Whiplash"*, *"taktik 4-3-3"*).',
          '• Atau klik tombol **⚙️** di pojok kanan atas bubble dan tempel **Gemini API key gratis** dari Google AI Studio untuk obrolan AI penuh dalam Bahasa Indonesia & English.'
        ].join('\n'),
        followups: STARTER_PROMPTS.slice(0, 3)
      };
    }

    return {
      text: [
        `I hear you on **"${raw}"** — built-in mode (no API key) stays strictly grounded in verified Wikipedia & live web sources instead of guessing off-topic answers.`,
        '',
        '**To get a sharp answer right now:**',
        '• Name the specific topic, film, person, game, or event (e.g. *"Whiplash ending"*, *"Bronze Age Collapse"*, *"4-3-3 tactics"*).',
        '• Or tap **⚙️** above and paste a free **Gemini API key** from Google AI Studio to unlock full conversational AI.'
      ].join('\n'),
      followups: STARTER_PROMPTS.slice(0, 3)
    };
  }

  function cleanDisplayLabel(rawPrompt) {
    // Keep app-generated multi-line prompts tidy in the user's bubble while preserving the full rawPrompt for Gemini & handlers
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
              ${hasKey ? `Gemini AI (${esc(disc.model || 'gemini-3.8-flash')})` : 'Grounded Research Mode · Add free Gemini AI key in ⚙️'}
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
              Without a key, Bubble uses grounded Wikipedia &amp; live web sources. Paste a free <a class="ext-link-sm" href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer">Google AI Studio key ↗</a> for true conversational AI (stored only in your browser).
            </div>
            <input class="input" type="password" name="apiKey" value="${esc(disc.apiKey || '')}" placeholder="AIza... (leave empty for grounded mode)" />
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
          ${ui.sending ? `<div class="bubble-msg msg-bot"><div class="bubble-msg-text">Researching &amp; checking sources…</div></div>` : ''}
        </div>

        <form id="bubble-input-form" class="bubble-input-bar">
          <textarea class="input bubble-textarea" id="bubble-input" rows="2" placeholder="Ask about a topic, news story, movie, tactic, or paste a free Gemini key in ⚙️..." ${ui.sending ? 'disabled' : ''}></textarea>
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
      ui.lastTopicTitle = null;
      ui.lastSections = [];
      ui.lastContext = null;
      S.mutate((s) => {
        s.discussion.messages = [{
          role: 'assistant',
          text: 'Fresh page! Ask about any movie, history topic, news story, sports matchup, or creative idea — in English or Bahasa Indonesia.',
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
          source: ui.lastTopicTitle ? `Discussion: ${ui.lastTopicTitle}` : 'Discussion Bubble',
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
        if (window.AtelierUI) window.AtelierUI.toast(disc.apiKey ? 'Gemini AI mode enabled!' : 'Switched to grounded research mode.');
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

/* =========================================================
   My Atelier — Floating Comprehensive Discussion Bubble
   Always-available floating chat companion:
   - Works out-of-the-box via Live Wikipedia Deep-Dive + Socratic
     multi-angle synthesis (zero API key required!)
   - Optionally upgrades to full Gemini AI chat with your own key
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

  const ui = {
    open: false,
    expanded: false,
    showSettings: false,
    sending: false,
    replyLang: 'auto', // 'auto' | 'en' | 'id'
    lastTopicTitle: null
  };

  function isIndonesianText(str) {
    if (ui.replyLang === 'id') return true;
    if (ui.replyLang === 'en') return false;
    // Prioritize English unless the user explicitly writes in Indonesian
    const low = ` ${String(str || '').toLowerCase()} `;
    const idWords = /\b(apa|siapa|kenapa|mengapa|bagaimana|gimana|jelasin|jelaskan|bahas|cerita|sejarah|berita|dong|yuk|tolong|kasih|bikin|rekomendasi|makanan|yang|dan|atau|dengan|untuk|dari|tentang|menurutmu|aku|saya|kamu|bisa|tidak|gak|nggak|banget|hari ini)\b/i;
    return idWords.test(low);
  }

  function getBubbleState() {
    const st = S.getState();
    if (!st.discussion) {
      st.discussion = {
        messages: [
          {
            role: 'assistant',
            text: 'Hey! I’m your Atelier Discussion Bubble. Drop any topic you want to unpack deeply—a movie, a book, today’s news, sports tactics, history, any game, or a story idea. (English-first, and switches naturally to Bahasa Indonesia anytime!)',
            followups: STARTER_PROMPTS
          }
        ],
        apiKey: '',
        model: 'gemini-2.5-flash'
      };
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

  /* -------------------------------------------------------
     MODE A: Optional Full Gemini API (when user adds a key)
     ------------------------------------------------------- */
  async function askGeminiAPI(messages, apiKey, model) {
    const chosenModel = (model || 'gemini-2.5-flash').trim();
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(chosenModel)}:generateContent?key=${encodeURIComponent(apiKey.trim())}`;

    const contents = messages
      .filter((m) => m.role === 'user' || m.role === 'assistant')
      .slice(-14)
      .map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.text }]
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
          text: `You are a warm, thoughtful, human-sounding discussion partner inside a personal creative studio app called My Atelier. ${langHint} Give comprehensive, well-structured, nuanced replies covering multiple angles (context, deeper themes/craft, counterpoints, and 1–2 curious follow-up questions) without sounding stiff or robotic.`
            + (tasteCtx ? `\n\nHere is the user's learned Taste Profile from their ratings—tailor examples and recommendations to what they love and avoid what they dislike:\n${tasteCtx}` : '')
        }]
      },
      contents
    };

    const data = await fetchJSON(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }, 20000);

    const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text).join('\n') || 'I got an empty reply—try asking again!';
    return {
      text,
      followups: [
        'Go deeper on the most surprising angle',
        'Give me a counterpoint or devil’s advocate view',
        'How can I turn this into a creative idea?'
      ]
    };
  }

  /* -------------------------------------------------------
     MODE B: Built-in Zero-Key Comprehensive Research Companion
     ------------------------------------------------------- */
  function extractCoreTopic(userMsg) {
    let cleaned = userMsg
      .replace(/^(let'?s\s+discuss|discuss|tell me about|explain|what do you think about|can we talk about|unpack|analyze|deep dive into|why did|how did|help me understand|bahas|jelasin|jelaskan|ceritain|ceritakan|apa itu|siapa itu|kenapa|mengapa|tolong bahas|gimana|bagaimana)\s+/i, '')
      .replace(/\b(the themes?( and ending)? of|themes of|ending of|meaning of|history of|compare|happen|happened|dong|ya|sih|nih|tentang|secara lengkap|dari berbagai sudut pandang)\b/gi, '')
      .replace(/[?!."']/g, '')
      .replace(/\s{2,}/g, ' ')
      .trim();
    return cleaned || userMsg.trim();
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

  async function askBuiltInCompanion(userMsg) {
    const low = userMsg.toLowerCase();
    const useID = isIndonesianText(userMsg);

    // Brainstorm mode (bilingual EN/ID!)
    if (/brainstorm|story idea|writing idea|creative idea|ide cerita|bikin cerita|ide kreatif/.test(low) && !/about |tentang /.test(low)) {
      if (useID) {
        return {
          text: [
            'Yuk kita bangun ide cerita yang seru bareng! Ini 3 lapis framework biar ceritanya langsung hidup:',
            '',
            '1. **Tabrakan Tak Terduga** — Gabungkan dua hal yang jarang ketemu (misal: warung mie tengah malam + gangguan waktu, atau fotografer jalanan yang selalu memotret orang asing yang sama di kota berbeda).',
            '2. **Keinginan Sederhana** — Apa hal kecil yang diinginkan tokoh utamamu *hari ini* (malam yang tenang, membuktikan mentor salah, mencari lagu lama)?',
            '3. **Putaran Cerita (Twist)** — Di tengah jalan, hal yang awalnya dikira penghalang ternyata justru kuncinya.',
            '',
            'Kamu lagi pengen vibe apa (cozy, misteri sejarah, fantasi gelap, sci-fi neon, atau slice-of-life)? Kasih satu setting, nanti kita bedah karakter & adegan pembukanya!'
          ].join('\n'),
          followups: [
            'Vibe kota hujan tengah malam yang misterius',
            'Misteri sejarah Nusantara atau pelabuhan tua',
            'Bikin karakter utama yang unik & berkesan'
          ]
        };
      }
      return {
        text: [
          'Let’s build something vivid from scratch! Here is a 3-layer creative framework we can bounce back and forth:',
          '',
          '1. The Unexpected Collision — Combine two things that rarely meet (for example: a cozy late-night noodle shop + a quiet time-travel glitch, or a street photographer who notices the same stranger in every city).',
          '2. The Human Want — What small, relatable thing does the main character want *today* (a peaceful night, proving a mentor wrong, finding a lost song)?',
          '3. The Turn — Halfway through, the thing they thought was an obstacle turns out to be the key.',
          '',
          'Tell me a vibe (cozy, noir, sci-fi, slice-of-life, surreal) or a setting you like, and we’ll flesh out characters, mood, and an opening beat together!'
        ].join('\n'),
        followups: [
          'Let’s do a cozy late-night city vibe',
          'Let’s do a weird historical mystery',
          'Let’s design an unforgettable main character'
        ]
      };
    }

    if (/devil'?s advocate|counterpoint|other side|debate|sudut pandang berbeda|sisi lain|kontra/.test(low) && ui.lastTopicTitle) {
      if (useID) {
        return {
          text: [
            `Melihat **${ui.lastTopicTitle}** dari sisi yang berlawanan sering bikin diskusinya jauh lebih seru:`,
            '',
            '• **Asumsi umum:** Kebanyakan orang hanya fokus pada narasi utama yang sering diulang-ulang.',
            '• **Sudut pandang alternatif:** Coba tanya siapa yang diuntungkan dari framing itu, suara atau penyebab kecil apa yang sering terlewat, dan apakah keberhasilan atau kegagalannya punya harga tersembunyi.',
            '• **Cermin masa kini:** Kalau hal yang sama terjadi hari ini dengan teknologi & budaya sekarang, kira-kira reaksi orang bakal beda jauh nggak?',
            '',
            `Bagian mana dari **${ui.lastTopicTitle}** yang menurutmu paling menarik buat diperdebatkan? Ceritain pendapatmu!`
          ].join('\n'),
          followups: [
            `Gali konteks sejarah dari ${ui.lastTopicTitle}`,
            `Hubungkan ${ui.lastTopicTitle} jadi ide kreatif`
          ]
        };
      }
      return {
        text: [
          `Looking at **${ui.lastTopicTitle}** from the opposite angle is where discussions get really rich:`,
          '',
          '• **What people usually assume:** Most summaries focus on the mainstream consensus or surface narrative.',
          '• **The counter-reading:** Ask who benefits from that framing, what quiet voices or secondary causes get left out, and whether the apparent "success" or "failure" came at a hidden cost.',
          '• **Modern mirror:** If the same situation happened today with modern tools or culture, would people react completely differently?',
          '',
          `Which specific claim about ${ui.lastTopicTitle} feels most debatable or surprising to you? Tell me your take and I’ll push on it!`
        ].join('\n'),
        followups: [
          `Explore the historical context of ${ui.lastTopicTitle}`,
          `How does ${ui.lastTopicTitle} connect to creative craft?`
        ]
      };
    }

    // Live Wikipedia deep-dive synthesis (uses id.wikipedia.org for Indonesian, en.wikipedia.org for English!)
    let topicQuery = extractCoreTopic(userMsg);
    if ((/deeper|themes|context|more about|unpack|lebih dalam|konteks|latar belakang/.test(low)) && topicQuery.split(' ').length <= 3 && ui.lastTopicTitle) {
      topicQuery = ui.lastTopicTitle;
    }

    const wikiHost = useID ? 'id.wikipedia.org' : 'en.wikipedia.org';
    try {
      let searchRes = await fetchJSON(`https://${wikiHost}/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(topicQuery)}&srlimit=4&format=json&origin=*`, {}, 7000);
      let activeHost = wikiHost;
      if ((!searchRes?.query?.search?.length) && useID) {
        // Fallback to English Wikipedia if topic isn't on id.wikipedia yet
        activeHost = 'en.wikipedia.org';
        searchRes = await fetchJSON(`https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(topicQuery)}&srlimit=4&format=json&origin=*`, {}, 7000);
      }
      const hit = searchRes?.query?.search?.[0];

      if (hit) {
        const title = hit.title;
        ui.lastTopicTitle = title;
        const encTitle = encodeURIComponent(title);

        const [sumRes, secRes] = await Promise.allSettled([
          fetchJSON(`https://${activeHost}/api/rest_v1/page/summary/${encTitle}`, {}, 6500),
          fetchJSON(`https://${activeHost}/w/api.php?action=parse&page=${encTitle}&prop=sections&format=json&origin=*`, {}, 6500)
        ]);

        const summary = sumRes.status === 'fulfilled' ? sumRes.value : null;
        const sections = secRes.status === 'fulfilled' ? (secRes.value?.parse?.sections || []) : [];

        let targetSec = null;
        if (/theme|symbol|meaning|craft|analysis|tema|makna/.test(low)) {
          targetSec = sections.find((s) => /theme|analysis|style|tema|makna|gaya/i.test(s.line));
        } else if (/ending|plot|story|alur|sinopsis/.test(low)) {
          targetSec = sections.find((s) => /plot|synopsis|story|alur|sinopsis/i.test(s.line));
        } else if (/why|cause|history|origin|context|sejarah|asal|latar/.test(low)) {
          targetSec = sections.find((s) => /cause|background|history|origin|sejarah|latar belakang|asal/i.test(s.line));
        } else if (/legacy|impact|reception|dampak|warisan/.test(low)) {
          targetSec = sections.find((s) => /legacy|impact|reception|dampak|warisan|penerimaan/i.test(s.line));
        }
        if (!targetSec) {
          targetSec = sections.find((s) => /theme|background|cause|plot|history|overview|sejarah|latar|alur|sinopsis/i.test(s.line));
        }

        let deepBlock = '';
        let deepHeading = '';
        if (targetSec) {
          deepHeading = targetSec.line.replace(/<[^>]+>/g, '').trim();
          const secData = await fetchJSON(
            `https://${activeHost}/w/api.php?action=parse&page=${encTitle}&section=${encodeURIComponent(targetSec.index)}&prop=text&format=json&origin=*`,
            {},
            6500
          ).catch(() => null);
          const paras = cleanSectionParagraphs(secData?.parse?.text?.['*'] || '');
          if (paras.length) deepBlock = paras.slice(0, 2).join('\n\n');
        }

        const otherAngles = sections
          .map((s) => s.line.replace(/<[^>]+>/g, '').trim())
          .filter((l) => l && l !== deepHeading && !/^(references|external links|see also|notes|bibliography|further reading|referensi|pranala luar|lihat pula|catatan)$/i.test(l))
          .slice(0, 5);

        const parts = [];
        parts.push(`**${summary?.title || title}**${summary?.description ? ` — ${summary.description}` : ''}`);
        parts.push('');
        if (summary?.extract) {
          parts.push(`${useID ? '**Gambaran Besar:**' : '**Big Picture:**'}\n${summary.extract}`);
        }
        if (deepBlock) {
          parts.push('');
          parts.push(`${useID ? `**Lapisan Lebih Dalam (${deepHeading}):**` : `**Deeper Layer (${deepHeading}):**`}\n${deepBlock}`);
        }
        if (otherAngles.length) {
          parts.push('');
          parts.push(`${useID ? '**Sudut Pandang Lain yang Bisa Kita Bedah:**' : '**Other Angles We Can Unpack:**'} ${otherAngles.join(' · ')}`);
        }
        parts.push('');
        parts.push(useID
          ? `Bagian mana dari **${summary?.title || title}** yang paling bikin kamu penasaran—cerita di baliknya, detail teknisnya, atau sudut pandang lainnya? (Tips: klik ⚙️ kalau mau pasang Gemini API key gratis untuk chat AI bebas dalam Bahasa Indonesia & English!)`
          : `What part of **${summary?.title || title}** grabs your curiosity most—its craft, the real-world backstory, or the big "what if" behind it? (Tip: click ⚙️ to add a free Gemini API key for unrestricted bilingual AI chat!)`);

        return {
          text: parts.join('\n'),
          link: summary?.content_urls?.desktop?.page || null,
          followups: useID
            ? [
                otherAngles[0] ? `Bahas bagian ${otherAngles[0]} dari ${title}` : `Gali lebih dalam soal ${title}`,
                `Kasih sudut pandang berbeda tentang ${title}`,
                `Jadikan ${title} inspirasi ide cerita`
              ]
            : [
                otherAngles[0] ? `Tell me about the ${otherAngles[0]} of ${title}` : `Dig into the themes of ${title}`,
                `Play devil's advocate on ${title}`,
                `Turn ${title} into a creative writing or art idea`
              ]
        };
      }
    } catch {
      // Fall through cleanly
    }

    if (useID) {
      return {
        text: [
          `Topik yang seru banget nih: **"${userMsg}"**`,
          '',
          'Kita bisa bedah dari 3 sudut pandang:',
          '1. **Inti Pertanyaan:** Kita lagi pengen paham *cara kerjanya*, *kenapa ini penting*, atau *langkah praktis* selanjutnya?',
          '2. **Zoom Out vs. Zoom In:** Melihat gambaran besarnya ngasih pola utama, tapi fokus ke satu contoh nyata biasanya bikin diskusinya jauh lebih tajam.',
          '3. **Perspektif Kamu:** Apa yang bikin kamu kepikiran topik ini hari ini?',
          '',
          'Balas pakai satu detail atau pendapatmu (atau tambah Gemini API key gratis lewat ⚙️ buat ngobrol bebas pakai AI Bahasa Indonesia)!'
        ].join('\n'),
        followups: STARTER_PROMPTS.slice(0, 3)
      };
    }

    return {
      text: [
        `That’s a great thread to pull on: **"${userMsg}"**`,
        '',
        'Here are three angles to break it open comprehensively:',
        '1. **Core Question:** What’s the real tension or curiosity underneath this—are we trying to understand *how* it works, *why* it matters emotionally, or *what to do* next?',
        '2. **Zoom Out vs. Zoom In:** Looking from 10,000 feet shows the big pattern; zooming in on one specific example usually reveals the most interesting truth.',
        '3. **Your Personal Lens:** What made you think of this today? Connecting your own hunch makes the discussion way sharper.',
        '',
        'Reply with a specific example or angle (or add a free Gemini API key via ⚙️ in the header for full conversational AI mode) and let’s go deeper!'
      ].join('\n'),
      followups: STARTER_PROMPTS.slice(0, 3)
    };
  }

  async function sendMessage(rawText) {
    const text = (rawText || '').trim();
    if (!text || ui.sending) return;

    const disc = getBubbleState();
    ui.sending = true;
    S.mutate((s) => {
      if (!s.discussion) s.discussion = disc;
      s.discussion.messages.push({ role: 'user', text });
    });
    renderBubble();

    try {
      let reply;
      if (disc.apiKey && disc.apiKey.trim()) {
        try {
          reply = await askGeminiAPI(disc.messages, disc.apiKey, disc.model);
        } catch (err) {
          reply = {
            text: `⚠️ Gemini API call hit an error (${err.message}). Falling back to built-in research mode!\n\n` + (await askBuiltInCompanion(text)).text,
            followups: ['Check my API key in ⚙️ settings', 'Try another topic']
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
    // Safe minimal markdown (bold + line breaks) on already-escaped HTML
    return esc(str)
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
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
              ${hasKey ? `AI Mode (${esc(disc.model || 'gemini-2.5-flash')})` : 'Smart Research Companion · Add free AI key in ⚙️ anytime'}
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
            <div style="font-size:12.5px;font-weight:700;">Optional: Upgrade to Full Gemini AI Chat</div>
            <div class="text-muted" style="font-size:11.5px;">
              Works offline/free without a key via live knowledge synthesis. Or paste a free <a class="ext-link-sm" href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer">Google AI Studio key ↗</a> (stored only in your browser).
            </div>
            <input class="input" type="password" name="apiKey" value="${esc(disc.apiKey || '')}" placeholder="AIza... (leave empty for built-in mode)" />
            <div class="inline-form">
              <select class="select" name="model" style="flex:1;">
                ${['gemini-2.5-flash', 'gemini-3.5-flash', 'gemini-2.5-pro'].map((m) => `<option value="${m}" ${(disc.model || 'gemini-2.5-flash') === m ? 'selected' : ''}>${m}</option>`).join('')}
              </select>
              <button class="btn btn-primary btn-xs" type="submit">Save</button>
            </div>
          </form>
        ` : ''}

        <div class="bubble-messages" id="bubble-messages">
          ${msgsHTML}
          ${ui.sending ? `<div class="bubble-msg msg-bot"><div class="bubble-msg-text">Thinking &amp; gathering angles…</div></div>` : ''}
        </div>

        <form id="bubble-input-form" class="bubble-input-bar">
          <textarea class="input bubble-textarea" id="bubble-input" rows="2" placeholder="Ask a big question, unpack a movie, brainstorm, or debate an idea... (Enter to send)" ${ui.sending ? 'disabled' : ''}></textarea>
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
      S.mutate((s) => {
        s.discussion.messages = [{
          role: 'assistant',
          text: 'Fresh page! What’s on your mind right now—a movie, a book, a piece of history, food, or an idea you want to explore deeply?',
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
        if (window.AtelierUI) window.AtelierUI.toast(disc.apiKey ? 'Gemini AI mode enabled!' : 'Switched to built-in research companion.');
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

  // Boot bubble once DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', renderBubble);
  } else {
    renderBubble();
  }
})();

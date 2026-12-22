---
description: Strict design, layout, copy, and engineering constraints for My Atelier. Always enforce on every edit.
---

# Strict Design & Copy Constraints (My Atelier)

Every edit to HTML, CSS, or JS in this repository MUST obey these hard rules. Reject any pattern on the banned list before writing code.

## 1. Visual Surfaces — Zero Gradients, Zero Glowing Orbs
- **NO multi-color or purple-to-blue gradients**: Never use `linear-gradient(...)` or `conic-gradient(...)` on backgrounds, cards, buttons, headers, banners, FABs, or covers. (Exception: ruled notebook horizontal lines via `repeating-linear-gradient` on `.writing-pad` only.)
- **NO glowing orbs or ambient light blobs**: Never use large `radial-gradient(...)` color washes, glowing bokeh circles, or neon glow `box-shadow` halos. (Exception: subtle `1px–1.5px` dot-grid paper background only.)
- **Flat, honest surfaces**: Use solid ink/paper colors (`--bg`, `--bg-elevated`, `--bg-card`, `--bg-subtle`) with crisp `1.5px–2.5px` borders and hard offset ink shadows (`--shadow`, `--shadow-sm`).
- **Warm editorial ink palette**: Keep dark mode anchored in warm charcoal (`#161513`–`#262420`) with grounded risograph accents (terracotta, sage, slate, vermilion, ochre)—never generic purple-indigo SaaS dark themes.
- **Typography**: Use **Montserrat** everywhere across DOM, canvas, SVG, and printable zines.

## 2. Layout — Zero Centered Heroes, Zero 3-Card Bento Grids, Zero Card-Soup
- **Separate sections with margins, padding, and type contrast — NOT cards**: Never wrap every section, form, list, or content block in a bordered/shadowed `.card` box (and never nest boxes inside boxes). Let page sections breathe directly on the canvas, separated by generous vertical spacing (`24px–36px`), quiet `1px` hairline rules, and clear typographic contrast (bold headings + uppercase small kickers vs clean body text).
- **Reserve bordered/tactile frames strictly for discrete physical artifacts**: Playing cards (Scoundrel), Tarot draws, Polaroid photos, canvases, inputs/textareas, modals, and drawers. Everything else uses open editorial flow.
- **NO centered SaaS hero blocks**: Left-align page headings, mastheads, empty states, starter forms, and printable zine headers. Do not center marketing-style hero boxes with `margin: 0 auto` + `text-align: center`.
- **NO 3-card bento grids**: Never use symmetric 3-column card bento layouts (`.grid-3`) for feature picks, cards, dashboards, or galleries.
- **Use editorial layouts instead**:
  - `.editorial-pair` (asymmetric 2-column split, e.g., `1.08fr 0.92fr`) for paired picks.
  - `.editorial-strip` (full-width compact horizontal strip) for secondary callouts like Fun Fact or Vibe summaries.
  - `.grid-2` (2-column index) or `.stack` (single-column feed) for libraries, links, scrapbooks, and lists.
  - Dedicated narrow utility rows (`.vitals-row`, `.tarot-spread`) are allowed only for inline numeric meters or literal 3-card tarot draws—never card bento showcases.
- **Mobile-first containment**: Every grid column on narrow screens (`<= 820px`) must use `minmax(0, 1fr)` with `min-width: 0; max-width: 100%; overflow-wrap: anywhere;` so nothing overflows horizontally on phones.

## 3. Copy — Zero Filler, Zero Cheerleader Fluff
- **Cut all filler copy**: No motivational cheerleading (*"Zero guilt, zero streaks"*, *"no pressure to be perfect"*, *"little brain snack"*), no redundant subtitles that merely restate the page title, and no multi-sentence empty-state lectures.
- **Be direct and concrete**: Labels, buttons, and empty states should be short, plain, and useful (ideally 2–10 words). Keep bilingual EN/ID support with English prioritized first.

## 4. Product & Engineering Invariants
- **5-room structure**: `Today`, `Search`, `Play & TTRPG`, `Sports`, `Studio & Media`. Never re-add a Money room or a Movement/PRs tracker.
- **Clean slate for new visitors**: `Currently Into` starts empty; Solo TTRPG starts with zero pre-made stories (no Rowan Vale); every story is deletable with a mobile-safe 2-tap confirm.
- **Zero Reddit links** anywhere (ISP-blocked in user's region).
- **Static GitHub Pages + Local parity**: Never commit `atelier-data.json`; always bump `?v=NN` in `index.html` and `CACHE_NAME` in `sw.js` on deploys so phones bypass GitHub Pages HTTP caching.

## 5. Mandatory Pre-Commit Audit
Before committing any UI change, verify across `styles.css`, `index.html`, and `js/*.js`:
1. `0` multi-color `linear-gradient` backgrounds (excluding `.writing-pad` ruled lines).
2. `0` ambient `radial-gradient` glowing orbs (excluding `<= 2px` dot-grid paper).
3. `0` `.grid-3` 3-card bento grids.
4. No centered hero wrappers (`text-align: center` only on tiny icons, stamps, PIN inputs, or card pips).
5. All 5 rooms load cleanly with zero console/JS syntax errors on desktop and phone viewports.

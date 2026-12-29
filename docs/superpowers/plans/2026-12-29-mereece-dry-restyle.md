# Mereece Dry Bold Restyle Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Restyle the four rooms below the hero into a bold dark editorial gallery using her real photos.

**Architecture:** Static page: `index.html` (hero inline CSS + room markup), `css/sections.css` (all room styles), `js/content.js` (editable content), `js/sections.js` (burger observer, gallery, lightbox, contact, reveal). Tests are Playwright scripts in `tests/*.test.cjs`, run with `node tests/run.cjs [name-filter]`.

**Tech Stack:** HTML, CSS, vanilla JS, Playwright (preinstalled; `require('playwright')`).

**Spec:** docs/superpowers/specs/2026-12-29-mereece-dry-restyle-design.md (amends docs/superpowers/specs/2026-12-29-mereece-dry-site-design.md)

## Global Constraints
- The hero (`<main class="hero">…</main>`, its inline `<style>` rules and the drawer script) must render identically: do not edit hero markup or hero CSS rules; only `<head>` font links may change.
- Only Known facts may appear as hers: TV and radio host; multimedia personality; presenter across radio, TV and corporate MC; Durban Youth Radio (presenter, year to confirm); Durban, South Africa; Instagram @me_reecedry. Unknowns stay visible as muted text containing "to add", "to come" or "to confirm".
- Instagram URL exactly `https://www.instagram.com/me_reecedry/`, `target="_blank" rel="noopener"`.
- Section ids stay `story`, `jobs`, `gallery`, `message`; each room keeps one `h2.room-label`.
- Tokens in `css/sections.css` `:root`: `--ground: #121110; --cream: #efeee9; --muted: #9d9a93; --accent: #ee7a3a; --magenta: #ac2f63; --ink: #141414;`.
- Fonts: add `Inter+Tight:wght@500;600` to the existing Google Fonts link. Display type `font-family: "Inter Tight", var(--font-hn)`, weight 600, `letter-spacing: -0.035em`, `line-height: 0.95`.
- Room labels read exactly `(01) Story`, `(02) Jobs`, `(03) Gallery`, `(04) Message`, Inter 14px, `--muted`, no uppercase, no letter-spacing.
- No forms, iframes, shadows, gradients or emoji. Under `prefers-reduced-motion: reduce` nothing moves (ticker, hovers, reveals, card motion).
- No horizontal scroll at 390px; 16px+ side gutters on phones; content max width 1320px.
- Her photos are ~345×463px: no `img` from `assets/gallery/` or `assets/story.webp` may render wider than 480 CSS px outside the lightbox.
- Every test file must pass: `node tests/run.cjs`.

## Review Focus
- Burger readability: the fixed burger must stay visible over dark rooms and over the orange/cream/magenta Jobs cards.
- Sticky stacking cards on phones (short viewports) must not hide card content.
- Reveal + sticky interplay must never leave a card or photo invisible.
- Lightbox must still open from real photos with keyboard and focus behaviour intact.
- Long words in huge display type must not overflow at 390px.

---

### Task 1: Dark theme, labels, Story and ticker

**Files:** Modify `index.html` (font link, Story markup, ticker after Story), `css/sections.css`, `js/sections.js` (burger observer); Test: update `tests/story.test.cjs`, `tests/shell.test.cjs` where labels/colours changed; add `tests/theme.test.cjs`.

**Interfaces:** Produces the tokens above, `.display` class (display type), `.room-label` style, `.ticker` band. Later tasks reuse `.display` and tokens.

- [ ] **Step 1: Write failing tests** in `tests/theme.test.cjs`:
  - `rooms are dark`: computed `background-color` of `body` below the hero and of `#story` is `rgb(18, 17, 16)`; `#story` text colour `rgb(239, 238, 233)`.
  - `room labels`: the four `h2.room-label` texts are exactly `(01) Story`, `(02) Jobs`, `(03) Gallery`, `(04) Message`.
  - `story headline`: `#story h2.display` text is `TV & Radio Host. Multimedia Personality. Durban.`; its computed font-family starts with `"Inter Tight"`.
  - `story portrait`: `#story img` has `src` ending `assets/story.webp`, alt `Black and white portrait of Mereece with her hand across her face`, rendered width ≤ 480.
  - `ticker`: `.ticker` exists between `#story` and `#jobs`, `aria-hidden="true"`, its text contains `TV Host`, `Radio Host`, `MC`, `Multimedia Personality`; under reduced motion its track's `animation-name` is `none`.
  - `burger readable`: at 390×844 scrolled to `#story`, the burger bars' colour contrasts with what is behind it (bars cream on dark, or the button has its own dark fill).
- [ ] **Step 2:** `node tests/run.cjs` → new tests FAIL.
- [ ] **Step 3: Implement.** Story: left column = label, `h2.display` headline (clamp ~3rem→7.5rem), bio paragraphs (keep existing two bio sentences and the muted "Her own words to come." note); right = portrait in a thin cream frame with a small caption `Plate 01 — Instagram, @me_reecedry`. Ticker: full-width band, cream text on `--ground` with accent `✱`-free separators (use `—`), Inter Tight 600 ~2.5–4rem, CSS marquee (duplicate track, `aria-hidden`), stopped under reduced motion. Burger: stays cream over dark; give `.burger` a dark fill (`--ground`) once past the hero so it reads over cards.
- [ ] **Step 4:** `node tests/run.cjs` → all PASS. Screenshot 1440×900 and 390×844 of Story + ticker; look and fix.
- [ ] **Step 5: Commit** `Restyle: dark theme, Story and ticker`.

### Task 2: Jobs as stacking cards

**Files:** Modify `index.html` (`#jobs`), `css/sections.css`; Test: rewrite `tests/jobs.test.cjs`.

**Interfaces:** Consumes tokens and `.display` from Task 1.

- [ ] **Step 1: Failing tests:**
  - `three cards`: `#jobs .job-card` count 3, `h3.display` texts `Radio`, `Television`, `Live & Corporate MC` in order.
  - `card fields`: card backgrounds are `rgb(238, 122, 58)`, `rgb(239, 238, 233)`, `rgb(172, 47, 99)`.
  - `card photos`: card images `assets/gallery/02.webp`, `assets/gallery/11.webp`, `assets/gallery/01.webp`, each with non-empty alt, rendered width ≤ 480.
  - `radio credit`: Radio card contains `.credit` with `.role` `Presenter`, `.work` `Durban Youth Radio`, `.place` `Durban`, `.year` `To confirm`.
  - `slots`: Television and MC cards each contain one `.credit--slot` reading `Role to add`, `Credit to add`, `Place to add`, `Year to add`.
  - `sticky stack`: at 1440×900 each card's computed `position` is `sticky`; at 390×844 every card's full content is reachable (scroll each card into view; its bottom edge ≤ viewport height or the card is not sticky on phones).
  - `no invented years`: no 4-digit number in `#jobs` text.
- [ ] **Step 2:** run → FAIL.
- [ ] **Step 3: Implement.** Each card ~min(88vh, 680px) at ≥900px: photo column (≤ 420px wide, `object-fit: cover`) + big `h3.display` title + credit rows as a thin-ruled list (role/work/place/year). Cards `position: sticky; top: 5vh` with increasing `top` offsets (e.g. +24px each) so the stack shows edges. Phones: cards stack normally (not sticky), photo above text. Text colours meet 4.5:1 on each field.
- [ ] **Step 4:** run → PASS; screenshots 1440 (mid-stack) and 390; look and fix.
- [ ] **Step 5: Commit** `Restyle: Jobs as stacking cards`.

### Task 3: Gallery with her photos

**Files:** Modify `js/content.js` (photos), `js/sections.js` (`renderGallery` label rule), `css/sections.css`; Test: update `tests/gallery.test.cjs`.

**Interfaces:** `window.MD_CONTENT.photos` entries `{ src, alt, caption, source }`; `renderGallery(photos, root)` and lightbox globals unchanged.

Photos (exact, in order; `source` is `Instagram, @me_reecedry` for all):
| src | alt | caption |
|---|---|---|
| assets/gallery/01.webp | Mereece holding a microphone at an event, in a black and white floral dress | At the mic |
| assets/gallery/02.webp | Mereece speaking into a studio microphone at a radio desk | In the studio |
| assets/gallery/03.webp | Mereece interviewing a performer with a handheld microphone | Interview |
| assets/gallery/04.webp | Mereece at a studio desk with a microphone | Studio session |
| assets/gallery/05.webp | Mereece speaking to a room in front of framed artworks | Speaking |
| assets/gallery/06.webp | Mereece with a woman holding a framed certificate | Event |
| assets/gallery/07.webp | Mereece posing at a media wall | Media wall |
| assets/gallery/08.webp | Portrait of Mereece laughing, in an orange top | Portrait |
| assets/gallery/09.webp | Mereece in profile, in a rust orange dress | Profile |
| assets/gallery/10.webp | Mereece smiling through green leaves | Through the leaves |
| assets/gallery/11.webp | Portrait of Mereece with her eyes closed | Stillness |
| assets/gallery/12.webp | Mereece in a pink dress under a pink arch at an outdoor event | Pink arch |

- [ ] **Step 1: Failing tests:** `gallery shows her photos` (12 `button.plate-btn`, first img src ends `assets/gallery/01.webp` with the alt above); `real labels omit unknowns` (no "to come"/"to confirm" text inside real-photo labels; label contains plate `02`… numbering, caption and `Instagram, @me_reecedry`); `photo size cap` (every gallery img width ≤ 480 at 1440); lightbox tests still pass with real photos (open via Enter on first plate, arrow wraps, Esc returns focus). Keep the empty-state tests by calling `renderGallery([], root)`.
- [ ] **Step 2:** run → FAIL.
- [ ] **Step 3: Implement.** Labels for real photos: plate number, caption, source; place/year lines only if present. Grid on dark: 12-col at ≥900px with mixed spans and vertical offsets, images edge-to-edge (no mats), thin `--muted` plate line under each; hover: slight scale + accent plate number (off under reduced motion). Lightbox unchanged apart from colours if needed.
- [ ] **Step 4:** run → PASS; screenshots 1440 and 390 plus lightbox; look and fix.
- [ ] **Step 5: Commit** `Restyle: gallery with her photos`.

### Task 4: Message and whole-page pass

**Files:** Modify `index.html` (`#message`), `css/sections.css`; Test: update `tests/message.test.cjs`.

- [ ] **Step 1: Failing tests:** `book line` (`#message h2.display` text `Book Mereece.`; a `p` reading `For radio, television and live events.`); `handle` (`#message a.handle` text `@me_reecedry`, href exact, colour `rgb(238, 122, 58)`); contact rows Email (`Email to add`, no copy button while empty) and Based in (`Durban, South Africa`) still pass; closing `Mereece Dry — 2026`; `no overflow` full page at 390×844 (`scrollWidth <= clientWidth`); `reduced motion` (no element under `#story, #jobs, #gallery, #message, .ticker` has a running animation or non-zero transition).
- [ ] **Step 2:** run → FAIL.
- [ ] **Step 3: Implement.** Huge display line, handle as a giant accent link (wraps safely on phones), contact rows in a thin-ruled list, closing line small muted. Then a full-page pass at 1440 and 390: spacing rhythm between rooms, consistent label placement, nothing reads plain.
- [ ] **Step 4:** run → PASS; full-page screenshots 1440 and 390; look and fix.
- [ ] **Step 5: Commit** `Restyle: Message and page pass`.

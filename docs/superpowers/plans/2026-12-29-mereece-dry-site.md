# Mereece Dry Site Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add Story, Jobs, Gallery and Message sections below the existing hero so the page becomes Mereece Dry's gallery-style booking site.

**Architecture:** One scrolling page. `index.html` keeps the hero (its CSS stays inline) and gains four `<section>`s. New section styles live in `css/sections.css`; behaviour (hamburger recolour, reveal-on-scroll, gallery render + lightbox, copy button) in `js/sections.js`; editable content (photos, email) in `js/content.js`. No framework, no build.

**Tech Stack:** HTML, CSS, vanilla JS; Google Fonts; Playwright (preinstalled, `require('playwright')`) for tests.

**Spec:** `docs/superpowers/specs/2026-12-29-mereece-dry-site-design.md`

## Global Constraints

- Only facts in the spec's "Known facts" section may appear as hers. Unknown items are visible placeholders (wording contains "to add", "to come" or "to confirm").
- Instagram URL: `https://www.instagram.com/me_reecedry/`, opened with `target="_blank" rel="noopener"`.
- Section ids exactly: `story`, `jobs`, `gallery`, `message`.
- Palette tokens in `css/sections.css`: `--wall` (warm off-white, e.g. `#ecebe6`), `--ink: #141414`, `--muted` (label grey). Hero keeps `--cream: #efeee9`.
- Fonts: Google Fonts only; hero stack `var(--font-hn)` for headings/labels; one serif (e.g. Instrument Serif or Cormorant Garamond) for wall-text paragraphs only.
- No cards with shadows, pills, gradients, purple, emoji. Sections divided by space and a thin ink rule.
- Hero visuals, timings and z-order unchanged except the copy edits in Task 1.
- No `<form>`, no `<iframe>`; assets only from `assets/` (artifact CSP).
- `prefers-reduced-motion: reduce` disables reveal and hover motion; content stays visible.
- No horizontal page scroll at 390px wide.
- Test command: `node tests/run.cjs [filter]` from repo root; exits non-zero on any failure.

## Review Focus

1. Phone width (390×844): `document.documentElement.scrollWidth <= innerWidth` with every section rendered → test `no horizontal overflow on phone` (Task 5).
2. Mobile drawer link: tapping "Story" in the drawer closes it, unlocks body scrolling and lands on `#story` → test `drawer link closes and scrolls` (Task 1).
3. Lightbox keyboard: Esc closes and focus returns to the opening thumbnail; ArrowRight on the last photo wraps to the first → tests in Task 4.
4. No photos yet: gallery shows placeholder frames that are not buttons and cannot open the lightbox → test `placeholders are not clickable` (Task 4).
5. Reduced motion: every section has computed opacity 1 without scrolling → test `reduced motion shows all sections` (Task 5).

---

### Task 1: Test harness, scrollable page shell, hero copy and nav

**Files:**
- Create: `tests/run.cjs`, `tests/shell.test.cjs`, `css/sections.css`, `js/content.js`, `js/sections.js`
- Modify: `index.html`

**Interfaces:**
- Produces: test file format — each `tests/*.test.cjs` exports an array of `{ name: string, viewport?: {width, height}, context?: object, run: async (page) => void }` (throw to fail). `run.cjs` opens `file://<repo>/index.html` per test in a new context (`{ viewport, ...context }`), waits 3000 ms for the hero entrance, calls `run(page)`, prints `PASS name` / `FAIL name: message`, exits 1 on any failure. Optional argv[2] filters by substring of test name. Default viewport 1440×900.
- Produces: `index.html` loads `css/sections.css` in `<head>` after the inline `<style>`, and `js/content.js` then `js/sections.js` before `</body>` (after the existing inline script).
- Produces: `window.MD_CONTENT = { email: '', photos: [] }` in `js/content.js` (photo shape: `{ src, alt, caption, place, year }`).
- Produces: in `js/sections.js`, the `#burger` gets class `on-light` whenever `.hero` is not intersecting the viewport (IntersectionObserver, threshold 0); `.burger.on-light .bars i { background: var(--ink) }`.

- [ ] **Step 1: Write the failing tests in `tests/shell.test.cjs`**
  - `page scrolls past hero`: `scrollHeight > innerHeight * 2`; `.hero` height equals `innerHeight` (±2px).
  - `sections exist`: `#story, #jobs, #gallery, #message` each present as `section`.
  - `nav targets`: desktop `.cluster` links include hrefs `#story`, `#jobs`, `#gallery`, `#message`; an `a[href="https://www.instagram.com/me_reecedry/"]` exists; no link text matches `/TikTok|YouTube/`.
  - `hero copy`: `.footer .left` text contains `TV & Radio Host`, `Multimedia Personality`, `Durban, South Africa`; `.footer .right` contains `Find her on` and `@me_reecedry`; page text has no `Marcus` and no `The Office`; header year reads `2026`.
  - `burger recolours on light sections` (390×844): after `#story` `scrollIntoView()` and 500 ms, `#burger` has class `on-light`; after scrolling to top, it does not.
  - `drawer link closes and scrolls` (390×844): click `#burger`, click drawer link `Story`; after 1000 ms `.hero` lacks `is-open`, `document.body.style.overflow === ''`, and `#story` top is within `[-5, 120]` px of the viewport top.

- [ ] **Step 2: Run `node tests/run.cjs` — expect FAILs** (harness file must exist first; write `run.cjs` in this step if needed so failures are reported, not a crash).

- [ ] **Step 3: Implement**
  - `index.html`: remove `overflow: hidden` from `body` and the `html, body { height: 100% }` rule (hero keeps its own calc height). Footer copy per spec (left three lines; right `Find her on` / link `Instagram @me_reecedry`). Year `2026`. Desktop nav and drawer Site Index: Story, Jobs, Gallery, Message with `#` targets (keep stagger delays: desktop nav `1000 + i*80`ms, drawer `300 + i*80`ms). Social column and drawer Find Me: Instagram only. Add the four empty `<section id>` elements after `.hero` (inside `body`, outside `main.hero`). Link the new CSS/JS files.
  - `css/sections.css`: tokens, `body` background stays `var(--ink)`; sections `background: var(--wall); color: var(--ink)`; serif font `<link>` goes in `index.html` head.
  - `js/sections.js`: burger observer.
  - Smooth scrolling: `html { scroll-behavior: smooth }` except under reduced motion.

- [ ] **Step 4: Run `node tests/run.cjs shell` — all PASS.**

- [ ] **Step 5: Commit** `git add index.html css js tests && git commit -m "Make page scroll; hero copy and nav for Mereece"`

### Task 2: Story section

**Files:** Modify `index.html`, `css/sections.css`. Create `tests/story.test.cjs`.

**Interfaces:**
- Consumes: Task 1 tokens and harness.
- Produces: shared classes reused by later sections — `.room` (section padding/grid), `.room-label` (uppercase micro-label, e.g. `Room I — Story`), `.wall-text` (serif paragraph), `.frame` (thin ink line + mat around an image or placeholder), `.wall-label` (plate caption block: `.plate`, `.title`, `.meta`), `.placeholder` (empty frame with centred muted text).

- [ ] **Step 1: Failing tests** — `story content`: `#story .room-label` text `Room I — Story`; `#story .wall-text` contains `radio`, `TV` (case-insensitive) and `Durban`; contains no year/brand not in the spec (assert it does not match `/award|winner|\b(19|20)\d\d\b/i`); `#story .frame .placeholder` text contains `Photo to come`; `#story .wall-label .plate` text `Plate 01`. `story stacks on phone` (390×844): frame's left edge ≥ 16px and right edge ≤ 374px.
- [ ] **Step 2: Run `node tests/run.cjs story` — FAIL.**
- [ ] **Step 3: Implement** markup and styles. Two columns on ≥ 900px (text left, frame right), one column below. Bio written only from Known facts, plus one muted line: `Her own words to come.`
- [ ] **Step 4: Run `node tests/run.cjs` — all PASS.**
- [ ] **Step 5: Commit** `Add Story room`.

### Task 3: Jobs section

**Files:** Modify `index.html`, `css/sections.css`. Create `tests/jobs.test.cjs`.

**Interfaces:**
- Consumes: `.room`, `.room-label` from Task 2.
- Produces: `.credit-group` (with `h3`) containing `.credit` rows; each row has `.role`, `.work`, `.place`, `.year` spans.

- [ ] **Step 1: Failing tests** — `jobs groups`: `#jobs .room-label` text `Room II — Jobs`; `h3` texts in order `Radio`, `Television`, `Live & Corporate MC`. `radio credit`: first Radio `.credit` has `.role` `Presenter`, `.work` `Durban Youth Radio`, `.place` `Durban`, `.year` `To confirm`. `slots marked`: Television and Live & Corporate MC each have ≥ 1 `.credit` whose text contains `to add` (case-insensitive). `jobs columns on desktop`: first `.credit`'s `.role` and `.work` share the same `offsetTop`; at 390px `.work`'s top is greater than `.role`'s.
- [ ] **Step 2: Run — FAIL.**
- [ ] **Step 3: Implement.** Rows as a 4-column grid on ≥ 900px, stacked below; thin ink rules between rows; row hover shifts background slightly (no motion under reduced motion).
- [ ] **Step 4: Run — all PASS.**
- [ ] **Step 5: Commit** `Add Jobs room`.

### Task 4: Gallery section and lightbox

**Files:** Modify `index.html`, `css/sections.css`, `js/sections.js`. Create `tests/gallery.test.cjs`.

**Interfaces:**
- Consumes: `window.MD_CONTENT.photos` (Task 1), `.frame`, `.wall-label`, `.placeholder` (Task 2).
- Produces: `renderGallery(photos: Array, root: HTMLElement): void` in `js/sections.js` — with photos, renders one `<button class="plate-btn" data-index>` per photo (containing `.frame img` and `.wall-label` with `Plate 0N` numbering starting at 02, since Story holds Plate 01); with an empty array renders 6 `.frame .placeholder` items (`Photo to come`) that are `div`s, not buttons. Lightbox: `#lightbox` dialog element (`role="dialog" aria-modal="true"`), hidden via `hidden` attribute; `openLightbox(index)`, `closeLightbox()`; keys Esc / ArrowLeft / ArrowRight (wrapping); focus moves to the close button on open and back to the opening button on close; `body.style.overflow` locked while open.

- [ ] **Step 1: Failing tests** (tests inject photos by calling `renderGallery` with 3 fake entries whose `src` is `assets/bg.webp`):
  - `gallery label`: `#gallery .room-label` text `Room III — Gallery`.
  - `placeholders are not clickable`: with default content, `#gallery .placeholder` count is 6, `#gallery .plate-btn` count is 0, clicking the first placeholder leaves `#lightbox` hidden.
  - `plates numbered from 02`: after injecting 3 photos, plate texts are `Plate 02`, `Plate 03`, `Plate 04`.
  - `lightbox opens and closes with focus return`: click 2nd `.plate-btn` → `#lightbox` visible, caption matches photo 2; press Escape → hidden and `document.activeElement` is that button; `body.style.overflow === ''`.
  - `lightbox wraps`: open the 3rd, press ArrowRight → caption of photo 1.
- [ ] **Step 2: Run — FAIL.**
- [ ] **Step 3: Implement.** Salon hang: CSS grid with varied spans (e.g. every 3rd item spans 2 rows on desktop), single column on phones. Images `loading="lazy"`, `object-fit: cover`. Hover scales the image to 1.03 inside its frame (off under reduced motion). Lightbox: ink backdrop, image contained, wall label below, prev/next/close buttons with visible focus states and aria-labels. Call `renderGallery(MD_CONTENT.photos, document.querySelector('#gallery .hang'))` on load.
- [ ] **Step 4: Run — all PASS.**
- [ ] **Step 5: Commit** `Add Gallery room and lightbox`.

### Task 5: Message section, reveal motion, phone and reduced-motion checks

**Files:** Modify `index.html`, `css/sections.css`, `js/sections.js`. Create `tests/message.test.cjs`.

**Interfaces:**
- Consumes: `MD_CONTENT.email`, `.room`, `.room-label`.
- Produces: `#message` with `.book-line`, `.contact` list (`dt`/`dd` pairs: Instagram, Email, Based in). Email `dd`: if `MD_CONTENT.email` is empty, text `Email to add` and no button; else the address as selectable text plus `<button class="copy">Copy</button>` that calls `navigator.clipboard.writeText` (on rejection, select the text) and shows `Copied` for 2s. Reveal: elements with `.reveal` start at `opacity: .001; transform: translateY(24px)` only when `html` has class `js-reveal` (added by script, not under reduced motion) and get `.is-in` when 15% visible.

- [ ] **Step 1: Failing tests:**
  - `message content`: `#message .room-label` `Room IV — Message`; `.book-line` text `Book Mereece for radio, television and live events.`; Instagram link present in `.contact`; `Based in` value `Durban, South Africa`.
  - `email placeholder has no copy button`: `.contact` contains `Email to add`, `#message .copy` count 0.
  - `copy button when email set`: set `MD_CONTENT.email = 'test@example.com'` before render (re-run the render function `renderContact()` exported on `window`), `.copy` exists and the address is visible.
  - `no horizontal overflow on phone` (390×844): scroll to bottom over 2s; `scrollWidth <= innerWidth`.
  - `reduced motion shows all sections` (context `{ reducedMotion: 'reduce' }`): every `.reveal` element has computed opacity `1` without scrolling.
  - `reveal shows on scroll`: `#jobs .reveal` first element gets `.is-in` after `scrollIntoView` + 1200 ms.
- [ ] **Step 2: Run — FAIL.**
- [ ] **Step 3: Implement** markup, `renderContact()`, reveal observer; add `.reveal` to each section's label, heading/text block and frames/rows. Closing line: `Mereece Dry — 2026`.
- [ ] **Step 4: Run `node tests/run.cjs` — all PASS (all files).**
- [ ] **Step 5: Commit** `Add Message room and reveal motion`.

### Task 6: Publish and visual check (controller, not a subagent)

- [ ] Take desktop (1440×900) and phone (390×844) full-page screenshots; fix anything visibly broken (one pass).
- [ ] Publish to artifact `1Yi64Dz5RGN7uK4cn3R2tK` with `publish_files`: `index.html`, `css/sections.css`, `js/content.js`, `js/sections.js`, `assets/bg.webp`, `assets/portrait.webp`.
- [ ] Commit any fixes; push `claude/practical-darwin-0kjl2x`.

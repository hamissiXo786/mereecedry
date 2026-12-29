# Mereece Dry site — design

## Intent

Mereece Dry is a TV and radio host, multimedia personality and corporate MC
based in Durban, South Africa (Instagram: @me_reecedry). The site is her
booking calling card: a producer, brand or event planner should land on it,
see who she is and what she has hosted, and know how to book her. The feel is
a gallery: walking through an exhibition of her work, not reading a CV.

The full-screen hero (scrolling name, cutout portrait, header nav) already
exists in `index.html` and is published as a claude.ai artifact. This work
adds the rest of the site below it.

## Goals

- One long page under the existing hero, with sections Story, Jobs,
  Gallery and Message. The existing nav links (Story, Jobs, Message) jump to
  their sections. Gallery is reached by scrolling (it is also added to the
  mobile drawer's Site Index list and the desktop nav).
- Gallery feel: off-white wall, near-black type, generous space, museum-style
  wall labels and plate numbers, framed images.
- Real content only. Anything not confirmed is visibly marked as a slot for
  her to fill in.
- Works at phone width (~390px) and desktop; respects reduced motion.

## Non-goals

- No CMS, no backend, no contact form (the artifact viewer cannot submit
  forms), no embedded video players (the viewer blocks YouTube/iframes).
- No framework or build step.

## Anti-goals (failure even if it works)

- Invented credits, quotes, awards, brands or contact details presented as
  hers. She is a real person; nothing about her is made up.
- A generic template look (cards with shadows, pill buttons, gradients,
  purple, emoji).
- Breaking the existing hero's look, timings or z-order.

## Constraints

- Single `index.html` plus files in `assets/`, published to the existing
  artifact (slug `1Yi64Dz5RGN7uK4cn3R2tK`) with the artifact server's
  `publish_files` tool. Assets must be local files (the viewer's CSP blocks
  other hosts). Fonts only from Google Fonts.
- The hero currently locks scrolling (`html, body { height: 100% }`,
  `body { overflow: hidden }`). This must change so the page scrolls, while the
  hero keeps its exact one-viewport composition.
- The header and hamburger are cream (`#efeee9`) and designed for the dark
  photo. The hamburger is `position: fixed`, so it must stay visible over the
  off-white sections (for example switch its bar colour to ink once the hero
  scrolls out of view, via IntersectionObserver on the hero).
- Hash links only as plain `#name` (artifact rule); section ids: `story`,
  `jobs`, `gallery`, `message`.

## Known facts (the only facts to use)

From public search snippets of her Instagram and Facebook profiles:

- TV and radio host; multimedia personality.
- Radio personality, TV presenter and entertainer.
- Works at Durban Youth Radio Station (marked "to confirm" on the page).
- Full-time presenter across radio, TV and corporate MC work.
- Based in Durban, South Africa.
- Instagram: https://www.instagram.com/me_reecedry/

No show names, events, brands, years, email or agent are known.

## Approaches

1. **One long page under the hero (chosen).** Same file, same artifact, plain
   HTML/CSS/JS like the hero. Nav links scroll to sections. Keeps one
   shareable link and the scroll itself reads as walking through rooms.
2. Multi-page artifact (index.html + story.html + …). More "pages", but each
   is a separate document with duplicated chrome, and the gallery walk is
   broken into clicks. Rejected: more to maintain, no gain in feel.
3. A framework site (Astro/Next). Needs a build step and hosting the artifact
   doesn't give. Rejected.

The user approved approach 1 and the design below.

## The design

### Hero (existing, minimal changes)
- Keep everything as is.
- Replace the leftover template footer copy: left block becomes
  `TV & Radio Host` / `Multimedia Personality` / `Durban, South Africa`;
  right block becomes `Find her on` / `Instagram @me_reecedry` (link).
- Header nav links: Story → `#story`, Jobs → `#jobs`, Message → `#message`;
  add Gallery → `#gallery` to the nav stacks and the mobile drawer list.
  Social: Instagram → her profile (opens in new tab). TikTok and YouTube have
  no known accounts: remove them (do not link to guessed accounts).
- Year `2025` in the header: change to `2026`.

### Section palette and type
- Wall: an off-white with a slight warm-grey bias (builder picks, e.g.
  `#ecebe6`), ink `#141414`, a muted label grey for captions. Cream from the
  hero stays the hero's.
- Type: the hero's Helvetica Neue stack for headings and labels; a refined
  serif (Google Fonts, e.g. a "Cormorant" or "Instrument Serif" class face)
  for the bio and wall-text paragraphs only, to give the exhibition-panel
  feel. Uppercase micro-labels with letter-spacing for section titles and
  plate numbers.
- Sections are separated by space and a thin ink rule, not by boxes.

### Story (`#story`)
- Left: section label (`Story` with a room number, e.g. `Room I`), large
  heading (her name or a one-line description), and a short wall-text bio
  built only from the known facts, plus a muted line saying she can add her
  own words here.
- Right: one large framed portrait (thin ink frame line, generous mat) with a
  wall label under it (`Plate 01` / `Mereece Dry` / `Durban, 2026` /
  `Photograph`). Uses a real photo once provided; until then an empty frame
  with a clear "Photo to come" label.
- Stacks to one column on phones.

### Jobs (`#jobs`)
- Label `Room II — Jobs`. An exhibition-index list under three headings:
  `Radio`, `Television`, `Live & Corporate MC`.
- Each row: role, show/event, place, year, laid out like a museum label in
  columns on desktop and stacked on phones.
- Radio contains `Presenter — Durban Youth Radio — Durban — (to confirm)`.
  Television and Live & Corporate MC each contain a clearly marked slot row
  ("Credit to add"). Nothing invented.
- On desktop, hovering a row may float a preview image if the row has one
  (data attribute); rows without images just highlight.

### Gallery (`#gallery`)
- Label `Room III — Gallery`. A salon-style hang: images of varied sizes in
  a loose grid, each framed with a wall label (`Plate 0N`, caption, place,
  year).
- Clicking an image opens a full-screen viewer (ink backdrop, caption,
  previous/next, close button, Esc/arrow keys, focus trapped and restored).
- Driven by one JS array of `{src, caption, place, year, alt}` so photos can be
  added in one place. Until photos are provided: the existing cutout
  (`assets/portrait.webp` is a transparent 16:9 canvas, so it is not a good
  gallery image) is NOT reused; instead show 4–6 empty frames labelled
  "Photo to come".

### Message (`#message`)
- Label `Room IV — Message`. Large line inviting bookings ("Book Mereece for
  radio, television and live events").
- Contact list: Instagram (link), Email (a visibly marked placeholder slot,
  with a Copy button that only appears once a real address is set), Based in
  Durban, South Africa.
- Closing footer line with her name and the year.

### Motion
- Sections fade/rise in gently as they enter view (IntersectionObserver,
  starting from a visible-enough state so nothing is stuck invisible;
  disabled under `prefers-reduced-motion`).
- Gallery frames have a subtle hover (image scales slightly inside its
  frame). Nothing else.

## Left to the builder

- Exact wall colour, serif choice, spacing scale and grid proportions.
- Exact wording of slot labels, as long as they are clearly placeholders.
- Whether the header becomes sticky after the hero (default: no; only the
  hamburger stays fixed, recoloured over light sections).

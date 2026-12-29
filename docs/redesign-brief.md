# Mereece Dry redesign: build brief

Why: `docs/critique-2026-12-29.md`. Idea: **the page has a voice**. Sound is the one motion
language and scroll speed is the volume. Bold, warm, joyful, poster-like. Not a dark template.

## Shared (already built, do not edit)
- `index.html`: final markup and copy. `css/base.css`: tokens, `.display`, `.room-label`, `.levels`.
- `js/motion.js`: `MD.onFrame(fn)`, `MD.enter(el)` (adds `.is-in`), `MD.swell(heading, min, max)`,
  `MD.setPaused(bool)`, `MD.reduced`, `MD.paused`, `MD.level`. Meters fill `[data-levels]` by themselves.
- Each room sets `--room` (its background; the meter uses the same colour).

## Rules for every room
- Edit only your own files. Do not edit index.html; if it needs a change, say so in your report.
- Plain CSS and ES5-style JS like the existing files. No libraries. Short comments that say why.
- No invented facts, no new copy. No gradients, no glows, no rounded cards, no drop shadows,
  no uppercase letter-spaced labels, no hairline boxes around things.
- Photos are about 345px wide: never show one wider than 480px. Halftones can be any size.
- Text contrast at least 4.5:1 (3:1 at 24px bold and up). `--ink` on colour, `--cream` on magenta or ground.
- Body text at least 16px, small text at least 14px. Tap targets at least 44px high.
- No sideways scroll at 320, 390, 768, 1024, 1440, 1920 wide. Nothing essential off screen at 1280x640.
- A room must not clip vertically (no `overflow: hidden` on it) or its meter disappears; use
  `overflow-x: clip` if something must bleed off the side.
- Hide things for an entrance only under `html.js-motion`. With no JS, reduced motion or in print,
  everything is visible and still. Animate transform, translate, opacity or clip-path only.
- Self-running motion stops when `MD.paused` (class `motion-paused` on html). Scroll-linked motion stays.

## Rooms
### Story (`css/story.css`, `js/story.js`, plus `.ticker`), `--room: var(--orange)`, ink text
A full-screen poster. The halftone portrait is huge: about 60vw on the right on desktop, height at
least the screen, standing on the bottom edge and bleeding off the right. The headline is the biggest
type on the page (about 13vw, lines tight), at the left, printed over the portrait's edge so face and
letters interlock without covering her eyes or mouth. Lead and second paragraph under it, max 34ch.
Lines slide up out of a mask on entry (`.line` clips, `.line > span` moves, 90ms stagger), and the
portrait drifts slower than the text on scroll (about 60px over the room). On phones: headline, then
paragraphs, then the portrait full-bleed at the bottom, touching the room's end.
Ticker: two crossed bands (`--a` magenta with cream text rotated -2.5deg, `--b` cream with ink text rotated 2deg,
each wider than the screen so no corner shows) over a ground-coloured strip. Fill the tracks in JS with
"TV Host, Radio Host, MC, Multimedia Personality" separated by a small round dot, in Archivo 850 at
clamp(2rem, 5vw, 4.5rem). The bands run in opposite directions; speed is slow at rest, rises with `MD.level`, and
flips with scroll direction. Seamless loop. `.motion-toggle` is a real button, bottom right, 44px, reading
"Pause motion" / "Play motion" with aria-pressed, calling `MD.setPaused`. Hidden under reduced motion.

### Jobs (`css/jobs.css`, `js/jobs.js`), a radio dial tuned by scrolling
Three `.station`s, each `position: sticky; top: 0; min-height: 100svh`, so each new one rises over the
last with its meter in front. Rooms: radio `--sky` ink, tv `--cream` ink, mc `--magenta` cream.
Title enormous (width axis free: "Radio" about 30vw, "Television" about 17vw, "MC" about 38vw with its
`small` line "Live & Corporate" above it at about 5vw), filling the screen edge to edge, photo (max 420px) standing in front of it slightly
rotated (-3, 2, -2deg), text block bottom left, bigger than a caption (role 1.75rem bold, work 1.25rem).
Photo and title drift at different speeds while the station is on screen. Give each title
`MD.swell(title, min, max)` with values that still fit the screen.
Dial: `.dial` is sticky at the bottom of the section above all stations, about 5rem high, ground background, cream
text: a row of tick marks across the full width (JS, taller every fifth), three station links placed
at 1/6, 3/6 and 5/6, and an orange needle whose x follows scroll progress through the three stations
smoothly and trembles slightly with `MD.level`. The current station's link gets `aria-current="true"` and bold orange text.
Clicking a link scrolls to that station (sticky elements confuse anchor jumps: compute the target
yourself, and keep the href working without JS). On short screens (height under 560px) or reduced motion, drop sticky: stations stack plainly and the dial becomes a simple static row.
The section must end cleanly with nothing under the dial.

### Gallery (`css/gallery.css`, `js/gallery.js`, `#lightbox`), `--room: var(--ground)`, cream text
Photos from `MD_CONTENT.photos` (14) in columns that drift at different speeds as you scroll: 4 columns
from 1100px, 3 from 700px, 2 below. Alternate columns move against each other (about ±12vh over the room),
tight 12px gaps, photos fill the columns edge to edge of the screen so it reads as a wall of her,
not a scatter. Never wider than 480px each (use 5 columns above 1800px). DOM order must read sensibly by keyboard.
Title "Gallery." enormous (about 24vw) at the top, `MD.swell`, and photos slide over its lower part.
Photos enter by a clip-path wipe from the bottom, staggered by column. On hover or focus: that photo stays full, all others dim to 35%
opacity, it scales 1.04 inside its frame, and its caption appears on a solid orange tag at the photo's bottom left. On touch screens captions are always shown as plain text under the photo.
Column drift must never uncover a gap or overlap the next room. The columns' bottoms should end ragged but contained.
Lightbox: keep the old behaviour exactly (Esc, wrapping arrows, Tab kept inside, focus return, scroll lock,
modified arrows left alone, live caption). Old code: /tmp/claude-0/s/227036613976/scratchpad/old/sections.js and sections.css. New look:
full-screen in ground, photo up to 480px wide, caption in Archivo, count such as "4 of 14". Moving between photos slides in the direction travelled. Above menus (z-index over 50). Keep `window.renderGallery/openLightbox/closeLightbox`.

### Message (`css/message.css`, `js/message.js`) and top bar (`css/topbar.css`, `js/topbar.js`), `--room: var(--pink)`, ink text
A full-screen closing poster. "Book Mereece." is about 15vw on two lines, `MD.swell`. The laughing halftone
stands on the bottom edge at the right (about 48vw on desktop, full-bleed at the bottom on phones), the type
printed over its edge without covering her face, and she bounces a little (scale from the bottom, max 1.03) with
`MD.level` and a slow idle sway. `.cta` is one huge solid ink bar with cream Archivo text (1.5rem or more, 4.5rem high,
square corners, no arrow); on hover it fills with a row of level-meter bars in orange rising behind the text (aria-hidden, built in JS).
Handle under it in bold. `.email` is filled from `MD_CONTENT.email` with a Copy button (old code in /tmp/claude-0/s/227036613976/scratchpad/old/sections.js,
`renderContact`), and stays hidden while empty. Closing line at the very bottom.
Top bar: fixed, `--bar` high, z-index 39, slides in once the hero has left the screen and out again over the hero.
Ground background, cream text, the current section's link in orange with `aria-current="true"`; `.topbar-book` is a solid
orange block, full bar height, ink text. While hidden it must not be focusable (`visibility: hidden`). On phones
(under 640px) links are hidden: name on the left, Book block in the middle-right, and the existing `#burger`
(fixed top right, z-index 50, 40px, cream bars) sits over the bar's right end, vertically centred in it, so nothing ever collides with content again.
Without JS the bar stays hidden. Sections reached by a link must not hide their label or title under the bar.

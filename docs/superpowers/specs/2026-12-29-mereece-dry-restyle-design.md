# Mereece Dry — bold restyle (design)

Approved by the user on 2026-12-29 ("Build the restyle") after they sent a screen
recording of a bold personal-portfolio theme as reference and said the current
site felt too plain. This amends the 2026-12-29 site design; everything not
changed here stands (known-facts rule, no invented facts, no forms/iframes,
reduced motion, 390px phones, hero untouched).

## Intent
Keep the "gallery" idea (numbered plates, rooms) but make it bold and editorial:
dark ground, very large tight display type, one sharp accent, big photo fields,
stacking cards. Take the reference's *moves*, not its look: no lime, no purple,
no copied layout, name or logo.

## Anti-goals
- Recreating the reference theme. - Invented facts (credits, dates, captions
  claiming events). - A hero change (hero markup/CSS/timings stay exactly as is).

## Decisions
- Ground `--ground #121110`; text `--cream #efeee9` (the hero's cream); muted
  `--muted #9d9a93`; accent `--accent #ee7a3a` (sampled from her orange dress in
  the hero). Card fields: accent orange (ink text), cream (ink text), magenta
  `--magenta #ac2f63` (cream text; sampled from her pink dress photo).
- Display type: Inter Tight 600 (Google Fonts), letter-spacing -0.035em,
  line-height 0.95. Body: Inter 400, 17px. Instrument Serif italic only for small
  asides.
- Section labels become `(01) Story`, `(02) Jobs`, `(03) Gallery`, `(04) Message`
  — small, muted, sentence case, no tracking.
- Story: huge headline of known facts, her black-and-white portrait, the bio.
- Ticker band after Story with known roles, accent on dark.
- Jobs: three full-width sticky stacking cards (Radio / Television / Live &
  Corporate MC), each a flat colour field with one of her photos, a huge title and
  credit rows; unknowns stay as muted "to add" slots.
- Gallery: her 12 photos, bold mixed-span grid on dark, plate numbers; lightbox
  kept. Real photos show plate, a short visual caption and "Instagram,
  @me_reecedry"; missing place/year are omitted, not marked.
- Message: huge "Book Mereece." line, handle huge in accent, email slot, location.
- Photos are ~345×463px (taken from a screen recording of her Instagram); never
  render them wider than ~480 CSS px except the lightbox.

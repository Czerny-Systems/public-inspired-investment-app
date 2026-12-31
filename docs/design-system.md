# Design system: black liquid glass

Northstar Invest uses an original visual identity: a pure black canvas,
ambient aurora glows, and translucent glass surfaces with backdrop blur,
hairline borders, and a bright top-edge highlight, in the spirit of
iPhone-style liquid glass. It is implemented in one file,
`apps/web/src/styles/`, with design tokens as CSS custom properties on
`:root`. There is no CSS framework and no component library; the system is
small enough to hold in one stylesheet, and every rule in it is there on
purpose.

The decision and its trade-offs are recorded in
[ADR 0005](adr/0005-liquid-glass-design.md). Accessibility requirements
that constrain this system are in [Accessibility](accessibility.md).

## Principles

1. **Black first.** The canvas is `#000000`, not dark gray. Glass reads as
   glass because light passes over true black and the aurora glows behind
   the panels.
2. **Glass is a material, not a decoration.** Every raised surface uses the
   same recipe: translucent fill, backdrop blur with saturation, hairline
   border, inset top highlight, soft deep shadow. If a surface does not use
   the recipe, it is either flat content or it is wrong.
3. **One accent family.** Sky `#7dd8ff` to violet `#b49aff` carries brand,
   focus, and primary actions. Mint `#3ddc97` means gains, coral
   `#ff7a72` means losses and errors, amber `#ffc24d` means warning.
   Semantic colors never double as decoration.
4. **Honesty is visible.** Simulated and demo states get badges in the
   header, not footnotes. The design system provides the badge; product
   rules require its use.
5. **Mobile-first, thumb-friendly.** Layout, type, and tap targets are
   designed for a phone width first, then allowed to breathe up to a 920px
   shell.

## Tokens

Defined on `:root` in `styles/tokens.css`. Use the variables, never the raw
values, in new CSS.

### Color

| Token | Value | Use |
| --- | --- | --- |
| `--bg` | `#000` | Page canvas |
| `--bg-2` | `#07080a` | Near-black secondary canvas |
| `--ink` | `#f5f7fa` | Primary text |
| `--muted` | `#a7b0bc` | Secondary text, labels, placeholders |
| `--faint` | `#6e7885` | Tertiary text, used sparingly |
| `--accent` | `#7dd8ff` | Brand, focus ring, primary actions |
| `--accent-2` | `#b49aff` | Violet end of the accent gradient |
| `--up` | `#3ddc97` | Gains and positive movement |
| `--down` | `#ff7a72` | Losses and errors |
| `--warn` | `#ffc24d` | Warnings |
| `--accent-ink` | `#04150d` | Text on accent-filled surfaces |
| `--danger` | `#ff7a72` | Losses, validation errors, invalid borders |
| `--glass` | `rgba(255,255,255,0.07)` | Standard glass fill |
| `--glass-2` | `rgba(255,255,255,0.11)` | Emphasized glass |
| `--glass-3` | `rgba(255,255,255,0.16)` | Strongest glass, selected states |
| `--stroke` | `rgba(255,255,255,0.14)` | Hairline border on every glass surface |
| `--stroke-soft` | `rgba(255,255,255,0.08)` | Softer divider stroke |
| `--specular` | `rgba(255,255,255,0.55)` | Specular edge highlight color |
| `--glass-highlight` | `inset 0 1px 0 rgba(255,255,255,0.16)` | Specular top-edge highlight |
| `--shadow` | `0 24px 60px rgba(0,0,0,0.55)` | Ambient depth under glass |

Supporting literals used in specific components (keep them consistent if
you reuse them):

| Value | Use |
| --- | --- |
| `#8ff0c4` | Badge text and footer links on black |
| `linear-gradient(180deg, #5eeab0, #22c07d)` | Primary button fill |
| `rgba(61,220,151,0.14)` fill, `rgba(61,220,151,0.35)` border | Simulated badge |
| `rgba(61,220,151,0.10)` fill, `rgba(61,220,151,0.40)` border | Success notice |
| `#dde3e9` | Feed post body text |

Contrast: `--ink` and `--muted` on the near-black glass surfaces are
chosen to pass WCAG AA for body text. The stylesheet header comment states
this, and [Accessibility](accessibility.md) describes how to verify it when
tokens change. Do not lower `--muted` toward the background for a
"subtler" look; secondary text in a finance UI is still information.

`color-scheme: dark` is set on `:root`, and `index.html` carries
`<meta name="color-scheme" content="dark">` plus `theme-color: #000000`,
so scrollbars, form controls, and mobile browser chrome match the canvas.

### Shape and elevation

| Token / rule | Value | Use |
| --- | --- | --- |
| `--radius` | `22px` | Cards |
| `--radius-sm` | `14px` | Small surfaces |
| `--radius-pill` | `999px` | Bars, buttons, badges |
| Pill radius | `999px` | Topbar, tabs, buttons, badges, search, segmented control |
| Row radius | `18px` | List rows, notices |
| Input radius | `16px` | Trade amount input |
| `--shadow` | `0 24px 60px rgba(0,0,0,0.55)` | Cards and bars floating over the canvas |

Elevation is expressed with translucency and shadow, not with lighter
solid fills. A more important surface gets `--glass-strong` or a gradient
wash (the hero card), never an opaque gray.

## The glass recipe

Every glass surface combines five ingredients. The shared selector in
the glass layer applies them to `.card`, `.topbar`, `.tabs`, `.notice`,
`.search`, and `.trade input`:

```css
background: var(--glass);
border: 1px solid var(--glass-border);
box-shadow: var(--glass-highlight), var(--shadow);
backdrop-filter: blur(22px) saturate(160%);
-webkit-backdrop-filter: blur(22px) saturate(160%);
```

What each ingredient does:

- **Translucent fill** (`--glass`) lets the aurora glow tint the surface.
  The tint changes as content scrolls under sticky bars, which is the
  liquid part of liquid glass.
- **Backdrop blur + saturation** (`blur(22px) saturate(160%)`) frosts
  whatever is behind the surface while keeping its color alive. Saturation
  above 100% is essential; plain blur over black looks like gray plastic.
- **Hairline border** (`1px solid var(--glass-border)`) defines the edge
  where fill alone would dissolve into the background.
- **Specular top highlight** (`--glass-highlight`, an inset 1px white line
  at 16% opacity) simulates light catching the top edge of a physical
  pane. This single line does more for the glass illusion than any other
  ingredient. Active tabs and segmented controls raise it with a vertical
  white gradient (`rgba(255,255,255,0.22)` to `0.10`) so the selected
  element looks like thicker, brighter glass.
- **Soft shadow** (`--shadow`) separates the pane from the canvas. It is
  large, dark, and diffuse; a tight shadow would read as a solid card.

Buttons use a lighter variant, `blur(14px) saturate(150%)` with
`--glass-strong`, because they sit on top of glass cards rather than
directly over the canvas. Stacking two full-strength blurs muddies text;
the lighter blur keeps nested glass legible.

### Ambient aurora

The body background layers three fixed radial gradients over black: mint
at the top right, blue at the left, purple at the bottom, each fading to
transparent. `background-attachment: fixed` keeps the glows stationary
while glass surfaces scroll over them, so blur tints shift naturally.
These gradients are the only large-area color in the product. Keep their
opacity low (0.10 to 0.16); they are lighting, not illustration.

### Hero and accent surfaces

The portfolio hero adds a diagonal mint-to-blue gradient wash over glass.
Primary buttons are the one fully saturated surface: a vertical mint
gradient with `--accent-ink` text, a white 25% border, and a mint glow
shadow. One primary action per view. If two things look primary, neither
is.

## Typography

Font stack: `-apple-system, BlinkMacSystemFont, "SF Pro Text",
"Segoe UI", Roboto, Inter, Helvetica, Arial, sans-serif`. No font
files are bundled; the native UI font renders everywhere, which keeps
the bundle free of font weight. If a web font is ever self-hosted, it
must be subset and `font-display: swap`, and the bundle cost recorded
in [Performance](performance.md).

| Element | Size | Weight | Notes |
| --- | --- | --- | --- |
| Hero / card `h1` | `clamp(34px, 7vw, 46px)` | 800 by inheritance of heading defaults | `letter-spacing: -0.03em` |
| View `h1` | `clamp(30px, 6vw, 40px)` | 700 | Same tight tracking |
| `h2` | browser default, `margin: 28px 0 12px` | 700 | Section headings |
| Brand | 21px | 800 | `letter-spacing: -0.02em` |
| Price | 32px | 800 | Detail page headline number |
| Body | 16px default | 400 | Line height 1.55 in feed posts |
| Buttons | 15 to 17px | 600 to 800 | Primary wide button is 17px |
| Small / muted labels | 13px | 400 to 600 | `.small`, badge text |
| Trade input | 21px | 400 | Large numerals for amount entry |

Rules:

- Tight negative tracking on large headings and numbers only. Body text
  keeps default tracking for readability.
- Money and percentages are formatted by the shared format utilities, never
  hand-formatted in JSX, so every number in the product agrees.
- Gains and losses always pair color with a sign (`+0.81%`, `-2.00%`) or
  words ("today (simulated)"). Color alone never carries meaning; see
  [Accessibility](accessibility.md).

## Spacing and layout

- Shell: content max width token `--content-max: 1060px`, centered. One
  column at every width. This is a phone-shaped product that happens to
  work on desktop, not a desktop dashboard squeezed down.
- Cards: `padding: 24px` (20px under 560px), `margin-bottom: 16px`.
- Lists: `.card.list` reduces padding to 8px; rows carry their own
  `13px 12px` padding and 18px radius, with a hover wash.
- Gaps: 10px in the topbar, 4px between tabs, 14px inside rows, 8px
  between quick-amount chips.
- Sticky topbar at `top: 14px`, pill-shaped, wrapping to two lines on
  narrow screens; under 560px its radius relaxes to 26px so wrapped badges
  do not look cramped.
- Allocation rows use a three-column grid (`84px 1fr 178px`, tightening to
  `66px 1fr 128px` under 560px). Sparklines hide under 560px rather than
  shrinking text.

Breakpoints: there is exactly one, `max-width: 560px`. Add another only
when a layout genuinely breaks, and prefer fluid `clamp()` sizing and
flex wrapping first.

## Components

| Component | Class | Notes |
| --- | --- | --- |
| Topbar | `.topbar` | Sticky glass pill: brand, simulated badge, source badge |
| Badge | `.badge`, `.badge.subtle` | Mint for simulated state, glass for API/demo source |
| Tab bar | `.tabs`, `.tab`, `.tab.active` | Glass pill track, brighter glass for active, `aria-current` |
| Card | `.card`, `.hero` | Standard glass panel; hero adds gradient wash |
| Asset row | `.row`, `.avatar`, `.spark`, `.row-price` | Whole row is a button; avatar shows symbol initials |
| Allocation bar | `.alloc`, `.bar` | Mint gradient fill with glow, width = share |
| Search | `.search` | Glass pill input, 16px to prevent iOS focus zoom |
| Segmented control | `.segmented` | Buy/sell toggle, `aria-pressed` on each side |
| Quick chips | `.chip` | $10 / $25 / $50 / $100 amount shortcuts |
| Notice | `.notice` | Mint-tinted glass, `role="status"` for trade confirmations |
| Error | `.error` | Coral, semibold, `role="alert"` in the trade form |
| Empty state | `.empty` | Centered message plus a next action button |
| Skeleton | `.skeleton` | Glass cards with shimmer while state loads |
| Skip link | `.skip-link` | Off-screen until focused, then accent pill |

Charts are inline SVG drawn from the `history` array: sparklines (100x40
viewBox, `aria-hidden`, decorative beside real numbers) and the detail
chart (640x210, `role="img"` with an aria-label, mint line over a 14%
mint area fill). Stroke color follows direction: mint up, coral down.

## Motion

Motion is small, physical, and optional. Tokens: `--spring:
cubic-bezier(.32,1.4,.36,1)` for springy glass movement, `--ease:
cubic-bezier(.25,.8,.25,1)`, `--dur: .38s`, collapsing to `.01s` under
reduced motion or the in-app reduce-motion setting.

- Buttons transition background, border, and transform over 0.15 to 0.2s
  with `ease`; `:active` scales to `0.98`, a press, not a bounce.
- Tabs transition background and color over 0.2s.
- The loading skeleton shimmers with a 1.4s linear sweep.
- Page scroll is `smooth` for anchor jumps.
- There are no entrance animations, parallax, or scroll-driven effects.
  Glass and glow provide the richness; movement stays functional.

Spring physics: the current system uses CSS easing, not springs, because
there is no animation library. If springs are introduced (for example a
sheet-style trade panel), they must follow these rules: critically damped
or near it for UI chrome (no overshoot on money UI), interruptible, driven
by transform and opacity only, and fully disabled under reduced motion.
A trade confirmation must never wobble.

### Reduced motion

`@media (prefers-reduced-motion: reduce)` disables smooth scrolling, the
skeleton shimmer, and button transitions. Any new animation must be added
to that block in the same change. See [Accessibility](accessibility.md).

## Accessibility constraints on the design

- Focus is always visible: `:focus-visible` draws a 2px mint outline with
  3px offset. Never remove it for aesthetics.
- Tap targets: tabs, rows, and buttons are at least roughly 44px tall in
  practice through padding. Chips are smaller (about 36px) and are
  shortcuts, not the only path; the amount input beside them is the
  primary control.
- Text over glass: because glass is translucent, contrast depends on what
  scrolls beneath. The aurora opacities are capped so `--muted` text stays
  AA over the brightest glow. Raising glow opacity requires re-checking
  contrast over the brightest point, not the average.
- Inputs are 16px or larger to prevent iOS Safari auto-zoom on focus.

## Do and don't

Do:

- Reuse the glass recipe selector for new surfaces; add the class to the
  shared rule instead of copying declarations.
- Use tokens for every color, radius, and shadow.
- Keep one primary button per view and one accent color per screen.
- Label simulated and demo state with badges wherever numbers appear.
- Test new surfaces over the brightest aurora glow and at 360px width.

Don't:

- Don't introduce opaque gray panels, drop shadows with hard edges, or
  borders brighter than `--glass-border` except for the specular
  highlight.
- Don't add a second accent hue for categories. Allocation, kinds, and
  states are distinguished by labels and the mint/coral pair.
- Don't use color alone for gain/loss, error, or selected state. Pair it
  with sign, text, weight, or `aria-pressed`/`aria-current`.
- Don't animate layout properties (width, height, top) or add entrance
  choreography. Transform and opacity only.
- Don't copy another brokerage's branding, layout trademarks, or copy.
  Northstar is an original design study; keep it that way.
- Don't put real-looking account numbers, user counts, or returns into
  mock content. Simulated data is labelled simulated, always.

## Changing the system

Token changes are design decisions: update this document and
the styles layer in the same pull request, and check contrast and the 560px
layout before requesting review. A new component pattern that appears
twice should become a class in the styles layer with a row in the component
table above. If the stylesheet grows past the point where one file is
readable, split by layer (tokens, base, components) rather than adopting
a framework by default; record that choice as an ADR.

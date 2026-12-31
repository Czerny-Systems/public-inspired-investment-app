# Accessibility

Northstar Invest aims to be usable with a keyboard, a screen reader,
reduced motion, and low vision, on a phone or a desktop. This document
states what is implemented today, how to verify it, and what is known to
be missing. It does not claim a WCAG conformance level: no formal audit
has been performed, and claiming one without an audit would break this
project's honesty rules. The design constraints that support
accessibility live in the [design system](design-system.md).

## Implemented today

### Structure and landmarks

- Each view renders a single `<main id="main">` with one `<h1>`, section
  `<h2>`s, and `<h3>`s beneath them. Heading order follows visual order.
- The header is a `<header>` landmark; primary navigation is
  `<nav aria-label="Primary">`; the footer is a `<footer>`.
- Lists of assets and holdings are sections with accessible names where
  the context needs one, for example the discover results region labelled
  with its result count.
- The document declares `lang="en"`, a descriptive `<title>` that updates
  per view ("Portfolio — Northstar Invest", "NOVA (simulated) —
  Northstar Invest"), and a `<noscript>` message explaining that
  JavaScript is required and the data is simulated.

### Keyboard operation

- A skip link ("Skip to content") is the first focusable element. It is
  visually hidden until focused, then appears as an accent pill and
  jumps to `#main`.
- Every interactive element is a native `<button>` or `<input>`. Asset
  rows, tabs, chips, and toggles are all buttons, so Enter and Space work
  without custom key handling, and focus order follows the DOM.
- Focus is always visible: `:focus-visible` draws a 2px mint outline
  with a 3px offset on every control. It is never suppressed.
- The full trade flow (choose side, enter amount, review, confirm) is
  completable by keyboard alone. Quick-amount chips are shortcuts; the
  amount input is always available as the primary path.

### Names, states, and announcements

- Tabs expose `aria-current="page"` on the active view.
- Toggle buttons expose their state: watch/unwatch and buy/sell use
  `aria-pressed`, and their labels change with state ("☆ Watch" /
  "★ Watching").
- The search input and trade amount input have associated `<label>`
  elements. The amount input carries `aria-invalid` when validation
  fails and `aria-describedby` pointing at both the estimate text and
  the error message.
- Trade errors render with `role="alert"`, so they are announced when
  they appear. The review summary and post-trade notice use
  `role="status"`, announcing confirmation without stealing focus.
- Loading state: the skeleton region carries `aria-busy="true"` and an
  `aria-label` ("Loading simulated market") instead of presenting empty
  decorative cards to assistive technology.
- Decorative elements are hidden from assistive technology: the logo
  glyph and sparkline SVGs carry `aria-hidden="true"`, because the
  numbers beside them carry the information.

### Charts and data

- The asset detail chart is an SVG with `role="img"` and
  `aria-label="Simulated price history chart"`. The current price,
  percent change, and position summary are real text beside it, so the
  essential information does not depend on seeing the line.
- Sparklines are decorative duplicates of price and change text and are
  hidden from assistive technology to avoid noise.
- Allocation is presented as text percentages and dollar values next to
  each bar, not as bar length alone.
- Gains and losses pair color with an explicit sign (`+0.81%`,
  `-2.00%`) and, on the detail page, the words "today (simulated)".
  Errors pair coral color with a text message. Selected state pairs
  brighter glass with `aria-current` or `aria-pressed`. Color is never
  the only channel.

### Color and contrast

- Body text `--ink` (`#f4f6f8`) and secondary text `--muted`
  (`#a7b0ba`) on the near-black glass surfaces are chosen to meet WCAG AA
  contrast for normal text. The accent mint on black and the dark
  `--accent-ink` on mint buttons are likewise high contrast.
- Because glass is translucent, contrast depends on the aurora glow
  behind a surface. Glow opacities are capped (0.10 to 0.16) so muted
  text stays readable over the brightest point. Any change to tokens or
  glows must re-check contrast at the brightest overlap, not on flat
  black.
- `color-scheme: dark` is declared so form controls and scrollbars
  render in dark variants that match the theme.

### Motion and zoom

- `@media (prefers-reduced-motion: reduce)` disables smooth scrolling,
  the skeleton shimmer animation, and button transitions. There are no
  entrance animations or parallax to disable.
- Layout is fluid: `clamp()` heading sizes, wrapping flex rows, one
  breakpoint at 560px, no fixed heights that clip text. The app remains
  usable at 200% browser zoom; the single-column shell simply narrows.
- Inputs use 16px or larger font sizes, preventing iOS Safari from
  auto-zooming on focus, which disorients low-vision users.
- Tap targets: tabs, rows, and buttons are roughly 44px or taller
  through padding. Quick-amount chips are smaller and are optional
  shortcuts beside a full-size input.

## How to verify

Automated checks catch only part of this. Run these before merging UI
changes:

1. **Keyboard walk.** Tab from the top: skip link first, then tabs, then
   content controls, in visual order, with a visible focus ring at every
   stop. Complete a simulated trade without touching the mouse.
2. **Screen reader pass.** With VoiceOver, NVDA, or TalkBack: navigate
   by headings and landmarks; confirm the active tab, watch state, and
   buy/sell state are announced; trigger a trade error and hear the
   alert; confirm a fill and hear the status notice.
3. **Contrast check.** Measure `--muted` text over the brightest aurora
   region and badge text on its tinted fill with any WCAG contrast tool.
   AA for normal text is 4.5:1.
4. **Reduced motion.** Enable the OS setting and reload: no shimmer, no
   transitions, instant scroll jumps.
5. **Zoom and narrow viewport.** 200% zoom and a 360px-wide viewport:
   no horizontal scrolling, no clipped labels, topbar wraps cleanly.
6. **Automated scan.** Run axe DevTools or Lighthouse's accessibility
   audit against each view and the asset detail page. Treat findings as
   bugs; treat a clean scan as a floor, not a proof.

The manual QA checklist in [Testing](testing.md) includes the keyboard,
narrow-viewport, and reduced-motion steps so they run with every
user-visible change.

## Known gaps

Stated plainly, in rough priority order:

- **No formal audit.** No WCAG conformance claim is made. A structured
  audit with screen-reader testing on real devices is a roadmap item.
- **Chart data alternative.** The detail chart has a label but no data
  table or text summary of the trend (start, end, high, low). Adding a
  visually hidden summary, or a toggleable data table, would serve
  screen-reader users better than the current label alone.
- **Focus management on view change.** Switching views does not move
  focus to the new heading; keyboard users tab from wherever focus was.
  The skip link mitigates this, but deliberate focus handling on
  navigation (and on opening asset detail) would be better. Any fix must
  avoid yanking focus during the trade flow.
- **Live region coverage.** Search result counts and watchlist changes
  are not announced. The results region is labelled, but a polite live
  announcement of "3 simulated assets" after typing would help.
- **Touch target audit.** Chips and the back button are smaller than
  44px. They have larger alternatives nearby, but a measured audit
  against WCAG 2.2 target-size criteria has not been done.
- **Forced colors mode.** Windows High Contrast / forced-colors support
  has not been tested. Glass translucency and backdrop blur may need
  `forced-color-adjust` handling so surfaces remain distinguishable.
- **Text spacing and reflow at 400% zoom** have not been systematically
  verified, particularly the allocation grid and stats row.

## Rules for contributors

- New interactive elements are native buttons or inputs with visible
  labels. No clickable `div`s, no icon-only controls without an
  accessible name.
- Every state that is shown visually (selected, pressed, invalid,
  loading, error, success) is also exposed programmatically with ARIA
  or native semantics, in the same change.
- New animations join the reduced-motion block in the same change.
- Token or glow changes include a contrast check over the brightest
  background overlap, recorded in the pull request.
- Simulated and demo labelling is accessibility-relevant content, not
  decoration: badges are real text, announced in reading order, and must
  never be hidden from assistive technology.

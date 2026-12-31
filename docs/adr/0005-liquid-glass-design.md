# ADR 0005: Black liquid glass as the design language

Status: Accepted

## Context

Northstar Invest needed an original visual identity that could stand
next to modern investing apps without copying any of them. The product
is phone-shaped, number-dense, and used in short sessions: portfolio
value, movers, watchlist, a trade flow. The design had to make money
numbers legible at a glance, make simulated state unmissable, work at
360px wide, respect reduced motion, and be implementable in one
hand-written stylesheet with no framework, no web fonts, and no images.

The reference point was iPhone-style liquid glass: translucent surfaces
with backdrop blur, specular edge highlights, and depth created by
light rather than by solid fills. On a pure black canvas with ambient
color glows, glass surfaces pick up shifting tints as content scrolls,
which gives a small app a rich material feel without illustration or
photography.

## Decision

Adopt black liquid glass as the design system, specified in the design
system document and implemented in `apps/web/src/styles/`:

- Pure black canvas (`#000000`) with three fixed, low-opacity aurora
  gradients (mint, blue, purple) as the only large-area color.
- Every raised surface uses one glass recipe: translucent white fill,
  `backdrop-filter: blur(22px) saturate(160%)`, a hairline border, an
  inset specular top-edge highlight, and a soft deep shadow. Nested
  glass (buttons on cards) uses a lighter blur so text stays legible.
- One accent, mint `#3ddc97`, for brand, gains, focus, and primary
  actions. Coral `#ff7a72` only for losses and errors. Gain and loss
  always pair color with sign or words.
- Tokens as CSS custom properties on `:root`; components consume
  tokens, never raw values. Pill shapes for bars, tabs, buttons, and
  badges; 24px radius cards; one breakpoint at 560px; fluid type with
  `clamp()`.
- Motion is small and functional: 0.15 to 0.2s ease transitions, a
  0.98 press scale, a loading shimmer, all disabled under
  `prefers-reduced-motion`. No entrance choreography, no parallax.
- Accessibility is a design constraint, not a later pass: AA contrast
  for body and secondary text over the brightest glow, visible focus
  rings, native controls, 16px minimum input text.

## Consequences

Positive:

- A distinct, original identity that screenshots well and reads as
  premium without borrowing another brokerage's trade dress.
- The system is small enough to audit: one stylesheet, one recipe, one
  accent. New surfaces join the shared glass selector instead of
  inventing variants.
- Dark glass over black suits the content: mint gains and coral losses
  carry maximum signal, and the simulated badges stay prominent.
- No fonts, images, or framework bytes are spent on the look. The CSS
  bundle stays within its budget in the performance document.

Negative and accepted:

- Backdrop blur is the main rendering cost, especially the sticky
  topbar over scrolling content on low-end devices. Mitigations and
  the order of levers are recorded in the performance document.
- Translucent surfaces make contrast background-dependent. Glow
  opacities are capped, and token changes require a contrast check at
  the brightest overlap, not on flat black.
- A single dark theme is a choice, not an oversight. A light theme
  would be a second design system to keep honest, and is not planned.
  Forced-colors mode support is a known gap in the accessibility
  document.
- Glass can tempt decoration: extra glows, extra blur layers, animated
  sheen. The do/don't list in the design system exists to refuse those
  additions in review.

## Alternatives considered

- **Light, flat, card-based design** in the style of many fintech
  apps. Rejected: competent but generic, and closest to the products
  this study must not be mistaken for.
- **Dark gray solid surfaces (typical dark mode).** Rejected: loses
  the material quality that makes the identity original, and reads as
  a theme toggle rather than a design language.
- **A CSS framework or component library** (Tailwind, Material, and
  peers). Rejected: framework defaults fight the glass recipe, and
  the custom system fits in one file. See ADR 0002.
- **Neumorphism or heavy skeuomorphism.** Rejected: poor contrast
  properties for financial data and dated quickly. Liquid glass keeps
  the tactility with legible text.

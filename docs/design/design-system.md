# EcoPlants Design System

The architecture is GoldChin's, the palette is EcoPlants' — see
[ADR 0005](../decisions/0005-gold-design-system.md) for why.

Tokens are the contract. Components consume the **semantic** names
(`--canvas`, `--text-secondary`, `--border-subtle`), never the primitives and
never a raw colour. That indirection is what makes a future dark theme a token
change instead of a component sweep.

Run `npm run check:contrast` before changing any colour. It parses the OKLCH
values straight out of [app/globals.css](../../app/globals.css) — there is no
duplicated palette to drift — and fails on a pair that drops below WCAG AA.

---

## 1. Colour

### Why OKLCH

This palette lives on one warm axis, clay through sand to cream. Hex ramps drift
grey through the mid-tones on a single-hue system; OKLCH holds perceptual
lightness across the ramp, so `clay-400` really does read as one step lighter
than `clay-500`.

### Strategy — 60 / 30 / 10

| Share | Role | Ramp |
|---|---|---|
| ~60% | Surfaces and page ground | `canvas`, `surface`, `sand` |
| ~30% | Structure and chrome | `leaf` |
| ~10% | Action and emphasis | `clay` |

Clay is scarce on purpose. It marks the primary action in a region and nothing
else — the moment a second clay element appears on a screen, the first stops
meaning "press this". Gold's own principle is "metallic tone on ≤10% of visible
surface"; that rule is about proportion, and it carries over unchanged.

### Primitives

**Clay** — the accent. `50` `.968/.012/45` · `100` · `200` · `300` · `400` ·
`500 .663/.117/39` (brand terracotta) · `600 .566/.113/38` · `700` · `800` ·
`900` · `950`

`500` is the brand accent but **fails AA behind white text** (3.07:1). Buttons
fill with `600` (4.55:1) and hover to `700`. Clay *text* on cream starts at
`700`.

**Leaf** — the structure. `50` … `400 .752/.062/129` (brand sage) … `950
.228/.030/145`. Deliberately desaturated: a saturated leaf green is the "generic
nursery" signal the brand direction exists to avoid. Leaf `400` is a **surface
colour, never body text** — 2.07:1 on cream.

**Ink** — warm neutrals, never pure grey. Cold grey beside terracotta reads like
newsprint and flattens the warmth out of the whole palette; a trace of chroma at
h≈60 keeps the neutrals in the same family as the accent.

**Sand** — the warm paper tones carrying the 60%.

### Semantic layer

`--canvas` `--surface` `--surface-raised` `--surface-sunken` `--surface-inverse`
· `--text-primary` `--text-secondary` `--text-tertiary` `--text-inverse`
`--text-accent` · `--border-subtle` `--border-default` `--border-strong`
`--border-accent`

`.on-dark` / `.on-dark-tokens` remap this layer for dark sections and for chrome
floating over a dark ground it does not own (the header above the hero). Without
the remap the nav keeps its light-theme ink tokens and renders near-invisible.

### Verified pairs

Every pair shipped in a component, measured (full list: `npm run check:contrast`):

| Foreground | Background | Ratio | Needs |
|---|---|---|---|
| text-primary | canvas | 18.70:1 | 4.5 |
| text-secondary | canvas | 9.81:1 | 4.5 |
| text-tertiary | surface-sunken | 4.54:1 | 4.5 |
| text-accent | canvas | 5.90:1 | 4.5 |
| ink-50 | clay-600 | 4.55:1 | 4.5 |
| ink-50 | leaf-950 | 16.08:1 | 4.5 |
| leaf-300 | leaf-950 | 9.86:1 | 4.5 |
| warning | canvas | 4.54:1 | 4.5 |
| clay-600 (focus ring) | canvas | 4.54:1 | 3.0 |
| border-strong | canvas | 3.05:1 | 3.0 |

Six tokens had to be darkened from their first draft to clear these. The solved
lightness values are in the stylesheet; do not nudge them by eye.

### Forbidden pairs

Asserted in the auditor so they cannot silently start passing:

| Pair | Ratio | Why |
|---|---|---|
| leaf-400 on surface / canvas | 2.07–2.17:1 | Sage is a surface, not a text colour |
| clay-500 on clay-100 | 2.62:1 | Light clay on peach |
| leaf-600 on leaf-500 | 1.41:1 | Green-on-green |

---

## 2. Type

**Fraunces** (display) + **Inter** (body), both variable, self-hosted through
`next/font`. One display voice, one UI voice, no third face.

Fraunces was kept over Playfair because the roman/italic accent inside a single
heading needs a **true drawn italic**, not a slanted roman — and its
optical-size axis holds up at display sizes without going spindly.

| Token | Size |
|---|---|
| `text-display-xl` | `clamp(3rem → 6.25rem)` |
| `text-display-lg` | `clamp(2.5rem → 4.75rem)` |
| `text-display-md` | `clamp(2rem → 3.5rem)` |
| `text-display-sm` | `clamp(1.625rem → 2.5rem)` |

The scale runs large on purpose: a plant catalogue that sets its headings at
32px reads like a spreadsheet of stock.

`.numeric` sets tabular figures. **Every price, size and count uses it** —
non-tabular figures in a price list are the fastest way to look unconsidered.

**CJK:** neither Latin face carries CJK glyphs, so the stack falls back to system
faces (Songti SC / Noto Serif CJK for display, PingFang SC / Microsoft YaHei /
Noto Sans CJK for body). The `zh` locale therefore renders in a serif for
headings, but the italic accent is *synthesised* rather than drawn. Bundling a
real CJK display face is an open item before the Chinese storefront launches.

---

## 3. Shape, depth, motion

- **`--radius: 0.25rem`.** Restrained. Heavy rounding reads consumer-app; the
  reference points are botanical plate books and seed catalogues, which are
  near-square. Buttons are the deliberate exception — pills, site-wide, against
  squared form fields. That contrast is the system, not an inconsistency.
- Shadows are **warm**, mixed from a clay-ink base rather than black. Black
  shadow on a cream canvas reads as dirt.
- `--ease-refined` (`cubic-bezier(0.16, 1, 0.3, 1)`) is the house curve.
  Durations 150 / 250 / 400ms. No spring, no bounce, no parallax on product
  imagery.
- **Entrances are CSS keyframes** (`.rise-in`, `.rise-in-lg`, `.page-enter`),
  not JS. A `motion` initial state writes `opacity: 0` into the server HTML, so
  a failed bundle blanks the page; a keyframe can only ever fail to the resting,
  visible state.
- `.page-enter` lives on `app/[locale]/template.tsx` — Next remounts templates
  on every navigation, so the transition replays with no router plumbing while
  the header and footer stay mounted.
- Scroll reveals (`RevealSection`) use GSAP/ScrollTrigger, which sequences more
  reliably than viewport callbacks once several elements share a scroll region.
  It checks `prefers-reduced-motion` itself — `MotionConfig` governs `motion`,
  not GSAP.

---

## 4. Components

| Component | File |
|---|---|
| shadcn primitives | [components/ui/](../../components/ui/) |
| `DisplayHeading` | [components/brand/display-heading.tsx](../../components/brand/display-heading.tsx) |
| `LeafRule` `RuledEyebrow` `WhatsAppIcon` | [components/brand/primitives.tsx](../../components/brand/primitives.tsx) |
| `PlantImage` / `BotanicalPlate` | [components/brand/plant-image.tsx](../../components/brand/plant-image.tsx) |
| `SiteHeader` / `HeaderShell` | [components/layout/](../../components/layout/) |
| `GardenSection` / `GardenExperience` (the home hero) | [components/features/garden/](../../components/features/garden/) |
| `PlantCard` / `PlantGrid` | [components/features/plant-card.tsx](../../components/features/plant-card.tsx) |
| `CareLine` `CareGrid` `PetSafetyBadge` `DifficultyMeter` | [components/features/care.tsx](../../components/features/care.tsx) |
| `BuyBox` `FilterBar` `PlantQuiz` | [components/features/](../../components/features/) |
| `CartProvider` `CartDrawer` `CheckoutClient` | [components/features/](../../components/features/) |
| `HeaderActions` (in-place search + basket) | [components/layout/header-actions.tsx](../../components/layout/header-actions.tsx) |

### The repeated patterns

1. **Section head** — ruled eyebrow, display heading with an italic accent,
   optional lead, action pinned right. One shape for every section.
2. **Hairline grid** — `gap-px` over a `bg-border-subtle` ground draws dividers
   at every breakpoint without per-cell border logic. Used for the trust band,
   care grid, spec strip and quiz stats.
3. **Ledger row** — hairline-divided list, thumbnail left, fact line, price
   right, arrow that slides in on hover. Same content as a tile grid, a quarter
   the ink.
4. **Frameless plate** — product image on a sunken warm ground, no border to
   fight the photography, shadow on hover, arrow chip rising from the corner.
5. **Dark editorial band** — `.on-dark` token remap, masked backdrop, copy left,
   ledger right.
6. **Grow-in-place controls** — the search icon becomes the left edge of its own
   input rather than opening an overlay, so nothing appears from nowhere. Width
   is the only animated property, driven by CSS `min()` against the viewport so
   there is no resize listener and no state.
7. **Slide-over** — panel on the house curve from the right, scrim fading on a
   slower one so the panel leads and the dim follows. Portalled to `<body>`: a
   modal rendered inside the header would inherit its `on-dark-tokens` and paint
   near-white text onto its own cream panel.

### Rules that are not negotiable

1. **Tap targets ≥ 40px**; icon buttons are `size-10`.
2. **One focus style**, set once in the base layer. Never remove an outline.
3. **Pet safety is three-state** — safe / toxic / unverified. Missing data is
   never rendered as safe.
4. **Money is integer sen** and only becomes a decimal inside next-intl's
   formatter. A raw `priceSen` reaching JSX is a bug.
5. **Images are locked to 4:5**, so real photography drops in without reflow.
6. **Facets live in the URL**, never in component state — and every option
   carries the count it would yield, counted against the *other* groups'
   selections. An option that would yield nothing is disabled, never hidden;
   hiding makes the control jump under the cursor.
7. **No second icon library.** Lucide, 1.5px stroke, sizes 16/20/24.
8. **Labels are message keys**, never literals — three locales.

---

## 5. Imagery direction

No photography yet, so each plant renders a deterministic botanical plate seeded
by id, with four silhouettes (broad / blade / split / frond) inferred from the
botanical name so a grid does not read as one plant repeated. Backdrops use the
same component with `showPot={false}` — a pot blown up to hero scale reads as a
brown slab.

When shooting:

- **4:5 portrait**, fixed. Warm ground, never pure white — foliage on white
  loses its edge definition.
- Lifestyle shots for the PDP, catalogue shots for the grid.
- Include a **scale frame** — plant beside a common object or a hand.
- Shoot the plant that ships. The variation notice covers natural difference,
  not a bait-and-switch.

---

## 6. The storefront theme (2026-12, "conservatory")

Sections 1–5 describe the base system at `:root`, which the admin panel still
runs on. The customer side overrides it under `.shop` in
[app/globals.css](../../app/globals.css). Where the two disagree, this section
is what the storefront does.

### Colour

Three colours and a paper: **forest green** (`--shop-green` for actions,
`--shop-forest` for dark sections and the footer), **terracotta** as the single
accent (the italic half of a headline, the progress hairline), and the **cream
ground**. Butter survives only as the accent on forest, where terracotta does
not read. The photographs supply every other colour; a tinted panel is a sign
something should have been a picture.

A dark section takes the class `on-forest`, which sets the ground and remaps
the text, surface and border tokens. Do not hand-colour text inside one.

### Type

**Instrument Sans** for everything — interface, copy and headings — and
**Instrument Serif** in italic for one thing only: the accent half of a
headline ("…from the nursery *next door.*"). This replaces Fraunces + Inter on
the storefront; sections 2 and the admin panel still describe the older
pairing, and the panel keeps Lora + Inter.

- Headings are the sans at weight 580 (`h1`, `h2`) or 600 (`h3`, `h4`,
  `.font-display`), tracked −0.03em / −0.022em. Set in `.shop` in globals.css,
  on the elements as well as in the variables, because Tailwind inlines theme
  values into `font-sans` / `font-display`.
- `.display-accent` is the serif italic in clay-700 (butter on forest), set at
  1.1em so its smaller x-height matches the sans beside it. In `zh` it stays in
  the heading face, upright, and only the colour changes: there is no CJK
  italic.
- Three font files in total (one variable sans, one italic, the Zilla Slab
  wordmark at 500). Do not add weights or a second display face without
  removing something.

### Forms

Inputs, the large select and the phone field share one chrome: 48px tall,
0.875rem corner, `--surface` fill, a green border and soft ring on focus. It is
applied by slot (`.shop [data-slot="input"]`, `…="select-trigger"`,
`.field-shell`), so call sites pass no radius or height. The small select
(`data-size="sm"`, the catalogue sort) is excluded. Field text is 16px below
`md`: iOS zooms the page on anything smaller.

### Speed

- **Catalogue reads are shared between requests** (`lib/data/cache.ts`). Read
  through `getProducts` / `getCategories` / `getCategoryImages` /
  `getSettings`; never query those tables from a page. Any action that changes
  what the shop shows calls `revalidateStorefront()`.
- **`proxy.ts` makes no network call for a signed-out visitor**, and verifies a
  signed-in one locally (`getClaims`). Do not add a query to it: it runs on
  every page and every prefetch.
- **Nothing that imports the Supabase client may be imported by a client
  component.** `whatsappUrl` lives in `lib/data/whatsapp.ts` for that reason.
- **Client components get `browserCatalogue(products)`**, not the full
  catalogue.
- **Images:** WebP only, qualities 60 / 75 / 82, widths up to 2048 with a 1440
  step, cached for 31 days. Give every `Image` a `sizes` that matches its
  layout; only the first image on a page is `priority`.
- **Smooth scroll and the `motion` engine load after hydration**
  (`app/[locale]/providers.tsx`). Keep new always-on libraries out of the
  shell.
- Footer links are not prefetched.

### Shape

Panels and photographs take `1.25rem`–`1.75rem` corners; nothing is rounder.
Buttons stay pills. The primary action is a green pill carrying a white arrow
disc; the secondary is a hairline outline.

### Motion

Motion is how the page is read, not decoration on top of it. Each piece has one
job, and each rests in its finished state on the server, so no JavaScript and
`prefers-reduced-motion` both give a complete, still page.

| Piece | Where | How |
|---|---|---|
| The walk through the gate, the arches, the rooms | Home, top | [GardenExperience](../../components/features/garden/garden-experience.tsx) — see below |
| A close-up backed away from until it is one of three | Home, close-ups | [ZoomOut](../../components/motion/zoom-out.tsx) |
| Headline lines rising from a mask | Home hero, `PageIntro` | CSS `.line-mask` / `.line-rise` |
| Photograph settling | `PageIntro` | CSS `.settle-in` |
| Claims marquee | Home | CSS `.marquee`, [Marquee](../../components/motion/marquee.tsx) |
| Reading progress hairline, strip folding away | Header | CSS scroll timeline `.scroll-progress`; [HeaderShell](../../components/layout/header-shell.tsx) |
| Photograph drifting slower than the page | Statement, plant finder | [Parallax](../../components/motion/parallax.tsx) |
| Picture uncovered from an edge | Statement, plant finder | [ClipReveal](../../components/motion/clip-reveal.tsx) |
| Sentence inking in as it is scrolled | Statement | [ScrubText](../../components/motion/scrub-text.tsx) |
| Steps told past a held photograph | How it works | [StickySteps](../../components/motion/sticky-steps.tsx) |
| Rise-and-fade on entering | Everywhere else | `RevealSection` |

Rules:

- Scripted motion goes through `gsap.matchMedia("(prefers-reduced-motion:
  no-preference)")`, and writes its own starting state. Never put a hidden
  starting state in the markup.
- Hold a picture with `position: sticky`, never by pinning the page from
  script. The scroll belongs to the reader.
- **Never leave a transform on an ancestor of the header.** Any transform, even
  the identity, makes an element the containing block for `position: fixed`
  descendants. `.page-enter` wraps the whole page, which is why it fills
  `backwards` and not `both`; with `both` the header and the WhatsApp button
  scroll away with the content.
- Still no parallax on product photography — the catalogue shot is what the
  customer is deciding on, and it stays put.

#### The garden

The top of the home page is one scene in three places: a **gate** (the hero —
copy beside an arched view down the nursery path), a **court** (one arch per
category that has a plant in it, plus one for the whole nursery — each a
window onto a photograph of that part of the nursery), and a **room** through
each arch, where its plants are shown one at a time in front of that same
photograph.

- **One number drives the walk.** Scroll position becomes a progress from 0
  to 1 and `render(p)` draws the whole scene for it: the arch's clip, the
  camera, the leaves either side, the arches arriving out of the depth. It
  writes transforms, opacity and one `clip-path`, and nothing is laid out
  again while scrolling. Change the timing in `render`, not in CSS.
- **Two layouts, one markup.** The server sends the still layout: a hero, then
  the arches as ordinary links to their category pages. That is what reduced
  motion and no JavaScript keep. Script sets `data-live` before the first
  paint after hydration and [garden.css](../../components/features/garden/garden.css)
  re-stages the same elements as a pinned stage. At scroll zero the two paint
  the same picture; keep it that way when changing either.
- **Going through an arch is a second number**, drawn by `draw(g, e)` the
  same way. The court grows about the chosen arch; the room is clipped to the
  arch's outline and grows with it until the outline is past every edge of
  the stage; and the room's photograph starts at exactly the size and place
  the arch showed it, so there is no cut — the arch simply becomes the room.
  Going back is the same number run backwards. Nothing opens and nothing
  closes. Three constants are shared with the stylesheet and must change
  together: `VIEW_ZOOM` (`scale(1.12)` on `.g-vista-view`), `REST`
  (`inset: -8%` on `.g-room-scene`) and `VIEW_SIZES`.
- **Hover is transforms and opacity only, and the link never moves.** The
  `<a>` is the static box that is pointed at; everything seen is in
  `.g-vista-body` inside it, which leans and takes no pointer events. Light
  is a shade whose opacity changes, the lit hairline is a second one faded
  in. Do not animate `filter`, `box-shadow`, `inset` or a border colour
  there, and do not drive it through inherited custom properties: that
  version redid layout 937 times in a seven-second sweep and flipped hover
  on and off under a still pointer. The lean itself is one `requestAnimationFrame`
  loop writing two transforms per arch.
- **The depth is real 3D, in CSS.** Each arch leans towards the pointer in
  its own `perspective` while its view drifts the other way inside it, and the rack of plants has a perspective of its own. No WebGL: the
  scene costs no extra JavaScript library.
- **The picture is laid out at its largest and only scaled down**, so it is
  sharp through the whole push-in. The same goes for `ZoomOut`.
- **The stage is as tall as the largest viewport** (`lvh`) and its contents
  sit in the smallest (`svh`), so a phone's address bar sliding away neither
  resizes the scene nor leaves a strip under it.
- An arch with nothing through it is not drawn. It appears by itself when a
  plant is filed under that category. A category with no photograph of its
  own in `VISTAS` ([garden-section.tsx](../../components/features/garden/garden-section.tsx))
  shows the category's cover picture, or its first plant.
- The keyboard works throughout: "Step inside" walks to the arches and focuses
  the first; Enter goes through it; arrow keys turn the rack; Escape goes back
  out and returns focus to the arch.

### Photography in use

All in `public/images/`. Swap a file for a better one at the same name and
ratio and nothing else changes.

| File | Where |
|---|---|
| `garden-path.webp` (16:9), `garden-path-tall.webp` (9:16) | The garden. One path, wide and upright; both must vanish at their exact centre, because that is where the camera walks. |
| `garden-foliage-left.webp`, `garden-foliage-right.webp` | The leaves either side of the gate. Transparent cut-outs. |
| `home-benches.webp` (4:5) | Statement, and the banner on inner pages |
| `hero-packing.webp` (1:1) | Statement inset, step 2 |
| `home-pick.webp` (4:5) | Step 1 |
| `auth-nursery.webp` (3:4) | Sign-in panel |
| `home-delivery.webp` (4:3) | Step 3, guarantee banner |
| `vista-outdoor.webp`, `vista-indoor.webp`, `vista-flowering.webp`, `vista-all.webp` (16:9) | What each arch in the garden looks onto, by category slug. Wide, with the subject in the middle third: the arch shows only that third, the room shows all of it. |
| `macro-wide.webp` (16:9) | The close-up that fills the screen on the home page. Sharpest at its centre. Also behind the plant finder's results, under a forest scrim. |
| `macro-thuja.webp`, `macro-bougainvillea.webp`, `macro-monstera.webp` (3:4) | Beside it on the home page. Monstera and thuja also sit behind the plant finder's questions, under a forest scrim — only green ones, a coloured leaf muddies the stage. |
| `home-interior.webp` (1:1) | Plant finder |
| `auth-foliage.webp` (3:4) | Footer texture |

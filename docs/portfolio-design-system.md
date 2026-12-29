# Case study design system

The 84.51° page (`/8451`) is the reference. Every case study opts in with
`className="cs-page cs-page--showcase"` and builds from `CaseStudyShowcase.tsx`.
This is a shared language, not a template: each page chooses its own sections,
headings and compositions.

## Visual

| Thing | Value |
| --- | --- |
| Page | White. No grey bands, panels or tables. |
| Column | 960px. Reading text stops at 680px. Wide video may reach 1120px on windows 1600px and up. |
| Title | 42px / 500 / -0.03em (30px on phones) |
| Section title | 30px / 500 (24px on phones), one or two lines |
| Sub-heading | 21px (19px on phones) |
| Body | 16px / 1.65, lead 17px, notes 15px, captions 13px |
| Section spacing | 136px above a section (88px on phones), 48px between blocks (36px), 16px between paragraphs that follow each other |
| Colors | ink `#1a1818`, text `#454343`, muted `#6e6c6c`, hairline `rgba(15,30,60,.09)` |
| Accent | The homepage's flat liquid glass (`.sc-glass`), 12px radius. Never a gradient. Used for the one thing in a block that matters most. Its tint, the section labels and the quote mark take the project's color, set per `data-accent` at the top of `case-study-showcase.css`: Golden Dragon red, Centible purple, Spotify green, Wigo dark blue, 84.51° Kroger blue (`#084999`, on the site's blue glass), Bite the site's blue. The fill is thin (about 14% alpha) so the pane reads as see-through, not as a tinted card. |
| Quotes | Lucide quote mark, 16px, in the project's bright accent (`--accent-bright`). No box, no glass. |
| Images | Natural proportions. No arbitrary crops, no grey cards behind them. |
| Phones | Prototype recordings go one at a time with `ShowcaseFlow`: title and text on the left, a ~300px phone on the right, stacked down the page. Never several videos playing side by side. A phone video starts from the top once half of it is on screen and pauses when it leaves, and phones take turns: only the one nearest the middle of the window plays (`solo` on `LazyVideo`). Clip to the handset outline when the recording includes one. |
| Covers | A cover is the prototype screen on the project's painted ground. The edge around the screen is liquid glass drawn in code (`GlassScreen` in `ProjectCover.tsx`, `.cover-glass` in `index.css`), so it blurs the ground behind it. The cover SVGs in `public/` are the bare screens with no border; each entry in `COVERS` gives the screen's size and corner radius from Figma. Never bake a solid border into a cover file. |
| Drawn glass | On desktop and tablet the glass is drawn in WebGL by Liquid Glass UI (MIT, vendored unchanged in `src/vendor/liquid-glass`; only its five core files, which run on React 18). Put `<Glass />` (`src/components/Glass.tsx`) inside any element styled as glass in CSS: it reads that element's `--glass`, `--glass-edge` (or `--glass-white`) for its tint and hairline, so every accent keeps its color in both themes, and the element names the shadow it keeps in `--glass-drop`. The CSS glass stays as the look on phones, before the first frame, and where there is no WebGL2. Kept thin and flat: narrow rim, almost no light on the face, no engine shadow. Only a button's glass swells under the pointer (`press`); panels hold still. `live` (redrawn every frame) is for glass the koi pass behind and only while it shows: it costs about a sixth more work per frame each. Anything that floats over the page (cursor, lightbox, bottom nav) carries `data-glass-skip` so it is not pictured into the glass. The pond's two fades sit on two elements (`.ocean` and `.ocean__canvas`) because the glass can only picture a mask that is one gradient. |
| Playground | `/playground` is a grid of cards (Organized: 3/2/1 columns, no dragging). A second arrangement, Freeform, is built but set aside: `FREEFORM` in `src/pages/Playground.tsx` brings it and the toggle back. Freeform is hand-set (`DESK` in `src/playground/layout.ts`) and can be dragged; moves last for the visit. Photos and vlogs share one row of slim panels in a card that takes a whole row (`PhotoPanels.tsx`): one is open, wide enough to show the whole picture, and clicking another opens it (pointing does nothing; clicking the open one on the card opens the stage). The photos come first and the vlogs last. Left alone it goes on by itself. Pictures are only uncovered, never stretched, bent or tilted. A vlog never plays by itself: clicking one opens it and plays it once through, from past its title, and the row waits for it; clicking the open one on the card opens the stage with it playing. On the stage a click or the space bar plays or pauses the open one, and the arrow keys step through. What is in it, in what order, and which part a slim panel shows (`look`) is in `photo-panels/photos.ts`. On a phone the row is wider than the card and slides along, and a swipe goes to the next. Cadence, Sundial, the gloves, the orb, the photos and the music widgets are worked right on their cards, without opening them; a click that isn't a drag still opens the card (`worked` in `types.ts`, `WORKED` in `Playground.tsx`). Sundial is a borderless photo of a cha chaan teng table, with its menu printed under the glass (`bake/menu.ts`, shipped as `menu.webp`; changing the table or what is on it means baking the skies and stills again, `bake/bake.ts`). On it are an iced lemon tea, satay beef instant noodles (`noodles.ts`) and a pineapple bun. The time, as "3:36 PM", is small plain lettering in the menu's own ink, in a corner where the menu is left bare: no pill, date, icons or frame, and no night version. Phones get one loose column and never drag. No headings or captions at rest: names show on hover and in the opened piece. A card opens as a white sheet over the page (`Stage.tsx`): the piece on its ground at the top, 872px wide at most (narrower on low windows), then its name at 22px and one or two short paragraphs in Oscar's own voice (first person: why he made it, then how it was built; as few words as possible) in the same column, and nothing under them: no tags or small print, and the paragraphs are Oscar's own words, kept as he wrote them. A set (Brightwill's dashboard and promo video) moves sideways inside one frame (`Gallery.tsx`), after David Theophine's: round arrows outside the frame, small bars under it, drag, swipe or arrow keys, and it goes round at the ends. No labels or counts are shown. The handle, Esc, a click outside, a pull down and the browser's Back close it; the open piece is in the address (`?open=<id>`). Each card and its stage lie on a picture from the Figma backgrounds library (`src/playground/grounds.ts`, files in `public/sidequests/bg`, named by their BG number): large, soft, modern color fields, a different one per piece; with the lights off only the page round the cards goes dark: every ground, film, photo and piece stays exactly as it is in the light. So the page doesn't clash, each row has one loud or moving piece with quiet ones beside it (`ORDER` in `Playground.tsx`), every picture lies under one soft grey veil that takes the brightness out of its colors (`VEIL` in `grounds.ts`; the phone films have the same veil on the ground they are filmed on, so changing it means rendering them again), except Pop-up's, which is a plain pale grey, `#e2e6ea`, the edge of its film's own ground, the music widgets' and the gallery's, both a neutral white, `#f6f6f6`, and Water writing's, which is BG 126 under a thinner veil (`water/film/ground.webp`, part of its film), cards are 20px apart, and a piece only moves once half of its card is on screen. Only Brightwill and Cadence take two columns. Videos on cards play by themselves while on screen. The films of the phone pieces cannot be paused, on the card or on the stage, except by a visitor who has asked for less motion. To add an experiment: make a folder in `src/playground/experiments/` that exports an `Experiment` (a light `Preview` that stops when `awake` is false, and either a lazy `Full` that fills the stage or a `film` of it, with `FilmFace` as its `Preview`), give it a ground in `grounds.ts`, add it to `experiments/index.ts` and to `ORDER` in `Playground.tsx` (`drafts.ts` while it is still being made: development only, at `/playground?drafts`), check the rows still fill, and give its id a spot in `DESK` if Freeform is back. Live now: Cadence (Oscar's running man logo under a ridged sheet, his stride traced by `cadence/bake/bake.py`) Sundial (drag a shadow, the sun follows), Pop-up (a city guide on an iPhone Duo: folding it halfway stands a city up on the screen at night, drawn in small dots of light, and its windows come on; opening it flat lays it down to an outline again, and a swipe goes to the next of five: Osaka, Taipei, Hong Kong, Toronto, Seoul; no photos in it; a film, made by `popup/film/`, where every sheet is parallel to one half of the phone so the city really does fold flat), Warm gloves (a pair of chubby cartoon gloves on black, their arms fading out at the bottom, colored like a heat map in bands that follow their shape; they turn to the pointer and stay warm where they are touched; pressing one lets it come apart into drops that flow back together, on the card too, where only the black round them opens the stage; drawn live by one shader in `glove/glsl.ts`), Water writing (a finger writes 山 and 水 in water on a paving stone, and it dries; a film, made by `water/film/`) and Tear (split a bill by tearing the receipt: a film of a phone, straight on and still, that plays on the card and on the stage; the visitor doesn't work it, and its app is one flat color, no gradient). The music widgets bend like jelly under the hand (`src/pages/music-jelly/`): while touched, `scene.ts` redraws their face, so a change to their look goes in both places. The jelly is there to be seen through: keep its ground pale with one clear shape passing behind it (`bg/009`), and its blur and tint low. No text on an experiment's stage; Sundial's time and the app's own text in Tear and Pop-up are the exceptions. Controls that need the press inside a card carry `data-hands-on`. |
| Phones | At 640px and under: no koi (the homepage pond is not rendered). No hover previews; the Selected works list starts open with each year shown; rows and buttons are at least 44px tall. Wide diagrams with text (`pan` on `ShowcaseImage`, and any wide `zoomable` image) keep a readable width and scroll sideways with a one-line hint; the image viewer is off. Tablets keep the homepage pond. The footer is the same on every size: a full-width band of frosted glass (one even light blue, the homepage's liquid glass exactly: `rgb(236,244,255)` at 46%, dark `rgb(150,190,255)` at 7%, the same everywhere in the band; no top line: the edge is a soft horizon whose stretches creep up and down on separate slow clocks, like an aurora; no drifting patches of light) with the copyright and links along its bottom edge, and no fish. |
| Zoom | Click-to-zoom (`zoomable`) is for dense product screens only. Personas, journey maps, sketches and wireframes are shown at a readable size without it. |
| Tables | A comparison table gets a frame: 12px radius, hairline outline, a tinted header row and hairline rules between rows and columns. No grey fills. |
| Brand color | Only where the product itself uses it (Spotify green on the plus, nothing else). |

Phone breakpoint is `@media (max-width: 640px)`. Layout inside the column uses
container queries on `.cs-column` (`@container showcase`).

## Components

`ShowcaseText`, `ShowcaseLead`, `ShowcaseGlass`, `ShowcaseQuote`, `ShowcaseImage`
(`look`: bare, screen, cutout), `ShowcaseVideo` (landscape product video),
`ShowcasePhone` (portrait recordings), `ShowcaseSplit`, `ShowcaseRows`,
`ShowcaseNotes`, `ShowcaseHeading`, `ShowcaseDecision`, `ShowcaseStep`,
`ShowcaseRow`, `ShowcaseWhy`.

Page-only pieces live in the page's own stylesheet with a short prefix
(`kap-`, `sp-`, `gd-`…). Move something into the shared file only when a
second page needs it.

## Structure

- Cover first, then eyebrow, title, one or two sentences, and the meta row.
- TL;DR: a clear problem statement as the title, then "What I did" in glass
  rows. The final design never appears in the TL;DR.
- Section titles say what the reader is about to read.
- One title per block. A sub-heading never sits alone under a section title.
- Show the work beside the sentence that explains it.
- The reflection is specific to the project and does not have to be three paragraphs.

## Writing

- Plain American English, first person. "We" for shared work, "I" for mine.
- Short sentences. Few em dashes. No stacked rhetorical questions.
- Banned: "leveraging the power of", "seamless and intuitive", "bridging the
  gap", "empowering users", "revolutionizing", "fast-paced digital landscape",
  "at the intersection of", "I embarked on a journey".

## Integrity

- No invented participants, quotes, findings, iterations, metrics or launch status.
- A goal is never written as a result. A counted number says it was counted.
- Concept work says it is a concept and names who it is not affiliated with.
- If a source is missing, leave the claim out and list it as an open question.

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

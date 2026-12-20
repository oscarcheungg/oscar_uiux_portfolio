# Portfolio editorial guidelines

Reusable principles for writing case studies on oscarcheung.com. They come from reviewing four reference case studies (Phase 1, December 2026) and from the 84.51° rewrite. They are defaults, not a template. Each project should get the structure its story needs.

---

## 1. Reference analysis

### What I could and couldn't inspect

| Reference | How it was read | Coverage |
|---|---|---|
| Jun Tan, Expedia (junjin.site/expedia) | Rendered in a browser (the page is JS-rendered; a plain fetch returned only the header) | Full text, section structure, captions and alt text. The embedded prototype and video weren't evaluated. |
| Yae Young, IBM Policy Automation (yaeyoung.com/projects/policy-automation) | Plain HTML fetch | Full text and structure. Typography, bolding and visual styling were **not** verified. |
| Cherry Hu, Loom (cherryhu.com/loom) | Plain HTML fetch | Full text and structure. Whether some iteration panels are images or video is unclear. |
| Tooba Jatoi, MMBL Portal (toobajatoi.com/mmbl-portal) | Rendered in a browser | Public sections only. The rest of the case study is password-protected under NDA, so the onboarding, maker/checker flow and walkthroughs weren't seen. |

### Comparison

| | Jun (Expedia) | Yae (IBM) | Cherry (Loom) | Tooba (MMBL) |
|---|---|---|---|---|
| **Narrative structure** | Overview → Context → Prototyping → Components → Handoff → Reflection. It follows the work itself, not a design-thinking checklist. | TL;DR → Overview → Problem → Goal → Flow mapping → Audit/insights → Wireframes → Solution → Testing → Reflection. A classic arc, kept short. | Overview → Role → Problem → Findings → HMW → Solutions → Process → two "Challenge" deep dives → AI principles → Evaluation → Takeaways → If I had more time. | Overview → Business → Role → Problem → Users → Research → Rules → Journey → Dashboard → Key decisions → Impact. |
| **Section naming** | One-word nav labels (Context, Components). The headlines below them are specific statements. The Overview headline is a full sentence saying what he did. | A short label paired with a short claim that summarizes the section (the Problem section's heading names the shape of the problem, not the word "Problem"). | A label paired with a full-sentence claim. Challenges are framed as questions. | Plain nav labels, with headlines written as plain-spoken claims. |
| **Editorial tone** | Matter-of-fact and precise. No adjectives doing the work. | Warm, concise, a little personal (opens with a thank-you). | Confident, candid about limits. | Plain, calm, operational. |
| **Information hierarchy** | The outcome is in the metadata (a count of component proposals). Two stats and a scope line ("production was out of scope") follow before any process. | The TL;DR gives the whole project in one sentence. Testing results come about 80% of the way down. | Metadata plus "skip to solution." Solutions come before process. | Intro sentence, metadata tags (including "Shipped"), and a stat row, all above the fold. |
| **Content density** | 1–3 sentence paragraphs, about 20–45 words. Lists of problem → component pairs. | 1–3 sentence paragraphs. Diagrams carry most of the explanation. | 1–3 sentence paragraphs, numbered labels. | 1–2 sentence paragraphs. Uses tables (found / did about it; considered / chose / trade-off). |
| **Visuals and writing** | Short lowercase captions that tell you what to notice or do. Explicit before/after labels, and a "redrawn from my internship deck" note for honesty. | Flow diagrams (as-is vs to-be) do the explaining. Captions are sparse. | Initial → refined → final panels, each with a one-line rationale. | One object (a single salary advance) traced through the whole journey. |
| **Ownership** | Closing block: Owned / Worked with / Still open. Collaborators are anonymized by role. | Mixes "I" (mapping, stakeholder walkthroughs) and "we" (research). Names collaborators. | "My Role" section states ownership up front. | Table: Owned / Decided / Worked with. |
| **Outcomes and limits** | States plainly that customer impact was outside the internship's scope, so there are no product metrics. Lists what's still open at handoff. | A real SUS result (two-wave study). No limitations section. | No metrics. Says plainly that one feature was designed but not built. "If I had more time" list. | "Shipped. The bank's numbers are private." Honest counts (screens, roles) instead of invented metrics. |

### What each one teaches

- **Jun, primary.** Put the scope of the internship and its honest outcome at the top. Name the system you worked inside and show where your work sits in it, including what was out of scope. Tie every artifact to the specific moment that caused it: a broken screen led to a gap, which led to a proposal. End with Owned / Worked with / Still open.
- **Yae, primary.** Pairing a label with a headline is enough on its own to make a page skimmable. Explain an unfamiliar enterprise product in one plain sentence before going further. Let simple before/after flow diagrams carry the argument. *Gap to avoid:* her insights aren't explicitly linked to features, and alternatives aren't shown. Our version should close that loop.
- **Cherry, secondary (AI).** Frame decisions as questions ("how much should this panel say, and when?"). Show initial, refined and final versions with one line of rationale each. AI principles worth borrowing: the AI shows its evidence, the person makes the decision, and the output ends in a single clear next action. Be candid about what was designed but not built.
- **Tooba, secondary (enterprise).** Trace one real object through a complex workflow. Present decisions as *considered → chose → trade-off*. Pair findings with actions in two columns. When numbers are private, say so and report honest counts.

---

## 2. Principles for every case study

### Structure
1. **Answer the four basics in the first screen.** What the product is, who it's for, what I did, and where it ended up (shipped, handed off, concept). Put the status in plain words near the top.
2. **Follow the project's real story.** The default arc is context → problem → what I learned → what I decided → what I made → how it held up → what I'd do next. Drop or merge sections that don't move that story.
3. **Go deep on 2–3 decisions** rather than covering every activity. A decision is: the question, the options, the evidence, the choice and the trade-off.
4. **Show the final design before the reader gets tired.** Show a glimpse early (hero or overview) and the full solution by about the 60% mark.
5. **Close the loop.** Every insight should show up later as a design choice, and every major design choice should point back to an insight or constraint.

### Headings
6. **Two levels.** A small functional label (1–4 words, uppercase in the UI: CONTEXT, PROBLEM, TESTING) plus a sentence-case narrative heading that states the takeaway.
7. **The headings alone should tell the story.** Read only the headings. If the story doesn't come through, rewrite them.
8. **Plain beats clever.** If a heading needs the body text to make sense, it's too clever. Avoid standalone generic headings (Research, Final Solution).

### Writing
9. **Explain a term once, when it first appears.** Spell out acronyms. Assume the reader has never heard of the company or industry.
10. **Paragraphs of 2–4 sentences, mostly under 70 words.** Captions in one line that say what to notice.
11. **"I" for my work, "we" for shared work, and name the partners by role.** Don't turn "we decided" into "I decided."
12. **Specific over general.** Real numbers, real screens and real quotes, never adjectives about my own skill.
13. **Avoid:** em dash chains, rhetorical-question stacks, reflexive triplets, "leverage," "seamless," "empower," "journey," "bridge the gap."

### Evidence and integrity
14. **Label every number** as a target, baseline, test result or measured outcome. Never present a target or a plan as a result.
15. **Don't imply something shipped** unless it did. "Designs handed off" is a good, honest outcome.
16. **Captions must match the image.** Example numbers in copy must match the numbers in the visuals.
17. **Respect confidentiality.** Use anonymized roles if names aren't cleared, and say when data is private.
18. **Limitations are content.** A short "still open" or "what I'd do next" shows judgment.

### Visuals (for the redesign phase)
19. Every visual earns its place by proving a claim in the text next to it.
20. Prefer before/after pairs for iterations, annotated anatomy for components, and simple diagrams for systems.
21. Mark future concepts as concepts.

---

## 3. Project metadata (keep consistent across case studies)

- Eyebrow: Company · Type · Year (e.g. "84.51° · Internship · Summer 2026")
- Title: what the work does and for whom, not the company name
- One-sentence summary
- Role · Timeline · Team · Worked with · Deliverables · (Tools, optional and short)
- Status line: Shipped / Handed off / In development / Concept

## 4. Adapting by project type

- **Enterprise / internship (84.51°):** Context and scope matter most. Use an ownership block and an honest status line.
- **Consumer app (Wigo, Centible):** Lead with the person and moment of use. Testing and iteration carry the story.
- **Redesign (Spotify, Bite, Golden Dragon):** The before/after is the spine. Explain the constraints of the existing product.
- **Personal concept:** Say it's a concept up front. Put the weight on reasoning and validation instead of impact.

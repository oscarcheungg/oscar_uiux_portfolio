import { useEffect, useRef, useState } from 'react';
import { Check, Minus } from 'lucide-react';
import { CaseStudyHeader, CaseStudySection, CaseStudyLayout } from '../components/CaseStudy';
import {
  ShowcaseText,
  ShowcaseGlass,
  ShowcaseQuote,
  ShowcaseImage,
  ShowcaseVideo,
  ShowcaseSplit,
  ShowcaseRows,
  ShowcaseNotes,
  ShowcaseHeading,
  ShowcaseDecision,
  ShowcaseStep,
  ShowcaseRow,
  ShowcaseStage,
} from '../components/CaseStudyShowcase';
import { COVERS } from '../components/ProjectCover';
import { Glass } from '../components/Glass';
import './EightyFourFiftyOne.css';

/* 84.51°: the approved story (see docs/case-studies/8451-rewrite.md), set
   quietly on a white page (8451-visual-pass.md). Product UI appears as
   cutouts at readable size; the comparison, the structure and the quotes are
   live text rather than pictures of text. */

const ASSETS = '/8451Assets';

const META = [
  { label: 'Role', value: 'Product Design Intern' },
  { label: 'Timeline', value: '10 weeks' },
  { label: 'Team', value: 'Media Insights\nand Reporting' },
  { label: 'Worked with', value: 'Product, engineering\nand data science' },
  { label: 'Status', value: 'Handed off,\nnot shipped' },
  { label: 'Tools', value: 'Figma, FigJam,\nFigma Make, Mural' },
];

const CONTRIBUTIONS = [
  { term: 'Research', body: 'Analyzed 9 ad platforms and mapped where users got stuck.' },
  { term: 'Strategy', body: 'Led the workshop that put recommendations before a new assistant.' },
  { term: 'Design', body: 'Designed the recommendation card, then tested it with 4 client success managers and 2 media buyers.' },
  { term: 'Systems', body: 'Proposed reusable recommendation components built on Meridian.' },
  { term: 'Handoff', body: 'Handed off the designs as a foundation for AI across 84.51°’s products.' },
];

const COMPETITIVE_TAKEAWAYS = [
  {
    title: 'Automation is expected',
    body: 'Amazon, Walmart and Google offered one-click apply and alerts during a campaign. In KAP, users analyzed everything by hand.',
  },
  {
    title: 'AI needs campaign context',
    body: 'KAP’s Ad Assistant couldn’t see campaign data, so it couldn’t give campaign-specific advice.',
  },
  {
    title: 'Suggestions should show their reasoning',
    body: 'Google shows its reasoning and projected impact next to each suggestion.',
  },
];

const DIRECTIONS = [
  {
    src: `${ASSETS}/DirectionCompactRow.png`,
    size: [1120, 98] as [number, number],
    title: 'Compact row',
    body: 'One line per recommendation.',
    alt: 'A recommendation as a single compact row with metrics and an Apply button',
  },
  {
    src: `${ASSETS}/DirectionImpactFirst.png`,
    size: [1120, 462] as [number, number],
    title: 'Impact first',
    body: 'The estimated lift leads.',
    alt: 'A recommendation card led by a large +18% estimated impact',
  },
  {
    src: `${ASSETS}/DirectionBundled.png`,
    size: [1120, 415] as [number, number],
    title: 'Bundled by campaign',
    body: 'Every change for one campaign, together.',
    alt: 'Three recommendations for one campaign grouped in a single card with Apply all',
  },
];

/* V1 to V3, each with the change it made and what it left open. */
const ROUNDS: {
  version: string;
  src: string;
  size: [number, number];
  alt: string;
  changed: string;
  nextLabel: string;
  next: string;
}[] = [
  {
    version: 'V1',
    src: `${ASSETS}/IterationV1Card.webp`,
    size: [1280, 862],
    alt: 'Version 1 of the card, with a red warning icon beside the headline',
    changed: 'Clearer buttons.',
    nextLabel: 'Problem',
    next: 'The red warning icon read as an error.',
  },
  {
    version: 'V2',
    src: `${ASSETS}/IterationV2Card.webp`,
    size: [1280, 980],
    alt: 'Version 2 of the card, with a category label in place of the warning icon',
    changed: 'A category replaced the warning.',
    nextLabel: 'Risk',
    next: 'People could misread the category.',
  },
  {
    version: 'V3',
    src: `${ASSETS}/IterationV3Card.webp`,
    size: [1280, 980],
    alt: 'Version 3 of the card, with outlined metrics and a solid Apply button',
    changed: 'Matched Meridian and made Apply the main action.',
    nextLabel: 'Next',
    next: 'This is the version I tested.',
  },
];

/* What happens around Apply, in order. The widths bring the UI in all three
   to the same scale; the stages they sit on are identical. The failure toast
   appears with the other toasts in the design system. */
const STATES: {
  src: string;
  size: [number, number];
  maxWidth: number;
  alt: string;
  label: string;
  caption: string;
}[] = [
  {
    src: `${ASSETS}/StateModify.png`,
    size: [880, 528],
    maxWidth: 248,
    alt: 'Modify Recommendation dialog with a field for a new bid',
    label: 'Modify',
    caption: 'Enter a different bid.',
  },
  {
    src: `${ASSETS}/StateConfirm.png`,
    size: [880, 433],
    maxWidth: 248,
    alt: 'Apply Recommendation dialog showing the current bid changing to the new bid',
    label: 'Confirm',
    caption: 'See the current and new bid first.',
  },
  {
    src: `${ASSETS}/StateUndo.png`,
    size: [880, 677],
    maxWidth: 228,
    alt: 'An applied recommendation card with an Undo button',
    label: 'Undo',
    caption: 'Take back an applied change.',
  },
];

/* Where the quotes come from. The co-design sessions were earlier research,
   not mine; the testing quotes are from my sessions with 4 client success
   managers and 2 media buyers. */
const RESEARCH_SOURCE = 'KAP user, past homepage co‑design research';
const TEST_SOURCE = 'Participant, usability testing of the recommendation card';

const TEST_SETUP = [
  { title: 'Participants', body: '4 client success managers and 2 media buyers, all internal KAP users.' },
  { title: 'Format', body: 'Moderated, 30-minute sessions. People thought out loud as they went.' },
  { title: 'What they saw', body: 'The recommendation card, then the homepage and recommendation center.' },
];

const TEST_FINDINGS = [
  {
    term: 'Is this worth doing?',
    body: 'Estimated impact was the most important part of the card.',
    quote: {
      source: TEST_SOURCE,
      text: (
        <>
          Without the expected impact… you’re pretty much{' '}
          <strong>just telling them to increase their bid.</strong>
        </>
      ),
    },
  },
  {
    term: 'Where exactly?',
    body: 'People wanted to know exactly where a recommendation applies: not just the campaign, but the ad group and the product (UPC).',
    quote: {
      source: TEST_SOURCE,
      text: (
        <>
          If it specified <strong>which specific campaign or ad group</strong> this is referring to,
          that would be helpful.
        </>
      ),
    },
  },
  {
    term: 'Can I change it?',
    body: 'People wanted to adjust, confirm, or apply only some.',
    quote: {
      source: TEST_SOURCE,
      text: (
        <>
          Maybe there could be <strong>a manual option, and a do‑it‑for‑me option.</strong>
        </>
      ),
    },
  },
];

/* The information architecture, as drawn in FigJam. `control` marks the
   parts that let people change or take back what the AI suggests. */
const STRUCTURE: { title: string; items: { text: string; control?: boolean }[] }[] = [
  {
    title: 'UI surfaces',
    items: [
      { text: 'Homepage quick view' },
      { text: 'Proactive notifications' },
      { text: 'Near the point of action' },
    ],
  },
  {
    title: 'Recommendation hub',
    items: [
      { text: 'Grouped by campaign' },
      { text: 'Filter by category' },
      { text: 'Sort by priority' },
      { text: 'Bulk select and apply' },
    ],
  },
  {
    title: 'The recommendation',
    items: [
      { text: 'Headline, rationale, metrics, outcome' },
      { text: 'Further explanation' },
      { text: 'Apply, modify or dismiss', control: true },
      { text: 'Undo for 24 hours', control: true },
      { text: 'Error state', control: true },
    ],
  },
  {
    title: 'Activity and history',
    items: [
      { text: 'Log of what was applied' },
      { text: 'Undo option', control: true },
      { text: 'Outcome tracking' },
    ],
  },
  { title: 'Settings', items: [{ text: 'Modify before apply', control: true }] },
];

/* Each part of the final design is labeled with the testing question it
   answers, so the link from findings to design reads without a recap. */
const CARD_POINTS = [
  { title: 'What to change', body: 'A plain headline and a one-line reason.' },
  { title: 'The numbers behind it', body: 'The suggested bid, win rate and ROAS.' },
  { title: 'Is this worth doing?', body: 'Estimated impact, right under the numbers.' },
];

const DETAIL_POINTS = [
  { title: 'Where exactly?', body: 'The campaign, ad group and product (UPC) it applies to.' },
  {
    title: 'Is this worth doing?',
    body: 'Current and suggested bid side by side, with win rate expected to go from 22% to 40%.',
  },
  {
    title: 'What does it cost?',
    body: 'ROAS dips from 4.2x to 4.1x, so the trade-off is visible before anyone applies it.',
  },
];

/* The proposed card component: three categories ready to apply, then the
   states a card moves through once someone has. */
const CARD_STATES = [
  { file: 'Budget', label: 'Budget and bidding', alt: 'Card component in the budget and bidding category' },
  { file: 'Targeting', label: 'Targeting and reach', alt: 'Card component in the targeting and reach category' },
  { file: 'Creative', label: 'Creative and assets', alt: 'Card component in the creative and assets category' },
  { file: 'LoadingSpinner', label: 'Loading', alt: 'Card component while a change is being applied' },
  { file: 'Undo', label: 'Undo', alt: 'Card component after applying, with an Undo button' },
  { file: 'Recover', label: 'Recover', alt: 'Card component with a Recover button' },
].map(({ file, ...card }) => ({
  ...card,
  src: `${ASSETS}/Component${file}.webp`,
  size: [1026, 724] as [number, number],
}));

const OWNERSHIP = [
  {
    term: 'I owned',
    body: 'Competitive analysis, journey map, workshop, information architecture, card explorations, usability sessions, the recommendation designs, the proposed component library, the roadmap and two later-stage concepts.',
  },
  {
    term: 'I worked with',
    body: 'Product, engineering and data science on priorities and feasibility, and the Ad Platform & Experiences team, who redesigned the campaigns page.',
  },
  {
    term: 'Still open',
    body: 'Forecasting that makes estimated impact reliable, testing the final designs, and testing with external advertisers.',
  },
];

const ROADMAP = [
  { when: 'First', title: 'Prove the value', body: 'Define the minimum data recommendations need, and test the future-state prototype.' },
  { when: 'Then', title: 'Build the ecosystem', body: 'Ship an MVP that surfaces insights first, and build the forecasting estimated impact relies on.' },
  { when: 'Later', title: 'Mature and personalize', body: 'One-click recommendations, a smarter Ad Assistant, and SUS scores to measure usability.' },
];

// ---- Comparison ----

type Support = 'yes' | 'no';

const PLATFORMS = ['KAP', 'Amazon', 'Walmart', 'Google'];

const COMPARISON: { feature: string; support: Support[] }[] = [
  { feature: 'Bid and budget optimization', support: ['no', 'yes', 'yes', 'yes'] },
  { feature: 'Alerts during a campaign', support: ['no', 'yes', 'yes', 'yes'] },
  { feature: 'Explains its recommendations', support: ['no', 'yes', 'yes', 'yes'] },
  { feature: 'AI assistant for advertisers', support: ['yes', 'yes', 'yes', 'yes'] },
  { feature: 'One-click apply', support: ['no', 'yes', 'yes', 'yes'] },
];

function SupportMark({ support }: { support: Support }) {
  return (
    <span className="kap-mark" data-support={support}>
      {support === 'yes' ? <Check strokeWidth={2} aria-hidden="true" /> : <Minus strokeWidth={1.5} aria-hidden="true" />}
      <span className="sr-only">{support === 'yes' ? 'Yes' : 'No'}</span>
    </span>
  );
}

/* The roles are spelled out because the table becomes a grid on phones,
   which would otherwise drop its semantics. */
function Comparison() {
  /* KAP's column is one sheet of glass behind the table (see Glass.tsx), as
     wide as the column's heading and as tall as the table. Until it draws,
     the cells carry the CSS glass themselves. */
  const table = useRef<HTMLTableElement>(null);
  const [column, setColumn] = useState<{ left: number; width: number } | null>(null);
  useEffect(() => {
    const el = table.current;
    if (!el) return;
    const measure = () => {
      const head = el.querySelector<HTMLElement>('thead [data-kap]');
      if (head) setColumn({ left: head.offsetLeft, width: head.offsetWidth });
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  return (
    <figure className="sc-figure">
      <div className="kap-table">
      {/* The table's own marks are not part of what the glass behind it bends. */}
      <table ref={table} className="kap-matrix" role="table" aria-label="AI features on four ad platforms" data-glass-skip="">
        <thead role="rowgroup">
          <tr role="row">
            <th scope="col" role="columnheader">
              <span className="sr-only">AI feature</span>
            </th>
            {PLATFORMS.map((platform, i) => (
              <th key={platform} scope="col" role="columnheader" data-kap={i === 0 || undefined}>
                {platform}
              </th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup">
          {COMPARISON.map((row) => (
            <tr key={row.feature} role="row">
              <th scope="row" role="rowheader">
                {row.feature}
              </th>
              {row.support.map((support, i) => (
                <td key={PLATFORMS[i]} role="cell" data-kap={i === 0 || undefined}>
                  <SupportMark support={support} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {column && (
        <span className="kap-column" style={column} aria-hidden="true">
          <Glass />
        </span>
      )}
      </div>
      <figcaption className="sc-caption">
        KAP against three of the platforms I compared, on the AI features advertisers expect.
      </figcaption>
    </figure>
  );
}

export function EightyFourFiftyOne() {
  return (
    <div className="cs-page cs-page--showcase" data-accent="8451">
      <CaseStudyLayout>
        <CaseStudyHeader
          title="Turning campaign data into AI recommendations advertisers can act on"
          subtitle="I designed AI recommendations for the Kroger Ad Platform (KAP), where brands run their ads on Kroger.com. Each one shows what to change, why, and what it’s likely to do."
          meta={META}
          cover={COVERS['8451']}
          coverAlt="84.51° AI insights and recommendations cover"
        />

        {/* 00 · TL;DR: the problem in one line, then what I did. The final design waits for section 05. */}
        <CaseStudySection
          num="00"
          label="TL;DR"
          title="KAP showed advertisers their data, but never what to do with it"
        >
          <div>
            <h3 className="sc-step__title">What I did</h3>
            <div className="kap-contributions">
              <ShowcaseRows glass items={CONTRIBUTIONS} />
            </div>
          </div>
        </CaseStudySection>

        {/* 01 · Challenge */}
        <CaseStudySection num="01" label="Challenge" title="Why every campaign change took two people">
          <ShowcaseSplit
            align="start"
            text={
              <>
                <ShowcaseText>
                  Consumer brands run campaigns in KAP. Each campaign holds ad groups of specific products,
                  with bids judged by win rate and ROAS (return on ad spend).
                </ShowcaseText>
                <ShowcaseText>
                  Turning those numbers into a change took two people. A client success manager
                  pulled, checked and emailed each recommendation. A media buyer then found the
                  campaign and made the change by hand.
                </ShowcaseText>
              </>
            }
            media={
              <ShowcaseImage
                src={`${ASSETS}/Workflow.png`}
                size={[1324, 785]}
                alt="Today’s workflow: a client success manager manually pulls, verifies, adds strategy to and emails a recommendation, then a media buyer manually finds the campaign and changes it"
              />
            }
          />
          <ShowcaseGlass note="Slow, manual optimization can leave ad spend on the table, and it left KAP behind the platforms its advertisers already used.">
            How might we turn campaign performance data into recommendations advertisers can
            understand, trust, and act on?
          </ShowcaseGlass>
        </CaseStudySection>

        {/* 02 · Discovery */}
        <CaseStudySection
          num="02"
          label="Discovery"
          title="What other ad platforms did, and where KAP users got stuck"
        >
          <ShowcaseText>
            I compared 9 ad platforms, then went back through past KAP research and feedback from
            client success managers and media buyers to see where people got stuck.
          </ShowcaseText>
          <ShowcaseSplit
            align="start"
            text={
              <>
                <h3 className="sc-heading__title">Three themes from the competitive analysis</h3>
                <ShowcaseNotes items={COMPETITIVE_TAKEAWAYS} />
              </>
            }
            media={<Comparison />}
          />
          <ShowcaseSplit
            flip
            text={
              <>
                <h3 className="sc-heading__title">The homepage people skipped</h3>
                <ShowcaseText>Totals and a chart, with nothing campaign-specific to act on.</ShowcaseText>
                <ShowcaseQuote source={RESEARCH_SOURCE}>
                  I usually <strong>skip right over the homepage</strong> and I don’t do anything from
                  there.
                </ShowcaseQuote>
              </>
            }
            media={
              <ShowcaseImage
                look="screen"
                zoomable
                src={`${ASSETS}/CurrentHomepage.webp`}
                size={[2400, 1518]}
                alt="KAP homepage with totals and a performance overview chart"
              />
            }
          />
          <ShowcaseSplit
            text={
              <>
                <h3 className="sc-heading__title">A campaigns page with no signal</h3>
                <ShowcaseText>
                  Every row looks the same, so finding the campaign that needs attention means opening
                  them one by one.
                </ShowcaseText>
                <ShowcaseQuote source={RESEARCH_SOURCE}>
                  Obviously you have like <strong>a lot of clicking still</strong>… when you’re managing
                  multiple campaigns to go through and select and find which ones you need to look at…
                </ShowcaseQuote>
              </>
            }
            media={
              <ShowcaseImage
                look="screen"
                zoomable
                src={`${ASSETS}/CurrentCampaignPage.webp`}
                size={[2400, 1519]}
                alt="KAP Onsite campaigns page with performance table"
              />
            }
          />
        </CaseStudySection>

        {/* 03 · Exploration */}
        <CaseStudySection num="03" label="Exploration" title="Why I chose recommendations, and how the card evolved">
          <ShowcaseText>
            KAP’s Ad Assistant couldn’t see campaign data, and no one knew if advertisers would trust AI
            suggestions. I led a workshop with product, engineering and data science, where insight
            automation came out ahead on our value-versus-effort matrix. With 84.51° moving toward AI
            across the company, I decided to design AI recommendations as the foundation for introducing
            it. Single recommendations were the smallest way to test trust, so we marked a broader chatbot
            as V2.
          </ShowcaseText>
          <div className="kap-workshop">
            <ShowcaseImage
              src={`${ASSETS}/WorkshopBoards.webp`}
              size={[1860, 1807]}
              maxWidth={520}
              alt="Workshop boards: agenda, a value matrix, and ideas ranked by category"
              caption="Workshop boards: the agenda, a value-versus-effort matrix, and ideas ranked by category."
            />
          </div>

          <ShowcaseDecision
            title="Explore widely, then refine one card"
            text="With recommendations as the starting point, the next question was what one card should show. I explored three directions, then refined one over three rounds before testing it."
          >
            <ShowcaseStep
              title="Three directions"
              text="I generated these with Figma Agent to explore quickly. The final design keeps two of their ideas: estimated impact on every card, and recommendations grouped by campaign."
            >
              <div className="kap-directions">
                {DIRECTIONS.map((d) => (
                  <div key={d.title} className="kap-directions__row">
                    <p>
                      <strong>{d.title}</strong>
                      {d.body}
                    </p>
                    <ShowcaseImage look="cutout" src={d.src} size={d.size} alt={d.alt} maxWidth={400} />
                  </div>
                ))}
              </div>
            </ShowcaseStep>

            <ShowcaseStep
              title="Three rounds on one card"
              text="Each round fixed one problem and left another open."
            >
              <ol className="kap-rounds">
                {ROUNDS.map((round) => (
                  <li key={round.version}>
                    <p className="kap-rounds__version">{round.version}</p>
                    <dl>
                      <dt>Changed</dt>
                      <dd>{round.changed}</dd>
                      <dt>{round.nextLabel}</dt>
                      <dd>{round.next}</dd>
                    </dl>
                    <ShowcaseImage look="cutout" src={round.src} size={round.size} alt={round.alt} maxWidth={340} />
                  </li>
                ))}
              </ol>
            </ShowcaseStep>
          </ShowcaseDecision>
        </CaseStudySection>

        {/* 04 · Testing */}
        <CaseStudySection num="04" label="Testing" title="What testing showed about trust, and what I changed">
          <ShowcaseText>
            I ran usability tests to get qualitative feedback on showing AI recommendations to users:
            whether they understood them, trusted them, and would work them into their day.
          </ShowcaseText>
          <ShowcaseNotes glass level={3} items={TEST_SETUP} columns={3} />
          <ShowcaseHeading title="What people asked before they’d apply one" />
          <ShowcaseRows items={TEST_FINDINGS} />
          <ShowcaseHeading title="What I changed">
            The detail view now names the campaign, ad group and product (UPC) each recommendation
            applies to, and shows how ROAS would change if it’s applied.
          </ShowcaseHeading>
        </CaseStudySection>

        {/* 05 · Final design */}
        <CaseStudySection num="05" label="Final design" title="The final card, its detail view and the pages it appears on">
          <ShowcaseSplit
            even
            text={
              <>
                <h3 className="sc-heading__title">The recommendation card</h3>
                <ShowcaseNotes items={CARD_POINTS} />
              </>
            }
            media={
              <ShowcaseImage
                look="cutout"
                src={`${ASSETS}/FinalCard.png`}
                size={[960, 740]}
                maxWidth={400}
                alt="The final recommendation card: headline, rationale, suggested bid, win rate and ROAS, estimated impact, and Apply"
              />
            }
          />
          <ShowcaseHeading title="The homepage shows what to do first">
            Top recommendations sit on the homepage. From there, a recommendation center groups all
            of them by campaign, and settings control how they appear.
          </ShowcaseHeading>
          <ShowcaseVideo
            src={`${ASSETS}/HomepageDemo.mp4`}
            label="Final design walkthrough: recommendations on the homepage, the recommendation center, and settings"
            caption="The homepage, recommendation center and settings."
          />
          <ShowcaseSplit
            even
            text={
              <>
                <h3 className="sc-heading__title">The detail view makes the full case</h3>
                <ShowcaseNotes items={DETAIL_POINTS} />
              </>
            }
            media={
              <ShowcaseImage
                look="cutout"
                src={`${ASSETS}/FinalDetail.png`}
                size={[960, 1436]}
                maxWidth={320}
                alt="The detail view: campaign and ad group path, current and suggested bid, expected impact, effect on ROAS, and how the AI made the recommendation"
              />
            }
          />
          <ShowcaseHeading title="Recommendations appear where the work happens">
            The campaigns list flags which campaigns have recommendations, each campaign gets its own
            tab, and the ad group page shows one right above the bid table it would change.
          </ShowcaseHeading>
          <ShowcaseVideo
            src={`${ASSETS}/CampaignAdGroupDemo.mp4`}
            label="Final design walkthrough: the campaigns list, a campaign’s Recommendations tab, and an in-line recommendation on the ad group page"
            caption="The campaigns page redesign is the Ad Platform & Experiences team’s. I designed the recommendations in it."
          />
        </CaseStudySection>

        {/* 06 · Control */}
        <CaseStudySection num="06" label="Control" title="How people adjust, confirm and undo a recommendation">
          <ShowcaseText>
            The third question from testing. People wanted to adjust values, confirm first, or apply
            only some. So I designed modify, confirm and undo, a clear message when a change fails,
            and a setting to review every recommendation before it applies.
          </ShowcaseText>
          <ShowcaseRow columns={3}>
            {STATES.map((state) => (
              <ShowcaseStage key={state.label} {...state} />
            ))}
          </ShowcaseRow>
          <ShowcaseHeading title="Where control lives in the structure">
            The information architecture, with the parts that keep people in control in blue.
          </ShowcaseHeading>
          <div className="kap-tree">
            <p className="sc-glass kap-tree__root">
              KAP insight automation
              <Glass />
            </p>
            <ul className="kap-tree__branches">
              {STRUCTURE.map((group) => (
                <li key={group.title}>
                  <h4 className="sc-glass">
                    {group.title}
                    <Glass />
                  </h4>
                  <ul>
                    {group.items.map((item) => (
                      <li key={item.text} data-control={item.control || undefined}>
                        {item.text}
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          </div>
        </CaseStudySection>

        {/* 07 · Design system */}
        <CaseStudySection num="07" label="Design system" title="The component library I proposed for recommendations">
          <ShowcaseText>
            Recommendations had to work on every page, so I proposed a component library built on
            Meridian, 84.51°’s design system. Each component has loading, success, failure, undo and
            recovery states, so undo and recovery work the same on every page.
          </ShowcaseText>
          <div className="kap-components">
            {CARD_STATES.map((card) => (
              <ShowcaseImage
                key={card.label}
                look="cutout"
                src={card.src}
                size={card.size}
                alt={card.alt}
                caption={card.label}
              />
            ))}
          </div>
          <ShowcaseSplit
            flip
            align="start"
            text={
              <ShowcaseImage
                look="cutout"
                src={`${ASSETS}/MeridianToasts.webp`}
                size={[1130, 564]}
                alt="Toasts for failed, applied and dismissed recommendations"
                caption="Toasts for failed, applied and dismissed."
              />
            }
            media={
              <ShowcaseImage
                src={`${ASSETS}/MeridianMessagesSpinner.webp`}
                size={[2468, 728]}
                alt="In-line recommendation messages: ready, loading and failed to apply"
                caption="In-line messages: ready, loading and failed."
              />
            }
          />
        </CaseStudySection>

        {/* 08 · Outcome */}
        <CaseStudySection num="08" label="Outcome" title="What I handed off, and what comes next">
          <ShowcaseText>
            Nothing has shipped, so there are no launch metrics. I handed off the designs as a
            foundation for AI adoption across 84.51°’s products.
          </ShowcaseText>
          <ShowcaseRows items={OWNERSHIP} />
          <ShowcaseHeading title="The roadmap I proposed" />
          <ol className="kap-roadmap">
            {ROADMAP.map((step) => (
              <li key={step.when}>
                <span>{step.when}</span>
                <h4>{step.title}</h4>
                <p>{step.body}</p>
              </li>
            ))}
          </ol>
          <ShowcaseHeading title="Two concepts I designed for the later stage">
            Recommendations while a campaign is being set up, and an Ad Assistant that can answer
            questions about performance.
          </ShowcaseHeading>
          <div className="kap-concepts">
            <ShowcaseImage
              look="screen"
              src={`${ASSETS}/ConceptPlanning.webp`}
              size={[2400, 1834]}
              alt="Choosing a campaign type during setup, with an AI Planning Recommendations panel beside it showing planning completeness, 3 of 5 applied, and a suggestion to use Product Listing Ads"
              label="Concept"
              caption="AI planning recommendations beside campaign setup."
              pan={620}
            />
            <ShowcaseImage
              look="cutout"
              src={`${ASSETS}/ConceptAssistant.png`}
              size={[1169, 2202]}
              maxWidth={260}
              alt="The Ad Assistant answering how the Summer Sale campaign is doing, with a recommended action"
              label="Concept"
              caption="The Ad Assistant, with campaign context."
            />
          </div>
        </CaseStudySection>

        {/* 09 · Reflection */}
        <CaseStudySection num="09" label="Reflection" title="What I learned, and what I’d do next">
          <ShowcaseSplit
            even
            align="start"
            text={
              <div className="kap-reflection">
                <ShowcaseText>
                  Coming into this internship, I was focused on how AI could improve the way
                  advertisers interact with campaign data. Over time, I realized that the more
                  challenging part of designing for AI was understanding what people needed to feel
                  confident in its recommendations.
                </ShowcaseText>
                <ShowcaseText>
                  Working alongside engineering and data science taught me that many of the most
                  important design decisions happen outside of Figma. Asking questions, understanding
                  technical limitations, and learning from different perspectives helped me become
                  more intentional about what I designed and why.
                </ShowcaseText>
                <ShowcaseText>
                  Although the designs have yet to ship, I’m proud to have contributed a foundation
                  for future AI experiences at 84.51°. Given more time, I would love to validate the
                  designs with external advertisers and better understand how they influence real
                  campaign decisions.
                </ShowcaseText>
              </div>
            }
            media={
              <ShowcaseImage
                look="screen"
                src={`${ASSETS}/InternGroup.jpg`}
                size={[1800, 1632]}
                alt="The 84.51° intern class at the Cincinnati office"
              />
            }
          />
        </CaseStudySection>
      </CaseStudyLayout>
    </div>
  );
}

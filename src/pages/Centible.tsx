import { CaseStudyHeader, CaseStudySection, CaseStudyLayout, CaseStudyLink } from '../components/CaseStudy';
import {
  ShowcaseText,
  ShowcaseGlass,
  ShowcaseImage,
  ShowcaseSplit,
  ShowcaseRows,
  ShowcaseDecision,
  ShowcaseRow,
  ShowcaseFlow,
} from '../components/CaseStudyShowcase';
import { COVERS } from '../components/ProjectCover';
import './Centible.css';

/* Centible: one feature, two weeks, a student team. The page is small on
   purpose. It follows one question ("how much did I spend on food?") from
   the old filter, through three rounds of sketches, to the tested redesign. */

const ASSETS = '/centibleAssets';

const META = [
  { label: 'Role', value: 'Product designer' },
  { label: 'Scope', value: 'Led the transaction\nfiltering redesign' },
  { label: 'Team', value: '1 PM\n2 engineers\n2 designers' },
  { label: 'Timeline', value: '2 weeks' },
  { label: 'Platform', value: 'iOS' },
  { label: 'Research', value: '8 interviews,\n5 usability tests' },
];

const CONTRIBUTIONS = [
  { term: 'Research', body: 'Interviewed 8 college students about how they check their money.' },
  { term: 'Design', body: 'Split transaction status from spending category, and made categories the default view.' },
  { term: 'Iteration', body: 'Took the filter through three rounds, from an inline header to a partial overlay with chips.' },
  { term: 'Testing', body: 'Tested with 5 students, who found transactions roughly 15% faster than with the existing filter.' },
];

/* What students told me, and the principle each one became. */
const PRINCIPLES = [
  {
    term: 'They arrive with one question',
    body: 'Make common actions immediate. The filters students reach for daily should cost close to nothing to apply.',
  },
  {
    term: 'They remember spending by category',
    body: 'Put categories first, with the labels students already use to describe their spending.',
  },
  {
    term: 'More controls isn’t more control',
    body: 'Reveal complexity progressively. Less common controls stay reachable without competing with everyday tasks.',
  },
];

const FINAL = [
  {
    src: `${ASSETS}/FinalOverlay.webp`,
    alt: 'The filter overlay: Categorized, Uncategorized, All, Ignored and Clear all filters, floating over the transaction list',
    title: 'An overlay that keeps the list in view',
    caption: 'A partial overlay, not a separate screen. It closes with a tap.',
  },
  {
    src: `${ASSETS}/FinalChips.webp`,
    alt: 'Category chips for Rent, Groceries and Eating Out above transactions grouped by category',
    title: 'Categories as chips',
    caption: 'Common categories sit above the list. Chips combine without going back to the menu.',
  },
];

export function Centible() {
  return (
    <div className="cs-page cs-page--showcase" data-accent="centible">
      <CaseStudyLayout>
        <CaseStudyHeader
          title="Centible: redesigning transaction filters around the questions students ask"
          subtitle="Centible is a budgeting app built by App Team Carolina for college students living on unpredictable incomes. I led the redesign of how they filter their transactions."
          meta={META}
          cover={COVERS['centible']}
          coverAlt="Centible’s transactions screen with category chips"
        />

        {/* 00 · TL;DR */}
        <CaseStudySection
          num="00"
          label="TL;DR"
          title="Students had one simple question, and the filter made it complicated to answer"
        >
          <div>
            <h3 className="sc-step__title">What I did</h3>
            <div className="ce-contributions">
              <ShowcaseRows glass items={CONTRIBUTIONS} />
            </div>
          </div>
        </CaseStudySection>

        {/* 01 · Problem */}
        <CaseStudySection num="01" label="Problem" title="Why a simple question took so many steps">
          <ShowcaseSplit
            even
            text={
              <>
                <ShowcaseGlass>“How much did I spend on food this week?”</ShowcaseGlass>
                <ShowcaseText>
                  Students kept asking it. Answering it in Centible meant working through one long
                  menu of status, amount and date options, which felt far too complicated for
                  something that simple.
                </ShowcaseText>
              </>
            }
            media={
              <ShowcaseImage
                src={`${ASSETS}/ExistingFilter.webp`}
                alt="The existing filter: a long menu with All, Categorized, Uncategorized, Ignored, Transaction Amount, Transaction Status and Date"
                size={[917, 783]}
                caption="The existing filter, collapsed and fully open."
              />
            }
          />
        </CaseStudySection>

        {/* 02 · Research */}
        <CaseStudySection
          num="02"
          label="Research"
          title="How students check their money, from 8 interviews"
        >
          <ShowcaseText>
            I sat down with 8 college students for informal interviews. They opened a financial
            tool with a question in mind, looked for the answer and left. Centible is a check-in
            tool, not a destination, so every extra tap competes with a very short visit.
          </ShowcaseText>
          <div>
            <h3 className="sc-step__title">What I heard, and the principle it became</h3>
            <div className="ce-contributions">
              <ShowcaseRows items={PRINCIPLES} />
            </div>
          </div>
        </CaseStudySection>

        {/* 03 · Iteration */}
        <CaseStudySection
          num="03"
          label="Iteration"
          title="Three rounds of sketches, and what each one taught me"
        >
          <ShowcaseDecision
            title="1. Filters in the list header"
            text="I started by putting filter options in the header of the transaction list, assuming the problem was that filtering was hidden. The header got cluttered, and there wasn’t room to show what each filter did."
          >
            <div className="ce-sketch">
              <ShowcaseImage
                src={`${ASSETS}/centibleIterationOne.jpg`}
                alt="Sketch of filter tabs in the list header, with notes: visually cluttered, not enough space"
                size={[1156, 836]}
                maxWidth={560}
              />
            </div>
          </ShowcaseDecision>

          <ShowcaseDecision
            title="2. A partial overlay"
            text="I compared a partial overlay with a full-screen one. The partial overlay floats above the list, so you can see it change as you filter. In testing, students didn’t really use the amount, status and date options, so I removed them. What was left were two different needs: whether a transaction is categorized, and which category it’s in."
          >
            <div className="ce-sketch">
              <ShowcaseImage
                src={`${ASSETS}/centibleIterationTwo.jpg`}
                alt="Sketch comparing a partial overlay with a full-screen overlay, with a note that users did not engage with the extra filtering options"
                size={[1399, 684]}
                maxWidth={760}
                pan={640}
              />
            </div>
          </ShowcaseDecision>

          <ShowcaseDecision
            title="3. Categorized by default"
            text="Students preferred the categorized view as the default, because most of their questions were about categories. The chips are there as soon as the page opens, and All is one tap away."
          >
            <div className="ce-sketch">
              <ShowcaseImage
                src={`${ASSETS}/centibleIterationThree.jpg`}
                alt="Sketch of the categorized view as the default, with category chips above transactions sorted by category"
                size={[1025, 739]}
                maxWidth={560}
              />
            </div>
          </ShowcaseDecision>
        </CaseStudySection>

        {/* 04 · Final design */}
        <CaseStudySection
          num="04"
          label="Final design"
          title="The final filter: an overlay for status, chips for categories"
        >
          <ShowcaseFlow
            src={`${ASSETS}/centibleDemoPhone.mp4`}
            label="Recording of the Centible app: tapping category chips, then opening the filter overlay"
            title="The filter stays visible"
            ratio={[604, 1258]}
            framed
            corner="15.1% / 7.26%"
          >
            The active filter stays on screen after the overlay closes, so students always know
            what they are looking at.
          </ShowcaseFlow>
          <ShowcaseRow columns={2}>
            {FINAL.map((item) => (
              <figure key={item.title} className="sc-figure sc-phone" style={{ maxWidth: 240 }}>
                <img src={item.src} alt={item.alt} width={381} height={783} loading="lazy" decoding="async" />
                <figcaption className="sc-phone__caption">
                  <span className="sc-phone__title">{item.title}</span>
                  <span className="sc-phone__text">{item.caption}</span>
                </figcaption>
              </figure>
            ))}
          </ShowcaseRow>
        </CaseStudySection>

        {/* 05 · Testing */}
        <CaseStudySection
          num="05"
          label="Testing"
          title="How 5 students did with the old filter and the new one"
        >
          <ShowcaseText>
            I ran task-based usability tests with 5 students on a high-fidelity prototype. Each one
            looked for specific transactions with the existing filter and with the redesign.
          </ShowcaseText>
          <ShowcaseGlass note="Measured across 5 participants, on the same tasks in both versions.">
            Participants found transactions roughly 15% faster with the new filter.
          </ShowcaseGlass>
          <ShowcaseText>
            They described the new flow as easier to scan and more predictable. Several pointed to
            the selected categories staying visible after filtering as the reason they always knew
            what they were looking at.
          </ShowcaseText>
        </CaseStudySection>

        {/* 06 · Presenting */}
        <CaseStudySection num="06" label="Presenting" title="Sharing the work at the App Team Carolina Gala">
          <ShowcaseSplit
            flip
            text={
              <>
                <ShowcaseText>
                  Our team presented the semester’s work at the App Team Carolina Gala: what we
                  learned in usability testing, the redesigned features and the new website.
                </ShowcaseText>
                <div className="ce-links">
                  <CaseStudyLink href="https://docs.google.com/presentation/d/1SFU9wVgxHThUgA3r1vQBUmPXL5X9i7kHvmqwdcD0fF4/edit?usp=sharing">
                    View the presentation
                  </CaseStudyLink>
                  <CaseStudyLink href="https://apps.apple.com/us/app/centible/id6443507950">
                    Centible on the App Store
                  </CaseStudyLink>
                </div>
              </>
            }
            media={
              <ShowcaseImage
                src={`${ASSETS}/centibleGala.jpg`}
                alt="The Centible team at the App Team Carolina Gala"
                size={[1600, 1066]}
                look="screen"
              />
            }
          />
        </CaseStudySection>

        {/* 07 · Reflection */}
        <CaseStudySection num="07" label="Reflection" title="What I learned, and what I’d do differently">
          <ShowcaseText>
            The design got simple once it matched how students think. They remember spending by
            category, and separating that from whether a transaction is categorized made both
            easier. Showing every control didn’t give anyone more control. It overwhelmed them.
          </ShowcaseText>
          <ShowcaseText>
            Next time I’d watch before I ask. Interviews told me what students said they wanted.
            Watching them do real tasks would have surfaced the friction sooner and saved me an
            iteration.
          </ShowcaseText>
        </CaseStudySection>
      </CaseStudyLayout>
    </div>
  );
}

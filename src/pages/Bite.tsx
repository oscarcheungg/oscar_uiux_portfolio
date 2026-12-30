import { Check, X } from 'lucide-react';
import { CaseStudyHeader, CaseStudySection, CaseStudyLayout } from '../components/CaseStudy';
import {
  ShowcaseText,
  ShowcaseGlass,
  ShowcaseQuote,
  ShowcaseImage,
  ShowcaseSplit,
  ShowcaseRows,
  ShowcaseHeading,
  ShowcasePhone,
  ShowcaseFlow,
} from '../components/CaseStudyShowcase';
import { COVERS } from '../components/ProjectCover';
import { Glass } from '../components/Glass';
import './Bite.css';

/* Bite: a concept that changed direction in research. I went in thinking the
   product was QR ordering; the survey said it was trust. The page is built
   around that turn, and is plain about what has not been tested. */

const ASSETS = '/biteAssets';
const HANDSET: [number, number] = [738, 1522];

const META = [
  { label: 'Role', value: 'Product designer' },
  { label: 'Team', value: '3 engineers\n1 designer' },
  { label: 'Timeline', value: '1 month' },
  { label: 'Status', value: 'Concept prototype,\nnot user-tested yet' },
  { label: 'Tools', value: 'Figma, FigJam, Notion' },
];

const CONTRIBUTIONS = [
  { term: 'Research', body: 'Compared four ordering platforms and surveyed 20+ frequent diners on how they choose and order.' },
  { term: 'Insight', body: 'Found that diners trust friends and real photos far more than ratings from strangers.' },
  { term: 'Design', body: 'Put friends’ picks on the dish itself, so the recommendation shows up while someone is choosing.' },
  { term: 'Prototype', body: 'Built five flows in Figma: the feed, ordering, rewards, profile and friends.' },
];

const PLATFORMS = ['Square', 'InstaLaCarte', 'Clover', 'Restolabs'];

const FEATURES = [
  { feature: 'Customizable QR menus', has: [true, true, false, true] },
  { feature: 'POS integration', has: [true, false, true, true] },
  { feature: 'Multilingual support', has: [false, true, false, false] },
  { feature: 'Visual menus', has: [true, true, false, true] },
];

const SURVEYED = 'Surveyed diner';

/* Three of the four themes. The fourth is the one that changed the project,
   so it gets its own block. */
const THEMES = [
  {
    term: 'QR menus are already normal',
    body: 'Almost everyone already scans. The complaints were about clunky PDFs and slow menus, not about scanning.',
    quote: {
      text: (
        <>
          Some QR menus are just outdated PDFs, <strong>it doesn’t feel modern.</strong>
        </>
      ),
      source: SURVEYED,
    },
  },
  {
    term: 'Ordering without waiting is preferred',
    body: 'People like the speed and control of ordering from their own phone, but get frustrated by inconsistent systems and payment flows.',
  },
  {
    term: 'Rewards get an app downloaded',
    body: 'Rewards, discounts and personal recommendations were the biggest reasons to install a restaurant app at all.',
    quote: {
      text: (
        <>
          If I earn points across multiple places, <strong>I’d definitely use it.</strong>
        </>
      ),
      source: SURVEYED,
    },
  },
];

const LOOP = ['Discover', 'Order', 'Experience', 'Share'];

const FLOWS = [
  {
    src: `${ASSETS}/biteOrdering.mp4`,
    label: 'Prototype: browsing a restaurant’s menu, opening a dish marked Friends Recommend, and adding it to the cart',
    title: 'Recommendations at the moment of choice',
    body: 'Reviews usually live somewhere apart from ordering. In Bite, a dish your friends ordered is marked Friends Recommend right on the menu, so the recommendation arrives while you’re deciding and not after you’ve ordered.',
  },
  {
    src: `${ASSETS}/biteMain.mp4`,
    label: 'Prototype: the home feed, with friends’ recent meals and a Friends Rec filter',
    title: 'Discover through people you know',
    body: 'The home feed leads with what friends ate nearby, before any average of strangers’ scores.',
  },
  {
    src: `${ASSETS}/biteProfile.mp4`,
    label: 'Prototype: a profile with posts, saved restaurants and past orders',
    title: 'Sharing starts from an order',
    body: 'Past orders and your own posts live together, so recommending a dish starts from something you already ordered.',
  },
  {
    src: `${ASSETS}/biteFriends.mp4`,
    label: 'Prototype: the friends tab, with friend activity and a map of their recommendations',
    title: 'The people behind the picks',
    body: 'A recommendation is worth as much as the person giving it, so friends’ activity and a map of their picks can be browsed on their own.',
  },
  {
    src: `${ASSETS}/biteRewards.mp4`,
    label: 'Prototype: the rewards tab, redeeming points for a reward',
    title: 'A reason to come back',
    body: 'Ordering at a partner restaurant earns points that carry across Bite. How that would be paid for is still an open question.',
  },
];

const NEXT_STEPS = [
  { term: 'Test the core idea', body: 'Five people, three tasks: pick a dish, understand why a friend vouched for it, redeem a reward.' },
  { term: 'Check the premise', body: 'Find out whether a friend’s pick really beats a five-star average.' },
  { term: 'Cut to an MVP', body: 'Work out the restaurant side, then keep only what survives.' },
];

/* The competitor table, live. It stays a table for assistive tech even
   when the rows turn into a grid on phones. */
function Platforms() {
  return (
    <figure className="sc-figure">
      <div className="bi-table">
      <table className="bi-matrix" role="table" aria-label="Features of four restaurant ordering platforms">
        <thead role="rowgroup">
          <tr role="row">
            <th scope="col" role="columnheader">
              <span className="sr-only">Feature</span>
            </th>
            {PLATFORMS.map((name) => (
              <th key={name} scope="col" role="columnheader">
                {name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup">
          {FEATURES.map((row) => (
            <tr key={row.feature} role="row">
              <th scope="row" role="rowheader">
                {row.feature}
              </th>
              {row.has.map((has, i) => (
                <td key={PLATFORMS[i]} role="cell">
                  <span className="bi-mark" data-has={has || undefined}>
                    {has ? <Check aria-hidden="true" /> : <X aria-hidden="true" />}
                    <span className="sr-only">{has ? 'Yes' : 'No'}</span>
                  </span>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <Glass white />
      </div>
      <figcaption className="sc-caption">
        All four are built around the restaurant’s menu, POS and ordering. Social features were
        the gap.
      </figcaption>
    </figure>
  );
}

export function Bite() {
  return (
    <div className="cs-page cs-page--showcase" data-accent="bite">
      <CaseStudyLayout>
        <CaseStudyHeader
          title="Bite: a restaurant menu that shows what your friends would order"
          subtitle="Bite is a concept for a scan-to-order dining app. It started from how people order in China, and became a question about how diners decide what to eat."
          meta={META}
          cover={COVERS['bite']}
          coverAlt="Bite’s home feed, with featured restaurants and what friends are eating"
        />

        {/* 00 · TL;DR */}
        <CaseStudySection
          num="00"
          label="TL;DR"
          title="QR menus show diners what a restaurant serves, but not what’s worth ordering"
        >
          <div>
            <h3 className="sc-step__title">What I did</h3>
            <div className="bi-contributions">
              <ShowcaseRows glass items={CONTRIBUTIONS} />
            </div>
          </div>
        </CaseStudySection>

        {/* 01 · Starting point */}
        <CaseStudySection
          num="01"
          label="Starting point"
          title="What ordering in China showed me, and the question it raised"
        >
          <ShowcaseSplit
            even
            text={
              <>
                <ShowcaseText>
                  In China I got used to scanning a QR code at the table and ordering without
                  waiting for a server. Back in the U.S., QR menus usually stopped at a PDF.
                </ShowcaseText>
                <ShowcaseText>
                  I wanted to know what a digital menu could become if it were designed around how
                  people decide what to eat.
                </ShowcaseText>
                <ShowcaseGlass note="Plenty of products help people pick a restaurant. Far fewer help with the harder moment that follows.">
                  How might digital menus help diners confidently decide what to order?
                </ShowcaseGlass>
              </>
            }
            media={
              <div className="bi-solo">
                <ShowcasePhone
                  src={`${ASSETS}/chinaInspiration.mp4`}
                  label="Screen recording of a scan-to-order menu in China: browsing dishes with photos and adding one to the cart"
                  ratio={[444, 960]}
                  maxWidth={250}
                  caption="A scan-to-order menu I used in China."
                />
              </div>
            }
          />
        </CaseStudySection>

        {/* 02 · Research */}
        <CaseStudySection
          num="02"
          label="Research"
          title="What four ordering platforms offered, and what 20+ diners told me"
        >
          <ShowcaseText>
            I started with the platforms restaurants already use: Square, InstaLaCarte, Clover and
            Restolabs. I compared what each one gives a diner.
          </ShowcaseText>
          <Platforms />
          <ShowcaseHeading title="Four themes from the survey">
            Then I surveyed 20+ frequent diners about how they choose and order. Three of the themes
            were about ordering.
          </ShowcaseHeading>
          <ShowcaseRows items={THEMES} />
          <div className="bi-insight">
            <ShowcaseGlass note="Diners rely on photos and recommendations from friends or staff. Anonymous reviews carry little weight.">
              The fourth changed the project: people decide by trust, not by star ratings.
            </ShowcaseGlass>
            <ShowcaseQuote source={SURVEYED}>
              I always ask friends or look for real photos.{' '}
              <strong>Reviews from strangers don’t mean much.</strong>
            </ShowcaseQuote>
          </div>
        </CaseStudySection>

        {/* 03 · Direction */}
        <CaseStudySection num="03" label="Direction" title="How one finding changed what Bite was">
          <ShowcaseText>
            I had assumed QR ordering was the product. The survey said scanning is already
            ordinary. The hard part comes one step later, when the menu is open and a diner has to
            guess which of dozens of dishes is worth ordering.
          </ShowcaseText>
          <ShowcaseText>
            Existing platforms collect opinions from strangers. Bite puts recommendations from
            people you already know in front of you while you choose.
          </ShowcaseText>
          <figure className="sc-figure">
            <ol className="bi-loop">
              {LOOP.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
            <figcaption className="sc-caption">
              Bite only works as a loop. A friend’s pick becomes your order, and your photo becomes
              the next person’s pick.
            </figcaption>
          </figure>
          <ShowcaseSplit
            even
            text={
              <>
                <h3 className="sc-heading__title">Friends go on the dish, not in a separate tab</h3>
                <ShowcaseText>
                  A separate recommendations feed was simpler, but it put social proof one tab away
                  from the decision. So I pulled friend activity onto the dishes.
                </ShowcaseText>
                <ShowcaseText>
                  The wireframes were about how much social context a dish can carry before
                  ordering slows down.
                </ShowcaseText>
              </>
            }
            media={
              <ShowcaseImage
                src={`${ASSETS}/biteSketch.svg`}
                alt="Hand sketches of Bite’s screens with notes in blue"
                size={[1211, 1112]}
                label="Sketches"
                zoomable
                pan={640}
              />
            }
          />
          <ShowcaseImage
            src={`${ASSETS}/biteWireframesPlain.svg`}
            alt="Wireframes of onboarding, the feed, rewards, friends, a restaurant menu, the cart and the profile"
            size={[2140, 1332]}
            label="Wireframes"
            pan={820}
          />
        </CaseStudySection>

        {/* 04 · Prototype */}
        <CaseStudySection num="04" label="Prototype" title="The prototype, one flow at a time">
          {FLOWS.map((flow) => (
            <ShowcaseFlow key={flow.title} src={flow.src} label={flow.label} title={flow.title} ratio={HANDSET} framed>
              {flow.body}
            </ShowcaseFlow>
          ))}
        </CaseStudySection>

        {/* 05 · Reflection */}
        <CaseStudySection num="05" label="Reflection" title="What I learned, and what is still unproven">
          <ShowcaseText>
            A good idea can quietly become several products. QR ordering, social discovery, loyalty
            and messaging each seemed valuable on their own. The concept only got sharper when I
            centered it on one behavior: choosing a dish through people you trust.
          </ShowcaseText>
          <ShowcaseText>
            Bite has never been in front of a user, so the screens are still a hypothesis. So is
            the restaurant side. I imagined the QR layer as a light way for partners to earn repeat
            visits and see which dishes are popular, but I haven’t validated that.
          </ShowcaseText>
          <div>
            <h3 className="sc-step__title">What I’d do next</h3>
            <div className="bi-contributions">
              <ShowcaseRows items={NEXT_STEPS} />
            </div>
          </div>
        </CaseStudySection>
      </CaseStudyLayout>
    </div>
  );
}

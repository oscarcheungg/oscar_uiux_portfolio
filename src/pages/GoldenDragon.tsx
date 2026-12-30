import { CaseStudyHeader, CaseStudySection, CaseStudyLayout, CaseStudyLink } from '../components/CaseStudy';
import {
  ShowcaseText,
  ShowcaseGlass,
  ShowcaseImage,
  ShowcaseSplit,
  ShowcaseRows,
  ShowcaseDecision,
  ShowcaseStats,
  ShowcaseCompare,
} from '../components/CaseStudyShowcase';
import { COVERS } from '../components/ProjectCover';
import './GoldenDragon.css';

/* Golden Dragon: my family's restaurant, and the one project here that is
   live with real customers. The page is built around before and after,
   because the first site is the best evidence for every decision.

   The survey figures and the three results come from the earlier version of
   this page. Their measurement window and source are still to be confirmed. */

const ASSETS = '/goldendragonAssets';

const META = [
  { label: 'Role', value: 'Product designer,\nweb developer' },
  { label: 'Team', value: '2 web developers\n1 designer' },
  { label: 'Timeline', value: '1 month' },
  { label: 'Status', value: 'Live' },
  { label: 'Tools', value: 'Figma, Notion, Cursor,\nHTML, CSS, JavaScript' },
];

const CONTRIBUTIONS = [
  { term: 'Research', body: 'Surveyed 50+ customers about digital menus, how they order and what shapes a first impression.' },
  { term: 'Design', body: 'Rebuilt the site around three actions: browse the menu, order food, find the restaurant.' },
  { term: 'Build', body: 'Wrote the front end in HTML, CSS and JavaScript, and launched it for real customers.' },
  { term: 'Result', body: '40% more traffic and 20% more online orders than the same period before the redesign.' },
];

const FINDINGS = [
  {
    value: '91%',
    label: 'had used a digital menu at a restaurant',
    body: 'Outdated PDFs and slow, confusing layouts frustrated them. The menu had to be the fastest thing on the site to scan.',
  },
  {
    value: '82%',
    label: 'prefer to order on their phone',
    body: 'Ordering couldn’t stay a secondary action buried in the navigation.',
  },
  {
    value: 'Over ⅔',
    label: 'said a website affects whether they visit',
    body: 'The redesign was as much about credibility as usability.',
  },
];

const RESULTS = [
  { value: '40%', label: 'more website traffic' },
  { value: '53%', label: 'more interactions per session' },
  { value: '20%', label: 'more online orders' },
];

export function GoldenDragon() {
  return (
    <div className="cs-page cs-page--showcase" data-accent="goldendragon">
      <CaseStudyLayout>
        <CaseStudyHeader
          title="Golden Dragon: redesigning my family’s restaurant website around how customers order"
          subtitle="I grew up in my parents’ restaurant in Wilmington, North Carolina. I redesigned and rebuilt its website so the menu, ordering and our phone number are easy to find."
          meta={META}
          cover={COVERS['goldendragon']}
          coverAlt="The Golden Dragon homepage: Savor the Flavors of Chinese Cuisine"
        />

        {/* 00 · TL;DR */}
        <CaseStudySection
          num="00"
          label="TL;DR"
          title="Our first website worked, but customers struggled to order, scan the menu and get quick answers"
        >
          <div>
            <h3 className="sc-step__title">What I did</h3>
            <div className="gd-contributions">
              <ShowcaseRows glass items={CONTRIBUTIONS} />
            </div>
          </div>
        </CaseStudySection>

        {/* 01 · Background */}
        <CaseStudySection
          num="01"
          label="Background"
          title="From a Facebook page to a first website, and why I redesigned it"
        >
          <ShowcaseSplit
            text={
              <>
                <ShowcaseText>
                  For most of Golden Dragon’s history, our only “website” was a Facebook page where
                  customers could barely find the menu.
                </ShowcaseText>
                <ShowcaseText>
                  I helped build the first real site with a three-person student team in a web design
                  class at UNC. Having a website turned out not to be the same as having a good one.
                  A year later, I independently led its redesign.
                </ShowcaseText>
              </>
            }
            media={
              <ShowcaseImage
                src={`${ASSETS}/goldendragonFacebook.svg`}
                alt="Golden Dragon’s Facebook page, with the menu posted as a photo album"
                size={[1224, 883]}
                look="screen"
                caption="The Facebook page that stood in for a website."
              />
            }
          />
        </CaseStudySection>

        {/* 02 · Research */}
        <CaseStudySection
          num="02"
          label="Research"
          title="What 50+ customers told me about menus, ordering and first impressions"
        >
          <ShowcaseText>
            Growing up in the restaurant made it easy to assume I already knew what customers
            needed. To check, I surveyed 50+ Golden Dragon customers about digital menus, how they
            prefer to order and what brings them back.
          </ShowcaseText>
          <ShowcaseStats items={FINDINGS} highlight={1} />
          <ShowcaseGlass note="Three actions came first on every page: browse the menu, order food, find the restaurant.">
            How might we make Golden Dragon’s digital experience as welcoming and easy to navigate
            as the restaurant itself?
          </ShowcaseGlass>
        </CaseStudySection>

        {/* 03 · Direction */}
        <CaseStudySection
          num="03"
          label="Direction"
          title="How I planned the pages and kept the family’s personality"
        >
          <ShowcaseText>
            Customers wanted everyday tasks to be faster, but the site also had to feel like a
            family business and not a template. I sketched how ordering, the menu and restaurant
            details should compete for attention while changes were still cheap, then wireframed
            desktop and mobile.
          </ShowcaseText>
          <div className="gd-plans">
            <ShowcaseImage
              src={`${ASSETS}/gdSketch.svg`}
              alt="Hand sketches of the desktop and mobile layouts with notes in blue"
              size={[1223, 1139]}
              label="Sketches"
              zoomable
              pan={640}
            />
            <div className="gd-plans__wires">
              <ShowcaseImage
                src={`${ASSETS}/gdWireframesDesktop.svg`}
                alt="Desktop wireframes: home, our story, menu and testimonials"
                size={[1130, 1110]}
                label="Desktop wireframes"
                zoomable
                pan={600}
              />
            </div>
          </div>
          <ShowcaseImage
            src={`${ASSETS}/gdWireframesMobile.svg`}
            alt="Mobile wireframes: home, navigation, our story, menu and testimonials"
            size={[1130, 600]}
            label="Mobile wireframes"
            zoomable
          />
          <ShowcaseSplit
            even
            flip
            text={
              <>
                <h3 className="sc-heading__title">A look that starts from our red</h3>
                <ShowcaseText>
                  The visual system started from the red my family had used for years. Custom
                  illustrations replaced stock photography.
                </ShowcaseText>
                <ShowcaseText>
                  I checked every text and button pairing for contrast, because low contrast cost
                  our older regulars the most.
                </ShowcaseText>
              </>
            }
            media={
              <ShowcaseImage
                src={`${ASSETS}/gdStyleGuidePlain.svg`}
                alt="Style guide: brand red, cream and gold, with EB Garamond headings and Inter body text"
                size={[1215, 1440]}
                maxWidth={400}
                zoomable
              />
            }
          />
        </CaseStudySection>

        {/* 04 · Redesign */}
        <CaseStudySection num="04" label="Redesign" title="What changed on each page, before and after">
          <ShowcaseDecision
            title="Ordering is one tap from every page"
            text="On the first site, low contrast and competing button styles made the main actions hard to tell apart. Order Now now sits at the top of every page, and a DoorDash link sits right under the dishes."
          >
            <ShowcaseCompare
              before={{
                src: `${ASSETS}/gdOldHomeLaptop.webp`,
                alt: 'The first homepage on a laptop: white text over a busy photo, with red Menu and yellow Contact buttons',
                size: [1400, 847],
              }}
              after={{
                src: `${ASSETS}/gdMain.svg`,
                alt: 'The new homepage: a clear headline, an Order Now button in the header and a Checkout Our Menu button',
                size: [794, 503],
              }}
            />
          </ShowcaseDecision>

          <ShowcaseDecision
            title="A menu you can scan"
            text="The old menu had inconsistent photos and weak categories, so comparing dishes took effort. It became a grid with consistent photos, clear names and visible prices."
          >
            <ShowcaseCompare
              before={{
                src: `${ASSETS}/gdOldMenuLaptop.webp`,
                alt: 'The first menu: small photos in two dense columns of red text',
                size: [1400, 847],
              }}
              after={{
                src: `${ASSETS}/gdMenuOne.svg`,
                alt: 'The new menu: a grid of large dish photos with names and prices',
                size: [594, 376],
              }}
            />
            <div className="gd-delivery">
              <ShowcaseImage
                src={`${ASSETS}/gdMenuTwo.svg`}
                alt="The bottom of the new menu: an Explore Full Menu button and a DoorDash banner with Order Now"
                size={[594, 377]}
                caption="Delivery sits right under the dishes."
              />
            </div>
          </ShowcaseDecision>

          <ShowcaseDecision
            title="The contact form is gone"
            text="The form sent time-sensitive questions about hours, catering and large orders to an inbox with a one-to-two day reply. I didn’t redesign it. I removed it, put the phone number, address and hours on the page, and gave its place to customer reviews."
          >
            <ShowcaseCompare
              before={{
                src: `${ASSETS}/gdOldContactLaptop.webp`,
                alt: 'The first contact page: a form that promises a reply in 1 to 2 business days',
                size: [1400, 847],
              }}
              after={{
                src: `${ASSETS}/gdReview.svg`,
                alt: 'The new testimonials section, with the address, phone number and hours underneath',
                size: [855, 541],
              }}
            />
          </ShowcaseDecision>

          <ShowcaseSplit
            text={
              <>
                <h3 className="sc-heading__title">A place for the family story</h3>
                <ShowcaseText>
                  The first site had no room for who we are. A new Our Story section tells how the
                  restaurant started, so a first-time visitor can see there is a family behind the
                  food.
                </ShowcaseText>
              </>
            }
            media={
              <ShowcaseImage
                src={`${ASSETS}/gdAbout.svg`}
                alt="The Our Story section, with the restaurant’s history beside a photo of its sign"
                size={[847, 537]}
              />
            }
          />
        </CaseStudySection>

        {/* 05 · Results */}
        <CaseStudySection num="05" label="Results" title="What happened after the new site launched">
          <ShowcaseText>
            The redesign went live for real customers. Compared with the same period before it:
          </ShowcaseText>
          <ShowcaseStats items={RESULTS} />
          <div>
            <CaseStudyLink href="https://goldendragonwilmingtonnc.com/">Visit the live site</CaseStudyLink>
          </div>
        </CaseStudySection>

        {/* 06 · Reflection */}
        <CaseStudySection num="06" label="Reflection" title="What designing for my own family taught me">
          <ShowcaseText>
            Growing up in the restaurant, I thought I knew what customers needed. The survey showed
            me where I was wrong. The hardest part wasn’t polish. It was telling apart what felt
            important to me as family from what customers were trying to get done.
          </ShowcaseText>
          <ShowcaseText>
            I also learned that the fix is sometimes removing something. The contact form didn’t
            need a better design. A phone number answers in a minute what the form took days to.
          </ShowcaseText>
        </CaseStudySection>
      </CaseStudyLayout>
    </div>
  );
}

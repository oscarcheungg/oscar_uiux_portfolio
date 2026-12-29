import { CaseStudyHeader, CaseStudySection, CaseStudyLayout } from '../components/CaseStudy';
import {
  ShowcaseText,
  ShowcaseGlass,
  ShowcaseImage,
  ShowcaseSplit,
  ShowcaseRows,
  ShowcaseNotes,
  ShowcaseHeading,
  ShowcaseDecision,
  ShowcaseFlow,
} from '../components/CaseStudyShowcase';
import { COVERS } from '../components/ProjectCover';
import { Glass } from '../components/Glass';
import './Wigo.css';

/* Wigo: a course project where the research changed the brief. I expected
   a discovery problem and found a coordination one. The page follows that
   turn, then the two things usability testing broke. Two interviews and two
   test sessions are small numbers, and the page says so. */

const ASSETS = '/wigoAssets';
const HANDSET: [number, number] = [770, 1586];

const META = [
  { label: 'Role', value: 'Solo product designer' },
  { label: 'Context', value: 'MEJO 581: UX Design\nand Usability, UNC' },
  { label: 'Timeline', value: '2 months' },
  { label: 'Research', value: '2 interviews,\n2 usability tests' },
  { label: 'Tools', value: 'Figma, FigJam,\nUserTesting,\nClaude Code' },
];

const CONTRIBUTIONS = [
  { term: 'Research', body: 'Walked 2 college students through their last group hangout, message by message.' },
  { term: 'Reframe', body: 'Expected a discovery problem and found a coordination one, so I designed for agreeing, not for ideas.' },
  { term: 'Design', body: 'Put availability before the plan, and gave everyone a vote that counts the same.' },
  { term: 'Testing', body: 'Ran 2 usability sessions and redesigned the 2 interactions that failed.' },
];

/* The path from wanting to hang out to showing up, and how much of it each
   product covers. Columns are 1-based. */
const STAGES = ['Want to hang out', 'Who’s free?', 'Agree on when', 'Plan exists', 'Show up'];

const COVERAGE = [
  { name: 'Howbout', from: 2, to: 2 },
  { name: 'Wigo', from: 2, to: 4, wigo: true },
  { name: 'Partiful', from: 4, to: 5 },
];

const COMPETITORS = [
  {
    title: 'Howbout',
    body: 'Built around sharing calendars. It answers what your month looks like, not who is free right now.',
  },
  {
    title: 'Partiful',
    body: 'Excellent once a plan exists, but it starts at the invite. You can only bring people in after deciding the plan.',
  },
];

const TAKEAWAYS = [
  {
    term: 'Coordination is the friction, not choice',
    body: 'Nobody struggled to think of something to do. Plans stalled between the idea and everyone agreeing.',
  },
  {
    term: 'The loudest voice wins by default',
    body: 'The pickiest friend steers the plan while an easygoing majority quietly goes along.',
  },
  {
    term: 'People forget to reach out',
    body: 'Drifting from friends isn’t a choice. Life gets busy and no one starts the conversation.',
  },
];

const FLOWS = [
  {
    src: `${ASSETS}/VidOne.mp4`,
    label: 'Prototype: setting an I’m free status for the afternoon from the home screen',
    title: 'Say you’re free without starting a chat',
    caption: 'Availability is a status, not a calendar. Friends see the overlap before anyone sends a message.',
  },
  {
    src: `${ASSETS}/VidTwo.mp4`,
    label: 'Prototype: creating a plan in five steps: name, crew, time, place and review',
    title: 'Start a plan before deciding everything',
    caption: 'One decision at a time, each with a default, so a rough plan can go out while details are open.',
  },
  {
    src: `${ASSETS}/VidThree.mp4`,
    label: 'Prototype: voting on a time and a place for a plan, then submitting the votes',
    title: 'A quiet vote counts',
    caption: 'Everyone votes on their own, so a quiet yes weighs as much as the longest message in the chat.',
  },
  {
    src: `${ASSETS}/VidFour.mp4`,
    label: 'Prototype: browsing suggested and nearby spots on a map, then planning with friends',
    title: 'Suggestions as a tiebreaker',
    caption: 'Saved and nearby spots help once a group has already agreed to meet.',
  },
];

function Coverage() {
  return (
    <figure className="sc-figure">
      <div className="wi-coverage" role="img" aria-label="Howbout covers who’s free. Partiful covers from the plan existing to showing up. Wigo covers who’s free, agreeing on when, and the plan existing.">
        {STAGES.map((stage, i) => (
          <p key={stage} className="wi-coverage__stage" style={{ gridColumn: i + 1 }}>
            {stage}
          </p>
        ))}
        {COVERAGE.map((item, row) => (
          <p
            key={item.name}
            className={item.wigo ? 'wi-coverage__bar sc-glass' : 'wi-coverage__bar'}
            style={{ gridColumn: `${item.from} / ${item.to + 1}`, gridRow: row + 2 }}
          >
            {item.name}
            {item.wigo && <Glass />}
          </p>
        ))}
      </div>
      <figcaption className="sc-caption">
        The step where plans stall, agreeing on when, is the one neither tool covers.
      </figcaption>
    </figure>
  );
}

export function Wigo() {
  return (
    <div className="cs-page cs-page--showcase" data-accent="wigo">
      <CaseStudyLayout>
        <CaseStudyHeader
          title="Wigo: getting a friend group from “who’s free?” to a confirmed plan"
          subtitle="Wigo is a concept app I designed in a UX course at UNC. It helps friend groups agree on a plan with a light availability status and a shared vote, outside the group chat."
          meta={META}
          cover={COVERS['wigo']}
          coverAlt="Wigo’s home screen, with friends who are free and upcoming plans"
        />

        {/* 00 · TL;DR */}
        <CaseStudySection
          num="00"
          label="TL;DR"
          title="Friend groups have plenty of ideas, but plans stall before everyone agrees"
        >
          <div>
            <h3 className="sc-step__title">What I did</h3>
            <div className="wi-contributions">
              <ShowcaseRows glass items={CONTRIBUTIONS} />
            </div>
          </div>
        </CaseStudySection>

        {/* 01 · Problem */}
        <CaseStudySection num="01" label="Problem" title="Why plans stall between the idea and the yes">
          <ShowcaseText>
            Planning a hangout starts with one message and ends in dozens, about who’s free, when,
            and whether everyone is in. Most plans never get cancelled. They just never get
            confirmed.
          </ShowcaseText>
          <ShowcaseGlass>
            How might we help friend groups move from “who’s free?” to a confirmed plan with less
            back-and-forth?
          </ShowcaseGlass>
          <ShowcaseHeading title="The closest tools start too early or too late">
            I looked at the two apps closest to this problem. Each covers a different part of the
            path, and neither covers the middle.
          </ShowcaseHeading>
          <Coverage />
          <ShowcaseNotes items={COMPETITORS} columns={2} />
        </CaseStudySection>

        {/* 02 · Research */}
        <CaseStudySection
          num="02"
          label="Research"
          title="What two students’ last hangouts showed me"
        >
          <ShowcaseSplit
            even
            text={
              <>
                <ShowcaseText>
                  I walked 2 college students through their last group hangout, message by message,
                  to surface friction they had stopped noticing.
                </ShowcaseText>
                <ShowcaseText>
                  I expected a discovery problem, where people don’t know what to do. I found a
                  coordination one.
                </ShowcaseText>
              </>
            }
            media={
              <ShowcaseImage
                src={`${ASSETS}/InterviewVidOne.svg`}
                alt="A remote interview on video call, with the participant’s face blurred"
                size={[768, 214]}
                caption="One of the two remote interviews."
              />
            }
          />
          <ShowcaseRows items={TAKEAWAYS} />
          <ShowcaseHeading title="Sofia, the easygoing friend">
            I folded both participants into one persona: the friend who goes along, not the
            organizer. Every decision after this had to help her.
          </ShowcaseHeading>
          <div className="wi-persona">
            <ShowcaseImage
              src={`${ASSETS}/SofiaPersonaFull.webp`}
              alt="Persona for Sofia Park, 21: her goals, frustrations, how she feels about current tools, personality, motivations and the apps she uses most"
              size={[1732, 1060]}
              maxWidth={866}
              pan={900}
            />
          </div>
          <div className="wi-paper">
            <ShowcaseImage
              src={`${ASSETS}/SophiaJourneyBefore.svg`}
              alt="Journey map of how Sofia plans today, with her mood dropping at most steps"
              size={[1812, 521]}
              label="Her planning today"
              caption="Each step costs a little more, until the plan happens smaller than she hoped."
              pan
            />
          </div>
        </CaseStudySection>

        {/* 03 · Approach */}
        <CaseStudySection num="03" label="Approach" title="Why availability comes before the plan">
          <ShowcaseText>
            Event tools start at the plan and chase availability afterwards, which pushes the
            coordinating back into the chat. Wigo flips the order: availability first, then the
            plan, then a confirmation.
          </ShowcaseText>
          <ShowcaseHeading title="Sofia’s ideal journey">
            I redrew her journey map as the weekend I wanted Wigo to give her. This is the improved
            journey I designed toward, not a result I measured.
          </ShowcaseHeading>
          <div className="wi-paper">
            <ShowcaseImage
              src={`${ASSETS}/SophiaJourneyAfter.svg`}
              alt="Journey map of Sofia planning with Wigo across five stages: discover, create, invite, confirm and show up"
              size={[1563, 798]}
              label="The same weekend with Wigo"
              caption="She sees who’s free before sending a single text."
              pan
            />
          </div>
          <ShowcaseSplit
            even
            flip
            text={
              <>
                <h3 className="sc-heading__title">Free friends go at the top</h3>
                <ShowcaseText>
                  In the sketches, the strip of friends who are free sits at the top of the home
                  screen, above any plan. It is the first thing Sofia sees when she opens the app.
                </ShowcaseText>
              </>
            }
            media={
              <ShowcaseImage
                src={`${ASSETS}/Sketch.svg`}
                alt="Hand sketches of Wigo’s home, plans, discover, profile and planning screens"
                size={[777, 988]}
                maxWidth={420}
                zoomable
              />
            }
          />
        </CaseStudySection>

        {/* 04 · Design */}
        <CaseStudySection num="04" label="Design" title="The prototype, one flow at a time">
          {FLOWS.map((flow) => (
            <ShowcaseFlow key={flow.title} src={flow.src} label={flow.label} title={flow.title} ratio={HANDSET} framed>
              {flow.caption}
            </ShowcaseFlow>
          ))}
        </CaseStudySection>

        {/* 05 · Testing */}
        <CaseStudySection
          num="05"
          label="Testing"
          title="What two usability sessions broke, and what I changed"
        >
          <ShowcaseText>
            I tested the core loop with 2 participants: share availability, start a plan, vote on a
            time. Two problems came back, and I redesigned both. Clarity mattered more than fewer
            taps.
          </ShowcaseText>
          <ShowcaseDecision
            title="Starting a plan was hidden"
            text="A floating button became two labeled cards, New plan and Set Status, at the top of the home screen."
          >
            <div className="wi-change">
              <ShowcaseImage
                src={`${ASSETS}/ChangesMadeFirst.svg`}
                alt="Before: the home screen with a small floating plus button. After: New plan and Set Status cards at the top."
                size={[991, 716]}
                maxWidth={640}
              />
            </div>
          </ShowcaseDecision>
          <ShowcaseDecision
            title="Votes gave no confirmation"
            text="Auto-save became an explicit Submit Votes button, so every vote ends on a clear confirmation."
          >
            <div className="wi-change">
              <ShowcaseImage
                src={`${ASSETS}/ChangesMadeSecond.svg`}
                alt="Before: the voting screen with no submit button. After: the same screen with a Submit Votes button."
                size={[974, 716]}
                maxWidth={640}
              />
            </div>
          </ShowcaseDecision>
        </CaseStudySection>

        {/* 06 · Reflection */}
        <CaseStudySection num="06" label="Reflection" title="What I learned, and what I’d research next">
          <ShowcaseText>
            The bottleneck was the agreement, not the idea. Almost every screen in Wigo shortens
            the gap between “we should hang out” and five people saying yes. Putting “I’m free”
            ahead of the plan is the decision the rest depends on.
          </ShowcaseText>
          <ShowcaseText>
            Testing also taught me that prototype fidelity is part of the test. A third of my
            findings were about dead ends in the prototype, not the design. Next time I’d stub
            every branch before testing.
          </ShowcaseText>
          <ShowcaseText>
            Two interviews and two test sessions are a start, not proof. Next I’d re-run the
            interviews with a wider group, design the privacy rules for sharing availability, and
            research reminders to reach out.
          </ShowcaseText>
        </CaseStudySection>
      </CaseStudyLayout>
    </div>
  );
}

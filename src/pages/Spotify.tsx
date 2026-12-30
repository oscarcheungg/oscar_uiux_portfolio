import { Check, ListMusic, ListPlus, MoreHorizontal } from 'lucide-react';
import { CaseStudyHeader, CaseStudySection, CaseStudyLayout } from '../components/CaseStudy';
import {
  ShowcaseText,
  ShowcaseGlass,
  ShowcaseImage,
  ShowcaseSplit,
  ShowcaseRows,
  ShowcaseNotes,
  ShowcaseHeading,
  ShowcaseRow,
  ShowcasePhone,
  ShowcaseFlow,
} from '../components/CaseStudyShowcase';
import { COVERS } from '../components/ProjectCover';
import { Glass } from '../components/Glass';
import './Spotify.css';

/* Spotify, Playlist Mode. A personal concept, so the page says so up front
   and never borrows a result it doesn't have: the tap counts come from the
   flows, not from people using it.

   The story is one interaction, so the page leans on phones in motion. The
   content follows the December 2026 deck (Figma Slides afSKr5opxeBr7GZBmpJ6Yz):
   4 taps today, 1 with Playlist Mode, 3 interviews, and the companion app. */

const ASSETS = '/spotifyAssets';

/* Width and height of each recording, so the page holds its place. */
const SCREEN: [number, number] = [886, 1920];
const HANDSET: [number, number] = [738, 1522];
const WEB_APP: [number, number] = [604, 1314];

/* My original flow diagrams. */
const ORIGINAL_FLOW: [number, number] = [1134, 400];
const ENHANCED_FLOW: [number, number] = [820, 325];

const META = [
  { label: 'Role', value: 'Solo designer' },
  { label: 'Timeline', value: '3 weeks' },
  { label: 'Type', value: 'Personal concept' },
  { label: 'Platform', value: 'iOS' },
  { label: 'Status', value: 'Prototyped,\nnot user-tested yet' },
  { label: 'Tools', value: 'Figma, FigJam,\nNotion, Claude Code' },
];

const CONTRIBUTIONS = [
  { term: 'Research', body: 'Read Reddit threads, compared four music apps and talked to 3 Spotify users.' },
  { term: 'Concept', body: 'Designed Playlist Mode: turn a playlist on, then add any song with one tap.' },
  { term: 'Iteration', body: 'Sketched three ways to show the mode is on, and cut the playlist’s buttons from four to two.' },
  { term: 'Prototype', body: 'Built the flows in Figma, then a companion web app on Spotify’s API to try it with real songs.' },
];

const INTERVIEW = 'Spotify user, interview';

/* The four pain points from the deck, each with the words behind it. */
const PAIN_POINTS = [
  {
    term: 'Too many taps',
    body: 'People put off adding songs because every one takes the same steps.',
    quote: {
      text: (
        <>
          I love making new playlists but find it a bit annoying having to go through the same
          process… <strong>especially when I am adding many songs.</strong>
        </>
      ),
      source: INTERVIEW,
    },
  },
  {
    term: 'Liked Songs fills up',
    body: 'Tapping Like is easier than sorting, so Liked Songs becomes the place everything lands.',
    quote: {
      text: (
        <>
          I just tap like and tell myself I’ll sort it into a playlist later. <strong>I never do.</strong>
        </>
      ),
      source: INTERVIEW,
    },
  },
  {
    term: 'The right playlist is hard to find',
    body: 'Every save means scrolling the full list of playlists again.',
    quote: {
      text: (
        <>
          If one’s playlists number in the hundreds, there’s{' '}
          <strong>no intuitive way to add a song to a specific playlist.</strong>
        </>
      ),
      source: 'u/Shashe23, Reddit',
    },
  },
  {
    term: 'Easy to tap the wrong thing',
    body: 'People aim for the three dots and play the song instead.',
    quote: {
      text: (
        <>
          Is it nearly impossible to click the three dots button in order to add to queue/playlist{' '}
          <strong>without just playing the song immediately?</strong>
        </>
      ),
      source: 'u/Tury345, Reddit',
    },
  },
];

/* App icons from Iconly. */
const APPS = [
  { name: 'Spotify', taps: 4, icon: `${ASSETS}/icons/spotify.webp` },
  { name: 'Apple Music', taps: 3, icon: `${ASSETS}/icons/applemusic.webp` },
  { name: 'YouTube Music', taps: 3, icon: `${ASSETS}/icons/youtubemusic.webp` },
  { name: 'SoundCloud', taps: 3, icon: `${ASSETS}/icons/soundcloud.webp` },
];

const ACTIVE_STATES = [
  {
    src: `${ASSETS}/SketchBorder.webp`,
    size: [522, 892] as [number, number],
    alt: 'Wireframe of a playlist screen with a green glow around its edge',
    label: 'Green border',
    caption: 'Clear confirmation without small text, but visually loud.',
  },
  {
    src: `${ASSETS}/SketchTopBar.webp`,
    size: [521, 892] as [number, number],
    alt: 'Wireframe of a playlist screen with a thin green bar across the top',
    label: 'Thin top bar',
    caption: 'Less visual noise, but no label to say which playlist is on.',
  },
  {
    src: `${ASSETS}/SketchBanner.webp`,
    size: [521, 892] as [number, number],
    alt: 'Wireframe of a playlist screen with a green banner that reads Editing Playlist',
    label: 'Banner with the playlist’s name',
    caption: 'Names the playlist, so the context holds when you leave the screen. I kept this one.',
  },
];

const BUTTON_ROUNDS = [
  {
    src: `${ASSETS}/SketchFourButtons.webp`,
    size: [348, 594] as [number, number],
    alt: 'Wireframe with four buttons in a row: Playlist Mode, Add, Sort and Edit',
    label: 'Four buttons',
    caption: 'Songs can be reordered without opening Edit. Still a lot of buttons in one row.',
  },
  {
    src: `${ASSETS}/SketchThreeButtons.webp`,
    size: [352, 594] as [number, number],
    alt: 'Wireframe with three buttons: Playlist Mode, Add and Sort. The cover and name are editable.',
    label: 'Three buttons',
    caption: 'Edit moves into Playlist Mode. Not everyone turning it on wants to change the cover.',
  },
  {
    src: `${ASSETS}/SketchTwoButtons.webp`,
    size: [352, 594] as [number, number],
    alt: 'Wireframe with two buttons: Playlist Mode and Sort',
    label: 'Two buttons',
    caption: 'Add moves in too, so no overlay. Some people may still want Add for suggested songs.',
  },
];

/* The four flows of the prototype, shown one at a time. */
const FLOWS = [
  {
    src: `${ASSETS}/newPlaylistFlow.mp4`,
    label: 'Prototype: creating a playlist, turning Playlist Mode on, and adding songs from the home page, an album and the player',
    title: 'Start a playlist and keep browsing',
    text: [
      'Create a playlist and turn Playlist Mode on. A green banner names the playlist on every screen, and a plus appears beside each song. Tap it and the song is saved.',
      'I kept Spotify’s own type, colors and layouts, so the mode reads as part of the app and not something added on top.',
    ],
  },
  {
    src: `${ASSETS}/existingPlaylistFlow.mp4`,
    label: 'Prototype: turning Playlist Mode on for an existing playlist, then adding songs from an album and an artist page',
    title: 'Pick up a playlist you already have',
    text: ['Turn the mode on from the playlist itself, then add to it from albums, artists and search.'],
  },
  {
    src: `${ASSETS}/multiPlaylistEdit.mp4`,
    label: 'Prototype: two playlists turned on at once, with a sheet to choose where a song is saved',
    title: 'Fill two playlists at once',
    text: ['More than one playlist can be on. The banner counts the others, and a sheet shows where each song was saved.'],
  },
  {
    src: `${ASSETS}/playlistMode.mp4`,
    label: 'Prototype: changing a playlist’s cover, name and song order on one screen',
    title: 'Edit in the same place',
    text: ['Cover, name, description and song order all change on the playlist, without a separate Edit screen.'],
  },
];

const BUILD = [
  { title: 'Figma', body: 'Where I adjusted the screens by hand.' },
  { title: 'Claude Code', body: 'Built and ran the app, and sent screens back to Figma.' },
  { title: 'Spotify’s API', body: 'Real songs, from my own account.' },
];

const NEXT_STEPS = [
  { term: 'Only 3 interviews, all with friends', body: 'Interview people I don’t know.' },
  { term: 'I counted taps, not time', body: 'Time how long 10 songs take in each flow.' },
  { term: 'I heard what people say, not what they do', body: 'Put the companion app in their hands and watch.' },
];

/* The same four taps, drawn once per song. */
function SameSteps() {
  const icons = [MoreHorizontal, ListPlus, ListMusic, Check];
  return (
    <div className="sp-songs" role="img" aria-label="Four songs, each needing the same four taps">
      {[1, 2, 3, 4].map((n) => (
        <div key={n} className="sp-songs__row">
          <span className="sp-songs__name">Song {n}</span>
          <span className="sp-songs__taps">
            {icons.map((Icon, i) => (
              <span key={i} className="sp-songs__tap">
                <Icon size={13} strokeWidth={2} aria-hidden="true" />
              </span>
            ))}
          </span>
        </div>
      ))}
    </div>
  );
}

/* Liked Songs stacking up beside a playlist that never fills. */
function LikesPile() {
  return (
    <div className="sp-pile" role="img" aria-label="A full list of Liked Songs beside a playlist with one song and four empty slots">
      <div>
        <span className="sp-pile__name">Liked Songs</span>
        {[0, 1, 2, 3, 4].map((i) => (
          <span key={i} className="sp-pile__song" />
        ))}
      </div>
      <div>
        <span className="sp-pile__name">Playlist</span>
        <span className="sp-pile__song" />
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className="sp-pile__song sp-pile__song--empty" />
        ))}
      </div>
    </div>
  );
}

export function Spotify() {
  return (
    <div className="cs-page cs-page--showcase" data-accent="spotify">
      <CaseStudyLayout>
        <CaseStudyHeader
          title="Playlist Mode: building a Spotify playlist with one tap per song"
          subtitle="Playlist Mode is a concept I designed for Spotify’s mobile app. Turn a playlist on, keep browsing, and add any song to it with one tap. It’s a personal project and isn’t affiliated with Spotify."
          meta={META}
          cover={COVERS['spotify']}
          coverAlt="Playlist Mode screens: a green banner reading Editing songs i love, and the Playlist Mode button"
        />

        {/* 00 · TL;DR: the problem in one line, then what I did. */}
        <CaseStudySection
          num="00"
          label="TL;DR"
          title="Adding a song to a Spotify playlist takes the same four taps, every time"
        >
          <div>
            <h3 className="sc-step__title">What I did</h3>
            <div className="sp-contributions">
              <ShowcaseRows glass items={CONTRIBUTIONS} />
            </div>
          </div>
        </CaseStudySection>

        {/* 01 · Problem */}
        <CaseStudySection num="01" label="Problem" title="Why building a playlist in Spotify feels like a chore">
          <ShowcaseText>
            This started with my own annoyance. Spotify gives you two ways to add songs to a
            playlist, and both got in my way.
          </ShowcaseText>
          <ShowcaseFlow
            src={`${ASSETS}/newPlaylistProblems.mp4`}
            label="Screen recording of Spotify: adding songs to a playlist one at a time through the three-dot menu"
            title="From a song"
            ratio={SCREEN}
            maxWidth={280}
          >
            Every time I wanted to save a song, I had to open the three dots, tap “Add to playlist”,
            find the playlist and tap “Done”. Four taps, then all of it again for the next song.
          </ShowcaseFlow>
          <ShowcaseFlow
            src={`${ASSETS}/quickAdd.mp4`}
            label="Screen recording of Spotify: the Add to this playlist overlay with suggested songs"
            title="From the playlist"
            ratio={SCREEN}
            maxWidth={280}
          >
            Spotify can add several songs at once, but only from an overlay inside the playlist. It’s
            quicker, but you have to stop browsing to use it.
          </ShowcaseFlow>
          <ShowcaseHeading title="Why it matters">
            The cost shows up twice: once for the listener, and once for Spotify.
          </ShowcaseHeading>
          <div className="sp-why">
            <figure className="sc-glass sp-why__tile">
              <SameSteps />
              <figcaption>
                <span>For listeners</span>The same steps again for every song.
              </figcaption>
              <Glass />
            </figure>
            <figure className="sc-glass sp-why__tile">
              <LikesPile />
              <figcaption>
                <span>For Spotify</span>Likes pile up, and playlists stay unfinished.
              </figcaption>
              <Glass />
            </figure>
          </div>
        </CaseStudySection>

        {/* 02 · Research */}
        <CaseStudySection num="02" label="Research" title="What listeners told me, and how other music apps compare">
          <ShowcaseText>
            I wanted to know if this bothered anyone else. I read Reddit threads about playlists,
            then talked to 3 friends who use Spotify to see if the same themes held up.
          </ShowcaseText>
          <ShowcaseRows items={PAIN_POINTS} />
          <ShowcaseHeading title="Spotify took the most taps of the four apps I tried">
            I added a song to a playlist in each app and counted.
          </ShowcaseHeading>
          <dl className="sp-apps">
            {APPS.map((app, i) => (
              <div key={app.name} className={i === 0 ? 'sc-glass' : undefined}>
                <dt>
                  <img src={app.icon} alt="" width={28} height={28} loading="lazy" decoding="async" />
                  {app.name}
                </dt>
                <dd>
                  {app.taps} <span>taps</span>
                </dd>
                {i === 0 && <Glass />}
              </div>
            ))}
          </dl>
          <ShowcaseGlass note="Four goals: fewer taps to save a song, stay in the listening flow, give clear and instant feedback, and keep Spotify’s minimal look.">
            How might I simplify and accelerate the process of adding a song to a playlist?
          </ShowcaseGlass>
        </CaseStudySection>

        {/* 03 · Concept */}
        <CaseStudySection num="03" label="Concept" title="How Playlist Mode cuts four taps down to one">
          <ShowcaseText>
            Today, every song is its own trip to the playlist. Playlist Mode flips that. You choose
            the playlist once and it stays on while you browse. Every song then shows a green plus
            that adds it in one tap.
          </ShowcaseText>
          <ShowcaseImage
            src={`${ASSETS}/spotifyOriginalFlow.svg`}
            alt="Flow diagram of adding a song today: find songs, tap the three dot icon, tap Add to playlist, find the playlist, tap on it, tap Done"
            size={ORIGINAL_FLOW}
            label="Today"
            caption="Four taps for every song, with a detour to find the playlist."
            pan
          />
          <ShowcaseImage
            src={`${ASSETS}/enhancedFlow.svg`}
            alt="Flow diagram with Playlist Mode: turn on Playlist Mode, find songs, tap the green add button"
            size={ENHANCED_FLOW}
            maxWidth={500}
            label="With Playlist Mode"
            caption="One tap to turn it on, then one tap per song. For 10 songs that is 40 taps today and 11 with Playlist Mode."
          />
          <p className="sc-caption sp-counted">
            Taps counted from the two flows. I haven’t measured this with people using it.
          </p>
        </CaseStudySection>

        {/* 04 · Exploration */}
        <CaseStudySection
          num="04"
          label="Exploration"
          title="How I showed the mode is on, and simplified the playlist’s buttons"
        >
          <ShowcaseText>
            A mode that stays on is risky if you forget about it, because songs could land in the
            wrong playlist. So the first question was how to show it. I sketched three options.
          </ShowcaseText>
          <ShowcaseRow columns={3} swipe>
            {ACTIVE_STATES.map((s) => (
              <ShowcaseImage key={s.label} maxWidth={260} {...s} />
            ))}
          </ShowcaseRow>
          <ShowcaseHeading title="Fewer buttons, same abilities">
            Playlist Mode could do what Edit and Add already did. I folded them in one at a time and
            weighed what each step gave up.
          </ShowcaseHeading>
          <ShowcaseRow columns={3} swipe>
            {BUTTON_ROUNDS.map((s) => (
              <ShowcaseImage key={s.label} maxWidth={260} {...s} />
            ))}
          </ShowcaseRow>
        </CaseStudySection>

        {/* 05 · Final design */}
        <CaseStudySection num="05" label="Final design" title="Playlist Mode, one flow at a time">
          {FLOWS.map((flow) => (
            <ShowcaseFlow key={flow.title} src={flow.src} label={flow.label} title={flow.title} ratio={HANDSET} framed>
              {flow.text.map((line) => (
                <ShowcaseText key={line}>{line}</ShowcaseText>
              ))}
            </ShowcaseFlow>
          ))}
        </CaseStudySection>

        {/* 06 · Companion app */}
        <CaseStudySection num="06" label="Companion app" title="The companion app I built to try it with real songs">
          <ShowcaseSplit
            even
            flip
            text={
              <>
                <ShowcaseText>
                  A Figma prototype can’t play my own library, so I built a small web app that adds
                  real songs with one tap. I haven’t tested it with other people yet.
                </ShowcaseText>
                <h3 className="sc-step__title sp-build">How I built it</h3>
                <ShowcaseNotes items={BUILD} />
              </>
            }
            media={
              <div className="sp-solo">
                <ShowcasePhone
                  src={`${ASSETS}/companionApp.mp4`}
                  label="Screen recording of the companion web app: naming a playlist, adding songs with one tap, and publishing it to Spotify"
                  ratio={WEB_APP}
                  maxWidth={280}
                />
              </div>
            }
          />
        </CaseStudySection>

        {/* 07 · Reflection */}
        <CaseStudySection num="07" label="Reflection" title="What I learned, and what I’d test next">
          <ShowcaseText>
            I went in thinking this was a tap problem. It turned out to be a context problem: the
            taps come from leaving what you’re browsing to go find a playlist. That’s also why the
            banner mattered so much. A mode has to keep saying where your songs are going.
          </ShowcaseText>
          <ShowcaseText>
            The honest limit is that 40 taps against 11 is a claim until people use it. Here’s what I
            would fix about how I got there.
          </ShowcaseText>
          <ShowcaseRows items={NEXT_STEPS} />
        </CaseStudySection>
      </CaseStudyLayout>
    </div>
  );
}

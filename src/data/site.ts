// All site content lives here. Real facts only: nothing is rendered that cannot be backed up.

export const site = {
  name: 'Muhammad Zaheeb',
  title: 'Muhammad Zaheeb | Web developer',
  description:
    'Muhammad Zaheeb, computer science student at FAST-NUCES. Web apps and websites for businesses, from $100.',
  jobTitle: 'Web developer',
  intro:
    "I'm a computer science student who builds web apps, and websites for businesses that need customers to find them.",
  degree: 'BS Computer Science',
  university: 'FAST-NUCES',
  classOf: 2028,
  whatsappNumber: '923024010502',
  whatsappDisplay: '+92 302 4010502',
  whatsappMessage: 'Hi Zaheeb, I saw your portfolio and would like to talk about a website.',
  email: 'zaheeb.qureshi@gmail.com',
  linkedin: 'https://www.linkedin.com/in/zaheeb-qureshi-22814b190/',
  github: 'https://github.com/Muhammad-Zaheeb',
};

export const stack = ['React', 'TypeScript', 'Python', 'FastAPI', 'PostgreSQL', 'C++', 'WebGL2/GLSL'];

// Web3Forms public access key. It is meant to be public and only routes enquiries to the owner's inbox.
export const web3formsKey = '54d2974d-df53-43a2-97c8-4274748feb14';
export const web3formsEndpoint = 'https://api.web3forms.com/submit';

export const budgets = ['Under $250', '$250 to $500', '$500 to $1,000', 'Over $1,000', 'Not sure yet'];

export const mailUrl = `mailto:${site.email}`;

export const nav = [
  { label: 'Work', href: '/#work' },
  { label: 'Research', href: '/#research' },
  { label: 'Prices', href: '/#prices' },
  { label: 'Contact', href: '/#contact' },
];

export interface Project {
  slug: 'event-horizon' | 'novachat' | 'campusflow' | 'gali-nau';
  title: string;
  /** One or two sentences for the case study header and social cards. */
  summary: string;
  /** What the home page says: the pitch, one supporting fact, and the label on the live link. */
  home: { text: string; fact: string; open: string };
  type: string;
  role?: string;
  stackShort: string;
  live: string;
  repos: { label: string; href: string }[];
  imageAlt: string;
  /** Shown prominently when the work is not what it might look like. */
  notice?: string;
  /** Who did what, where that needs saying. */
  credit?: string;
  hostNote?: string;
  seoDescription: string;
  problemHeading: string;
  problem: string;
  solution: string;
  stack: [string, string][];
  outcome: string;
}

const freeHostNote = 'Free hosting, so the first visit can take a minute to wake.';

export const projects: Project[] = [
  {
    slug: 'event-horizon',
    title: 'Event Horizon',
    summary: 'A real-time black hole you can fly around, rendered with general relativity in your browser.',
    home: {
      text: 'A black hole you can fly around in a browser tab. Nothing is painted on. Each pixel follows a ray of light through curved space, so the strange picture comes out of the physics.',
      fact: 'The idea and direction are mine. The code was written by Claude, as the project credits. The one on this page is a lighter version made for this site.',
      open: 'Fly the full one',
    },
    type: 'Personal project',
    role: 'Conceived and directed',
    stackShort: 'WebGL2, GLSL, JavaScript',
    live: 'https://muhammad-zaheeb.github.io/event-horizon/',
    repos: [{ label: 'Source on GitHub', href: 'https://github.com/Muhammad-Zaheeb/event-horizon' }],
    imageAlt: 'Event Horizon render of a black hole, its shadow ringed by light and its disk bent over and under it',
    credit:
      'Idea and direction: Muhammad Zaheeb. The code was written by Claude, Anthropic’s AI model, as the project’s README credits.',
    seoDescription:
      'Case study: Event Horizon, a real-time WebGL2 renderer of a Schwarzschild black hole, conceived and directed by Muhammad Zaheeb.',
    problemHeading: 'Aim',
    problem:
      'A black hole you can fly around in a browser tab, where the strange picture comes out of the physics and nothing is painted on to look right.',
    solution:
      'Every pixel traces a ray of light backwards through the curved spacetime of a Schwarzschild black hole, live on the GPU with WebGL2. Gravitational lensing, the photon ring, Doppler beaming and gravitational redshift all come out of that calculation. A one-minute guided tour switches light bending and Doppler beaming off and on, so you can see what each one does.',
    stack: [
      ['Rendering', 'WebGL2 and GLSL, with Schwarzschild light paths integrated for every pixel'],
      ['Disk', 'A Shakura–Sunyaev temperature profile, differential rotation and animated turbulence'],
      ['Colour', 'Planck spectrum and CIE 1931 colour matching, shifted by the relativistic factor'],
      ['Pipeline', 'HDR bloom, ACES tone mapping and dithering'],
      ['Speed', 'Dynamic resolution to stay smooth on laptops'],
      ['Delivery', 'One self-contained index.html: no dependencies and no build step'],
    ],
    outcome:
      'A live demo anyone can open and fly around, with the source public under the MIT licence. It needs a browser with WebGL2.',
  },
  {
    slug: 'novachat',
    title: 'NovaChat',
    summary: 'A real-time chat app with friend requests, group chats, photos, files and voice messages.',
    home: {
      text: 'Real-time chat. Messages, typing and read receipts arrive as they happen, and only people you accept can write to you.',
      fact: '94 backend tests run on every change. React, TypeScript, FastAPI, PostgreSQL and WebSockets.',
      open: 'Open NovaChat',
    },
    type: 'Personal project',
    stackShort: 'React, TypeScript, Python, FastAPI, PostgreSQL, WebSockets',
    live: 'https://novachat-v022.onrender.com',
    repos: [{ label: 'Source on GitHub', href: 'https://github.com/Muhammad-Zaheeb/NovaChat' }],
    imageAlt: 'NovaChat sign-in screen: Conversations with the people you choose',
    hostNote: freeHostNote,
    seoDescription:
      'Case study: NovaChat, a real-time chat app built with React, TypeScript, FastAPI, PostgreSQL and WebSockets.',
    problemHeading: 'Problem',
    problem:
      'I wanted to build a full chat product end to end: messages that arrive instantly, and accounts that are safe to use. That means real-time delivery, sign-in, and rules about who can message whom.',
    solution:
      'A React and TypeScript front end talks to a FastAPI back end over REST and WebSockets. Friend requests control who can start a chat or join a group. Accounts use email verification, rate-limited sign-in and cookie-based sessions. Chats support photos, files and voice messages.',
    stack: [
      ['Front end', 'React, TypeScript, Vite, Tailwind CSS'],
      ['Back end', 'Python, FastAPI, SQLAlchemy (async), Alembic, PostgreSQL'],
      ['Real-time', 'WebSockets'],
      ['Quality', 'pytest, oxlint, GitHub Actions CI'],
      ['Hosting', 'Docker on Render, Neon Postgres, all on free tiers'],
    ],
    outcome:
      'A working app that anyone can open and try. It has 94 automated backend tests that run in CI, and it is deployed on free hosting.',
  },
  {
    slug: 'campusflow',
    title: 'CampusFlow',
    summary: 'A task manager for students that shows what is due today, what is overdue and what is done.',
    home: {
      text: 'A task manager for students. It answers three questions: what is due today, what is late, and what is done.',
      fact: '30 backend tests. A React front end and a separate FastAPI service, deployed on their own.',
      open: 'Open CampusFlow',
    },
    type: 'Personal project',
    stackShort: 'React, TypeScript, Python, FastAPI, PostgreSQL',
    live: 'https://campusflow-frontend-blond.vercel.app',
    repos: [
      { label: 'Front end on GitHub', href: 'https://github.com/Muhammad-Zaheeb/campusflow-frontend' },
      { label: 'Back end on GitHub', href: 'https://github.com/Muhammad-Zaheeb/campusflow' },
      { label: 'API docs', href: 'https://campusflow-uoi7.onrender.com/docs' },
    ],
    imageAlt: 'CampusFlow log-in screen: Your assignments and deadlines are waiting',
    hostNote: freeHostNote,
    seoDescription:
      'Case study: CampusFlow, a student task manager with a React front end on Vercel and a FastAPI back end on Render.',
    problemHeading: 'Problem',
    problem:
      'Students juggle assignments, quizzes and projects with different deadlines. I wanted a simple tool that shows what is due today, what is overdue and what is done.',
    solution:
      "A React front end with a dashboard, search, filters and sorting by due date or priority. A separate FastAPI back end handles accounts with JWT sign-in and keeps each user's tasks private to them.",
    stack: [
      ['Front end', 'React, TypeScript, Vite, Tailwind CSS'],
      ['Back end', 'Python, FastAPI, SQLAlchemy, Pydantic'],
      ['Database', 'PostgreSQL on Neon'],
      ['Quality', '30 backend tests with pytest, CI on both repos'],
      ['Hosting', 'Vercel (front end), Render (back end)'],
    ],
    outcome:
      'Two separately deployed apps that work together, with interactive API docs and 30 automated backend tests.',
  },
  {
    slug: 'gali-nau',
    title: 'Gali Nau',
    summary:
      'A loud, playful sample website for a fictional cafe: an illustrated street you can poke, a menu you build an order from, a chai you mix yourself, and the order sent on WhatsApp.',
    home: {
      text: "What a cafe's website could be. Pick from the menu, mix your own chai, and the tray writes the WhatsApp order for you.",
      fact: "A concept for a cafe that doesn't exist, not a client job. Every drawing is original.",
      open: 'Visit the cafe',
    },
    type: 'Concept demo, fictional cafe',
    stackShort: 'Astro, Tailwind CSS, TypeScript, original SVG',
    live: 'https://gali-nau.vercel.app',
    repos: [{ label: 'Source on GitHub', href: 'https://github.com/Muhammad-Zaheeb/cafe-demo' }],
    imageAlt:
      'Gali Nau concept demo home page: the headline "Chai, coffee & breakfast on Lane Nine" beside an illustrated street at night, with the cafe between a pharmacy and a mechanic, string lights, a kite and a green door',
    notice: 'Concept demo of a fictional cafe. Not a client project.',
    seoDescription:
      'Concept demo: Gali Nau, an interactive sample website for a fictional neighbourhood cafe, with an order tray that sends on WhatsApp. Built with Astro and Tailwind CSS. Not a client project.',
    problemHeading: 'Problem',
    problem:
      'Most small cafes need the same few things online: a menu people can read on a phone, opening hours that are right today, a way to find the place and a quick way to order. I wanted to show what that can look like when it has some personality, so a cafe owner can judge it before talking to me.',
    solution:
      'A single page for an invented cafe, drawn to be played with. The hero is an illustrated street whose layers shift with the mouse, phone tilt and scroll; after 6 pm it turns to evening, and the sun, cat, chai and door respond to a tap. The menu has category tabs and an order tray that totals the order and writes a WhatsApp message from it. A "mix your own chai" lab names and prices each cup, and a scroll story walks past eight shops to the door. A hanging sign flips between open and closed using the opening hours, including a prayer break on Friday. Directions open in the visitor\'s own maps app. The menu, hours, address and colours each live in one file.',
    stack: [
      ['Framework', 'Astro (static output), TypeScript'],
      ['Styling', 'Tailwind CSS, self-hosted open-licence fonts (Shrikhand and Bricolage Grotesque)'],
      ['Script', 'No framework runtime and no animation library; about 21 KB of script, loaded section by section. The page works without it.'],
      ['Look', 'All illustration, including sixteen food drawings, is original inline SVG; no photos or logos'],
      ['Accessibility', 'Keyboard-usable tabs, buttons and tray dialog, and a still version of every animation for reduced motion'],
      ['Sharing', 'Social preview image drawn at build time'],
    ],
    outcome:
      'A demo, not a client result. It shows an interactive menu, order tray, chai lab and story section built without a framework runtime or animation library. The whole thing is a fictional business: the name, menu, prices and address are all made up, and the page says so. It is kept out of search results on purpose.',
  },
];

/** What to look for in the Event Horizon render. */
export const plateNotes = [
  'Photon ring: light that has circled the hole before reaching you',
  'The far side of the disk, bent up and over the shadow by gravity',
  'Every pixel traced through curved spacetime, each frame',
];

export const editor = {
  title: 'A text editor, from the inside',
  text: 'A terminal text editor in C++, where every letter is a node holding on to its neighbours. Type here to see how it stores a line.',
  source: 'https://github.com/Muhammad-Zaheeb/linked-list-text-editor',
  sample: 'hold on',
};

export const research = {
  /** Every student is one point in orbit around the black hole. */
  students: 107,
  answers: [
    { percent: 49, text: 'trusted the code a lot or completely' },
    { percent: 44, text: 'often or always read it before using it' },
    { percent: 76, text: 'changed little or nothing in the last code they used' },
  ],
  // Summary only, until the paper itself can be shared.
  finding: 'We found no relationship between how much they trusted it and how carefully they checked it.',
  sample: 'The survey used a convenience sample of students in Pakistan.',
  coauthors: [
    'Muqeet Mehmood',
    'Syed Muhammad Hussain Hammad',
    'Arham Ali',
    'Muhammad Hammad Kashif',
    'Najmul Hassan',
  ],
};

export const about = {
  text: 'Most days that means React and TypeScript in front, Python, FastAPI and PostgreSQL behind, and C++ for data structures.',
  roles: [
    ['IEEE Society and AWS Society', 'Member since October 2024'],
    ['NUTEC 2024', 'Decoration and security teams'],
    ['Al-Khidmat', 'Flood relief volunteer'],
  ],
};

export const services = [
  {
    title: 'Business website',
    price: 100,
    time: '1 to 2 weeks',
    summary: 'Up to five pages, built for phones first, with WhatsApp on every page',
  },
  {
    title: 'Menu or booking site',
    price: 150,
    time: 'About 2 weeks',
    summary: 'For cafes, clinics and shops that list prices or take appointments',
    /** Selected until the visitor picks another. */
    featured: true,
  },
  {
    title: 'Custom web app',
    price: 350,
    time: '3 to 6 weeks',
    summary: 'Logins, dashboards, bookings and admin tools',
  },
];

// Real policies only, confirmed by the owner.
export const terms = [
  { title: 'You own it', text: 'The site, code, content and domain are yours after the last payment.' },
  { title: 'Half first, half at launch', text: 'You see a live preview every week in between.' },
  { title: 'Two rounds of changes', text: 'Included in the price.' },
  { title: '30 days of free fixes', text: 'If something breaks after launch, I repair it.' },
];

export const extraCosts = 'Hosting and the domain are separate. You pay for them in your own name, and I set them up.';

/** The message the visitor sends, built around the package they chose. */
export const draft = { before: 'Hi Zaheeb, I need a ', after: '. Can we talk about it?' };
export const whatsappLink = (message: string) => `https://wa.me/${site.whatsappNumber}?text=${encodeURIComponent(message)}`;
export const whatsappUrl = whatsappLink(site.whatsappMessage);

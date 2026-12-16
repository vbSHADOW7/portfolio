// All site copy lives here. Every claim is taken from Vishnu's verified CV, LinkedIn
// and project repos — keep it that way when editing.

export const site = {
  name: "Vishnu Bharadwaj",
  fullName: "Vishnu Bharadwaj Manjunatha",
  role: "Software and ML engineer",
  url: "https://vishnubharadwaj.vercel.app",
  email: "vishnubharadwaj30@gmail.com",
  linkedin: "https://www.linkedin.com/in/vishnubharadwaj30/",
  github: "https://github.com/vbSHADOW7",
  location: "Cork, Ireland",
  intro:
    "I turn machine-learning models into software people use, from plant-disease classifiers in an app on Google Play to live vehicle tracking.",
  status:
    "MSc Computing Science at University College Cork. Looking for graduate software and AI/data roles in Ireland from September 2027.",
};

export type Fact = { value: string; label: string };
export type Link = { label: string; href: string };
export type Section = { heading: string; body?: string[]; points?: string[] };

export type CaseStudy = {
  slug: string;
  title: string;
  context: string; // where it happened
  summary: string; // one line
  role: string;
  team: string;
  timeline: string;
  stack: string[];
  facts: Fact[];
  links: Link[];
  /** Project diagram/visual. Omit for a project that has none yet. */
  visual?: "ensemble" | "motion" | "architecture" | "selkie";
  /** Accent colour for this project (moon atmosphere, row tint, small accents). */
  accent: Accent;
  /** Procedural world style for this project's moon in the hero. */
  world: World;
  sections: Section[];
};

export type Accent = "verdant" | "gold" | "aurora" | "telem" | "lavender" | "ember";
export type World = "verdant" | "desert" | "ice" | "ocean" | "lava" | "rocky";

export const caseStudies: CaseStudy[] = [
  {
    slug: "leafaid",
    title: "LeafAid",
    context: "Irisidea internship, live on Google Play",
    summary:
      "I trained the plant-disease models behind LeafAid, a plant-health app on Google Play, and built three of its features.",
    role: "AI/ML intern: model training, data features and app screens",
    team: "Worked with a teammate on the app's feature work",
    timeline: "Nov 2025 – Aug 2026",
    stack: ["Python", "MobileNet", "EfficientNet", "ConvNeXt-Tiny", "Flutter", "Firebase"],
    facts: [
      { value: "84", label: "disease classes" },
      { value: "80–83%", label: "test accuracy" },
      { value: "+7–10", label: "points over the best single model" },
    ],
    links: [
      {
        label: "LeafAid AI on Google Play",
        href: "https://play.google.com/store/apps/details?id=com.irisidea.leafaid",
      },
    ],
    visual: "ensemble",
    accent: "verdant",
    world: "verdant",
    sections: [
      {
        heading: "The problem",
        body: [
          "LeafAid lets people photograph a plant and find out what is wrong with it. The disease classifier is the heart of the app, so it has to recognise a wide range of diseases across many plant species.",
        ],
      },
      {
        heading: "What I built",
        points: [
          "Expanded the plant-disease dataset from 14 to 22 species (84 disease classes).",
          "Retrained three CNN architectures (MobileNet, EfficientNet and ConvNeXt-Tiny), compared them, and ensembled their predictions.",
          "The ensemble reached 80–83% test accuracy, 7–10 points above the best single model.",
          "Built the disease-prediction screens, and the weather and soil feature extraction that feeds the app's risk scoring.",
          "Integrated the weather-stress, crop-recommendation and image-sanitiser features.",
        ],
      },
      {
        heading: "The hard parts",
        points: [
          "A failing app bundle build blocked the release. I tracked down and fixed the error, then shipped release 1.4.9 to Google Play.",
          "Disease prediction runs on a config-driven rules engine built by my teammate, with Gemini only explaining the results. My side was the data extraction and the screens that feed and present it.",
        ],
      },
      {
        heading: "Result",
        body: [
          "The ensemble and three new features shipped to users in the live app, which is listed on Google Play as LeafAid AI by Irisidea.",
        ],
      },
    ],
  },
  {
    slug: "motion-prediction",
    title: "Motion prediction",
    context: "Irisidea internship, real-time vehicle tracking",
    summary:
      "A predict-and-correct engine that turns GPS updates arriving every 10–15 seconds into smooth, route-following movement on a live map.",
    role: "Wrote most of the Python motion-prediction service",
    team: "Internship team; a colleague later extended it",
    timeline: "Feb – Jul 2026",
    stack: ["Python", "Redis pub/sub", "Flask", "Leaflet.js"],
    facts: [
      { value: "10–15 s", label: "between GPS updates" },
      { value: "1 s", label: "predicted position updates" },
    ],
    links: [
      {
        label: "Code on GitHub",
        href: "https://github.com/vbSHADOW7/vehicle_tracking_prediction_layer",
      },
    ],
    visual: "motion",
    accent: "gold",
    world: "desert",
    sections: [
      {
        heading: "The problem",
        body: [
          "Live tracking GPS arrives every 10–15 seconds, and less often in tunnels or weak signal. Plotted directly, vehicles teleport across the map between updates and freeze when the signal drops.",
        ],
      },
      {
        heading: "What I built",
        points: [
          "A Kalman-style predict-and-correct engine. Between fixes it moves the vehicle along its route with physics-based dead reckoning; each new fix corrects the position.",
          "A confidence score that decays with the age of the last fix, so the engine slows the vehicle down when it is no longer sure where it is.",
          "Off-route detection, automatic reversing and slowing at stops.",
          "A Redis pub/sub service that reads raw GPS and publishes a predicted position every second, with one process per vehicle to avoid Python's GIL contention.",
          "A Flask and Leaflet.js simulator to replay routes and watch the engine's behaviour.",
        ],
      },
      {
        heading: "The hard parts",
        points: [
          "Noisy fixes could make a vehicle look like it had turned around. I detect a reversal from the raw GPS direction vectors and only accept it after two consecutive packets agree.",
          "Route waypoints had to be sequenced correctly; an erroneous detour loop in the route data had to be removed before predictions stayed on the road.",
        ],
      },
      {
        heading: "Result",
        body: [
          "Markers glide along the route instead of jumping, and keep moving sensibly through short signal gaps. The engine follows the Kalman predict-then-update idea without the full covariance maths; a colleague later extended it with a formal Kalman filter.",
        ],
      },
    ],
  },
  {
    slug: "syncspace",
    title: "SyncSpace",
    context: "UCC team project, Complex Systems Development",
    summary:
      "A roommate-matching web app built by a team of six. I built most of the Spring Boot backend.",
    role: "Backend developer",
    team: "Team of 6 (4Sight)",
    timeline: "Nov 2026 – present",
    stack: ["Java", "Spring Boot", "Supabase", "PostgreSQL", "REST APIs"],
    facts: [
      { value: "6", label: "people on the team" },
      { value: "Java", label: "backend, as the module requires" },
    ],
    links: [{ label: "Code on GitHub", href: "https://github.com/Vardhan02/SyncSpace" }],
    visual: "architecture",
    accent: "aurora",
    world: "ice",
    sections: [
      {
        heading: "The problem",
        body: [
          "Finding a room is also finding people to live with. SyncSpace matches tenants by personality, and lets landlords list houses and review applications.",
        ],
      },
      {
        heading: "What I built",
        points: [
          "Supabase authentication and photo storage.",
          "Tenant onboarding, the roommate swipe deck, likes and matches.",
          "House sharing and applications, including landlords seeing confirmed and ignored applications, and tenants seeing their result and the landlord's contact.",
          "Ranking through the team's matching service.",
          "Background checks on listing photos through the team's vision-model service.",
        ],
      },
      {
        heading: "The hard parts",
        points: [
          "Photo checks take time, so listings can't wait on them. I moved the backend to the vision service's submit-and-poll API, so a listing is saved straight away and its check result arrives later.",
        ],
      },
      {
        heading: "Result",
        body: [
          "The backend supports the full tenant and landlord flow, from sign-up to matching to confirmed applications. The project is ongoing.",
        ],
      },
    ],
  },
  {
    slug: "selkie",
    title: "Selkie",
    context: "UCC solo project, Mobile Applications Design",
    summary:
      "Everything a Cork sea swimmer checks before a swim, in one Android app: sea temperature, waves, tides and water quality for 12 spots.",
    role: "Solo: design and development",
    team: "Solo",
    timeline: "Dec 2026",
    stack: ["Kotlin", "Android", "Room", "Retrofit", "Jetpack Navigation"],
    facts: [
      { value: "12", label: "swim spots around Cork" },
      { value: "3", label: "live data sources" },
    ],
    links: [{ label: "Code on GitHub", href: "https://github.com/vbSHADOW7/Selkie" }],
    visual: "selkie",
    accent: "telem",
    world: "ocean",
    sections: [
      {
        heading: "The problem",
        body: [
          "Before each swim, Cork's year-round sea swimmers check several separate websites for tide times, water temperature, waves and bathing-water quality. None of them describe the swim spot itself: access, parking, facilities, or which tide suits it.",
        ],
      },
      {
        heading: "What I built",
        points: [
          "A catalogue of 12 swim spots in four areas, with favourites and filters.",
          "A conditions screen combining sea temperature and waves (Open-Meteo Marine), the next tides (Marine Institute) and the EPA bathing-water rating.",
          "A personal swim log stored on the phone with Room, with swipe-to-delete and undo.",
          "A single-activity app using the Jetpack Navigation component, with unit and accessibility tests.",
        ],
      },
      {
        heading: "The hard parts",
        points: [
          "Three independent APIs load in parallel, and each one can fail on its own without breaking the screen.",
          "The last conditions for each spot are cached, so the app still shows them offline, marked with the time they were fetched.",
          "It presents public information only, so a disclaimer appears under every set of conditions: it is not safety advice.",
        ],
      },
      {
        heading: "Result",
        body: [
          "One app that brings together what swimmers used to check across several websites, with a screen for each swim spot.",
        ],
      },
    ],
  },
];

export type MiniProject = {
  title: string;
  context: string;
  summary: string;
  stack: string[];
  links: Link[];
  image?: string;
};

export const moreProjects: MiniProject[] = [
  {
    title: "Trueline",
    context: "Corkathon 2026, team of 3, built in 12 hours",
    summary:
      "A daily finance brief for small businesses that links every figure back to its source file and row. I fixed bugs from a full code review, sped up the slow paths, hardened security and deployed it on Vercel with Postgres.",
    stack: ["Node.js", "PostgreSQL", "Vercel"],
    links: [
      { label: "Live site", href: "https://trueline-one.vercel.app/" },
      { label: "Code", href: "https://github.com/Vardhan02/Trueline" },
    ],
    image: "/img/trueline/overview.jpg",
  },
  {
    title: "BLAST: AI blind assist",
    context: "Bachelor's major project, team of 4, Best Project award",
    summary:
      "A voice assistant for visually impaired people. YOLOv8 and MiDaS depth turn camera frames into spoken distances like “chair, 2 metres, centre-left”, Gemini answers scene and text questions, and the Gemini Live API gives walking directions.",
    stack: ["Python", "YOLOv8", "MiDaS", "Gemini", "React"],
    links: [],
  },
  {
    title: "Personal helper agent",
    context: "Personal project",
    summary:
      "A modular Google ADK assistant with custom function-calling tools, Google Search and per-agent model settings in a YAML config.",
    stack: ["Python", "Google ADK", "Gemini"],
    links: [{ label: "Code", href: "https://github.com/vbSHADOW7/Personal-helper-agent" }],
  },
  {
    title: "Multilingual voice chatbot",
    context: "Personal project",
    summary:
      "An Android chatbot you can talk to in English, Hindi or Telugu, with offline Vosk speech recognition, Gemini replies and spoken answers.",
    stack: ["Kotlin", "Vosk", "Flask", "Gemini"],
    links: [
      {
        label: "Code",
        href: "https://github.com/vbSHADOW7/Multilingual_chatbot_app_with_voice_assist",
      },
    ],
  },
  {
    title: "Drowsiness alarm",
    context: "Personal project",
    summary:
      "A real-time alarm that tracks eye landmarks with MediaPipe and sounds when the eye aspect ratio stays low for two seconds.",
    stack: ["Python", "OpenCV", "MediaPipe"],
    links: [{ label: "Code", href: "https://github.com/vbSHADOW7/Drowsiness_detection" }],
  },
];

export const experience = {
  role: "AI/ML Intern",
  company: "Irisidea Techsolutions",
  place: "Bengaluru, India",
  dates: "Nov 2025 – Aug 2026",
  groups: [
    {
      title: "LeafAid",
      points: [
        "Trained and ensembled MobileNet, EfficientNet and ConvNeXt-Tiny on an 84-class plant-disease dataset: 80–83% test accuracy, 7–10 points above the best single model.",
        "Built the disease-prediction screens and data features, and shipped release 1.4.9 to Google Play.",
      ],
    },
    {
      title: "Vehicle tracking",
      points: [
        "Wrote most of the Python motion-prediction service: a Kalman-style predict-and-correct engine publishing smooth positions every second over Redis pub/sub.",
      ],
    },
    {
      title: "AI agents",
      points: [
        "Built a personal-assistant agent with Google ADK and Gemini, with custom function-calling tools and Google Search.",
      ],
    },
  ],
};

export const education = [
  {
    when: "Sep 2026 – Sep 2027",
    what: "MSc Computing Science",
    where: "University College Cork, Ireland",
    note: "Modules include Complex Systems Development, Mobile Applications Design, Optimisation, Information Retrieval, and AI and Security.",
  },
  {
    when: "Aug 2022 – Jun 2026",
    what: "B.E. Computer Science and Engineering (AI and ML)",
    where: "JSS Academy of Technical Education, Bengaluru",
    note: "CGPA 8.5/10, First Class with Distinction.",
  },
];

export const awards = [
  {
    when: "Dec 2025",
    what: "Best Project",
    where: "JSS Open Day Project Exhibition, 2022–2026 batch",
    note: "For BLAST, our AI blind assist.",
  },
  {
    when: "Aug 2025",
    what: "2nd place, Cost Event",
    where: "SUPRA SAEINDIA Student Formula 2025",
    note: "As Powertrain Head for Tachyon Motorsports.",
  },
];

export const about = {
  paragraphs: [
    "I'm Vishnu, a Software and ML engineer doing an MSc in Computing Science at University College Cork. Most of my work sits where machine learning meets shipped software: a classifier inside an app on Google Play, a prediction engine behind a live map, a backend that a whole team builds on.",
    "I care about the details that decide whether something works for real users, like a release that won't build, a GPS signal that drops in a tunnel, or an API that fails while the rest of the screen keeps working.",
  ],
  offscreen: [
    "Building a model rocket with UCC's Space Exploration and Rocketry Society",
    "Member of the UCC Canoe Club; scuba diving",
    "Led the powertrain for my college's SUPRA SAE India 2025 car",
    "Speaks English, Hindi, Telugu and Kannada",
  ],
};

// Portfolio content. One entry per station in the world.
// Facts come from Manujan's one-pagers, resume and project docs (see ../../PROJECTS.md).
// Fields marked "confirm" in REVIEW.md need Manujan to check before launch.

export type StationShape =
  | "torii"
  | "arch"
  | "loop"
  | "warli"
  | "mountain"
  | "ship"
  | "dome"
  | "vault";

export type Media =
  | { kind: "video"; src: string; poster: string; alt: string; portrait?: boolean }
  | { kind: "image"; src: string; alt: string; wide?: boolean };

export type Project = {
  slug: string;
  title: string;
  kind: string; // one-line genre, user-facing
  year: string;
  engine: string;
  platform: string;
  role: string;
  team?: string;
  highlight: { value: string; label: string }; // the one number worth remembering, shown in the case hero
  tags: string[]; // discipline tags used by the filter on /projects
  summary: string;
  mechanic: { name: string; text: string };
  sections: { heading: string; body: string[] }[];
  media: Media[];
  links?: { label: string; href: string }[];
  youtube?: string; // video id of the full-length video, embedded on the case page
  note?: string;
  color: string; // station accent
  shape: StationShape;
};

const m = (slug: string, file: string) => `/media/${slug}/${file}`;

export const projects: Project[] = [
  {
    slug: "torii-clash",
    title: "Torii Clash",
    highlight: { value: "20 s", label: "To learn, from the crowd" },
    kind: "Body-tracked fighting game for a live stage",
    year: "2026",
    engine: "Unity 6.6 (URP)",
    platform: "Windows, stage screen + webcam",
    role: "Game design, Unity development, 3D and UI",
    tags: ["Game design", "Interaction", "Unity"],
    summary:
      "Two volunteers walk out of the crowd, step onto floor marks and fight with their own bodies. A webcam reads punches, blocks and footwork, and two fighters duel on a 3D stage built to be read from 20 metres away.",
    mechanic: {
      name: "Your body is the controller",
      text: "Wrist speed and elbow angle become a punch. Both wrists at the face held for 0.2 s becomes a block. Every motion is scaled by shoulder width, so tall and short players play the same game.",
    },
    sections: [
      {
        heading: "Design pillars",
        body: [
          "A volunteer learns it in 20 seconds. The audience reads it from 20 metres. It never dies on stage: there is always a keyboard override and an AI fighter ready to take over.",
          "Gestures start the animation at once, with short anticipation frames, to hide tracking latency. Hits land with knockback, hit-stop and a small camera shake.",
        ],
      },
      {
        heading: "How it works",
        body: [
          "YOLOv8-pose runs inside Unity's Inference Engine and tracks up to two people. A One Euro filter and confidence gating turn raw joints into clean gesture events.",
          "Inputs share one interface, so a fighter can be driven by camera, keyboard, a recorded pose file or AI. Recording real punches once and replaying them let thresholds be tuned all week without anyone in front of the camera.",
        ],
      },
      {
        heading: "Show flow",
        body: [
          "Attract mode shadow-boxes on screen. Two players raise both hands to ready up, get a short punch-and-block tutorial, fight, and the winner gets a slow-motion finish before the game resets itself.",
        ],
      },
    ],
    media: [
      { kind: "video", src: m("torii", "loop-a.mp4"), poster: m("torii", "loop-a.webp"), alt: "Torii Clash intro sequence" },
      { kind: "image", src: m("torii", "hero.webp"), alt: "Champion select screen with the Samurai and the Boxer", wide: true },
      { kind: "image", src: m("torii", "scr-FightHUD.webp"), alt: "Fight HUD with health bars" },
      { kind: "image", src: m("torii", "scr-KO.webp"), alt: "Knockout screen" },
      { kind: "image", src: m("torii", "arena.webp"), alt: "Sumo dohyo arena concept" },
      { kind: "image", src: m("torii", "chibi.webp"), alt: "Fighter character lineup" },
    ],
    color: "#FF4D5E",
    shape: "torii",
  },
  {
    slug: "sunken-refuge",
    title: "Whispers of the Sunken Refuge",
    highlight: { value: "4", label: "Puzzle chambers, almost no text" },
    kind: "VR puzzle escape room",
    year: "2026",
    engine: "Unity (C#)",
    platform: "Room-scale VR",
    role: "Level design, puzzle design, environment art, development",
    tags: ["Game design", "XR", "Environment art", "Unity"],
    summary:
      "A flooded dungeon where time has stopped. Players read the space, light the jars in the right order, drain the courtyard and cross the water past its guardians to escape by boat.",
    mechanic: {
      name: "Observe, solve, unlock",
      text: "Every chamber teaches one verb with your hands: grab, toggle or rotate. Light, sound and water level tell you when you are right, so there is almost no text on screen.",
    },
    sections: [
      {
        heading: "Four chambers",
        body: [
          "The jar hall: touch the mystical jars in sequence to light the path. The courtyard: activate stone platforms while managing the water level. The drainage room: turn wheels to redirect the flow and reveal the hidden exit. The final passage: read the creatures' behaviour to cross safely.",
        ],
      },
      {
        heading: "Sound as guidance",
        body: [
          "Dripping water and echoing corridors set the mood. Chimes confirm a solved puzzle, torches crackle in spatial audio, and heavy stone doors mark progress.",
        ],
      },
    ],
    media: [
      { kind: "video", src: m("sunken", "loop-a.mp4"), poster: m("sunken", "loop-a.webp"), alt: "Gameplay in the dungeon" },
      { kind: "video", src: m("sunken", "loop-b.mp4"), poster: m("sunken", "loop-b.webp"), alt: "Puzzle solving in the courtyard" },
      { kind: "image", src: m("sunken", "hero.webp"), alt: "Key art: frog explorer in the flooded hall", wide: true },
    ],
    links: [
      { label: "Case study on Behance", href: "https://www.behance.net/gallery/248513603/Game-Design-Escape-Room-Experiment" },
      { label: "Gameplay on YouTube", href: "https://www.youtube.com/watch?v=aoa5cU3SaiI" },
    ],
    youtube: "aoa5cU3SaiI",
    note: "The key art is generated concept art. The videos are in-engine.",
    color: "#4FD1C5",
    shape: "arch",
  },
  {
    slug: "tiny-tracks",
    title: "Tiny Tracks AR",
    highlight: { value: "90 s", label: "One break, one race" },
    kind: "AR toy-car racer for 90-second breaks",
    year: "2026",
    engine: "Unity, AR Foundation",
    platform: "Android",
    role: "UX research, game design, AR development",
    tags: ["Game design", "XR", "UX research", "Unity"],
    summary:
      "Short phone breaks often end up more stressful than the work. Tiny Tracks turns any table into a toy-car track, so a break feels like playing with die-cast cars again: swipe, drift and put the phone down.",
    mechanic: {
      name: "One swipe, no menus",
      text: "Interface clutter is cut to the minimum. Swipe controls and comic-style hit feedback replace tutorials, so the first race starts within seconds of opening the app.",
    },
    sections: [
      {
        heading: "Research first",
        body: [
          "A player survey shaped the scope: short sessions, low learning curve, instant reward. The build was kept light so it starts fast on mid-range phones.",
        ],
      },
      {
        heading: "Shown in public",
        body: [
          "The app was demoed at the IMD design show, where visitors raced on tablets placed on a table.",
        ],
      },
    ],
    media: [
      { kind: "video", src: m("tinytracks", "loop-a.mp4"), poster: m("tinytracks", "loop-a.webp"), alt: "AR race on a table" },
      { kind: "video", src: m("tinytracks", "loop-b.mp4"), poster: m("tinytracks", "loop-b.webp"), alt: "Drifting through a loop" },
      { kind: "image", src: m("tinytracks", "hero.webp"), alt: "Tiny Tracks key art", wide: true },
      { kind: "image", src: m("tinytracks", "tinytracks.webp"), alt: "Car select screen" },
    ],
    note: "Academic concept. Hot Wheels is a Mattel trademark, used here for a student project only.",
    color: "#FF8A3D",
    shape: "loop",
  },
  {
    slug: "warli-seasons",
    title: "Warli Seasons",
    highlight: { value: "86%", label: "Drawings recognised, offline" },
    kind: "AR painting game about the Warli farming year",
    year: "2026",
    engine: "Unity 6, ARCore",
    platform: "Android",
    role: "Game design, systems, procedural art",
    tags: ["Game design", "XR", "Culture", "Unity"],
    summary:
      "Pick a season, place an unfinished Warli painting on a floor or wall, and complete it with your finger. The game recognises what you draw and explains how it belongs to that season. Then your drawing joins the painting and starts to dance.",
    mechanic: {
      name: "There are no wrong drawings",
      text: "A stroke recogniser reads people, trees, suns, birds and crops at about 86% accuracy, fully offline. A shape it does not know becomes your own symbol, and you name it.",
    },
    sections: [
      {
        heading: "Three seasons",
        body: [
          "Unhala (summer work), Pavsala (first rains) and Hivala (harvest dance). Each season has gaps to draw in and points to connect, such as a path from the tree to the hut.",
        ],
      },
      {
        heading: "Built from code",
        body: [
          "Every painting, icon and sound is generated from JSON content. There are no image or model files, so new paintings can be written without touching the engine. An elder's quiz with picture answers checks what you learned and brings wrong answers back later.",
        ],
      },
    ],
    media: [
      { kind: "image", src: m("warli", "all_three.webp"), alt: "The three seasonal paintings", wide: true },
      { kind: "image", src: m("warli", "hivala_harvest_dance.webp"), alt: "Hivala harvest dance painting" },
      { kind: "image", src: m("warli", "pavsala_first_rains.webp"), alt: "Pavsala first rains painting" },
      { kind: "image", src: m("warli", "glyph_sheet.webp"), alt: "Warli glyph sheet" },
    ],
    note: "Prototype. Paintings are generated placeholders in Warli style, to be replaced with work by Warli artists.",
    color: "#E8D9B5",
    shape: "warli",
  },
  {
    slug: "samudra-manthan",
    title: "Samudra Manthan VR",
    highlight: { value: "1", label: "Gesture carries the story" },
    kind: "6DoF VR mythology experience",
    year: "2026",
    engine: "Unreal Engine 5.7",
    platform: "Meta Quest 2 and 3, standalone",
    role: "Experience design, environments, interaction, optimisation",
    tags: ["XR", "Narrative", "Environment art", "Unreal"],
    summary:
      "The churning of the ocean of milk, told as a short ritual you take part in. You grab the serpent rope and pull, and the cosmos answers.",
    mechanic: {
      name: "One gesture: grab and pull",
      text: "The whole experience rests on one embodied action. Between pulls, still cinematic tableaus carry the story, with 2.5D volumetric layers that give depth without the cost of full scenes.",
    },
    sections: [
      {
        heading: "Built for standalone VR",
        body: [
          "Real-time lighting, materials and spatial composition recreate the myth's scale. Assets and performance were tuned for the Quest's mobile chip to hold a stable frame rate.",
        ],
      },
      {
        heading: "Why this myth",
        body: [
          "My background is in history. Samudra Manthan is a story about effort shared between opposing sides, and VR lets you feel that effort in your arms instead of reading about it.",
        ],
      },
    ],
    media: [
      { kind: "video", src: m("samudra", "loop-b.mp4"), poster: m("samudra", "loop-b.webp"), alt: "The ocean of milk, in headset" },
      { kind: "video", src: m("samudra", "loop-a.mp4"), poster: m("samudra", "loop-a.webp"), alt: "In-world menu explaining the churning" },
      { kind: "image", src: m("samudra", "hero.webp"), alt: "Shiva rising over the devas and asuras", wide: true },
    ],
    links: [
      { label: "Case study on Behance", href: "https://www.behance.net/gallery/247350459/Samudra-Manthan-A-VR-Immersive-Narrative-Experience" },
      { label: "Full experience on YouTube", href: "https://www.youtube.com/watch?v=WoTBP4oVQVU" },
    ],
    youtube: "WoTBP4oVQVU",
    color: "#7AA7FF",
    shape: "mountain",
  },
  {
    slug: "stellar-exploration",
    title: "Stellar Exploration",
    highlight: { value: "72+ FPS", label: "Comfortable in a headset" },
    kind: "Story-driven astronomy simulation",
    year: "2026",
    engine: "Unreal Engine 5",
    platform: "PC and mixed reality",
    role: "Solo: design, shaders, Blueprints, UI",
    tags: ["Simulation", "Technical art", "Unreal"],
    summary:
      "Fly to the most extreme places in the universe and see gravitational lensing and accretion disks up close. Nova, a small star companion, explains each one in plain words.",
    mechanic: {
      name: "Switch the light you see with",
      text: "Custom spectrum-shifting shaders swap between visible light and near-infrared in real time, so you see how the same object looks through different telescopes.",
    },
    sections: [
      {
        heading: "The problem",
        body: [
          "Astrophysics is taught through equations, textbook diagrams and flat images. Its concepts are abstract and far beyond everyday experience, so students memorise formulas without understanding the physics behind them. The project's line: experience the physics, don't read it.",
        ],
      },
      {
        heading: "A three-level curriculum",
        body: [
          "Level 1, planet formation: break up asteroids and watch a planet form. Level 2, stellar nurseries: observe nebulae through deep-space telescopes such as Hubble and James Webb. Level 3, space probes and singularity: collect data, then fly into the black hole.",
        ],
      },
      {
        heading: "Designed to reduce cognitive load",
        body: [
          "A MetaHuman guide and spatial podcast-style narration replace text-heavy reading panels. Diegetic instruments and in-world signs keep the physics in focus. Gaze-triggered interactions avoid tired arms in long sessions, and you can switch between PC and headset at any time.",
          "Built in Unreal Engine 5 with optimised Blueprints and custom post-process materials, held above 72 FPS so the spatial presence stays comfortable.",
        ],
      },
      {
        heading: "Exhibited",
        body: ["Shown at Meraki '26, the MIT Institute of Design pre-graduation show, in the scientific visualisation category."],
      },
    ],
    media: [
      { kind: "video", src: m("stellar", "loop-a.mp4"), poster: m("stellar", "loop-a.webp"), alt: "Flying toward the black hole" },
      { kind: "video", src: m("stellar", "loop-b.mp4"), poster: m("stellar", "loop-b.webp"), alt: "Spectrum shift in action" },
      { kind: "image", src: m("stellar", "still-6.webp"), alt: "The three levels: planet formation, stellar nurseries, singularity", wide: true },
      { kind: "image", src: m("stellar", "still-7.webp"), alt: "Interaction design: audio guidance, in-world UI, ergonomics" },
      { kind: "image", src: m("stellar", "still-8.webp"), alt: "Development: real-time rendering at 72 FPS and above" },
      { kind: "image", src: m("stellar", "still-9.webp"), alt: "On the floor at Meraki 2026" },
      { kind: "image", src: m("stellar", "nova.webp"), alt: "Nova, the star companion" },
      { kind: "image", src: m("stellar", "userflow.webp"), alt: "User flow diagram", wide: true },
    ],
    links: [
      { label: "Case study on Behance", href: "https://www.behance.net/gallery/258883083/Stellar-Exploration-Game-Simulation" },
      { label: "Full walkthrough on YouTube", href: "https://www.youtube.com/watch?v=ll3yQgwEgrw" },
    ],
    youtube: "ll3yQgwEgrw",
    color: "#FFB547",
    shape: "ship",
  },
  {
    slug: "nebula",
    title: "Nebula",
    highlight: { value: "VR + PC", label: "Opens wherever you are" },
    kind: "XR community and walkable marketplace",
    year: "2026",
    engine: "Unity 6, Figma",
    platform: "Meta Quest 3S and PC",
    role: "Service design, XR UX, Unity development",
    team: "With Shrishti Poi Anglo",
    tags: ["XR", "UX research", "Unity"],
    summary:
      "XR work is spatial, but XR portfolios are still flat PDFs. Nebula lets students show work, find mentors and lets studios open showrooms that clients can walk through.",
    mechanic: {
      name: "Opens wherever you are",
      text: "The app detects a connected headset and starts in VR. Without one it opens on desktop, so anyone can join.",
    },
    sections: [
      {
        heading: "From research to build",
        body: [
          "Market gap research, a business model canvas and personas led to a full screen flow in Figma, then a working Unity prototype.",
        ],
      },
    ],
    media: [
      { kind: "video", src: m("nebula", "loop-a.mp4"), poster: m("nebula", "loop-a.webp"), alt: "Walking through the Nebula space" },
      { kind: "video", src: m("nebula", "loop-b.mp4"), poster: m("nebula", "loop-b.webp"), alt: "Browsing portfolios in VR" },
      { kind: "image", src: m("nebula", "hero.webp"), alt: "Nebula in VR mode", wide: true },
    ],
    color: "#B98CFF",
    shape: "dome",
  },
  {
    slug: "asset-vault",
    title: "Asset vault",
    highlight: { value: "Game-ready", label: "Within strict poly budgets" },
    kind: "Production 3D assets and renders",
    year: "2023 to 2026",
    engine: "Blender, InstaMAT, Substance, Unreal 5",
    platform: "Real-time pipelines",
    role: "3D asset developer at T Plus Plus, freelance work",
    tags: ["3D art"],
    summary:
      "Game-ready props and environments from my internship at T Plus Plus, plus product renders and freelance work. Low-poly modelling, retopology, UVs and PBR texturing within strict polygon budgets.",
    mechanic: {
      name: "Budget first",
      text: "Each asset starts from its triangle and texture budget, with power-of-two textures set up for engine streaming.",
    },
    sections: [
      {
        heading: "Experience",
        body: [
          "3D Asset Developer, T Plus Plus (Jul to Sep 2026): props for real-time VR training, from gas masks to sewer valves and train cars.",
          "On-the-job trainee, Cosmos Maya (2023): animation production pipeline and VFX shot finishing.",
        ],
      },
    ],
    media: [
      { kind: "video", src: m("archive", "loop-a.mp4"), poster: m("archive", "loop-a.webp"), alt: "3D asset showreel" },
      { kind: "image", src: m("archive", "door-1.webp"), alt: "Sci-fi door render", wide: true },
      { kind: "image", src: m("archive", "door-3.webp"), alt: "Sci-fi door render, detail" },
      { kind: "image", src: m("archive", "asset-2.webp"), alt: "Asset render" },
      { kind: "image", src: m("archive", "asset-7.webp"), alt: "Asset render" },
      { kind: "image", src: m("archive", "dada.webp"), alt: "Window model for 3D printing" },
    ],
    links: [
      { label: "Asset work on Behance", href: "https://www.behance.net/gallery/258634605/3d-Asset-Devolopment" },
      { label: "Environment making in Unreal", href: "https://www.youtube.com/watch?v=Lvy-njhXnuM" },
      { label: "Cinematic product animation", href: "https://www.youtube.com/watch?v=N268ooG3GeM" },
      { label: "3D logo animation", href: "https://www.youtube.com/watch?v=01m8gYASdgk" },
      { label: "BMW motion graphics", href: "https://www.youtube.com/watch?v=pDxBoqMOHVg" },
      { label: "2D animation showreel (2023)", href: "https://www.youtube.com/watch?v=j6_PkQK-7M8" },
      { label: "VFX showreel (2023)", href: "https://www.youtube.com/watch?v=yieXJihxZQQ" },
    ],
    youtube: "XnWZcxA3qTI",
    color: "#9FB4C7",
    shape: "vault",
  },
];

export const pilot = {
  name: "Manujan Suryawanshi",
  role: "XR designer · 3D generalist · Game design",
  focus: "Games and interactive experiences, with XR development and 3D art behind them.",
  bio: "I design games and experiences people play with their whole body: in a headset, on a phone over a table, or in front of a stage camera. I studied history before design, so a lot of my work starts from Indian myth and craft. I am finishing an M.Des in Immersive Media Design at MIT-ADT, Pune (2027).",
  location: "Pune, India",
  email: "manujansuryawanshi@gmail.com",
  links: [
    { label: "LinkedIn", href: "https://www.linkedin.com/in/manujansuryawanshi/" },
    { label: "Behance", href: "https://www.behance.net/manujsuryawanshi24" },
    { label: "YouTube", href: "https://www.youtube.com/@manuj_exe/videos" },
  ],
  tools: ["Unity (C#)", "Unreal (Blueprints)", "Meta Quest", "AR Foundation / ARCore", "Blender", "Maya", "Substance Painter", "Figma", "After Effects"],
};

export const getProject = (slug: string) => projects.find((p) => p.slug === slug);

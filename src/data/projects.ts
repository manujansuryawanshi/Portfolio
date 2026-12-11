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

export type ArchiveGroup = {
  heading: string;
  text: string;
  tools?: string;
  videos?: { id: string; title: string }[]; // YouTube ids
  images?: { src: string; alt: string }[];
};

export type Project = {
  slug: string;
  title: string;
  kind: string; // one-line genre, user-facing
  year?: string;
  fact?: { value: string; label: string }; // shown instead of the year where one year would be wrong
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
  archive?: ArchiveGroup[]; // past-work groups (videos + images), shown under the story
  shownAt?: ShownAt; // a festival or show where the project was played in public
  note?: string;
  color: string; // station accent
  shape: StationShape;
};

export type ShownAt = {
  badge: string; // hero badge text, e.g. "Played live"
  event: string;
  date: string;
  place: string;
  logo: { src: string; alt: string };
  href: string;
  text: string;
  images: { src: string; alt: string }[];
};

const m = (slug: string, file: string) => `/media/${slug}/${file}`;

// Animators Guild India Fest. Logo from animatorsguild.com.
const AGIF = {
  event: "AGIF Fest 2026",
  date: "4–5 Dec 2026",
  place: "Mumbai",
  logo: { src: "/media/agif/animators-guild-india.png", alt: "Animators Guild India" },
  href: "https://animatorsguild.com/",
};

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
    shownAt: {
      ...AGIF,
      badge: "Played live",
      text: "Played live at the Animators Guild India Fest in Mumbai on 4 December 2026. The setup was a projector stage, two webcams and a laptop. Volunteers walked out of the crowd and fought. The game was built and shipped in nine working days.",
      images: [
        { src: m("torii", "agif-fight.webp"), alt: "Two players fighting on the Western stage at AGIF Fest" },
        { src: m("torii", "agif-stage.webp"), alt: "Players facing the projector stage at AGIF Fest" },
        { src: m("torii", "agif-crowd.webp"), alt: "Torii Clash running on the big screen at AGIF Fest" },
        { src: m("torii", "agif-booth.webp"), alt: "Manujan at the Animators Guild India Fest wall" },
      ],
    },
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
          "The game was tested in three places: with young players outside a toy shop in Pune, at the IMD foyer display where visitors raced on tablets without instructions, and at AGIF Fest in Mumbai.",
        ],
      },
    ],
    shownAt: {
      ...AGIF,
      badge: "Shown at",
      text: "Shown at the Animators Guild India Fest in Mumbai, December 2026. Visitors picked up the tablet and raced on the table with no instructions.",
      images: [
        { src: m("tinytracks", "agif-demo.webp"), alt: "Visitors trying Tiny Tracks AR on a tablet at AGIF Fest" },
        { src: m("tinytracks", "agif-highfive.webp"), alt: "A high-five after a race at AGIF Fest" },
      ],
    },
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
    highlight: { value: "Unreal 5", label: "Confined-space VR props" },
    fact: { value: "T++", label: "3D asset internship, 2026" },
    kind: "3D assets, plus everything before XR",
    engine: "Blender, Maya, Unreal 5, After Effects, Nuke, Premiere Pro, Photoshop, Substance, InstaMAT",
    platform: "Real-time, film and print",
    role: "3D asset developer at T Plus Plus; freelance and personal work",
    tags: ["3D art"],
    summary:
      "Game-ready props for confined-space VR safety training, made during my T Plus Plus internship. Below them, everything before XR: freelance motion graphics and product films, Unreal environments, VFX and 2D showreels, 3D studies, branding and instructional posters.",
    mechanic: {
      name: "Budget first",
      text: "Each asset starts from its triangle and texture budget, with power-of-two textures set up for engine streaming. The same habit carried over from shots with a deadline in Nuke and After Effects.",
    },
    sections: [
      {
        heading: "What was made where",
        body: [
          "3D Asset Developer, T Plus Plus (Jul to Sep 2026): game-ready props for a confined-space VR safety trainer in Unreal Engine 5, such as the rescue tripod, harness, gas detector, manhole and valves. The showreel at the top is this work.",
          "Everything else on this page is freelance or my own work: product films, motion graphics, environments, VFX and 2D showreels, branding and posters.",
        ],
      },
    ],
    archive: [
      {
        heading: "Motion graphics and product films",
        text: "Freelance and personal films, modelled and lit in Blender, finished in After Effects.",
        tools: "Blender, After Effects",
        videos: [
          { id: "pDxBoqMOHVg", title: "BMW motion graphics" },
          { id: "N268ooG3GeM", title: "Cinematic 3D product animation" },
          { id: "01m8gYASdgk", title: "3D logo animation" },
        ],
      },
      {
        heading: "Environments in Unreal",
        text: "Real-time environment building and lighting in Unreal Engine 5.",
        tools: "Unreal Engine 5",
        videos: [
          { id: "Lvy-njhXnuM", title: "Environment making in Unreal" },
          { id: "gy-wCvC5YjQ", title: "Environment creation in Unreal" },
        ],
      },
      {
        heading: "VFX and 2D animation",
        text: "My own showreels: compositing, clean-up and shot finishing, plus hand-drawn 2D animation.",
        tools: "Nuke, After Effects, Premiere Pro",
        videos: [
          { id: "yieXJihxZQQ", title: "VFX showreel" },
          { id: "j6_PkQK-7M8", title: "2D animation showreel" },
        ],
      },
      {
        heading: "Earlier 3D in Maya and Blender",
        text: "Personal and freelance 3D: props, product design, characters and interiors, modelled and shaded from scratch.",
        tools: "Maya, Blender",
        images: [
        { src: "/media/archive/past/flask.webp", alt: "Potion flask, glass and liquid shading" },
        { src: "/media/archive/past/duster.webp", alt: "Whiteboard duster, product design" },
        { src: "/media/archive/past/duster-open.webp", alt: "Duster with marker storage, exploded view" },
        { src: "/media/archive/past/blaster.webp", alt: "Sci-fi blaster" },
        { src: "/media/archive/past/buggy.webp", alt: "Toy buggy" },
        { src: "/media/archive/past/boxy.webp", alt: "Stylised tree and character" },
        { src: "/media/archive/past/head.webp", alt: "Head sculpt" },
        { src: "/media/archive/past/donut.webp", alt: "Donut" },
        { src: "/media/archive/past/maya-room.webp", alt: "Living room interior in Maya" },
        { src: "/media/archive/past/maya-buggy.webp", alt: "Buggy wireframe in Maya" },
        { src: "/media/archive/past/blaster-2.webp", alt: "Sci-fi blaster, reverse" },
        { src: "/media/archive/past/flask-2.webp", alt: "Frosted potion flask" },
        { src: "/media/archive/past/duster-2.webp", alt: "Duster, studio render" },
        { src: "/media/archive/past/witch.webp", alt: "Character with patterned robe" },
        { src: "/media/archive/past/hand.webp", alt: "Hand model" },
        { src: "/media/archive/past/lighthouse.webp", alt: "Coastal lighthouse scene" },
        { src: "/media/archive/past/maya-head.webp", alt: "Head topology in Maya" },
        { src: "/media/archive/past/maya-hand.webp", alt: "Hand topology in Maya" },
        { src: "/media/archive/past/maya-room-2.webp", alt: "Interior with wireframe in Maya" },
        { src: "/media/archive/past/maya-stairs.webp", alt: "Spiral staircase in Maya" },
        { src: "/media/archive/past/maya-ufo.webp", alt: "Toy UFO in Maya" },
        ],
      },
      {
        heading: "Branding: Tirthbhumi Farmers Produce Company",
        text: "Freelance logo explorations for a client from a farming background, from a figurative ploughman to a monogram growing out of the fields.",
        images: [
        { src: "/media/archive/past/tb-1.webp", alt: "Ploughman mark" },
        { src: "/media/archive/past/tb-2.webp", alt: "Leaf monogram" },
        { src: "/media/archive/past/tb-3.webp", alt: "Monogram held in a hand" },
        { src: "/media/archive/past/tb-4.webp", alt: "Fields and sunrise" },
        { src: "/media/archive/past/tb-5.webp", alt: "Final monogram with fields" },
        ],
      },
      {
        heading: "Instructional posters: RC Group",
        text: "Freelance step-by-step instruction posters in Hindi for RC Group's factory in Gujarat, drawn so workers can follow them without reading much.",
        images: [
        { src: "/media/archive/past/sop-hands.webp", alt: "Hand-washing instructions" },
        { src: "/media/archive/past/sop-gown.webp", alt: "Gowning procedure" },
        { src: "/media/archive/past/sop-1.webp", alt: "Loading steps" },
        { src: "/media/archive/past/sop-2.webp", alt: "Cleaning section steps" },
        ],
      },
      {
        heading: "Graphic design and illustration",
        text: "Early typography, packaging and illustration practice.",
        tools: "Photoshop",
        images: [
        { src: "/media/archive/past/type-name.webp", alt: "Type study" },
        { src: "/media/archive/past/illus-arch.webp", alt: "Flat illustration" },
        { src: "/media/archive/past/pack-dieline.webp", alt: "Packaging dieline" },
        { src: "/media/archive/past/logo-lotus.webp", alt: "Yoga studio mark" },
        { src: "/media/archive/past/illus-desert.webp", alt: "Desert silhouette" },
        { src: "/media/archive/past/type-spring.webp", alt: "Neon type" },
        { src: "/media/archive/past/illus-anime.webp", alt: "Character illustration" },
        { src: "/media/archive/past/pattern.webp", alt: "Pattern study" },
        { src: "/media/archive/past/line-art.webp", alt: "Line portrait" },
        { src: "/media/archive/past/type-circle.webp", alt: "Circular type" },
        ],
      },
    ],
    media: [
      { kind: "video", src: m("archive", "loop-a.mp4"), poster: m("archive", "loop-a.webp"), alt: "3D asset showreel" },
      { kind: "image", src: m("archive", "asset-3.webp"), alt: "T++: rescue tripod, manhole and gas detector", wide: true },
      { kind: "image", src: m("archive", "asset-2.webp"), alt: "T++: safety harness on a character" },
      { kind: "image", src: m("archive", "asset-4.webp"), alt: "T++: helmet lamp and radio" },
      { kind: "image", src: m("archive", "asset-6.webp"), alt: "T++: valves and pipes" },
      { kind: "image", src: m("archive", "asset-5.webp"), alt: "T++: tools and lubricant bottle" },
      { kind: "image", src: m("archive", "asset-8.webp"), alt: "T++: barrier posts and chain" },
      { kind: "image", src: m("archive", "asset-7.webp"), alt: "T++: wound texture study" },
      { kind: "image", src: m("archive", "door-1.webp"), alt: "Personal: sci-fi door render", wide: true },
      { kind: "image", src: m("archive", "door-3.webp"), alt: "Personal: sci-fi door, hangar light" },
      { kind: "image", src: m("archive", "door-2.webp"), alt: "Personal: sci-fi door, street light" },
      { kind: "image", src: m("archive", "trophy.webp"), alt: "Freelance: trophy design" },
      { kind: "image", src: m("archive", "dada.webp"), alt: "Freelance: window model for 3D printing" },
    ],
    links: [
      { label: "Asset work on Behance", href: "https://www.behance.net/gallery/258634605/3d-Asset-Devolopment" },
      { label: "All videos on YouTube", href: "https://www.youtube.com/@manuj_exe/videos" },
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

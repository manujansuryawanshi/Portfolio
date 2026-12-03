# Island portfolio framework

How the site is put together, and how to change it without breaking anything. The site is a live 3D island built in Blender. Every landmark on the island is a project, and every piece of UI follows Apple's Liquid Glass design language.

## Folder map

| Path | What it is |
| --- | --- |
| `src/data/projects.ts` | All content: projects, profile, links. Edit text here. |
| `src/ui/tokens.css` | Liquid Glass tokens: Apple system colours, glass material (clear and regular), concentric radii, SF type scale, springs. Restyle everything from here. |
| `src/ui/Glass.tsx` | Liquid Glass primitives: `LiquidGlassProvider` (lens filter + pointer highlight, mounted in the layout), `GlassPanel`, `GlassButton`, `GlassLink`, `GlassIconButton`, `GlassChip`, `GlassRail`, `GlassTabBar`, `GlassToggle`, `GlassSegmented`, `GlassSlider`, `GlassGroup`, `GlassRow`, `Icon`. |
| `src/ui/screens.tsx` | Composite screens: `NameBadge`, `BottomNav` (tab bar + VR), `Tooltip`, `ProjectPane`, `ProfileCard`, `ProjectGrid`, `SettingsPanel`, `DriveHUD`, `LoadingPill`, `WelcomePanel`, `MobileSheet`, `VRPrompt`. |
| `src/state/store.ts` | Tiny global store: phase, focused project, hover, overlay, sound, and visitor settings saved in localStorage (`island.setting(key, value)`). `island.open(slug)` and `island.close()`. |
| `src/world/IslandExperience.tsx` | Page shell: mounts the canvas and shows the right glass UI for each phase. |
| `src/world/WorldCanvas.tsx` | Canvas, lights, sky, water, post effects (bloom, tilt-shift), WebXR. |
| `src/world/Island.tsx` | Loads `public/models/island.glb`, registers landmarks, handles hover and click, runs the live motion. |
| `src/world/reactions.ts` | Click reactions (squash, sway, hop, launch, spin, punch, glow). |
| `src/world/CameraDirector.tsx` | Boat intro, hub orbit, flights to a landmark. |
| `src/world/WorldPane.tsx` | Pins the glass project pane in 3D beside the focused landmark. |
| `src/world/VRPanel.tsx` | The same content as a 3D glass slab while in a headset. |
| `src/world/Water.tsx` | Faceted animated sea shader (colours follow the time of day). |
| `src/world/Atmosphere.tsx` | Day, sunset and night presets, plus Live (follows the time in Pune): sky, fog, sun or moon, water, glow, stars. |
| `src/world/BoatDriver.tsx` | Sail the boat: double-click it, W A S D or arrows, Space to brake, Esc returns it to the dock. Shore and obstacle collision. |
| `src/world/audio.ts` | Procedural ocean sound and click sounds (no audio files). |
| `src/app/kit` | Living UI kit at `/kit`: every component in every state. |
| `src/app/work/[slug]` | Full case-study page for each project. |
| `src/app/projects` | Plain list view (also the no-WebGL fallback). |

## Phases

`loading` (glass progress pill) then `intro` (boat sails to the dock, skippable) then `welcome` (glass welcome panel) then `hub` (orbit the island, click anything) and `focus` (camera flies to a landmark, its glass pane opens). `drive` is the boat-sailing mode. Overlays (`profile`, `grid`, `settings`, `vr`) sit on top of `hub` or `focus`.

## Settings (game options)

Opened from the Settings tab. Saved per visitor in localStorage.

- **Time of day:** Day, Sunset, Night, Live.
- **Graphics quality:** Low (no shadows or post effects), Medium, High.
- **Depth of field:** on/off and strength (tilt-shift miniature blur).
- **Glow:** bloom on/off. **Reduce motion:** calmer water and slower ambient motion.
- **Sound:** on/off, volume, ocean ambience, click sounds.

## Blender conventions (the contract between the .blend and the code)

The scene lives in `D:\Work\Webstie\websiteassets.blend`. Export with the script in the .blend, or File > Export > glTF (GLB, +Y up, apply modifiers, custom properties on, Draco on).

- **Landmark:** an empty named `INT_<slug>` with custom properties `interactive = true`, `project = "<slug>"`, `title`, `react`. The slug must match a project in `projects.ts`, or `profile` for the lighthouse.
- **Reacting prop:** any object with a `react` custom property. Values: `squash, pop, stack, creak, pulse, sway, nudge, swing, petals, beam, bob, hop, flap, reel, launch, spin, churn, dance, drive, roll, punch, glow`.
- **Glow:** materials named `EMIT_*` are found by the code and animated (fire flicker, serpent breathing, jars).
- **Named hooks the live motion uses:** `boat`, `boat_flag`, `gull_0..3` with `gull_wing_l_i` / `gull_wing_r_i`, `ws_dancers`, `tt_car`, `smoke_0..2`, `se_nova`, `dome_screens`. The toy car follows `track_path` stored on `INT_tiny-tracks`.

## Add a new project

1. In Blender, build the landmark and parent it to a new empty `INT_my-project` with the custom properties above. Export `island.glb` to `public/models/`.
2. Add an entry to `projects` in `src/data/projects.ts` with `slug: "my-project"` and its media in `public/media/my-project/`.
3. That is all: hover, tooltip, click, camera flight, glass pane, prev/next, grid card and case page all pick it up.

## Restyle

Change tokens in `src/ui/tokens.css` (glass opacity, blur, tint colour, radii, fonts). Check the result at `/kit` before looking at the island.

Liquid Glass notes: controls use the clear material (refraction, little blur), big panes use the regular material (more frosting for legibility). Chromium browsers also get an SVG lens filter for edge refraction (class `lg-refract` on `<html>`). Safari and Firefox fall back to blur and saturation. San Francisco appears on Apple devices through the system font stack; Inter is the fallback.

## VR

The VR button in the top bar opens a glass prompt. In a WebXR browser (Meta Quest Browser) "Enter VR" starts an immersive session with the visitor standing on the central plaza. Pointing at a landmark and pulling the trigger opens a 3D glass panel. Desktop browsers without a headset show a note instead.

## Commands

```
npm run dev      # http://localhost:3000
npm run build    # production build
npx next start   # serve the production build
```

## Liquid Glass rules we follow (from Apple's WWDC25 "Meet Liquid Glass")

1. **Glass is the navigation layer, not the content.** Glass is used for things that float above content: the top badge, the tab bar, the case-study capsule, panes and sheets, the spec sidebar, floating widgets, the lightbox. Story text, galleries, films and project cards are content: crisp type and media with soft shadows, no glass.
2. **Never glass on glass.** Controls inside a glass pane (chips, buttons, rows) render as vibrant fills, not a second layer of glass (`.regular .glass` in `glass.module.css`).
3. **Two variants.** Regular (more frost, adapts to anything behind it) for panes. Clear (refraction, little blur) for small controls over the bright island.
4. **Tint only the primary action.** One tinted button per surface (for example "Open case study"). Everything else stays neutral.
5. **Materialize, don't just fade.** Panes appear by ramping up their blur and light bending while scaling in, and leave with the reverse.
6. **Light comes from inside.** Pressing glass lights it from the point of touch. A highlight follows the pointer. Large panes carry a slow drifting sheen.
7. **Fluid, gel-like motion.** Presses squish and spring back. The tab bar lens stretches as it slides between tabs.
8. **Scroll edge effect.** Content scrolling under floating glass softly blurs out (`.scrollEdge`).
9. **Concentric shapes.** Capsules for controls, inner radius = outer radius minus padding.
10. **Accessibility.** Reduce Transparency switches glass to solid surfaces, Increase Contrast adds defined edges, Reduce Motion stops ambient motion.

## Typography

- **Interface:** Geist everywhere (`--font-ui`). Simple and precise, close in spirit to San Francisco.
- **Project titles:** each project has its own display face, set in `src/app/fonts.ts` and tuned in `src/ui/projectType.ts` (`titleStyle(slug, size)`). To give a new project a title font, add a loader in `fonts.ts` and an entry in `projectType.ts`.

## Appearance settings (Settings > Appearance)

- **Glass style**: `settings.glass` = `liquid | frosted | opaque`. Applied as `html[data-glass]` by `applyVisualSettings()` in `src/state/store.ts`. CSS variants live at the end of `src/ui/glass.module.css`.
- **Colour theme**: `settings.theme` = `seaglass | lavender | peach | butter | rose | sky`. Applied as `html[data-theme]`; each theme sets `--tint`, `--tint-ink` (text on tint), `--tint-pressed`, `--tint-glow` in `src/ui/tokens.css`. Never hard-code an accent colour; use these.
- Text white is off-white `#f6f3ee` (`--label`).
- `LiquidGlassProvider` calls `island.loadSettings()` so every page gets the saved style and theme.

## Contact

- `ContactSheet` (`src/ui/screens.tsx`): photo, copy-email chip, Gmail compose link, mailto, socials. Works with no mail app installed.
- On the island it is overlay `"contact"`. On other pages use `<ContactButton>` (`src/ui/ContactButton.tsx`), which portals the sheet to `<body>`.

## Camera

- Left drag orbits, right drag pans, wheel zooms. Two-finger touch zooms and pans. Pan is clamped to 45 units from the island centre (`PAN_LIMIT` in `CameraDirector.tsx`).

## CV

- One source: `src/data/cv.json` (public data only, `**text**` = bold). It feeds the `/cv` page and the PDF.
- `npm run cv` rebuilds `public/Manujan_Suryawanshi_CV.pdf` (website copy: no phone, "References: Available on request").
- `npm run cv:full` builds `../cv/Manujan_Suryawanshi_CV_full.pdf` with phone and referees from `../cv/private.json`. That folder is outside the repo; never copy it in.
- The PDF layout (`scripts/cv/build.mjs`) copies the original Word CV: A4, 1 inch margins, Century Gothic name, Calibri 12 pt body, photo `public/media/me/cv-photo.jpg` top right. It needs Chrome or Edge installed (or `CHROME=<path>`). The script prints the page count: keep it at 2.
- To update: edit cv.json, run both scripts, check the page count, commit, push.

## Island markers

- `src/world/Markers.tsx`: the `indicator` model (websiteassets.blend, collection L_SunkenRefuge) floats and spins above every openable landmark. It is exported alone to `public/models/indicator.glb` and skipped in the island.glb export. Visited ones turn small and dim. Tapping one opens it.
- About page hero: `PlayerCard` in `src/app/about/AboutClient.tsx`, a character-select card (tilt + holo sheen, tap to flip to "special moves").
- The name badge (top left) links to `/about`.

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
| `src/world/vr/VRLocomotion.tsx` | VR movement: thumbstick teleport arc, 30° snap turn, `vrNav.goTo(slug)` / `vrNav.home()`. Owns the `XROrigin`. |
| `src/world/vr/VRUI.tsx` | The whole website as a floating 3D glass panel in a headset (@react-three/uikit): Island, Projects, project detail, About, CV, Settings, Exit VR. |
| `src/world/Water.tsx` | Faceted animated sea shader (colours follow the time of day). |
| `src/world/Atmosphere.tsx` | Day, sunset and night presets, plus Live (follows the time in Pune): sky, fog, sun or moon, water, glow, stars. |
| `src/world/BoatDriver.tsx` | Sail the boat: double-click it, W A S D or arrows, Space to brake, Esc returns it to the dock. Shore and obstacle collision. |
| `src/world/audio.ts` | Procedural ocean ambience (island only) and UI sound clips from `public/sounds` (`uiSound(name)`). |
| `src/ui/UISounds.tsx` | Plays UI sounds for every page from one set of global listeners (taps, toggles, hover, sheets, camera trips, discoveries). |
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

The island is rebuilt from generator scripts in `D:\Work\Webstie\blockout\`, one per landmark, all run by `build_all.py`. The working file is `D:\Work\Webstie\websiteassets_blockout.blend`. The old hand-built `websiteassets.blend` is kept as the archive.

To export, select every visible collection except Lighting, Camera, Water and UI_Kit. Then use File > Export > glTF with these settings: GLB, selected only, +Y up, apply modifiers, custom properties on, Draco on. Write the file to `public/models/island.glb`.

- **Landmark:** an empty named `INT_<slug>` with custom properties `interactive = true`, `project = "<slug>"`, `title`, `react`. The slug must match a project in `projects.ts`, or `profile` for the lighthouse.
- **Reacting prop:** any object with a `react` custom property. Values: `squash, pop, stack, creak, pulse, sway, nudge, swing, petals, beam, bob, hop, flap, reel, launch, spin, churn, dance, drive, roll, punch, glow`.
- **Glow:** materials named `EMIT_*` are found by the code and animated (fire flicker, serpent breathing, jars).
- **Named hooks the live motion uses:** `boat`, `boat_flag`, birds named `gull_N` / `duck_N` / `chicken_N` with wings `<bird>_wing_l` / `<bird>_wing_r` (older `gull_wing_l_N` still works), `ws_dancers`, `tt_car`, `smoke_0..2`, `se_nova`, `dome_screens`. Wings flap about their own Z axis on top of their rest rotation. The toy car follows `track_path` stored on `INT_tiny-tracks`, and takes its roll from `track_up` (one up vector per path point, the same frames the track was swept with, so the car turns over in the loop). Both are generated by `lm_tiny_tracks.py`. `tt_car` must have local +X forward and its origin at the wheel contact point.
- **Imported models:** `blockout/import_assets.py` bakes the user's models (car, Torii Clash dolls, Warli vases, Mjolnir) into single meshes with scale and pose applied, parents each one to its landmark, and puts them in the `Imported` collection with custom property `imported = true`. The sources move to `OLD_v1/OLD_Imported`. Textures above 512 px get packed `_web` copies. The script can be run again. `lm_tiny_tracks.py` keeps an imported `tt_car` and only places it.
- **Vault door:** `blockout/lm_vault_door.py` adds the pattern and hardware (studs, vault wheel, rivets, hinges, bolts) to `av_door`. Run it after `lm_asset_vault.py`, because that script rebuilds the door.
- **Sculta props:** the Torii Clash lanterns, hay bales and Sunken Refuge pedestals are modelled in Sculta (a Rust headless modeller) from `blockout/sculta/*.sculta`. `blockout/sculta_props.py` imports the `.glb` files, maps materials back by name and fits each prop to the original placement, kept as `<name>_orig` meshes. The script can be run again.
- **Bevel and LOD modifiers:** hard-edged blockout meshes carry a `WebBevel` modifier (1 segment, 35° angle limit) and the heavy imported models carry a `WebLOD` decimate modifier. Both are applied at export and never baked into the .blend.
- **Export skip list:** also skip `OLD_v1`, `Bird_Templates`, `BO_PreviewCam` and any object whose name contains `_template`.

## Painted look (Settings > Graphics > Look)

The island has three looks. Painted is the default.

| Look | Island materials | Screen passes |
|---|---|---|
| Painted | Toon twin (see below) | Kuwahara paint filter, then the hand-drawn sketch pass |
| Toon | Toon twin | Ink and paper only, with lighter grain |
| Classic | The glTF PBR materials, as exported | None of the paint passes |

- **Toon twin materials:** `src/world/paint/paintMaterial.ts` gives every island material a MeshToonMaterial twin.
  - Three light bands: cool shadow, mid tone and warm light.
  - The band edges wobble with world-space brush noise.
  - The albedo gets colour variation and triplanar brush-stroke texture.
  - Emissive stays as it was, and the `EMIT_*` pulses drive both the original material and its twin.
  - The original materials are kept in `userData.__origMat`, so the look can switch back at runtime.
- **Kuwahara paint filter:** `src/world/paint/effects.tsx`. It is a generalized 8-sector Kuwahara in a single pass. The radius is 3 on High quality and 2 on Medium.
- **Hand-drawn sketch pass (Painted):** `SketchEffect` in `src/world/paint/effects.tsx`.
  - Outlines are drawn twice by two unsteady "pen passes", with graphite grain along the line.
  - Line boil: the wobble re-seeds 8 times a second, like redrawn animation frames. It is off with reduced motion.
  - Pencil hatching follows the shade: one layer in mid shadow, cross-hatching darker, a third layer in the darkest areas. A faint coloured-pencil layer covers the lit areas too. Night uses less hatching.
  - Watercolour: the wash bleeds a little past edges, pigment pools at colour boundaries, the wash is uneven and granulates in the darks.
  - Warm paper colour, tooth and fibres over everything.
- **Ink and paper (Toon):** also in `src/world/paint/effects.tsx`.
  - Wobbly ink lines come from depth silhouettes and creases.
  - On High, it also uses a normal pass to draw lines at sharp edges.
  - It adds a painterly grade (cool shadows, warm lights) and paper grain.
- **VR (headset and the desktop VR preview):** there are no screen passes per eye, so the look moves into the materials (`applySketch` in `paintMaterial.ts`, called from `Island.tsx`).
  - World-space pencil hatching in the shade, a faint pencil layer on lit sides, paper tooth and the same warm/cool grade (uniform `uHatch`, Painted only).
  - Ink outlines from an inverted hull per opaque mesh, pushed out along smoothed normals with varying pen pressure (Painted and Toon). The hulls are built the first time VR starts, about 490 extra draw calls, hidden outside VR, and ignore raycasts.
- **Low quality:** turns off all post effects. The toon materials still apply.
- **Tuning:** the knobs are `paintUniforms` (brush, colour variation, stroke strength, band tints), and the props on `<Kuwahara>`, `<Sketch>` (ink, thickness, hatch, wash, paper, grade, boil) and `<InkPaper>` in `WorldCanvas.tsx`.

## Add a new project

1. In Blender, build the landmark and parent it to a new empty `INT_my-project` with the custom properties above. Export `island.glb` to `public/models/`.
2. Add an entry to `projects` in `src/data/projects.ts` with `slug: "my-project"` and its media in `public/media/my-project/`.
3. That is all: hover, tooltip, click, camera flight, glass pane, prev/next, grid card and case page all pick it up.

## Restyle

Change tokens in `src/ui/tokens.css` (glass opacity, blur, tint colour, radii, fonts). Check the result at `/kit` before looking at the island.

Liquid Glass notes: controls use the clear material (refraction, little blur), big panes use the regular material (more frosting for legibility). Chromium browsers also get an SVG lens filter for edge refraction (class `lg-refract` on `<html>`). Safari and Firefox fall back to blur and saturation. San Francisco appears on Apple devices through the system font stack; Inter is the fallback.

## VR

The VR button opens a glass prompt. In a WebXR browser (Meta Quest Browser) "Enter VR" starts an immersive session on the central plaza. Desktop browsers without a headset show a note instead.

**Moving (VRLocomotion.tsx).** Push either thumbstick forward: a curved arc shows the landing spot (cyan = can stand, red = water, walls or buildings). Let go to teleport. Flick left or right for a 30° snap turn around the head. Teleport targets are the island's own meshes: any surface facing mostly up that is not part of a landmark, so no collider set-up is needed in Blender. Tune `SPEED` (reach), `SNAP` (turn angle) and `VR_START` at the top of the file.

**The site in 3D (VRUI.tsx).** HTML cannot render inside WebXR, so the site is rebuilt with @react-three/uikit (flexbox, scrolling, hover and ray clicks). The panel opens 1.5 m in front of the visitor and stays put. B or Y toggles it; when closed a small "Menu" pill floats below the view (for hand tracking). Tabs: Island (go to any landmark, back to the plaza), Projects, project detail (widgets, mechanic, sections, gallery, past work), About (player card stats and special moves), CV, Settings (time of day, sound, recentre) and Exit VR. Clicking a landmark in the world opens that project here. Content comes from `projects.ts` and `cv.json`, so it never drifts from the website.

**VR preview without a headset.** The VR prompt has "Preview with mouse" (sets `store.vrSim`). It runs the same menu and teleport on a desktop: click the world to lock the mouse and look around, the white dot in the centre is the gaze pointer (click to select), hold the right mouse button to aim the arc and release to teleport, Q / E snap turn, M toggles the menu, Esc frees the mouse and a second Esc (or "Exit preview") leaves. How it works: `CameraDirector` is unmounted and `VRLocomotion` puts the camera 1.6 m above the origin (fov 70); `WorldCanvas` passes a custom `events.compute` that aims every pointer ray at the screen centre while `vrSim` is on, so all existing onClick and hover handlers work as gaze. HUD and dot: `src/ui/VRPreview.tsx`.

Rules: the panel font (Inter MSDF) is ASCII only, so all copy goes through `clean()` (curly quotes, dashes and "·" are mapped). Colours with alpha are `rgba(color, a)` (uikit has no backgroundOpacity). Give every Text in a scroll area `flexShrink={0}` or short pages can measure to a huge height and vanish. Post effects are switched off in VR (too costly per eye).

## Cursor

`src/ui/Cursor.tsx` (mounted in the root layout) replaces the system pointer for mouse and trackpad users with a small liquid-glass circle (26 px, backdrop blur and saturation, bright rim) that trails the pointer, plus a tiny dot exactly on the pointer (the hotspot). The circle grows over anything clickable (links, buttons, roles, `[data-cursor="hover"]`, and 3D landmarks, which set `body.style.cursor = "pointer"`) and presses in on click. Text fields keep the text caret. Touch devices never get it, it does not trail with reduced motion, and it hides while the mouse is locked (VR preview). The system pointer is hidden by `html.has-cursor` in `globals.css`, which is only added once the script runs.

## Sound

Ocean ambience is procedural (brown noise, low-pass, slow swell). Only the island page turns it on (`setSound`), and it fades out when you leave.

UI sounds are short clips in `public/sounds`, played by `uiSound(name, { rate, gain })` in `audio.ts`. `CLIPS` sets where each hit starts, how long it plays (the files have silent tails) and how loud it sits. Every play checks the visitor's settings: sound on, click sounds on, volume. Clips decode with an `OfflineAudioContext` while the page is idle; the live context unlocks on the first press, so even the first click is heard.

`src/ui/UISounds.tsx` (root layout) wires them, so buttons need no sound code:

| Sound | When |
|---|---|
| tap | press on a link, button, label, summary, `[role=button]`, `[data-cursor=hover]`; also VR panel buttons; island props use it pitched per motion |
| toggle | switches, radios, tabs, checkboxes; VR snap turn |
| hover | the mouse reaches something clickable (DOM or 3D landmark), at most every 90 ms |
| open / close | a sheet (overlay) opens or closes; the VR menu opens or closes |
| whoosh | entering the island, camera flies to a project, VR teleport |
| discover / reward | first visit to a landmark / every landmark found |

Mute one element with `data-sound="off"`. Sources: `tap` is the wooden click from the owner's library; the rest are from Pixabay (Pixabay Content License, no attribution required): hover "UI Hover SFX" and close "UI Close SFX" (LitUpSubway), open "Menu_Beep_Accept_Soft" and toggle "Menu_Beep_Short_Snap" (liecio), discover "flower_pickup_positive", reward "bell1", whoosh "Whoosh3". Hammer easter egg (all DRAGON-STUDIO on Pixabay): `hammer-lift` "Dry Thunder", `hammer-land` "Heavy Boulder Thud", `hammer-wind` "Harsh Wind" (looped by `hammerWind()`, louder and brighter with speed).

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

- Removed (Dec 2026): the floating indicators above landmarks are gone. `public/models/indicator.glb` is unused.
- About page hero: `PlayerCard` in `src/app/about/AboutClient.tsx`, a character-select card (tilt + holo sheen, tap to flip to "special moves").
- The name badge (top left) links to `/about`.

## Page backdrops and Opaque style

- Every page sits on `.site-backdrop` (root layout, `globals.css`): a 96 px island image, blurred, slowly drifting. No page shows a flat colour at its edges. Case pages add their own lead video on top, drawn at a quarter size and scaled up so the blur stays cheap.
- Page entrances fade opacity only. A filter or transform on `.page` would make its fixed backdrop size itself to the page column.
- Settings > Glass > Opaque is dark newsprint: a 4 px dot-matrix halftone, paper noise and warm off-white ink.
- Prominent (`.primary`) buttons always get a solid tint fill, whatever the glass style, so their dark ink stays readable.

## Accent, intro and birds (Dec 2026)

- Default accent is Marigold (`--tint: #ffc46b`). The old blue "Sky" theme is retired; saved settings that still say "sky" fall back to the default on load.
- The About page uses Fraunces (`--ft-about`, medium weight, accent italic for the last words of the headline) as its display face, scoped by setting `--font-display` on its `.page`.
- Intro: `src/ui/CloudReveal.tsx` opens the boat ride on a bank of brush-painted clouds that part in about 3 s. The cloud sprites (`public/media/clouds/cloud-0..3.webp`) are painted stroke by stroke by `scripts/paint-clouds.mjs` (run it again to repaint). The intro camera starts low and close behind the boat and swings to its side as it rises. It skips `OrbitControls.update()` so the orbit limits cannot lift it off the water.
- Birds each fly their own lap round the whole island (`Island.tsx`): radii from 45% to 110% of the island's half-width, evenly spaced start angles, staggered heights, alternate directions.

## Print style (Opaque, the default)

Opaque is the default glass style (`defaultSettings.glass`, and `data-glass="opaque"` on `<html>` in the root layout, with a tiny inline script that applies saved settings before paint). Everything in it is scoped to `html[data-glass="opaque"]`, so Liquid and Frosted are unchanged:

- Kalam (handwriting, Indian Type Foundry) for headings, buttons, chips, tabs and segmented controls. Body text stays in Geist.
- Icons (`svg.ico`) get a heavier stroke and the `#hand-ink` wobble filter.
- Panels: dark newsprint with an ink keyline and a hard offset shadow. The primary button is a printed sticker that presses flat.
- Cursor: a cream paper disc with a torn edge (`#paper-edge`) and a hard shadow.
- Page backgrounds: a coarse 45° ink halftone over the blurred image (`.site-backdrop::before` and every page `__backdrop::before`).

## Easter egg: Mjolnir

Click the hammer on the Torii ring (`prop_mjolnir`). `island.tryLiftHammer()` checks the visited list: until every project has been seen it only rattles and a banner says how many are left. Once all are seen the store switches to phase `fly`, and `src/world/HammerFlight.tsx` lifts it off the stand, grows it 2.5x, and flies it head first with the handle toward you, as if you hold it out and it pulls you along (the camera sits just behind the handle, wide lens that opens with speed): W/S forward and back, A/D turn, Q up, E down, Shift for speed. It stays above the island (15 m over it, 3 m over the sea) and inside the world. Esc flies it home onto the stand. `CameraDirector` holds the view just behind and left of the handle; `FlyHUD` in `screens.tsx` shows speed and keys at the bottom.

In the VR preview and in a headset, `VRLocomotion` carries you with the hammer: while it is lifted your feet are set so your head sits just behind its handle, facing its heading, and you are put back where you stood when it lands. Q / E snap turn is off while flying (they climb and dive instead), and the preview hint bar hides so the flight HUD shows.

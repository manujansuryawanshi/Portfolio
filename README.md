# Manujan Suryawanshi: portfolio

An explorable 3D hub (Next.js 16, React Three Fiber, drei, postprocessing). Each project is a station orbiting a churning core. A 2D project list and case-study pages sit beside it for speed and accessibility.

## Run locally

```
npm install
npm run dev
```

Open http://localhost:3000. Production check: `npm run build` then `npx next start`.

## Where things live

| Path | What it is |
| --- | --- |
| `src/data/projects.ts` | All copy, media lists, station colours and shapes |
| `src/components/world/World.tsx` | The 3D scene: core, stars, stations, camera rig |
| `src/components/world/Stations.tsx` | Procedural station models, one per `shape` |
| `src/components/Experience.tsx` | Boot screen, HUD, station panel, profile, keyboard controls |
| `src/app/work/[slug]/` | Case-study pages (static, one per project) |
| `src/app/projects/` | 2D project list, also the fallback when WebGL is missing |
| `public/media/<slug>/` | Web-ready images (`.webp`) and 8 to 10 second loops (`.mp4`, no audio) |

## Add a project

1. Put media in `public/media/<slug>/`.
2. Add an entry to `projects` in `src/data/projects.ts`. Pick a `shape` or add one in `Stations.tsx`.
3. The station appears in the ring automatically.

## Media recipe (ffmpeg)

Loop: `ffmpeg -ss <start> -i in.mp4 -t 8 -an -vf "scale=1280:-2,fps=30" -c:v libx264 -preset slow -crf 28 -pix_fmt yuv420p -movflags +faststart loop-a.mp4`

Poster: `ffmpeg -ss <start> -i in.mp4 -frames:v 1 -vf scale=1280:-2 -c:v libwebp -quality 80 loop-a.webp`

Image: `ffmpeg -i in.png -vf "scale='min(1920,iw)':-2" -c:v libwebp -quality 82 out.webp`

## Controls

Drag to look around. Click or tap a station. Arrow keys or A/D move between stations, Enter opens the case file, Esc returns to the hub.

## Deploy (Vercel)

1. Push this folder to a GitHub repository.
2. Import the repository at vercel.com (framework: Next.js, root: this folder).
3. Every push to the main branch redeploys.

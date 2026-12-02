import IslandExperience from "@/world/IslandExperience";
import { projects, pilot } from "@/data/projects";

export default function Home() {
  return (
    <>
      <IslandExperience />
      {/* Plain index for crawlers and screen readers; the 3D world is aria-hidden. */}
      <div className="sr-only">
        <h1>{pilot.name}</h1>
        <p>{pilot.bio}</p>
        <ul>
          {projects.map((p) => (
            <li key={p.slug}><a href={`/work/${p.slug}`}>{p.title}: {p.kind}</a></li>
          ))}
        </ul>
      </div>
    </>
  );
}

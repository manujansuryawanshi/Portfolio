// Registry of things the world code needs to find quickly after the GLB loads.
// Blender conventions (see FRAMEWORK.md):
//   - empty named INT_<slug> with extras {interactive, project, title, react} = clickable landmark
//   - any node with extras.react = small prop that reacts to a click
//   - materials named EMIT_* = glowing parts the site animates
import * as THREE from "three";

export type Registry = {
  landmarks: Map<string, THREE.Object3D>;       // slug -> root node
  emissive: Map<string, THREE.MeshStandardMaterial[]>; // EMIT_* name -> materials
  named: Map<string, THREE.Object3D>;           // every node by name (duck_0, tt_car, ...)
  trackPath: THREE.Vector3[];                   // world-space points for the toy car
  trackUp: THREE.Vector3[];                     // the track's up direction at each point (turns over in the loop)
  birds: THREE.Object3D[];                      // flying birds: duck_N, chicken_N (gull_N in older exports)
  ready: boolean;
};

export const registry: Registry = {
  landmarks: new Map(), emissive: new Map(), named: new Map(), trackPath: [], trackUp: [], birds: [], ready: false,
};

/** Blender (x, y, z) Z-up -> three.js (x, z, -y) Y-up */
export const fromBlender = (p: number[]) => new THREE.Vector3(p[0], p[2], -p[1]);

/** walk up from a hit object to the landmark root that owns it */
export function landmarkOf(o: THREE.Object3D | null): THREE.Object3D | null {
  while (o) {
    if (o.userData?.project && o.userData?.interactive) return o;
    o = o.parent;
  }
  return null;
}

/** the biggest reacting group under the landmark (e.g. the whole fighter, not just its hand) */
export function reactorOf(o: THREE.Object3D | null): THREE.Object3D | null {
  let best: THREE.Object3D | null = null;
  while (o) {
    if (o.userData?.project && o.userData?.interactive && o.name.startsWith("INT_")) break;
    if (o.userData?.react) best = o;
    o = o.parent;
  }
  return best;
}

/** world-space centre and top of a landmark (used for tooltips, panes and camera) */
export function landmarkAnchor(slug: string) {
  const o = registry.landmarks.get(slug);
  if (!o) return null;
  const box = new THREE.Box3().setFromObject(o);
  const c = box.getCenter(new THREE.Vector3());
  return { center: c, top: new THREE.Vector3(c.x, box.max.y, c.z), radius: box.getSize(new THREE.Vector3()).length() / 2 };
}

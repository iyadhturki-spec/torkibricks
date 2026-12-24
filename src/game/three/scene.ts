/**
 * The 3D building table, drawn with three.js. It only draws and reports where the child
 * pointed; all rules live in ../build3d.ts. Bricks are generated here from boxes and
 * cylinders, so no 3D model files are needed.
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

import { BRICK, heightOf, topOf, type Brick } from '@/domain/challenges';
import { brick as brickColors, color as ui, isClear } from '@/design/tokens';

import { hasStuds, PLATE } from '../build3d';

const LAYER = 1.2;
/** One plate of height: a third of a brick. */
const UNIT_H = LAYER / 3;
const GAP = 0.04;
const STUD_R = 0.3;
const STUD_H = 0.2;
const DROP_MS = 260;
const HOP_MS = 250;

export type ActorKind = 'brickling' | 'fire' | 'car' | 'truck' | 'rock' | 'rope' | 'ice' | 'gem';
export type EffectKind = 'confetti' | 'sparkle' | 'dust' | 'splash';

export interface Actor {
  id: string;
  tint: keyof typeof brickColors;
  x: number;
  y: number;
  layer: number;
  /** Default: a Brickling. */
  kind?: ActorKind;
  hat?: 'fire' | 'police' | 'gorilla' | 'monkey' | 'duck' | 'penguin' | 'torki' | 'cat' | 'rabbit';
  /** Cars: drive back and forth this many studs along the road. */
  sway?: number;
  /** A little one: drawn three quarters the size. */
  small?: boolean;
  /** Hops (or rolls) to its new place when it changes by one cell, instead of jumping there. */
  moves?: boolean;
  /** How long one step takes, in milliseconds. Left out: a quick hop. */
  pace?: number;
}

export interface Pointed {
  /** Stud coordinates on the plate (fractional). */
  x: number;
  y: number;
  /** The brick under the finger, if any. */
  brickId?: string;
  /** The finger touches the side of that brick, not its top. */
  side?: boolean;
}

export interface SceneEvents {
  onTap?: (hit: Pointed | null) => void;
  onHover?: (hit: Pointed | null) => void;
  /** Return true to let this brick be dragged with the finger. */
  canDrag?: (brickId: string) => boolean;
  onDragMove?: (brickId: string, hit: Pointed | null) => void;
  onDragEnd?: (brickId: string, hit: Pointed | null) => void;
  /** While places are marked (setGuides): the marked place nearest to the finger, or -1 when none is near. */
  onGuide?: (index: number) => void;
  /** The middle of the view moved: where on the table it is now, and how far the camera stands. */
  onView?: (view: { x: number; y: number; distance: number }) => void;
}

type Shape = Omit<Brick, 'id'>;

const studGeo = new THREE.CylinderGeometry(STUD_R, STUD_R, STUD_H, 28);
/** A plainer stud for worlds with very many pieces. */
const studLite = new THREE.CylinderGeometry(STUD_R, STUD_R, STUD_H, 10);
const tubeGeo = new THREE.CylinderGeometry(0.33, 0.33, 0.3, 20, 1, true);
const geoCache = new Map<string, THREE.BufferGeometry>();
const cached = (key: string, make: () => THREE.BufferGeometry) => {
  let g = geoCache.get(key);
  if (!g) {
    g = make();
    geoCache.set(key, g);
  }
  return g;
};
/** A rounded block w by d studs and `high` units tall, standing on the ground. */
const block = (w: number, high: number, d: number, grow = 0, lite = false) =>
  cached(`b${w}x${high}x${d}+${grow}${lite ? 'l' : ''}`, () => new RoundedBoxGeometry(w - GAP + grow, high - GAP / 2 + grow, d - GAP + grow, lite ? 1 : 4, Math.min(0.09, high / 3)).translate(0, high / 2, 0));

/** A flat outline pushed out to a solid, one stud deep, centred on the footprint. `points` are [along, up]. */
function profile(key: string, long: number, deep: number, draw: (s: THREE.Shape) => void) {
  return cached(key, () => {
    const s = new THREE.Shape();
    draw(s);
    return new THREE.ExtrudeGeometry(s, { depth: deep - GAP, bevelEnabled: false, curveSegments: 10 }).translate(-long / 2, 0, -(deep - GAP) / 2);
  });
}

/** Glossy moulded plastic. One material per colour and look, shared by every brick. */
const materials = new Map<string, THREE.Material>();
function plastic(hex: string, ghost: boolean, clear = false): THREE.Material {
  const key = `${hex}${ghost ? 'g' : ''}${clear ? 'c' : ''}`;
  let m = materials.get(key);
  if (!m) {
    const thin = ghost || clear;
    m = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(hex),
      roughness: clear ? 0.08 : 0.32,
      metalness: 0,
      clearcoat: 0.7,
      clearcoatRoughness: 0.25,
      transparent: thin,
      opacity: ghost ? 0.5 : clear ? 0.62 : 1,
      depthWrite: !ghost,
    });
    materials.set(key, m);
  }
  return m;
}
const glows = new Map<THREE.Material, THREE.Material>();
/** The same plastic, lit from inside: marks the piece in the hand. */
function glowing(m: THREE.Material): THREE.Material {
  let g = glows.get(m);
  if (!g) {
    g = m.clone();
    const lit = g as THREE.MeshPhysicalMaterial;
    if (lit.emissive) {
      lit.emissive = new THREE.Color(0xffffff);
      lit.emissiveIntensity = 0.38;
    }
    glows.set(m, g);
  }
  return g;
}
const guideLine = new THREE.LineBasicMaterial({ color: ui.ink, depthTest: false, transparent: true, opacity: 0.85 });
const haloMaterial = new THREE.MeshBasicMaterial({
  color: 0xffffff,
  side: THREE.BackSide,
});

/**
 * One piece, drawn from simple solids. Every kind is made here: bricks, plates and tiles are blocks
 * of different heights, round pieces are cylinders, slopes, arches and door frames are outlines
 * pushed out one stud deep, and wall elements are thin panels between two rails.
 */
function makeBrick(shape: Shape, look: 'solid' | 'ghost' | 'picked', lite = false): THREE.Group {
  const c = brickColors[shape.color];
  const group = new THREE.Group();
  const ghost = look === 'ghost';
  const material = plastic(c.top, ghost, isClear(shape.color));
  const kind = shape.kind ?? 'brick';
  const high = heightOf(shape) * UNIT_H;
  const { w, d } = shape;
  const add = (geo: THREE.BufferGeometry, x = 0, y = 0, z = 0, mat: THREE.Material = material) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = !ghost;
    m.receiveShadow = !ghost;
    group.add(m);
    return m;
  };
  // Thin and outlined pieces are drawn lying along x and turned when the piece runs along y.
  const alongX = w >= d;
  const long = Math.max(w, d);
  const turn = new THREE.Group();
  if (!alongX) turn.rotation.y = Math.PI / 2;
  const lay = (geo: THREE.BufferGeometry, x = 0, y = 0, z = 0, mat: THREE.Material = material) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = !ghost;
    m.receiveShadow = !ghost;
    turn.add(m);
  };

  if (kind === 'round' && w === d) {
    add(cached(`r${w}x${high}${lite ? 'l' : ''}`, () => new THREE.CylinderGeometry(w / 2 - GAP, w / 2 - GAP, high - GAP / 2, lite ? 14 : 32).translate(0, high / 2, 0)));
  } else if (kind === 'slope') {
    // The slope runs down along its face; the high edge is one stud deep (less on a short slope).
    const face = shape.face ?? 0;
    const run = face % 2 === 0 ? w : d;
    const wide = face % 2 === 0 ? d : w;
    const flat = run > 1 ? 1 : 0.25;
    const mesh = add(
      profile(`s${run}x${wide}`, run, wide, (s) => {
        s.moveTo(0, 0);
        s.lineTo(run - GAP, 0);
        s.lineTo(run - GAP, UNIT_H * 0.6);
        s.lineTo(flat, high - GAP / 2);
        s.lineTo(0, high - GAP / 2);
        s.closePath();
      }),
    );
    mesh.rotation.y = [0, -Math.PI / 2, Math.PI, Math.PI / 2][face];
  } else if (kind === 'arch' || kind === 'door') {
    const leg = kind === 'door' ? 0.4 : 1;
    const span = high - UNIT_H;
    lay(
      profile(`${kind}${long}`, long, 1, (s) => {
        s.moveTo(0, 0);
        s.lineTo(leg, 0);
        if (kind === 'arch') {
          s.lineTo(leg, 0.15);
          s.quadraticCurveTo(leg, span, long / 2, span);
          s.quadraticCurveTo(long - leg, span, long - leg, 0.15);
        } else {
          s.lineTo(leg, span);
          s.lineTo(long - leg, span);
        }
        s.lineTo(long - leg, 0);
        s.lineTo(long - GAP, 0);
        s.lineTo(long - GAP, high - GAP / 2);
        s.lineTo(0, high - GAP / 2);
        s.closePath();
      }),
    );
    group.add(turn);
  } else if (kind === 'panel' || kind === 'window') {
    // A rail below and above, one stud deep, and a thin wall (or a frame with a pane) between them.
    lay(block(long, UNIT_H, 1, 0, lite));
    lay(block(long, UNIT_H, 1, 0, lite), 0, high - UNIT_H);
    if (kind === 'panel') lay(cached(`p${long}x${high}`, () => new THREE.BoxGeometry(long - GAP, high - UNIT_H * 2, 0.34).translate(0, high / 2, 0)));
    else {
      for (const sx of [-1, 1]) lay(cached(`wp${high}`, () => new THREE.BoxGeometry(0.22, high - UNIT_H * 2, 0.5).translate(0, high / 2, 0)), sx * (long / 2 - 0.13));
      lay(cached(`wg${long}x${high}`, () => new THREE.BoxGeometry(long - 0.4, high - UNIT_H * 2, 0.08).translate(0, high / 2, 0)), 0, 0, 0, plastic('#BFE8FF', ghost, true));
    }
    group.add(turn);
  } else if (kind === 'wheel') {
    // A tyre with a pale hub, hanging under a small plate that grips like any other.
    lay(block(long, UNIT_H, 1, 0, lite), 0, high - UNIT_H);
    lay(cached('w-tyre', () => new THREE.CylinderGeometry(0.52, 0.52, 0.72, 28).rotateX(Math.PI / 2).translate(0, 0.52, 0)), 0, 0, 0, plastic('#2A2540', ghost));
    lay(cached('w-hub', () => new THREE.CylinderGeometry(0.27, 0.27, 0.8, 20).rotateX(Math.PI / 2).translate(0, 0.52, 0)), 0, 0, 0, plastic('#E8E5F0', ghost));
    group.add(turn);
  } else if (kind === 'fence') {
    for (let i = 0; i < long; i++) lay(cached(`fp${high}`, () => new THREE.BoxGeometry(0.24, high, 0.24).translate(0, high / 2, 0)), i + 0.5 - long / 2);
    for (const up of [0.35, 0.8]) lay(cached(`fr${long}`, () => new THREE.BoxGeometry(long - GAP, 0.14, 0.12)), 0, high * up);
    group.add(turn);
  } else {
    add(block(w, high, d, 0, lite));
  }

  if (hasStuds(shape)) {
    const round = kind === 'round' && w === d;
    for (let i = 0; i < w; i++) {
      for (let j = 0; j < d; j++) {
        // A 2x2 round piece carries its four studs a little closer to the middle.
        const pull = round && w > 1 ? 0.84 : 1;
        add(lite ? studLite : studGeo, (i + 0.5 - w / 2) * pull, high + STUD_H / 2 - GAP / 2, (j + 0.5 - d / 2) * pull);
      }
    }
  }
  if (ghost && (kind === 'brick' || kind === 'plate')) {
    // The piece in the air shows what is underneath: the tubes that grip the studs below.
    for (let i = 1; i < w; i++) for (let j = 1; j < d; j++) add(tubeGeo, i - w / 2, 0.15, j - d / 2, plastic(c.dark, true));
  }
  if (look === 'picked' && kind !== 'brick' && kind !== 'plate' && kind !== 'tile') {
    // A piece that is not a plain block (fence, window, arch, slope, round) glows instead: a block-shaped rim would stand around it like a white box.
    group.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) m.material = glowing(m.material as THREE.Material);
    });
  } else if (look === 'picked') {
    // A white rim around the brick in the hand, drawn as a slightly larger shell seen from inside.
    const halo = new THREE.Mesh(block(w, high, d, 0.22), haloMaterial);
    halo.userData.halo = true;
    group.add(halo);
  }
  group.position.set(shape.x + w / 2 - PLATE / 2, shape.z * UNIT_H, shape.y + d / 2 - PLATE / 2);
  group.userData.restY = shape.z * UNIT_H;
  group.userData.top = shape.z * UNIT_H + high;
  return group;
}

/**
 * Pieces of one shape and colour are drawn together, as one mesh with many places. The shape is
 * made once with `makeBrick`, its parts are melted into one solid per material, and that solid is
 * then stamped wherever such a piece stands. A world of 1,500 pieces is a few dozen draws.
 */
const stamps = new Map<string, { geo: THREE.BufferGeometry; material: THREE.Material }[]>();
const stampKey = (b: Shape, lite: boolean) => `${b.kind ?? 'brick'}|${b.w}|${b.d}|${b.kind === 'slope' ? (b.face ?? 0) : 0}|${b.color}|${lite ? 'l' : 'f'}`;
function stampOf(b: Shape, lite: boolean) {
  const key = stampKey(b, lite);
  let parts = stamps.get(key);
  if (!parts) {
    const one = makeBrick({ ...b, x: 0, y: 0, z: 0 }, 'solid', lite);
    one.position.set(0, 0, 0);
    one.updateMatrixWorld(true);
    const byMaterial = new Map<THREE.Material, THREE.BufferGeometry[]>();
    one.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      const g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
      g.applyMatrix4(mesh.matrixWorld);
      // Only what every solid has, so they can be joined.
      for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal') g.deleteAttribute(name);
      const list = byMaterial.get(mesh.material as THREE.Material) ?? [];
      list.push(g);
      byMaterial.set(mesh.material as THREE.Material, list);
    });
    parts = [...byMaterial].map(([material, list]) => ({ geo: mergeGeometries(list), material }));
    stamps.set(key, parts);
  }
  return parts;
}
/** Above this many pieces the plainer shapes are used, so phones keep up. */
const LITE_FROM = 300;
/** Above this many pieces they stop casting shadows: in so dense a world the shadows are hardly seen, and they cost as much as the pieces. */
const SHADOWS_TO = 800;

/** Meshes that draw all the given pieces, one per shape, colour and material. */
function stamped(list: (Shape & { id?: string })[], lite: boolean, shadows: boolean): THREE.InstancedMesh[] {
  const groups = new Map<string, (Shape & { id?: string })[]>();
  for (const b of list) {
    const key = stampKey(b, lite);
    const group = groups.get(key);
    if (group) group.push(b);
    else groups.set(key, [b]);
  }
  const out: THREE.InstancedMesh[] = [];
  const m = new THREE.Matrix4();
  for (const group of groups.values()) {
    const ids = group.map((b) => b.id);
    const tops = group.map((b) => topOf(b) * UNIT_H);
    for (const part of stampOf(group[0], lite)) {
      const mesh = new THREE.InstancedMesh(part.geo, part.material, group.length);
      group.forEach((b, i) => {
        m.setPosition(b.x + b.w / 2 - PLATE / 2, b.z * UNIT_H, b.y + b.d / 2 - PLATE / 2);
        mesh.setMatrixAt(i, m);
      });
      mesh.castShadow = shadows;
      mesh.receiveShadow = true;
      mesh.userData.ids = ids;
      mesh.userData.tops = tops;
      mesh.computeBoundingSphere();
      out.push(mesh);
    }
  }
  return out;
}
const clearStamped = (group: THREE.Group) => {
  for (const old of group.children) (old as Partial<THREE.InstancedMesh>).dispose?.();
  group.clear();
};

/** A soft round shadow under the plate, painted once. */
/** A piece of scenery: bricks given as [dx, dy, layer, w, d, colour] from its corner. */
type Prop = [number, number, number, number, number, keyof typeof brickColors][];
export type SceneryKind = 'journey' | 'rescue' | 'jungle' | 'pond' | 'ice';

const TREE: Prop = [[1, 1, 0, 1, 1, 'brown'], [1, 1, 1, 1, 1, 'brown'], [0, 0, 2, 3, 3, 'green'], [1, 1, 3, 1, 1, 'green']];
const PINE: Prop = [[1, 1, 0, 1, 1, 'brown'], [0, 0, 1, 3, 3, 'green'], [0, 1, 2, 3, 1, 'green'], [1, 1, 3, 1, 1, 'white']];
const PALM: Prop = [[1, 1, 0, 1, 1, 'brown'], [1, 1, 1, 1, 1, 'brown'], [1, 1, 2, 1, 1, 'brown'], [0, 1, 3, 3, 1, 'green'], [1, 0, 4, 1, 3, 'green']];
const HOUSE: Prop = [[0, 0, 0, 3, 3, 'red'], [0, 0, 1, 3, 3, 'white'], [0, 0, 2, 3, 3, 'blue']];
const STATION: Prop = [[0, 0, 0, 3, 3, 'white'], [0, 0, 1, 3, 3, 'red'], [1, 1, 2, 1, 1, 'yellow']];
const SNOWMAN: Prop = [[0, 0, 0, 2, 2, 'white'], [0, 0, 1, 2, 2, 'white'], [0, 0, 2, 1, 1, 'orange']];
const ICEBERG: Prop = [[0, 0, 0, 3, 2, 'white'], [0, 0, 1, 2, 2, 'blue'], [0, 0, 2, 1, 1, 'white']];
const REEDS: Prop = [[0, 0, 0, 1, 1, 'green'], [0, 0, 1, 1, 1, 'green'], [0, 0, 2, 1, 1, 'brown'], [2, 1, 0, 1, 1, 'green'], [2, 1, 1, 1, 1, 'brown']];
const BUSH: Prop = [[0, 0, 0, 2, 2, 'green']];
const FLOWER = (c: keyof typeof brickColors): Prop => [[0, 0, 0, 1, 1, 'green'], [0, 0, 1, 1, 1, c]];
const LILY: Prop = [[0, 0, 0, 2, 2, 'green'], [0, 0, 1, 1, 1, 'purple']];
const CONE: Prop = [[0, 0, 0, 1, 1, 'orange'], [0, 0, 1, 1, 1, 'white']];
const DRIFT: Prop = [[0, 0, 0, 2, 2, 'white']];
const CRYSTAL: Prop = [[0, 0, 0, 1, 1, 'blue'], [0, 0, 1, 1, 1, 'blue']];

const SCENERY: Record<SceneryKind, { ground: string; tall: Prop[]; low: Prop[] }> = {
  journey: { ground: '#CFE8B4', tall: [TREE, TREE, PINE], low: [FLOWER('red'), BUSH, FLOWER('yellow')] },
  rescue: { ground: '#D5D2DC', tall: [HOUSE, STATION, TREE], low: [CONE, BUSH, CONE] },
  jungle: { ground: '#9ED39A', tall: [PALM, TREE, PALM], low: [BUSH, FLOWER('purple'), FLOWER('orange')] },
  pond: { ground: '#A9D3EE', tall: [REEDS, TREE, REEDS], low: [LILY, FLOWER('yellow'), LILY] },
  ice: { ground: '#EDF5FB', tall: [PINE, ICEBERG, SNOWMAN], low: [DRIFT, CRYSTAL, DRIFT] },
};

function groundShadow(plate: number): THREE.Mesh {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const g = canvas.getContext('2d')!;
  const fade = g.createRadialGradient(size / 2, size / 2, size * 0.18, size / 2, size / 2, size / 2);
  fade.addColorStop(0, 'rgba(42,37,66,0.30)');
  fade.addColorStop(1, 'rgba(42,37,66,0)');
  g.fillStyle = fade;
  g.fillRect(0, 0, size, size);
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(plate * 2.1, plate * 2.1),
    new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(canvas),
      transparent: true,
      depthWrite: false,
    }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = -0.62;
  return mesh;
}

/** A Brickling in 3D: a small brick with a face, the story's characters. */
function makeBrickling(tint: keyof typeof brickColors, hat?: Actor['hat']): THREE.Group {
  const c = brickColors[tint];
  const group = new THREE.Group();
  const body = plastic(c.top, false);
  const torso = new THREE.Mesh(new RoundedBoxGeometry(0.86, 0.8, 0.66, 4, 0.16), body);
  torso.position.y = 0.4;
  torso.castShadow = true;
  group.add(torso);
  for (const sx of [-0.2, 0.2]) {
    const stud = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.14, 18), body);
    stud.position.set(sx, 0.86, 0);
    stud.castShadow = true;
    group.add(stud);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    eye.position.set(sx * 0.95, 0.5, 0.31);
    eye.scale.z = 0.5;
    group.add(eye);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), new THREE.MeshBasicMaterial({ color: ui.ink }));
    pupil.position.set(sx * 0.95 + 0.015, 0.49, 0.37);
    pupil.scale.z = 0.5;
    group.add(pupil);
    const cheek = new THREE.Mesh(new THREE.CircleGeometry(0.07, 14), new THREE.MeshBasicMaterial({ color: c.stud }));
    cheek.position.set(sx * 1.55, 0.3, 0.335);
    group.add(cheek);
  }
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.028, 8, 16, Math.PI), new THREE.MeshBasicMaterial({ color: ui.ink }));
  smile.position.set(0, 0.33, 0.335);
  smile.rotation.z = Math.PI;
  group.add(smile);
  if (hat === 'fire') {
    // A round red helmet with a brim and a yellow badge.
    const red = plastic(brickColors.red.top, false);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.47, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), red);
    dome.position.y = 0.78;
    dome.scale.y = 0.72;
    dome.castShadow = true;
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.07, 28), red);
    brim.position.y = 0.8;
    const badge = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.05, 6), new THREE.MeshBasicMaterial({ color: brickColors.yellow.top }));
    badge.rotation.x = Math.PI / 2;
    badge.position.set(0, 0.96, 0.4);
    group.add(dome, brim, badge);
  } else if (hat === 'police') {
    // A flat navy cap with a peak and a gold badge.
    const navy = plastic('#2B3A8C', false);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.44, 0.24, 28), navy);
    cap.position.y = 0.92;
    cap.castShadow = true;
    const peak = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.05, 24, 1, false, -Math.PI / 2, Math.PI), plastic('#1B2456', false));
    peak.rotation.y = Math.PI / 2;
    peak.position.set(0, 0.82, 0.3);
    const badge = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.05, 5), new THREE.MeshBasicMaterial({ color: brickColors.yellow.top }));
    badge.rotation.x = Math.PI / 2;
    badge.position.set(0, 0.93, 0.47);
    group.add(cap, peak, badge);
  }
  if (hat === 'gorilla' || hat === 'monkey') {
    // A lighter muzzle, round ears, and arms (long and strong for the gorilla) or a curly tail (monkey).
    const pale = new THREE.MeshBasicMaterial({ color: hat === 'gorilla' ? '#8A84A3' : '#F3D3A2' });
    const muzzle = new THREE.Mesh(new THREE.CircleGeometry(0.21, 20), pale);
    muzzle.position.set(0, 0.31, 0.332);
    muzzle.scale.y = 0.72;
    group.add(muzzle);
    for (const sx of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(hat === 'monkey' ? 0.17 : 0.11, 14, 10), body);
      ear.position.set(sx * 0.47, hat === 'monkey' ? 0.58 : 0.66, 0);
      ear.scale.x = 0.6;
      ear.castShadow = true;
      group.add(ear);
      if (hat === 'gorilla') {
        const arm = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.62, 0.3, 3, 0.1), body);
        arm.position.set(sx * 0.56, 0.3, 0.05);
        arm.castShadow = true;
        group.add(arm);
      }
    }
    if (hat === 'monkey') {
      const tail = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.05, 8, 18, Math.PI * 1.4), body);
      tail.position.set(0.42, 0.42, -0.32);
      tail.rotation.y = Math.PI / 2;
      group.add(tail);
    }
  }
  if (hat === 'duck' || hat === 'penguin') {
    // A flat orange beak over the smile; the penguin also has a white tummy and little wings.
    const orange = plastic(brickColors.orange.top, false);
    const beak = new THREE.Mesh(new RoundedBoxGeometry(hat === 'duck' ? 0.34 : 0.2, 0.1, 0.24, 3, 0.045), orange);
    beak.position.set(0, 0.36, 0.42);
    beak.castShadow = true;
    group.add(beak);
    if (hat === 'penguin') {
      const tummy = new THREE.Mesh(new THREE.CircleGeometry(0.3, 24), new THREE.MeshBasicMaterial({ color: '#FFFFFF' }));
      tummy.position.set(0, 0.24, 0.332);
      tummy.scale.y = 0.75;
      group.add(tummy);
      for (const sx of [-1, 1]) {
        const wing = new THREE.Mesh(new RoundedBoxGeometry(0.12, 0.46, 0.3, 3, 0.05), body);
        wing.position.set(sx * 0.48, 0.36, 0);
        wing.rotation.z = sx * -0.25;
        wing.castShadow = true;
        group.add(wing);
      }
    } else {
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.3, 10), body);
      tail.position.set(0, 0.5, -0.4);
      tail.rotation.x = -0.9;
      group.add(tail);
    }
  }
  if (hat === 'cat' || hat === 'rabbit') {
    // Pointed ears and whiskers for the kitten; long ears with a pink inside and a round tail for the rabbit.
    const pink = new THREE.MeshBasicMaterial({ color: '#F7A8B8' });
    for (const sx of [-1, 1]) {
      const ear = hat === 'cat' ? new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.3, 4), body) : new THREE.Mesh(new RoundedBoxGeometry(0.17, 0.62, 0.1, 3, 0.05), body);
      ear.position.set(sx * 0.26, hat === 'cat' ? 0.93 : 1.1, 0);
      ear.rotation.z = sx * (hat === 'cat' ? -0.15 : -0.12);
      ear.castShadow = true;
      group.add(ear);
      if (hat === 'rabbit') {
        const inner = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 0.42), pink);
        inner.position.set(sx * 0.26, 1.1, 0.052);
        inner.rotation.z = ear.rotation.z;
        group.add(inner);
      } else {
        for (const dy of [-0.04, 0.04]) {
          const whisker = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.02), new THREE.MeshBasicMaterial({ color: ui.ink }));
          whisker.position.set(sx * 0.3, 0.33 + dy, 0.336);
          whisker.rotation.z = sx * dy * 4;
          group.add(whisker);
        }
      }
    }
    const nose = new THREE.Mesh(new THREE.CircleGeometry(0.045, 12), pink);
    nose.position.set(0, 0.4, 0.337);
    group.add(nose);
    const tail = hat === 'cat' ? new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.05, 8, 18, Math.PI), body) : new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), new THREE.MeshBasicMaterial({ color: '#FFFFFF' }));
    if (hat === 'cat') {
      tail.position.set(0.3, 0.5, -0.33);
      tail.rotation.y = Math.PI / 2;
    } else tail.position.set(0, 0.25, -0.38);
    group.add(tail);
  }
  group.userData.glides = hat === 'penguin';
  group.scale.setScalar(hat === 'gorilla' ? 1.85 : 1.45);
  return group;
}

/**
 * Turki, the mascot, as a little brick figure: skin-tone head with the same friendly face,
 * teal thobe, white ghutra and black agal, after the person's own drawing (assets/mascot).
 */
function makeTorki(): THREE.Group {
  const group = new THREE.Group();
  const head = makeBrickling('orange');
  head.scale.setScalar(1);
  for (const part of [...head.children] as THREE.Mesh[]) {
    if (part.geometry instanceof THREE.CylinderGeometry) head.remove(part);
    else if (part.geometry instanceof RoundedBoxGeometry) part.material = plastic('#DF9473', false);
    else if (part.geometry instanceof THREE.CircleGeometry) part.material = new THREE.MeshBasicMaterial({ color: '#D46E5A' });
  }
  head.position.y = 0.42;
  group.add(head);

  const teal = plastic('#51B5C1', false);
  const thobe = new THREE.Mesh(new RoundedBoxGeometry(0.76, 0.52, 0.56, 4, 0.14), teal);
  thobe.position.y = 0.26;
  thobe.castShadow = true;
  group.add(thobe);
  for (const sx of [-1, 1]) {
    const arm = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.3, 0.2, 3, 0.07), teal);
    arm.position.set(sx * 0.44, 0.3, 0.04);
    arm.rotation.z = sx * 0.3;
    arm.castShadow = true;
    group.add(arm);
    const shoe = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.1, 0.3, 2, 0.045), plastic('#FFFFFF', false));
    shoe.position.set(sx * 0.17, 0.05, 0.2);
    group.add(shoe);
  }

  const white = plastic('#FFFFFF', false);
  const cap = new THREE.Mesh(new RoundedBoxGeometry(0.96, 0.26, 0.76, 4, 0.12), white);
  cap.position.y = 1.2;
  cap.castShadow = true;
  const back = new THREE.Mesh(new RoundedBoxGeometry(0.96, 0.78, 0.12, 3, 0.05), white);
  back.position.set(0, 0.88, -0.35);
  back.castShadow = true;
  group.add(cap, back);
  for (const sx of [-1, 1]) {
    const drape = new THREE.Mesh(new RoundedBoxGeometry(0.1, 0.7, 0.56, 3, 0.045), white);
    drape.position.set(sx * 0.47, 0.9, -0.08);
    drape.castShadow = true;
    group.add(drape);
  }
  const cord = plastic('#1E143E', false);
  for (const [r, y] of [
    [0.36, 1.33],
    [0.33, 1.4],
  ]) {
    const agal = new THREE.Mesh(new THREE.TorusGeometry(r, 0.045, 10, 28), cord);
    agal.rotation.x = Math.PI / 2;
    agal.position.y = y;
    agal.scale.y = 0.82;
    group.add(agal);
  }
  group.scale.setScalar(1.4);
  return group;
}

/** A round grey rock. */
function makeRock(): THREE.Group {
  const group = new THREE.Group();
  const stone = new THREE.MeshStandardMaterial({ color: '#9A96A8', roughness: 0.9, flatShading: true });
  const big = new THREE.Mesh(new THREE.DodecahedronGeometry(0.62, 1), stone);
  big.position.y = 0.5;
  big.scale.y = 0.85;
  big.castShadow = true;
  group.add(big);
  return group;
}

/** A golden star to pick up: it floats and turns. */
function makeGem(): THREE.Group {
  const group = new THREE.Group();
  const gold = new THREE.MeshStandardMaterial({ color: '#FFD23F', emissive: '#F5A300', emissiveIntensity: 0.55, roughness: 0.25, metalness: 0.2, flatShading: true });
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.5, 0), gold);
  gem.position.y = 0.95;
  gem.scale.y = 1.25;
  gem.castShadow = true;
  const glow = new THREE.Mesh(new THREE.CircleGeometry(0.44, 20), new THREE.MeshBasicMaterial({ color: '#FFE98A', transparent: true, opacity: 0.55 }));
  glow.rotation.x = -Math.PI / 2;
  glow.position.y = 0.03;
  group.add(gem, glow);
  group.userData.spin = gem;
  return group;
}

const SPARK_COLOURS: Record<EffectKind, string[]> = {
  confetti: ['#F0603A', '#FFD23F', '#4FB4F0', '#5CC98B', '#B07CE8', '#FFFFFF'],
  sparkle: ['#FFD23F', '#FFF3B0', '#FFFFFF'],
  dust: ['#B9B4C6', '#D9D5E2', '#8F8AA0'],
  splash: ['#4FB4F0', '#BFE8FF', '#FFFFFF'],
};
const sparkGeo = new THREE.BoxGeometry(0.16, 0.16, 0.16);
const sparkMaterials = new Map<string, THREE.MeshBasicMaterial>();
const sparkMaterial = (hex: string) => {
  if (!sparkMaterials.has(hex)) sparkMaterials.set(hex, new THREE.MeshBasicMaterial({ color: hex }));
  return sparkMaterials.get(hex)!;
};

/** A clear block of ice. */
function makeIce(): THREE.Group {
  const group = new THREE.Group();
  const ice = new THREE.MeshPhysicalMaterial({ color: '#BFE8FF', roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.72 });
  const cube = new THREE.Mesh(new RoundedBoxGeometry(0.96, 1.3, 0.96, 3, 0.12), ice);
  cube.position.y = 0.65;
  cube.castShadow = true;
  group.add(cube);
  return group;
}

/** A coiled rope with a knot: the vine ladder, still tied up. */
function makeRope(): THREE.Group {
  const group = new THREE.Group();
  const hemp = plastic('#C9924E', false);
  for (let i = 0; i < 3; i++) {
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.34 - i * 0.03, 0.09, 10, 24), hemp);
    coil.rotation.x = Math.PI / 2;
    coil.position.y = 0.1 + i * 0.15;
    coil.castShadow = true;
    group.add(coil);
  }
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), plastic(brickColors.green.top, false));
  knot.position.y = 0.6;
  group.add(knot);
  return group;
}

/** A friendly flame: three soft cones. */
function makeFire(): THREE.Group {
  const group = new THREE.Group();
  const cone = (r: number, h: number, colour: string, x = 0, z = 0) => {
    const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 14), new THREE.MeshBasicMaterial({ color: colour }));
    m.position.set(x, h / 2, z);
    group.add(m);
  };
  cone(0.42, 1.15, '#F0603A');
  cone(0.3, 0.8, '#F8A13A', 0.06, 0.1);
  cone(0.17, 0.5, '#FFE066', 0.04, 0.2);
  cone(0.2, 0.6, '#F0603A', -0.3, -0.05);
  cone(0.2, 0.55, '#F8A13A', 0.32, -0.1);
  return group;
}

function wheels(group: THREE.Group, spots: [number, number][], r = 0.2) {
  const tyre = plastic('#2A2540', false);
  for (const [x, z] of spots) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.16, 18), tyre);
    w.rotation.z = Math.PI / 2;
    w.position.set(x, r, z);
    w.castShadow = true;
    group.add(w);
  }
}

/** A small round car, nose towards +z. */
function makeCar(tint: keyof typeof brickColors): THREE.Group {
  const group = new THREE.Group();
  const body = new THREE.Mesh(new RoundedBoxGeometry(0.82, 0.42, 1.5, 4, 0.16), plastic(brickColors[tint].top, false));
  body.position.y = 0.42;
  body.castShadow = true;
  const cabin = new THREE.Mesh(new RoundedBoxGeometry(0.7, 0.36, 0.72, 4, 0.14), plastic('#DDF1FF', false));
  cabin.position.set(0, 0.76, -0.08);
  cabin.castShadow = true;
  group.add(body, cabin);
  for (const sx of [-0.24, 0.24]) {
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10), new THREE.MeshBasicMaterial({ color: '#FFF3B0' }));
    lamp.position.set(sx, 0.46, 0.75);
    group.add(lamp);
  }
  wheels(group, [
    [-0.42, 0.46],
    [0.42, 0.46],
    [-0.42, -0.46],
    [0.42, -0.46],
  ]);
  return group;
}

/** The fire truck the child's bricks turn into: red, white cab, blue light, yellow ladder. Nose towards +z. */
function makeTruck(): THREE.Group {
  const group = new THREE.Group();
  const red = plastic(brickColors.red.top, false);
  const base = new THREE.Mesh(new RoundedBoxGeometry(1.0, 0.5, 2.3, 4, 0.14), red);
  base.position.y = 0.5;
  base.castShadow = true;
  const back = new THREE.Mesh(new RoundedBoxGeometry(0.96, 0.5, 1.15, 4, 0.14), red);
  back.position.set(0, 0.98, -0.55);
  back.castShadow = true;
  const cab = new THREE.Mesh(new RoundedBoxGeometry(0.96, 0.56, 0.95, 4, 0.16), plastic(brickColors.white.top, false));
  cab.position.set(0, 1.0, 0.62);
  cab.castShadow = true;
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.28), new THREE.MeshBasicMaterial({ color: '#8FD0F5' }));
  glass.position.set(0, 1.05, 1.1);
  const light = new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.16, 0.2, 3, 0.07), new THREE.MeshBasicMaterial({ color: brickColors.blue.top }));
  light.position.set(0, 1.36, 0.62);
  const ladder = new THREE.Mesh(new RoundedBoxGeometry(0.3, 0.1, 1.5, 2, 0.04), plastic(brickColors.yellow.top, false));
  ladder.position.set(0, 1.3, -0.5);
  ladder.rotation.x = 0.08;
  group.add(base, back, cab, glass, light, ladder);
  wheels(
    group,
    [
      [-0.5, 0.72],
      [0.5, 0.72],
      [-0.5, -0.72],
      [0.5, -0.72],
    ],
    0.26,
  );
  group.scale.setScalar(1.15);
  return group;
}

function makeActor(a: Actor): THREE.Group {
  const kind = a.kind ?? 'brickling';
  const group = kind === 'gem' ? makeGem() : kind === 'ice' ? makeIce() : kind === 'rock' ? makeRock() : kind === 'rope' ? makeRope() : kind === 'fire' ? makeFire() : kind === 'car' ? makeCar(a.tint) : kind === 'truck' ? makeTruck() : a.hat === 'torki' ? makeTorki() : makeBrickling(a.tint, a.hat);
  group.userData.kind = kind;
  if (kind === 'rock' || kind === 'car') group.userData.glides = true;
  if (a.small) group.scale.multiplyScalar(0.75);
  return group;
}

const waterMaterial = new THREE.MeshPhysicalMaterial({
  color: 0x4fb4f0,
  roughness: 0.08,
  clearcoat: 1,
  transparent: true,
  opacity: 0.88,
});
const waterGeo = new THREE.BoxGeometry(1.001, 0.34, 1.001);
const groundGeo = new THREE.BoxGeometry(1.001, 0.25, 1.001);
const groundMaterial = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 });

export class BrickScene {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(38, 1, 0.1, 200);
  /** Everything that stands on the table. Shifted so that stud (0,0) is the table's corner whatever its size. */
  private world = new THREE.Group();
  /** Pieces in the hand or still falling: drawn one by one. */
  private bricks = new THREE.Group();
  /** All the other pieces: drawn in batches, one mesh per shape and colour. */
  private batch = new THREE.Group();
  private ground = new THREE.Group();
  private sky!: THREE.HemisphereLight;
  private sun!: THREE.DirectionalLight;
  private painting = false;
  private focus = new THREE.Vector2(0, 0);
  private home0 = 23;
  private terrain = new THREE.Group();
  private water = new THREE.Group();
  private scenery = new THREE.Group();
  private actors = new THREE.Group();
  private sparks = new THREE.Group();
  private sparkList: { mesh: THREE.Mesh; v: THREE.Vector3; born: number; life: number }[] = [];
  private walks = new Map<
    string,
    {
      path: { x: number; y: number; layer: number }[];
      began: number;
      /** Milliseconds for one step. */
      pace?: number;
      done: () => void;
    }
  >();
  private lastSpark = 0;
  private landTop = 0;
  private ghost = new THREE.Group();
  /** Guided building: the places where the piece in the hand may go. */
  private guides = new THREE.Group();
  private guideSpots: THREE.Vector3[] = [];
  /** A finished model turns once around and hops for joy, from this moment. */
  private party = 0;
  private partyAngle = 0;
  private plate: THREE.Mesh;
  private ray = new THREE.Raycaster();
  private events: SceneEvents = {};
  private angle = 0.6;
  private tilt = 0.62;
  private distance = 23;
  private targetY = 2;
  private swing: { from: number; to: number; began: number } | null = null;
  private frame = 0;
  private dirty = true;
  /** For keepSmooth: how far the drawing was eased, and how long the last pictures took. */
  private ease = 0;
  private slow = 0;
  private watched = 0;
  private drawn = 0;
  private lastDrawn = 0;
  private disposed = false;
  private pointers = new Map<number, { x: number; y: number }>();
  private dragStart: { x: number; y: number; moved: boolean } | null = null;
  private pinch = 0;
  private drops = new Map<string, number>();
  private dragging: { id: string; active: boolean } | null = null;
  private cleanup: (() => void)[] = [];

  constructor(
    private canvas: HTMLCanvasElement,
    private size = PLATE,
  ) {
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
    });
    this.renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 1.0;

    // Soft studio light all around, so the plastic picks up gentle highlights.
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.3;
    pmrem.dispose();

    this.sky = new THREE.HemisphereLight(0xffffff, 0xf3e6cf, 0.9);
    this.scene.add(this.sky);
    const sun = new THREE.DirectionalLight(0xfff4e0, 2.3);
    this.sun = sun;
    sun.position.set(-10, 24, 13);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.radius = 5;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.03;
    const cam = sun.shadow.camera;
    cam.left = cam.bottom = -size;
    cam.right = cam.top = size;
    cam.far = 70 + size;
    this.scene.add(sun);

    // The plate: a thick rounded slab with a stud on every cell.
    const plateMaterial = plastic('#63C79A', false);
    const slab = new THREE.Mesh(new RoundedBoxGeometry(size + 0.7, 0.6, size + 0.7, 4, 0.18), plateMaterial);
    slab.position.y = -0.3;
    slab.receiveShadow = true;
    this.plate = slab;
    this.scene.add(slab, groundShadow(size));
    const big = size > PLATE;
    const studs = new THREE.InstancedMesh(big ? studLite : studGeo, plateMaterial, size * size);
    const m = new THREE.Matrix4();
    for (let i = 0; i < size; i++) {
      for (let j = 0; j < size; j++) {
        m.setPosition(i + 0.5 - size / 2, STUD_H / 2, j + 0.5 - size / 2);
        studs.setMatrixAt(i * size + j, m);
      }
    }
    studs.receiveShadow = true;
    studs.castShadow = !big;
    this.scene.add(studs);
    // Pieces are placed as on the small table; the whole lot is slid so the corners meet on a bigger one.
    this.world.position.set(-(size - PLATE) / 2, 0, -(size - PLATE) / 2);
    this.world.add(this.scenery, this.terrain, this.ground, this.water, this.batch, this.bricks, this.ghost, this.guides, this.actors, this.sparks);
    this.scene.add(this.world);
    if (big) {
      // A big world opens close to its middle; the child travels from there.
      this.home0 = 30;
      this.distance = this.home0;
    }

    this.listen();
    this.loop();
  }

  setEvents(events: SceneEvents) {
    this.events = events;
  }

  /** `dropId` names a brick that was just put down: it falls the last bit and settles. */
  setBricks(list: Brick[], pickedId?: string | null, dropId?: string | null) {
    this.bricks.clear();
    clearStamped(this.batch);
    if (dropId) this.drops.set(dropId, performance.now());
    const lite = list.length >= LITE_FROM;
    let top = 0;
    const still: Brick[] = [];
    for (const b of list) {
      top = Math.max(top, topOf(b));
      if (b.id === pickedId || this.drops.has(b.id)) {
        const mesh = makeBrick(b, b.id === pickedId ? 'picked' : 'solid', lite);
        mesh.userData.brickId = b.id;
        this.bricks.add(mesh);
      } else still.push(b);
    }
    for (const mesh of stamped(still, lite, list.length < SHADOWS_TO)) this.batch.add(mesh);
    if (this.size === PLATE) {
      // Keep tall builds in view.
      top = Math.max(top, this.landTop) / BRICK;
      this.targetY = Math.max(2, (top * LAYER) / 2);
      this.distance = Math.max(this.distance, 21 + top * 1.6);
    }
    this.dirty = true;
  }

  /** Land that belongs to the place: drawn like bricks, but it stays put. */
  setTerrain(list: Brick[]) {
    clearStamped(this.terrain);
    this.landTop = list.reduce((top, b) => Math.max(top, topOf(b)), 0);
    // Big pieces of ground carry hundreds of studs: the plainer ones will do.
    const lite = list.some((b) => b.w * b.d > 64);
    for (const mesh of stamped(list, lite, true)) this.terrain.add(mesh);
    this.dirty = true;
  }

  /**
   * Scenery around the plate, built from bricks so it belongs to the same world. It sits on a
   * wide base outside the play area: nothing there can be touched, and the tall things stand
   * on the far sides so they never hide the building spot.
   */
  setScenery(kind: SceneryKind | null) {
    clearStamped(this.scenery);
    if (kind) {
      const look = SCENERY[kind];
      const base = new THREE.Mesh(new RoundedBoxGeometry(this.size + 11, 0.5, this.size + 11, 4, 0.2), plastic(look.ground, false));
      base.position.set((this.size - PLATE) / 2, -0.25, (this.size - PLATE) / 2);
      base.receiveShadow = true;
      this.scenery.add(base);
      const shapes: Shape[] = [];
      const place = (spots: [number, number][], props: Prop[]) =>
        spots.forEach(([x, y], i) => {
          for (const [dx, dy, z, w, d, color] of props[i % props.length]) shapes.push({ x: x + dx, y: y + dy, z: z * BRICK, w, d, color });
        });
      // Tall things along the two far sides, low things along the two near sides, every five studs.
      const n = this.size;
      const steps = (from: number, to: number) => Array.from({ length: Math.max(0, Math.ceil((to - from) / 5)) }, (_, i) => from + i * 5);
      place([...steps(-5, n).map((y) => [-5, y] as [number, number]), ...steps(0, n).map((x) => [x, -5] as [number, number])], look.tall);
      place([...steps(1, n).map((y) => [n + 2, y] as [number, number]), ...steps(2, n - 4).map((x) => [x, n + 2] as [number, number])], look.low);
      for (const mesh of stamped(shapes, this.size > PLATE, true)) this.scenery.add(mesh);
      this.scenery.position.y = -0.42;
    }
    this.dirty = true;
  }

  /** Studs of ground painted in a colour: sand, snow, road. Drawn flat, covering the studs. */
  setGround(cells: { x: number; y: number; layer: number; color: keyof typeof brickColors }[]) {
    clearStamped(this.ground);
    if (cells.length > 0) {
      const mesh = new THREE.InstancedMesh(groundGeo, groundMaterial, cells.length);
      const m = new THREE.Matrix4();
      const tint = new THREE.Color();
      cells.forEach((c, i) => {
        m.setPosition(c.x + 0.5 - PLATE / 2, c.layer * UNIT_H + 0.12, c.y + 0.5 - PLATE / 2);
        mesh.setMatrixAt(i, m);
        mesh.setColorAt(i, tint.set(brickColors[c.color].top));
      });
      mesh.receiveShadow = true;
      this.ground.add(mesh);
    }
    this.dirty = true;
  }

  /** While painting, a finger dragged over the table paints instead of turning it. */
  setPainting(on: boolean) {
    this.painting = on;
  }

  /** Day or night: at night the light is low and blue, and the see-through yellow pieces glow like lamps. */
  setNight(on: boolean) {
    this.sun.intensity = on ? 0.5 : 2.3;
    this.sun.color.set(on ? 0x9fb4ff : 0xfff4e0);
    this.sky.intensity = on ? 0.32 : 0.9;
    this.sky.color.set(on ? 0x7f8fd9 : 0xffffff);
    this.scene.environmentIntensity = on ? 0.08 : 0.3;
    const lamp = plastic(brickColors.clearYellow.top, false, true) as THREE.MeshPhysicalMaterial;
    lamp.emissive.set(on ? 0xffd75a : 0x000000);
    lamp.emissiveIntensity = on ? 1.4 : 0;
    this.dirty = true;
  }

  /** A picture of the table as it looks now, as a PNG. */
  snapshot(): string {
    this.placeCamera();
    this.renderer.render(this.scene, this.camera);
    return this.canvas.toDataURL('image/png');
  }

  setWater(cells: { x: number; y: number }[]) {
    this.water.clear();
    if (cells.length === 0) return;
    const mesh = new THREE.InstancedMesh(waterGeo, waterMaterial, cells.length);
    const m = new THREE.Matrix4();
    cells.forEach((c, i) => {
      m.setPosition(c.x + 0.5 - PLATE / 2, 0.17, c.y + 0.5 - PLATE / 2);
      mesh.setMatrixAt(i, m);
    });
    mesh.receiveShadow = true;
    this.water.add(mesh);
    this.dirty = true;
  }

  private actorPlace(a: { x: number; y: number; layer: number }) {
    return new THREE.Vector3(a.x + 0.5 - PLATE / 2, a.layer * UNIT_H + (a.layer > 0 ? STUD_H * 0.6 : STUD_H), a.y + 0.5 - PLATE / 2);
  }

  /** Put the characters where they stand. A character that is walking keeps walking. */
  setActors(list: Actor[]) {
    for (const a of list) {
      let mesh = this.actors.children.find((c) => c.userData.actorId === a.id);
      if (!mesh) {
        mesh = makeActor(a);
        mesh.userData.actorId = a.id;
        this.actors.add(mesh);
      }
      mesh.userData.sway = a.sway ?? 0;
      mesh.userData.home = this.actorPlace(a);
      const was = mesh.userData.at as { x: number; y: number; layer: number } | undefined;
      mesh.userData.at = { x: a.x, y: a.y, layer: a.layer };
      if (a.moves && was && Math.abs(was.x - a.x) + Math.abs(was.y - a.y) === 1) {
        // One cell on: hop there instead of jumping.
        this.walks.set(a.id, { path: [was, { x: a.x, y: a.y, layer: a.layer }], began: performance.now(), pace: a.pace, done: () => {} });
      } else if (a.moves && was && (was.x !== a.x || was.y !== a.y)) {
        this.walks.delete(a.id);
        mesh.position.copy(this.actorPlace(a));
      } else if (!this.walks.has(a.id)) mesh.position.copy(this.actorPlace(a));
    }
    for (const c of [...this.actors.children]) {
      if (!list.some((a) => a.id === c.userData.actorId)) this.actors.remove(c);
    }
    this.dirty = true;
  }

  /** Send a character hopping along a path, one cell per hop. */
  walk(actorId: string, path: { x: number; y: number; layer: number }[], done: () => void) {
    if (path.length < 2) return done();
    this.walks.set(actorId, { path, began: performance.now(), done });
    this.dirty = true;
  }

  /** A little shower of bits: confetti for a win, sparkles for a star, dust for a bump, drops for a splash. */
  burst(at: { x: number; y: number; layer: number }, kind: EffectKind) {
    const colours = SPARK_COLOURS[kind];
    const origin = this.actorPlace(at);
    const many = kind === 'confetti' ? 46 : 18;
    for (let i = 0; i < many; i++) {
      const mesh = new THREE.Mesh(sparkGeo, sparkMaterial(colours[i % colours.length]));
      mesh.position.copy(origin).add(new THREE.Vector3(0, 0.6, 0));
      const turn = Math.random() * Math.PI * 2;
      const out = kind === 'confetti' ? 1.6 + Math.random() * 2.6 : 0.8 + Math.random() * 1.6;
      const up = kind === 'dust' ? 1.2 + Math.random() * 1.5 : kind === 'confetti' ? 5 + Math.random() * 4 : 3 + Math.random() * 2.5;
      this.sparks.add(mesh);
      this.sparkList.push({ mesh, v: new THREE.Vector3(Math.cos(turn) * out, up, Math.sin(turn) * out), born: performance.now(), life: kind === 'confetti' ? 1500 : 800 });
    }
    this.dirty = true;
  }

  setGhost(shape: Shape | null) {
    this.ghost.clear();
    if (shape) this.ghost.add(makeBrick(shape, 'ghost'));
    this.dirty = true;
  }

  /**
   * Mark the places where a piece may go: the piece itself, see-through, with an outline that is
   * drawn over everything, so a place behind the build is never lost. While places are marked a touch chooses one of them.
   */
  setGuides(list: Shape[]) {
    this.guides.clear();
    this.guideSpots = list.map((s) => new THREE.Vector3(s.x + s.w / 2 - this.size / 2, (s.z + heightOf(s) / 2) * UNIT_H, s.y + s.d / 2 - this.size / 2));
    for (const s of list) {
      const mark = makeBrick(s, 'ghost');
      const high = heightOf(s) * UNIT_H;
      const edges = new THREE.LineSegments(
        cached(`g${s.w}x${high}x${s.d}`, () => new THREE.EdgesGeometry(new THREE.BoxGeometry(s.w - GAP, high, s.d - GAP).translate(0, high / 2, 0))),
        guideLine,
      );
      edges.renderOrder = 10;
      mark.add(edges);
      this.guides.add(mark);
    }
    if (list.length > 0) this.seek(this.guideSpots);
    this.dirty = true;
  }

  /** Turn the table when every marked place is on the far side, so the child does not have to look for it. */
  private seek(spots: THREE.Vector3[]) {
    const toward = (a: number) => Math.max(...spots.map((s) => s.x * Math.sin(a) + s.z * Math.cos(a)));
    if (toward(this.angle) > -0.6) return;
    const best = [-1, 1, 2].map((q) => this.angle + (q * Math.PI) / 2).sort((a, b) => toward(b) - toward(a))[0];
    this.swing = { from: this.angle, to: best, began: performance.now() };
  }

  private nearestGuide(clientX: number, clientY: number): number {
    let best = -1;
    let near = Infinity;
    this.placeCamera();
    const r = this.canvas.getBoundingClientRect();
    this.guideSpots.forEach((spot, i) => {
      const v = spot.clone().project(this.camera);
      const away = Math.hypot(r.left + ((v.x + 1) / 2) * r.width - clientX, r.top + ((1 - v.y) / 2) * r.height - clientY);
      if (away < near) {
        near = away;
        best = i;
      }
    });
    // Little fingers are not exact: a touch close to a place counts, and more so when there is only one.
    return near < (this.guideSpots.length === 1 ? 130 : 80) ? best : -1;
  }

  /** The finished model shows itself from all sides and hops. */
  celebrate() {
    this.party = performance.now();
    this.partyAngle = this.angle;
    this.dirty = true;
  }

  /** Turn the camera by a quarter, for the on-screen turn buttons. */
  turn(direction: 1 | -1) {
    this.angle += (direction * Math.PI) / 2;
    this.dirty = true;
  }

  /** Which way "right" and "away" point on the plate for the current view, as whole stud steps. */
  screenAxes(): { right: [number, number]; away: [number, number] } {
    const q = ((Math.round(this.angle / (Math.PI / 2)) % 4) + 4) % 4;
    // Camera sits at (sin a, cos a) looking at the centre.
    const table: { right: [number, number]; away: [number, number] }[] = [
      { right: [1, 0], away: [0, -1] },
      { right: [0, -1], away: [-1, 0] },
      { right: [-1, 0], away: [0, 1] },
      { right: [0, 1], away: [1, 0] },
    ];
    return table[q];
  }

  resize(width: number, height: number) {
    if (width < 2 || height < 2) return;
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.dirty = true;
  }

  /** Screen position of a spot on the plate; used by automated checks. */
  toScreen(x: number, y: number, layer: number): { x: number; y: number } {
    this.placeCamera();
    const v = new THREE.Vector3(x - this.size / 2, layer * UNIT_H, y - this.size / 2).project(this.camera);
    const r = this.canvas.getBoundingClientRect();
    return {
      x: r.left + ((v.x + 1) / 2) * r.width,
      y: r.top + ((1 - v.y) / 2) * r.height,
    };
  }

  dispose() {
    this.setNight(false);
    this.disposed = true;
    cancelAnimationFrame(this.frame);
    this.cleanup.forEach((fn) => fn());
    this.renderer.dispose();
  }

  private placeCamera() {
    // Step back on tall, narrow screens so the whole plate stays in view.
    const reach = this.distance * Math.max(1, 1.2 / this.camera.aspect);
    const flat = Math.cos(this.tilt) * reach;
    const { x, y } = this.focus;
    this.camera.position.set(x + Math.sin(this.angle) * flat, this.targetY + Math.sin(this.tilt) * reach, y + Math.cos(this.angle) * flat);
    this.camera.lookAt(x, this.targetY, y);
    this.camera.updateMatrixWorld();
  }

  /**
   * Keeps the table smooth on a slow tablet: when moving pictures come slowly for a while, it draws a little less finely.
   * Step 1: fewer dots. Step 2: smaller shadows. Step 3: shadows follow at every third picture.
   */
  private keepSmooth(): void {
    const now = performance.now();
    const gap = now - this.lastDrawn;
    this.lastDrawn = now;
    if (this.ease === 3) this.renderer.shadowMap.needsUpdate = ++this.drawn % 3 === 0;
    // A long gap is a rest between two moves, not a slow picture.
    if (gap > 400 || this.ease === 3) return;
    this.slow = this.slow * 0.95 + gap * 0.05;
    if (++this.watched < 40 || this.slow < 45) return;
    this.ease += 1;
    this.watched = 0;
    this.slow = 0;
    if (this.ease === 1) this.renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio || 1, 1.25));
    if (this.ease === 2) {
      this.sun.shadow.mapSize.set(1024, 1024);
      this.sun.shadow.map?.dispose();
      this.sun.shadow.map = null;
    }
    if (this.ease === 3) this.renderer.shadowMap.autoUpdate = false;
  }

  private loop = () => {
    if (this.disposed) return;
    this.frame = requestAnimationFrame(this.loop);
    if (this.drops.size > 0) {
      const now = performance.now();
      for (const mesh of this.bricks.children) {
        const began = this.drops.get(mesh.userData.brickId as string);
        if (began === undefined) continue;
        const t = Math.min(1, (now - began) / DROP_MS);
        // Fall, then a small squash as the studs bite.
        const fall = t < 0.6 ? 1 - (t / 0.6) ** 2 : 0;
        const squash = t >= 0.6 ? Math.sin(((t - 0.6) / 0.4) * Math.PI) * 0.07 : 0;
        mesh.position.y = (mesh.userData.restY as number) + fall * 1.4;
        mesh.scale.set(1 + squash, 1 - squash, 1 + squash);
        if (t >= 1) this.drops.delete(mesh.userData.brickId as string);
      }
      this.dirty = true;
    }
    if (this.walks.size > 0) {
      const now = performance.now();
      for (const [id, w] of [...this.walks]) {
        const mesh = this.actors.children.find((c) => c.userData.actorId === id);
        const t = (now - w.began) / (w.pace ?? HOP_MS);
        const i = Math.min(Math.floor(t), w.path.length - 2);
        const f = Math.min(1, t - i);
        if (mesh) {
          const a = this.actorPlace(w.path[i]);
          const b = this.actorPlace(w.path[i + 1]);
          mesh.position.lerpVectors(a, b, f);
          if (mesh.userData.kind === 'truck' || mesh.userData.kind === 'car') {
            // Wheels stay on the road, nose points where it drives.
            if (a.x !== b.x || a.z !== b.z) mesh.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
          } else if (!mesh.userData.glides) mesh.position.y += Math.sin(f * Math.PI) * 0.55;
          else if (mesh.userData.kind === 'rock') mesh.children[0].rotation.x = mesh.children[0].rotation.z = (now / 120) % (Math.PI * 2);
        }
        if (t >= w.path.length - 1) {
          this.walks.delete(id);
          w.done();
        }
      }
      this.dirty = true;
    }
    if (this.sparkList.length > 0) {
      const now = performance.now();
      const dt = Math.min(0.05, (now - this.lastSpark) / 1000);
      for (const s of [...this.sparkList]) {
        const age = (now - s.born) / s.life;
        if (age >= 1) {
          this.sparks.remove(s.mesh);
          this.sparkList.splice(this.sparkList.indexOf(s), 1);
          continue;
        }
        s.v.y -= 11 * dt;
        s.mesh.position.addScaledVector(s.v, dt);
        s.mesh.rotation.x += dt * 9;
        s.mesh.rotation.z += dt * 7;
        s.mesh.scale.setScalar(1 - age * age);
      }
      this.dirty = true;
    }
    this.lastSpark = performance.now();
    if (this.swing) {
      const t = Math.min(1, (performance.now() - this.swing.began) / 500);
      this.angle = this.swing.from + (this.swing.to - this.swing.from) * (1 - (1 - t) ** 3);
      if (t >= 1) this.swing = null;
      this.dirty = true;
    }
    if (this.guides.children.length > 0) {
      // A slow, soft breath: "here".
      const size = 1 + Math.sin(performance.now() / 300) * 0.025;
      for (const g of this.guides.children) g.scale.set(size, 1, size);
      this.dirty = true;
    }
    if (this.party > 0) {
      const t = (performance.now() - this.party) / 4200;
      const hop = t < 0.45 ? Math.abs(Math.sin((t / 0.45) * Math.PI * 3)) * 1.1 : 0;
      this.batch.position.y = this.bricks.position.y = t < 1 ? hop : 0;
      const ease = Math.min(1, t);
      this.angle = this.partyAngle + Math.PI * 2 * ease * ease * (3 - 2 * ease);
      if (t >= 1) this.party = 0;
      this.dirty = true;
    }
    // Fire flickers and cars drive up and down their road.
    const clock = performance.now() / 1000;
    for (const actor of this.actors.children) {
      const kind = actor.userData.kind as ActorKind;
      if (kind === 'gem') {
        const gem = actor.userData.spin as THREE.Mesh;
        gem.rotation.y = clock * 2.2;
        gem.position.y = 0.95 + Math.sin(clock * 3 + actor.id) * 0.08;
        this.dirty = true;
      } else if (kind === 'fire') {
        const seed = actor.id * 1.7;
        actor.scale.set(1 + Math.sin(clock * 9 + seed) * 0.08, 1 + Math.sin(clock * 7 + seed) * 0.16, 1 + Math.cos(clock * 8 + seed) * 0.08);
        this.dirty = true;
      } else if (kind === 'car') {
        const home = actor.userData.home as THREE.Vector3;
        const sway = actor.userData.sway as number;
        if (this.walks.has(actor.userData.actorId as string)) continue;
        const target = home.z + (sway ? Math.sin(clock * 1.6 + actor.id) * sway : 0);
        if (Math.abs(actor.position.z - target) > 0.002) {
          // Ease towards the target, so a stopped car rolls gently back to its place.
          actor.position.z += (target - actor.position.z) * (sway ? 1 : 0.12);
          this.dirty = true;
        }
      }
    }
    if (!this.dirty) return;
    this.dirty = false;
    this.keepSmooth();
    this.placeCamera();
    // Characters always look at the child; vehicles keep to their road.
    for (const actor of this.actors.children) {
      const kind = actor.userData.kind as ActorKind;
      if (kind === 'brickling' || kind === 'fire') actor.rotation.y = this.angle;
    }
    this.renderer.render(this.scene, this.camera);
  };

  private pick(clientX: number, clientY: number, ignoreId?: string): Pointed | null {
    const r = this.canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    this.placeCamera();
    this.ray.setFromCamera(ndc, this.camera);
    const idOf = (h: THREE.Intersection): string | undefined => {
      const ids = h.object.userData.ids as string[] | undefined;
      if (ids && h.instanceId !== undefined) return ids[h.instanceId];
      let owner: THREE.Object3D | null = h.object;
      while (owner && !owner.userData.brickId) owner = owner.parent;
      return owner?.userData.brickId as string | undefined;
    };
    const hits = this.ray.intersectObjects([this.plate, ...this.terrain.children, ...this.bricks.children, ...this.batch.children], true);
    const hit = hits.find((h) => !h.object.userData.halo && (!ignoreId || idOf(h) !== ignoreId));
    if (!hit) return null;
    const p = hit.point.clone();
    // On the side of a brick, step just outside it so the new piece lands beside it.
    const normal = hit.face?.normal.clone().transformDirection(hit.object.matrixWorld);
    // The wall of a stud is part of the top: a finger on a stud means "on this piece", not "beside it".
    let top = (hit.object.userData.tops as number[] | undefined)?.[hit.instanceId ?? -1];
    for (let o: THREE.Object3D | null = hit.object; top === undefined && o; o = o.parent) top = o.userData.top as number | undefined;
    const onStud = top !== undefined && hit.point.y > top - 0.03;
    const side = Boolean(normal && Math.abs(normal.y) < 0.5) && !onStud;
    if (normal && side) p.addScaledVector(normal, 0.5);
    return {
      side,
      x: p.x + this.size / 2,
      y: p.z + this.size / 2,
      brickId: idOf(hit),
    };
  }

  private listen() {
    const el = this.canvas;
    const on = <K extends keyof HTMLElementEventMap>(type: K, fn: (e: HTMLElementEventMap[K]) => void, opts?: AddEventListenerOptions) => {
      el.addEventListener(type, fn as EventListener, opts);
      this.cleanup.push(() => el.removeEventListener(type, fn as EventListener, opts));
    };
    el.style.touchAction = 'none';

    on('pointerdown', (e) => {
      el.setPointerCapture?.(e.pointerId);
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.pointers.size === 1) {
        this.dragStart = { x: e.clientX, y: e.clientY, moved: false };
        const under = e.button === 0 && !e.shiftKey && !this.painting ? this.pick(e.clientX, e.clientY)?.brickId : undefined;
        this.dragging = under && this.events.canDrag?.(under) ? { id: under, active: false } : null;
      }
      if (this.pointers.size === 2) {
        const [a, b] = [...this.pointers.values()];
        this.pinch = Math.hypot(a.x - b.x, a.y - b.y);
        if (this.dragStart) this.dragStart.moved = true;
        this.dragging = null;
      }
    });
    on('pointermove', (e) => {
      const before = this.pointers.get(e.pointerId);
      if (!before) {
        if (e.pointerType === 'mouse') this.events.onHover?.(this.pick(e.clientX, e.clientY));
        return;
      }
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.pointers.size === 2) {
        const [a, b] = [...this.pointers.values()];
        const now = Math.hypot(a.x - b.x, a.y - b.y);
        if (this.pinch > 0) this.zoom(this.pinch / now);
        this.pinch = now;
        // Two fingers moving together slide the view; each finger's move counts for half.
        this.pan((e.clientX - before.x) / 2, (e.clientY - before.y) / 2);
        return;
      }
      const start = this.dragStart;
      if (!start) return;
      if (!start.moved && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 8) {
        start.moved = true;
        this.events.onHover?.(null);
      }
      if (start.moved && this.dragging) {
        // A finger on a loose brick carries the brick; anywhere else it turns the table.
        this.dragging.active = true;
        this.events.onDragMove?.(this.dragging.id, this.pick(e.clientX, e.clientY, this.dragging.id));
        return;
      }
      if (start.moved && this.painting && !this.dragging) {
        this.events.onTap?.(this.pick(e.clientX, e.clientY));
        return;
      }
      if (start.moved && (e.shiftKey || e.buttons === 2 || e.buttons === 4)) {
        // With a mouse: hold Shift, or use the right button, to slide the view.
        this.pan(e.clientX - before.x, e.clientY - before.y);
        return;
      }
      if (start.moved) {
        this.swing = null;
        this.angle -= (e.clientX - before.x) * 0.008;
        this.tilt = Math.max(0.2, Math.min(1.35, this.tilt + (e.clientY - before.y) * 0.006));
        this.dirty = true;
      }
    });
    const end = (e: PointerEvent) => {
      const start = this.dragStart;
      const had = this.pointers.delete(e.pointerId);
      if (this.pointers.size < 2) this.pinch = 0;
      if (had && this.pointers.size === 0) {
        const drag = this.dragging;
        this.dragging = null;
        this.dragStart = null;
        if (drag?.active) {
          this.events.onDragEnd?.(drag.id, e.type === 'pointerup' ? this.pick(e.clientX, e.clientY, drag.id) : null);
          return;
        }
        if (start && !start.moved && e.type === 'pointerup' && this.guideSpots.length > 0) {
          this.events.onGuide?.(this.nearestGuide(e.clientX, e.clientY));
          return;
        }
        if (start && !start.moved && e.type === 'pointerup') this.events.onTap?.(this.pick(e.clientX, e.clientY));
      }
    };
    on('contextmenu', (e) => e.preventDefault());
    on('pointerup', end);
    on('pointercancel', end);
    on('pointerleave', (e) => {
      if (e.pointerType === 'mouse' && this.pointers.size === 0) this.events.onHover?.(null);
    });
    on(
      'wheel',
      (e) => {
        e.preventDefault();
        this.zoom(e.deltaY > 0 ? 1.08 : 0.92);
      },
      { passive: false },
    );
  }

  private zoom(factor: number) {
    const big = this.size > PLATE;
    this.distance = Math.max(big ? 11 : 14, Math.min(big ? this.size * 2.6 : 60, this.distance * factor));
    this.dirty = true;
    this.tellView();
  }

  private tellView() {
    this.events.onView?.({ x: this.focus.x + this.size / 2, y: this.focus.y + this.size / 2, distance: this.distance });
  }

  /** Slide the view over the table by a number of screen pixels. Only big tables travel. */
  private pan(dx: number, dy: number) {
    if (this.size <= PLATE) return;
    const step = this.distance * 0.0022;
    // Screen right and screen "away" as directions on the table.
    const rx = Math.cos(this.angle);
    const ry = -Math.sin(this.angle);
    const ax = -Math.sin(this.angle);
    const ay = -Math.cos(this.angle);
    this.moveTo(this.focus.x - (dx * rx - dy * ax) * step, this.focus.y - (dx * ry - dy * ay) * step);
  }

  private moveTo(x: number, y: number) {
    const edge = this.size / 2;
    this.focus.set(Math.max(-edge, Math.min(edge, x)), Math.max(-edge, Math.min(edge, y)));
    this.dirty = true;
    this.tellView();
  }

  /** Look at a spot on the table, given in studs. */
  lookAt(x: number, y: number) {
    this.moveTo(x - this.size / 2, y - this.size / 2);
  }

  /** Back to where the world opened: the middle, at the first distance and angle. */
  home() {
    this.angle = 0.6;
    this.tilt = 0.62;
    this.distance = this.home0;
    this.moveTo(0, 0);
  }

  /** Closer or further, for the on-screen buttons. */
  nearer(closer: boolean) {
    this.zoom(closer ? 0.8 : 1.25);
  }

  /** What the last picture cost to draw; used by the performance check. */
  stats(): { calls: number; triangles: number } {
    this.placeCamera();
    this.renderer.render(this.scene, this.camera);
    return { calls: this.renderer.info.render.calls, triangles: this.renderer.info.render.triangles };
  }
}

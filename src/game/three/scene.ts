/**
 * The 3D building table, drawn with three.js. It only draws and reports where the child
 * pointed; all rules live in ../build3d.ts. Bricks are generated here from boxes and
 * cylinders, so no 3D model files are needed.
 */
import * as THREE from 'three';

import type { Brick } from '@/domain/challenges';
import { brick as brickColors, color as ui } from '@/design/tokens';

import { PLATE } from '../build3d';

const LAYER = 1.2;
const GAP = 0.04;
const STUD_R = 0.3;
const STUD_H = 0.2;

export interface Pointed {
  /** Stud coordinates on the plate (fractional). */
  x: number;
  y: number;
  /** The brick under the finger, if any. */
  brickId?: string;
}

export interface SceneEvents {
  onTap?: (hit: Pointed | null) => void;
  onHover?: (hit: Pointed | null) => void;
}

type Shape = Omit<Brick, 'id'>;

const studGeo = new THREE.CylinderGeometry(STUD_R, STUD_R, STUD_H, 20);
const boxCache = new Map<string, { box: THREE.BufferGeometry; edges: THREE.BufferGeometry }>();
function geometry(w: number, d: number) {
  const key = `${w}x${d}`;
  let g = boxCache.get(key);
  if (!g) {
    const box = new THREE.BoxGeometry(w - GAP, LAYER - GAP / 2, d - GAP);
    g = { box, edges: new THREE.EdgesGeometry(box) };
    boxCache.set(key, g);
  }
  return g;
}

function makeBrick(shape: Shape, look: 'solid' | 'ghost' | 'picked'): THREE.Group {
  const c = brickColors[shape.color];
  const group = new THREE.Group();
  const ghost = look === 'ghost';
  const body = new THREE.MeshLambertMaterial({ color: c.top, transparent: ghost, opacity: ghost ? 0.55 : 1 });
  const stud = new THREE.MeshLambertMaterial({ color: c.stud, transparent: ghost, opacity: ghost ? 0.55 : 1 });
  const g = geometry(shape.w, shape.d);
  const box = new THREE.Mesh(g.box, body);
  box.position.y = LAYER / 2;
  box.castShadow = !ghost;
  box.receiveShadow = !ghost;
  group.add(box);
  const line = new THREE.LineSegments(
    g.edges,
    new THREE.LineBasicMaterial({ color: look === 'picked' ? ui.ink : c.dark, transparent: ghost, opacity: ghost ? 0.7 : 1 }),
  );
  line.position.y = LAYER / 2;
  group.add(line);
  for (let i = 0; i < shape.w; i++) {
    for (let j = 0; j < shape.d; j++) {
      const s = new THREE.Mesh(studGeo, stud);
      s.position.set(i + 0.5 - shape.w / 2, LAYER + STUD_H / 2 - GAP / 2, j + 0.5 - shape.d / 2);
      s.castShadow = !ghost;
      group.add(s);
    }
  }
  if (look === 'picked') {
    const halo = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(shape.w + 0.12, LAYER + 0.12, shape.d + 0.12)),
      new THREE.LineBasicMaterial({ color: ui.ink }),
    );
    halo.position.y = LAYER / 2;
    group.add(halo);
  }
  group.position.set(shape.x + shape.w / 2 - PLATE / 2, shape.z * LAYER, shape.y + shape.d / 2 - PLATE / 2);
  return group;
}

export class BrickScene {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(38, 1, 0.1, 200);
  private bricks = new THREE.Group();
  private ghost = new THREE.Group();
  private plate: THREE.Mesh;
  private ray = new THREE.Raycaster();
  private events: SceneEvents = {};
  private angle = 0.6;
  private tilt = 0.62;
  private distance = 23;
  private targetY = 2;
  private frame = 0;
  private dirty = true;
  private disposed = false;
  private pointers = new Map<number, { x: number; y: number }>();
  private dragStart: { x: number; y: number; moved: boolean } | null = null;
  private pinch = 0;
  private cleanup: (() => void)[] = [];

  constructor(private canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
    this.renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.scene.add(new THREE.HemisphereLight(0xffffff, 0xf1e4c8, 1.5));
    const sun = new THREE.DirectionalLight(0xffffff, 1.9);
    sun.position.set(-9, 22, 12);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    const cam = sun.shadow.camera;
    cam.left = cam.bottom = -PLATE;
    cam.right = cam.top = PLATE;
    cam.far = 60;
    this.scene.add(sun);

    // The plate: a green slab with a stud on every cell.
    const slab = new THREE.Mesh(
      new THREE.BoxGeometry(PLATE + 0.5, 0.5, PLATE + 0.5),
      new THREE.MeshLambertMaterial({ color: 0x8fd6b3 }),
    );
    slab.position.y = -0.25;
    slab.receiveShadow = true;
    this.plate = slab;
    this.scene.add(slab);
    const studs = new THREE.InstancedMesh(studGeo, new THREE.MeshLambertMaterial({ color: 0xa5e0c2 }), PLATE * PLATE);
    const m = new THREE.Matrix4();
    for (let i = 0; i < PLATE; i++) {
      for (let j = 0; j < PLATE; j++) {
        m.setPosition(i + 0.5 - PLATE / 2, STUD_H / 2, j + 0.5 - PLATE / 2);
        studs.setMatrixAt(i * PLATE + j, m);
      }
    }
    studs.receiveShadow = true;
    this.scene.add(studs);
    this.scene.add(this.bricks, this.ghost);

    this.listen();
    this.loop();
  }

  setEvents(events: SceneEvents) {
    this.events = events;
  }

  setBricks(list: Brick[], pickedId?: string | null) {
    this.bricks.clear();
    let top = 0;
    for (const b of list) {
      const mesh = makeBrick(b, b.id === pickedId ? 'picked' : 'solid');
      mesh.userData.brickId = b.id;
      this.bricks.add(mesh);
      top = Math.max(top, b.z + 1);
    }
    // Keep tall builds in view.
    this.targetY = Math.max(2, (top * LAYER) / 2);
    this.distance = Math.max(this.distance, 21 + top * 1.6);
    this.dirty = true;
  }

  setGhost(shape: Shape | null) {
    this.ghost.clear();
    if (shape) this.ghost.add(makeBrick(shape, 'ghost'));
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
    const v = new THREE.Vector3(x - PLATE / 2, layer * LAYER, y - PLATE / 2).project(this.camera);
    const r = this.canvas.getBoundingClientRect();
    return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height };
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frame);
    this.cleanup.forEach((fn) => fn());
    this.renderer.dispose();
  }

  private placeCamera() {
    // Step back on tall, narrow screens so the whole plate stays in view.
    const reach = this.distance * Math.max(1, 1.35 / this.camera.aspect);
    const flat = Math.cos(this.tilt) * reach;
    this.camera.position.set(Math.sin(this.angle) * flat, this.targetY + Math.sin(this.tilt) * reach, Math.cos(this.angle) * flat);
    this.camera.lookAt(0, this.targetY, 0);
    this.camera.updateMatrixWorld();
  }

  private loop = () => {
    if (this.disposed) return;
    this.frame = requestAnimationFrame(this.loop);
    if (!this.dirty) return;
    this.dirty = false;
    this.placeCamera();
    this.renderer.render(this.scene, this.camera);
  };

  private pick(clientX: number, clientY: number): Pointed | null {
    const r = this.canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    this.placeCamera();
    this.ray.setFromCamera(ndc, this.camera);
    const hits = this.ray.intersectObjects([this.plate, ...this.bricks.children], true).filter((h) => h.object.type === 'Mesh');
    const hit = hits[0];
    if (!hit) return null;
    let owner: THREE.Object3D | null = hit.object;
    while (owner && !owner.userData.brickId) owner = owner.parent;
    const p = hit.point.clone();
    // On the side of a brick, step just outside it so the new piece lands beside it.
    const normal = hit.face?.normal.clone().transformDirection(hit.object.matrixWorld);
    if (normal && Math.abs(normal.y) < 0.5) p.addScaledVector(normal, 0.5);
    return { x: p.x + PLATE / 2, y: p.z + PLATE / 2, brickId: owner?.userData.brickId as string | undefined };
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
      if (this.pointers.size === 1) this.dragStart = { x: e.clientX, y: e.clientY, moved: false };
      if (this.pointers.size === 2) {
        const [a, b] = [...this.pointers.values()];
        this.pinch = Math.hypot(a.x - b.x, a.y - b.y);
        if (this.dragStart) this.dragStart.moved = true;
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
        return;
      }
      const start = this.dragStart;
      if (!start) return;
      if (!start.moved && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 8) {
        start.moved = true;
        this.events.onHover?.(null);
      }
      if (start.moved) {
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
        if (start && !start.moved && e.type === 'pointerup') this.events.onTap?.(this.pick(e.clientX, e.clientY));
        this.dragStart = null;
      }
    };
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
    this.distance = Math.max(14, Math.min(60, this.distance * factor));
    this.dirty = true;
  }
}

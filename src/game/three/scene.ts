/**
 * The 3D building table, drawn with three.js. It only draws and reports where the child
 * pointed; all rules live in ../build3d.ts. Bricks are generated here from boxes and
 * cylinders, so no 3D model files are needed.
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

import type { Brick } from '@/domain/challenges';
import { brick as brickColors, color as ui } from '@/design/tokens';

import { PLATE } from '../build3d';

const LAYER = 1.2;
const GAP = 0.04;
const STUD_R = 0.3;
const STUD_H = 0.2;
const DROP_MS = 260;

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
  /** Return true to let this brick be dragged with the finger. */
  canDrag?: (brickId: string) => boolean;
  onDragMove?: (brickId: string, hit: Pointed | null) => void;
  onDragEnd?: (brickId: string, hit: Pointed | null) => void;
}

type Shape = Omit<Brick, 'id'>;

const studGeo = new THREE.CylinderGeometry(STUD_R, STUD_R, STUD_H, 28);
const boxCache = new Map<string, THREE.BufferGeometry>();
function geometry(w: number, d: number, grow = 0) {
  const key = `${w}x${d}+${grow}`;
  let g = boxCache.get(key);
  if (!g) {
    g = new RoundedBoxGeometry(w - GAP + grow, LAYER - GAP / 2 + grow, d - GAP + grow, 4, 0.09);
    boxCache.set(key, g);
  }
  return g;
}

/** Glossy moulded plastic. One material per colour and look, shared by every brick. */
const materials = new Map<string, THREE.Material>();
function plastic(hex: string, ghost: boolean): THREE.Material {
  const key = `${hex}${ghost ? 'g' : ''}`;
  let m = materials.get(key);
  if (!m) {
    m = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(hex),
      roughness: 0.32,
      metalness: 0,
      clearcoat: 0.7,
      clearcoatRoughness: 0.25,
      transparent: ghost,
      opacity: ghost ? 0.5 : 1,
      depthWrite: !ghost,
    });
    materials.set(key, m);
  }
  return m;
}
const haloMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.BackSide });

function makeBrick(shape: Shape, look: 'solid' | 'ghost' | 'picked'): THREE.Group {
  const c = brickColors[shape.color];
  const group = new THREE.Group();
  const ghost = look === 'ghost';
  const material = plastic(c.top, ghost);
  const box = new THREE.Mesh(geometry(shape.w, shape.d), material);
  box.position.y = LAYER / 2;
  box.castShadow = !ghost;
  box.receiveShadow = !ghost;
  group.add(box);
  for (let i = 0; i < shape.w; i++) {
    for (let j = 0; j < shape.d; j++) {
      const s = new THREE.Mesh(studGeo, material);
      s.position.set(i + 0.5 - shape.w / 2, LAYER + STUD_H / 2 - GAP / 2, j + 0.5 - shape.d / 2);
      s.castShadow = !ghost;
      s.receiveShadow = !ghost;
      group.add(s);
    }
  }
  if (look === 'picked') {
    // A white rim around the brick in the hand, drawn as a slightly larger shell seen from inside.
    const halo = new THREE.Mesh(geometry(shape.w, shape.d, 0.22), haloMaterial);
    halo.position.y = LAYER / 2;
    halo.userData.halo = true;
    group.add(halo);
  }
  group.position.set(shape.x + shape.w / 2 - PLATE / 2, shape.z * LAYER, shape.y + shape.d / 2 - PLATE / 2);
  group.userData.restY = shape.z * LAYER;
  return group;
}

/** A soft round shadow under the plate, painted once. */
function groundShadow(): THREE.Mesh {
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
    new THREE.PlaneGeometry(PLATE * 2.1, PLATE * 2.1),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true, depthWrite: false }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = -0.62;
  return mesh;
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
  private drops = new Map<string, number>();
  private dragging: { id: string; active: boolean } | null = null;
  private cleanup: (() => void)[] = [];

  constructor(private canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
    this.renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 1.0;

    // Soft studio light all around, so the plastic picks up gentle highlights.
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.3;
    pmrem.dispose();

    this.scene.add(new THREE.HemisphereLight(0xffffff, 0xf3e6cf, 0.9));
    const sun = new THREE.DirectionalLight(0xfff4e0, 2.3);
    sun.position.set(-10, 24, 13);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.radius = 5;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.03;
    const cam = sun.shadow.camera;
    cam.left = cam.bottom = -PLATE;
    cam.right = cam.top = PLATE;
    cam.far = 70;
    this.scene.add(sun);

    // The plate: a thick rounded slab with a stud on every cell.
    const plateMaterial = plastic('#63C79A', false);
    const slab = new THREE.Mesh(new RoundedBoxGeometry(PLATE + 0.7, 0.6, PLATE + 0.7, 4, 0.18), plateMaterial);
    slab.position.y = -0.3;
    slab.receiveShadow = true;
    this.plate = slab;
    this.scene.add(slab, groundShadow());
    const studs = new THREE.InstancedMesh(studGeo, plateMaterial, PLATE * PLATE);
    const m = new THREE.Matrix4();
    for (let i = 0; i < PLATE; i++) {
      for (let j = 0; j < PLATE; j++) {
        m.setPosition(i + 0.5 - PLATE / 2, STUD_H / 2, j + 0.5 - PLATE / 2);
        studs.setMatrixAt(i * PLATE + j, m);
      }
    }
    studs.receiveShadow = true;
    studs.castShadow = true;
    this.scene.add(studs);
    this.scene.add(this.bricks, this.ghost);

    this.listen();
    this.loop();
  }

  setEvents(events: SceneEvents) {
    this.events = events;
  }

  /** `dropId` names a brick that was just put down: it falls the last bit and settles. */
  setBricks(list: Brick[], pickedId?: string | null, dropId?: string | null) {
    this.bricks.clear();
    if (dropId) this.drops.set(dropId, performance.now());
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
    if (!this.dirty) return;
    this.dirty = false;
    this.placeCamera();
    this.renderer.render(this.scene, this.camera);
  };

  private pick(clientX: number, clientY: number, ignoreId?: string): Pointed | null {
    const r = this.canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    this.placeCamera();
    this.ray.setFromCamera(ndc, this.camera);
    const solid = this.bricks.children.filter((c) => c.userData.brickId !== ignoreId);
    const hits = this.ray.intersectObjects([this.plate, ...solid], true).filter((h) => !h.object.userData.halo);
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
      if (this.pointers.size === 1) {
        this.dragStart = { x: e.clientX, y: e.clientY, moved: false };
        const under = this.pick(e.clientX, e.clientY)?.brickId;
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
        const drag = this.dragging;
        this.dragging = null;
        this.dragStart = null;
        if (drag?.active) {
          this.events.onDragEnd?.(drag.id, e.type === 'pointerup' ? this.pick(e.clientX, e.clientY, drag.id) : null);
          return;
        }
        if (start && !start.moved && e.type === 'pointerup') this.events.onTap?.(this.pick(e.clientX, e.clientY));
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

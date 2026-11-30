import * as THREE from 'three';
import type { FallbackPropKind, FloorStyle, RoomZoneConfig } from './roomAssetManifest';

function createProceduralFloorTexture(
  style: FloorStyle,
  primaryHex: string,
  secondaryHex: string,
  anisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = primaryHex;
  ctx.fillRect(0, 0, 512, 512);

  if (style === 'oak-parquet' || style === 'acoustic-wood') {
    const planks = 8;
    const h = 512 / planks;
    for (let i = 0; i < planks; i++) {
      ctx.fillStyle = i % 2 === 0 ? primaryHex : secondaryHex;
      ctx.fillRect(0, i * h, 512, h - 2);
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(0, (i + 1) * h - 2, 512, 2);
      ctx.strokeStyle = 'rgba(255,255,255,0.035)';
      ctx.lineWidth = 1;
      for (let g = 0; g < 4; g++) {
        ctx.beginPath();
        ctx.moveTo(0, i * h + 10 + g * 12);
        ctx.lineTo(512, i * h + 12 + g * 12);
        ctx.stroke();
      }
    }
  } else if (style === 'agility-turf') {
    for (let y = 0; y < 512; y += 4) {
      for (let x = 0; x < 512; x += 4) {
        if ((x + y) % 8 === 0) {
          ctx.fillStyle = secondaryHex;
          ctx.fillRect(x, y, 2, 2);
        }
      }
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 4;
    ctx.strokeRect(20, 20, 472, 472);
  } else if (style === 'cinema-carpet') {
    ctx.fillStyle = secondaryHex;
    for (let y = 0; y < 512; y += 28) {
      ctx.fillRect(0, y, 512, 12);
    }
  } else {
    ctx.strokeStyle = secondaryHex;
    ctx.lineWidth = 3;
    const step = style === 'terrace-stone' ? 128 : 256;
    for (let x = 0; x <= 512; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 512);
      ctx.stroke();
    }
    for (let y = 0; y <= 512; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, Math.max(1, anisotropy));
  tex.needsUpdate = true;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(0,0,0,0.55)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.22)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createDisplayScreenTexture(accentHex: string, kind: 'tactical' | 'medical' | 'travel' | 'cinema' | 'music'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#090e18';
  ctx.fillRect(0, 0, 512, 256);

  // Subtle grid
  ctx.strokeStyle = 'rgba(255,255,255,0.06)';
  ctx.lineWidth = 1;
  for (let x = 0; x < 512; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 256);
    ctx.stroke();
  }
  for (let y = 0; y < 256; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  ctx.strokeStyle = accentHex;
  ctx.fillStyle = accentHex;
  if (kind === 'medical') {
    // ECG heartbeat waveform
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(20, 140);
    ctx.lineTo(130, 140);
    ctx.lineTo(155, 70);
    ctx.lineTo(180, 195);
    ctx.lineTo(205, 110);
    ctx.lineTo(225, 140);
    ctx.lineTo(350, 140);
    ctx.lineTo(375, 85);
    ctx.lineTo(400, 180);
    ctx.lineTo(425, 140);
    ctx.lineTo(492, 140);
    ctx.stroke();
  } else if (kind === 'travel') {
    // Flight arc routes
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(60 + i * 35, 185);
      ctx.quadraticCurveTo(240, 35 + i * 24, 440 - i * 20, 155);
      ctx.stroke();
    }
  } else if (kind === 'cinema') {
    const grad = ctx.createLinearGradient(0, 0, 512, 256);
    grad.addColorStop(0, '#1e1b4b');
    grad.addColorStop(0.5, accentHex);
    grad.addColorStop(1, '#0f172a');
    ctx.fillStyle = grad;
    ctx.fillRect(16, 16, 480, 224);
  } else if (kind === 'music') {
    // Spectrum bars
    for (let i = 0; i < 24; i++) {
      const h = 35 + ((i * 29) % 145);
      ctx.fillRect(28 + i * 19, 220 - h, 12, h);
    }
  } else {
    // Tactical radar & bars
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(140, 128, 72, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(140, 128, 40, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 5; i++) {
      ctx.fillRect(265, 58 + i * 30, 190 - i * 24, 14);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSkylineTexture(accentHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#070b18');
  grad.addColorStop(0.6, '#14203b');
  grad.addColorStop(1, '#292236');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  for (let i = 0; i < 22; i++) {
    const x = i * 24;
    const h = 45 + ((i * 37) % 110);
    ctx.fillStyle = '#090e1c';
    ctx.fillRect(x, 256 - h, 20, h);
    ctx.fillStyle = i % 3 === 0 ? accentHex : '#fbbf24';
    for (let wy = 256 - h + 8; wy < 246; wy += 12) {
      if ((wy + i) % 2 === 0) {
        ctx.fillRect(x + 4, wy, 4, 5);
        ctx.fillRect(x + 11, wy, 4, 5);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function addBox(
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  mat: THREE.Material,
  castShadow = true,
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function addCyl(
  parent: THREE.Object3D,
  rt: number,
  rb: number,
  h: number,
  x: number,
  y: number,
  z: number,
  mat: THREE.Material,
  seg = 24,
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function addAreaRug(
  parent: THREE.Object3D,
  w: number,
  d: number,
  x: number,
  z: number,
  colorHex: string,
): void {
  const mat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.92, metalness: 0.02 });
  addBox(parent, w, 0.018, d, x, 0.009, z, mat, false);
}

function addPottedPlant(parent: THREE.Object3D, x: number, z: number): void {
  const potMat = new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.65 });
  const leafMat = new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.55 });
  addCyl(parent, 0.2, 0.15, 0.34, x, 0.17, z, potMat, 16);
  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * Math.PI * 2;
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.48, 7), leafMat);
    leaf.position.set(x + Math.cos(angle) * 0.1, 0.52, z + Math.sin(angle) * 0.1);
    leaf.rotation.z = Math.cos(angle) * 0.35;
    leaf.rotation.x = Math.sin(angle) * 0.35;
    leaf.castShadow = true;
    parent.add(leaf);
  }
}

export function addContactShadow(parent: THREE.Object3D, radius = 0.42): THREE.Mesh {
  const mat = new THREE.MeshBasicMaterial({
    map: createContactShadowTexture(),
    transparent: true,
    depthWrite: false,
    opacity: 0.72,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.006;
  parent.add(mesh);
  return mesh;
}

export function buildFallbackProp(kind: FallbackPropKind, tintHex = '#38bdf8'): THREE.Group {
  const g = new THREE.Group();
  const darkMetal = new THREE.MeshStandardMaterial({ color: '#1b202b', roughness: 0.35, metalness: 0.78 });
  const warmWood = new THREE.MeshStandardMaterial({ color: '#6b4c35', roughness: 0.55, metalness: 0.05 });
  const matteWhite = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.4, metalness: 0.08 });
  const fabricMat = new THREE.MeshStandardMaterial({ color: tintHex, roughness: 0.82, metalness: 0.04 });
  const screenMat = new THREE.MeshStandardMaterial({
    color: tintHex,
    emissive: tintHex,
    emissiveIntensity: 1.15,
    roughness: 0.2,
  });

  switch (kind) {
    case 'tactical-desk':
    case 'boom-mic-desk':
    case 'map-desk': {
      addBox(g, 2.2, 0.05, 0.85, 0, 0.75, 0, darkMetal);
      addBox(g, 0.06, 0.75, 0.75, -0.98, 0.375, 0, darkMetal);
      addBox(g, 0.06, 0.75, 0.75, 0.98, 0.375, 0, darkMetal);
      addBox(g, 0.82, 0.46, 0.03, -0.45, 1.08, -0.24, darkMetal);
      addBox(g, 0.76, 0.4, 0.02, -0.45, 1.08, -0.22, screenMat, false);
      addBox(g, 0.82, 0.46, 0.03, 0.45, 1.08, -0.24, darkMetal);
      addBox(g, 0.76, 0.4, 0.02, 0.45, 1.08, -0.22, screenMat, false);
      // Keyboard & mouse pad detail
      addBox(g, 0.75, 0.012, 0.28, 0, 0.78, 0.14, fabricMat, false);
      if (kind === 'boom-mic-desk') {
        addCyl(g, 0.015, 0.015, 0.65, -0.85, 1.05, 0.1, darkMetal, 12);
        addBox(g, 0.35, 0.025, 0.025, -0.68, 1.35, 0.1, darkMetal);
      }
      break;
    }
    case 'ergonomic-chair':
    case 'cinema-chair': {
      addCyl(g, 0.28, 0.32, 0.04, 0, 0.02, 0, darkMetal, 16);
      addCyl(g, 0.04, 0.04, 0.42, 0, 0.23, 0, darkMetal, 12);
      addBox(g, 0.56, 0.1, 0.54, 0, 0.46, 0, fabricMat);
      addBox(g, 0.54, 0.62, 0.1, 0, 0.8, -0.22, fabricMat);
      addBox(g, 0.06, 0.22, 0.34, -0.28, 0.58, 0, darkMetal);
      addBox(g, 0.06, 0.22, 0.34, 0.28, 0.58, 0, darkMetal);
      break;
    }
    case 'plush-sofa': {
      addBox(g, 2.25, 0.32, 0.92, 0, 0.2, 0, fabricMat);
      addBox(g, 2.25, 0.56, 0.2, 0, 0.58, -0.36, fabricMat);
      addBox(g, 0.2, 0.48, 0.92, -1.03, 0.42, 0, fabricMat);
      addBox(g, 0.2, 0.48, 0.92, 1.03, 0.42, 0, fabricMat);
      // Throw pillows
      addBox(g, 0.32, 0.28, 0.14, -0.68, 0.48, -0.2, matteWhite);
      addBox(g, 0.32, 0.28, 0.14, 0.68, 0.48, -0.2, matteWhite);
      break;
    }
    case 'console-stand': {
      addBox(g, 2.5, 0.46, 0.52, 0, 0.26, 0, warmWood);
      addBox(g, 2.4, 0.04, 0.48, 0, 0.5, 0, darkMetal);
      break;
    }
    case 'coffee-table': {
      addBox(g, 1.35, 0.05, 0.72, 0, 0.41, 0, warmWood);
      for (const lx of [-0.56, 0.56]) {
        for (const lz of [-0.28, 0.28]) {
          addCyl(g, 0.022, 0.018, 0.39, lx, 0.195, lz, darkMetal, 12);
        }
      }
      addCyl(g, 0.06, 0.05, 0.1, 0.35, 0.48, 0.12, matteWhite, 16);
      break;
    }
    case 'round-consult-table':
    case 'bistro-table': {
      const r = kind === 'bistro-table' ? 0.46 : 0.68;
      addCyl(g, r, r, 0.04, 0, 0.74, 0, matteWhite, 32);
      addCyl(g, 0.04, 0.04, 0.72, 0, 0.37, 0, darkMetal, 16);
      addCyl(g, 0.28, 0.3, 0.03, 0, 0.015, 0, darkMetal, 24);
      if (kind === 'bistro-table') {
        addCyl(g, 0.045, 0.038, 0.09, -0.14, 0.8, 0.08, fabricMat, 14);
        addCyl(g, 0.045, 0.038, 0.09, 0.14, 0.8, -0.06, matteWhite, 14);
      }
      break;
    }
    case 'scanner-unit': {
      addBox(g, 1.7, 0.45, 2.1, 0, 0.225, 0, matteWhite);
      const torus = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.24, 20, 40), matteWhite);
      torus.position.set(0, 1.15, -0.35);
      torus.castShadow = true;
      g.add(torus);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.02, 12, 36), screenMat);
      ring.position.set(0, 1.15, -0.14);
      g.add(ring);
      addBox(g, 0.65, 0.14, 1.45, 0, 0.68, 0.55, darkMetal);
      break;
    }
    case 'vitals-stand': {
      addCyl(g, 0.22, 0.26, 0.04, 0, 0.02, 0, darkMetal, 16);
      addCyl(g, 0.025, 0.025, 1.35, 0, 0.7, 0, darkMetal, 12);
      addBox(g, 0.52, 0.36, 0.05, 0, 1.38, 0, darkMetal);
      addBox(g, 0.46, 0.3, 0.02, 0, 1.38, 0.025, screenMat, false);
      break;
    }
    case 'pharmacy-counter': {
      addBox(g, 2.4, 0.94, 0.65, 0, 0.47, 0, matteWhite);
      addBox(g, 2.46, 0.05, 0.72, 0, 0.96, 0, warmWood);
      break;
    }
    case 'rx-shelving':
    case 'vinyl-rack': {
      addBox(g, 2.2, 2.1, 0.06, 0, 1.05, -0.18, darkMetal);
      const colors = ['#38bdf8', '#f59e0b', '#ec4899', '#34d399', '#a78bfa'];
      for (const y of [0.35, 0.85, 1.35, 1.85]) {
        addBox(g, 2.14, 0.04, 0.36, 0, y, 0, warmWood);
        addBox(g, 1.9, 0.015, 0.02, 0, y - 0.025, 0.14, screenMat, false);
        for (let i = 0; i < 6; i++) {
          const itemMat = new THREE.MeshStandardMaterial({ color: colors[i % colors.length], roughness: 0.45 });
          addBox(g, 0.14, 0.24, 0.14, -0.75 + i * 0.3, y + 0.14, 0.02, itemMat);
        }
      }
      break;
    }
    case 'holo-route-table': {
      addCyl(g, 0.88, 0.75, 0.72, 0, 0.36, 0, darkMetal, 32);
      addCyl(g, 0.92, 0.92, 0.04, 0, 0.74, 0, screenMat, 32);
      const globe = new THREE.Mesh(
        new THREE.SphereGeometry(0.28, 24, 18),
        new THREE.MeshStandardMaterial({
          color: '#38bdf8',
          emissive: '#38bdf8',
          emissiveIntensity: 1.4,
          wireframe: true,
        }),
      );
      globe.name = 'animated_spin_globe';
      globe.position.set(0, 1.18, 0);
      g.add(globe);
      break;
    }
    case 'luggage-set': {
      addBox(g, 0.44, 0.68, 0.28, 0, 0.34, 0, darkMetal);
      addBox(g, 0.36, 0.5, 0.22, 0.42, 0.25, 0.08, fabricMat);
      break;
    }
    case 'pet-bed': {
      addCyl(g, 0.62, 0.66, 0.14, 0, 0.07, 0, fabricMat, 32);
      break;
    }
    case 'feeding-station': {
      addBox(g, 0.75, 0.14, 0.34, 0, 0.07, 0, warmWood);
      addCyl(g, 0.12, 0.11, 0.06, -0.18, 0.15, 0, matteWhite, 20);
      addCyl(g, 0.12, 0.11, 0.06, 0.18, 0.15, 0, matteWhite, 20);
      break;
    }
    case 'agility-tunnel': {
      const tunnel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.36, 0.36, 1.65, 24, 1, true, 0, Math.PI),
        fabricMat,
      );
      tunnel.rotation.z = Math.PI / 2;
      tunnel.position.set(0, 0.02, 0);
      tunnel.castShadow = true;
      g.add(tunnel);
      break;
    }
    case 'agility-hurdle': {
      addCyl(g, 0.03, 0.03, 0.75, -0.5, 0.375, 0, matteWhite, 12);
      addCyl(g, 0.03, 0.03, 0.75, 0.5, 0.375, 0, matteWhite, 12);
      addBox(g, 1.08, 0.04, 0.04, 0, 0.48, 0, screenMat, false);
      break;
    }
    case 'grooming-table': {
      addBox(g, 1.15, 0.06, 0.68, 0, 0.8, 0, matteWhite);
      addBox(g, 0.45, 0.78, 0.45, 0, 0.39, 0, darkMetal);
      break;
    }
    case 'dj-console': {
      addBox(g, 1.9, 0.88, 0.72, 0, 0.44, 0, darkMetal);
      const p1 = addCyl(g, 0.16, 0.16, 0.03, -0.45, 0.9, 0, screenMat, 24);
      const p2 = addCyl(g, 0.16, 0.16, 0.03, 0.45, 0.9, 0, screenMat, 24);
      p1.name = 'animated_spin_platter';
      p2.name = 'animated_spin_platter';
      break;
    }
    case 'floor-lamp': {
      addCyl(g, 0.18, 0.2, 0.03, 0, 0.015, 0, darkMetal, 20);
      addCyl(g, 0.02, 0.02, 1.65, 0, 0.84, 0, darkMetal, 12);
      addCyl(g, 0.16, 0.24, 0.28, 0, 1.65, 0, screenMat, 24);
      break;
    }
    case 'cinema-screen':
    case 'storyboard-wall': {
      addBox(g, 3.8, 1.95, 0.06, 0, 1.15, 0, darkMetal);
      addBox(g, 3.62, 1.78, 0.02, 0, 1.15, 0.035, screenMat, false);
      break;
    }
    case 'pet-companion': {
      addBox(g, 0.28, 0.26, 0.48, 0, 0.26, 0, warmWood);
      addBox(g, 0.2, 0.2, 0.22, 0, 0.44, 0.2, warmWood);
      break;
    }
    case 'human-seated':
    case 'human-standing':
    default: {
      const yOff = kind === 'human-seated' ? 0.35 : 0;
      addCyl(g, 0.14, 0.16, 0.75, 0, 0.82 - yOff * 0.4, 0, fabricMat, 16);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 14), matteWhite);
      head.position.set(0, 1.38 - yOff * 0.4, 0);
      g.add(head);
      break;
    }
  }

  return g;
}

export interface BuiltMultiRoom {
  root: THREE.Group;
  slotAnchors: Map<string, THREE.Group>;
  animatedObjects: THREE.Object3D[];
}

export function buildRoomArchitecture(
  room: RoomZoneConfig,
  maxAnisotropy: number,
): BuiltMultiRoom {
  const root = new THREE.Group();
  root.name = `room_${room.domainId}_${room.id}`;

  const { palette } = room;
  const floorTex = createProceduralFloorTexture(
    palette.floorStyle,
    palette.floorPrimary,
    palette.floorSecondary,
    maxAnisotropy,
  );
  const floorMat = new THREE.MeshStandardMaterial({
    map: floorTex,
    roughness: palette.floorStyle === 'obsidian-glass' ? 0.14 : palette.floorStyle === 'agility-turf' ? 0.88 : 0.36,
    metalness: palette.floorStyle === 'obsidian-glass' ? 0.22 : 0.06,
  });
  const wallMat = new THREE.MeshStandardMaterial({ color: palette.wallHex, roughness: 0.72, metalness: 0.04 });
  const trimMat = new THREE.MeshStandardMaterial({ color: palette.trimHex, roughness: 0.35, metalness: 0.55 });
  const accentLedMat = new THREE.MeshStandardMaterial({
    color: palette.accentHex,
    emissive: palette.accentHex,
    emissiveIntensity: 2.5,
    roughness: 0.2,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#93c5fd',
    transparent: true,
    opacity: 0.22,
    roughness: 0.08,
    metalness: 0.15,
  });

  // Floor slab + architectural plinth
  addBox(root, 7.6, 0.16, 6.8, 0, -0.08, 0, floorMat, false);
  addBox(root, 7.8, 0.12, 7.0, 0, -0.16, 0, trimMat, false);

  // Back wall (-Z)
  addBox(root, 7.6, 3.4, 0.18, 0, 1.7, -3.35, wallMat);

  // Domain & room-specific architectural storytelling + rugs + wall displays + plants
  if (room.domainId === 'gameria') {
    const screenMat = new THREE.MeshStandardMaterial({
      map: createDisplayScreenTexture(palette.accentHex, 'tactical'),
      emissiveMap: createDisplayScreenTexture(palette.accentHex, 'tactical'),
      emissive: '#ffffff',
      emissiveIntensity: 0.85,
    });
    addBox(root, 2.5, 1.3, 0.06, -0.8, 2.05, -3.22, trimMat);
    addBox(root, 2.34, 1.15, 0.02, -0.8, 2.05, -3.18, screenMat, false);
    addAreaRug(root, 3.6, 2.8, -0.7, -0.4, '#161b2a');
    for (let i = 0; i < 6; i++) {
      addBox(root, 0.18, 2.4, 0.04, 1.45 + i * 0.34, 1.65, -3.23, trimMat, false);
    }
  } else if (room.domainId === 'medical') {
    const medScreenMat = new THREE.MeshStandardMaterial({
      map: createDisplayScreenTexture(palette.accentHex, 'medical'),
      emissiveMap: createDisplayScreenTexture(palette.accentHex, 'medical'),
      emissive: '#ffffff',
      emissiveIntensity: 0.8,
    });
    addBox(root, 2.2, 1.15, 0.06, 0.4, 2.05, -3.22, trimMat);
    addBox(root, 2.06, 1.02, 0.02, 0.4, 2.05, -3.18, medScreenMat, false);
    addAreaRug(root, 3.4, 2.6, -0.6, -0.3, '#2b3338');
    addPottedPlant(root, 2.75, -2.55);
  } else if (room.domainId === 'travel') {
    const travelScreenMat = new THREE.MeshStandardMaterial({
      map: createDisplayScreenTexture(palette.accentHex, 'travel'),
      emissiveMap: createDisplayScreenTexture(palette.accentHex, 'travel'),
      emissive: '#ffffff',
      emissiveIntensity: 0.85,
    });
    addBox(root, 2.6, 1.25, 0.06, 0.2, 2.05, -3.22, trimMat);
    addBox(root, 2.44, 1.12, 0.02, 0.2, 2.05, -3.18, travelScreenMat, false);
    addAreaRug(root, 3.6, 2.8, -0.6, -0.2, '#222b3d');
    addPottedPlant(root, 2.85, -2.45);
  } else if (room.domainId === 'pet') {
    addAreaRug(root, 3.5, 2.6, -0.7, -0.2, room.id === 'agility-arena' ? '#1a3822' : '#423124');
    addPottedPlant(root, 2.75, -2.55);
  } else if (room.domainId === 'music') {
    const musicScreenMat = new THREE.MeshStandardMaterial({
      map: createDisplayScreenTexture(palette.accentHex, 'music'),
      emissiveMap: createDisplayScreenTexture(palette.accentHex, 'music'),
      emissive: '#ffffff',
      emissiveIntensity: 0.85,
    });
    addBox(root, 2.3, 1.1, 0.06, 0.6, 2.05, -3.22, trimMat);
    addBox(root, 2.14, 0.96, 0.02, 0.6, 2.05, -3.18, musicScreenMat, false);
    addAreaRug(root, 3.5, 2.6, -0.8, -0.2, '#2b1e1a');
  } else if (room.domainId === 'video') {
    addAreaRug(root, 3.8, 2.8, -0.8, -0.3, '#21151d');
    // Warm theater wall sconces
    for (const sx of [-2.8, 2.2]) {
      addBox(root, 0.14, 0.34, 0.1, sx, 2.1, -3.2, accentLedMat, false);
    }
  }

  // Left wall (-X) tailored by room
  if (room.id === 'departure-lounge') {
    const skylineMat = new THREE.MeshStandardMaterial({
      map: createSkylineTexture(palette.accentHex),
      emissiveMap: createSkylineTexture(palette.accentHex),
      emissive: '#ffffff',
      emissiveIntensity: 0.75,
    });
    addBox(root, 0.14, 2.9, 5.8, -3.72, 1.65, -0.2, skylineMat, false);
    for (const mz of [-2.8, -1.5, -0.2, 1.1, 2.4]) {
      addBox(root, 0.18, 3.0, 0.07, -3.68, 1.65, mz, trimMat);
    }
  } else if (room.id === 'taste-terrace') {
    addBox(root, 0.22, 1.05, 6.4, -3.68, 0.525, 0, trimMat);
    for (const sz of [-2.4, -0.6, 1.2, 2.8]) {
      addBox(root, 0.26, 2.8, 0.26, -3.68, 1.4, sz, wallMat);
      addBox(root, 0.12, 0.24, 0.12, -3.52, 2.1, sz, accentLedMat, false);
    }
  } else if (room.id === 'consultation-lounge') {
    addBox(root, 0.18, 3.4, 2.4, -3.72, 1.7, -2.0, wallMat);
    addBox(root, 0.06, 2.9, 3.4, -3.72, 1.5, 0.9, glassMat, false);
    addBox(root, 7.4, 0.05, 0.05, 0, 3.25, -3.22, accentLedMat, false);
  } else if (room.id === 'agility-arena') {
    addBox(root, 0.16, 1.1, 6.4, -3.72, 0.55, 0, wallMat);
    addBox(root, 7.4, 0.08, 0.08, 0, 3.2, -3.2, accentLedMat, false);
  } else {
    addBox(root, 0.18, 3.4, 6.6, -3.72, 1.7, 0, wallMat);
    addBox(root, 0.05, 2.8, 0.06, -3.6, 1.6, -1.8, accentLedMat, false);
    addBox(root, 0.05, 2.8, 0.06, -3.6, 1.6, 0.4, accentLedMat, false);
    addBox(root, 7.4, 0.04, 0.04, 0, 3.28, -3.23, accentLedMat, false);
  }

  // Instantiate named asset slots with contact shadows & refined fallbacks
  const slotAnchors = new Map<string, THREE.Group>();
  const animatedObjects: THREE.Object3D[] = [];

  for (const slot of room.slots) {
    const anchor = new THREE.Group();
    anchor.name = `slot_${slot.slotId}`;
    anchor.position.set(...slot.position);
    if (slot.rotationY) anchor.rotation.y = slot.rotationY;
    if (slot.scale) anchor.scale.setScalar(slot.scale);

    // Grounded contact shadow for characters, pets, and major seating
    if (
      slot.position[1] === 0 &&
      (/avatar|gamer|friend|pet_dog|chair|sofa|table|scanner/i.test(slot.slotId) ||
        slot.pose !== undefined)
    ) {
      addContactShadow(anchor, /sofa|scanner/i.test(slot.slotId) ? 0.95 : 0.42);
    }

    const fallback = buildFallbackProp(slot.fallbackKind, slot.tintHex ?? palette.accentHex);
    fallback.name = `fallback_${slot.slotId}`;
    anchor.add(fallback);

    fallback.traverse((obj) => {
      if (obj.name.startsWith('animated_spin_')) {
        animatedObjects.push(obj);
      }
    });

    root.add(anchor);
    slotAnchors.set(slot.slotId, anchor);
  }

  return { root, slotAnchors, animatedObjects };
}

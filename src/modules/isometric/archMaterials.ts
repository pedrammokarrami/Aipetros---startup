import * as THREE from 'three';
import type { AnimatedActor, HologramRigHandles } from './domainEnvironments';

/* ============================================================================
 * PROCEDURAL PBR CANVAS TEXTURES (UE5 ARCHITECTURAL VISUALIZATION STYLE)
 * ========================================================================== */

function createCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1,
  srgb = true,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = Math.min(8, Math.max(1, anisotropy));
  tex.needsUpdate = true;
  return tex;
}

/** Reflective dark architectural glass / honed stone tile texture with subtle veining & hairline seams */
export function createReflectiveDarkFloorTexture(
  anisotropy: number,
  baseHex = '#10151c',
  veinHex = '#1d2734',
  seamHex = '#090d12',
  repeat = 4,
): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 512);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle architectural stone/glass mineral variation
  for (let i = 0; i < 18; i++) {
    const gx = (i * 97) % 512;
    const gy = (i * 151) % 512;
    const rad = 90 + (i % 4) * 55;
    const grad = ctx.createRadialGradient(gx, gy, 8, gx, gy, rad);
    grad.addColorStop(0, `${veinHex}55`);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);
  }

  // Delicate diagonal mineral veins
  ctx.strokeStyle = `${veinHex}44`;
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 9; i++) {
    ctx.beginPath();
    let x = (i * 67) % 512;
    let y = 0;
    ctx.moveTo(x, y);
    for (let s = 1; s <= 8; s++) {
      x += Math.sin(i * 1.7 + s * 0.9) * 34;
      y = s * 64;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Large-format 2x2 architectural slab seams
  ctx.strokeStyle = seamHex;
  ctx.lineWidth = 3;
  ctx.strokeRect(1.5, 1.5, 509, 509);
  ctx.beginPath();
  ctx.moveTo(256, 0);
  ctx.lineTo(256, 512);
  ctx.moveTo(0, 256);
  ctx.lineTo(512, 256);
  ctx.stroke();

  // Subtle specular edge bevel highlight
  ctx.strokeStyle = 'rgba(255,255,255,0.035)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(258, 0);
  ctx.lineTo(258, 512);
  ctx.moveTo(0, 258);
  ctx.lineTo(512, 258);
  ctx.stroke();

  return finalizeTexture(canvas, anisotropy, repeat, repeat, true);
}

/** Warm natural oak or walnut hardwood plank texture */
export function createNaturalWoodTexture(
  anisotropy: number,
  tone: 'oak' | 'walnut' | 'smoked' = 'oak',
  repeatX = 3,
  repeatY = 3,
): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 512);
  const palettes = {
    oak: { base: '#9e7a56', plank: ['#a98560', '#96714d', '#b18e69', '#8c6744'], grain: '#6a4b2e', seam: '#4c341f' },
    walnut: { base: '#5a3d29', plank: ['#65452e', '#513623', '#6e4c34', '#4a301f'], grain: '#311d11', seam: '#22130a' },
    smoked: { base: '#342923', plank: ['#3d3029', '#2f241f', '#44362e', '#281f1a'], grain: '#1a1310', seam: '#120d0b' },
  };
  const p = palettes[tone];
  ctx.fillStyle = p.base;
  ctx.fillRect(0, 0, 512, 512);

  const plankH = 64;
  for (let row = 0; row < 8; row++) {
    const y = row * plankH;
    const offset = (row % 3) * 170;
    for (let col = -1; col < 3; col++) {
      const x = col * 256 + offset;
      ctx.fillStyle = p.plank[(row * 3 + col + 4) % p.plank.length];
      ctx.fillRect(x, y, 256, plankH);

      // Organic longitudinal wood grain
      ctx.strokeStyle = `${p.grain}3a`;
      ctx.lineWidth = 1.2;
      for (let g = 0; g < 16; g++) {
        const gy = y + 3 + g * 3.8;
        ctx.beginPath();
        ctx.moveTo(x, gy);
        ctx.bezierCurveTo(
          x + 85,
          gy + Math.sin(row + g) * 2.4,
          x + 170,
          gy - Math.cos(row * 2 + g) * 2.4,
          x + 256,
          gy,
        );
        ctx.stroke();
      }
      // End joint
      ctx.strokeStyle = `${p.seam}aa`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + plankH);
      ctx.stroke();
    }
    ctx.strokeStyle = `${p.seam}cc`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  return finalizeTexture(canvas, anisotropy, repeatX, repeatY, true);
}

/** Acoustic slatted timber wall texture */
export function createAcousticSlatWallTexture(
  anisotropy: number,
  slatHex = '#6c4b32',
  feltHex = '#141316',
  repeatX = 4,
): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256, 256);
  ctx.fillStyle = feltHex;
  ctx.fillRect(0, 0, 256, 256);

  const count = 12;
  const stride = 256 / count;
  for (let i = 0; i < count; i++) {
    const x = i * stride + 3;
    const w = stride - 7;
    const grad = ctx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, '#00000040');
    grad.addColorStop(0.18, slatHex);
    grad.addColorStop(0.82, slatHex);
    grad.addColorStop(1, '#00000055');
    ctx.fillStyle = grad;
    ctx.fillRect(x, 0, w, 256);

    ctx.fillStyle = 'rgba(255,245,230,0.06)';
    ctx.fillRect(x + 2, 0, 2, 256);
  }

  return finalizeTexture(canvas, anisotropy, repeatX, 1, true);
}

/** Lush indoor agility turf micro-speckled texture */
export function createAgilityTurfTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 512);
  ctx.fillStyle = '#245234';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle mowed lane tonal bands
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(62, 134, 82, 0.22)' : 'rgba(18, 48, 28, 0.22)';
    ctx.fillRect(i * 128, 0, 128, 512);
  }

  // Fine blade speckle
  const colors = ['#2f6b42', '#1d442a', '#3d7d50', '#2a5e3a', '#4a8c5a'];
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 6500; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    ctx.fillStyle = colors[Math.floor(rand() * colors.length)];
    ctx.fillRect(x, y, 2, 4);
  }

  // Crisp subtle agility lane guide line
  ctx.strokeStyle = 'rgba(244, 248, 240, 0.22)';
  ctx.lineWidth = 4;
  ctx.strokeRect(18, 18, 476, 476);

  return finalizeTexture(canvas, anisotropy, 2, 2, true);
}

/** Dark woven acoustic fabric / cinema carpet texture */
export function createAcousticFabricTexture(
  anisotropy: number,
  baseHex = '#1b1d24',
  weaveHex = '#272a34',
  repeat = 5,
): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256, 256);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = weaveHex;
  for (let y = 0; y < 256; y += 6) {
    for (let x = (y % 12 === 0 ? 0 : 3); x < 256; x += 6) {
      ctx.fillRect(x, y, 3, 2);
    }
  }
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  for (let y = 3; y < 256; y += 6) {
    ctx.fillRect(0, y, 256, 1);
  }

  return finalizeTexture(canvas, anisotropy, repeat, repeat, true);
}

/** Travel VIP Lounge panoramic twilight airport tarmac & golden horizon sky */
export function createAirportPanoramaTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(1024, 512);

  // Deep twilight sky gradient
  const sky = ctx.createLinearGradient(0, 0, 0, 360);
  sky.addColorStop(0.0, '#070c18');
  sky.addColorStop(0.38, '#101d35');
  sky.addColorStop(0.72, '#2d3b54');
  sky.addColorStop(0.88, '#9c5a38');
  sky.addColorStop(1.0, '#e39a56');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1024, 365);

  // Soft golden sun glow low on horizon
  const sunGlow = ctx.createRadialGradient(660, 345, 10, 660, 345, 290);
  sunGlow.addColorStop(0, 'rgba(255, 218, 152, 0.85)');
  sunGlow.addColorStop(0.35, 'rgba(244, 152, 78, 0.36)');
  sunGlow.addColorStop(1, 'rgba(244, 152, 78, 0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(0, 0, 1024, 420);

  // Subtle high altitude dusk clouds
  for (let i = 0; i < 14; i++) {
    const cx = 60 + i * 74;
    const cy = 120 + (i % 4) * 38;
    const grad = ctx.createRadialGradient(cx, cy, 8, cx, cy, 90);
    grad.addColorStop(0, 'rgba(255, 196, 148, 0.14)');
    grad.addColorStop(1, 'rgba(255, 196, 148, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(cx - 100, cy - 30, 200, 60);
  }

  // Distant terminal & city skyline silhouette
  ctx.fillStyle = '#0c121e';
  ctx.fillRect(0, 355, 1024, 157);
  for (let i = 0; i < 42; i++) {
    const bx = i * 26;
    const bh = 14 + ((i * 37) % 44);
    ctx.fillStyle = '#0e1624';
    ctx.fillRect(bx, 355 - bh, 22, bh);
    // Warm lit tower windows
    ctx.fillStyle = 'rgba(255, 216, 140, 0.45)';
    for (let wy = 355 - bh + 5; wy < 350; wy += 7) {
      if ((i + wy) % 3 !== 0) {
        ctx.fillRect(bx + 4, wy, 4, 2);
        ctx.fillRect(bx + 12, wy, 5, 2);
      }
    }
  }

  // Illuminated airport runway apron & perspective approach lights
  const tarmac = ctx.createLinearGradient(0, 358, 0, 512);
  tarmac.addColorStop(0, '#141a26');
  tarmac.addColorStop(1, '#090d14');
  ctx.fillStyle = tarmac;
  ctx.fillRect(0, 358, 1024, 154);

  // Runway centerline & amber/cyan taxiway lights
  for (let i = 0; i < 24; i++) {
    const lx = 40 + i * 42;
    const isCyan = i % 3 === 0;
    const glow = ctx.createRadialGradient(lx, 388, 1, lx, 388, 12);
    glow.addColorStop(0, isCyan ? 'rgba(110, 232, 255, 0.95)' : 'rgba(255, 204, 112, 0.95)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(lx - 14, 374, 28, 28);
  }

  // Subtle distant airliner tail silhouette on the tarmac
  ctx.fillStyle = '#121a28';
  ctx.beginPath();
  ctx.moveTo(220, 368);
  ctx.lineTo(315, 364);
  ctx.lineTo(332, 338);
  ctx.lineTo(342, 338);
  ctx.lineTo(334, 365);
  ctx.lineTo(345, 372);
  ctx.lineTo(220, 372);
  ctx.closePath();
  ctx.fill();

  return finalizeTexture(canvas, anisotropy, 1, 1, true);
}

/** Curved cinema screen widescreen atmospheric frame artwork */
export function createCinemaScreenTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(1024, 512);

  // Cinematic anamorphic twilight desert/ocean horizon vista
  const bg = ctx.createLinearGradient(0, 0, 1024, 512);
  bg.addColorStop(0, '#0a1228');
  bg.addColorStop(0.45, '#1d2444');
  bg.addColorStop(0.76, '#6e3446');
  bg.addColorStop(1, '#d87a4a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 512);

  // Luminous golden-rose cinematic sun / planetary horizon glow
  const glow = ctx.createRadialGradient(540, 275, 20, 540, 275, 330);
  glow.addColorStop(0, 'rgba(255, 232, 188, 0.96)');
  glow.addColorStop(0.28, 'rgba(244, 134, 92, 0.56)');
  glow.addColorStop(0.65, 'rgba(130, 62, 118, 0.25)');
  glow.addColorStop(1, 'rgba(10, 14, 30, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 1024, 512);

  // Layered distant mountain / dune silhouettes
  ctx.fillStyle = '#171329';
  ctx.beginPath();
  ctx.moveTo(0, 355);
  ctx.quadraticCurveTo(220, 295, 440, 335);
  ctx.quadraticCurveTo(680, 370, 1024, 305);
  ctx.lineTo(1024, 512);
  ctx.lineTo(0, 512);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#0c0c19';
  ctx.beginPath();
  ctx.moveTo(0, 415);
  ctx.quadraticCurveTo(310, 368, 620, 405);
  ctx.quadraticCurveTo(840, 425, 1024, 388);
  ctx.lineTo(1024, 512);
  ctx.lineTo(0, 512);
  ctx.closePath();
  ctx.fill();

  // Anamorphic lens flare streak
  const flare = ctx.createLinearGradient(160, 275, 920, 275);
  flare.addColorStop(0, 'rgba(120, 195, 255, 0)');
  flare.addColorStop(0.5, 'rgba(180, 224, 255, 0.34)');
  flare.addColorStop(1, 'rgba(120, 195, 255, 0)');
  ctx.fillStyle = flare;
  ctx.fillRect(160, 271, 760, 7);

  // Subtle letterbox matte bars
  ctx.fillStyle = '#05060a';
  ctx.fillRect(0, 0, 1024, 34);
  ctx.fillRect(0, 478, 1024, 34);

  return finalizeTexture(canvas, anisotropy, 1, 1, true);
}

/** Curved gaming monitor tactical HUD artwork */
export function createGamingMonitorTexture(
  anisotropy: number,
  variant: 'left' | 'right',
): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 256);
  const bg = ctx.createLinearGradient(0, 0, 512, 256);
  bg.addColorStop(0, '#070b16');
  bg.addColorStop(0.5, variant === 'left' ? '#0d1d34' : '#181030');
  bg.addColorStop(1, '#09111f');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 256);

  // Perspective neon horizon grid
  ctx.strokeStyle = variant === 'left' ? 'rgba(56, 189, 248, 0.25)' : 'rgba(167, 139, 250, 0.25)';
  ctx.lineWidth = 1.2;
  for (let y = 135; y <= 256; y += 18) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }
  for (let i = -5; i <= 5; i++) {
    ctx.beginPath();
    ctx.moveTo(256 + i * 24, 135);
    ctx.lineTo(256 + i * 95, 256);
    ctx.stroke();
  }

  // Focal telemetry graphic
  if (variant === 'left') {
    const glow = ctx.createRadialGradient(256, 122, 6, 256, 122, 92);
    glow.addColorStop(0, 'rgba(56, 189, 248, 0.85)');
    glow.addColorStop(0.45, 'rgba(56, 189, 248, 0.22)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(140, 20, 232, 200);

    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(256, 122, 46, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#f43f5e';
    ctx.beginPath();
    ctx.arc(256, 122, 28, -0.6, 2.2);
    ctx.stroke();
  } else {
    // Waveform & squad radar telemetry
    ctx.strokeStyle = '#a78bfa';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let x = 32; x < 480; x += 12) {
      const y = 115 + Math.sin(x * 0.045) * 32 + Math.cos(x * 0.11) * 14;
      if (x === 32) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Accent bar clusters
    for (let b = 0; b < 8; b++) {
      const h = 24 + ((b * 29) % 72);
      ctx.fillStyle = b % 2 === 0 ? 'rgba(56, 189, 248, 0.72)' : 'rgba(167, 139, 250, 0.72)';
      ctx.fillRect(58 + b * 48, 224 - h, 24, h);
    }
  }

  // Crisp subtle monitor glass scanline frame
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 2;
  ctx.strokeRect(8, 8, 496, 240);

  return finalizeTexture(canvas, anisotropy, 1, 1, true);
}

/* ============================================================================
 * SOFT CONTACT SHADOWS & VOLUMETRIC LIGHT SHAFTS
 * ========================================================================== */

let sharedContactShadowTex: THREE.CanvasTexture | null = null;

function getContactShadowTexture(): THREE.CanvasTexture {
  if (sharedContactShadowTex) return sharedContactShadowTex;
  const [canvas, ctx] = createCanvas(128, 128);
  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  grad.addColorStop(0.0, 'rgba(0, 0, 0, 0.86)');
  grad.addColorStop(0.45, 'rgba(0, 0, 0, 0.42)');
  grad.addColorStop(0.8, 'rgba(0, 0, 0, 0.11)');
  grad.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  sharedContactShadowTex = tex;
  return tex;
}

/** Grounded soft radial contact shadow placed cleanly above floor/rug planes (works on GPU & Software WebGL) */
export function addContactShadow(
  parent: THREE.Object3D,
  x: number,
  z: number,
  radiusX: number,
  radiusZ = radiusX,
  opacity = 0.62,
  y = 0.028,
): THREE.Mesh {
  const mat = new THREE.MeshBasicMaterial({
    map: getContactShadowTexture(),
    transparent: true,
    opacity,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(radiusX * 2, radiusZ * 2), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(x, y, z);
  mesh.renderOrder = 2;
  parent.add(mesh);
  return mesh;
}

let sharedWallAOTex: THREE.CanvasTexture | null = null;
function getWallAOTexture(): THREE.CanvasTexture {
  if (sharedWallAOTex) return sharedWallAOTex;
  const [canvas, ctx] = createCanvas(64, 128);
  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0.0, 'rgba(0, 0, 0, 0.72)');
  grad.addColorStop(0.42, 'rgba(0, 0, 0, 0.28)');
  grad.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  sharedWallAOTex = tex;
  return tex;
}

/** Subtle UE5-style baked ambient occlusion shadow bands along wall-floor joints */
export function addWallFloorAO(
  root: THREE.Group,
  roomW: number,
  roomD: number,
  backZ: number,
  leftX: number,
  centerZ = -0.35,
): void {
  const aoMat = new THREE.MeshBasicMaterial({
    map: getWallAOTexture(),
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });

  // Back wall floor AO strip
  const backStrip = new THREE.Mesh(new THREE.PlaneGeometry(roomW, 0.85), aoMat);
  backStrip.rotation.x = -Math.PI / 2;
  backStrip.position.set(0, 0.025, backZ + 0.52);
  backStrip.renderOrder = 2;
  root.add(backStrip);

  // Left wall floor AO strip
  const leftStrip = new THREE.Mesh(new THREE.PlaneGeometry(roomD, 0.85), aoMat);
  leftStrip.rotation.x = -Math.PI / 2;
  leftStrip.rotation.z = -Math.PI / 2;
  leftStrip.position.set(leftX + 0.52, 0.025, centerZ);
  leftStrip.renderOrder = 2;
  root.add(leftStrip);
}

/** Atmospheric volumetric light shaft / cone using soft edge-faded additive shader */
export function createVolumetricShaft(
  colorHex: string,
  topRadius: number,
  bottomRadius: number,
  height: number,
  opacity = 0.12,
): THREE.Mesh {
  const geo = new THREE.CylinderGeometry(topRadius, bottomRadius, height, 28, 1, true);
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uOpacity: { value: opacity },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        float edgeFade = pow(abs(dot(normalize(vNormal), normalize(vViewDir))), 1.35);
        float verticalFade = smoothstep(0.0, 0.35, vUv.y) * smoothstep(1.0, 0.12, vUv.y);
        float alpha = edgeFade * verticalFade * uOpacity;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 3;
  return mesh;
}

/** Soft tilted planar volumetric sunbeam sheet (ideal for panoramic windows) */
export function createVolumetricWindowBeam(
  colorHex: string,
  width: number,
  length: number,
  opacity = 0.13,
): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(width, length);
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uOpacity: { value: opacity },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        float sideSoft = smoothstep(0.0, 0.28, vUv.x) * smoothstep(1.0, 0.72, vUv.x);
        float lengthFade = smoothstep(0.0, 0.55, vUv.y) * smoothstep(1.0, 0.78, vUv.y);
        float alpha = sideSoft * lengthFade * uOpacity;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 3;
  return mesh;
}

/* ============================================================================
 * GROUNDED ARCHITECTURAL SURROUND (ELIMINATES FLOATING SLAB)
 * ========================================================================== */

/** Seamless infinite-horizon architectural ground extending smoothly into scene fog */
export function addArchitecturalSurround(
  root: THREE.Group,
  surroundHex: string,
  accentTrimHex: string,
  roomW: number,
  roomD: number,
  centerZ = -0.35,
): void {
  const surround = new THREE.Mesh(
    new THREE.CircleGeometry(68, 48),
    new THREE.MeshStandardMaterial({
      color: surroundHex,
      roughness: 0.92,
      metalness: 0.06,
    }),
  );
  surround.rotation.x = -Math.PI / 2;
  surround.position.set(0, -0.04, centerZ);
  surround.receiveShadow = true;
  root.add(surround);

  // Subtle recessed architectural threshold trim framing the interior floor flush with surround
  const trimMat = new THREE.MeshStandardMaterial({
    color: accentTrimHex,
    roughness: 0.28,
    metalness: 0.82,
  });
  const frontTrim = new THREE.Mesh(new THREE.BoxGeometry(roomW + 0.14, 0.025, 0.06), trimMat);
  frontTrim.position.set(0, -0.005, centerZ + roomD / 2 + 0.02);
  root.add(frontTrim);

  const rightTrim = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.025, roomD + 0.14), trimMat);
  rightTrim.position.set(roomW / 2 + 0.02, -0.005, centerZ);
  root.add(rightTrim);
}

/* ============================================================================
 * REALISTIC SCULPTED ARCHITECTURAL-SCALE HUMAN AVATARS (NO PEG FIGURES)
 * ========================================================================== */

export interface ArchitecturalAvatarOptions {
  x: number;
  y?: number;
  z: number;
  rotY: number;
  pose: 'standing' | 'seated';
  outfitHex: string;
  trouserHex: string;
  skinHex?: string;
  hairHex?: string;
  accentHex?: string;
  phase: number;
  scale?: number;
}

/**
 * Builds a sleek, realistically proportioned (~1.74m) sculpted architectural human silhouette
 * using smooth LatheGeometry torso/limbs, articulated elbows & knees, and grounded contact shadow.
 */
export function buildArchitecturalAvatar(
  parent: THREE.Object3D,
  opts: ArchitecturalAvatarOptions,
): AnimatedActor {
  const g = new THREE.Group();
  const baseY = opts.y ?? 0;
  g.position.set(opts.x, baseY, opts.z);
  g.rotation.y = opts.rotY;
  const s = opts.scale ?? 1.0;
  g.scale.setScalar(s);

  const outfitMat = new THREE.MeshStandardMaterial({
    color: opts.outfitHex,
    roughness: 0.68,
    metalness: 0.06,
  });
  const trouserMat = new THREE.MeshStandardMaterial({
    color: opts.trouserHex,
    roughness: 0.78,
    metalness: 0.04,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: opts.skinHex ?? '#d4aa8c',
    roughness: 0.56,
    metalness: 0.02,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: opts.hairHex ?? '#1c1816',
    roughness: 0.62,
    metalness: 0.08,
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: '#14171d',
    roughness: 0.36,
    metalness: 0.24,
  });

  // Sculpted anatomical torso profile via LatheGeometry (pelvis -> tapered waist -> chest -> shoulders)
  const torsoPts = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.145, 0.03),
    new THREE.Vector2(0.155, 0.12),
    new THREE.Vector2(0.132, 0.24),
    new THREE.Vector2(0.158, 0.40),
    new THREE.Vector2(0.172, 0.51),
    new THREE.Vector2(0.135, 0.57),
    new THREE.Vector2(0.058, 0.60),
  ];
  const torsoGeo = new THREE.LatheGeometry(torsoPts, 18);
  torsoGeo.scale(1.08, 1.0, 0.74);

  const isSeated = opts.pose === 'seated';
  const hipY = isSeated ? 0.46 : 0.88;

  const upperBody = new THREE.Group();
  upperBody.position.y = hipY;
  if (isSeated) {
    upperBody.rotation.x = -0.06; // subtle relaxed lean
  }
  g.add(upperBody);

  const torso = new THREE.Mesh(torsoGeo, outfitMat);
  torso.castShadow = true;
  upperBody.add(torso);

  // Subtle architectural collar / lapel trim
  if (opts.accentHex) {
    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.072, 0.014, 8, 18),
      new THREE.MeshStandardMaterial({ color: opts.accentHex, roughness: 0.45, metalness: 0.22 }),
    );
    collar.rotation.x = Math.PI / 2 + 0.14;
    collar.position.set(0, 0.575, 0.01);
    upperBody.add(collar);
  }

  // Smooth sculpted shoulders cap
  const shoulderBridge = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.26, 8, 14), outfitMat);
  shoulderBridge.rotation.z = Math.PI / 2;
  shoulderBridge.scale.set(1, 1, 0.85);
  shoulderBridge.position.set(0, 0.505, 0);
  shoulderBridge.castShadow = true;
  upperBody.add(shoulderBridge);

  // Neck + Sculpted Head Group
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.60, 0.008);
  upperBody.add(headGroup);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.052, 0.095, 12), skinMat);
  neck.position.y = 0.035;
  headGroup.add(neck);

  // Sculpted oval cranium + tapered jaw
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.102, 18, 16), skinMat);
  head.scale.set(0.86, 1.08, 0.94);
  head.position.set(0, 0.165, 0.006);
  head.castShadow = true;
  headGroup.add(head);

  // Sleek sculpted hair crown
  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.107, 16, 14, 0, Math.PI * 2, 0, Math.PI * 0.62),
    hairMat,
  );
  hair.scale.set(0.89, 1.04, 0.98);
  hair.position.set(0, 0.178, -0.006);
  headGroup.add(hair);

  // Articulated 2-segment Arms (upper arm + elbow + tapered forearm + hand)
  const buildArm = (side: -1 | 1): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.195, 0.505, 0);

    const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.21, 6, 10), outfitMat);
    upperArm.position.y = -0.135;
    upperArm.castShadow = true;
    pivot.add(upperArm);

    const forearmPivot = new THREE.Group();
    forearmPivot.position.set(0, -0.26, 0);
    forearmPivot.rotation.x = isSeated ? -1.05 : -0.28;
    forearmPivot.rotation.z = side * (isSeated ? -0.18 : -0.06);
    pivot.add(forearmPivot);

    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.034, 0.19, 6, 10), outfitMat);
    forearm.position.y = -0.11;
    forearmPivot.add(forearm);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), skinMat);
    hand.scale.set(0.85, 1.15, 0.65);
    hand.position.y = -0.235;
    forearmPivot.add(hand);

    pivot.rotation.z = side * 0.09;
    pivot.rotation.x = isSeated ? -0.28 : 0.06;
    upperBody.add(pivot);
    return pivot;
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  // Articulated 2-segment Legs (standing contrapposto OR natural seated knees) with seamless knee overlap
  const buildLeg = (side: -1 | 1) => {
    const hipX = side * 0.088;
    if (isSeated) {
      const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.064, 0.34, 8, 12), trouserMat);
      thigh.rotation.x = Math.PI / 2 - 0.06;
      thigh.position.set(hipX, hipY - 0.01, 0.19);
      thigh.castShadow = true;
      g.add(thigh);

      const knee = new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 10), trouserMat);
      knee.position.set(hipX, hipY - 0.02, 0.36);
      g.add(knee);

      const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.36, 8, 12), trouserMat);
      shin.rotation.x = 0.05;
      shin.position.set(hipX, 0.23, 0.375);
      shin.castShadow = true;
      g.add(shin);

      const shoe = new THREE.Mesh(new THREE.CapsuleGeometry(0.038, 0.12, 6, 10), shoeMat);
      shoe.rotation.x = Math.PI / 2;
      shoe.scale.set(1.0, 1.0, 0.72);
      shoe.position.set(hipX, 0.035, 0.43);
      g.add(shoe);
    } else {
      const strideZ = side * 0.025;
      const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.064, 0.38, 8, 12), trouserMat);
      thigh.position.set(hipX, 0.69, strideZ);
      thigh.castShadow = true;
      g.add(thigh);

      const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.40, 8, 12), trouserMat);
      shin.position.set(hipX * 1.03, 0.27, -strideZ * 0.4);
      shin.castShadow = true;
      g.add(shin);

      const shoe = new THREE.Mesh(new THREE.CapsuleGeometry(0.038, 0.12, 6, 10), shoeMat);
      shoe.rotation.x = Math.PI / 2;
      shoe.scale.set(1.0, 1.0, 0.72);
      shoe.position.set(hipX * 1.03, 0.035, 0.045 - strideZ * 0.4);
      g.add(shoe);
    }
  };
  buildLeg(-1);
  buildLeg(1);

  // Soft contact shadow directly under avatar feet
  addContactShadow(g, 0, isSeated ? 0.35 : 0.02, 0.36, 0.3, 0.56, 0.029);

  parent.add(g);
  return {
    root: g,
    kind: 'human',
    head: headGroup,
    leftArm,
    rightArm,
    basePos: new THREE.Vector3(opts.x, baseY, opts.z),
    baseRotY: opts.rotY,
    phase: opts.phase,
    speed: 0.72,
  };
}

/* ============================================================================
 * REFINED SCULPTED BOUTIQUE PET (FOR PET STUDIO AGILITY TURF)
 * ========================================================================== */

export function buildBoutiquePet(
  parent: THREE.Object3D,
  x: number,
  z: number,
  coatHex: string,
  collarHex: string,
  phase: number,
  orbitRadius = 0.65,
): AnimatedActor {
  const g = new THREE.Group();
  g.position.set(x, 0, z);

  const coatMat = new THREE.MeshStandardMaterial({ color: coatHex, roughness: 0.74, metalness: 0.04 });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#1b1613', roughness: 0.42 });
  const collarMat = new THREE.MeshStandardMaterial({ color: collarHex, roughness: 0.32, metalness: 0.35 });

  // Sculpted rounded torso
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.135, 0.30, 8, 14), coatMat);
  body.rotation.x = Math.PI / 2;
  body.position.set(0, 0.28, 0);
  body.castShadow = true;
  g.add(body);

  // Chest fullness
  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.145, 12, 12), coatMat);
  chest.position.set(0, 0.30, 0.14);
  g.add(chest);

  // Collar + brass tag
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.108, 0.018, 8, 16), collarMat);
  collar.rotation.x = Math.PI / 2 - 0.32;
  collar.position.set(0, 0.37, 0.21);
  g.add(collar);

  // Head + muzzle + ears
  const head = new THREE.Group();
  head.position.set(0, 0.43, 0.26);
  g.add(head);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 12), coatMat);
  cranium.castShadow = true;
  head.add(cranium);

  const muzzle = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.07, 6, 10), coatMat);
  muzzle.rotation.x = Math.PI / 2;
  muzzle.position.set(0, -0.025, 0.11);
  head.add(muzzle);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), darkMat);
  nose.position.set(0, -0.015, 0.165);
  head.add(nose);

  for (const sx of [-0.088, 0.088]) {
    const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.075, 6, 8), coatMat);
    ear.position.set(sx, 0.02, -0.01);
    ear.rotation.z = sx > 0 ? -0.25 : 0.25;
    head.add(ear);
  }

  // 4 sculpted legs
  for (const [lx, lz] of [
    [-0.085, 0.14],
    [0.085, 0.14],
    [-0.085, -0.15],
    [0.085, -0.15],
  ]) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.18, 6, 8), coatMat);
    leg.position.set(lx, 0.12, lz);
    leg.castShadow = true;
    g.add(leg);
  }

  // Wagging sculpted tail
  const tail = new THREE.Group();
  tail.position.set(0, 0.34, -0.24);
  const tailMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.18, 6, 8), coatMat);
  tailMesh.rotation.x = -0.68;
  tailMesh.position.set(0, 0.08, -0.07);
  tail.add(tailMesh);
  g.add(tail);

  addContactShadow(g, 0, 0, 0.28, 0.34, 0.34, 0.018);
  parent.add(g);

  return {
    root: g,
    kind: 'pet',
    head,
    tail,
    basePos: new THREE.Vector3(x, 0, z),
    baseRotY: 0,
    phase,
    orbitRadius,
    speed: 0.95,
  };
}

/* ============================================================================
 * FLUSH ARCHITECTURAL HOLOGRAM EMITTER (REPLACES BULKY CENTRAL PEDESTAL)
 * ========================================================================== */

/**
 * Ultra-sleek recessed floor or tabletop architectural glass emitter ring (`height ~0.025m`).
 * Keeps bottom-to-top GLB hologram materialization seamless without any generic pedestal slab.
 */
export function buildFlushHologramEmitter(
  parent: THREE.Group,
  x: number,
  y: number,
  z: number,
  holoColorHex: string,
  beamMaterial: THREE.ShaderMaterial,
  radius = 0.56,
  beamHeight = 2.05,
): HologramRigHandles {
  const rig = new THREE.Group();
  rig.position.set(x, y, z);
  parent.add(rig);

  // Recessed brushed metal hairline bezel flush with floor or tabletop
  const bezel = new THREE.Mesh(
    new THREE.RingGeometry(radius * 0.92, radius * 1.06, 40),
    new THREE.MeshStandardMaterial({
      color: '#252c38',
      roughness: 0.24,
      metalness: 0.88,
      side: THREE.DoubleSide,
    }),
  );
  bezel.rotation.x = -Math.PI / 2;
  bezel.position.y = 0.016;
  rig.add(bezel);

  // Subtle glowing optical lens flush inside the bezel
  const emitterDiscMat = new THREE.MeshStandardMaterial({
    color: holoColorHex,
    emissive: holoColorHex,
    emissiveIntensity: 1.45,
    roughness: 0.14,
    metalness: 0.15,
    transparent: true,
    opacity: 0.65,
  });
  const emitterDisc = new THREE.Mesh(new THREE.CircleGeometry(radius * 0.90, 40), emitterDiscMat);
  emitterDisc.rotation.x = -Math.PI / 2;
  emitterDisc.position.y = 0.015;
  rig.add(emitterDisc);

  const ringBottom = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.96, 0.014, 10, 48),
    new THREE.MeshBasicMaterial({
      color: holoColorHex,
      transparent: true,
      opacity: 0.82,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  ringBottom.rotation.x = Math.PI / 2;
  ringBottom.position.y = 0.022;
  rig.add(ringBottom);

  const ringScan = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.84, 0.016, 10, 48),
    new THREE.MeshBasicMaterial({
      color: holoColorHex,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  ringScan.rotation.x = Math.PI / 2;
  ringScan.position.y = 0.08;
  rig.add(ringScan);

  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.88, radius * 0.72, beamHeight, 32, 1, true),
    beamMaterial,
  );
  beam.position.y = beamHeight * 0.5 + 0.02;
  beam.renderOrder = 4;
  rig.add(beam);

  const pedestalLight = new THREE.PointLight(holoColorHex, 3.8, 7.2, 2.0);
  pedestalLight.position.set(0, 1.35, 0);
  rig.add(pedestalLight);

  const anchor = new THREE.Group();
  anchor.position.y = 0.03;
  rig.add(anchor);

  return {
    anchor,
    beamMaterial,
    ringBottom,
    ringScan,
    emitterDiscMat,
    pedestalLight,
    baseWorldY: y + 0.03,
    holoHeight: Math.max(1.35, beamHeight - 0.2),
  };
}

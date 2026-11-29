import * as THREE from 'three';
import type { ConsumerDomainConfig } from './startupPresets';
import {
  addArchitecturalSurround,
  addContactShadow,
  addWallFloorAO,
  buildArchitecturalAvatar,
  buildBoutiquePet,
  buildFlushHologramEmitter,
  createAcousticFabricTexture,
  createAcousticSlatWallTexture,
  createAgilityTurfTexture,
  createAirportPanoramaTexture,
  createCinemaScreenTexture,
  createGamingMonitorTexture,
  createNaturalWoodTexture,
  createReflectiveDarkFloorTexture,
  createVolumetricShaft,
  createVolumetricWindowBeam,
} from './archMaterials';

export interface HologramUniforms {
  uTime: { value: number };
  uMaterialize: { value: number };
  uMinY: { value: number };
  uMaxY: { value: number };
  uHoloColor: { value: THREE.Color };
  uCoreColor: { value: THREE.Color };
}

export type HologramMaterialHandle = THREE.MeshStandardMaterial & {
  userData: {
    holoUniforms: HologramUniforms;
  };
};

export interface HologramRigHandles {
  anchor: THREE.Group;
  beamMaterial: THREE.ShaderMaterial;
  ringBottom: THREE.Mesh;
  ringScan: THREE.Mesh;
  emitterDiscMat: THREE.MeshStandardMaterial;
  pedestalLight: THREE.PointLight;
  baseWorldY: number;
  holoHeight: number;
}

export interface AnimatedActor {
  root: THREE.Object3D;
  kind: 'human' | 'pet' | 'spin' | 'bob';
  head?: THREE.Object3D;
  leftArm?: THREE.Object3D;
  rightArm?: THREE.Object3D;
  tail?: THREE.Object3D;
  basePos: THREE.Vector3;
  baseRotY: number;
  phase: number;
  orbitRadius?: number;
  speed?: number;
}

export interface BuiltDomainEnvironment {
  root: THREE.Group;
  hologramRig: HologramRigHandles;
  actors: AnimatedActor[];
  roomAmbientIntensity?: number;
}

/* ============================================================================
 * SHARED HOLOGRAM SHADERS, FALLBACK AVATAR & RESOURCE DISPOSAL
 * ========================================================================== */

export function createHologramBeamMaterial(colorHex: string): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uMaterialize: { value: 0 },
      uColor: { value: new THREE.Color(colorHex) },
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
      uniform float uTime;
      uniform float uMaterialize;
      uniform vec3 uColor;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        float beamTop = clamp(uMaterialize * 1.15 + 0.14, 0.14, 1.0);
        float verticalMask = smoothstep(beamTop, beamTop - 0.24, vUv.y);
        float baseFade = smoothstep(0.0, 0.16, vUv.y) * smoothstep(1.0, 0.18, vUv.y);
        float fresnel = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewDir))), 1.5);
        float stripes = 0.76 + 0.24 * sin(vUv.x * 36.0 + uTime * 2.2);
        float risingWave = 0.8 + 0.2 * sin(vUv.y * 26.0 - uTime * 6.0);
        float alpha = verticalMask * baseFade * (0.09 + fresnel * 0.22) * stripes * risingWave;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  });
}

export function createHologramMaterial(
  colorHex: string,
  coreHex: string,
  minY: number,
  maxY: number,
): HologramMaterialHandle {
  const uniforms: HologramUniforms = {
    uTime: { value: 0 },
    uMaterialize: { value: 0 },
    uMinY: { value: minY },
    uMaxY: { value: maxY },
    uHoloColor: { value: new THREE.Color(colorHex) },
    uCoreColor: { value: new THREE.Color(coreHex) },
  };

  const mat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(colorHex),
    emissive: new THREE.Color(colorHex),
    emissiveIntensity: 0.9,
    roughness: 0.22,
    metalness: 0.12,
    transparent: true,
    opacity: 0.88,
    depthWrite: false,
    side: THREE.DoubleSide,
  }) as HologramMaterialHandle;

  mat.userData.holoUniforms = uniforms;
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vHoloWorldPos;
        varying vec3 vHoloViewNormal;
        varying vec3 vHoloViewDir;`,
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        vHoloWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vec4 holoMv = modelViewMatrix * vec4(transformed, 1.0);
        vHoloViewNormal = normalize(normalMatrix * objectNormal);
        vHoloViewDir = normalize(-holoMv.xyz);`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uTime;
        uniform float uMaterialize;
        uniform float uMinY;
        uniform float uMaxY;
        uniform vec3 uHoloColor;
        uniform vec3 uCoreColor;
        varying vec3 vHoloWorldPos;
        varying vec3 vHoloViewNormal;
        varying vec3 vHoloViewDir;`,
      )
      .replace(
        '#include <dithering_fragment>',
        `
        float hSpan = max(0.05, uMaxY - uMinY);
        float hNorm = clamp((vHoloWorldPos.y - uMinY) / hSpan, 0.0, 1.0);
        float revealEdge = uMaterialize * 1.12;
        if (hNorm > revealEdge + 0.025) discard;
        float frontDist = abs(hNorm - revealEdge);
        float waveBand = exp(-frontDist * 24.0) * (1.0 - smoothstep(0.95, 1.08, uMaterialize));
        float scanLines = 0.78 + 0.22 * sin(vHoloWorldPos.y * 42.0 - uTime * 7.0);
        float fresnel = pow(1.0 - abs(dot(normalize(vHoloViewNormal), normalize(vHoloViewDir))), 2.1);
        vec3 holoRgb = mix(uHoloColor * 0.85, uCoreColor, clamp(fresnel * 0.9 + waveBand * 1.2, 0.0, 1.0));
        float alpha = clamp((0.36 + fresnel * 0.62) * scanLines + waveBand * 0.52, 0.14, 0.95);
        gl_FragColor = vec4(holoRgb * (0.95 + fresnel * 0.65 + waveBand * 1.35), alpha);
        #include <dithering_fragment>
        `,
      );
  };

  return mat;
}

/** Sculpted anatomical holographic fallback silhouette (zero blocky pegs) */
export function buildProceduralFallbackAvatar(material: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const torsoPts = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.16, 0.04),
    new THREE.Vector2(0.14, 0.24),
    new THREE.Vector2(0.175, 0.48),
    new THREE.Vector2(0.135, 0.56),
    new THREE.Vector2(0.06, 0.60),
  ];
  const torso = new THREE.Mesh(new THREE.LatheGeometry(torsoPts, 18), material);
  torso.position.y = 0.88;
  g.add(torso);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.105, 18, 16), material);
  head.scale.set(0.88, 1.08, 0.94);
  head.position.y = 1.62;
  g.add(head);

  for (const sx of [-0.21, 0.21]) {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.038, 0.48, 8, 12), material);
    arm.position.set(sx, 1.15, 0);
    arm.rotation.z = sx > 0 ? -0.09 : 0.09;
    g.add(arm);
  }
  for (const sx of [-0.09, 0.09]) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.72, 8, 12), material);
    leg.position.set(sx, 0.44, 0);
    g.add(leg);
  }
  return g;
}

export function disposeObject3D(obj: THREE.Object3D): void {
  obj.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    const mat = mesh.material;
    if (Array.isArray(mat)) {
      mat.forEach((m) => {
        disposeMaterialTextures(m);
        m.dispose();
      });
    } else if (mat) {
      disposeMaterialTextures(mat);
      mat.dispose();
    }
  });
}

function disposeMaterialTextures(material: THREE.Material): void {
  const std = material as THREE.MeshStandardMaterial;
  std.map?.dispose();
  std.roughnessMap?.dispose();
  std.metalnessMap?.dispose();
  std.normalMap?.dispose();
  std.emissiveMap?.dispose();
}

/* ============================================================================
 * SHARED ARCHITECTURAL HELPERS (FROSTED GLASS, LED COVES, PLANT, SOFA)
 * ========================================================================== */

function createFrostedGlassMaterial(
  tintHex: string,
  isSoftwareGl: boolean,
  opacity = 0.34,
): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: tintHex,
    roughness: 0.26,
    metalness: 0.05,
    clearcoat: 0.85,
    clearcoatRoughness: 0.18,
    transparent: true,
    opacity: isSoftwareGl ? Math.min(0.42, opacity + 0.06) : opacity,
    transmission: isSoftwareGl ? 0 : 0.48,
    thickness: 0.08,
    depthWrite: false,
  });
}

function createReflectiveFloorMaterial(
  map: THREE.CanvasTexture,
  roughness = 0.22,
  clearcoat = 0.88,
  clearcoatRoughness = 0.14,
): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    map,
    roughness,
    metalness: 0.16,
    clearcoat,
    clearcoatRoughness,
    envMapIntensity: 0.45,
    reflectivity: 0.78,
  });
}

function createBrushedMetalMaterial(colorHex = '#8d99a8', roughness = 0.24): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness,
    metalness: 0.9,
  });
}

function addEmissiveStrip(
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  colorHex: string,
  intensity = 2.1,
): THREE.Mesh {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: intensity,
      roughness: 0.2,
    }),
  );
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

/** Sculpted architectural indoor planter with multi-branch organic foliage */
function addArchitecturalPlanter(
  parent: THREE.Object3D,
  x: number,
  z: number,
  potHex = '#d4cec4',
  heightScale = 1.0,
): void {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.scale.setScalar(heightScale);

  const potPts = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.18, 0),
    new THREE.Vector2(0.24, 0.26),
    new THREE.Vector2(0.22, 0.46),
    new THREE.Vector2(0.19, 0.46),
  ];
  const pot = new THREE.Mesh(
    new THREE.LatheGeometry(potPts, 20),
    new THREE.MeshStandardMaterial({ color: potHex, roughness: 0.72, metalness: 0.05 }),
  );
  pot.castShadow = true;
  g.add(pot);

  const soil = new THREE.Mesh(
    new THREE.CircleGeometry(0.19, 16),
    new THREE.MeshStandardMaterial({ color: '#261e18', roughness: 0.95 }),
  );
  soil.rotation.x = -Math.PI / 2;
  soil.position.y = 0.43;
  g.add(soil);

  const trunkMat = new THREE.MeshStandardMaterial({ color: '#4d3a2c', roughness: 0.86 });
  const leafMat = new THREE.MeshStandardMaterial({ color: '#395a42', roughness: 0.62, metalness: 0.04 });
  const leafLightMat = new THREE.MeshStandardMaterial({ color: '#4d7353', roughness: 0.58 });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.036, 0.85, 8), trunkMat);
  trunk.position.y = 0.82;
  trunk.rotation.z = 0.06;
  g.add(trunk);

  const clusters: [number, number, number, number, boolean][] = [
    [0.02, 1.32, 0.0, 0.24, false],
    [-0.18, 1.18, 0.12, 0.18, true],
    [0.19, 1.24, -0.09, 0.19, false],
    [-0.08, 1.48, -0.1, 0.16, true],
    [0.14, 1.05, 0.16, 0.15, true],
  ];
  for (const [cx, cy, cz, r, light] of clusters) {
    const foliage = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), light ? leafLightMat : leafMat);
    foliage.scale.set(1.1, 0.82, 1.05);
    foliage.position.set(cx, cy, cz);
    foliage.castShadow = true;
    g.add(foliage);
  }

  addContactShadow(g, 0, 0, 0.34, 0.34, 0.38);
  parent.add(g);
}

/** Sculpted modern lounge chair / armchair with rounded cushions & tapered legs */
function addSculptedArmchair(
  parent: THREE.Object3D,
  x: number,
  z: number,
  rotY: number,
  fabricHex: string,
  frameHex: string,
): void {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;

  const fabricMat = new THREE.MeshStandardMaterial({ color: fabricHex, roughness: 0.88, metalness: 0.02 });
  const frameMat = new THREE.MeshStandardMaterial({ color: frameHex, roughness: 0.34, metalness: 0.45 });

  // Tapered angled architectural legs
  for (const [lx, lz] of [
    [-0.36, -0.32],
    [0.36, -0.32],
    [-0.36, 0.32],
    [0.36, 0.32],
  ]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.015, 0.30, 10), frameMat);
    leg.position.set(lx, 0.15, lz);
    leg.rotation.z = lx > 0 ? -0.08 : 0.08;
    leg.rotation.x = lz > 0 ? 0.08 : -0.08;
    leg.castShadow = true;
    g.add(leg);
  }

  // Deep rounded seat cushion
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.18, 0.78), fabricMat);
  seat.position.set(0, 0.36, 0.02);
  seat.castShadow = true;
  seat.receiveShadow = true;
  g.add(seat);

  // Curved wraparound backrest
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.52, 0.18), fabricMat);
  back.position.set(0, 0.62, -0.31);
  back.rotation.x = -0.14;
  back.castShadow = true;
  g.add(back);

  // Soft bolster armrests
  for (const sx of [-0.41, 0.41]) {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.56, 8, 12), fabricMat);
    arm.rotation.x = Math.PI / 2;
    arm.position.set(sx, 0.52, -0.01);
    arm.castShadow = true;
    g.add(arm);
  }

  addContactShadow(g, 0, 0, 0.58, 0.56, 0.44);
  parent.add(g);
}

/* ============================================================================
 * 1. MEDICAL — MODERN FUTURISTIC CLINIC
 * Frosted glass partition dividing Warm Consultation Lounge & Sterile Diagnostic Bay
 * ========================================================================== */

function buildMedicalEnvironment(
  domain: ConsumerDomainConfig,
  anisotropy: number,
  isSoftwareGl: boolean,
): BuiltDomainEnvironment {
  const root = new THREE.Group();
  const actors: AnimatedActor[] = [];

  // Tightened safe architectural footprint (Z in [-4.15, +2.05]) so front floor clears bottom prompt dock
  addArchitecturalSurround(root, '#0b1115', '#4b5a64', 10.6, 6.2, -1.05);
  addWallFloorAO(root, 10.6, 6.2, -4.15, -5.3, -1.05);

  const brushedAlum = createBrushedMetalMaterial('#9aa9b5', 0.24);
  const darkAlum = createBrushedMetalMaterial('#242d36', 0.28);
  const matteClinicalWhite = new THREE.MeshStandardMaterial({ color: '#d2dce2', roughness: 0.36, metalness: 0.08 });
  const warmPlaster = new THREE.MeshStandardMaterial({ color: '#37302c', roughness: 0.84 });
  const clinicalWallMat = new THREE.MeshStandardMaterial({ color: '#16222b', roughness: 0.48, metalness: 0.1 });
  const frostedGlass = createFrostedGlassMaterial('#bce4ec', isSoftwareGl, 0.34);

  // --- FRONT/BACK FLOOR ZONING: Warm Oak Consultation Area IN FRONT vs Clinical/Diagnostic Bay IN BACK ---
  const diagFloorTex = createReflectiveDarkFloorTexture(anisotropy, '#142028', '#223a46', '#0c141a', 4);
  const backDiagFloor = new THREE.Mesh(
    new THREE.BoxGeometry(10.6, 0.04, 3.05),
    createReflectiveFloorMaterial(diagFloorTex, 0.18, 0.9, 0.12),
  );
  backDiagFloor.position.set(0, -0.01, -2.625);
  backDiagFloor.receiveShadow = true;
  root.add(backDiagFloor);

  const warmOakTex = createNaturalWoodTexture(anisotropy, 'oak', 4, 2);
  const frontLoungeFloor = new THREE.Mesh(
    new THREE.BoxGeometry(10.6, 0.04, 3.15),
    new THREE.MeshStandardMaterial({ map: warmOakTex, roughness: 0.54, metalness: 0.04 }),
  );
  frontLoungeFloor.position.set(0, -0.01, 0.475);
  frontLoungeFloor.receiveShadow = true;
  root.add(frontLoungeFloor);

  // Brushed aluminum floor threshold inlay along the frosted-glass partition line
  const dividerInlay = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.044, 0.08), brushedAlum);
  dividerInlay.position.set(0, -0.008, -1.1);
  root.add(dividerInlay);

  // --- ARCHITECTURAL WALLS & SOFT AMBIENT COVE LIGHTING ---
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(10.6, 3.65, 0.22), clinicalWallMat);
  backWall.position.set(0, 1.825, -4.15);
  backWall.receiveShadow = true;
  root.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.65, 6.2), warmPlaster);
  leftWall.position.set(-5.3, 1.825, -1.05);
  leftWall.receiveShadow = true;
  root.add(leftWall);

  // Warm recessed LED cove along left consultation wall & cool crisp cove over rear clinical zone
  addEmissiveStrip(root, 0.05, 0.05, 5.8, -5.16, 3.52, -1.05, '#ffcf96', 2.1);
  addEmissiveStrip(root, 9.8, 0.05, 0.05, 0, 3.52, -4.02, '#a7f3ec', 2.0);

  // Architectural ceiling soffit with subtle clinical overhead light band
  const ceilingSoffit = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.22, 2.8), darkAlum);
  ceilingSoffit.position.set(0, 3.68, -2.75);
  root.add(ceilingSoffit);
  addEmissiveStrip(root, 5.2, 0.06, 0.36, 1.4, 3.55, -2.55, '#cffaf5', 2.4);

  // --- BACK ZONE: CLEAN CLINICAL / DIAGNOSTIC ZONE (Z in [-4.0, -1.2]) ---
  // Backlit frosted medical cabinetry on back-left clinical wall
  const cabinetFrame = new THREE.Mesh(new THREE.BoxGeometry(3.6, 2.25, 0.32), darkAlum);
  cabinetFrame.position.set(-2.65, 1.44, -3.92);
  cabinetFrame.castShadow = true;
  root.add(cabinetFrame);

  addEmissiveStrip(root, 3.3, 1.92, 0.04, -2.65, 1.44, -3.77, '#7be3dc', 0.38);
  for (let i = 0; i < 3; i++) {
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.06, 1.94, 0.03), frostedGlass);
    door.position.set(-3.76 + i * 1.11, 1.44, -3.73);
    root.add(door);
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.04, 2.0, 0.06), brushedAlum);
    mullion.position.set(-4.32 + i * 1.11, 1.44, -3.73);
    root.add(mullion);
  }

  // Sculpted futuristic curved biometric scanner gantry & cantilevered exam deck in rear-right bay
  const diagGroup = new THREE.Group();
  diagGroup.position.set(1.95, 0, -2.65);
  diagGroup.rotation.y = -0.22;
  root.add(diagGroup);

  const gantryRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.08, 0.22, 20, 36, Math.PI * 1.18),
    matteClinicalWhite,
  );
  gantryRing.rotation.z = -0.28;
  gantryRing.position.set(0, 1.2, -0.55);
  gantryRing.castShadow = true;
  diagGroup.add(gantryRing);

  const gantryInnerShell = new THREE.Mesh(
    new THREE.TorusGeometry(0.9, 0.072, 14, 36, Math.PI * 1.18),
    darkAlum,
  );
  gantryInnerShell.rotation.z = -0.28;
  gantryInnerShell.position.set(0, 1.2, -0.52);
  diagGroup.add(gantryInnerShell);

  const gantryHalo = new THREE.Mesh(
    new THREE.TorusGeometry(0.84, 0.026, 12, 36, Math.PI * 1.18),
    new THREE.MeshBasicMaterial({ color: '#2dd4bf' }),
  );
  gantryHalo.rotation.z = -0.28;
  gantryHalo.position.set(0, 1.2, -0.46);
  diagGroup.add(gantryHalo);

  const bedPedestal = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.58, 1.02), brushedAlum);
  bedPedestal.position.set(0, 0.29, 0.48);
  bedPedestal.castShadow = true;
  diagGroup.add(bedPedestal);

  const bedDeck = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.1, 2.05), matteClinicalWhite);
  bedDeck.position.set(0, 0.64, 0.08);
  bedDeck.castShadow = true;
  diagGroup.add(bedDeck);

  const bedPad = new THREE.Mesh(
    new THREE.BoxGeometry(0.74, 0.08, 1.9),
    new THREE.MeshStandardMaterial({ color: '#334652', roughness: 0.72 }),
  );
  bedPad.position.set(0, 0.72, 0.08);
  diagGroup.add(bedPad);

  const armPole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.034, 1.42, 12), brushedAlum);
  armPole.position.set(1.08, 0.71, 0.36);
  diagGroup.add(armPole);
  const diagScreen = new THREE.Mesh(
    new THREE.BoxGeometry(0.72, 0.44, 0.03),
    new THREE.MeshStandardMaterial({
      color: '#0e242c',
      emissive: '#2dd4bf',
      emissiveIntensity: 0.45,
      roughness: 0.14,
      metalness: 0.3,
    }),
  );
  diagScreen.position.set(0.92, 1.42, 0.44);
  diagScreen.rotation.y = -0.52;
  diagGroup.add(diagScreen);
  addContactShadow(diagGroup, 0, 0.08, 1.32, 1.45, 0.52);

  // --- SLEEK HORIZONTAL FROSTED-GLASS PARTITION SPLITTING FRONT CONSULTATION & BACK DIAGNOSTIC ---
  const partitionGroup = new THREE.Group();
  partitionGroup.position.set(-1.35, 0, -1.1);
  root.add(partitionGroup);

  for (let i = 0; i < 4; i++) {
    const px = -3.1 + i * 1.62;
    const panel = new THREE.Mesh(new THREE.BoxGeometry(1.56, 3.45, 0.045), frostedGlass);
    panel.position.set(px, 1.725, 0);
    partitionGroup.add(panel);

    const privacyBand = new THREE.Mesh(
      new THREE.BoxGeometry(1.54, 0.96, 0.052),
      new THREE.MeshStandardMaterial({
        color: '#dff6f8',
        roughness: 0.45,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
      }),
    );
    privacyBand.position.set(px, 1.42, 0);
    partitionGroup.add(privacyBand);

    const post = new THREE.Mesh(new THREE.BoxGeometry(0.065, 3.55, 0.075), brushedAlum);
    post.position.set(px - 0.81, 1.775, 0);
    partitionGroup.add(post);
  }
  const endPost = new THREE.Mesh(new THREE.BoxGeometry(0.065, 3.55, 0.075), brushedAlum);
  endPost.position.set(2.58, 1.775, 0);
  partitionGroup.add(endPost);
  const topTrack = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.09, 0.11), brushedAlum);
  topTrack.position.set(-0.65, 3.54, 0);
  partitionGroup.add(topTrack);

  // --- FRONT ZONE: WARM CONSULTATION LOUNGE (Z in [-0.95, +1.85]) ---
  const tableBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.36, 0.64, 20),
    new THREE.MeshStandardMaterial({ color: '#c8bfb2', roughness: 0.78 }),
  );
  tableBase.position.set(-2.15, 0.32, 0.48);
  tableBase.castShadow = true;
  root.add(tableBase);

  const tableTop = new THREE.Mesh(
    new THREE.CylinderGeometry(0.74, 0.72, 0.06, 28),
    new THREE.MeshStandardMaterial({ color: '#dfd6c7', roughness: 0.34, metalness: 0.05 }),
  );
  tableTop.scale.set(1.25, 1, 0.84);
  tableTop.position.set(-2.15, 0.66, 0.48);
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;
  root.add(tableTop);
  addContactShadow(root, -2.15, 0.48, 0.92, 0.66, 0.56);

  const tablet = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.015, 0.22),
    new THREE.MeshStandardMaterial({ color: '#1b2630', emissive: '#2dd4bf', emissiveIntensity: 0.5, roughness: 0.2 }),
  );
  tablet.position.set(-2.0, 0.7, 0.52);
  tablet.rotation.y = 0.25;
  root.add(tablet);

  // Warm bouclé consultation armchairs arranged around the foreground consultation table
  addSculptedArmchair(root, -3.55, 0.15, 1.15, '#dcd3c5', '#8b6a4e');
  addSculptedArmchair(root, -1.05, -0.15, -0.82, '#cec3b3', '#8b6a4e');
  addSculptedArmchair(root, -2.85, 1.48, 2.55, '#dcd3c5', '#8b6a4e');

  // Sculptural warm brass pendant lamp over front consultation lounge
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1.15, 8), darkAlum);
  cord.position.set(-2.15, 3.05, 0.48);
  root.add(cord);
  const pendantDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.35, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
    createBrushedMetalMaterial('#c99d66', 0.26),
  );
  pendantDome.position.set(-2.15, 2.38, 0.48);
  root.add(pendantDome);
  const pendantGlow = new THREE.Mesh(
    new THREE.CircleGeometry(0.3, 20),
    new THREE.MeshBasicMaterial({ color: '#ffe5bd' }),
  );
  pendantGlow.rotation.x = Math.PI / 2;
  pendantGlow.position.set(-2.15, 2.37, 0.48);
  root.add(pendantGlow);

  addArchitecturalPlanter(root, -4.55, -0.45, '#d5cdc0', 1.08);

  const warmLoungeLight = new THREE.PointLight('#ffca8a', 4.8, 9.0, 1.8);
  warmLoungeLight.position.set(-2.2, 2.25, 0.5);
  root.add(warmLoungeLight);

  const diagLight = new THREE.PointLight('#bdf7f2', 4.6, 9.5, 1.8);
  diagLight.position.set(1.95, 3.05, -2.4);
  root.add(diagLight);

  const diagBeam = createVolumetricShaft('#8cf5eb', 0.82, 1.48, 3.2, 0.09);
  diagBeam.position.set(1.95, 1.75, -2.55);
  root.add(diagBeam);

  // --- REALISTIC SCULPTED HUMAN AVATARS ---
  actors.push(
    buildArchitecturalAvatar(root, {
      x: -3.52,
      z: 0.16,
      rotY: 1.15,
      pose: 'seated',
      outfitHex: '#c87e5c',
      trouserHex: '#2f353d',
      skinHex: '#d9b092',
      hairHex: '#261d18',
      phase: 0.4,
    }),
  );
  actors.push(
    buildArchitecturalAvatar(root, {
      x: -1.08,
      z: -0.14,
      rotY: -0.82,
      pose: 'seated',
      outfitHex: '#e6eff2',
      trouserHex: '#22333b',
      accentHex: '#2dd4bf',
      skinHex: '#c69374',
      hairHex: '#18191e',
      phase: 1.8,
    }),
  );
  actors.push(
    buildArchitecturalAvatar(root, {
      x: 3.45,
      z: -2.15,
      rotY: -1.1,
      pose: 'standing',
      outfitHex: '#ebf2f5',
      trouserHex: '#243740',
      accentHex: '#2dd4bf',
      skinHex: '#ddb69c',
      hairHex: '#33241b',
      phase: 3.1,
    }),
  );

  // Flush minimalist atrium emitter right beside the warm consultation portal
  const hologramRig = buildFlushHologramEmitter(
    root,
    1.95,
    0,
    0.58,
    domain.theme.holoColorHex,
    createHologramBeamMaterial(domain.theme.holoColorHex),
    0.54,
    2.02,
  );
  hologramRig.holoHeight = 1.78;

  return { root, hologramRig, actors };
}

/* ============================================================================
 * 2. TRAVEL — LUXURY AIRPORT VIP LOUNGE
 * Floor-to-ceiling panoramic windows, central holographic flight table, sleek lounge seating
 * ========================================================================== */

function buildTravelEnvironment(
  domain: ConsumerDomainConfig,
  anisotropy: number,
  isSoftwareGl: boolean,
): BuiltDomainEnvironment {
  const root = new THREE.Group();
  const actors: AnimatedActor[] = [];

  addArchitecturalSurround(root, '#080c14', '#9a784f', 10.8, 6.2, -0.95);
  addWallFloorAO(root, 10.8, 6.2, -3.95, -5.35, -0.95);

  const bronzeMetal = createBrushedMetalMaterial('#7a6248', 0.24);
  const darkBronze = createBrushedMetalMaterial('#2a2521', 0.28);
  const walnutTex = createNaturalWoodTexture(anisotropy, 'walnut', 2, 2);
  const walnutMat = new THREE.MeshStandardMaterial({ map: walnutTex, roughness: 0.44, metalness: 0.05 });

  // Mirror-reflective dark obsidian marble lounge floor (safe depth clearing bottom dock)
  const marbleTex = createReflectiveDarkFloorTexture(anisotropy, '#101520', '#242f42', '#080b11', 5);
  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(10.8, 0.04, 6.2),
    createReflectiveFloorMaterial(marbleTex, 0.18, 0.88, 0.14),
  );
  floor.position.set(0, -0.01, -0.95);
  floor.receiveShadow = true;
  root.add(floor);

  // Subtle woven champagne lounge area rug beneath seating
  const rugTex = createAcousticFabricTexture(anisotropy, '#242329', '#312f38', 6);
  const rug = new THREE.Mesh(
    new THREE.BoxGeometry(8.6, 0.022, 4.3),
    new THREE.MeshStandardMaterial({ map: rugTex, roughness: 0.92 }),
  );
  rug.position.set(0, 0.012, -0.45);
  rug.receiveShadow = true;
  root.add(rug);

  // --- UNOBSTRUCTED FLOOR-TO-CEILING PANORAMIC WINDOWS (ZERO RANDOM PILLARS) ---
  const panoTex = createAirportPanoramaTexture(anisotropy);
  const skyBackdrop = new THREE.Mesh(
    new THREE.CylinderGeometry(8.6, 8.6, 5.2, 40, 1, true, Math.PI * 0.72, Math.PI * 0.56),
    new THREE.MeshBasicMaterial({ map: panoTex, side: THREE.BackSide }),
  );
  skyBackdrop.position.set(0, 1.95, 2.65);
  root.add(skyBackdrop);

  // Clean wide-span panoramic glass wall with ultra-slender perimeter frame only
  const windowGlass = createFrostedGlassMaterial('#7da2c8', isSoftwareGl, 0.1);
  windowGlass.roughness = 0.06;
  const glassWall = new THREE.Mesh(new THREE.PlaneGeometry(10.6, 3.6), windowGlass);
  glassWall.position.set(0, 1.85, -3.95);
  root.add(glassWall);

  for (const mx of [-5.2, -1.75, 1.75, 5.2]) {
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.045, 3.72, 0.1), darkBronze);
    mullion.position.set(mx, 1.86, -3.95);
    root.add(mullion);
  }
  // Upper & lower bronze window transom headers
  const topTransom = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.22, 0.3), darkBronze);
  topTransom.position.set(0, 3.74, -3.9);
  root.add(topTransom);
  const sill = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.12, 0.24), bronzeMetal);
  sill.position.set(0, 0.06, -3.9);
  root.add(sill);

  // Sculpted walnut & brass architectural left return column/wall with warm hospitality bar niche
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.75, 4.4), walnutMat);
  leftWall.position.set(-5.35, 1.875, -1.85);
  leftWall.receiveShadow = true;
  root.add(leftWall);
  addEmissiveStrip(root, 0.05, 3.2, 0.05, -5.2, 1.85, -3.75, '#f6b868', 2.2);

  // Architectural coffered ceiling beam overhang with warm concealed cove glow
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(11.0, 0.24, 2.1), darkBronze);
  canopy.position.set(0, 3.78, -2.95);
  root.add(canopy);
  addEmissiveStrip(root, 10.2, 0.05, 0.06, 0, 3.63, -2.02, '#ffc982', 2.4);

  // Golden-hour volumetric sunlight shafts streaming diagonally through the panoramic windows
  for (const bx of [-2.8, 0.3, 3.1]) {
    const beam = createVolumetricWindowBeam('#ffb969', 2.45, 5.6, 0.165);
    beam.position.set(bx, 1.65, -1.65);
    beam.rotation.x = -0.95;
    beam.rotation.z = -0.18;
    root.add(beam);
  }

  // --- CENTRAL HOLOGRAPHIC FLIGHT TABLE (ARCHITECTURAL FOCAL PIECE) ---
  const tableGroup = new THREE.Group();
  tableGroup.position.set(0, 0, -0.35);
  root.add(tableGroup);

  // Sculpted dark bronze fluted monolith base
  const tablePedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.82, 0.72, 28), darkBronze);
  tablePedestal.scale.set(1.55, 1, 0.92);
  tablePedestal.position.y = 0.36;
  tablePedestal.castShadow = true;
  tableGroup.add(tablePedestal);

  // Brushed champagne-brass collar accent
  const brassBand = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.05, 28), bronzeMetal);
  brassBand.scale.set(1.55, 1, 0.92);
  brassBand.position.y = 0.72;
  tableGroup.add(brassBand);

  // Smoked reflective glass tabletop
  const tableTop = new THREE.Mesh(
    new THREE.CylinderGeometry(1.12, 1.08, 0.06, 36),
    new THREE.MeshPhysicalMaterial({
      color: '#111926',
      roughness: 0.1,
      metalness: 0.2,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
    }),
  );
  tableTop.scale.set(1.42, 1, 0.86);
  tableTop.position.y = 0.78;
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;
  tableGroup.add(tableTop);

  // Luminous holographic flight arc rings hovering right over the flight table
  const flightGlobeGroup = new THREE.Group();
  flightGlobeGroup.position.set(0, 0.84, 0);
  tableGroup.add(flightGlobeGroup);

  const mapRingOuter = new THREE.Mesh(
    new THREE.TorusGeometry(0.95, 0.012, 10, 48),
    new THREE.MeshBasicMaterial({ color: '#f59e0b', transparent: true, opacity: 0.75 }),
  );
  mapRingOuter.rotation.x = Math.PI / 2;
  flightGlobeGroup.add(mapRingOuter);

  for (let a = 0; a < 3; a++) {
    const arc = new THREE.Mesh(
      new THREE.TorusGeometry(0.55 + a * 0.18, 0.01, 8, 36, Math.PI),
      new THREE.MeshBasicMaterial({
        color: a === 1 ? '#38bdf8' : '#fbbf24',
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    arc.rotation.y = a * 1.05;
    arc.rotation.x = 0.22;
    flightGlobeGroup.add(arc);
  }
  actors.push({
    root: flightGlobeGroup,
    kind: 'spin',
    basePos: flightGlobeGroup.position.clone(),
    baseRotY: 0,
    phase: 0,
    speed: 0.28,
  });

  addContactShadow(tableGroup, 0, 0, 1.72, 1.15, 0.5);

  // --- SLEEK CURVED VIP LOUNGE SEATING (COGNAC LEATHER & WALNUT SHELLS) ---
  const leatherMat = new THREE.MeshStandardMaterial({ color: '#8e5130', roughness: 0.42, metalness: 0.06 });
  const charcoalFabric = new THREE.MeshStandardMaterial({ color: '#2b303a', roughness: 0.84 });

  const buildCrescentSofa = (cx: number, cz: number, rotY: number) => {
    const sg = new THREE.Group();
    sg.position.set(cx, 0, cz);
    sg.rotation.y = rotY;

    // 3 curved modular segments forming a sleek crescent lounge sofa
    const segAngles = [-0.42, 0, 0.42];
    for (const ang of segAngles) {
      const seg = new THREE.Group();
      const rad = 1.65;
      seg.position.set(Math.sin(ang) * rad, 0, Math.cos(ang) * rad - rad);
      seg.rotation.y = -ang;

      const shell = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.22, 0.86), walnutMat);
      shell.position.y = 0.24;
      shell.castShadow = true;
      seg.add(shell);

      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.16, 0.80), leatherMat);
      seat.position.set(0, 0.41, 0.02);
      seat.castShadow = true;
      seg.add(seat);

      const back = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.46, 0.20), leatherMat);
      back.position.set(0, 0.65, -0.32);
      back.rotation.x = -0.14;
      back.castShadow = true;
      seg.add(back);

      for (const lx of [-0.36, 0.36]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.014, 0.16, 8), bronzeMetal);
        leg.position.set(lx, 0.08, 0);
        seg.add(leg);
      }
      sg.add(seg);
    }
    addContactShadow(sg, 0, -0.15, 1.55, 0.72, 0.46);
    root.add(sg);
  };

  buildCrescentSofa(-3.2, -0.55, 1.18);
  buildCrescentSofa(3.35, -0.85, -1.15);

  // Sleek brass & smoked glass side espresso tables + warm alabaster floor lamps
  for (const [tx, tz] of [
    [-2.45, 0.92],
    [2.65, 0.82],
  ]) {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.16, 0.56, 16), bronzeMetal);
    stem.position.set(tx, 0.28, tz);
    root.add(stem);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.03, 22), charcoalFabric);
    top.position.set(tx, 0.57, tz);
    root.add(top);
    addContactShadow(root, tx, tz, 0.36, 0.36, 0.35);
  }

  // Sculptural warm alabaster floor lamp beside left lounge
  const lampPole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.026, 1.85, 12), bronzeMetal);
  lampPole.position.set(-4.35, 0.925, 0.68);
  root.add(lampPole);
  const lampGlobe = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 18, 16),
    new THREE.MeshStandardMaterial({ color: '#fff3dc', emissive: '#ffbd69', emissiveIntensity: 1.8, roughness: 0.35 }),
  );
  lampGlobe.position.set(-4.35, 1.92, 0.68);
  root.add(lampGlobe);

  const loungeWarmLight = new THREE.PointLight('#ffbd72', 5.2, 10.5, 1.8);
  loungeWarmLight.position.set(-2.6, 2.3, -1.4);
  root.add(loungeWarmLight);

  addArchitecturalPlanter(root, -4.55, -2.95, '#35312e', 1.18);
  addArchitecturalPlanter(root, 4.45, -2.95, '#35312e', 1.1);

  // --- REALISTIC ARCHITECTURAL AVATARS ---
  // Seated VIP traveler enjoying panoramic lounge
  actors.push(
    buildArchitecturalAvatar(root, {
      x: -3.1,
      z: -0.5,
      rotY: 1.18,
      pose: 'seated',
      outfitHex: '#2f3d4d',
      trouserHex: '#1b212a',
      accentHex: '#f59e0b',
      skinHex: '#d9ae90',
      hairHex: '#1f1916',
      phase: 0.7,
    }),
  );
  // Seated traveler on right crescent sofa
  actors.push(
    buildArchitecturalAvatar(root, {
      x: 3.25,
      z: -0.82,
      rotY: -1.15,
      pose: 'seated',
      outfitHex: '#d5c7b2',
      trouserHex: '#2e2a28',
      skinHex: '#b98362',
      hairHex: '#141315',
      phase: 2.1,
    }),
  );
  // Standing VIP lounge concierge near central flight table
  actors.push(
    buildArchitecturalAvatar(root, {
      x: 1.85,
      z: -1.55,
      rotY: -0.52,
      pose: 'standing',
      outfitHex: '#1c2434',
      trouserHex: '#141a24',
      accentHex: '#f59e0b',
      skinHex: '#dfb79c',
      hairHex: '#2c2018',
      phase: 3.4,
    }),
  );

  // Hologram emitter integrated directly into the Central Holographic Flight Table!
  const hologramRig = buildFlushHologramEmitter(
    root,
    0,
    0.81,
    -0.35,
    domain.theme.holoColorHex,
    createHologramBeamMaterial(domain.theme.holoColorHex),
    0.52,
    1.62,
  );
  hologramRig.holoHeight = 1.46;

  return { root, hologramRig, actors };
}

/* ============================================================================
 * 3. PET — WARM WOOD-AND-GLASS BOUTIQUE PET STUDIO
 * Distinct zones for Grooming/Feeding & Indoor Agility Turf Area
 * ========================================================================== */

function buildPetEnvironment(
  domain: ConsumerDomainConfig,
  anisotropy: number,
  isSoftwareGl: boolean,
): BuiltDomainEnvironment {
  const root = new THREE.Group();
  const actors: AnimatedActor[] = [];

  // Tightened safe architectural depth (Z in [-4.15, +2.05]) with zero repetitive stripes or fences
  addArchitecturalSurround(root, '#120e0b', '#967252', 10.6, 6.2, -1.05);
  addWallFloorAO(root, 10.6, 6.2, -4.15, -5.3, -1.05);

  const oakTex = createNaturalWoodTexture(anisotropy, 'oak', 3, 2);
  const walnutTex = createNaturalWoodTexture(anisotropy, 'walnut', 2, 2);
  const oakMat = new THREE.MeshStandardMaterial({ map: oakTex, roughness: 0.48, metalness: 0.04 });
  const walnutMat = new THREE.MeshStandardMaterial({ map: walnutTex, roughness: 0.42, metalness: 0.06 });
  const warmPlasterMat = new THREE.MeshStandardMaterial({ color: '#4d4137', roughness: 0.82 });
  const softCreamMat = new THREE.MeshStandardMaterial({ color: '#e4dcd0', roughness: 0.84 });
  const brassMat = createBrushedMetalMaterial('#c99d66', 0.24);
  const steelMat = createBrushedMetalMaterial('#b8c3cc', 0.2);
  const studioGlass = createFrostedGlassMaterial('#f5ece0', isSoftwareGl, 0.24);

  // Warm continuous hardwood oak boutique floor
  const woodFloor = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.04, 6.2), oakMat);
  woodFloor.position.set(0, -0.01, -1.05);
  woodFloor.receiveShadow = true;
  root.add(woodFloor);

  // Smooth warm plaster architectural back & left walls (ZERO striped slats!)
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(10.6, 3.65, 0.22), warmPlasterMat);
  backWall.position.set(0, 1.825, -4.15);
  backWall.receiveShadow = true;
  root.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.65, 6.2), warmPlasterMat);
  leftWall.position.set(-5.3, 1.825, -1.05);
  leftWall.receiveShadow = true;
  root.add(leftWall);

  // Smooth warm honey-oak lower architectural wainscoting along back & left walls
  const backWainscot = new THREE.Mesh(new THREE.BoxGeometry(10.4, 0.96, 0.06), walnutMat);
  backWainscot.position.set(0, 0.48, -4.02);
  root.add(backWainscot);
  const leftWainscot = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.96, 6.0), walnutMat);
  leftWainscot.position.set(-5.16, 0.48, -1.05);
  root.add(leftWainscot);

  // Soft curved architectural recessed arch alcove on back-right wall with warm indirect glow
  const archBackdrop = new THREE.Mesh(
    new THREE.CircleGeometry(1.35, 32, 0, Math.PI),
    new THREE.MeshStandardMaterial({ color: '#635345', roughness: 0.85 }),
  );
  archBackdrop.position.set(2.35, 1.75, -4.01);
  root.add(archBackdrop);
  const archRect = new THREE.Mesh(
    new THREE.PlaneGeometry(2.7, 1.75),
    new THREE.MeshStandardMaterial({ color: '#635345', roughness: 0.85 }),
  );
  archRect.position.set(2.35, 0.88, -4.01);
  root.add(archRect);

  // Smooth architectural ceiling soffit with warm recessed cove glow
  const ceilingSoffit = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.22, 2.5), walnutMat);
  ceilingSoffit.position.set(0, 3.68, -2.9);
  root.add(ceilingSoffit);
  addEmissiveStrip(root, 9.6, 0.05, 0.05, 0, 3.54, -3.98, '#ffd7a1', 2.4);

  // Framed warm minimalist botanical artwork on left wall
  const artFrame = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.12, 1.4), walnutMat);
  artFrame.position.set(-5.16, 2.08, -1.15);
  root.add(artFrame);
  const artEl = document.createElement('canvas');
  artEl.width = 256;
  artEl.height = 256;
  const artCtx = artEl.getContext('2d');
  if (artCtx) {
    artCtx.fillStyle = '#e8dfd2';
    artCtx.fillRect(0, 0, 256, 256);
    artCtx.fillStyle = '#c87d55';
    artCtx.beginPath();
    artCtx.arc(133, 122, 64, 0, Math.PI * 2);
    artCtx.fill();
    artCtx.fillStyle = '#5c7c66';
    artCtx.beginPath();
    artCtx.moveTo(0, 256);
    artCtx.quadraticCurveTo(88, 148, 174, 210);
    artCtx.quadraticCurveTo(218, 236, 256, 184);
    artCtx.lineTo(256, 256);
    artCtx.closePath();
    artCtx.fill();
    artCtx.strokeStyle = '#f5eee4';
    artCtx.lineWidth = 4;
    artCtx.beginPath();
    artCtx.arc(133, 122, 82, Math.PI * 0.15, Math.PI * 0.85);
    artCtx.stroke();
  }
  const artCanvasTex = new THREE.CanvasTexture(artEl);
  artCanvasTex.colorSpace = THREE.SRGBColorSpace;
  artCanvasTex.anisotropy = anisotropy;
  const artCanvas = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.96, 1.24),
    new THREE.MeshStandardMaterial({ map: artCanvasTex, roughness: 0.75 }),
  );
  artCanvas.position.set(-5.15, 2.08, -1.15);
  root.add(artCanvas);

  // Warm sculpted brass pendant softly lighting the indoor agility turf
  const turfCord = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.85, 8), walnutMat);
  turfCord.position.set(2.35, 3.25, -1.25);
  root.add(turfCord);
  const turfShade = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.54),
    brassMat,
  );
  turfShade.position.set(2.35, 2.82, -1.25);
  root.add(turfShade);
  const turfBulb = new THREE.Mesh(
    new THREE.CircleGeometry(0.27, 20),
    new THREE.MeshBasicMaterial({ color: '#ffdfaa' }),
  );
  turfBulb.rotation.x = Math.PI / 2;
  turfBulb.position.set(2.35, 2.81, -1.25);
  root.add(turfBulb);

  // Sleek single glass-and-oak architectural screen subtly dividing rest/feeding from agility turf
  const glassPane = new THREE.Mesh(new THREE.BoxGeometry(0.04, 2.95, 2.2), studioGlass);
  glassPane.position.set(-0.4, 1.48, -2.6);
  root.add(glassPane);
  const glassFrameTop = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 2.28), walnutMat);
  glassFrameTop.position.set(-0.4, 2.98, -2.6);
  root.add(glassFrameTop);
  const glassFrameEdge = new THREE.Mesh(new THREE.BoxGeometry(0.08, 3.0, 0.08), walnutMat);
  glassFrameEdge.position.set(-0.4, 1.5, -1.48);
  root.add(glassFrameEdge);

  // --- LEFT ZONE: CALM REST, GROOMING & FEEDING CORNER ---
  const counterBase = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.88, 0.68), walnutMat);
  counterBase.position.set(-2.95, 0.44, -3.65);
  counterBase.castShadow = true;
  counterBase.receiveShadow = true;
  root.add(counterBase);

  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(3.46, 0.06, 0.74), softCreamMat);
  counterTop.position.set(-2.95, 0.9, -3.65);
  root.add(counterTop);

  // Floating warm backlit shelf above counter
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.05, 0.32), walnutMat);
  shelf.position.set(-2.95, 1.88, -3.84);
  root.add(shelf);
  addEmissiveStrip(root, 2.8, 0.025, 0.03, -2.95, 1.85, -3.96, '#ffd296', 1.9);

  // Plush rounded bouclé pet rest cushion bed
  const petBedOuter = new THREE.Mesh(
    new THREE.TorusGeometry(0.56, 0.14, 14, 28),
    softCreamMat,
  );
  petBedOuter.rotation.x = Math.PI / 2;
  petBedOuter.position.set(-3.75, 0.14, -1.55);
  petBedOuter.castShadow = true;
  root.add(petBedOuter);
  const petBedCushion = new THREE.Mesh(
    new THREE.CylinderGeometry(0.52, 0.54, 0.1, 24),
    new THREE.MeshStandardMaterial({ color: '#c4b49f', roughness: 0.9 }),
  );
  petBedCushion.position.set(-3.75, 0.08, -1.55);
  root.add(petBedCushion);
  addContactShadow(root, -3.75, -1.55, 0.72, 0.72, 0.48);

  // Elevated rounded walnut & stainless feeding bar
  const feedBase = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.78, 8, 14), walnutMat);
  feedBase.rotation.z = Math.PI / 2;
  feedBase.scale.set(1, 0.55, 1.15);
  feedBase.position.set(-3.55, 0.12, 0.45);
  feedBase.rotation.y = 0.28;
  feedBase.castShadow = true;
  root.add(feedBase);
  for (const ox of [-0.26, 0.26]) {
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.09, 18), steelMat);
    bowl.position.set(-3.55 + Math.cos(0.28) * ox, 0.22, 0.45 - Math.sin(0.28) * ox);
    root.add(bowl);
  }
  addContactShadow(root, -3.55, 0.45, 0.68, 0.34, 0.44);

  // Sleek rounded grooming table
  const groomGroup = new THREE.Group();
  groomGroup.position.set(-1.95, 0, -1.65);
  root.add(groomGroup);
  const gPedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.32, 0.78, 18), steelMat);
  gPedestal.position.y = 0.39;
  gPedestal.castShadow = true;
  groomGroup.add(gPedestal);
  const gTop = new THREE.Mesh(
    new THREE.CylinderGeometry(0.62, 0.62, 0.07, 28),
    new THREE.MeshStandardMaterial({ color: '#3b4a43', roughness: 0.72 }),
  );
  gTop.scale.set(1.18, 1, 0.8);
  gTop.position.y = 0.8;
  gTop.castShadow = true;
  groomGroup.add(gTop);
  addContactShadow(groomGroup, 0, 0, 0.82, 0.58, 0.48);

  // --- RIGHT ZONE: INDOOR PLAY & AGILITY ZONE (CLEAN ROUNDED PROPS, ZERO STRIPED FENCES) ---
  const turfTex = createAgilityTurfTexture(anisotropy);
  const turfMat = new THREE.MeshStandardMaterial({ map: turfTex, roughness: 0.92, metalness: 0.02 });
  const turfPad = new THREE.Mesh(new THREE.BoxGeometry(4.45, 0.036, 4.45), turfMat);
  turfPad.position.set(2.45, 0.018, -0.85);
  turfPad.receiveShadow = true;
  root.add(turfPad);

  // Clean curved oak-and-brass agility jump arch
  const archJump = new THREE.Mesh(
    new THREE.TorusGeometry(0.68, 0.045, 14, 28, Math.PI),
    brassMat,
  );
  archJump.position.set(2.25, 0.04, -1.75);
  archJump.rotation.y = -0.24;
  archJump.castShadow = true;
  root.add(archJump);
  addContactShadow(root, 2.25, -1.75, 0.78, 0.25, 0.42, 0.042);

  // Smooth cushioned cylindrical agility play tunnel
  const tunnel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.36, 1.35, 24, 1, true),
    new THREE.MeshStandardMaterial({
      color: '#d9c6ad',
      roughness: 0.84,
      side: THREE.DoubleSide,
    }),
  );
  tunnel.rotation.z = Math.PI / 2;
  tunnel.rotation.y = 0.45;
  tunnel.position.set(3.55, 0.38, -0.95);
  tunnel.castShadow = true;
  root.add(tunnel);
  addContactShadow(root, 3.55, -0.95, 0.78, 0.48, 0.44, 0.042);

  // Rounded oak & cream felt 2-tier pet lounge perch
  const towerBase = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.08, 24), walnutMat);
  towerBase.position.set(3.85, 0.07, -2.75);
  root.add(towerBase);
  const towerPost = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.08, 1.24, 16),
    new THREE.MeshStandardMaterial({ color: '#c4ad8d', roughness: 0.94 }),
  );
  towerPost.position.set(3.85, 0.68, -2.75);
  root.add(towerPost);
  const perch1 = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.07, 22), softCreamMat);
  perch1.position.set(3.55, 0.82, -2.65);
  root.add(perch1);
  const perch2 = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.08, 22), softCreamMat);
  perch2.position.set(3.85, 1.32, -2.75);
  root.add(perch2);
  addContactShadow(root, 3.85, -2.75, 0.52, 0.52, 0.46, 0.042);

  // Soft warm boutique lighting + gentle sunlight shaft onto indoor agility turf
  const petWarmLight = new THREE.PointLight('#ffd093', 5.0, 10.5, 1.8);
  petWarmLight.position.set(-2.4, 2.9, -1.2);
  root.add(petWarmLight);

  const turfSunLight = new THREE.PointLight('#fff0d1', 4.4, 10.0, 1.8);
  turfSunLight.position.set(2.4, 3.1, -0.8);
  root.add(turfSunLight);

  const skylightBeam = createVolumetricShaft('#ffe5b4', 1.15, 1.95, 3.3, 0.09);
  skylightBeam.position.set(2.35, 1.72, -0.85);
  root.add(skylightBeam);

  addArchitecturalPlanter(root, -4.55, -2.75, '#dcd2c4', 1.05);

  // Realistic sculpted specialist avatar + 2 lively boutique dogs on agility turf
  actors.push(
    buildArchitecturalAvatar(root, {
      x: -1.35,
      z: -1.75,
      rotY: -1.15,
      pose: 'standing',
      outfitHex: '#d9c9b6',
      trouserHex: '#2f3a36',
      accentHex: '#34d399',
      skinHex: '#d7aa8a',
      hairHex: '#3a2618',
      phase: 0.8,
    }),
  );

  actors.push(buildBoutiquePet(root, 1.75, -0.25, '#c98f52', '#34d399', 0.4, 0.62));
  actors.push(buildBoutiquePet(root, 2.85, 0.35, '#e2c59f', '#f59e0b', 2.4, 0.52));

  // Flush studio threshold hologram emitter
  const hologramRig = buildFlushHologramEmitter(
    root,
    -0.65,
    0,
    0.58,
    domain.theme.holoColorHex,
    createHologramBeamMaterial(domain.theme.holoColorHex),
    0.54,
    2.02,
  );
  hologramRig.holoHeight = 1.78;

  return { root, hologramRig, actors };
}

/* ============================================================================
 * 4. MUSIC — HIGH-END ACOUSTIC STUDIO
 * Warm indirect LED strips, angled DJ/synth console, vinyl storage wall, minimalist sofa
 * ========================================================================== */

function buildMusicEnvironment(
  domain: ConsumerDomainConfig,
  anisotropy: number,
  _isSoftwareGl: boolean,
): BuiltDomainEnvironment {
  const root = new THREE.Group();
  const actors: AnimatedActor[] = [];

  addArchitecturalSurround(root, '#0b090d', '#8b5e3c', 10.6, 6.2, -1.05);
  addWallFloorAO(root, 10.6, 6.2, -4.15, -5.3, -1.05);

  const darkWalnutTex = createNaturalWoodTexture(anisotropy, 'walnut', 2, 2);
  const darkWalnut = new THREE.MeshStandardMaterial({ map: darkWalnutTex, roughness: 0.44, metalness: 0.06 });
  const acousticSlatTex = createAcousticSlatWallTexture(anisotropy, '#6d472c', '#121014', 6);
  const acousticSlatMat = new THREE.MeshStandardMaterial({ map: acousticSlatTex, roughness: 0.62 });
  const anodizedBlack = createBrushedMetalMaterial('#20232b', 0.24);
  const brushedCopper = createBrushedMetalMaterial('#c97e48', 0.24);

  // Reflective dark smoked-glass studio floor + acoustic center rug
  const floorTex = createReflectiveDarkFloorTexture(anisotropy, '#111016', '#251f2c', '#08070b', 4);
  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(10.6, 0.04, 6.2),
    createReflectiveFloorMaterial(floorTex, 0.14, 1.0, 0.08),
  );
  floor.position.set(0, -0.01, -1.05);
  floor.receiveShadow = true;
  root.add(floor);

  const rugTex = createAcousticFabricTexture(anisotropy, '#1f1c22', '#2c2730', 5);
  const rug = new THREE.Mesh(
    new THREE.BoxGeometry(6.8, 0.02, 4.0),
    new THREE.MeshStandardMaterial({ map: rugTex, roughness: 0.94 }),
  );
  rug.position.set(0.2, 0.012, -0.75);
  rug.receiveShadow = true;
  root.add(rug);

  // --- ACOUSTIC SLATTED WALLS WITH WARM INDIRECT LED STRIPS ---
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(10.6, 3.68, 0.24), acousticSlatMat);
  backWall.position.set(0, 1.84, -4.15);
  backWall.receiveShadow = true;
  root.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.68, 6.2), acousticSlatMat);
  leftWall.position.set(-5.3, 1.84, -1.05);
  leftWall.receiveShadow = true;
  root.add(leftWall);

  // Floating dark charcoal acoustic felt wall baffles framed in copper with warm indirect amber LED wash strips
  const feltBaffleMat = new THREE.MeshStandardMaterial({ color: '#1b1920', roughness: 0.9 });
  for (let b = 0; b < 3; b++) {
    const bx = -4.2 + b * 1.45;
    addEmissiveStrip(root, 1.02, 2.74, 0.04, bx, 1.85, -4.01, '#ff9843', 2.4);
    const baffle = new THREE.Mesh(new THREE.BoxGeometry(0.92, 2.62, 0.12), feltBaffleMat);
    baffle.position.set(bx, 1.85, -3.95);
    baffle.castShadow = true;
    root.add(baffle);
    const copperTrim = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.04, 0.13), brushedCopper);
    copperTrim.position.set(bx, 3.16, -3.95);
    root.add(copperTrim);
  }
  // Horizontal crown & baseboard warm indirect LED strips
  addEmissiveStrip(root, 10.1, 0.05, 0.06, 0, 3.56, -3.98, '#ffaa55', 2.7);
  addEmissiveStrip(root, 0.06, 0.05, 5.8, -5.14, 3.56, -1.05, '#ffaa55', 2.4);
  addEmissiveStrip(root, 0.06, 0.05, 5.6, -5.14, 0.14, -1.05, '#ff8b3d', 2.0);

  // Suspended acoustic ceiling cloud over console with warm backlit edge glow
  const cloud = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.16, 2.8), anodizedBlack);
  cloud.position.set(-1.1, 3.52, -1.65);
  root.add(cloud);
  addEmissiveStrip(root, 5.7, 0.04, 2.9, -1.1, 3.61, -1.65, '#ff9f4d', 1.8);

  // --- ILLUMINATED VINYL STORAGE WALL (BACK-RIGHT WALL) ---
  const vinylWall = new THREE.Group();
  vinylWall.position.set(2.45, 0, -3.76);
  root.add(vinylWall);

  const shelfFrame = new THREE.Mesh(new THREE.BoxGeometry(4.15, 2.75, 0.46), darkWalnut);
  shelfFrame.position.y = 1.46;
  shelfFrame.castShadow = true;
  vinylWall.add(shelfFrame);

  // Recessed warm backlit cubby grid (4 cols × 3 rows) packed with colorful vinyl record spines
  const sleevePalette = [
    '#e07a5f',
    '#3d405b',
    '#f2cc8f',
    '#81b29a',
    '#c8553d',
    '#e9c46a',
    '#5e6472',
    '#a864a8',
    '#d9dcd6',
    '#2a9d8f',
  ];
  for (let row = 0; row < 3; row++) {
    const cy = 0.62 + row * 0.78;
    addEmissiveStrip(vinylWall, 3.85, 0.03, 0.04, 0, cy + 0.31, 0.16, '#ffb973', 2.0);
    for (let col = 0; col < 4; col++) {
      const cx = -1.42 + col * 0.95;
      const cubbyBack = new THREE.Mesh(
        new THREE.BoxGeometry(0.84, 0.64, 0.04),
        new THREE.MeshStandardMaterial({ color: '#1b1512', roughness: 0.85 }),
      );
      cubbyBack.position.set(cx, cy, 0.04);
      vinylWall.add(cubbyBack);

      // Tightly packed colorful vinyl sleeves inside each cubby
      for (let r = 0; r < 8; r++) {
        const sleeve = new THREE.Mesh(
          new THREE.BoxGeometry(0.068, 0.56, 0.34),
          new THREE.MeshStandardMaterial({
            color: sleevePalette[(row * 7 + col * 3 + r) % sleevePalette.length],
            roughness: 0.48,
          }),
        );
        sleeve.position.set(cx - 0.32 + r * 0.09, cy - 0.02, 0.09);
        sleeve.rotation.z = r === 7 ? -0.14 : 0;
        vinylWall.add(sleeve);
      }
    }
  }
  addContactShadow(vinylWall, 0, 0.12, 2.2, 0.4, 0.45);

  // --- ANGLED DJ / SYNTH CONSOLE (HERO PRODUCTION STATION) ---
  const consoleGroup = new THREE.Group();
  consoleGroup.position.set(-1.95, 0, -1.25);
  consoleGroup.rotation.y = 0.42;
  root.add(consoleGroup);

  // Sculpted cantilevered walnut & black-steel console body
  const deskBody = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.16, 1.04), darkWalnut);
  deskBody.position.set(0, 0.88, 0);
  deskBody.castShadow = true;
  consoleGroup.add(deskBody);

  for (const sx of [-1.05, 1.05]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.86, 0.82), anodizedBlack);
    leg.position.set(sx, 0.43, 0);
    leg.castShadow = true;
    consoleGroup.add(leg);
  }
  addEmissiveStrip(consoleGroup, 2.35, 0.035, 0.04, 0, 0.78, 0.48, '#ff9843', 2.3);

  // Twin illuminated turntables + spinning vinyl platters
  for (const tx of [-0.78, 0.78]) {
    const deck = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.07, 0.54), anodizedBlack);
    deck.position.set(tx, 0.99, 0.04);
    consoleGroup.add(deck);

    const platterGroup = new THREE.Group();
    platterGroup.position.set(tx, 1.04, 0.04);
    const vinyl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.22, 0.015, 28),
      new THREE.MeshStandardMaterial({ color: '#0e0f13', roughness: 0.22, metalness: 0.4 }),
    );
    platterGroup.add(vinyl);
    const label = new THREE.Mesh(
      new THREE.CylinderGeometry(0.075, 0.075, 0.018, 18),
      new THREE.MeshStandardMaterial({ color: tx < 0 ? '#f59e0b' : '#ec4899', roughness: 0.4 }),
    );
    platterGroup.add(label);
    consoleGroup.add(platterGroup);
    actors.push({
      root: platterGroup,
      kind: 'spin',
      basePos: platterGroup.position.clone(),
      baseRotY: 0,
      phase: tx,
      speed: 1.8,
    });
  }

  // Central tilted analog synth & glowing fader mixer
  const mixer = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.09, 0.62), anodizedBlack);
  mixer.position.set(0, 1.0, 0.04);
  mixer.rotation.x = 0.14;
  consoleGroup.add(mixer);

  for (let f = 0; f < 6; f++) {
    addEmissiveStrip(consoleGroup, 0.035, 0.02, 0.26, -0.25 + f * 0.1, 1.06, 0.06, f % 2 === 0 ? '#fbbf24' : '#fb7185', 2.0);
  }

  // Angled modular synthesizer rack behind mixer
  const synthRack = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.32, 0.24), darkWalnut);
  synthRack.position.set(0, 1.12, -0.36);
  synthRack.rotation.x = 0.34;
  consoleGroup.add(synthRack);
  const synthKeys = new THREE.Mesh(
    new THREE.BoxGeometry(1.38, 0.04, 0.16),
    new THREE.MeshStandardMaterial({ color: '#ece9e2', roughness: 0.35 }),
  );
  synthKeys.position.set(0, 1.01, -0.22);
  consoleGroup.add(synthKeys);

  // Pair of decoupled studio reference monitors flanking the console
  for (const sx of [-1.52, 1.52]) {
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.18, 1.15, 14), anodizedBlack);
    stand.position.set(sx, 0.575, -0.28);
    consoleGroup.add(stand);

    const spk = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.46, 0.34), anodizedBlack);
    spk.position.set(sx, 1.38, -0.28);
    spk.rotation.y = sx < 0 ? 0.28 : -0.28;
    spk.castShadow = true;
    consoleGroup.add(spk);

    const woofer = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.08, 0.04, 18), brushedCopper);
    woofer.rotation.x = Math.PI / 2;
    woofer.position.set(sx, 1.29, -0.10);
    woofer.rotation.z = sx < 0 ? -0.28 : 0.28;
    consoleGroup.add(woofer);
  }
  addContactShadow(consoleGroup, 0, 0, 1.65, 0.78, 0.48);

  // --- MINIMALIST LISTENING SOFA ---
  const sofaGroup = new THREE.Group();
  sofaGroup.position.set(2.35, 0, 0.22);
  sofaGroup.rotation.y = -0.68;
  root.add(sofaGroup);

  const sofaFabric = new THREE.MeshStandardMaterial({ color: '#5c3c2e', roughness: 0.86 });
  const sofaBase = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.18, 0.92), darkWalnut);
  sofaBase.position.y = 0.22;
  sofaBase.castShadow = true;
  sofaGroup.add(sofaBase);
  const sofaSeat = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.16, 0.84), sofaFabric);
  sofaSeat.position.set(0, 0.39, 0.03);
  sofaSeat.castShadow = true;
  sofaGroup.add(sofaSeat);
  const sofaBack = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.42, 0.22), sofaFabric);
  sofaBack.position.set(0, 0.62, -0.34);
  sofaBack.rotation.x = -0.12;
  sofaBack.castShadow = true;
  sofaGroup.add(sofaBack);
  for (const ax of [-1.08, 1.08]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.34, 0.86), sofaFabric);
    arm.position.set(ax, 0.48, 0);
    sofaGroup.add(arm);
  }
  addContactShadow(sofaGroup, 0, 0, 1.38, 0.65, 0.46);

  // Warm studio lighting & subtle indirect volumetric glow
  const studioAmberLight = new THREE.PointLight('#ffa24c', 5.4, 11.0, 1.7);
  studioAmberLight.position.set(-1.5, 2.8, -1.3);
  root.add(studioAmberLight);
  const vinylLight = new THREE.PointLight('#ffbe78', 4.2, 8.5, 1.8);
  vinylLight.position.set(2.4, 2.4, -2.5);
  root.add(vinylLight);

  const warmBeam = createVolumetricShaft('#ff9d4a', 0.95, 1.8, 3.2, 0.085);
  warmBeam.position.set(-1.85, 1.75, -1.25);
  root.add(warmBeam);

  // --- REALISTIC SCULPTED AVATARS ---
  // Standing music producer behind angled DJ/synth console
  actors.push(
    buildArchitecturalAvatar(root, {
      x: -2.28,
      z: -1.92,
      rotY: 0.42,
      pose: 'standing',
      outfitHex: '#232028',
      trouserHex: '#15141a',
      accentHex: '#f59e0b',
      skinHex: '#c69072',
      hairHex: '#171413',
      phase: 0.5,
    }),
  );
  // Seated listener relaxing on minimalist listening sofa
  actors.push(
    buildArchitecturalAvatar(root, {
      x: 2.15,
      z: 0.16,
      rotY: -0.68,
      pose: 'seated',
      outfitHex: '#d6c4b0',
      trouserHex: '#24252d',
      skinHex: '#dcaf92',
      hairHex: '#2a1d17',
      phase: 2.0,
    }),
  );

  // Flush warm studio emitter in lounge walkway
  const hologramRig = buildFlushHologramEmitter(
    root,
    0.15,
    0,
    0.72,
    domain.theme.holoColorHex,
    createHologramBeamMaterial(domain.theme.holoColorHex),
    0.54,
    2.05,
  );
  hologramRig.holoHeight = 1.82;

  return { root, hologramRig, actors };
}

/* ============================================================================
 * 5. VIDEO — PRIVATE LUXURY SCREENING ROOM
 * Wide curved cinema screen, plush seating facing directly toward screen, warm wall sconces
 * ========================================================================== */

function buildVideoEnvironment(
  domain: ConsumerDomainConfig,
  anisotropy: number,
  _isSoftwareGl: boolean,
): BuiltDomainEnvironment {
  const root = new THREE.Group();
  const actors: AnimatedActor[] = [];

  addArchitecturalSurround(root, '#08080c', '#9e7c51', 10.8, 6.2, -1.1);
  addWallFloorAO(root, 10.8, 6.2, -4.22, -5.38, -1.1);

  const velvetWallMat = new THREE.MeshStandardMaterial({ color: '#14141c', roughness: 0.92 });
  const walnutTex = createNaturalWoodTexture(anisotropy, 'smoked', 2, 2);
  const smokedWalnut = new THREE.MeshStandardMaterial({ map: walnutTex, roughness: 0.44 });
  const brassMat = createBrushedMetalMaterial('#cfa265', 0.22);
  const plushVelvet = new THREE.MeshStandardMaterial({ color: '#2e1826', roughness: 0.88, metalness: 0.04 });

  // Reflective dark glass perimeter floor + deep woven cinema acoustic carpet center
  const glassFloorTex = createReflectiveDarkFloorTexture(anisotropy, '#0e0f15', '#1f202c', '#07070b', 4);
  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(10.8, 0.04, 6.2),
    createReflectiveFloorMaterial(glassFloorTex, 0.18, 0.88, 0.14),
  );
  floor.position.set(0, -0.01, -1.1);
  floor.receiveShadow = true;
  root.add(floor);

  const carpetTex = createAcousticFabricTexture(anisotropy, '#191820', '#24222e', 6);
  const carpet = new THREE.Mesh(
    new THREE.BoxGeometry(8.4, 0.022, 5.2),
    new THREE.MeshStandardMaterial({ map: carpetTex, roughness: 0.96 }),
  );
  carpet.position.set(0, 0.012, -0.85);
  carpet.receiveShadow = true;
  root.add(carpet);

  // Subtle recessed warm amber aisle floor guide strips
  addEmissiveStrip(root, 0.04, 0.02, 4.8, -3.95, 0.022, -1.05, '#f4a261', 1.8);
  addEmissiveStrip(root, 0.04, 0.02, 4.8, 3.95, 0.022, -1.05, '#f4a261', 1.8);

  // --- ACOUSTIC PLEATED VELVET WALLS & WARM ARCHITECTURAL WALL SCONCES ---
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(10.8, 3.75, 0.24), velvetWallMat);
  backWall.position.set(0, 1.875, -4.22);
  backWall.receiveShadow = true;
  root.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.75, 6.2), velvetWallMat);
  leftWall.position.set(-5.38, 1.875, -1.1);
  leftWall.receiveShadow = true;
  root.add(leftWall);

  // Sculptural acoustic wall columns + warm brass cylindrical up/down wall sconces along left wall
  for (let i = 0; i < 3; i++) {
    const sz = -2.65 + i * 1.9;
    const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.16, 3.65, 0.42), smokedWalnut);
    pilaster.position.set(-5.2, 1.825, sz);
    root.add(pilaster);

    const sconceBody = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.42, 16), brassMat);
    sconceBody.position.set(-5.08, 2.05, sz);
    root.add(sconceBody);

    // Warm glowing upper/lower light wash cones on wall behind each sconce
    const coneUp = createVolumetricShaft('#ffc478', 0.32, 0.07, 0.95, 0.22);
    coneUp.position.set(-5.06, 2.68, sz);
    root.add(coneUp);
    const coneDown = createVolumetricShaft('#ffc478', 0.07, 0.34, 0.95, 0.22);
    coneDown.position.set(-5.06, 1.42, sz);
    root.add(coneDown);
  }
  // Additional matching brass wall sconces flanking the curved cinema screen
  for (const sx of [-4.45, 4.45]) {
    const sconce = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.42, 16), brassMat);
    sconce.position.set(sx, 2.05, -4.02);
    root.add(sconce);
    const up = createVolumetricShaft('#ffc478', 0.32, 0.07, 0.92, 0.22);
    up.position.set(sx, 2.65, -4.0);
    root.add(up);
    const down = createVolumetricShaft('#ffc478', 0.07, 0.32, 0.92, 0.22);
    down.position.set(sx, 1.44, -4.0);
    root.add(down);
  }

  // Architectural ceiling soffit with recessed warm cove lighting
  const soffit = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.22, 2.6), smokedWalnut);
  soffit.position.set(0, 3.74, -2.95);
  root.add(soffit);
  addEmissiveStrip(root, 9.6, 0.05, 0.05, 0, 3.6, -1.72, '#ffbc70', 2.0);

  // --- WIDE CURVED CINEMA SCREEN (CONCAVE ARC FACING THE PLUSH SEATING) ---
  const screenTex = createCinemaScreenTexture(anisotropy);
  const screenRadius = 9.5;
  const screenArc = 0.72; // ~6.8m wide sweeping curved screen
  const screenGeo = new THREE.CylinderGeometry(
    screenRadius,
    screenRadius,
    2.62,
    40,
    1,
    true,
    Math.PI - screenArc / 2,
    screenArc,
  );
  // Flip UV horizontally so artwork reads cleanly from inside the concave curve
  const screenMat = new THREE.MeshStandardMaterial({
    map: screenTex,
    emissive: '#ffffff',
    emissiveMap: screenTex,
    emissiveIntensity: 0.92,
    roughness: 0.24,
    side: THREE.BackSide,
  });
  const curvedScreen = new THREE.Mesh(screenGeo, screenMat);
  curvedScreen.position.set(0, 1.88, 5.72);
  root.add(curvedScreen);

  // Curved dark anodized frame bezel + warm bias glow behind screen
  const frameGeo = new THREE.CylinderGeometry(
    screenRadius + 0.08,
    screenRadius + 0.08,
    2.8,
    40,
    1,
    true,
    Math.PI - (screenArc + 0.03) / 2,
    screenArc + 0.03,
  );
  const screenBezel = new THREE.Mesh(
    frameGeo,
    new THREE.MeshStandardMaterial({ color: '#0d0e13', roughness: 0.38, metalness: 0.65, side: THREE.BackSide }),
  );
  screenBezel.position.set(0, 1.88, 5.72);
  root.add(screenBezel);

  // Low floating architectural walnut credenza under curved screen (soundbar & subwoofer housing)
  const credenza = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.34, 0.56), smokedWalnut);
  credenza.position.set(0, 0.24, -3.72);
  credenza.castShadow = true;
  root.add(credenza);
  addEmissiveStrip(root, 5.8, 0.03, 0.04, 0, 0.08, -3.44, '#ffae63', 2.0);
  addContactShadow(root, 0, -3.72, 3.2, 0.4, 0.48);

  // --- PLUSH LOUNGE SEATING FACING DIRECTLY TOWARD THE CURVED CINEMA SCREEN ---
  const buildCinemaRecliner = (rx: number, rz: number, rotY = Math.PI) => {
    const cg = new THREE.Group();
    cg.position.set(rx, 0, rz);
    cg.rotation.y = rotY; // Math.PI faces -Z (directly toward the curved screen!)

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.16, 1.08), smokedWalnut);
    plinth.position.y = 0.08;
    cg.add(plinth);

    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.22, 0.84), plushVelvet);
    seat.position.set(0, 0.29, 0.06);
    seat.castShadow = true;
    cg.add(seat);

    // Reclined chaise footrest extending toward screen (+Z in local coords)
    const footrest = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.16, 0.44), plushVelvet);
    footrest.position.set(0, 0.24, 0.64);
    footrest.rotation.x = 0.22;
    footrest.castShadow = true;
    cg.add(footrest);

    // Tall plush reclined backrest + headrest pillow
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.72, 0.24), plushVelvet);
    back.position.set(0, 0.68, -0.34);
    back.rotation.x = -0.24;
    back.castShadow = true;
    cg.add(back);

    const headrest = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.48, 8, 12), plushVelvet);
    headrest.rotation.z = Math.PI / 2;
    headrest.position.set(0, 0.96, -0.38);
    cg.add(headrest);

    for (const ax of [-0.48, 0.48]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.36, 0.98), smokedWalnut);
      arm.position.set(ax, 0.38, 0.02);
      cg.add(arm);
      const pad = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.88), plushVelvet);
      pad.position.set(ax, 0.58, 0.02);
      cg.add(pad);
    }
    addContactShadow(cg, 0, 0.12, 0.68, 0.86, 0.52);
    root.add(cg);
  };

  // Front luxury lounge row facing directly toward the wide curved screen
  buildCinemaRecliner(-2.15, -0.32, Math.PI - 0.12);
  buildCinemaRecliner(-0.95, -0.18, Math.PI - 0.04);
  buildCinemaRecliner(0.95, -0.18, Math.PI + 0.04);
  buildCinemaRecliner(2.15, -0.32, Math.PI + 0.12);

  // Subtle elevated rear VIP tier platform + 2 plush seats behind (clear of bottom prompt dock)
  const rearTier = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.22, 1.38), smokedWalnut);
  rearTier.position.set(0, 0.11, 1.24);
  rearTier.receiveShadow = true;
  root.add(rearTier);
  addEmissiveStrip(root, 6.2, 0.03, 0.04, 0, 0.2, 0.55, '#f4a261', 1.8);

  const rearSeatsY = 0.22;
  const r1 = root.children.length;
  buildCinemaRecliner(-1.55, 1.16, Math.PI);
  buildCinemaRecliner(1.55, 1.16, Math.PI);
  for (let i = r1; i < root.children.length; i++) {
    root.children[i].position.y = rearSeatsY;
  }

  // Subtle volumetric cinema projector beam streaming cleanly toward the curved screen
  const projBeam = createVolumetricShaft('#ffd4a6', 0.18, 2.25, 6.2, 0.095);
  projBeam.position.set(0, 2.52, -0.6);
  projBeam.rotation.x = Math.PI / 2 - 0.15;
  root.add(projBeam);

  // Warm architectural sconce & screen bounce lights
  const screenGlowLight = new THREE.PointLight('#ffbd8c', 5.2, 12.0, 1.7);
  screenGlowLight.position.set(0, 2.1, -2.5);
  root.add(screenGlowLight);
  const sconceLight = new THREE.PointLight('#ffb168', 3.6, 8.5, 1.9);
  sconceLight.position.set(-4.3, 2.1, 0.0);
  root.add(sconceLight);

  // --- SEATED VIEWERS FACING DIRECTLY TOWARD THE CURVED SCREEN ---
  actors.push(
    buildArchitecturalAvatar(root, {
      x: -2.15,
      z: -0.35,
      rotY: Math.PI - 0.12,
      pose: 'seated',
      outfitHex: '#2c3140',
      trouserHex: '#181a22',
      skinHex: '#d7aa8e',
      hairHex: '#1c1816',
      phase: 0.9,
    }),
  );
  actors.push(
    buildArchitecturalAvatar(root, {
      x: 0.95,
      z: -0.21,
      rotY: Math.PI + 0.04,
      pose: 'seated',
      outfitHex: '#a86454',
      trouserHex: '#21222a',
      skinHex: '#c69375',
      hairHex: '#241a15',
      phase: 2.3,
    }),
  );

  // Flush center-aisle hologram emitter (clear sightline to the wide curved cinema screen!)
  const hologramRig = buildFlushHologramEmitter(
    root,
    0,
    0,
    -1.25,
    domain.theme.holoColorHex,
    createHologramBeamMaterial(domain.theme.holoColorHex),
    0.5,
    1.9,
  );
  hologramRig.holoHeight = 1.72;

  return { root, hologramRig, actors };
}

/* ============================================================================
 * 6. AIGAMERIA — SLEEK DARK-GLASS GAMING COMMAND CENTER
 * Dual curved monitors, ergonomic gaming seating, brushed titanium & subtle volumetric lighting
 * ========================================================================== */

function buildGameriaEnvironment(
  domain: ConsumerDomainConfig,
  anisotropy: number,
  isSoftwareGl: boolean,
): BuiltDomainEnvironment {
  const root = new THREE.Group();
  const actors: AnimatedActor[] = [];

  addArchitecturalSurround(root, '#060910', '#38bdf8', 10.6, 6.2, -1.05);
  addWallFloorAO(root, 10.6, 6.2, -4.15, -5.3, -1.05);

  const titaniumMat = createBrushedMetalMaterial('#354052', 0.22);
  const darkAnodized = createBrushedMetalMaterial('#121721', 0.24);
  const smokedGlass = createFrostedGlassMaterial('#1b2a42', isSoftwareGl, 0.42);

  // Mirror-like obsidian dark-glass floor with recessed cyan & violet architectural channels
  const obsidianTex = createReflectiveDarkFloorTexture(anisotropy, '#070a12', '#132036', '#04060a', 5);
  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(10.6, 0.04, 6.2),
    createReflectiveFloorMaterial(obsidianTex, 0.18, 0.92, 0.12),
  );
  floor.position.set(0, -0.01, -1.05);
  floor.receiveShadow = true;
  root.add(floor);

  // Crisp recessed architectural floor light lines guiding eye to command desk
  addEmissiveStrip(root, 7.2, 0.025, 0.045, 0, 0.016, 1.12, '#38bdf8', 2.4);
  addEmissiveStrip(root, 0.045, 0.025, 4.3, -3.6, 0.016, -1.02, '#818cf8', 2.2);
  addEmissiveStrip(root, 0.045, 0.025, 4.3, 3.6, 0.016, -1.02, '#38bdf8', 2.2);

  // --- SLEEK DARK-GLASS & BRUSHED TITANIUM ARCHITECTURAL WALLS ---
  const backWall = new THREE.Mesh(
    new THREE.BoxGeometry(10.6, 3.7, 0.24),
    new THREE.MeshStandardMaterial({ color: '#0d121c', roughness: 0.36, metalness: 0.45 }),
  );
  backWall.position.set(0, 1.85, -4.15);
  backWall.receiveShadow = true;
  root.add(backWall);

  const leftWall = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 3.7, 6.2),
    new THREE.MeshStandardMaterial({ color: '#0d121c', roughness: 0.38, metalness: 0.42 }),
  );
  leftWall.position.set(-5.3, 1.85, -1.05);
  leftWall.receiveShadow = true;
  root.add(leftWall);

  // Sculptural vertical brushed-titanium architectural ribs with concealed cyan/violet edge lighting
  for (let i = 0; i < 6; i++) {
    const rx = -4.2 + i * 1.68;
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.55, 0.24), titaniumMat);
    rib.position.set(rx, 1.8, -3.95);
    rib.castShadow = true;
    root.add(rib);

    addEmissiveStrip(root, 0.035, 3.25, 0.04, rx + 0.13, 1.8, -3.88, i % 2 === 0 ? '#38bdf8' : '#a78bfa', 2.2);
  }

  // Dark acoustic hex light sculpture on left wall
  for (let h = 0; h < 5; h++) {
    const hex = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.32, 0.08, 6),
      new THREE.MeshStandardMaterial({
        color: '#121a2a',
        emissive: h % 2 === 0 ? '#38bdf8' : '#8b5cf6',
        emissiveIntensity: 0.65,
        roughness: 0.26,
        metalness: 0.6,
      }),
    );
    hex.rotation.z = Math.PI / 2;
    hex.position.set(-5.12, 1.65 + (h % 2) * 0.56, -2.2 + h * 0.68);
    root.add(hex);
  }

  // Overhead cantilevered dark-metal architectural light baffles
  for (let b = 0; b < 3; b++) {
    const bz = -2.6 + b * 1.35;
    const baffle = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.14, 0.38), darkAnodized);
    baffle.position.set(0, 3.62, bz);
    root.add(baffle);
    addEmissiveStrip(root, 7.8, 0.035, 0.06, 0, 3.53, bz, b === 1 ? '#a78bfa' : '#38bdf8', 2.4);
  }

  // --- CANTILEVERED DARK-GLASS COMMAND DESK & DUAL CURVED MONITORS ---
  const deskGroup = new THREE.Group();
  deskGroup.position.set(-0.2, 0, -1.75);
  root.add(deskGroup);

  // Floating obsidian glass & brushed-titanium desk wing
  const deskTop = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 0.075, 1.18),
    new THREE.MeshPhysicalMaterial({
      color: '#0d1420',
      roughness: 0.12,
      metalness: 0.32,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
    }),
  );
  deskTop.position.set(0, 0.78, 0);
  deskTop.castShadow = true;
  deskTop.receiveShadow = true;
  deskGroup.add(deskTop);

  // Angled architectural titanium cantilever legs
  for (const lx of [-1.85, 1.85]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.78, 0.92), titaniumMat);
    leg.position.set(lx, 0.39, -0.05);
    leg.rotation.z = lx < 0 ? 0.12 : -0.12;
    leg.castShadow = true;
    deskGroup.add(leg);
  }
  addEmissiveStrip(deskGroup, 4.2, 0.03, 0.03, 0, 0.73, -0.58, '#38bdf8', 2.5);

  // DUAL CURVED ULTRAWIDE MONITORS (angled seamlessly into a panoramic cockpit arc)
  const monLeftTex = createGamingMonitorTexture(anisotropy, 'left');
  const monRightTex = createGamingMonitorTexture(anisotropy, 'right');

  const buildCurvedMonitor = (mx: number, yaw: number, tex: THREE.CanvasTexture) => {
    const mg = new THREE.Group();
    mg.position.set(mx, 1.36, -0.22);
    mg.rotation.y = yaw;

    // Concave curved ultrawide screen surface
    const r = 3.2;
    const arc = 0.56;
    const screenGeo = new THREE.CylinderGeometry(r, r, 0.74, 24, 1, true, Math.PI - arc / 2, arc);
    const screen = new THREE.Mesh(
      screenGeo,
      new THREE.MeshStandardMaterial({
        map: tex,
        emissive: '#ffffff',
        emissiveMap: tex,
        emissiveIntensity: 0.96,
        roughness: 0.14,
        side: THREE.BackSide,
      }),
    );
    screen.position.z = r;
    mg.add(screen);

    const backing = new THREE.Mesh(
      new THREE.CylinderGeometry(r + 0.03, r + 0.03, 0.78, 24, 1, true, Math.PI - (arc + 0.02) / 2, arc + 0.02),
      darkAnodized,
    );
    backing.position.z = r;
    mg.add(backing);

    // Floating articulated titanium monitor arm
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.58, 10), titaniumMat);
    arm.position.set(0, -0.32, -0.06);
    mg.add(arm);
    deskGroup.add(mg);
  };

  buildCurvedMonitor(-0.98, 0.24, monLeftTex);
  buildCurvedMonitor(0.98, -0.24, monRightTex);

  // Mechanical RGB backlit keyboard + dark glass wrist rest + precision mouse
  const kb = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.03, 0.24), darkAnodized);
  kb.position.set(-0.22, 0.835, 0.24);
  deskGroup.add(kb);
  addEmissiveStrip(deskGroup, 0.64, 0.012, 0.2, -0.22, 0.85, 0.24, '#38bdf8', 1.9);

  // Tempered glass liquid-cooled showcase PC tower on right edge of command desk
  const pcCase = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.62, 0.56), smokedGlass);
  pcCase.position.set(1.88, 1.13, -0.1);
  deskGroup.add(pcCase);
  const pcFrame = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.04, 0.58), titaniumMat);
  pcFrame.position.set(1.88, 1.45, -0.1);
  deskGroup.add(pcFrame);
  addEmissiveStrip(deskGroup, 0.04, 0.48, 0.04, 1.88, 1.12, 0.14, '#a78bfa', 2.4);
  addEmissiveStrip(deskGroup, 0.04, 0.48, 0.04, 1.88, 1.12, -0.24, '#38bdf8', 2.4);

  addContactShadow(deskGroup, 0, 0, 2.35, 0.78, 0.52);

  // --- ERGONOMIC SCULPTED GAMING SEATING ---
  const buildErgonomicGamingChair = (cx: number, cz: number, rotY: number, accentHex: string) => {
    const ch = new THREE.Group();
    ch.position.set(cx, 0, cz);
    ch.rotation.y = rotY;

    const leather = new THREE.MeshStandardMaterial({ color: '#171c26', roughness: 0.44, metalness: 0.12 });
    const accent = new THREE.MeshStandardMaterial({
      color: accentHex,
      emissive: accentHex,
      emissiveIntensity: 0.38,
      roughness: 0.32,
    });

    // 5-star brushed-titanium caster wheelbase + hydraulic cylinder
    for (let s = 0; s < 5; s++) {
      const ang = (s / 5) * Math.PI * 2;
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.035, 0.36), titaniumMat);
      spoke.position.set(Math.sin(ang) * 0.18, 0.07, Math.cos(ang) * 0.18);
      spoke.rotation.y = ang;
      ch.add(spoke);
    }
    const piston = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.045, 0.36, 12), titaniumMat);
    piston.position.y = 0.24;
    ch.add(piston);

    // Contoured racing bucket seat pan
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.12, 0.58), leather);
    seat.position.set(0, 0.44, 0.02);
    seat.castShadow = true;
    ch.add(seat);

    // Tall ergonomic contoured backrest with side bolsters
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.86, 0.13), leather);
    back.position.set(0, 0.90, -0.25);
    back.rotation.x = -0.14;
    back.castShadow = true;
    ch.add(back);

    for (const bx of [-0.28, 0.28]) {
      const bolster = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.62, 6, 10), leather);
      bolster.position.set(bx, 0.88, -0.20);
      bolster.rotation.x = -0.14;
      ch.add(bolster);
      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.54, 0.03), accent);
      trim.position.set(bx * 0.96, 0.90, -0.14);
      trim.rotation.x = -0.14;
      ch.add(trim);
    }

    // Ergonomic adjustable armrests
    for (const ax of [-0.34, 0.34]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.24, 0.05), titaniumMat);
      post.position.set(ax, 0.55, 0);
      ch.add(post);
      const pad = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.04, 0.34), leather);
      pad.position.set(ax, 0.67, 0.02);
      ch.add(pad);
    }

    addContactShadow(ch, 0, 0, 0.48, 0.48, 0.48);
    root.add(ch);
  };

  buildErgonomicGamingChair(-0.35, -0.45, Math.PI + 0.06, '#38bdf8');
  buildErgonomicGamingChair(2.65, -0.65, Math.PI + 0.48, '#a78bfa');

  // --- SUBTLE VOLUMETRIC LIGHTING BEAMS ---
  const cyanBeam = createVolumetricShaft('#38bdf8', 0.65, 1.65, 3.4, 0.155);
  cyanBeam.position.set(-1.3, 1.82, -1.65);
  cyanBeam.rotation.z = -0.12;
  root.add(cyanBeam);

  const violetBeam = createVolumetricShaft('#a78bfa', 0.65, 1.65, 3.4, 0.145);
  violetBeam.position.set(1.4, 1.82, -1.65);
  violetBeam.rotation.z = 0.12;
  root.add(violetBeam);

  const rigLightCyan = new THREE.PointLight('#38bdf8', 5.6, 11.0, 1.65);
  rigLightCyan.position.set(-1.1, 2.35, -1.2);
  root.add(rigLightCyan);
  const rigLightViolet = new THREE.PointLight('#a78bfa', 5.2, 11.0, 1.65);
  rigLightViolet.position.set(1.8, 2.35, -1.2);
  root.add(rigLightViolet);

  // --- REALISTIC SCULPTED GAMER AVATARS (CLEARLY VISIBLE ABOVE ERGONOMIC SEAT BACKREST) ---
  actors.push(
    buildArchitecturalAvatar(root, {
      x: -0.35,
      y: 0.09,
      z: -0.46,
      rotY: Math.PI + 0.06,
      pose: 'seated',
      outfitHex: '#182234',
      trouserHex: '#0f141e',
      accentHex: '#38bdf8',
      skinHex: '#d8b094',
      hairHex: '#171922',
      phase: 0.6,
    }),
  );
  actors.push(
    buildArchitecturalAvatar(root, {
      x: 2.65,
      y: 0.09,
      z: -0.66,
      rotY: Math.PI + 0.48,
      pose: 'seated',
      outfitHex: '#241b38',
      trouserHex: '#12121d',
      accentHex: '#a78bfa',
      skinHex: '#c69274',
      hairHex: '#1f1a24',
      phase: 2.2,
    }),
  );

  // Flush recessed glass floor hologram emitter in front of the command deck
  const hologramRig = buildFlushHologramEmitter(
    root,
    0.85,
    0,
    0.82,
    domain.theme.holoColorHex,
    createHologramBeamMaterial(domain.theme.holoColorHex),
    0.54,
    2.05,
  );
  hologramRig.holoHeight = 1.82;

  return { root, hologramRig, actors };
}

/* ============================================================================
 * DISPATCHER
 * ========================================================================== */

export function buildDomainEnvironment(
  domain: ConsumerDomainConfig,
  maxAnisotropy: number,
  isSoftwareGl = false,
): BuiltDomainEnvironment {
  switch (domain.id) {
    case 'medical':
      return buildMedicalEnvironment(domain, maxAnisotropy, isSoftwareGl);
    case 'travel':
      return buildTravelEnvironment(domain, maxAnisotropy, isSoftwareGl);
    case 'pet':
      return buildPetEnvironment(domain, maxAnisotropy, isSoftwareGl);
    case 'music':
      return buildMusicEnvironment(domain, maxAnisotropy, isSoftwareGl);
    case 'video':
      return buildVideoEnvironment(domain, maxAnisotropy, isSoftwareGl);
    case 'gameria':
      return buildGameriaEnvironment(domain, maxAnisotropy, isSoftwareGl);
    default:
      return buildMedicalEnvironment(domain, maxAnisotropy, isSoftwareGl);
  }
}

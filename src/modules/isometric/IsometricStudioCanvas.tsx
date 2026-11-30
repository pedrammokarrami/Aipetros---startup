import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { addContactShadow, buildRoomArchitecture } from './multiRoomBuilder';
import { getRoomConfig } from './roomAssetManifest';
import {
  advanceHologramProgress,
  getConsumerCameraPose,
  type CameraFocus,
  type ConsumerDomainConfig,
} from './startupPresets';

interface IsometricStudioCanvasProps {
  domain: ConsumerDomainConfig;
  roomId?: string;
  cameraFocus: CameraFocus;
  isListening: boolean;
  hologramTriggerNonce: number;
  onCanvasReady?: () => void;
  onStageReady?: (ready: boolean) => void;
}

interface LivingActorHandle {
  target: THREE.Object3D;
  kind: 'human' | 'pet';
  pose: 'standing' | 'seated';
  isAgilityArena: boolean;
  basePos: THREE.Vector3;
  baseRotY: number;
  baseScale: number;
  phase: number;
  mixer?: THREE.AnimationMixer;
  headBone?: THREE.Bone;
  spineBone?: THREE.Bone;
  leftLegBone?: THREE.Bone;
  rightLegBone?: THREE.Bone;
  leftArmBone?: THREE.Bone;
  rightArmBone?: THREE.Bone;
  headBaseRotY?: number;
  headBaseRotX?: number;
  headBaseQuat?: THREE.Quaternion;
  leftArmBaseQuat?: THREE.Quaternion;
  rightArmBaseQuat?: THREE.Quaternion;
  leftLegBaseQuat?: THREE.Quaternion;
  rightLegBaseQuat?: THREE.Quaternion;
  entranceStartX?: number;
  entranceDuration?: number;
  entranceElapsed?: number;
}

function extractRigBones(root: THREE.Object3D): {
  headBone?: THREE.Bone;
  spineBone?: THREE.Bone;
  leftLegBone?: THREE.Bone;
  rightLegBone?: THREE.Bone;
  leftArmBone?: THREE.Bone;
  rightArmBone?: THREE.Bone;
} {
  let headBone: THREE.Bone | undefined;
  let spineBone: THREE.Bone | undefined;
  let leftLegBone: THREE.Bone | undefined;
  let rightLegBone: THREE.Bone | undefined;
  let leftArmBone: THREE.Bone | undefined;
  let rightArmBone: THREE.Bone | undefined;
  root.traverse((obj) => {
    const bone = obj as THREE.Bone;
    if (!bone.isBone) return;
    if (!headBone && /head/i.test(bone.name) && !/end|top/i.test(bone.name)) {
      headBone = bone;
    } else if (!spineBone && /spine1|chest|upperchest|spine/i.test(bone.name)) {
      spineBone = bone;
    } else if (!leftLegBone && /leftupleg|thigh_l|upleg_l|leg_l/i.test(bone.name)) {
      leftLegBone = bone;
    } else if (!rightLegBone && /rightupleg|thigh_r|upleg_r|leg_r/i.test(bone.name)) {
      rightLegBone = bone;
    } else if (!leftArmBone && /leftarm|upperarm_l|arm_l/i.test(bone.name)) {
      leftArmBone = bone;
    } else if (!rightArmBone && /rightarm|upperarm_r|arm_r/i.test(bone.name)) {
      rightArmBone = bone;
    }
  });
  return { headBone, spineBone, leftLegBone, rightLegBone, leftArmBone, rightArmBone };
}

interface EngineRuntime {
  scene: THREE.Scene;
  renderer: THREE.WebGLRenderer;
  camera: THREE.PerspectiveCamera;
  controls: OrbitControls;
  roomContainer: THREE.Group;
  useBackdropStage: boolean;
  loadedKey: string | null;
  maxAnisotropy: number;
  isSoftwareGl: boolean;
  keyLight: THREE.DirectionalLight;
  rimLight: THREE.DirectionalLight;
  hemiLight: THREE.HemisphereLight;
  accentPointLight: THREE.PointLight;
  spotLight: THREE.SpotLight;
  composer: EffectComposer | null;
  gltfLoader: GLTFLoader;
  dracoLoader: DRACOLoader;
  gltfCache: Map<string, GLTF | null>;
  livingActors: Map<string, LivingActorHandle>;
  animatedProps: THREE.Object3D[];
  targetBgColor: THREE.Color;
  targetKeyColor: THREE.Color;
  targetRimColor: THREE.Color;
  targetAccentColor: THREE.Color;
  targetCameraPos: THREE.Vector3;
  targetLookAt: THREE.Vector3;
  basePoseZoom: number;
  effectiveTargetZoom: number;
  viewportWidth: number;
  viewportHeight: number;
  isCameraTransitioning: boolean;
  isListening: boolean;
  hologramProgress: number;
  simTime: number;
  loadEpoch: number;
}

function detectSoftwareWebGL(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  const debugExt = gl.getExtension('WEBGL_debug_renderer_info');
  if (!debugExt) return false;
  const rendererName = String(gl.getParameter(debugExt.UNMASKED_RENDERER_WEBGL) ?? '');
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererName);
}

function disposeObject3D(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    const mat = mesh.material;
    if (Array.isArray(mat)) {
      mat.forEach((m) => m?.dispose());
    } else if (mat) {
      mat.dispose();
    }
  });
}

function applySafeViewportCameraFraming(
  camera: THREE.PerspectiveCamera,
  width: number,
  height: number,
  baseZoom: number,
): number {
  const aspect = width / Math.max(1, height);
  const isCompactPortrait = width < 640 || aspect < 0.82;

  let fov = 38;
  let responsiveZoomScale = 1.0;
  if (aspect < 1.25) {
    const targetHalfHFov = THREE.MathUtils.degToRad(isCompactPortrait ? 27.5 : 29.5);
    const vFovRad = 2 * Math.atan(Math.tan(targetHalfHFov) / Math.max(0.42, aspect));
    fov = THREE.MathUtils.clamp(THREE.MathUtils.radToDeg(vFovRad), 38, 64);
    responsiveZoomScale = isCompactPortrait ? 0.76 : 0.92;
  }

  camera.fov = fov;
  camera.aspect = aspect;

  const topSafePx = isCompactPortrait ? 186 : 162;
  const bottomSafePx = isCompactPortrait ? 222 : 208;
  const safeShiftY = (bottomSafePx - topSafePx) * 0.72;
  camera.setViewOffset(width, height, 0, safeShiftY, width, height);

  const effectiveZoom = baseZoom * responsiveZoomScale;
  camera.zoom = effectiveZoom;
  camera.updateProjectionMatrix();
  return effectiveZoom;
}

export const IsometricStudioCanvas: React.FC<IsometricStudioCanvasProps> = ({
  domain,
  roomId,
  cameraFocus,
  isListening,
  hologramTriggerNonce,
  onCanvasReady,
  onStageReady,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const runtimeRef = useRef<EngineRuntime | null>(null);
  const initialDomainRef = useRef(domain);
  const initialRoomIdRef = useRef(roomId);
  const initialFocusRef = useRef(cameraFocus);
  const stageReadyRef = useRef(false);

  const [isReady, setIsReady] = useState(false);
  const [glbStatus, setGlbStatus] = useState<'loading' | 'loaded'>('loading');
  const [backdropLoaded, setBackdropLoaded] = useState(false);
  const [holoProgressPct, setHoloProgressPct] = useState(0);
  const [contextLost, setContextLost] = useState(false);

  const activeRoom = getRoomConfig(domain.id, roomId);

  React.useEffect(() => {
    setBackdropLoaded(!activeRoom.menuBackdropUrl);
  }, [activeRoom.id, activeRoom.menuBackdropUrl]);

  React.useEffect(() => {
    const complete = isReady && glbStatus === 'loaded' && (!activeRoom.menuBackdropUrl || backdropLoaded);
    stageReadyRef.current = complete;
    onStageReady?.(complete);
  }, [isReady, glbStatus, backdropLoaded, activeRoom.menuBackdropUrl, onStageReady]);

  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) return;

    const firstDomain = initialDomainRef.current;
    const firstRoom = getRoomConfig(firstDomain.id, initialRoomIdRef.current);
    const firstFocus = initialFocusRef.current;
    const width = Math.max(320, host.clientWidth || window.innerWidth);
    const height = Math.max(320, host.clientHeight || window.innerHeight);

    const probeCanvas = document.createElement('canvas');
    const probeGl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    const isSoftwareGl = probeGl ? detectSoftwareWebGL(probeGl) : false;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.88;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.touchAction = 'none';

    host.innerHTML = '';
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const bgColor = new THREE.Color(firstRoom.palette.bgHex);
    scene.background = firstRoom.menuBackdropUrl ? null : bgColor.clone();
    scene.fog = firstRoom.menuBackdropUrl ? null : new THREE.FogExp2(firstRoom.palette.bgHex, 0.02);

    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    let envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.26;

    const hdrLoader = new HDRLoader();
    hdrLoader.load(
      '/hdri/studio_small_09_2k.hdr',
      (hdrTex) => {
        if (disposed) {
          hdrTex.dispose();
          return;
        }
        const nextEnv = pmrem.fromEquirectangular(hdrTex);
        hdrTex.dispose();
        const prevEnv = envTarget;
        envTarget = nextEnv;
        scene.environment = nextEnv.texture;
        scene.environmentIntensity = 0.32;
        prevEnv.dispose();
      },
      undefined,
      () => {},
    );

    const startPose =
      firstFocus === 'overview'
        ? getConsumerCameraPose('overview')
        : firstRoom.cameraPose;
    const camera = new THREE.PerspectiveCamera(38, width / Math.max(1, height), 0.15, 110);
    camera.position.set(...startPose.position);
    camera.lookAt(...startPose.target);
    const initialEffectiveZoom = applySafeViewportCameraFraming(
      camera,
      width,
      height,
      startPose.zoom,
    );

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...startPose.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.075;
    controls.minDistance = firstRoom.lockCamera ? 2.5 : 5.5;
    controls.maxDistance = 18.0;
    controls.enabled = !firstRoom.lockCamera;
    controls.enableRotate = !firstRoom.lockCamera;
    controls.enableZoom = !firstRoom.lockCamera;
    controls.minPolarAngle = 0.58;
    controls.maxPolarAngle = Math.PI / 2.08;
    controls.minAzimuthAngle = -0.35;
    controls.maxAzimuthAngle = 1.15;
    controls.enablePan = false;
    controls.update();

    const hemiLight = new THREE.HemisphereLight('#d7e6ff', '#17151c', firstRoom.palette.ambientIntensity);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(firstRoom.palette.keyLightHex, 0.95);
    keyLight.position.set(8, 13, 9);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(2048, 2048);
      keyLight.shadow.camera.near = 2;
      keyLight.shadow.camera.far = 36;
      const d = 8.5;
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
      keyLight.shadow.bias = -0.0005;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(firstRoom.palette.rimLightHex, 0.55);
    rimLight.position.set(-9, 7, -8);
    scene.add(rimLight);

    const accentPointLight = new THREE.PointLight(firstRoom.palette.accentHex, 1.05, 8.5, 1.6);
    accentPointLight.position.set(-0.6, 2.25, -1.2);
    scene.add(accentPointLight);

    const spotLight = new THREE.SpotLight(firstRoom.palette.keyLightHex, 1.15, 22, Math.PI / 4.2, 0.55, 1.4);
    spotLight.position.set(2.4, 5.2, 4.2);
    spotLight.target.position.set(-0.2, 0.9, -0.5);
    scene.add(spotLight);
    scene.add(spotLight.target);

    let composer: EffectComposer | null = null;
    if (!isSoftwareGl) {
      composer = new EffectComposer(renderer);
      composer.setSize(width, height);
      composer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      composer.addPass(new RenderPass(scene, camera));
      const bloomPass = new UnrealBloomPass(
        new THREE.Vector2(width, height),
        0.14,
        0.35,
        0.96,
      );
      composer.addPass(bloomPass);
      composer.addPass(new OutputPass());
    }

    const roomContainer = new THREE.Group();
    roomContainer.name = 'multi-room-suite';
    scene.add(roomContainer);

    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath('/draco/');
    const gltfLoader = new GLTFLoader();
    gltfLoader.setDRACOLoader(dracoLoader);

    const runtime: EngineRuntime = {
      scene,
      renderer,
      camera,
      controls,
      roomContainer,
      useBackdropStage: Boolean(firstRoom.menuBackdropUrl),
      loadedKey: null,
      maxAnisotropy: renderer.capabilities.getMaxAnisotropy(),
      isSoftwareGl,
      keyLight,
      rimLight,
      hemiLight,
      accentPointLight,
      spotLight,
      composer,
      gltfLoader,
      dracoLoader,
      gltfCache: new Map<string, GLTF | null>(),
      livingActors: new Map<string, LivingActorHandle>(),
      animatedProps: [],
      targetBgColor: bgColor.clone(),
      targetKeyColor: new THREE.Color(firstRoom.palette.keyLightHex),
      targetRimColor: new THREE.Color(firstRoom.palette.rimLightHex),
      targetAccentColor: new THREE.Color(firstRoom.palette.accentHex),
      targetCameraPos: new THREE.Vector3(...startPose.position),
      targetLookAt: new THREE.Vector3(...startPose.target),
      basePoseZoom: startPose.zoom,
      effectiveTargetZoom: initialEffectiveZoom,
      viewportWidth: width,
      viewportHeight: height,
      isCameraTransitioning: false,
      isListening,
      hologramProgress: 0,
      simTime: 0,
      loadEpoch: 0,
    };
    runtimeRef.current = runtime;

    const onControlStart = () => {
      runtime.isCameraTransitioning = false;
    };
    controls.addEventListener('start', onControlStart);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const resize = () => {
      const w = Math.max(320, host.clientWidth || window.innerWidth);
      const h = Math.max(320, host.clientHeight || window.innerHeight);
      runtime.viewportWidth = w;
      runtime.viewportHeight = h;
      runtime.effectiveTargetZoom = applySafeViewportCameraFraming(
        camera,
        w,
        h,
        runtime.basePoseZoom,
      );
      renderer.setSize(w, h, false);
      if (runtime.composer) {
        runtime.composer.setSize(w, h);
        runtime.composer.render();
      } else {
        renderer.render(scene, camera);
      }
    };
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(host);

    const glCtx = renderer.getContext();
    const afterDraw = (next: () => void) => {
      if (!isSoftwareGl) {
        rafId = requestAnimationFrame(next);
        return;
      }
      const gl2 = glCtx as WebGL2RenderingContext;
      const sync =
        typeof gl2.fenceSync === 'function'
          ? gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0)
          : null;
      if (!sync) {
        timeoutId = window.setTimeout(() => {
          rafId = requestAnimationFrame(next);
        }, 70);
        return;
      }
      gl2.flush();
      const poll = () => {
        if (disposed) {
          gl2.deleteSync(sync);
          return;
        }
        const status = gl2.clientWaitSync(sync, 0, 0);
        if (status === gl2.TIMEOUT_EXPIRED) {
          timeoutId = window.setTimeout(poll, 16);
          return;
        }
        gl2.deleteSync(sync);
        timeoutId = window.setTimeout(() => {
          rafId = requestAnimationFrame(next);
        }, 75);
      };
      poll();
    };

    let disposed = false;
    let rafId = 0;
    let timeoutId = 0;
    let lastTs = performance.now();
    let lastUiPct = -1;

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const wallDt = Math.max(0.004, (now - lastTs) / 1000);
      const rawDt = Math.min(0.08, wallDt);
      lastTs = now;

      runtime.simTime += rawDt;

      const lerpAlpha = 1 - Math.exp(-rawDt * 5.2);
      if (scene.background instanceof THREE.Color) {
        scene.background.lerp(runtime.targetBgColor, lerpAlpha);
        if (scene.fog instanceof THREE.FogExp2) {
          scene.fog.color.copy(scene.background);
        }
      }
      runtime.keyLight.color.lerp(runtime.targetKeyColor, lerpAlpha);
      runtime.rimLight.color.lerp(runtime.targetRimColor, lerpAlpha);
      runtime.accentPointLight.color.lerp(runtime.targetAccentColor, lerpAlpha);
      runtime.accentPointLight.intensity = runtime.isListening
        ? 1.45 + Math.sin(runtime.simTime * 5.5) * 0.35
        : 0.95 + Math.sin(runtime.simTime * 1.8) * 0.12;

      let holoRem = Math.min(1.4, wallDt);
      while (holoRem > 0.001 && runtime.hologramProgress < 1) {
        const step = Math.min(0.12, holoRem);
        runtime.hologramProgress = advanceHologramProgress(runtime.hologramProgress, step);
        holoRem -= step;
      }
      const pctInt = Math.round(runtime.hologramProgress * 100);
      if (pctInt !== lastUiPct && (pctInt === 100 || Math.abs(pctInt - lastUiPct) >= 8)) {
        lastUiPct = pctInt;
        setHoloProgressPct(pctInt);
      }

      // Continuous living motion + holographic .glb reveal sweep on section open
      const holoGlow =
        runtime.hologramProgress < 0.99
          ? Math.sin(runtime.hologramProgress * Math.PI) * 1.15
          : 0;
      for (const actor of runtime.livingActors.values()) {
        if (holoGlow > 0.01) {
          actor.target.traverse((obj) => {
            const m = obj as THREE.Mesh;
            if (!m.isMesh) return;
            const mats = Array.isArray(m.material) ? m.material : [m.material];
            for (const mat of mats) {
              if (mat && 'emissive' in mat) {
                const std = mat as THREE.MeshStandardMaterial;
                std.emissive.copy(runtime.targetAccentColor);
                std.emissiveIntensity = holoGlow * 0.55;
              }
            }
          });
        } else if (runtime.hologramProgress >= 0.99) {
          actor.target.traverse((obj) => {
            const m = obj as THREE.Mesh;
            if (!m.isMesh) return;
            const mats = Array.isArray(m.material) ? m.material : [m.material];
            for (const mat of mats) {
              if (mat && 'emissiveIntensity' in mat) {
                const std = mat as THREE.MeshStandardMaterial;
                if (std.emissiveIntensity > 0.001) std.emissiveIntensity = 0;
              }
            }
          });
        }
        const t = runtime.simTime + actor.phase;
        if (actor.mixer) {
          actor.mixer.update(rawDt * 0.85);
        }
        if (actor.kind === 'pet') {
          if (actor.isAgilityArena) {
            // Playful figure-8 agility trot around the turf
            const orbitAngle = t * 0.85;
            const nx = actor.basePos.x + Math.cos(orbitAngle) * 0.65;
            const nz = actor.basePos.z + Math.sin(orbitAngle * 1.5) * 0.45;
            const dx = -Math.sin(orbitAngle) * 0.65;
            const dz = Math.cos(orbitAngle * 1.5) * 0.45 * 1.5;
            actor.target.position.set(nx, actor.basePos.y + Math.abs(Math.sin(t * 5.5)) * 0.06, nz);
            actor.target.rotation.y = Math.atan2(dx, dz);
            actor.target.rotation.z = Math.sin(t * 5.5) * 0.05;
          } else {
            // Lively idle pet: happy wag sway, head tilt & gentle bounce
            actor.target.position.y = actor.basePos.y + Math.abs(Math.sin(t * 3.4)) * 0.025;
            actor.target.rotation.y = actor.baseRotY + Math.sin(t * 2.8) * 0.22;
            actor.target.rotation.z = Math.sin(t * 1.9) * 0.06;
          }
        } else if (actor.pose === 'seated') {
          // Seated human: natural breathing, conversational turn & subtle nod
          actor.target.scale.y = actor.baseScale * (1 + Math.sin(t * 2.1) * 0.012);
          actor.target.rotation.y = actor.baseRotY + Math.sin(t * 0.9) * 0.11;
          actor.target.rotation.x = Math.sin(t * 1.4) * 0.035;
          if (actor.headBone && actor.headBaseRotY !== undefined) {
            actor.headBone.rotation.y = actor.headBaseRotY + Math.sin(t * 1.15) * 0.16;
          }
        } else {
          // Standing human: optional smooth walk-in from off-stage right, then calm living idle
          let walkBlend = 0;
          let walkX = actor.basePos.x;
          let walkRot = actor.baseRotY;
          if (actor.entranceStartX !== undefined && actor.entranceDuration) {
            if (stageReadyRef.current) {
              actor.entranceElapsed = Math.min(
                actor.entranceDuration,
                (actor.entranceElapsed ?? 0) + rawDt,
              );
            }
            const u = (actor.entranceElapsed ?? 0) / actor.entranceDuration;
            if (u < 1) {
              const eased = 1 - Math.pow(1 - u, 3);
              walkBlend = 1 - u;
              walkX = THREE.MathUtils.lerp(actor.entranceStartX, actor.basePos.x, eased);
              walkRot = actor.baseRotY - 0.24 * walkBlend;
              const stride = Math.sin(u * Math.PI * 3.0) * 0.20 * walkBlend;
              const qDelta = new THREE.Quaternion();
              const xAxis = new THREE.Vector3(1, 0, 0);
              if (actor.leftLegBone && actor.leftLegBaseQuat) {
                qDelta.setFromAxisAngle(xAxis, stride);
                actor.leftLegBone.quaternion.copy(actor.leftLegBaseQuat).multiply(qDelta);
              }
              if (actor.rightLegBone && actor.rightLegBaseQuat) {
                qDelta.setFromAxisAngle(xAxis, -stride);
                actor.rightLegBone.quaternion.copy(actor.rightLegBaseQuat).multiply(qDelta);
              }
              if (actor.leftArmBone && actor.leftArmBaseQuat) {
                qDelta.setFromAxisAngle(xAxis, -stride * 0.35);
                actor.leftArmBone.quaternion.copy(actor.leftArmBaseQuat).multiply(qDelta);
              }
              if (actor.rightArmBone && actor.rightArmBaseQuat) {
                qDelta.setFromAxisAngle(xAxis, stride * 0.35);
                actor.rightArmBone.quaternion.copy(actor.rightArmBaseQuat).multiply(qDelta);
              }
            } else {
              if (actor.leftLegBone && actor.leftLegBaseQuat) actor.leftLegBone.quaternion.copy(actor.leftLegBaseQuat);
              if (actor.rightLegBone && actor.rightLegBaseQuat) actor.rightLegBone.quaternion.copy(actor.rightLegBaseQuat);
              if (actor.leftArmBone && actor.leftArmBaseQuat) actor.leftArmBone.quaternion.copy(actor.leftArmBaseQuat);
              if (actor.rightArmBone && actor.rightArmBaseQuat) actor.rightArmBone.quaternion.copy(actor.rightArmBaseQuat);
            }
          }
          actor.target.scale.y = actor.baseScale * (1 + Math.sin(t * 1.9) * 0.011);
          actor.target.position.x = walkX + (1 - walkBlend) * Math.sin(t * 0.7) * 0.018;
          actor.target.position.y = actor.basePos.y;
          actor.target.rotation.y = walkRot + (1 - walkBlend) * Math.sin(t * 0.8) * 0.09;
          actor.target.rotation.z = (1 - walkBlend) * Math.sin(t * 0.7) * 0.016;
          if (actor.headBone && actor.headBaseQuat) {
            const qHead = new THREE.Quaternion().setFromAxisAngle(
              new THREE.Vector3(0, 1, 0),
              Math.sin(t * 1.0) * 0.11,
            );
            actor.headBone.quaternion.copy(actor.headBaseQuat).multiply(qHead);
          } else if (actor.headBone && actor.headBaseRotY !== undefined) {
            actor.headBone.rotation.y = actor.headBaseRotY + Math.sin(t * 1.05) * 0.12;
          }
        }
      }

      // Subtle continuous motion on holographic globes & DJ platters
      for (const prop of runtime.animatedProps) {
        prop.rotation.y += rawDt * 0.65;
      }

      if (runtime.isCameraTransitioning) {
        camera.position.x = THREE.MathUtils.damp(camera.position.x, runtime.targetCameraPos.x, 5.2, rawDt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, runtime.targetCameraPos.y, 5.2, rawDt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, runtime.targetCameraPos.z, 5.2, rawDt);

        controls.target.x = THREE.MathUtils.damp(controls.target.x, runtime.targetLookAt.x, 5.2, rawDt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, runtime.targetLookAt.y, 5.2, rawDt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, runtime.targetLookAt.z, 5.2, rawDt);

        camera.zoom = THREE.MathUtils.damp(camera.zoom, runtime.effectiveTargetZoom, 5.2, rawDt);
        camera.updateProjectionMatrix();

        const posDist = camera.position.distanceTo(runtime.targetCameraPos);
        const tgtDist = controls.target.distanceTo(runtime.targetLookAt);
        if (posDist < 0.03 && tgtDist < 0.03 && Math.abs(camera.zoom - runtime.effectiveTargetZoom) < 0.01) {
          runtime.isCameraTransitioning = false;
        }
      }

      controls.update();
      if (runtime.composer && !runtime.useBackdropStage) {
        runtime.composer.render();
      } else {
        renderer.render(scene, camera);
      }
      afterDraw(tick);
    };

    if (composer && !firstRoom.menuBackdropUrl) {
      composer.render();
    } else {
      renderer.render(scene, camera);
    }
    setIsReady(true);
    onCanvasReady?.();
    afterDraw(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      clearTimeout(timeoutId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      for (const actor of runtime.livingActors.values()) {
        actor.mixer?.stopAllAction();
      }
      runtime.livingActors.clear();
      disposeObject3D(roomContainer);
      dracoLoader.dispose();
      pmrem.dispose();
      envTarget.dispose();
      composer?.dispose();
      renderer.dispose();
      runtimeRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (runtimeRef.current) {
      runtimeRef.current.isListening = isListening;
    }
  }, [isListening]);

  useEffect(() => {
    const rt = runtimeRef.current;
    if (!rt) return;
    const pose =
      cameraFocus === 'overview'
        ? getConsumerCameraPose('overview')
        : activeRoom.cameraPose;
    rt.targetCameraPos.set(...pose.position);
    rt.targetLookAt.set(...pose.target);
    rt.basePoseZoom = pose.zoom;
    const aspect = rt.viewportWidth / Math.max(1, rt.viewportHeight);
    const isCompactPortrait = rt.viewportWidth < 640 || aspect < 0.82;
    const scale = aspect < 1.25 ? (isCompactPortrait ? 0.8 : 0.92) : 1.0;
    rt.effectiveTargetZoom = pose.zoom * scale;
    rt.isCameraTransitioning = true;
  }, [cameraFocus, activeRoom.id]);

  useEffect(() => {
    const rt = runtimeRef.current;
    if (!rt) return;

    const suiteKey = `${domain.id}::${activeRoom.id}`;
    if (rt.loadedKey === suiteKey && rt.roomContainer.children.length > 0) {
      rt.hologramProgress = 0.04;
      setHoloProgressPct(4);
      return;
    }

    rt.loadedKey = suiteKey;
    rt.useBackdropStage = Boolean(activeRoom.menuBackdropUrl);
    rt.controls.enabled = !activeRoom.lockCamera;
    rt.controls.enableRotate = !activeRoom.lockCamera;
    rt.controls.enableZoom = !activeRoom.lockCamera;
    rt.controls.minDistance = activeRoom.lockCamera ? 2.5 : 5.5;
    if (activeRoom.menuBackdropUrl) {
      rt.scene.background = null;
      rt.scene.fog = null;
    } else {
      rt.scene.background = new THREE.Color(activeRoom.palette.bgHex);
      rt.scene.fog = new THREE.FogExp2(activeRoom.palette.bgHex, 0.02);
    }
    rt.targetBgColor.set(activeRoom.palette.bgHex);
    rt.targetKeyColor.set(activeRoom.palette.keyLightHex);
    rt.targetRimColor.set(activeRoom.palette.rimLightHex);
    rt.targetAccentColor.set(activeRoom.palette.accentHex);
    rt.hemiLight.intensity = activeRoom.palette.ambientIntensity;

    rt.loadEpoch += 1;
    const epoch = rt.loadEpoch;
    rt.hologramProgress = 0.04;
    setHoloProgressPct(4);

    for (const actor of rt.livingActors.values()) {
      actor.mixer?.stopAllAction();
    }
    rt.livingActors.clear();
    rt.animatedProps = [];

    while (rt.roomContainer.children.length > 0) {
      const child = rt.roomContainer.children[0];
      rt.roomContainer.remove(child);
      disposeObject3D(child);
    }

    if (activeRoom.menuBackdropUrl) {
      // Fixed FC 27-style menu stage: transparent floor shadow catcher + textured living .glb character only
      const shadowFloor = new THREE.Mesh(
        new THREE.PlaneGeometry(12, 12),
        new THREE.ShadowMaterial({ opacity: 0.45 }),
      );
      shadowFloor.rotation.x = -Math.PI / 2;
      shadowFloor.receiveShadow = !rt.isSoftwareGl;
      rt.roomContainer.add(shadowFloor);

      const mountMenuActor = (slotIdx: number, slot: (typeof activeRoom.slots)[number], gltf: GLTF) => {
        if (rt.loadEpoch !== epoch) return;
        const anchor = new THREE.Group();
        anchor.name = `menu-actor-${slot.slotId}`;
        const startX = slot.position[0] + 1.85;
        anchor.position.set(startX, slot.position[1], slot.position[2]);
        anchor.rotation.y = slot.rotationY ?? 0;
        addContactShadow(anchor, 0.48);

        const charScene = SkeletonUtils.clone(gltf.scene);
        charScene.traverse((obj) => {
          const mesh = obj as THREE.Mesh;
          if (!mesh.isMesh) return;
          mesh.castShadow = !rt.isSoftwareGl;
          mesh.receiveShadow = !rt.isSoftwareGl;
          const skinned = obj as THREE.SkinnedMesh;
          if (skinned.isSkinnedMesh) {
            skinned.skeleton?.update();
          }
        });

        charScene.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(charScene);
        if (!box.isEmpty()) {
          const height = box.max.y - box.min.y;
          const targetH = 1.68;
          const scaleRatio = height > 2.0 || height < 1.2 ? targetH / Math.max(0.2, height) : 1.0;
          charScene.scale.setScalar((slot.scale ?? 1.0) * scaleRatio);
          charScene.updateMatrixWorld(true);
          const groundedBox = new THREE.Box3().setFromObject(charScene);
          const cx = 0.5 * (groundedBox.min.x + groundedBox.max.x);
          const cz = 0.5 * (groundedBox.min.z + groundedBox.max.z);
          charScene.position.set(-cx, -groundedBox.min.y, -cz);
        }

        anchor.add(charScene);
        rt.roomContainer.add(anchor);

        let mixer: THREE.AnimationMixer | undefined;
        if (gltf.animations && gltf.animations.length > 0) {
          mixer = new THREE.AnimationMixer(charScene);
          const clip =
            gltf.animations.find((c) => /idle|stand|agree/i.test(c.name)) ?? gltf.animations[0];
          const action = mixer.clipAction(clip);
          action.play();
        }
        const bones = extractRigBones(charScene);
        rt.livingActors.set(slot.slotId, {
          target: anchor,
          kind: 'human',
          pose: 'standing',
          isAgilityArena: false,
          basePos: new THREE.Vector3(...slot.position),
          baseRotY: slot.rotationY ?? 0,
          baseScale: 1,
          phase: slotIdx * 1.37,
          mixer,
          ...bones,
          headBaseRotY: bones.headBone?.rotation.y,
          headBaseRotX: bones.headBone?.rotation.x,
          headBaseQuat: bones.headBone?.quaternion.clone(),
          leftArmBaseQuat: bones.leftArmBone?.quaternion.clone(),
          rightArmBaseQuat: bones.rightArmBone?.quaternion.clone(),
          leftLegBaseQuat: bones.leftLegBone?.quaternion.clone(),
          rightLegBaseQuat: bones.rightLegBone?.quaternion.clone(),
          entranceStartX: startX,
          entranceDuration: 1.85,
          entranceElapsed: 0,
        });
        setGlbStatus('loaded');
        rt.renderer.render(rt.scene, rt.camera);
      };

      activeRoom.slots.forEach((slot, idx) => {
        if (rt.gltfCache.has(slot.glbUrl)) {
          const cached = rt.gltfCache.get(slot.glbUrl);
          if (cached) mountMenuActor(idx, slot, cached);
          return;
        }
        setGlbStatus('loading');
        rt.gltfLoader.load(
          slot.glbUrl,
          (gltf) => {
            rt.gltfCache.set(slot.glbUrl, gltf);
            mountMenuActor(idx, slot, gltf);
          },
          undefined,
          () => {
            rt.gltfCache.set(slot.glbUrl, null);
            setGlbStatus('loaded');
          },
        );
      });
      return;
    }

    const mountCompleteRoomGlb = (gltf: GLTF) => {
      if (rt.loadEpoch !== epoch) return;
      for (const actor of rt.livingActors.values()) {
        actor.mixer?.stopAllAction();
      }
      rt.livingActors.clear();
      rt.animatedProps = [];
      while (rt.roomContainer.children.length > 0) {
        const child = rt.roomContainer.children[0];
        rt.roomContainer.remove(child);
        disposeObject3D(child);
      }

      const cloned = SkeletonUtils.clone(gltf.scene);
      let actorIdx = 0;
      cloned.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.isMesh) {
          mesh.castShadow = !rt.isSoftwareGl;
          mesh.receiveShadow = !rt.isSoftwareGl;
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          for (const mat of mats) {
            if (mat && 'emissiveIntensity' in mat) {
              const std = mat as THREE.MeshStandardMaterial;
              if (std.emissiveIntensity > 0.85) std.emissiveIntensity = 0.85;
              if (std.envMapIntensity > 0.65) std.envMapIntensity = 0.65;
            }
          }
        }
        if (/^(MedicalDoctor|MedicalPatient|MedicalSpecialist|MedicalPharmacist|GameriaArenaPlayerL|GameriaLoungePlayer|GameriaBoothStreamer)$/i.test(obj.name)) {
          const isSeated = /Doctor|Patient|Player|Streamer/i.test(obj.name);
          rt.livingActors.set(obj.name, {
            target: obj,
            kind: 'human',
            pose: isSeated ? 'seated' : 'standing',
            isAgilityArena: false,
            basePos: obj.position.clone(),
            baseRotY: obj.rotation.y,
            baseScale: obj.scale.x || 1,
            phase: actorIdx++ * 1.45,
          });
        }
      });
      rt.roomContainer.add(cloned);

      // Compute exact floorTop & support seat bounds from the loaded Blender room
      cloned.updateMatrixWorld(true);
      let floorTop = 0;
      const seatMeshes: Array<{ center: THREE.Vector3; topY: number }> = [];
      cloned.traverse((obj) => {
        const m = obj as THREE.Mesh;
        if (!m.isMesh) return;
        if (/floor$/i.test(m.name) || /_floor$/i.test(m.name)) {
          const fBox = new THREE.Box3().setFromObject(m);
          if (!fBox.isEmpty() && fBox.max.y > -0.2 && fBox.max.y < 0.25) {
            floorTop = Math.max(floorTop, fBox.max.y);
          }
        } else if (/sofacushion|chair/i.test(m.name)) {
          const sBox = new THREE.Box3().setFromObject(m);
          if (!sBox.isEmpty()) {
            const center = new THREE.Vector3();
            sBox.getCenter(center);
            seatMeshes.push({ center, topY: sBox.max.y });
          }
        }
      });

      // Load living clothed characters & interactive slot props into the Blender-built room shell
      const mountRoomSlot = (slotIdx: number, slot: (typeof activeRoom.slots)[number], slotGltf: GLTF) => {
        if (rt.loadEpoch !== epoch) return;
        const anchor = new THREE.Group();
        anchor.name = `room-slot-${slot.slotId}`;

        let supportY = slot.position[1];
        if (slot.pose === 'seated') {
          let bestSeatY: number | null = null;
          let bestDist = 0.85;
          for (const seat of seatMeshes) {
            const dist = Math.hypot(seat.center.x - slot.position[0], seat.center.z - slot.position[2]);
            if (dist < bestDist) {
              bestDist = dist;
              bestSeatY = seat.topY;
            }
          }
          if (bestSeatY !== null) {
            supportY = bestSeatY;
          }
        } else if (slot.position[1] === 0) {
          supportY = floorTop;
        }

        anchor.position.set(slot.position[0], supportY, slot.position[2]);
        anchor.rotation.y = slot.rotationY ?? 0;

        if (slot.position[1] === 0 || slot.pose !== undefined) {
          addContactShadow(anchor, /sofa|scanner/i.test(slot.slotId) ? 0.95 : 0.45);
        }

        const charScene = SkeletonUtils.clone(slotGltf.scene);
        charScene.traverse((obj) => {
          const mesh = obj as THREE.Mesh;
          if (!mesh.isMesh) return;
          mesh.castShadow = !rt.isSoftwareGl;
          mesh.receiveShadow = !rt.isSoftwareGl;
        });

        // Auto-normalize & ground any character rig using Box3 so feet/seat snap cleanly
        charScene.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(charScene);
        if (!box.isEmpty()) {
          const height = box.max.y - box.min.y;
          const targetH = slot.pose === 'seated' ? 1.28 : 1.70;
          const scaleRatio = height > 2.1 || height < 0.85 ? targetH / Math.max(0.2, height) : 1.0;
          const finalScale = (slot.scale ?? 1.0) * scaleRatio;
          charScene.scale.setScalar(finalScale);
          charScene.updateMatrixWorld(true);
          const groundedBox = new THREE.Box3().setFromObject(charScene);
          if (slot.pose === 'seated') {
            if (groundedBox.min.y < -0.02) {
              charScene.position.y -= groundedBox.min.y * 0.35;
            }
          } else if (Math.abs(groundedBox.min.y) > 0.01) {
            charScene.position.y -= groundedBox.min.y;
          }
        }

        anchor.add(charScene);
        rt.roomContainer.add(anchor);

        const isPet = slot.fallbackKind === 'pet-companion' || /pet_dog/i.test(slot.slotId);
        const isHuman =
          slot.pose !== undefined ||
          slot.fallbackKind === 'human-standing' ||
          slot.fallbackKind === 'human-seated';

        if (isPet || isHuman) {
          let mixer: THREE.AnimationMixer | undefined;
          if (slotGltf.animations && slotGltf.animations.length > 0) {
            mixer = new THREE.AnimationMixer(charScene);
            const requested = slot.animationClip?.toLowerCase();
            const preferred =
              (requested
                ? slotGltf.animations.find((clip) => clip.name.toLowerCase() === requested)
                : undefined) ??
              slotGltf.animations.find((clip) => /idle|wave|stand|agree|sitting|dance/i.test(clip.name)) ??
              slotGltf.animations[0];
            const action = mixer.clipAction(preferred);
            action.time = ((actorIdx + slotIdx) * 0.7) % Math.max(0.5, preferred.duration);
            action.play();
          }

          const { headBone, spineBone } = extractRigBones(charScene);
          rt.livingActors.set(slot.slotId, {
            target: anchor,
            kind: isPet ? 'pet' : 'human',
            pose: slot.pose ?? 'standing',
            isAgilityArena: false,
            basePos: new THREE.Vector3(slot.position[0], supportY, slot.position[2]),
            baseRotY: slot.rotationY ?? 0,
            baseScale: 1,
            phase: (actorIdx + slotIdx) * 1.37,
            mixer,
            headBone,
            spineBone,
            headBaseRotY: headBone?.rotation.y,
            headBaseRotX: headBone?.rotation.x,
          });
        }
      };

      activeRoom.slots.forEach((slot, slotIdx) => {
        if (rt.gltfCache.has(slot.glbUrl)) {
          const cached = rt.gltfCache.get(slot.glbUrl);
          if (cached) mountRoomSlot(slotIdx, slot, cached);
          return;
        }
        rt.gltfLoader.load(
          slot.glbUrl,
          (slotGltf) => {
            rt.gltfCache.set(slot.glbUrl, slotGltf);
            mountRoomSlot(slotIdx, slot, slotGltf);
          },
          undefined,
          () => {
            rt.gltfCache.set(slot.glbUrl, null);
          },
        );
      });

      setGlbStatus('loaded');
      if (rt.composer) {
        rt.composer.render();
      } else {
        rt.renderer.render(rt.scene, rt.camera);
      }
    };

    if (activeRoom.roomGlbUrl) {
      const cachedRoom = rt.gltfCache.get(activeRoom.roomGlbUrl);
      if (cachedRoom) {
        mountCompleteRoomGlb(cachedRoom);
        return;
      }
      const fallbackBuilt = buildRoomArchitecture(activeRoom, rt.maxAnisotropy);
      rt.roomContainer.add(fallbackBuilt.root);
      rt.animatedProps = fallbackBuilt.animatedObjects;
      setGlbStatus('loading');
      rt.renderer.render(rt.scene, rt.camera);

      rt.gltfLoader.load(
        activeRoom.roomGlbUrl,
        (gltf) => {
          rt.gltfCache.set(activeRoom.roomGlbUrl!, gltf);
          mountCompleteRoomGlb(gltf);
        },
        undefined,
        () => {
          rt.gltfCache.set(activeRoom.roomGlbUrl!, null);
          setGlbStatus('loaded');
        },
      );
      return;
    }

    const built = buildRoomArchitecture(activeRoom, rt.maxAnisotropy);
    rt.roomContainer.add(built.root);
    rt.animatedProps = built.animatedObjects;
    setGlbStatus('loaded');

    // Register initial fallback living actors so even before GLBs arrive, motion is active
    activeRoom.slots.forEach((slot, idx) => {
      const isPet = slot.fallbackKind === 'pet-companion' || /pet_dog/i.test(slot.slotId);
      const isHuman =
        slot.pose !== undefined ||
        slot.fallbackKind === 'human-standing' ||
        slot.fallbackKind === 'human-seated';
      if (!isPet && !isHuman) return;
      const anchor = built.slotAnchors.get(slot.slotId);
      if (!anchor) return;
      rt.livingActors.set(slot.slotId, {
        target: anchor,
        kind: isPet ? 'pet' : 'human',
        pose: slot.pose ?? 'standing',
        isAgilityArena: activeRoom.id === 'agility-arena',
        basePos: new THREE.Vector3(...slot.position),
        baseRotY: slot.rotationY ?? 0,
        baseScale: slot.scale ?? 1,
        phase: idx * 1.37,
      });
    });

    rt.renderer.render(rt.scene, rt.camera);

    const mountSlotGlb = (slotId: string, gltf: GLTF) => {
      if (rt.loadEpoch !== epoch) return;
      const anchor = built.slotAnchors.get(slotId);
      if (!anchor) return;
      while (anchor.children.length > 0) {
        const old = anchor.children[0];
        anchor.remove(old);
        disposeObject3D(old);
      }

      const slotMeta = activeRoom.slots.find((s) => s.slotId === slotId);
      if (slotMeta && (slotMeta.position[1] === 0 || slotMeta.pose !== undefined)) {
        addContactShadow(anchor, /sofa|scanner/i.test(slotId) ? 0.95 : 0.42);
      }

      const cloned = SkeletonUtils.clone(gltf.scene);
      cloned.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (!mesh.isMesh) return;
        mesh.castShadow = !rt.isSoftwareGl;
        mesh.receiveShadow = !rt.isSoftwareGl;
      });
      anchor.add(cloned);

      const existingActor = rt.livingActors.get(slotId);
      if (existingActor && gltf.animations && gltf.animations.length > 0) {
        const mixer = new THREE.AnimationMixer(cloned);
        const requested = slotMeta?.animationClip?.toLowerCase();
        const preferred =
          (requested
            ? gltf.animations.find((clip) => clip.name.toLowerCase() === requested)
            : undefined) ??
          gltf.animations.find((clip) => /idle|wave|stand|agree|sitting|dance/i.test(clip.name)) ??
          gltf.animations[0];
        const action = mixer.clipAction(preferred);
        action.time = (existingActor.phase * 0.7) % Math.max(0.5, preferred.duration);
        action.play();
        existingActor.mixer = mixer;
      }

      rt.renderer.render(rt.scene, rt.camera);
    };

    for (const slot of activeRoom.slots) {
      if (rt.gltfCache.has(slot.glbUrl)) {
        const cached = rt.gltfCache.get(slot.glbUrl);
        if (cached) mountSlotGlb(slot.slotId, cached);
        continue;
      }

      rt.gltfLoader.load(
        slot.glbUrl,
        (gltf) => {
          rt.gltfCache.set(slot.glbUrl, gltf);
          mountSlotGlb(slot.slotId, gltf);
        },
        undefined,
        () => {
          rt.gltfCache.set(slot.glbUrl, null);
        },
      );
    }
  }, [domain.id, activeRoom.id, hologramTriggerNonce]);

  return (
    <div
      ref={containerRef}
      className="relative h-full w-full overflow-hidden bg-[#0c1117] select-none"
      data-canvas-ready={isReady ? 'true' : 'false'}
      data-domain-id={domain.id}
      data-room-id={activeRoom.id}
      data-environment-archetype={domain.environmentArchetype}
      data-camera-focus={cameraFocus}
      data-hologram-progress={String(holoProgressPct)}
      data-glb-status={glbStatus}
    >
      {activeRoom.menuBackdropUrl && (
        <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden bg-[#060911]">
          <img
            src={activeRoom.menuBackdropUrl}
            alt={`${activeRoom.label} backdrop`}
            onLoad={() => setBackdropLoaded(true)}
            onError={() => setBackdropLoaded(true)}
            className="h-full w-full object-cover object-center opacity-95"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 65% 45%, rgba(56,189,248,0.08) 0%, rgba(10,14,26,0.42) 55%, rgba(6,9,17,0.88) 100%)',
            }}
          />
        </div>
      )}
      <div ref={canvasHostRef} className="relative z-10 h-full w-full" />

      {contextLost && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#0c1117]/90">
          <p className="rounded-xl border border-white/15 bg-[#121418] px-4 py-2 text-xs text-slate-200">
            Restoring 3D scene…
          </p>
        </div>
      )}
    </div>
  );
};

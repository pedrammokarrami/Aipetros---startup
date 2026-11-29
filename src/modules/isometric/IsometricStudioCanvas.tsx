import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import {
  advanceHologramProgress,
  getConsumerCameraPose,
  type CameraFocus,
  type ConsumerDomainConfig,
} from './startupPresets';
import {
  buildDomainEnvironment,
  buildProceduralFallbackAvatar,
  createHologramMaterial,
  disposeObject3D,
  type BuiltDomainEnvironment,
  type HologramMaterialHandle,
} from './domainEnvironments';

interface IsometricStudioCanvasProps {
  domain: ConsumerDomainConfig;
  cameraFocus: CameraFocus;
  isListening: boolean;
  hologramTriggerNonce: number;
  onCanvasReady?: () => void;
}

interface EngineRuntime {
  scene: THREE.Scene;
  renderer: THREE.WebGLRenderer;
  camera: THREE.PerspectiveCamera;
  controls: OrbitControls;
  environmentContainer: THREE.Group;
  currentEnv: BuiltDomainEnvironment | null;
  loadedDomainId: string | null;
  maxAnisotropy: number;
  isSoftwareGl: boolean;
  keyLight: THREE.DirectionalLight;
  rimLight: THREE.DirectionalLight;
  hemiLight: THREE.HemisphereLight;
  gltfLoader: GLTFLoader;
  gltfCache: Map<string, GLTF>;
  activeHologramMaterials: HologramMaterialHandle[];
  activeMixer: THREE.AnimationMixer | null;
  activeHoloScale: number;
  targetBgColor: THREE.Color;
  targetKeyColor: THREE.Color;
  targetRimColor: THREE.Color;
  targetHoloColor: THREE.Color;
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
  holoTime: number;
  loadEpoch: number;
}

function detectSoftwareWebGL(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  const debugExt = gl.getExtension('WEBGL_debug_renderer_info');
  if (!debugExt) return false;
  const rendererName = String(gl.getParameter(debugExt.UNMASKED_RENDERER_WEBGL) ?? '');
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererName);
}

/**
 * Computes responsive vertical FOV & safe-viewport vertical offset so the 3D room architecture
 * sits strictly inside the open band between the top instruction card and bottom prompt chips.
 */
function applySafeViewportCameraFraming(
  camera: THREE.PerspectiveCamera,
  width: number,
  height: number,
  baseZoom: number,
): number {
  const aspect = width / Math.max(1, height);
  const isCompactPortrait = width < 640 || aspect < 0.82;

  // Responsive FOV: preserve wide architectural framing on portrait mobile without clipping walls
  let fov = 38;
  let responsiveZoomScale = 1.0;
  if (aspect < 1.25) {
    const targetHalfHFov = THREE.MathUtils.degToRad(isCompactPortrait ? 27.5 : 29.5);
    const vFovRad = 2 * Math.atan(Math.tan(targetHalfHFov) / Math.max(0.42, aspect));
    fov = THREE.MathUtils.clamp(THREE.MathUtils.radToDeg(vFovRad), 38, 64);
    responsiveZoomScale = isCompactPortrait ? 0.8 : 0.92;
  }

  camera.fov = fov;
  camera.aspect = aspect;

  // Reserve exact vertical safe zones for Top Domain Bar + Greeting Card and Bottom Voice/Prompt Dock
  const topSafePx = isCompactPortrait ? 176 : 150;
  const bottomSafePx = isCompactPortrait ? 222 : 208;
  // Positive y-offset in setViewOffset shifts the rendered architectural focal center UPWARD
  // into the geometric center of [topSafePx, height - bottomSafePx]
  const safeShiftY = (bottomSafePx - topSafePx) * 0.72;
  camera.setViewOffset(width, height, 0, safeShiftY, width, height);

  const effectiveZoom = baseZoom * responsiveZoomScale;
  camera.zoom = effectiveZoom;
  camera.updateProjectionMatrix();
  return effectiveZoom;
}

function normalizeAndApplyHologram(
  sourceRoot: THREE.Object3D,
  targetHeight: number,
  colorHex: string,
  coreHex: string,
  anchorWorldY: number,
): { wrapper: THREE.Group; materials: HologramMaterialHandle[] } {
  const wrapper = new THREE.Group();
  wrapper.add(sourceRoot);

  sourceRoot.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(sourceRoot);
  const size = new THREE.Vector3();
  box.getSize(size);

  const safeHeight = Math.max(0.05, size.y);
  const scale = targetHeight / safeHeight;
  sourceRoot.scale.multiplyScalar(scale);

  sourceRoot.updateMatrixWorld(true);
  const scaledBox = new THREE.Box3().setFromObject(sourceRoot);
  const scaledCenter = new THREE.Vector3();
  scaledBox.getCenter(scaledCenter);
  sourceRoot.position.x -= scaledCenter.x;
  sourceRoot.position.z -= scaledCenter.z;
  sourceRoot.position.y -= scaledBox.min.y;

  const minY = anchorWorldY;
  const maxY = anchorWorldY + targetHeight;
  const holoMat = createHologramMaterial(colorHex, coreHex, minY, maxY);

  sourceRoot.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.material = holoMat;
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      mesh.frustumCulled = false;
    }
  });

  return { wrapper, materials: [holoMat] };
}

export const IsometricStudioCanvas: React.FC<IsometricStudioCanvasProps> = ({
  domain,
  cameraFocus,
  isListening,
  hologramTriggerNonce,
  onCanvasReady,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const runtimeRef = useRef<EngineRuntime | null>(null);
  const initialDomainRef = useRef(domain);
  const initialFocusRef = useRef(cameraFocus);

  const [isReady, setIsReady] = useState(false);
  const [glbStatus, setGlbStatus] = useState<'procedural' | 'loading' | 'loaded'>('procedural');
  const [holoProgressPct, setHoloProgressPct] = useState(0);
  const [contextLost, setContextLost] = useState(false);

  // 1. Mount single reusable WebGLRenderer, PerspectiveCamera, Controls & Architectural Lighting ONCE
  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) return;

    const firstDomain = initialDomainRef.current;
    const firstFocus = initialFocusRef.current;
    const width = Math.max(320, host.clientWidth || window.innerWidth);
    const height = Math.max(320, host.clientHeight || window.innerHeight);

    const probeCanvas = document.createElement('canvas');
    const probeGl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    const isSoftwareGl = probeGl ? detectSoftwareWebGL(probeGl) : false;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: false,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.touchAction = 'none';

    host.innerHTML = '';
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const bgColor = new THREE.Color(firstDomain.theme.bgHex);
    scene.background = bgColor.clone();
    // Atmospheric depth falloff blends horizon ground smoothly into soft background depth
    scene.fog = new THREE.FogExp2(firstDomain.theme.bgHex, 0.024);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    // Keep RoomEnvironment subtle so reflective dark glass floors remain deeply obsidian instead of washed gray
    scene.environmentIntensity = 0.34;
    pmrem.dispose();

    const startPose = getConsumerCameraPose(firstFocus);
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
    controls.minDistance = 6.2;
    controls.maxDistance = 18.5;
    controls.minPolarAngle = 0.62;
    controls.maxPolarAngle = Math.PI / 2.08;
    controls.minAzimuthAngle = -0.35;
    controls.maxAzimuthAngle = 1.15;
    controls.enablePan = false;
    controls.update();

    // Moody 3-point UE5 architectural visualization lighting rig
    const hemiLight = new THREE.HemisphereLight('#c4d8f5', '#1b181d', 0.52);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(firstDomain.theme.keyLightHex, 1.32);
    keyLight.position.set(10, 16, 12);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 2;
      keyLight.shadow.camera.far = 42;
      const d = 11;
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
      keyLight.shadow.bias = -0.0006;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(firstDomain.theme.rimLightHex, 0.72);
    rimLight.position.set(-12, 9, -9);
    scene.add(rimLight);

    const environmentContainer = new THREE.Group();
    environmentContainer.name = 'bespoke-domain-environment';
    scene.add(environmentContainer);

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();

    const runtime: EngineRuntime = {
      scene,
      renderer,
      camera,
      controls,
      environmentContainer,
      currentEnv: null,
      loadedDomainId: null,
      maxAnisotropy,
      isSoftwareGl,
      keyLight,
      rimLight,
      hemiLight,
      gltfLoader: new GLTFLoader(),
      gltfCache: new Map<string, GLTF>(),
      activeHologramMaterials: [],
      activeMixer: null,
      activeHoloScale: 1.82,
      targetBgColor: bgColor.clone(),
      targetKeyColor: new THREE.Color(firstDomain.theme.keyLightHex),
      targetRimColor: new THREE.Color(firstDomain.theme.rimLightHex),
      targetHoloColor: new THREE.Color(firstDomain.theme.holoColorHex),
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
      holoTime: 0,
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
      renderer.render(scene, camera);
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

      runtime.holoTime += rawDt;
      runtime.simTime += rawDt;

      // Smooth atmospheric & lighting transitions across environments
      const lerpAlpha = 1 - Math.exp(-rawDt * 5.2);
      if (scene.background instanceof THREE.Color) {
        scene.background.lerp(runtime.targetBgColor, lerpAlpha);
        if (scene.fog instanceof THREE.FogExp2) {
          scene.fog.color.copy(scene.background);
        }
      }
      runtime.keyLight.color.lerp(runtime.targetKeyColor, lerpAlpha);
      runtime.rimLight.color.lerp(runtime.targetRimColor, lerpAlpha);

      // Advance bottom-to-top GLB hologram materialization sweep in real wall-clock time across both GPU & software WebGL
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

      const env = runtime.currentEnv;
      if (env) {
        const holoRig = env.hologramRig;
        holoRig.pedestalLight.color.lerp(runtime.targetHoloColor, lerpAlpha);
        holoRig.pedestalLight.intensity = runtime.isListening
          ? 4.6 + Math.sin(runtime.holoTime * 7.5) * 0.9
          : 3.4;
        holoRig.emitterDiscMat.color.lerp(runtime.targetHoloColor, lerpAlpha);
        holoRig.emitterDiscMat.emissive.lerp(runtime.targetHoloColor, lerpAlpha);

        holoRig.beamMaterial.uniforms.uTime.value = runtime.holoTime;
        holoRig.beamMaterial.uniforms.uMaterialize.value = runtime.hologramProgress;
        holoRig.beamMaterial.uniforms.uColor.value.lerp(runtime.targetHoloColor, lerpAlpha);

        const sweepSpan = runtime.activeHoloScale;
        const waveY = 0.08 + runtime.hologramProgress * sweepSpan;
        holoRig.ringScan.position.y =
          runtime.hologramProgress < 0.99
            ? waveY
            : 0.1 + ((runtime.holoTime * (runtime.isListening ? 0.95 : 0.48)) % sweepSpan);
        const scanMat = holoRig.ringScan.material as THREE.MeshBasicMaterial;
        scanMat.color.lerp(runtime.targetHoloColor, lerpAlpha);
        scanMat.opacity = runtime.hologramProgress < 0.99 || runtime.isListening ? 0.85 : 0.3;
        (holoRig.ringBottom.material as THREE.MeshBasicMaterial).color.lerp(
          runtime.targetHoloColor,
          lerpAlpha,
        );

        // Gentle hologram rotation & GLB skeletal clip update
        holoRig.anchor.rotation.y += rawDt * (runtime.isListening ? 0.52 : 0.22);
        for (const mat of runtime.activeHologramMaterials) {
          const u = mat.userData.holoUniforms;
          if (u) {
            u.uTime.value = runtime.holoTime;
            u.uMaterialize.value = runtime.hologramProgress;
          }
        }
        if (runtime.activeMixer) {
          runtime.activeMixer.update(rawDt * 0.72);
        }

        // Subtle lifelike architectural motion for avatars, boutique pets, flight arcs & turntables
        for (const actor of env.actors) {
          const t = runtime.simTime * (actor.speed ?? 1.0) + actor.phase;
          if (actor.kind === 'human') {
            if (actor.head) {
              actor.head.rotation.y = Math.sin(t * 0.95) * 0.18;
            }
            if (actor.leftArm) {
              actor.leftArm.rotation.x = Math.sin(t * 1.6) * 0.06 - 0.12;
            }
            if (actor.rightArm) {
              actor.rightArm.rotation.x = Math.cos(t * 1.6) * 0.06 - 0.12;
            }
          } else if (actor.kind === 'pet') {
            const radius = actor.orbitRadius ?? 0.6;
            const angle = t * 0.75;
            const nx = actor.basePos.x + Math.cos(angle) * radius;
            const nz = actor.basePos.z + Math.sin(angle * 1.25) * radius * 0.75;
            const dx = -Math.sin(angle) * radius;
            const dz = Math.cos(angle * 1.25) * radius * 0.75 * 1.25;
            actor.root.position.set(
              nx,
              actor.basePos.y + Math.abs(Math.sin(t * 4.2)) * 0.055,
              nz,
            );
            actor.root.rotation.y = Math.atan2(dx, dz);
            if (actor.head) {
              actor.head.rotation.z = Math.sin(t * 2.6) * 0.1;
              actor.head.rotation.y = Math.sin(t * 1.6) * 0.2;
            }
            if (actor.tail) {
              actor.tail.rotation.y = Math.sin(t * 10.5) * 0.42;
            }
          } else if (actor.kind === 'spin') {
            actor.root.rotation.y += rawDt * (actor.speed ?? 0.45);
          } else if (actor.kind === 'bob') {
            actor.root.position.y = actor.basePos.y + Math.sin(t * 2.0) * 0.06;
          }
        }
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
      renderer.render(scene, camera);
      afterDraw(tick);
    };

    renderer.render(scene, camera);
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
      runtime.activeMixer?.stopAllAction();
      runtime.activeHologramMaterials.forEach((m) => m.dispose());
      disposeObject3D(environmentContainer);
      envTarget.dispose();
      renderer.dispose();
      runtimeRef.current = null;
    };
  }, []);

  // 2. Sync voice listening highlight cleanly without rebuilding
  useEffect(() => {
    if (runtimeRef.current) {
      runtimeRef.current.isListening = isListening;
    }
  }, [isListening]);

  // 3. Smooth camera transition between Assistant focus and Overview
  useEffect(() => {
    const rt = runtimeRef.current;
    if (!rt) return;
    const pose = getConsumerCameraPose(cameraFocus);
    rt.targetCameraPos.set(...pose.position);
    rt.targetLookAt.set(...pose.target);
    rt.basePoseZoom = pose.zoom;
    const aspect = rt.viewportWidth / Math.max(1, rt.viewportHeight);
    const isCompactPortrait = rt.viewportWidth < 640 || aspect < 0.82;
    const scale = aspect < 1.25 ? (isCompactPortrait ? 0.8 : 0.92) : 1.0;
    rt.effectiveTargetZoom = pose.zoom * scale;
    rt.isCameraTransitioning = true;
  }, [cameraFocus]);

  // 4. Swap complete bespoke 3D environment on domain change, or replay bottom-to-top
  // GLB hologram materialization on voice/search trigger without tearing down the renderer!
  useEffect(() => {
    const rt = runtimeRef.current;
    if (!rt) return;

    const isDomainChange = rt.loadedDomainId !== domain.id || !rt.currentEnv;

    if (!isDomainChange && rt.currentEnv) {
      rt.hologramProgress = 0.04;
      setHoloProgressPct(4);
      return;
    }

    rt.loadedDomainId = domain.id;
    rt.targetBgColor.set(domain.theme.bgHex);
    rt.targetKeyColor.set(domain.theme.keyLightHex);
    rt.targetRimColor.set(domain.theme.rimLightHex);
    rt.targetHoloColor.set(domain.theme.holoColorHex);

    rt.activeMixer?.stopAllAction();
    rt.activeMixer = null;
    rt.activeHologramMaterials.forEach((m) => m.dispose());
    rt.activeHologramMaterials = [];

    while (rt.environmentContainer.children.length > 0) {
      const oldChild = rt.environmentContainer.children[0];
      rt.environmentContainer.remove(oldChild);
      disposeObject3D(oldChild);
    }

    const builtEnv = buildDomainEnvironment(domain, rt.maxAnisotropy, rt.isSoftwareGl);
    rt.environmentContainer.add(builtEnv.root);
    rt.currentEnv = builtEnv;

    const targetHoloHeight = builtEnv.hologramRig.holoHeight;
    rt.activeHoloScale = targetHoloHeight;

    // Trigger rising bottom-to-top GLB hologram materialization inside the new environment
    rt.loadEpoch += 1;
    const epoch = rt.loadEpoch;
    rt.hologramProgress = 0.04;
    setHoloProgressPct(4);

    const anchor = builtEnv.hologramRig.anchor;
    const anchorWorldY = builtEnv.hologramRig.baseWorldY;

    const clearAnchor = () => {
      rt.activeMixer?.stopAllAction();
      rt.activeMixer = null;
      rt.activeHologramMaterials.forEach((m) => m.dispose());
      rt.activeHologramMaterials = [];
      while (anchor.children.length > 0) {
        const c = anchor.children[0];
        anchor.remove(c);
        disposeObject3D(c);
      }
    };

    const mountGltfHologram = (gltf: GLTF) => {
      if (rt.loadEpoch !== epoch) return;
      clearAnchor();
      const cloned = SkeletonUtils.clone(gltf.scene);
      const { wrapper, materials } = normalizeAndApplyHologram(
        cloned,
        targetHoloHeight,
        domain.theme.holoColorHex,
        domain.theme.holoCoreHex,
        anchorWorldY,
      );
      anchor.add(wrapper);
      rt.activeHologramMaterials = materials;

      if (gltf.animations && gltf.animations.length > 0) {
        const mixer = new THREE.AnimationMixer(cloned);
        const preferred =
          gltf.animations.find((clip) => /idle|wave|stand/i.test(clip.name)) ??
          gltf.animations[0];
        mixer.clipAction(preferred).play();
        rt.activeMixer = mixer;
      }
      setGlbStatus('loaded');
    };

    const cached = rt.gltfCache.get(domain.theme.glbUrl);
    if (cached) {
      mountGltfHologram(cached);
      rt.renderer.render(rt.scene, rt.camera);
      return;
    }

    clearAnchor();
    const fallbackMat = createHologramMaterial(
      domain.theme.holoColorHex,
      domain.theme.holoCoreHex,
      anchorWorldY,
      anchorWorldY + targetHoloHeight,
    );
    const fallbackAvatar = buildProceduralFallbackAvatar(fallbackMat);
    anchor.add(fallbackAvatar);
    rt.activeHologramMaterials = [fallbackMat];
    setGlbStatus('loading');
    rt.renderer.render(rt.scene, rt.camera);

    rt.gltfLoader.load(
      domain.theme.glbUrl,
      (gltf) => {
        rt.gltfCache.set(domain.theme.glbUrl, gltf);
        mountGltfHologram(gltf);
      },
      undefined,
      () => {
        if (rt.loadEpoch === epoch) {
          setGlbStatus('procedural');
        }
      },
    );
  }, [domain.id, hologramTriggerNonce]);

  return (
    <div
      ref={containerRef}
      className="relative h-full w-full overflow-hidden bg-[#0c1117] select-none"
      data-canvas-ready={isReady ? 'true' : 'false'}
      data-domain-id={domain.id}
      data-environment-archetype={domain.environmentArchetype}
      data-camera-focus={cameraFocus}
      data-hologram-progress={String(holoProgressPct)}
      data-glb-status={glbStatus}
    >
      <div ref={canvasHostRef} className="h-full w-full" />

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

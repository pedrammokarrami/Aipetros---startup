import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Gamepad2, Mic, Monitor, Play, Radar, Sparkles, Tv, X } from 'lucide-react';
import type { CameraFocus } from './startupPresets';

export type AigameriaZoneId = 'pro-command' | 'console-lounge' | 'stream-booth';

export interface SceneHotspot {
  id: string;
  label: string;
  subtitle: string;
  prompt: string;
  /** Percentage X coordinate within the scene artwork (0-100) */
  xPct: number;
  /** Percentage Y coordinate within the scene artwork (0-100) */
  yPct: number;
  icon: 'radar' | 'coach' | 'desk' | 'tv' | 'console' | 'monitors' | 'mic';
}

export interface AigameriaZoneScene {
  id: AigameriaZoneId;
  title: string;
  imageUrl: string;
  accentHex: string;
  secondaryHex: string;
  hotspots: SceneHotspot[];
}

export const AIGAMERIA_ZONE_SCENES: AigameriaZoneScene[] = [
  {
    id: 'pro-command',
    title: '1. Command Arena',
    imageUrl: '/scenes/aigameria/command-arena.png',
    accentHex: '#38bdf8',
    secondaryHex: '#8b5cf6',
    hotspots: [
      {
        id: 'arena-tactical-map',
        label: 'Tactical Map',
        subtitle: 'Spoiler-free boss & route intel',
        prompt: 'Give me a spoiler-free hint for a tough boss phase and dodge timing',
        xPct: 61,
        yPct: 37,
        icon: 'radar',
      },
      {
        id: 'arena-coach',
        label: 'Vanguard Coach',
        subtitle: 'Hands-free voice tactics',
        prompt: 'Turn on hands-free voice tips while I play',
        xPct: 74,
        yPct: 48,
        icon: 'coach',
      },
      {
        id: 'arena-command-desk',
        label: 'Command Desk',
        subtitle: 'Launch 30-min squad session',
        prompt: 'Help me pick a fun 30-minute co-op or solo gaming session right now',
        xPct: 42,
        yPct: 62,
        icon: 'desk',
      },
    ],
  },
  {
    id: 'console-lounge',
    title: '2. Console Lounge',
    imageUrl: '/scenes/aigameria/console-lounge.png',
    accentHex: '#a78bfa',
    secondaryHex: '#38bdf8',
    hotspots: [
      {
        id: 'lounge-tv',
        label: '4K Lounge TV',
        subtitle: 'Co-op session & party modes',
        prompt: 'Help me pick a fun 30-minute co-op or solo gaming session right now',
        xPct: 69,
        yPct: 33,
        icon: 'tv',
      },
      {
        id: 'lounge-console-shelf',
        label: 'Console Shelf',
        subtitle: 'PS5 DualSense & Xbox curve',
        prompt: 'Help me set up my DualSense or Xbox controller for smoother aiming and less stick drift',
        xPct: 66,
        yPct: 54,
        icon: 'console',
      },
      {
        id: 'lounge-gaming-desk',
        label: 'Side Rig',
        subtitle: 'Spoiler-free puzzle & boss tips',
        prompt: 'Give me a spoiler-free hint for a tough boss phase and dodge timing',
        xPct: 24,
        yPct: 56,
        icon: 'monitors',
      },
    ],
  },
  {
    id: 'stream-booth',
    title: '3. Stream Booth',
    imageUrl: '/scenes/aigameria/stream-booth.png',
    accentHex: '#22d3ee',
    secondaryHex: '#a78bfa',
    hotspots: [
      {
        id: 'booth-monitors',
        label: 'Studio Monitors',
        subtitle: 'VOD review & boss breakdown',
        prompt: 'Give me a spoiler-free hint for a tough boss phase and dodge timing',
        xPct: 37,
        yPct: 42,
        icon: 'monitors',
      },
      {
        id: 'booth-mic-desk',
        label: 'Mic & Boom Desk',
        subtitle: 'Voice coach & squad callouts',
        prompt: 'Turn on hands-free voice tips while I play',
        xPct: 42,
        yPct: 58,
        icon: 'mic',
      },
      {
        id: 'booth-audio-rack',
        label: 'Stream Deck & Audio',
        subtitle: 'Controller & session presets',
        prompt: 'Help me set up my DualSense or Xbox controller for smoother aiming and less stick drift',
        xPct: 75,
        yPct: 53,
        icon: 'console',
      },
    ],
  },
];

function normalizeZoneId(roomId?: string | null): AigameriaZoneId {
  if (roomId === 'console-lounge' || roomId === 'stream-booth' || roomId === 'pro-command') {
    return roomId;
  }
  return 'pro-command';
}

const HotspotIcon: React.FC<{ icon: SceneHotspot['icon']; className?: string }> = ({
  icon,
  className = 'h-3.5 w-3.5',
}) => {
  switch (icon) {
    case 'radar':
      return <Radar className={className} />;
    case 'coach':
      return <Sparkles className={className} />;
    case 'tv':
      return <Tv className={className} />;
    case 'console':
      return <Gamepad2 className={className} />;
    case 'monitors':
    case 'desk':
      return <Monitor className={className} />;
    case 'mic':
      return <Mic className={className} />;
  }
};

interface AigameriaSceneStageProps {
  roomId?: string;
  cameraFocus: CameraFocus;
  hasOpenResult: boolean;
  onRunPrompt: (query: string) => void;
  onPrefillPrompt: (query: string) => void;
}

export const AigameriaSceneStage: React.FC<AigameriaSceneStageProps> = ({
  roomId,
  cameraFocus,
  hasOpenResult,
  onRunPrompt,
  onPrefillPrompt,
}) => {
  const activeZoneId = normalizeZoneId(roomId);
  const activeScene = useMemo(
    () => AIGAMERIA_ZONE_SCENES.find((s) => s.id === activeZoneId) ?? AIGAMERIA_ZONE_SCENES[0],
    [activeZoneId],
  );

  const [selectedHotspotId, setSelectedHotspotId] = useState<string | null>(null);
  const [loadedUrls, setLoadedUrls] = useState<Record<string, boolean>>({});

  const stageRef = useRef<HTMLDivElement | null>(null);
  const parallaxLayerRef = useRef<HTMLDivElement | null>(null);
  const pointerTargetRef = useRef({ x: 0, y: 0, active: false });
  const pointerCurrentRef = useRef({ x: 0, y: 0 });
  const cameraFocusRef = useRef(cameraFocus);
  cameraFocusRef.current = cameraFocus;

  // Clear open hotspot card when switching zones or opening a result panel
  useEffect(() => {
    setSelectedHotspotId(null);
  }, [activeZoneId, hasOpenResult]);

  // Preload all 3 high-resolution scene images so switching zones has zero flicker
  useEffect(() => {
    AIGAMERIA_ZONE_SCENES.forEach((scene) => {
      const img = new Image();
      img.onload = () => {
        setLoadedUrls((prev) => (prev[scene.imageUrl] ? prev : { ...prev, [scene.imageUrl]: true }));
      };
      img.src = scene.imageUrl;
    });
  }, []);

  // Smooth 2.5D camera parallax + subtle idle ambient breathing loop
  useEffect(() => {
    let rafId = 0;
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = (now - startTime) * 0.001;
      const target = pointerTargetRef.current;
      const curr = pointerCurrentRef.current;

      const lerpFactor = target.active ? 0.085 : 0.045;
      curr.x += (target.x - curr.x) * lerpFactor;
      curr.y += (target.y - curr.y) * lerpFactor;

      const motionScale = prefersReducedMotion ? 0.2 : 1;
      const breathX = Math.sin(elapsed * 0.52) * 5.5 * motionScale;
      const breathY = Math.cos(elapsed * 0.41) * 3.8 * motionScale;
      const breathScale = Math.sin(elapsed * 0.36) * 0.005 * motionScale;

      const baseScale = cameraFocusRef.current === 'overview' ? 1.045 : 1.075;
      const tx = curr.x * -18 * motionScale + breathX;
      const ty = curr.y * -12 * motionScale + breathY;
      const rotY = curr.x * 1.9 * motionScale;
      const rotX = curr.y * -1.4 * motionScale;
      const scale = baseScale + breathScale;

      if (parallaxLayerRef.current) {
        parallaxLayerRef.current.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(
          2,
        )}px, 0) rotateX(${rotX.toFixed(3)}deg) rotateY(${rotY.toFixed(3)}deg) scale(${scale.toFixed(
          4,
        )})`;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const updatePointerFromEvent = (clientX: number, clientY: number) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((clientY - rect.top) / rect.height) * 2 - 1;
    pointerTargetRef.current = {
      x: Math.max(-1, Math.min(1, nx)),
      y: Math.max(-1, Math.min(1, ny)),
      active: true,
    };
  };

  const resetPointer = () => {
    pointerTargetRef.current = { x: 0, y: 0, active: false };
  };

  const activeHotspot = useMemo(
    () => activeScene.hotspots.find((h) => h.id === selectedHotspotId) ?? null,
    [activeScene, selectedHotspotId],
  );

  return (
    <div
      className="relative h-dvh w-screen overflow-hidden bg-[#0c1117] select-none touch-none"
      data-testid="aigameria-25d-stage"
      data-active-zone={activeScene.id}
    >
      {/* Subtle Zone-Matched Ambient Backlight */}
      <div
        className="pointer-events-none absolute inset-0 transition-opacity duration-700"
        style={{
          background: `radial-gradient(ellipse 75% 55% at 50% 48%, ${activeScene.accentHex}1c 0%, ${activeScene.secondaryHex}10 45%, transparent 80%)`,
        }}
      />

      {/* Safe Viewport Area between Top Instruction Card / Zone Switcher and Bottom Prompt Chips */}
      <div
        ref={stageRef}
        onPointerMove={(e) => updatePointerFromEvent(e.clientX, e.clientY)}
        onPointerDown={(e) => {
          updatePointerFromEvent(e.clientX, e.clientY);
          if (e.target === e.currentTarget || (e.target as HTMLElement).dataset.stageBackdrop === 'true') {
            setSelectedHotspotId(null);
          }
        }}
        onPointerLeave={resetPointer}
        onPointerCancel={resetPointer}
        className="absolute inset-x-0 top-[176px] bottom-[184px] overflow-hidden sm:top-[186px] sm:bottom-[188px]"
        style={{ perspective: '1200px' }}
      >
        {/* 2.5D Parallax & Breathing Transform Layer */}
        <div
          ref={parallaxLayerRef}
          className="relative h-full w-full will-change-transform"
          style={{ transformStyle: 'preserve-3d' }}
        >
          {/* All 3 Zone Artworks Mounted & Cross-Faded for Zero-Flicker, Zero-Layout-Shift Switching */}
          {AIGAMERIA_ZONE_SCENES.map((scene) => {
            const isActive = scene.id === activeScene.id;
            const isLoaded = Boolean(loadedUrls[scene.imageUrl]);
            return (
              <div
                key={scene.id}
                data-stage-backdrop="true"
                aria-hidden={!isActive}
                className={`absolute inset-0 transition-all duration-500 ease-out ${
                  isActive
                    ? 'pointer-events-auto opacity-100 scale-100'
                    : 'pointer-events-none opacity-0 scale-[1.015]'
                }`}
              >
                <img
                  src={scene.imageUrl}
                  alt={scene.title}
                  draggable={false}
                  data-stage-backdrop="true"
                  className={`h-full w-full object-cover object-center transition-opacity duration-300 ${
                    isLoaded || isActive ? 'opacity-100' : 'opacity-0'
                  }`}
                />
              </div>
            );
          })}

          {/* Interactive Glass Hotspots Anchored to Focal Points */}
          {!hasOpenResult && (
            <div className="pointer-events-none absolute inset-0 z-10">
              {activeScene.hotspots.map((hotspot) => {
                const isSelected = hotspot.id === selectedHotspotId;
                return (
                  <div
                    key={hotspot.id}
                    className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2"
                    style={{
                      left: `${hotspot.xPct}%`,
                      top: `${hotspot.yPct}%`,
                    }}
                  >
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedHotspotId((prev) => (prev === hotspot.id ? null : hotspot.id));
                      }}
                      aria-expanded={isSelected}
                      aria-label={`${hotspot.label}: ${hotspot.subtitle}`}
                      data-testid={`hotspot-${hotspot.id}`}
                      className={`group relative flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[11px] font-medium backdrop-blur-md transition-all duration-200 sm:px-3 ${
                        isSelected
                          ? 'scale-105 border-white/40 bg-[#0d131d]/90 text-white shadow-[0_8px_24px_rgba(0,0,0,0.55)]'
                          : 'border-white/20 bg-[#0d131d]/65 text-slate-100/95 shadow-[0_6px_18px_rgba(0,0,0,0.4)] hover:scale-105 hover:border-white/35 hover:bg-[#111927]/85'
                      }`}
                      style={
                        isSelected
                          ? { boxShadow: `0 0 0 1px ${activeScene.accentHex}70, 0 10px 26px rgba(0,0,0,0.55)` }
                          : undefined
                      }
                    >
                      <span className="relative flex h-2 w-2 items-center justify-center">
                        <span
                          className="absolute inline-flex h-full w-full animate-ping rounded-full opacity-65"
                          style={{ backgroundColor: activeScene.accentHex }}
                        />
                        <span
                          className="relative inline-flex h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: activeScene.accentHex }}
                        />
                      </span>
                      <HotspotIcon icon={hotspot.icon} className="h-3 w-3 shrink-0 opacity-90" />
                      <span className="whitespace-nowrap tracking-tight">{hotspot.label}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Atmospheric Vignette & Seamless Edge Blending with Dark Glass UI */}
        <div
          className="pointer-events-none absolute inset-0 z-10"
          style={{
            background: `
              linear-gradient(to bottom, #0c1117 0%, rgba(12,17,23,0.48) 8%, transparent 20%, transparent 80%, rgba(12,17,23,0.52) 92%, #0c1117 100%),
              linear-gradient(to right, #0c1117 0%, rgba(12,17,23,0.35) 5%, transparent 14%, transparent 86%, rgba(12,17,23,0.35) 95%, #0c1117 100%),
              radial-gradient(ellipse 92% 88% at 50% 50%, transparent 56%, rgba(12,17,23,0.68) 100%)
            `,
          }}
        />

        {/* Contextual Glass Action Card for Selected Hotspot (Centered Cleanly in Safe Area) */}
        {activeHotspot && !hasOpenResult && (
          <div
            className="pointer-events-auto absolute bottom-3 left-1/2 z-20 w-[min(92vw,390px)] -translate-x-1/2 rounded-2xl border border-white/15 bg-[#0f1520]/90 p-3 shadow-[0_16px_40px_rgba(0,0,0,0.62)] backdrop-blur-xl"
            role="dialog"
            aria-label={activeHotspot.label}
            data-testid="hotspot-action-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl border border-white/12 bg-white/6"
                  style={{ color: activeScene.accentHex }}
                >
                  <HotspotIcon icon={activeHotspot.icon} className="h-3.5 w-3.5" />
                </span>
                <div>
                  <div className="text-[12.5px] font-semibold text-white">
                    {activeHotspot.label}
                  </div>
                  <div className="text-[11px] text-slate-300/85">
                    {activeHotspot.subtitle}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedHotspotId(null)}
                aria-label="Close hotspot actions"
                className="rounded-full p-1 text-slate-400 transition-colors hover:bg-white/10 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <p className="mt-2 rounded-xl border border-white/8 bg-white/[0.03] px-2.5 py-1.5 text-[11.5px] leading-snug text-slate-200">
              “{activeHotspot.prompt}”
            </p>

            <div className="mt-2.5 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  onPrefillPrompt(activeHotspot.prompt);
                  setSelectedHotspotId(null);
                }}
                data-testid="hotspot-prefill-btn"
                className="rounded-full border border-white/15 bg-white/6 px-3 py-1 text-[11px] font-medium text-slate-200 transition-colors hover:bg-white/12 hover:text-white"
              >
                Pre-fill Prompt
              </button>
              <button
                type="button"
                onClick={() => {
                  onRunPrompt(activeHotspot.prompt);
                  setSelectedHotspotId(null);
                }}
                data-testid="hotspot-run-btn"
                className="inline-flex items-center gap-1 rounded-full px-3.5 py-1 text-[11px] font-semibold text-slate-950 transition-transform active:scale-95"
                style={{ backgroundColor: activeScene.accentHex }}
              >
                <Play className="h-3 w-3 fill-current" />
                <span>Run Now</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

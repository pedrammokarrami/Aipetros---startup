import { useCallback, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Bookmark, Check, RotateCcw } from 'lucide-react';
import {
  ORIGIN_COORDS,
  VISOR_CATEGORIES,
  buildEnergyArcPath,
  clampCoordinate,
  computeRouteRibbonMetrics,
  computeTopologyWarp,
  warpGridPoint,
  type TimeWindowHours,
  type VisorCategory,
  type VisorLanguage,
  type VisorPin,
} from '../visorTopology';
import { SPRINGS } from '../../../motion/transitions';

const MEDITERRANEAN_MAP_URL =
  '/src/assets/images/visor_mediterranean_wide_1795856072104.jpg';

interface MediterraneanVisorStageProps {
  activeCategory: VisorCategory;
  language: VisorLanguage;
  pins: VisorPin[];
  selectedPinId: string | null;
  budgetUsd: number;
  windowHours: TimeWindowHours;
  savedPinIds: string[];
  onSelectPin: (pinId: string) => void;
  onMovePin: (pinId: string, x: number, y: number) => void;
  onResetPin: (pinId: string) => void;
  onSavePinArtifact: (pin: VisorPin, ribbonText: string) => void;
}

const GRID_COLS = [14, 28, 42, 56, 70, 84];
const GRID_ROWS = [20, 34, 48, 62, 76];

/**
 * Full-bleed Deep Live Travel Visor with dark raw-silk Mediterranean topography,
 * real-time gravitational mesh deformation on drag, shimmering gold & cobalt
 * energy routes, pulsing Origin core, and translucent unrolling cost/time ribbons.
 */
export function MediterraneanVisorStage({
  activeCategory,
  language,
  pins,
  selectedPinId,
  budgetUsd,
  windowHours,
  savedPinIds,
  onSelectPin,
  onMovePin,
  onResetPin,
  onSavePinArtifact,
}: MediterraneanVisorStageProps) {
  const isFa = language === 'fa';
  const stageRef = useRef<HTMLDivElement | null>(null);
  const dragOriginRef = useRef<{
    pinId: string;
    pointerId: number;
    startClientX: number;
    startClientY: number;
    moved: boolean;
  } | null>(null);

  const [draggingPinId, setDraggingPinId] = useState<string | null>(null);
  const [activeRealmNodeId, setActiveRealmNodeId] = useState<string | null>(null);
  const [mapBroken, setMapBroken] = useState(false);

  const categoryMeta = useMemo(
    () =>
      VISOR_CATEGORIES.find((c) => c.id === activeCategory) ?? VISOR_CATEGORIES[4],
    [activeCategory],
  );

  const topologyWarp = useMemo(
    () => computeTopologyWarp(pins, draggingPinId),
    [pins, draggingPinId],
  );

  const activePin = useMemo(
    () => pins.find((p) => p.id === selectedPinId) ?? null,
    [pins, selectedPinId],
  );

  const activePinMetrics = useMemo(
    () =>
      activePin
        ? computeRouteRibbonMetrics(activePin, budgetUsd, windowHours)
        : null,
    [activePin, budgetUsd, windowHours],
  );

  // Compute warped silk latitude/longitude polylines that bend toward dragged pins
  const warpedGridPaths = useMemo(() => {
    const focusId = draggingPinId ?? selectedPinId;
    const paths: string[] = [];

    for (const rowY of GRID_ROWS) {
      const pts: string[] = [];
      for (let x = 4; x <= 96; x += 6) {
        const w = warpGridPoint(x, rowY, pins, focusId);
        pts.push(`${pts.length === 0 ? 'M' : 'L'} ${w.x} ${w.y}`);
      }
      paths.push(pts.join(' '));
    }

    for (const colX of GRID_COLS) {
      const pts: string[] = [];
      for (let y = 12; y <= 84; y += 6) {
        const w = warpGridPoint(colX, y, pins, focusId);
        pts.push(`${pts.length === 0 ? 'M' : 'L'} ${w.x} ${w.y}`);
      }
      paths.push(pts.join(' '));
    }

    return paths;
  }, [pins, draggingPinId, selectedPinId]);

  const handlePinPointerDown = useCallback(
    (e: React.PointerEvent<HTMLButtonElement>, pin: VisorPin) => {
      e.stopPropagation();
      e.currentTarget.setPointerCapture(e.pointerId);
      dragOriginRef.current = {
        pinId: pin.id,
        pointerId: e.pointerId,
        startClientX: e.clientX,
        startClientY: e.clientY,
        moved: false,
      };
      onSelectPin(pin.id);
    },
    [onSelectPin],
  );

  const handlePinPointerMove = useCallback(
    (e: React.PointerEvent<HTMLButtonElement>, pin: VisorPin) => {
      const active = dragOriginRef.current;
      if (!active || active.pinId !== pin.id || active.pointerId !== e.pointerId) {
        return;
      }
      const dist = Math.hypot(
        e.clientX - active.startClientX,
        e.clientY - active.startClientY,
      );
      if (dist >= 5 && !active.moved) {
        active.moved = true;
        setDraggingPinId(pin.id);
      }
      if (!active.moved || !stageRef.current) return;

      const rect = stageRef.current.getBoundingClientRect();
      const nextX = clampCoordinate(((e.clientX - rect.left) / rect.width) * 100, 9, 91);
      const nextY = clampCoordinate(((e.clientY - rect.top) / rect.height) * 100, 17, 73);
      onMovePin(pin.id, nextX, nextY);
    },
    [onMovePin],
  );

  const handlePinPointerUp = useCallback(
    (e: React.PointerEvent<HTMLButtonElement>, pin: VisorPin) => {
      const active = dragOriginRef.current;
      if (!active || active.pinId !== pin.id) return;
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
      dragOriginRef.current = null;
      setDraggingPinId(null);
    },
    [],
  );

  // Smart non-occluding silk ribbon anchor: keeps every Mediterranean pin visible
  const ribbonPlacement = useMemo(() => {
    if (!activePin) return null;
    const anchorRight = activePin.pos.x > 58;
    const anchorAbove = activePin.pos.y > 55;
    const leftPct = anchorRight
      ? Math.max(7, Math.min(34, activePin.pos.x - 42))
      : Math.max(6, Math.min(36, activePin.pos.x - 4));
    const topPct = anchorAbove
      ? Math.max(17, activePin.pos.y - 16)
      : Math.min(64.5, activePin.pos.y + 11.5);
    return {
      anchorRight,
      anchorAbove,
      leftPct,
      topPct,
      tetherTargetX: anchorRight ? leftPct + 40 : leftPct + 8,
      tetherTargetY: anchorAbove ? topPct + 7 : topPct + 1.5,
    };
  }, [activePin]);

  const activeRealmNode = useMemo(() => {
    if (activeCategory === 'travel') return null;
    return (
      categoryMeta.realmNodes.find((n) => n.id === activeRealmNodeId) ??
      categoryMeta.realmNodes[0] ??
      null
    );
  }, [activeCategory, categoryMeta.realmNodes, activeRealmNodeId]);

  const isTravel = activeCategory === 'travel';

  return (
    <main
      ref={stageRef}
      data-testid="mediterranean-visor-stage"
      data-topology-tension={topologyWarp.energyTension}
      data-dragging-pin={draggingPinId ?? 'none'}
      className="relative h-dvh w-full overflow-hidden bg-[#04060B] select-none"
      style={{ perspective: '1200px' }}
    >
      {/* 1. Warping Dark Mediterranean Raw-Silk Relief Map Canvas */}
      <div
        className="pointer-events-none absolute inset-0 transition-transform duration-200 ease-out will-change-transform"
        style={{
          transform: `translate3d(${topologyWarp.panX}px, ${topologyWarp.panY}px, 0) rotateX(${topologyWarp.tiltX}deg) rotateY(${topologyWarp.tiltY}deg) scale(${topologyWarp.scale})`,
        }}
      >
        {!mapBroken ? (
          <img
            src={MEDITERRANEAN_MAP_URL}
            alt="Hand-crafted dark obsidian relief map of the Mediterranean Sea"
            referrerPolicy="no-referrer"
            onError={() => setMapBroken(true)}
            className={`h-full w-full object-cover object-center transition-all duration-700 ${
              isTravel ? 'opacity-92 saturate-110' : 'opacity-45 blur-[2px] saturate-75'
            }`}
          />
        ) : (
          <div
            className="h-full w-full"
            style={{
              background:
                'radial-gradient(ellipse 80% 65% at 50% 45%, #0D1C34 0%, #070C17 55%, #04060B 100%)',
            }}
          />
        )}

        {/* Raw-silk woven atmospheric depth veil & ambient color bleeding */}
        <div className="raw-silk-veil absolute inset-0" />
        <div
          className="absolute inset-0 transition-opacity duration-700"
          style={{
            background: isTravel
              ? 'radial-gradient(ellipse 64% 48% at 48% 42%, rgba(59,123,255,0.12), transparent 62%), radial-gradient(ellipse 52% 42% at 78% 44%, rgba(229,193,108,0.10), transparent 64%), radial-gradient(ellipse 100% 35% at 50% 100%, rgba(4,6,11,0.92), transparent 80%)'
              : `radial-gradient(ellipse 68% 55% at 50% 44%, ${categoryMeta.accentHex}24, transparent 68%), radial-gradient(ellipse 100% 35% at 50% 100%, rgba(4,6,11,0.94), transparent 80%)`,
          }}
        />
      </div>

      {/* 2. Gravitational Silk Grid + Shimmering Gold & Cobalt Energy Routes */}
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 h-full w-full"
      >
        <defs>
          <linearGradient id="visor-energy-gold" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.45" />
            <stop offset="45%" stopColor="#F5D384" stopOpacity="0.96" />
            <stop offset="100%" stopColor="#D4A33A" stopOpacity="0.88" />
          </linearGradient>
          <linearGradient id="visor-energy-cobalt" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#E5C16C" stopOpacity="0.45" />
            <stop offset="48%" stopColor="#60A5FA" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#2DD4BF" stopOpacity="0.92" />
          </linearGradient>
          <filter id="visor-energy-bloom" x="-25%" y="-25%" width="150%" height="150%">
            <feGaussianBlur stdDeviation="0.55" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Gravitational Silk Coordinate Mesh (bends organically toward dragged pin) */}
        {isTravel && (
          <g
            fill="none"
            stroke="rgba(229, 193, 108, 0.085)"
            strokeWidth={draggingPinId ? '0.16' : '0.11'}
          >
            {warpedGridPaths.map((d, idx) => (
              <path key={idx} d={d} />
            ))}
          </g>
        )}

        {/* Shimmering Gold & Cobalt Energy Route Lines from Origin to Travel Destinations */}
        {isTravel &&
          pins.map((pin) => {
            const metrics = computeRouteRibbonMetrics(pin, budgetUsd, windowHours);
            const isSelected = pin.id === selectedPinId;
            const isDragging = pin.id === draggingPinId;
            const pathD = buildEnergyArcPath(
              ORIGIN_COORDS,
              pin.pos,
              pin.pos.x < ORIGIN_COORDS.x ? 1.15 : 0.95,
            );
            const strokeUrl =
              pin.energyTone === 'gold'
                ? 'url(#visor-energy-gold)'
                : 'url(#visor-energy-cobalt)';

            return (
              <g key={`arc-${pin.id}`}>
                {/* Soft ambient light-bleed halo under each energy route */}
                <path
                  d={pathD}
                  fill="none"
                  stroke={pin.energyTone === 'gold' ? '#E5C16C' : '#3B82F6'}
                  strokeWidth={isSelected || isDragging ? '1.05' : '0.55'}
                  strokeOpacity={
                    !metrics.reachable
                      ? 0.08
                      : isSelected || isDragging
                        ? 0.34
                        : 0.16
                  }
                  filter="url(#visor-energy-bloom)"
                />
                {/* Core luminous route filament */}
                <path
                  d={pathD}
                  fill="none"
                  stroke={strokeUrl}
                  strokeWidth={isSelected || isDragging ? '0.36' : '0.21'}
                  strokeOpacity={!metrics.reachable ? 0.22 : isSelected ? 0.98 : 0.64}
                  strokeLinecap="round"
                />
                {/* Flowing shimmering light stream */}
                {metrics.reachable && (
                  <path
                    d={pathD}
                    fill="none"
                    stroke={pin.energyTone === 'gold' ? '#FFF2C6' : '#BAE6FD'}
                    strokeWidth={isSelected ? '0.34' : '0.2'}
                    strokeDasharray="1.8 7.2"
                    strokeLinecap="round"
                    strokeOpacity={isSelected ? 0.95 : 0.55}
                    className="animate-route-shimmer"
                  />
                )}
              </g>
            );
          })}

        {/* Delicate golden silk tether unrolling from active pin into its flowing ribbon */}
        {isTravel && activePin && ribbonPlacement && (
          <path
            d={`M ${activePin.pos.x} ${activePin.pos.y} Q ${(activePin.pos.x + ribbonPlacement.tetherTargetX) / 2} ${Math.min(activePin.pos.y, ribbonPlacement.tetherTargetY) + 3} ${ribbonPlacement.tetherTargetX} ${ribbonPlacement.tetherTargetY}`}
            fill="none"
            stroke="url(#visor-energy-gold)"
            strokeWidth="0.28"
            strokeOpacity="0.82"
            strokeDasharray="1.2 1.2"
          />
        )}

        {/* Subtle luminous filaments for non-travel realms (Video / Music / Medical / Pet) */}
        {!isTravel &&
          categoryMeta.realmNodes.map((node) => {
            const pathD = buildEnergyArcPath(ORIGIN_COORDS, node.pos, 0.85);
            const isActive = activeRealmNode?.id === node.id;
            return (
              <g key={`realm-arc-${node.id}`}>
                <path
                  d={pathD}
                  fill="none"
                  stroke={categoryMeta.accentHex}
                  strokeWidth={isActive ? '0.4' : '0.2'}
                  strokeOpacity={isActive ? 0.8 : 0.32}
                  strokeDasharray="1.6 4.4"
                  className="animate-route-shimmer"
                />
              </g>
            );
          })}
      </svg>

      {/* 3. Central Origin Pin with Organic Biometric Pulse */}
      <div
        data-testid="visor-origin-pin"
        style={{ left: `${ORIGIN_COORDS.x}%`, top: `${ORIGIN_COORDS.y}%` }}
        className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-1/2"
      >
        <div className="relative flex items-center justify-center">
          <span
            aria-hidden="true"
            className="animate-organic-ripple absolute h-11 w-11 rounded-full border border-sky-300/45 bg-sky-400/10"
          />
          <span
            aria-hidden="true"
            className="animate-organic-ripple absolute h-7 w-7 rounded-full border border-amber-200/50"
            style={{ animationDelay: '1.4s' }}
          />
          <span className="h-3 w-3 rounded-full bg-gradient-to-br from-white via-sky-200 to-amber-200 shadow-[0_0_22px_rgba(125,211,252,0.95)]" />
          <span
            className={`absolute top-5 whitespace-nowrap text-[11px] tracking-[0.2em] text-sky-100/85 ${
              isFa ? 'font-sans tracking-normal' : 'font-display italic'
            }`}
            style={{ textShadow: '0 2px 12px rgba(0,0,0,0.9)' }}
          >
            {isFa ? 'مبدأ · پتروس' : 'Origin'}
          </span>
        </div>
      </div>

      {/* 4. Interactive Drag-and-Drop Biometric Travel Pins */}
      {isTravel &&
        pins.map((pin) => {
          const metrics = computeRouteRibbonMetrics(pin, budgetUsd, windowHours);
          const isSelected = pin.id === selectedPinId;
          const isDragging = pin.id === draggingPinId;
          const pinName = isFa ? pin.name.fa : pin.name.en;
          const glowColor =
            pin.energyTone === 'gold'
              ? 'rgba(229, 193, 108, 0.92)'
              : 'rgba(96, 165, 250, 0.92)';

          return (
            <button
              key={pin.id}
              type="button"
              data-testid={`visor-pin-${pin.id}`}
              data-pin-x={Math.round(pin.pos.x)}
              data-pin-y={Math.round(pin.pos.y)}
              aria-label={`${pinName} — ${metrics.ribbonText}. Drag to reshape topology`}
              aria-pressed={isSelected}
              onPointerDown={(e) => handlePinPointerDown(e, pin)}
              onPointerMove={(e) => handlePinPointerMove(e, pin)}
              onPointerUp={(e) => handlePinPointerUp(e, pin)}
              onPointerCancel={(e) => handlePinPointerUp(e, pin)}
              style={{
                left: `${pin.pos.x}%`,
                top: `${pin.pos.y}%`,
              }}
              className={`group absolute z-20 flex min-h-[46px] min-w-[46px] -translate-x-1/2 -translate-y-1/2 touch-none items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-amber-300 ${
                isDragging ? 'z-30 cursor-grabbing scale-110' : 'cursor-grab'
              } ${metrics.reachable ? 'opacity-100' : 'opacity-45'}`}
            >
              {/* Biometric pulsing ring */}
              {(isSelected || isDragging) && (
                <span
                  aria-hidden="true"
                  className="animate-organic-ripple pointer-events-none absolute h-11 w-11 rounded-full border"
                  style={{
                    borderColor: glowColor,
                    backgroundColor:
                      pin.energyTone === 'gold'
                        ? 'rgba(229,193,108,0.12)'
                        : 'rgba(59,130,246,0.14)',
                  }}
                />
              )}

              {/* Subtle outer liquid-glass lens ring */}
              <span
                className="relative flex h-6 w-6 items-center justify-center rounded-full transition-transform duration-200 group-hover:scale-115"
                style={{
                  background:
                    pin.energyTone === 'gold'
                      ? 'radial-gradient(circle, rgba(255,244,210,0.98) 0%, rgba(229,193,108,0.75) 45%, rgba(229,193,108,0.08) 100%)'
                      : 'radial-gradient(circle, rgba(224,242,254,0.98) 0%, rgba(96,165,250,0.78) 45%, rgba(59,130,246,0.08) 100%)',
                  boxShadow: isSelected
                    ? `0 0 26px ${glowColor}, 0 0 10px rgba(255,255,255,0.7)`
                    : `0 0 16px ${glowColor}`,
                }}
              >
                <span className="h-2 w-2 rounded-full bg-white" />
              </span>

              {/* Floating luminous city wordmark (unboxed!) */}
              <span
                className={`pointer-events-none absolute top-9 whitespace-nowrap transition-all duration-200 ${
                  isFa
                    ? 'font-sans text-xs font-medium'
                    : 'font-display text-sm tracking-[0.06em] sm:text-base'
                } ${isSelected ? 'text-white' : 'text-slate-200/85 group-hover:text-white'}`}
                style={{
                  textShadow: isSelected
                    ? `0 2px 14px rgba(0,0,0,0.95), 0 0 16px ${glowColor}`
                    : '0 2px 12px rgba(0,0,0,0.95)',
                }}
              >
                {pinName}
              </span>
            </button>
          );
        })}

      {/* 5. Translucent Flowing "Cost / Time" Silk Ribbon Unrolling Directly From Active Pin */}
      <AnimatePresence mode="wait">
        {isTravel && activePin && activePinMetrics && ribbonPlacement && (
          <motion.div
            key={activePin.id}
            data-testid="visor-cost-ribbon"
            initial={{ opacity: 0, scaleX: 0.25, filter: 'blur(6px)' }}
            animate={{ opacity: 1, scaleX: 1, filter: 'blur(0px)' }}
            exit={{ opacity: 0, scaleX: 0.35, filter: 'blur(6px)' }}
            transition={SPRINGS.layout}
            style={{
              left: `${ribbonPlacement.leftPct}%`,
              top: `${ribbonPlacement.topPct}%`,
              transformOrigin: ribbonPlacement.anchorRight
                ? 'right center'
                : 'left center',
            }}
            className="visor-silk-unfurl absolute z-30 w-[min(262px,67vw)] rounded-[999px_26px_999px_12px] px-3.5 py-2 text-start sm:w-[292px]"
          >
            {/* Flowing gold-to-cobalt upper silk light thread (no rectangular border) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-3 top-0 h-px"
              style={{
                background:
                  'linear-gradient(90deg, rgba(229,193,108,0.92) 0%, rgba(96,165,250,0.72) 58%, transparent 100%)',
              }}
            />

            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-baseline gap-2">
                {/* Iconic Flowing Cost / Time Ribbon Value e.g. $276 / 48H */}
                <span
                  data-testid="visor-ribbon-value"
                  className="font-mono-tabular shrink-0 text-[15px] font-medium tracking-tight text-amber-200 sm:text-base"
                  style={{ textShadow: '0 0 18px rgba(229,193,108,0.62)' }}
                >
                  {activePinMetrics.ribbonText}
                </span>
                <span aria-hidden="true" className="text-amber-200/40">
                  ·
                </span>
                <h2
                  className={`truncate text-white ${
                    isFa
                      ? 'font-sans text-xs font-medium'
                      : 'font-display text-lg font-medium leading-none tracking-wide'
                  }`}
                >
                  {isFa ? activePin.name.fa : activePin.name.en}
                </h2>
              </div>

              {/* Compact inline ghost actions (Save Artifact + Snap Back if dragged) */}
              <div className="flex shrink-0 items-center gap-1">
                {activePinMetrics.displacementPct > 1 && (
                  <button
                    type="button"
                    data-testid="visor-reset-pin-btn"
                    aria-label={isFa ? 'بازگشت به مکان اصلی' : 'Snap pin back'}
                    onClick={() => onResetPin(activePin.id)}
                    className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-sky-200/85 transition hover:text-white"
                  >
                    <RotateCcw className="h-3 w-3" />
                  </button>
                )}
                <button
                  type="button"
                  data-testid="visor-save-ribbon-btn"
                  aria-label={
                    savedPinIds.includes(activePin.id)
                      ? isFa
                        ? 'ذخیره در آرشیو'
                        : 'Saved to Artifacts'
                      : isFa
                        ? 'ثبت نوار مسیر'
                        : 'Capture Ribbon'
                  }
                  onClick={() =>
                    onSavePinArtifact(activePin, activePinMetrics.ribbonText)
                  }
                  className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-amber-200/90 transition hover:text-white"
                >
                  {savedPinIds.includes(activePin.id) ? (
                    <Check className="h-3.5 w-3.5 text-emerald-300" />
                  ) : (
                    <Bookmark className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            </div>

            <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-200/80">
              <span className="truncate">
                {isFa ? activePin.whisper.fa : activePin.whisper.en}
              </span>
              {!activePinMetrics.reachable && (
                <span className="shrink-0 text-[10px] text-rose-300">
                  {isFa ? '· بیش از بودجه' : '· Over cap'}
                </span>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 6. Ambient Visor Realms for Video / Music / Medical / Pet */}
      {!isTravel && (
        <div
          data-testid={`visor-realm-${activeCategory}`}
          className="absolute inset-0 z-20"
        >
          {/* Quiet floating realm subtitle */}
          <div className="pointer-events-none absolute inset-x-0 top-20 flex justify-center px-6 text-center sm:top-24">
            <p className="text-xs tracking-wide text-slate-200/80 sm:text-sm">
              {isFa
                ? categoryMeta.whisperSubtitle.fa
                : categoryMeta.whisperSubtitle.en}
            </p>
          </div>

          {categoryMeta.realmNodes.map((node) => {
            const active = activeRealmNode?.id === node.id;
            return (
              <button
                key={node.id}
                type="button"
                data-testid={`visor-realm-node-${node.id}`}
                onClick={() => setActiveRealmNodeId(node.id)}
                style={{ left: `${node.pos.x}%`, top: `${node.pos.y}%` }}
                className="group absolute flex min-h-[46px] min-w-[46px] -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-teal-300"
              >
                {active && (
                  <span
                    aria-hidden="true"
                    className="animate-organic-ripple absolute h-12 w-12 rounded-full border"
                    style={{ borderColor: categoryMeta.accentHex }}
                  />
                )}
                <span
                  className="flex h-5 w-5 items-center justify-center rounded-full"
                  style={{
                    background: `radial-gradient(circle, #ffffff 0%, ${categoryMeta.accentHex} 55%, transparent 100%)`,
                    boxShadow: `0 0 22px ${categoryMeta.accentHex}`,
                  }}
                />
                <span className="pointer-events-none absolute top-9 whitespace-nowrap font-display text-sm text-white sm:text-base">
                  {isFa ? node.label.fa : node.label.en}
                </span>
              </button>
            );
          })}

          {activeRealmNode && (
            <motion.div
              key={activeRealmNode.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={SPRINGS.layout}
              className="visor-silk-unfurl absolute left-1/2 top-[62%] z-30 w-[min(300px,82vw)] -translate-x-1/2 rounded-[999px_26px_999px_12px] px-5 py-2.5"
            >
              <div className="flex items-baseline justify-between gap-3">
                <h2 className="font-display text-xl text-white">
                  {isFa ? activeRealmNode.label.fa : activeRealmNode.label.en}
                </h2>
                <span
                  className="font-mono-tabular text-xs font-medium"
                  style={{ color: categoryMeta.accentHex }}
                >
                  {activeRealmNode.ribbonMetric}
                </span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-200/85">
                {isFa ? activeRealmNode.whisper.fa : activeRealmNode.whisper.en}
              </p>
            </motion.div>
          )}
        </div>
      )}
    </main>
  );
}

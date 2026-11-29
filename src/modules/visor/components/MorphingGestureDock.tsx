import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, Check, Copy, Layers, RotateCcw, X } from 'lucide-react';
import type {
  TimeWindowHours,
  VisorArtifact,
  VisorLanguage,
} from '../visorTopology';
import { SPRINGS } from '../../../motion/transitions';

interface MorphingGestureDockProps {
  language: VisorLanguage;
  budgetUsd: number;
  windowHours: TimeWindowHours;
  hasMovedPins: boolean;
  controlsOpen: boolean;
  artifactsOpen: boolean;
  artifacts: VisorArtifact[];
  onSetControlsOpen: (open: boolean) => void;
  onSetArtifactsOpen: (open: boolean) => void;
  onBudgetChange: (budget: number) => void;
  onWindowChange: (hours: TimeWindowHours) => void;
  onToggleLanguage: () => void;
  onResetTopology: () => void;
  onBackAction: () => void;
}

const TIME_WINDOWS: TimeWindowHours[] = [24, 48, 72];

/**
 * Minimal gesture-driven morphing control cluster (Budget Slider, Time Window,
 * bilingual EN/FA whisper, Reset) + frosted-glass Back and Artifacts icons at
 * the bottom edge. Dissolves gracefully when unused.
 */
export function MorphingGestureDock({
  language,
  budgetUsd,
  windowHours,
  hasMovedPins,
  controlsOpen,
  artifactsOpen,
  artifacts,
  onSetControlsOpen,
  onSetArtifactsOpen,
  onBudgetChange,
  onWindowChange,
  onToggleLanguage,
  onResetTopology,
  onBackAction,
}: MorphingGestureDockProps) {
  const isFa = language === 'fa';
  const swipeStartYRef = useRef<number | null>(null);
  const idleTimerRef = useRef<number | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const resetAutoDissolve = () => {
    if (idleTimerRef.current !== null) {
      window.clearTimeout(idleTimerRef.current);
      idleTimerRef.current = null;
    }
    if (!controlsOpen) return;
    idleTimerRef.current = window.setTimeout(() => {
      onSetControlsOpen(false);
    }, 11000);
  };

  useEffect(() => {
    if (!controlsOpen) return;
    resetAutoDissolve();
    return () => {
      if (idleTimerRef.current !== null) {
        window.clearTimeout(idleTimerRef.current);
      }
    };
  }, [controlsOpen, budgetUsd, windowHours, language]);

  const handleSwipePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    swipeStartYRef.current = e.clientY;
  };

  const handleSwipePointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    const startY = swipeStartYRef.current;
    swipeStartYRef.current = null;
    if (startY === null) return;
    const dy = e.clientY - startY;
    if (dy <= -18) {
      onSetControlsOpen(true);
    } else if (dy >= 18) {
      onSetControlsOpen(false);
    } else {
      onSetControlsOpen(!controlsOpen);
    }
  };

  const handleCopyArtifact = (art: VisorArtifact) => {
    const text = `${art.title.en} — ${art.ribbonValue} · ${art.subtitle.en}`;
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(art.id);
    window.setTimeout(() => setCopiedId(null), 1600);
  };

  const budgetPct = Math.round(((budgetUsd - 120) / (480 - 120)) * 100);

  return (
    <>
      {/* Morphing Liquid-Glass Control Cluster (Budget Slider + Time Window) */}
      <AnimatePresence>
        {controlsOpen && (
          <motion.div
            data-testid="visor-morphing-controls"
            initial={{ opacity: 0, y: 26, scale: 0.94, filter: 'blur(8px)' }}
            animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: 20, scale: 0.95, filter: 'blur(8px)' }}
            transition={SPRINGS.snappy}
            onPointerMove={resetAutoDissolve}
            className="visor-liquid-ribbon fixed inset-x-4 bottom-[74px] z-40 mx-auto max-w-[440px] rounded-[30px_14px_30px_14px] px-5 py-4 sm:bottom-[82px]"
          >
            {/* Flowing hairline shimmer */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-8 top-0 h-px"
              style={{
                background:
                  'linear-gradient(90deg, transparent, rgba(45,212,191,0.75), rgba(229,193,108,0.85), transparent)',
              }}
            />

            <div className="flex items-center justify-between gap-3">
              <span className="text-[11px] tracking-[0.16em] text-slate-300/85 uppercase">
                {isFa ? 'سقف بودجه' : 'Budget Field'}
              </span>
              <div className="flex items-center gap-3">
                <span
                  data-testid="visor-budget-readout"
                  className="font-mono-tabular text-sm font-medium text-amber-200"
                >
                  ${budgetUsd}
                </span>
                <button
                  type="button"
                  onClick={() => onSetControlsOpen(false)}
                  aria-label={isFa ? 'بستن کنترل‌ها' : 'Dissolve controls'}
                  className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-slate-400 transition hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Luminous Silk Budget Slider */}
            <div className="mt-3">
              <input
                type="range"
                min={120}
                max={480}
                step={10}
                value={budgetUsd}
                data-testid="visor-budget-slider"
                aria-label={isFa ? 'اسلایدر بودجه سفر' : 'Travel budget slider'}
                onChange={(e) => onBudgetChange(Number(e.target.value))}
                style={{
                  background: `linear-gradient(90deg, #E5C16C 0%, #3B82F6 ${budgetPct}%, rgba(255,255,255,0.12) ${budgetPct}%)`,
                }}
                className="vision-slider h-1 w-full rounded-full"
              />
            </div>

            {/* Time Window + Bilingual Whisper + Reset Topology */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <div
                role="group"
                aria-label={isFa ? 'بازه زمانی' : 'Time window'}
                className="flex items-center gap-4"
              >
                {TIME_WINDOWS.map((hrs) => {
                  const active = hrs === windowHours;
                  return (
                    <button
                      key={hrs}
                      type="button"
                      data-testid={`visor-window-${hrs}`}
                      onClick={() => onWindowChange(hrs)}
                      className={`relative min-h-[36px] cursor-pointer font-mono-tabular text-xs transition-colors ${
                        active
                          ? 'text-teal-200'
                          : 'text-slate-400 hover:text-slate-100'
                      }`}
                    >
                      <span>{hrs}H</span>
                      {active && (
                        <span
                          aria-hidden="true"
                          className="absolute inset-x-0 bottom-1 h-px bg-gradient-to-r from-teal-300 to-amber-200"
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-4 text-xs">
                <button
                  type="button"
                  data-testid="visor-lang-toggle"
                  onClick={onToggleLanguage}
                  className="min-h-[36px] cursor-pointer text-slate-300 transition hover:text-white"
                >
                  {isFa ? 'English' : 'فارسی'}
                </button>
                {hasMovedPins && (
                  <button
                    type="button"
                    data-testid="visor-reset-topology-btn"
                    onClick={onResetTopology}
                    className="inline-flex min-h-[36px] cursor-pointer items-center gap-1 text-sky-300 transition hover:text-white"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>{isFa ? 'بازنشانی' : 'Reset'}</span>
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Weightless Frosted-Glass Artifacts Sheet */}
      <AnimatePresence>
        {artifactsOpen && (
          <motion.aside
            role="dialog"
            aria-label={isFa ? 'آرشیو نوارهای مسیر' : 'Visor Artifacts'}
            data-testid="visor-artifacts-sheet"
            initial={{ opacity: 0, y: 24, filter: 'blur(8px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: 20, filter: 'blur(8px)' }}
            transition={SPRINGS.layout}
            className="visor-liquid-ribbon fixed inset-x-4 bottom-[74px] z-40 mx-auto max-w-[440px] rounded-[30px_14px_30px_14px] px-5 py-4 sm:bottom-[82px]"
          >
            <div className="flex items-center justify-between gap-2 pb-3">
              <h3 className="font-display text-xl text-white">
                {isFa ? 'آرشیو ویزور' : 'Visor Artifacts'}
              </h3>
              <button
                type="button"
                onClick={() => onSetArtifactsOpen(false)}
                aria-label={isFa ? 'بستن آرشیو' : 'Close artifacts'}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-slate-400 transition hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-[42vh] divide-y divide-white/[0.07] overflow-y-auto">
              {artifacts.map((art) => (
                <div
                  key={art.id}
                  className="flex items-start justify-between gap-3 py-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-baseline gap-2">
                      <span className="truncate text-sm font-medium text-white">
                        {isFa ? art.title.fa : art.title.en}
                      </span>
                      <span className="font-mono-tabular shrink-0 text-xs text-amber-200">
                        {art.ribbonValue}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-300/80">
                      {isFa ? art.subtitle.fa : art.subtitle.en}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyArtifact(art)}
                    aria-label={`Copy ${art.title.en}`}
                    className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-slate-300 transition hover:text-white"
                  >
                    {copiedId === art.id ? (
                      <Check className="h-3.5 w-3.5 text-emerald-300" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
              ))}
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Bottom Minimal Frosted-Glass Edge Controls (Back · Swipe Gesture Bar · Artifacts) */}
      <footer className="pointer-events-none fixed inset-x-0 bottom-0 z-30 safe-bottom">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-5 pb-3 pt-1 sm:px-8 sm:pb-4">
          {/* Minimal Frosted-Glass Back Icon */}
          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            transition={SPRINGS.tap}
            data-testid="visor-back-btn"
            aria-label={isFa ? 'بازگشت' : 'Back'}
            onClick={onBackAction}
            className="visor-frosted-orb pointer-events-auto flex h-11 w-11 cursor-pointer items-center justify-center rounded-full text-slate-100/90 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-teal-300"
          >
            <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
          </motion.button>

          {/* Ethereal Swipe-Up Silk Handle to Reveal/Dissolve Morphing Controls */}
          <button
            type="button"
            data-testid="visor-gesture-handle"
            aria-expanded={controlsOpen}
            aria-label={
              isFa
                ? 'کشیدن به بالا برای تنظیمات بودجه و زمان'
                : 'Swipe up or tap for budget and time controls'
            }
            onPointerDown={handleSwipePointerDown}
            onPointerUp={handleSwipePointerUp}
            className="pointer-events-auto group flex min-h-[44px] cursor-pointer flex-col items-center justify-center gap-1.5 px-6 focus-visible:outline-2 focus-visible:outline-amber-200"
          >
            <span
              className={`h-[2.5px] rounded-full transition-all duration-300 ${
                controlsOpen
                  ? 'w-14 bg-gradient-to-r from-teal-300 via-amber-200 to-sky-300'
                  : 'w-11 bg-white/40 group-hover:w-14 group-hover:bg-amber-200/85'
              }`}
            />
            <span className="text-[10px] tracking-[0.2em] text-slate-300/65 transition-colors group-hover:text-slate-100">
              {controlsOpen
                ? isFa
                  ? 'بستن'
                  : 'Dissolve'
                : isFa
                  ? `${windowHours}H · $${budgetUsd}`
                  : `$${budgetUsd} · ${windowHours}H`}
            </span>
          </button>

          {/* Minimal Frosted-Glass Artifacts Icon */}
          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            transition={SPRINGS.tap}
            data-testid="visor-artifacts-btn"
            aria-expanded={artifactsOpen}
            aria-label={isFa ? 'آرشیو' : 'Artifacts'}
            onClick={() => {
              onSetControlsOpen(false);
              onSetArtifactsOpen(!artifactsOpen);
            }}
            className={`visor-frosted-orb pointer-events-auto relative flex h-11 w-11 cursor-pointer items-center justify-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-amber-200 ${
              artifactsOpen ? 'text-amber-200' : 'text-slate-100/90 hover:text-white'
            }`}
          >
            <Layers className="h-4 w-4" />
            {artifacts.length > 0 && (
              <span
                data-testid="visor-artifacts-count"
                className="font-mono-tabular absolute -right-0.5 -top-0.5 text-[10px] font-medium text-amber-200"
                style={{ textShadow: '0 1px 6px rgba(0,0,0,0.95)' }}
              >
                {artifacts.length}
              </span>
            )}
          </motion.button>
        </div>
      </footer>
    </>
  );
}

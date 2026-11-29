import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ChevronRight,
  Compass,
  Film,
  Gamepad2,
  HeartPulse,
  IdCard,
  Layers,
  MapPin,
  Mic,
  Music2,
  PawPrint,
  Radar,
  ShoppingBag,
  Sparkles,
  Stethoscope,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { SPRINGS } from '../../motion/transitions';
import { CONSUMER_DOMAINS, type DomainId } from '../isometric/startupPresets';
import {
  getDomainLauncherBundle,
  getLauncherStrings,
  type LauncherLocaleStrings,
  type WorldCardConfig,
  type WorldIconKey,
} from './worldLauncherConfig';

interface MultiWorldLauncherMenuProps {
  isOpen: boolean;
  activeDomainId: DomainId;
  activeWorldId: string | null;
  strings?: Partial<LauncherLocaleStrings>;
  onClose: () => void;
  onSelectDomain: (domainId: DomainId) => void;
  onSelectWorld: (world: WorldCardConfig) => void;
}

const WORLD_ICONS: Record<WorldIconKey, React.FC<{ className?: string; style?: React.CSSProperties }>> = {
  mic: Mic,
  trophy: Trophy,
  users: Users,
  'id-card': IdCard,
  radar: Radar,
  vault: Layers,
  stethoscope: Stethoscope,
  compass: Compass,
  paw: PawPrint,
  music: Music2,
  film: Film,
  gamepad: Gamepad2,
  sparkles: Sparkles,
  'shopping-bag': ShoppingBag,
  heart: HeartPulse,
  'map-pin': MapPin,
};

export const MultiWorldLauncherMenu: React.FC<MultiWorldLauncherMenuProps> = ({
  isOpen,
  activeDomainId,
  activeWorldId,
  strings: stringOverrides,
  onClose,
  onSelectDomain,
  onSelectWorld,
}) => {
  const copy = getLauncherStrings(stringOverrides);
  const bundle = getDomainLauncherBundle(activeDomainId);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="multi-world-launcher-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#05070B]/78 px-3 py-4 sm:px-6 sm:py-6"
          onClick={onClose}
          data-testid="multi-world-launcher-backdrop"
        >
          <motion.section
            role="dialog"
            aria-modal="true"
            aria-label={`${bundle.domainTitle} ${bundle.personaCode} ${copy.launcherHeadingSuffix}`}
            data-testid="multi-world-launcher-menu"
            data-launcher-domain={bundle.domainId}
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.97 }}
            transition={SPRINGS.sheet}
            onClick={(e) => e.stopPropagation()}
            className="relative flex max-h-[90dvh] w-full max-w-[492px] flex-col overflow-hidden rounded-[30px] border border-white/14 bg-[#0B0F17]/97 shadow-[0_32px_90px_rgba(0,0,0,0.78)]"
          >
            {/* Specular VisionOS Top Edge Hairline + Domain Ambient Bloom */}
            <div
              className="pointer-events-none absolute inset-x-0 top-0 h-[1px]"
              style={{
                background: `linear-gradient(90deg, transparent 8%, ${bundle.accentHex}88 50%, transparent 92%)`,
              }}
            />
            <div
              className="pointer-events-none absolute -top-24 left-1/2 h-44 w-72 -translate-x-1/2 rounded-full opacity-22 blur-3xl"
              style={{ backgroundColor: bundle.accentHex }}
            />

            {/* Header: Active Persona + Close */}
            <div className="relative flex items-start justify-between gap-3 px-5 pt-5 pb-3.5 sm:px-6">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.14em] text-slate-400">
                  <span style={{ color: bundle.accentHex }}>{bundle.personaCode}</span>
                  <span aria-hidden="true">·</span>
                  <span>{copy.launcherHeadingSuffix}</span>
                </div>
                <h2 className="mt-1 text-[21px] font-semibold tracking-[-0.02em] text-white">
                  {bundle.domainTitle}
                </h2>
                <p className="mt-0.5 text-[12.5px] leading-snug text-slate-400">
                  {bundle.tagline}
                </p>
              </div>

              <button
                type="button"
                onClick={onClose}
                data-testid="launcher-close-btn"
                aria-label={copy.closeLabel}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/12 bg-white/[0.05] text-slate-300 transition-colors hover:border-white/25 hover:bg-white/[0.1] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Domain Segmented Bar (Switch Startups Seamlessly Inside Launcher) */}
            <div className="px-5 pb-3.5 sm:px-6">
              <div
                role="tablist"
                aria-label={copy.switchDomainLabel}
                className="grid grid-cols-3 gap-1 rounded-2xl border border-white/[0.08] bg-[#070A10]/90 p-1 sm:grid-cols-6"
              >
                {CONSUMER_DOMAINS.map((dom) => {
                  const isCurrent = dom.id === activeDomainId;
                  return (
                    <button
                      key={dom.id}
                      type="button"
                      role="tab"
                      aria-selected={isCurrent}
                      data-testid={`launcher-domain-${dom.id}`}
                      onClick={() => onSelectDomain(dom.id)}
                      className={`rounded-xl px-2 py-1.5 text-center text-[11.5px] font-medium transition-colors ${
                        isCurrent
                          ? 'bg-[#1A2130] text-white shadow-sm'
                          : 'text-slate-400 hover:text-slate-100'
                      }`}
                      style={
                        isCurrent
                          ? { boxShadow: `inset 0 0 0 1px ${dom.accentHex}66` }
                          : undefined
                      }
                    >
                      {dom.shortName}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Sleek VisionOS / iOS 27 Dark-Glass Vertical Card Stack */}
            <div className="flex-1 overflow-y-auto px-5 pb-5 sm:px-6 sm:pb-6">
              <div className="flex flex-col gap-2.5" data-testid="launcher-world-stack">
                {bundle.worlds.map((world, index) => {
                  const Icon = WORLD_ICONS[world.iconKey] ?? Sparkles;
                  const isCurrentWorld =
                    activeWorldId === world.id ||
                    (activeWorldId === null && world.destination === 'voice-room');
                  return (
                    <motion.button
                      key={world.id}
                      type="button"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.032, duration: 0.22 }}
                      whileHover={{ y: -1 }}
                      whileTap={{ scale: 0.985 }}
                      onClick={() => onSelectWorld(world)}
                      data-testid={`world-card-${world.id}`}
                      className={`group relative flex w-full items-center gap-3.5 rounded-[22px] border px-3.5 py-3 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 ${
                        isCurrentWorld
                          ? 'border-white/22 bg-[#161D2B]'
                          : 'border-white/[0.08] bg-[#111622]/92 hover:border-white/18 hover:bg-[#171E2E]'
                      }`}
                      style={
                        isCurrentWorld
                          ? {
                              boxShadow: `0 10px 28px -12px ${world.accentHex}55, inset 0 1px 0 rgba(255,255,255,0.12)`,
                            }
                          : {
                              boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.06)',
                            }
                      }
                    >
                      {/* Sculpted Dark-Glass Icon Medallion */}
                      <span
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[16px] border border-white/10 transition-transform duration-200 group-hover:scale-105"
                        style={{
                          background: `linear-gradient(145deg, ${world.accentHex}28, ${world.secondaryHex}14)`,
                          boxShadow: `inset 0 1px 0 ${world.accentHex}44`,
                        }}
                      >
                        <Icon className="h-5 w-5" style={{ color: world.accentHex }} />
                      </span>

                      {/* High-Contrast Text Content */}
                      <span className="min-w-0 flex-1">
                        <span className="flex items-baseline justify-between gap-2">
                          <span className="truncate text-[14.5px] font-semibold tracking-[-0.01em] text-white">
                            {world.title}
                          </span>
                        </span>
                        <span className="mt-0.5 block line-clamp-2 text-[12px] leading-snug text-slate-300/90">
                          {world.subtitle}
                        </span>
                        <span className="mt-1 flex items-center gap-1.5 text-[11px] text-slate-400">
                          <span style={{ color: world.accentHex }}>{world.categoryLabel}</span>
                          <span aria-hidden="true">·</span>
                          <span>{world.metricHint}</span>
                        </span>
                      </span>

                      {/* Clean Directional Affordance */}
                      <ChevronRight className="h-4 w-4 shrink-0 text-slate-500 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-white" />
                    </motion.button>
                  );
                })}
              </div>
            </div>
          </motion.section>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

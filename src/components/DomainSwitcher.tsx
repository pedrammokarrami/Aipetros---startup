import { motion } from 'motion/react';
import {
  Clapperboard,
  Compass,
  ExternalLink,
  Gamepad2,
  Headphones,
  HeartPulse,
  Layers,
  PawPrint,
  Wrench,
} from 'lucide-react';
import { resolveLocalizedText, type Language } from '../types/api';
import { SPRINGS } from '../motion/transitions';
import { WorldLanguagePicker } from './WorldLanguagePicker';
import {
  STARTUPS_REGISTRY,
  type EcosystemView,
  type StartupId,
  type WorkspaceMode,
} from '../modules/startups/data/startupsRegistry';

export type EcosystemDomain = EcosystemView;

interface DomainSwitcherProps {
  activeDomain: EcosystemView;
  workspaceMode: WorkspaceMode;
  language: Language;
  onChangeDomain: (domain: EcosystemView) => void;
  onChangeWorkspaceMode: (mode: WorkspaceMode) => void;
  onSetLanguage?: (language: Language) => void;
}

const DOMAIN_ICONS: Record<StartupId, typeof Gamepad2> = {
  gaming: Gamepad2,
  cinema: Clapperboard,
  music: Headphones,
  medical: HeartPulse,
  pet: PawPrint,
  travel: Compass,
};

/**
 * Compact, single-row VisionOS control bar unifying ecosystem navigation
 * (Hub | Gaming | Video | Music | Medical | Pet | Travel), Live / Build Room
 * workspace switching, and global language selection without redundant headers.
 */
export function DomainSwitcher({
  activeDomain,
  workspaceMode,
  language,
  onChangeDomain,
  onChangeWorkspaceMode,
  onSetLanguage,
}: DomainSwitcherProps) {
  const isFa = String(language).toLowerCase().startsWith('fa');
  const activeStartup =
    activeDomain === 'hub'
      ? null
      : STARTUPS_REGISTRY.find((item) => item.id === activeDomain) ?? STARTUPS_REGISTRY[0];

  const showUnifiedLanguage =
    Boolean(onSetLanguage) &&
    (activeDomain === 'medical' || activeDomain === 'pet' || activeDomain === 'travel');

  return (
    <div
      data-testid="ecosystem-domain-bar"
      data-active-domain={activeDomain}
      data-workspace-mode={workspaceMode}
      className="sticky top-0 z-40 w-full border-b border-white/[0.07] bg-[#07090D]/88 backdrop-blur-xl"
    >
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3 px-3 py-2 sm:px-6">
        {/* Scrollable Minimal Domain Navigation */}
        <div className="no-scrollbar min-w-0 flex-1 overflow-x-auto">
          <div
            role="tablist"
            aria-label={isFa ? 'انتخاب استارتاپ' : 'Ecosystem startups'}
            className="inline-flex items-center gap-0.5"
          >
            {/* Startups Hub */}
            <button
              type="button"
              role="tab"
              aria-selected={activeDomain === 'hub'}
              data-testid="domain-tab-hub"
              onClick={() => onChangeDomain('hub')}
              className={`relative flex h-9 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-sky-400 sm:px-3 ${
                activeDomain === 'hub' ? 'text-white' : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              {activeDomain === 'hub' && (
                <motion.span
                  layoutId="ecosystem-domain-pill"
                  transition={SPRINGS.snappy}
                  className="absolute inset-0 rounded-lg bg-white/[0.09]"
                />
              )}
              <Layers
                className={`relative z-10 h-3.5 w-3.5 shrink-0 ${
                  activeDomain === 'hub' ? 'text-sky-300' : 'text-slate-500'
                }`}
                aria-hidden="true"
              />
              <span className="relative z-10">{isFa ? 'هاب' : 'Hub'}</span>
            </button>

            <span className="mx-1 h-4 w-px shrink-0 bg-white/[0.08]" aria-hidden="true" />

            {/* All 6 Startups */}
            {STARTUPS_REGISTRY.map((item) => {
              const Icon = DOMAIN_ICONS[item.id];
              const active = activeDomain === item.id;
              const label = resolveLocalizedText(item.shortLabel, language);
              const brandTitle = resolveLocalizedText(item.name, language);
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  data-testid={`domain-tab-${item.id}`}
                  title={brandTitle}
                  onClick={() => onChangeDomain(item.id)}
                  className={`relative flex h-9 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-sky-400 sm:px-3 ${
                    active ? 'text-white' : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="ecosystem-domain-pill"
                      transition={SPRINGS.snappy}
                      className="absolute inset-0 rounded-lg bg-white/[0.1]"
                    />
                  )}
                  <Icon
                    className={`relative z-10 h-3.5 w-3.5 shrink-0 ${
                      active ? item.activeIconClass : 'text-slate-500'
                    }`}
                    aria-hidden="true"
                  />
                  <span className="relative z-10">{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Unified Right Controls: Live / Build Room + Language */}
        <div className="flex shrink-0 items-center gap-2">
          {activeStartup && (
            <div
              role="group"
              aria-label={isFa ? 'حالت نمایش' : 'Workspace mode'}
              className="inline-flex items-center rounded-lg border border-white/[0.09] bg-white/[0.03] p-0.5"
            >
              <button
                type="button"
                data-testid="workspace-mode-live"
                onClick={() => onChangeWorkspaceMode('live')}
                className={`flex h-7 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 text-[11px] font-medium transition-colors ${
                  workspaceMode === 'live'
                    ? 'bg-white/[0.12] text-white'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                <ExternalLink className="h-3 w-3" />
                <span>{isFa ? 'زنده' : 'Live'}</span>
              </button>
              <button
                type="button"
                data-testid="workspace-mode-build"
                onClick={() => onChangeWorkspaceMode('build')}
                className={`flex h-7 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 text-[11px] font-medium transition-colors ${
                  workspaceMode === 'build'
                    ? 'bg-white/[0.12] text-white'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                <Wrench
                  className={`h-3 w-3 ${
                    workspaceMode === 'build' ? activeStartup.activeIconClass : ''
                  }`}
                />
                <span className="hidden sm:inline">{isFa ? 'اتاق ساخت' : 'Build Room'}</span>
              </button>
            </div>
          )}

          {showUnifiedLanguage && onSetLanguage && (
            <WorldLanguagePicker language={language} onSelectLanguage={onSetLanguage} />
          )}
        </div>
      </div>
    </div>
  );
}

import React from 'react';
import {
  Film,
  Gamepad2,
  HeartPulse,
  LayoutGrid,
  Maximize2,
  Minimize2,
  Music2,
  PawPrint,
  Plane,
} from 'lucide-react';
import {
  CONSUMER_DOMAINS,
  type CameraFocus,
  type ConsumerDomainConfig,
  type DomainId,
} from '../startupPresets';
import { getLauncherStrings, type LauncherLocaleStrings } from '../../launcher/worldLauncherConfig';

interface ConsumerDomainBarProps {
  activeDomain: ConsumerDomainConfig;
  cameraFocus: CameraFocus;
  isLauncherOpen: boolean;
  exclusiveGameria?: boolean;
  strings?: Partial<LauncherLocaleStrings>;
  onSelectDomain: (id: DomainId) => void;
  onToggleCameraFocus: () => void;
  onToggleLauncher: () => void;
}

const DOMAIN_ICONS: Record<
  DomainId,
  React.FC<{ className?: string; style?: React.CSSProperties }>
> = {
  medical: HeartPulse,
  travel: Plane,
  pet: PawPrint,
  music: Music2,
  video: Film,
  gameria: Gamepad2,
};

export const ConsumerDomainBar: React.FC<ConsumerDomainBarProps> = ({
  activeDomain,
  cameraFocus,
  isLauncherOpen,
  exclusiveGameria = false,
  strings,
  onSelectDomain,
  onToggleCameraFocus,
  onToggleLauncher,
}) => {
  const copy = getLauncherStrings(strings);
  const visibleDomains = exclusiveGameria
    ? CONSUMER_DOMAINS.filter((d) => d.id === 'gameria')
    : CONSUMER_DOMAINS;

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex justify-center px-3 pt-3 sm:px-5 sm:pt-4">
      <div
        className="pointer-events-auto flex w-full max-w-[820px] items-center justify-between gap-2 rounded-full border border-white/14 bg-[#0b101b]/72 px-2.5 py-1.5 shadow-[0_14px_34px_rgba(0,0,0,0.48)] backdrop-blur-xl"
        data-testid="consumer-domain-bar"
      >
        {/* Minimal Brand Mark (hidden on ultra-narrow mobile so domains & Worlds breathe) */}
        <div className="hidden items-center pl-2.5 pr-1 sm:flex">
          <span className="text-[13px] font-semibold tracking-[-0.01em] text-slate-100">
            {exclusiveGameria ? 'AIGameria' : 'AI Petros'}
          </span>
        </div>

        {/* Clean End-User Domain Switcher */}
        <nav
          className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto no-scrollbar sm:justify-center"
          aria-label="Choose assistant area"
        >
          {visibleDomains.map((domain) => {
            const Icon = DOMAIN_ICONS[domain.id];
            const isActive = domain.id === activeDomain.id;
            return (
              <button
                key={domain.id}
                type="button"
                onClick={() => onSelectDomain(domain.id)}
                data-testid={`domain-tab-${domain.id}`}
                aria-pressed={isActive}
                className={`flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-medium transition-colors ${
                  isActive
                    ? 'bg-[#212735] text-white'
                    : 'text-slate-300 hover:bg-white/6 hover:text-white'
                }`}
                style={
                  isActive
                    ? {
                        boxShadow: `inset 0 0 0 1px ${domain.accentHex}88`,
                      }
                    : undefined
                }
              >
                <Icon
                  className="h-3.5 w-3.5 shrink-0"
                  style={isActive ? { color: domain.accentHex } : undefined}
                />
                <span className="whitespace-nowrap">{domain.shortName}</span>
              </button>
            );
          })}
        </nav>

        {/* Right-Hand Header Controls: VisionOS Multi-World Launcher + Camera View Toggle */}
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleLauncher}
            data-testid="btn-open-worlds-launcher"
            aria-expanded={isLauncherOpen}
            className={`flex h-8 items-center gap-1.5 rounded-full border px-3 text-[12px] font-medium transition-colors ${
              isLauncherOpen
                ? 'border-white/30 bg-[#252D3F] text-white'
                : 'border-white/14 bg-[#1B202C] text-slate-100 hover:border-white/28 hover:bg-[#232A38]'
            }`}
            style={{
              boxShadow: isLauncherOpen
                ? `inset 0 0 0 1px ${activeDomain.accentHex}88`
                : undefined,
            }}
          >
            <LayoutGrid
              className="h-3.5 w-3.5 shrink-0"
              style={{ color: activeDomain.accentHex }}
            />
            <span className="whitespace-nowrap">{copy.worldsButtonLabel}</span>
          </button>

          <button
            type="button"
            onClick={onToggleCameraFocus}
            data-testid="btn-toggle-view"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/10 bg-[#1B202C] text-slate-300 transition-colors hover:border-white/25 hover:text-white"
            title={cameraFocus === 'assistant' ? 'Zoom out to full space' : 'Focus on hologram guide'}
            aria-label={cameraFocus === 'assistant' ? 'Zoom out to full space' : 'Focus on hologram guide'}
          >
            {cameraFocus === 'assistant' ? (
              <Minimize2 className="h-3.5 w-3.5" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
};

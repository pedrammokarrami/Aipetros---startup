import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Check,
  ExternalLink,
  Gamepad2,
  MapPin,
  Pause,
  Play,
  RotateCcw,
  Share2,
  X,
} from 'lucide-react';
import {
  buildGoogleMapsUrl,
  type ConsumerDomainConfig,
  type ConsumerExecutionResult,
} from '../startupPresets';

interface ConsumerResultPanelProps {
  domain: ConsumerDomainConfig;
  result: ConsumerExecutionResult | null;
  onClose: () => void;
  onRunFollowUp: (query: string) => void;
  onReplayHologram: () => void;
}

export const ConsumerResultPanel: React.FC<ConsumerResultPanelProps> = ({
  domain,
  result,
  onClose,
  onRunFollowUp,
  onReplayHologram,
}) => {
  const [interactiveActive, setInteractiveActive] = useState(false);

  // Reset interactive toggle cleanly when the displayed result changes
  useEffect(() => {
    setInteractiveActive(false);
  }, [result?.taskId, result?.query]);

  if (!result) return null;

  const renderInteractiveAction = () => {
    if (!result.interactiveLabel) return null;

    if (result.interactiveType === 'audio') {
      return (
        <button
          type="button"
          onClick={() => setInteractiveActive((v) => !v)}
          data-testid="result-interactive-btn"
          className="mt-2.5 flex w-full items-center justify-center gap-2 rounded-xl py-2 text-[12px] font-semibold text-[#0b0e13] transition-opacity hover:opacity-95"
          style={{ backgroundColor: domain.accentHex }}
        >
          {interactiveActive ? (
            <>
              <Pause className="h-3.5 w-3.5 fill-current" />
              <span>Playing Now · Tap to Pause</span>
            </>
          ) : (
            <>
              <Play className="h-3.5 w-3.5 fill-current" />
              <span>{result.interactiveLabel}</span>
            </>
          )}
        </button>
      );
    }

    if (result.interactiveType === 'reminder') {
      return (
        <button
          type="button"
          onClick={() => setInteractiveActive((v) => !v)}
          data-testid="result-interactive-btn"
          className={`mt-2.5 flex w-full items-center justify-center gap-2 rounded-xl border py-2 text-[12px] font-semibold transition-colors ${
            interactiveActive
              ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
              : 'border-white/14 bg-[#1E2330] text-slate-100 hover:border-white/30'
          }`}
        >
          {interactiveActive ? (
            <>
              <Check className="h-3.5 w-3.5" />
              <span>Reminder Active</span>
            </>
          ) : (
            <>
              <Bell className="h-3.5 w-3.5" style={{ color: domain.accentHex }} />
              <span>{result.interactiveLabel}</span>
            </>
          )}
        </button>
      );
    }

    if (result.interactiveType === 'watch-party') {
      return (
        <button
          type="button"
          onClick={() => setInteractiveActive((v) => !v)}
          data-testid="result-interactive-btn"
          className="mt-2.5 flex w-full items-center justify-center gap-2 rounded-xl py-2 text-[12px] font-semibold text-[#0b0e13] transition-opacity hover:opacity-95"
          style={{ backgroundColor: domain.accentHex }}
        >
          {interactiveActive ? (
            <>
              <Check className="h-3.5 w-3.5" />
              <span>Room Live · Invite Ready to Share</span>
            </>
          ) : (
            <>
              <Share2 className="h-3.5 w-3.5" />
              <span>{result.interactiveLabel}</span>
            </>
          )}
        </button>
      );
    }

    if (result.interactiveType === 'gaming-session') {
      return (
        <button
          type="button"
          onClick={() => setInteractiveActive((v) => !v)}
          data-testid="result-interactive-btn"
          className="mt-2.5 flex w-full items-center justify-center gap-2 rounded-xl py-2 text-[12px] font-semibold text-[#0b0e13] transition-opacity hover:opacity-95"
          style={{ backgroundColor: domain.accentHex }}
        >
          {interactiveActive ? (
            <>
              <Check className="h-3.5 w-3.5" />
              <span>Session Active · Coach Standing By</span>
            </>
          ) : (
            <>
              <Gamepad2 className="h-3.5 w-3.5" />
              <span>{result.interactiveLabel}</span>
            </>
          )}
        </button>
      );
    }

    return null;
  };

  return (
    <aside
      className="pointer-events-auto fixed inset-x-3 bottom-[168px] z-20 mx-auto max-h-[54vh] max-w-[480px] overflow-y-auto rounded-[22px] border border-white/12 bg-[#12151C]/96 p-4 shadow-[0_20px_50px_rgba(0,0,0,0.72)] studio-scroll lg:inset-x-auto lg:bottom-auto lg:right-6 lg:top-[82px] lg:max-h-[calc(100vh-230px)] lg:w-[390px]"
      data-testid="consumer-result-panel"
      aria-label={`${domain.name} assistant results`}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span
              className="h-2 w-2 shrink-0 rounded-full"
              style={{ backgroundColor: domain.accentHex }}
            />
            <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
              {domain.theme.assistantName}
            </span>
          </div>
          <h2 className="mt-0.5 text-[15px] font-semibold leading-snug text-white">
            {result.headline}
          </h2>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={onReplayHologram}
            className="flex h-7 w-7 items-center justify-center rounded-full border border-white/10 bg-[#1B1F29] text-slate-300 transition-colors hover:border-white/25 hover:text-white"
            title="Replay hologram rise"
            aria-label="Replay hologram rise"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex h-7 w-7 items-center justify-center rounded-full border border-white/10 bg-[#1B1F29] text-slate-300 transition-colors hover:border-white/25 hover:text-white"
            aria-label="Dismiss results"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Medical Clear Non-Diagnostic Disclaimer */}
      {result.disclaimer && (
        <div
          className="mt-2.5 flex items-start gap-2 rounded-xl border border-teal-400/30 bg-[#0E2426] px-2.5 py-2 text-[11px] leading-snug text-teal-100"
          data-testid="medical-disclaimer"
        >
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-300" />
          <span>{result.disclaimer}</span>
        </div>
      )}

      {/* Plain-Language Consumer Answer */}
      <p className="mt-2.5 text-[12.5px] leading-relaxed text-slate-200">
        {result.answer}
      </p>

      {/* 3 Compact Consumer Highlights */}
      <div className="mt-3 grid grid-cols-3 gap-1.5">
        {result.highlights.map((h) => (
          <div
            key={h.label}
            className="rounded-xl border border-white/8 bg-[#191D26] px-2 py-1.5"
          >
            <div className="truncate text-[10px] text-slate-400">{h.label}</div>
            <div className="mt-0.5 truncate text-[11.5px] font-semibold text-white">
              {h.value}
            </div>
          </div>
        ))}
      </div>

      {/* Real-Life Consumer Action Cards (Places, Google Maps, Tips, Tracks, Steps) */}
      <div className="mt-3 space-y-2">
        {result.items.map((item) => (
          <div
            key={item.id}
            className="rounded-2xl border border-white/8 bg-[#181C25] p-2.5"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[12.5px] font-semibold text-slate-100">
                  {item.title}
                </div>
                <p className="mt-0.5 text-[11.5px] leading-snug text-slate-400">
                  {item.subtitle}
                </p>
              </div>
              <span
                className="shrink-0 rounded-full px-2 py-0.5 text-[10.5px] font-semibold"
                style={{
                  backgroundColor: `${domain.accentHex}22`,
                  color: domain.accentHex,
                }}
              >
                {item.badge}
              </span>
            </div>

            <div className="mt-2 flex items-center justify-between gap-2">
              <span className="text-[11px] text-slate-400">{item.meta}</span>
              {item.mapsQuery && (
                <a
                  href={buildGoogleMapsUrl(item.mapsQuery)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-full border border-white/14 bg-[#222836] px-2.5 py-1 text-[11px] font-medium text-slate-100 transition-colors hover:border-white/30 hover:bg-[#2A3142]"
                >
                  <MapPin className="h-3 w-3" style={{ color: domain.accentHex }} />
                  <span>Google Maps</span>
                  <ExternalLink className="h-2.5 w-2.5 text-slate-400" />
                </a>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Interactive Action Button (Play Mix, Set Reminder, Launch Watch Party, Start Gaming Coach) */}
      {renderInteractiveAction()}

      {/* Smart Next-Step Follow-Ups */}
      <div className="mt-3 border-t border-white/8 pt-2.5">
        <div className="mb-1.5 text-[10.5px] font-medium text-slate-400">
          Next suggestions
        </div>
        <div className="flex flex-wrap gap-1.5">
          {result.followUps.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => onRunFollowUp(f)}
              className="rounded-full border border-white/10 bg-[#1B1F29] px-2.5 py-1 text-[11px] text-slate-200 transition-colors hover:border-white/25 hover:text-white"
            >
              {f}
            </button>
          ))}
        </div>
      </div>
    </aside>
  );
};

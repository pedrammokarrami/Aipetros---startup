import React, { useRef, useState } from 'react';
import {
  ArrowUp,
  AudioWaveform,
  Bone,
  Brain,
  Clapperboard,
  Compass,
  Disc3,
  Film,
  Gamepad2,
  Hospital,
  MapPin,
  Mic,
  MicOff,
  Monitor,
  PawPrint,
  Pill,
  Radar,
  Radio,
  Scale,
  Search,
  Sliders,
  Sparkles,
  Stethoscope,
  Ticket,
  Users,
  Utensils,
  Waves,
} from 'lucide-react';
import type {
  ConsumerDomainConfig,
  ConsumerTask,
  TaskIconKey,
} from '../startupPresets';
import type { GameriaSuggestionItem } from '../../gameria/GameriaMultiModeView';

interface ConsumerVoiceSearchDockProps {
  domain: ConsumerDomainConfig;
  activeTaskId: string | null;
  hasOpenResult: boolean;
  suggestions: string[];
  isListening: boolean;
  resetDraftNonce?: number;
  prefillPrompt?: { id: number; query: string } | null;
  onSetListening: (listening: boolean) => void;
  onQueryChange?: (value: string) => void;
  onSubmitQuery: (query: string) => void;
  onSelectTask: (task: ConsumerTask) => void;
  onSelectGameriaSuggestion?: (item: GameriaSuggestionItem) => void;
  onOpenHologramVoice?: () => void;
}

const TASK_ICONS: Record<TaskIconKey, React.FC<{ className?: string }>> = {
  stethoscope: Stethoscope,
  hospital: Hospital,
  pill: Pill,
  sparkles: Sparkles,
  ticket: Ticket,
  utensils: Utensils,
  users: Users,
  map: MapPin,
  scale: Scale,
  bone: Bone,
  audio: AudioWaveform,
  paw: PawPrint,
  disc: Disc3,
  waves: Waves,
  radio: Radio,
  sliders: Sliders,
  film: Film,
  compass: Compass,
  clapperboard: Clapperboard,
  monitor: Monitor,
  brain: Brain,
  gamepad: Gamepad2,
  radar: Radar,
  mic: Mic,
};

interface SpeechRecognitionAlternative {
  transcript: string;
}

interface SpeechRecognitionResult {
  0: SpeechRecognitionAlternative;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResult>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export const ConsumerVoiceSearchDock: React.FC<ConsumerVoiceSearchDockProps> = ({
  domain,
  activeTaskId,
  hasOpenResult,
  suggestions,
  isListening,
  resetDraftNonce = 0,
  prefillPrompt = null,
  onSetListening,
  onQueryChange,
  onSubmitQuery,
  onSelectTask,
  onSelectGameriaSuggestion,
  onOpenHologramVoice,
}) => {
  const [draft, setDraft] = useState('');
  const [voiceHint, setVoiceHint] = useState<string | null>(null);
  const [apiSuggestionItems, setApiSuggestionItems] = useState<GameriaSuggestionItem[]>([]);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const voiceTimeoutRef = useRef<number | null>(null);

  React.useEffect(() => {
    setDraft('');
    setApiSuggestionItems([]);
  }, [resetDraftNonce, domain.id]);

  React.useEffect(() => {
    if (domain.id !== 'gameria') {
      setApiSuggestionItems([]);
      return;
    }
    const q = draft.trim();
    if (q.length < 2) {
      setApiSuggestionItems([]);
      return;
    }
    const ctrl = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(`/api/v1/suggestions?q=${encodeURIComponent(q)}`, {
          signal: ctrl.signal,
        });
        if (!res.ok) return;
        const json = (await res.json()) as {
          data?: { items?: GameriaSuggestionItem[] };
        };
        if (!ctrl.signal.aborted && Array.isArray(json.data?.items)) {
          setApiSuggestionItems(json.data.items);
        }
      } catch {
        // ignore abort or transient network error
      }
    }, 110);
    return () => {
      window.clearTimeout(timer);
      ctrl.abort();
    };
  }, [draft, domain.id]);

  React.useEffect(() => {
    if (!prefillPrompt) return;
    setDraft(prefillPrompt.query);
    inputRef.current?.focus();
  }, [prefillPrompt]);

  const stopVoiceSession = () => {
    if (voiceTimeoutRef.current !== null) {
      window.clearTimeout(voiceTimeoutRef.current);
      voiceTimeoutRef.current = null;
    }
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore if already stopped
    }
    recognitionRef.current = null;
    onSetListening(false);
    setVoiceHint(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = draft.trim();
    if (!cleaned) return;
    stopVoiceSession();
    onSubmitQuery(cleaned);
    setDraft('');
  };

  const handleVoicePress = () => {
    if (onOpenHologramVoice) {
      stopVoiceSession();
      onOpenHologramVoice();
      return;
    }
    if (isListening) {
      stopVoiceSession();
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    const triggerGuidedVoiceSample = () => {
      const sample =
        suggestions[0] || domain.starterSuggestions[0] || domain.tasks[0].sampleQuery;
      onSetListening(true);
      setVoiceHint(`Heard: "${sample}"`);
      voiceTimeoutRef.current = window.setTimeout(() => {
        stopVoiceSession();
        onSubmitQuery(sample);
      }, 650);
    };

    if (!SpeechRec) {
      triggerGuidedVoiceSample();
      return;
    }

    let gotTranscript = false;
    const rec = new SpeechRec();
    rec.lang = 'en-US';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript?.trim();
      if (transcript) {
        gotTranscript = true;
        stopVoiceSession();
        onSubmitQuery(transcript);
      }
    };
    rec.onerror = () => {
      stopVoiceSession();
    };
    rec.onend = () => {
      if (!gotTranscript) {
        stopVoiceSession();
      }
    };
    recognitionRef.current = rec;
    onSetListening(true);
    setVoiceHint(`Listening for ${domain.shortName}… speak now`);
    try {
      rec.start();
      // Auto-release after 5s if no microphone stream is active
      voiceTimeoutRef.current = window.setTimeout(() => {
        if (!gotTranscript) {
          stopVoiceSession();
        }
      }, 5000);
    } catch {
      stopVoiceSession();
      triggerGuidedVoiceSample();
    }
  };

  const isGameriaMenu = domain.id === 'gameria' && !hasOpenResult;

  return (
    <section
      className={`pointer-events-none fixed inset-x-0 bottom-0 z-30 flex flex-col px-3 pb-4 safe-bottom sm:px-5 sm:pb-5 ${
        isGameriaMenu ? 'items-start' : 'items-center'
      }`}
      aria-label="Voice, text, and search assistant controls"
    >
      <div
        className={`pointer-events-auto flex w-full flex-col gap-2 ${
          isGameriaMenu ? 'max-w-[540px] sm:max-w-[560px]' : 'max-w-[660px]'
        }`}
      >
        {/* Voice Listening Status / Game-Style Staggered Suggestion Cards (>= 2 chars from live API) */}
        {(isListening || (!hasOpenResult && (!isGameriaMenu || apiSuggestionItems.length > 0))) && (
          <div
            className={
              isGameriaMenu
                ? 'flex flex-col items-start gap-2'
                : 'flex flex-wrap items-center justify-center gap-1.5'
            }
            data-testid="smart-suggestions"
          >
            {voiceHint && isListening ? (
              <div
                className="flex items-center gap-2 rounded-xl border bg-[#0b101b]/80 px-3.5 py-2 text-[12px] font-medium text-white backdrop-blur-xl"
                style={{ borderColor: `${domain.accentHex}88` }}
              >
                <AudioWaveform
                  className="h-3.5 w-3.5"
                  style={{ color: domain.accentHex }}
                />
                <span>{voiceHint}</span>
              </div>
            ) : isGameriaMenu ? (
              apiSuggestionItems.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    stopVoiceSession();
                    if (onSelectGameriaSuggestion) {
                      onSelectGameriaSuggestion(item);
                    } else {
                      onSubmitQuery(item.title);
                    }
                  }}
                  data-testid={`gameria-suggestion-card-${idx}`}
                  className="holo-action-btn group relative flex w-full max-w-[390px] items-center gap-3 overflow-hidden rounded-2xl border border-cyan-400/28 bg-gradient-to-r from-[#0a1020]/90 via-[#0e1629]/84 to-[#141b33]/78 px-3.5 py-2.5 text-left shadow-[0_12px_28px_rgba(0,0,0,0.48)] backdrop-blur-xl transition-all hover:border-cyan-400/65 hover:shadow-[0_0_26px_rgba(56,189,248,0.28)] active:scale-[0.99]"
                  style={{
                    animation: `gameriaStaggerIn 260ms cubic-bezier(0.22,1,0.36,1) ${idx * 85}ms both`,
                  }}
                >
                  {/* Rating / Tier Shield Badge */}
                  <div className="flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-xl border border-cyan-400/35 bg-gradient-to-b from-cyan-500/20 to-violet-500/20">
                    <span className="text-[13px] font-extrabold leading-none text-white">
                      {item.rating}
                    </span>
                    <span className="mt-0.5 text-[8px] font-bold tracking-wider text-cyan-300 uppercase">
                      PRO
                    </span>
                  </div>

                  {/* Card Details & Conditional Mode Badges */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-[10px] font-bold tracking-wider text-cyan-300 uppercase">
                        {item.gameName}
                      </span>
                      <span className="text-[10px] text-slate-500">•</span>
                      <span className="text-[10px] font-medium text-slate-400 uppercase">
                        {item.category}
                      </span>
                    </div>
                    <p className="mt-0.5 line-clamp-1 text-[12.5px] font-semibold text-white group-hover:text-cyan-100">
                      {item.title}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-1">
                      {item.modes.map((m) => (
                        <span
                          key={m}
                          className="rounded-md border border-white/12 bg-white/6 px-1.5 py-0.5 text-[9px] font-bold tracking-wider text-slate-200 uppercase"
                        >
                          {m}
                        </span>
                      ))}
                    </div>
                  </div>
                </button>
              ))
            ) : (
              suggestions.slice(0, 3).map((sug, idx) => (
                <button
                  key={`${sug}-${idx}`}
                  type="button"
                  onClick={() => {
                    stopVoiceSession();
                    onSubmitQuery(sug);
                  }}
                  className="max-w-full truncate rounded-full border border-white/10 bg-[#14171F]/94 px-3 py-1 text-[11.5px] text-slate-200 transition-colors hover:border-white/25 hover:bg-[#1D222E] hover:text-white"
                >
                  <span className="truncate">{sug}</span>
                </button>
              ))
            )}
          </div>
        )}

        {/* Primary Accessible Voice / Text / Search Bar */}
        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-2 rounded-[26px] border border-white/15 bg-[#0b101b]/76 p-2 shadow-[0_20px_48px_rgba(0,0,0,0.68)] backdrop-blur-xl"
          data-testid="voice-search-form"
        >
          <button
            type="button"
            onClick={handleVoicePress}
            data-testid="btn-voice-mic"
            aria-label={isListening ? 'Stop voice chat' : 'Start voice chat'}
            title={isListening ? 'Stop listening' : 'Speak to hologram assistant'}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[#0c0f14] shadow-[0_6px_18px_rgba(0,0,0,0.45)] transition-transform hover:scale-105 active:scale-95"
            style={{
              backgroundColor: isListening ? '#f43f5e' : domain.accentHex,
              color: isListening ? '#ffffff' : '#0b0e13',
            }}
          >
            {isListening ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
          </button>

          <div className="flex min-w-0 flex-1 items-center gap-2 px-1">
            <Search className="h-4 w-4 shrink-0 text-slate-400" />
            <input
              ref={inputRef}
              type="text"
              value={draft}
              onChange={(e) => {
                const next = e.target.value;
                setDraft(next);
                onQueryChange?.(next);
              }}
              placeholder={domain.placeholder}
              data-testid="consumer-search-input"
              className="h-10 w-full min-w-0 bg-transparent text-[13.5px] text-white placeholder:text-slate-400 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={!draft.trim()}
            data-testid="btn-submit-query"
            aria-label="Send request"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/12 bg-[#232836] text-white transition-colors hover:bg-[#2E3547] disabled:opacity-40"
          >
            <ArrowUp className="h-4 w-4" />
          </button>
        </form>

        {/* Consumer Quick-Action Pills (removed on AIGameria Command Arena for a clean stage) */}
        {!isGameriaMenu && (
          <div
            className="flex flex-wrap items-center justify-center gap-1.5"
            data-testid="domain-quick-tasks"
          >
            {domain.tasks.map((task) => {
              const Icon = TASK_ICONS[task.iconKey] ?? Sparkles;
              const isSelected = activeTaskId === task.id;
              return (
                <button
                  key={task.id}
                  type="button"
                  onClick={() => onSelectTask(task)}
                  data-testid={`task-btn-${task.id}`}
                  className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11.5px] font-medium transition-colors ${
                    isSelected
                      ? 'bg-[#222836] text-white'
                      : 'border-white/10 bg-[#14171F]/94 text-slate-300 hover:border-white/25 hover:text-white'
                  }`}
                  style={
                    isSelected
                      ? {
                          borderColor: domain.accentHex,
                          boxShadow: `0 0 0 1px ${domain.accentHex}33`,
                        }
                      : undefined
                  }
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{task.shortLabel}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
      <style>{`
        @keyframes gameriaStaggerIn {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes holoSweep {
          0% { transform: translateX(-120%) skewX(-18deg); }
          100% { transform: translateX(220%) skewX(-18deg); }
        }
        .holo-action-btn::after {
          content: '';
          position: absolute;
          inset: 0;
          width: 45%;
          background: linear-gradient(90deg, transparent, rgba(56,189,248,0.18), rgba(167,139,250,0.18), transparent);
          animation: holoSweep 3.4s ease-in-out infinite;
          pointer-events: none;
        }
      `}</style>
    </section>
  );
};

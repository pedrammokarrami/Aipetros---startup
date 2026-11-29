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

interface ConsumerVoiceSearchDockProps {
  domain: ConsumerDomainConfig;
  activeTaskId: string | null;
  hasOpenResult: boolean;
  suggestions: string[];
  isListening: boolean;
  resetDraftNonce?: number;
  onSetListening: (listening: boolean) => void;
  onQueryChange?: (value: string) => void;
  onSubmitQuery: (query: string) => void;
  onSelectTask: (task: ConsumerTask) => void;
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
  onSetListening,
  onQueryChange,
  onSubmitQuery,
  onSelectTask,
}) => {
  const [draft, setDraft] = useState('');
  const [voiceHint, setVoiceHint] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const voiceTimeoutRef = useRef<number | null>(null);

  React.useEffect(() => {
    setDraft('');
  }, [resetDraftNonce, domain.id]);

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

  return (
    <section
      className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex flex-col items-center px-3 pb-4 safe-bottom sm:px-5 sm:pb-5"
      aria-label="Voice, text, and search assistant controls"
    >
      <div className="pointer-events-auto flex w-full max-w-[660px] flex-col gap-2">
        {/* Voice Listening Status / Smart Instant Suggestions (hidden when Result Panel already displays follow-ups) */}
        {(isListening || !hasOpenResult) && (
          <div className="flex flex-wrap items-center justify-center gap-1.5" data-testid="smart-suggestions">
            {voiceHint && isListening ? (
              <div
                className="flex items-center gap-2 rounded-full border bg-[#151922]/96 px-3.5 py-1.5 text-[12px] font-medium text-white"
                style={{ borderColor: `${domain.accentHex}88` }}
              >
                <AudioWaveform
                  className="h-3.5 w-3.5"
                  style={{ color: domain.accentHex }}
                />
                <span>{voiceHint}</span>
              </div>
            ) : (
              suggestions.slice(0, 3).map((sug) => (
                <button
                  key={sug}
                  type="button"
                  onClick={() => {
                    stopVoiceSession();
                    onSubmitQuery(sug);
                  }}
                  className="max-w-full truncate rounded-full border border-white/10 bg-[#14171F]/94 px-3 py-1 text-[11.5px] text-slate-200 transition-colors hover:border-white/25 hover:bg-[#1D222E] hover:text-white"
                >
                  {sug}
                </button>
              ))
            )}
          </div>
        )}

        {/* Primary Accessible Voice / Text / Search Bar */}
        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-2 rounded-[26px] border border-white/14 bg-[#12151C]/96 p-2 shadow-[0_20px_48px_rgba(0,0,0,0.68)]"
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

        {/* Consumer Quick-Action Pills (tailored exclusively to active domain) */}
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
      </div>
    </section>
  );
};

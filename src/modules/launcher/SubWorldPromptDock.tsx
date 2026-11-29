import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowUp,
  ArrowUpRight,
  AudioWaveform,
  ExternalLink,
  MapPin,
  Mic,
  MicOff,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { SPRINGS } from '../../motion/transitions';
import {
  buildGoogleMapsUrl,
  executeConsumerRequest,
  getDomainConfig,
  type ConsumerExecutionResult,
  type DomainId,
} from '../isometric/startupPresets';
import {
  getDomainLauncherBundle,
  getLauncherStrings,
  getSubViewQuickPrompts,
  type LauncherLocaleStrings,
  type WorldDestinationKind,
} from './worldLauncherConfig';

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

interface SubWorldPromptDockProps {
  domainId: DomainId;
  destination: WorldDestinationKind;
  externalPrompt?: { id: number; query: string } | null;
  strings?: Partial<LauncherLocaleStrings>;
  onOpenResultInRoom: (result: ConsumerExecutionResult) => void;
  compact?: boolean;
}

export const SubWorldPromptDock: React.FC<SubWorldPromptDockProps> = ({
  domainId,
  destination,
  externalPrompt,
  strings: stringOverrides,
  onOpenResultInRoom,
  compact = false,
}) => {
  const domain = getDomainConfig(domainId);
  const bundle = getDomainLauncherBundle(domainId);
  const copy = getLauncherStrings(stringOverrides);
  const quickPrompts = getSubViewQuickPrompts(domainId, destination);

  const [draft, setDraft] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [voiceHint, setVoiceHint] = useState<string | null>(null);
  const [result, setResult] = useState<ConsumerExecutionResult | null>(null);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const voiceTimeoutRef = useRef<number | null>(null);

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
    setIsListening(false);
    setVoiceHint(null);
  };

  useEffect(() => {
    return () => {
      stopVoiceSession();
    };
  }, []);

  // Reset open result when domain/sub-view changes
  useEffect(() => {
    setResult(null);
    setDraft('');
  }, [domainId, destination]);

  const runPrompt = (query: string) => {
    const cleaned = query.trim();
    if (!cleaned) return;
    stopVoiceSession();
    const execution = executeConsumerRequest(cleaned, domainId);
    setResult(execution);
  };

  // Triggered when a user clicks an in-subview action button (e.g., "Ask ARIA about this spot")
  useEffect(() => {
    if (externalPrompt && externalPrompt.query.trim()) {
      runPrompt(externalPrompt.query);
    }
  }, [externalPrompt?.id]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = draft.trim();
    if (!cleaned) return;
    runPrompt(cleaned);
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

    const runGuidedVoice = () => {
      const sample = quickPrompts[0] ?? domain.starterSuggestions[0];
      setIsListening(true);
      setVoiceHint(`Heard: "${sample}"`);
      voiceTimeoutRef.current = window.setTimeout(() => {
        stopVoiceSession();
        runPrompt(sample);
      }, 600);
    };

    if (!SpeechRec) {
      runGuidedVoice();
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
        runPrompt(transcript);
      }
    };
    rec.onerror = () => stopVoiceSession();
    rec.onend = () => {
      if (!gotTranscript) stopVoiceSession();
    };
    recognitionRef.current = rec;
    setIsListening(true);
    setVoiceHint(`Listening for ${bundle.personaCode}… speak now`);
    try {
      rec.start();
      voiceTimeoutRef.current = window.setTimeout(() => {
        if (!gotTranscript) stopVoiceSession();
      }, 5000);
    } catch {
      stopVoiceSession();
      runGuidedVoice();
    }
  };

  const visiblePrompts = result?.followUps?.length ? result.followUps.slice(0, 3) : quickPrompts;

  return (
    <div
      className={`relative z-20 border-t border-white/[0.08] bg-[#090D16]/96 ${
        compact ? 'px-3 py-2.5' : 'px-4 py-3 safe-bottom sm:px-8'
      }`}
      data-testid="subworld-prompt-dock"
      data-prompt-domain={domainId}
    >
      {/* Subtle Domain Specular Hairline */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[1px]"
        style={{
          background: `linear-gradient(90deg, transparent 10%, ${domain.accentHex}66 50%, transparent 90%)`,
        }}
      />

      <div className="mx-auto w-full max-w-[1040px]">
        {/* Inline Actionable Dark-Glass AI Result Sheet */}
        <AnimatePresence>
          {result && (
            <motion.section
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              transition={SPRINGS.sheet}
              data-testid="subworld-ai-result"
              aria-label={`${bundle.personaCode} assistant response`}
              className="mb-3 max-h-[42dvh] overflow-y-auto rounded-[22px] border border-white/14 bg-[#101624]/98 p-4 shadow-[0_22px_54px_rgba(0,0,0,0.68)]"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.12em] text-slate-400">
                    <Sparkles className="h-3.5 w-3.5 shrink-0" style={{ color: domain.accentHex }} />
                    <span style={{ color: domain.accentHex }}>{bundle.personaCode}</span>
                    <span aria-hidden="true">·</span>
                    <span className="truncate">{domain.theme.assistantName}</span>
                  </div>
                  <h3 className="mt-1 text-[15.5px] font-semibold leading-snug text-white">
                    {result.headline}
                  </h3>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onOpenResultInRoom(result)}
                    data-testid="subworld-open-result-in-room-btn"
                    className="flex h-8 items-center gap-1 whitespace-nowrap rounded-full border border-white/14 bg-white/[0.06] px-3 text-[11.5px] font-medium text-white transition-colors hover:border-white/28 hover:bg-white/[0.12]"
                  >
                    <span>{copy.openInRoomLabel}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" style={{ color: domain.accentHex }} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setResult(null)}
                    aria-label="Close assistant response"
                    data-testid="subworld-result-close-btn"
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-white/12 bg-white/[0.05] text-slate-300 transition-colors hover:border-white/25 hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {result.disclaimer && (
                <div className="mt-2.5 flex items-start gap-2 rounded-xl border border-teal-400/30 bg-[#0D2326] px-3 py-2 text-[11.5px] leading-snug text-teal-100">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-300" />
                  <span>{result.disclaimer}</span>
                </div>
              )}

              <p className="mt-2 text-[13px] leading-relaxed text-slate-200">{result.answer}</p>

              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
                {result.items.slice(0, 3).map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col justify-between rounded-2xl border border-white/[0.09] bg-[#161D2E]/95 p-3"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-[12.5px] font-semibold text-white">{item.title}</p>
                        <span
                          className="shrink-0 text-[10.5px] font-semibold"
                          style={{ color: domain.accentHex }}
                        >
                          {item.badge}
                        </span>
                      </div>
                      <p className="mt-1 text-[11.5px] leading-snug text-slate-400">
                        {item.subtitle}
                      </p>
                    </div>
                    <div className="mt-2 flex items-center justify-between gap-2 pt-1 text-[11px] text-slate-400">
                      <span className="truncate">{item.meta}</span>
                      {item.mapsQuery && (
                        <a
                          href={buildGoogleMapsUrl(item.mapsQuery)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex shrink-0 items-center gap-1 font-medium text-slate-100 hover:underline"
                        >
                          <MapPin className="h-3 w-3" style={{ color: domain.accentHex }} />
                          <span>Maps</span>
                          <ExternalLink className="h-2.5 w-2.5" />
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </motion.section>
          )}
        </AnimatePresence>

        {/* Sub-View Tailored Quick Prompts Row */}
        <div
          className="mb-2 flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar"
          data-testid="subworld-quick-prompts"
        >
          {voiceHint && isListening ? (
            <div
              className="flex items-center gap-2 rounded-full border bg-[#141A28] px-3.5 py-1 text-[12px] font-medium text-white"
              style={{ borderColor: `${domain.accentHex}88` }}
            >
              <AudioWaveform className="h-3.5 w-3.5" style={{ color: domain.accentHex }} />
              <span>{voiceHint}</span>
            </div>
          ) : (
            visiblePrompts.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => runPrompt(prompt)}
                className="shrink-0 rounded-full border border-white/10 bg-[#121724] px-3 py-1 text-[11.5px] font-medium text-slate-200 transition-colors hover:border-white/26 hover:bg-[#1A2133] hover:text-white"
              >
                {prompt}
              </button>
            ))
          )}
        </div>

        {/* Connected Domain Voice / Text Prompt Bar */}
        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-2 rounded-[22px] border border-white/14 bg-[#111622]/96 p-1.5 shadow-[0_14px_36px_rgba(0,0,0,0.5)]"
          data-testid="subworld-voice-form"
        >
          <button
            type="button"
            onClick={handleVoicePress}
            data-testid="subworld-voice-mic-btn"
            aria-label={isListening ? 'Stop voice prompt' : `Speak to ${bundle.personaCode}`}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-transform hover:scale-105 active:scale-95"
            style={{
              backgroundColor: isListening ? '#f43f5e' : domain.accentHex,
              color: isListening ? '#ffffff' : '#080B12',
            }}
          >
            {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
          </button>

          <div className="flex min-w-0 flex-1 items-center gap-2 px-1">
            <Search className="h-4 w-4 shrink-0 text-slate-400" />
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={`Ask ${bundle.personaCode} (${domain.shortName})… ${domain.placeholder}`}
              data-testid="subworld-prompt-input"
              className="h-9 w-full min-w-0 bg-transparent text-[13px] text-white placeholder:text-slate-400 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={!draft.trim()}
            data-testid="subworld-prompt-submit-btn"
            aria-label={`Send prompt to ${bundle.personaCode}`}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/12 bg-[#1E2636] text-white transition-colors hover:bg-[#2A3449] disabled:opacity-40"
          >
            <ArrowUp className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );
};

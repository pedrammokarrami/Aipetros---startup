import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  AudioWaveform,
  Check,
  ChevronDown,
  Compass,
  ExternalLink,
  Globe,
  Layers,
  LayoutGrid,
  MapPin,
  Mic,
  MicOff,
  RefreshCw,
  Search,
  Sparkles,
  Upload,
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
  EXPLORER_LANGUAGES,
  buildExternalExplorerUrl,
  filterExplorerNodes,
  getDomainExplorerConfig,
  type ExplorerLangCode,
  type ExplorerNodeItem,
} from './nodeExplorerConfig';
import { AigameriaWorkspace } from './AigameriaWorkspace';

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

interface DomainNodeExplorerProps {
  domainId: DomainId;
  initialQuery: string;
  onReturnToRoom: () => void;
  onOpenWorlds: () => void;
  onLaunchResultInRoom: (result: ConsumerExecutionResult) => void;
}

export const DomainNodeExplorer: React.FC<DomainNodeExplorerProps> = ({
  domainId,
  initialQuery,
  onReturnToRoom,
  onOpenWorlds,
  onLaunchResultInRoom,
}) => {
  const config = getDomainExplorerConfig(domainId);
  const domain = getDomainConfig(domainId);

  // ============================================================================
  // EXTERNAL LIVE SITE MODE (e.g. AIGameria -> https://aigameria.com)
  // Any domain can switch to this mode via a single `externalUrl` config flag.
  // ============================================================================
  const [iframeReloadKey, setIframeReloadKey] = useState(0);
  const [embedStatus, setEmbedStatus] = useState<'checking' | 'embeddable' | 'blocked'>('checking');
  const [forceEmbed, setForceEmbed] = useState(false);
  const [externalQuery, setExternalQuery] = useState(initialQuery);

  // ============================================================================
  // NATIVE NODE EXPLORER STATE (Medical, Travel, Pet, Music, Video)
  // ============================================================================
  const [query, setQuery] = useState(initialQuery);
  const [primaryCategory, setPrimaryCategory] = useState(config.allPrimaryLabel);
  const [subFilter, setSubFilter] = useState('All');
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(
    config.nodes[0]?.id ?? null,
  );
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);
  const [langCode, setLangCode] = useState<ExplorerLangCode>('en');
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [inlineResult, setInlineResult] = useState<ConsumerExecutionResult | null>(null);
  const [scanNotice, setScanNotice] = useState<string | null>(null);
  const [isListening, setIsListening] = useState(false);

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const voiceTimerRef = useRef<number | null>(null);

  // Probe external URL frame policy when domain uses externalUrl (prevents blank white CSP frames)
  useEffect(() => {
    if (!config.externalUrl) return;
    let cancelled = false;
    setEmbedStatus('checking');
    setForceEmbed(false);
    fetch(`/api/check-embed?url=${encodeURIComponent(config.externalUrl)}`)
      .then((res) => (res.ok ? res.json() : { embeddable: false }))
      .then((data: { embeddable?: boolean }) => {
        if (!cancelled) {
          setEmbedStatus(data.embeddable ? 'embeddable' : 'blocked');
        }
      })
      .catch(() => {
        if (!cancelled) setEmbedStatus('blocked');
      });
    return () => {
      cancelled = true;
    };
  }, [config.externalUrl, domainId]);

  // Auto-focus carried-over query input seamlessly on mount
  useEffect(() => {
    if (config.externalUrl) return;
    const id = window.setTimeout(() => {
      const el = searchInputRef.current;
      if (el) {
        el.focus();
        const len = el.value.length;
        el.setSelectionRange(len, len);
      }
    }, 90);
    return () => window.clearTimeout(id);
  }, [config.externalUrl, domainId]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (langMenuOpen) {
          setLangMenuOpen(false);
        } else if (inlineResult) {
          setInlineResult(null);
        } else if (mobileDetailOpen) {
          setMobileDetailOpen(false);
        } else {
          onReturnToRoom();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [langMenuOpen, inlineResult, mobileDetailOpen, onReturnToRoom]);

  const stopVoice = () => {
    if (voiceTimerRef.current !== null) {
      window.clearTimeout(voiceTimerRef.current);
      voiceTimerRef.current = null;
    }
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore
    }
    recognitionRef.current = null;
    setIsListening(false);
  };

  useEffect(() => () => stopVoice(), []);

  const filteredNodes = useMemo(
    () =>
      filterExplorerNodes(
        config.nodes,
        primaryCategory,
        config.allPrimaryLabel,
        subFilter,
        query,
      ),
    [config.nodes, primaryCategory, config.allPrimaryLabel, subFilter, query],
  );

  const activeNode: ExplorerNodeItem | null =
    filteredNodes.find((n) => n.id === selectedNodeId) ?? filteredNodes[0] ?? null;

  const activeLanguage =
    EXPLORER_LANGUAGES.find((l) => l.code === langCode) ?? EXPLORER_LANGUAGES[0];

  const handleRunNodeWithGuide = (node: ExplorerNodeItem, openInRoom = false) => {
    const exec = executeConsumerRequest(node.actionQuery, domainId);
    if (openInRoom) {
      onLaunchResultInRoom(exec);
      return;
    }
    setInlineResult(exec);
  };

  const handleVoiceMic = () => {
    if (isListening) {
      stopVoice();
      return;
    }
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    const runGuidedFallback = () => {
      const sample = activeNode?.title.replace(/-/g, ' ') || domain.starterSuggestions[0];
      setIsListening(true);
      voiceTimerRef.current = window.setTimeout(() => {
        stopVoice();
        setQuery(sample);
        setInlineResult(executeConsumerRequest(sample, domainId));
      }, 650);
    };

    if (!SpeechRec) {
      runGuidedFallback();
      return;
    }

    let gotResult = false;
    const rec = new SpeechRec();
    rec.lang = 'en-US';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (event) => {
      const text = event.results[0]?.[0]?.transcript?.trim();
      if (text) {
        gotResult = true;
        stopVoice();
        setQuery(text);
        setInlineResult(executeConsumerRequest(text, domainId));
      }
    };
    rec.onerror = () => stopVoice();
    rec.onend = () => {
      if (!gotResult) stopVoice();
    };
    recognitionRef.current = rec;
    setIsListening(true);
    try {
      rec.start();
      voiceTimerRef.current = window.setTimeout(() => {
        if (!gotResult) stopVoice();
      }, 5000);
    } catch {
      stopVoice();
      runGuidedFallback();
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setScanNotice(`Analyzed "${file.name}" with ${config.personaCode}`);
    const exec = executeConsumerRequest(
      `Analyze uploaded file "${file.name}" for ${domain.shortName} guidance`,
      domainId,
    );
    setInlineResult(exec);
    e.target.value = '';
  };

  if (domainId === 'gameria') {
    return (
      <motion.section
        key="unified-aigameria-workspace"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 10 }}
        transition={{ duration: 0.26 }}
        className="fixed inset-0 z-40 flex flex-col bg-[#06080c] text-slate-100"
      >
        <AigameriaWorkspace
          initialQuery={initialQuery}
          onReturnToRoom={onReturnToRoom}
          onOpenWorlds={onOpenWorlds}
        />
      </motion.section>
    );
  }

  // ============================================================================
  // RENDER EXTERNAL LIVE SITE VIEW (if configured via externalUrl)
  // ============================================================================
  const liveExternalUrl = buildExternalExplorerUrl(config.externalUrl, externalQuery);

  if (config.externalUrl && liveExternalUrl) {
    const showLiveIframe = embedStatus === 'embeddable' || forceEmbed;
    const hostname = (() => {
      try {
        return new URL(config.externalUrl).hostname;
      } catch {
        return config.externalUrl;
      }
    })();

    return (
      <motion.section
        key={`external-explorer-${domainId}`}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.28 }}
        data-testid="external-explorer-view"
        data-external-url={liveExternalUrl}
        data-embed-status={embedStatus}
        className="fixed inset-0 z-40 flex flex-col bg-[#06090F] text-slate-100"
      >
        {/* Sleek Persistent Floating Top Back Bar */}
        <header className="relative z-20 flex items-center justify-between gap-2 border-b border-white/[0.09] bg-[#080C14]/96 px-3 py-2.5 sm:px-5">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={onReturnToRoom}
              data-testid="explorer-back-room-btn"
              className="flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-white/14 bg-[#121826] px-3.5 text-[12px] font-medium text-white transition-colors hover:border-[#38BDF8]/60 hover:bg-[#172034]"
            >
              <ArrowLeft className="h-3.5 w-3.5 shrink-0 text-[#38BDF8]" />
              <span>Back to 3D Room</span>
            </button>

            <button
              type="button"
              onClick={onOpenWorlds}
              data-testid="explorer-open-worlds-btn"
              className="hidden h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-white/10 bg-white/[0.04] px-3 text-[12px] font-medium text-slate-200 transition-colors hover:border-white/25 hover:text-white sm:flex"
            >
              <LayoutGrid className="h-3.5 w-3.5 text-[#38BDF8]" />
              <span>Worlds</span>
            </button>

            <div className="hidden min-w-0 items-center gap-2 pl-1 md:flex">
              <span className="text-[11px] font-semibold tracking-[0.14em] text-[#38BDF8]">
                {config.brandTitle}
              </span>
              <span className="text-slate-600">·</span>
              <span className="truncate font-mono text-[11.5px] text-slate-400">
                q=&quot;{externalQuery.trim()}&quot;
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {showLiveIframe && (
              <button
                type="button"
                onClick={() => setIframeReloadKey((k) => k + 1)}
                aria-label="Reload live explorer"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-slate-300 transition-colors hover:border-white/25 hover:text-white"
              >
                <RefreshCw className="h-3.5 w-3.5" />
              </button>
            )}

            <a
              href={liveExternalUrl}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="external-explorer-direct-link"
              className="flex h-9 items-center gap-1.5 whitespace-nowrap rounded-full border border-[#38BDF8]/35 bg-[#0F2436] px-3.5 text-[12px] font-medium text-[#7DD3FC] transition-colors hover:border-[#38BDF8]/70 hover:text-white"
            >
              <span>{hostname}</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </header>

        {/* Full-Viewport Seamless Live External Site Container */}
        <div className="relative flex-1 bg-[#06090F]">
          {embedStatus === 'checking' && !forceEmbed ? (
            <div className="flex h-full flex-col items-center justify-center px-6 text-center">
              <div className="h-9 w-9 animate-spin rounded-full border-2 border-[#38BDF8]/25 border-t-[#38BDF8]" />
              <p className="mt-3 text-[13px] text-slate-300">
                Connecting to live <span className="font-mono text-white">{hostname}</span>…
              </p>
            </div>
          ) : showLiveIframe ? (
            <iframe
              key={`${liveExternalUrl}-${iframeReloadKey}`}
              src={liveExternalUrl}
              title={`${config.brandTitle} Live Explorer`}
              data-testid="external-explorer-iframe"
              onError={() => {
                setForceEmbed(false);
                setEmbedStatus('blocked');
              }}
              allow="microphone; clipboard-read; clipboard-write; fullscreen"
              className="h-full w-full border-0 bg-[#06090F]"
            />
          ) : (
            <div
              data-testid="external-explorer-fallback"
              className="relative flex h-full flex-col items-center justify-center overflow-hidden px-5 text-center"
              style={{
                backgroundImage:
                  'linear-gradient(rgba(56,189,248,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(56,189,248,0.04) 1px, transparent 1px)',
                backgroundSize: '36px 36px',
              }}
            >
              <div className="pointer-events-none absolute top-1/4 h-64 w-[520px] rounded-full bg-[#10B6FF]/10 blur-3xl" />

              <div className="relative w-full max-w-lg rounded-[28px] border border-white/[0.12] bg-[#0B111C]/96 p-6 text-left shadow-[0_28px_72px_rgba(0,0,0,0.75)] sm:p-7">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#38BDF8]">
                    LIVE EXTERNAL EXPLORER
                  </span>
                  <span className="rounded-full border border-[#38BDF8]/30 bg-[#0A1D2B] px-2.5 py-0.5 font-mono text-[10.5px] text-[#7DD3FC]">
                    {hostname}
                  </span>
                </div>

                <h2 className="mt-2.5 text-[22px] font-bold tracking-[-0.02em] text-white">
                  {config.brandTitle}
                </h2>
                <p className="mt-2 text-[13.5px] leading-relaxed text-slate-300">
                  <span className="font-mono text-white">{hostname}</span> enforces a strict frame-security header (<span className="font-mono text-[12px] text-slate-200">frame-ancestors &apos;none&apos;</span>) that prevents browsers from embedding it inside an iframe. Launch the live external site directly with your query preserved.
                </p>

                {/* Live Query Input carried over from 3D room */}
                <div className="mt-4 flex h-11 items-center gap-2.5 rounded-full border border-white/[0.12] bg-[#070B12] px-4 focus-within:border-[#38BDF8]/70">
                  <Search className="h-4 w-4 shrink-0 text-slate-400" />
                  <input
                    type="text"
                    value={externalQuery}
                    onChange={(e) => setExternalQuery(e.target.value)}
                    placeholder="Refine query for aigameria.com…"
                    data-testid="external-explorer-query-input"
                    className="h-full w-full min-w-0 bg-transparent text-[13.5px] text-white placeholder:text-slate-500 focus:outline-none"
                  />
                </div>

                <p className="mt-2 truncate font-mono text-[11px] text-slate-400">
                  Target URL: {liveExternalUrl}
                </p>

                <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
                  <a
                    href={liveExternalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-testid="external-explorer-open-primary"
                    className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#38C6FF] to-[#1AA7F5] px-5 py-3 text-[13.5px] font-semibold text-[#04111B] shadow-[0_12px_30px_rgba(26,167,245,0.38)] transition-transform hover:brightness-105 active:scale-[0.99]"
                  >
                    <span>Open AIGameria.com directly</span>
                    <ExternalLink className="h-4 w-4" />
                  </a>

                  <button
                    type="button"
                    onClick={onReturnToRoom}
                    className="flex items-center justify-center gap-1.5 rounded-2xl border border-white/14 bg-white/[0.05] px-4 py-3 text-[13px] font-medium text-slate-200 transition-colors hover:border-white/28 hover:text-white"
                  >
                    <ArrowLeft className="h-4 w-4 text-[#38BDF8]" />
                    <span>3D Room</span>
                  </button>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-white/[0.08] pt-3.5 text-[11.5px] text-slate-400">
                  <span>Using a frame-allowed browser?</span>
                  <button
                    type="button"
                    onClick={() => setForceEmbed(true)}
                    className="font-medium text-[#38BDF8] hover:underline"
                  >
                    Try Embedded Frame
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </motion.section>
    );
  }

  // ============================================================================
  // RENDER NATIVE DARK-GLASS NODE EXPLORER (Matched to aigameria.com)
  // ============================================================================
  const renderNodeDetailCard = (node: ExplorerNodeItem, isMobileSheet = false) => (
    <div
      data-testid="explorer-node-detail"
      className={`flex flex-col overflow-hidden rounded-[26px] border border-white/[0.11] bg-[#0B1018]/98 p-5 shadow-[0_24px_60px_rgba(0,0,0,0.72)] ${
        isMobileSheet ? 'max-h-[78dvh] overflow-y-auto' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-[11.5px]">
            <span className="font-mono font-semibold uppercase tracking-wider text-[#22B8FF]">
              {node.category}
            </span>
            <span className="text-slate-600">·</span>
            <span className="font-mono text-slate-400">{node.code}</span>
            <span className="text-slate-600">·</span>
            <span className="truncate text-slate-400">{node.durationOrMeta}</span>
          </div>
          <h3 className="mt-1.5 text-[22px] font-semibold tracking-[-0.02em] text-white">
            {node.title}
          </h3>
        </div>

        <button
          type="button"
          onClick={() => {
            if (isMobileSheet) setMobileDetailOpen(false);
            else setInlineResult(null);
          }}
          aria-label="Close detail brief"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/12 bg-white/[0.04] text-slate-400 transition-colors hover:border-white/28 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <p className="mt-2.5 text-[13.5px] leading-relaxed text-slate-300">{node.summary}</p>

      {/* 3 Compact Tactical Utility Buttons (Matching aigameria.com desktop right card) */}
      <div className="mt-4 grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={onReturnToRoom}
          className="flex flex-col items-center justify-center gap-1 rounded-2xl border border-white/[0.1] bg-[#101723] px-2 py-2.5 text-[11.5px] font-medium text-slate-200 transition-colors hover:border-[#38BDF8]/50 hover:text-white"
        >
          <Layers className="h-4 w-4 text-[#22B8FF]" />
          <span className="truncate">{config.stageButtonLabel}</span>
        </button>

        <button
          type="button"
          onClick={() => handleRunNodeWithGuide(node, false)}
          data-testid="explorer-node-run-guide-btn"
          className="flex flex-col items-center justify-center gap-1 rounded-2xl border border-white/[0.1] bg-[#101723] px-2 py-2.5 text-[11.5px] font-medium text-slate-200 transition-colors hover:border-[#38BDF8]/50 hover:text-white"
        >
          <Sparkles className="h-4 w-4 text-[#F59E0B]" />
          <span>Ask {config.personaCode}</span>
        </button>

        {node.mapsQuery ? (
          <a
            href={buildGoogleMapsUrl(node.mapsQuery)}
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-col items-center justify-center gap-1 rounded-2xl border border-white/[0.1] bg-[#101723] px-2 py-2.5 text-[11.5px] font-medium text-slate-200 transition-colors hover:border-[#38BDF8]/50 hover:text-white"
          >
            <MapPin className="h-4 w-4 text-[#34D399]" />
            <span>Maps</span>
          </a>
        ) : (
          <button
            type="button"
            onClick={onOpenWorlds}
            className="flex flex-col items-center justify-center gap-1 rounded-2xl border border-white/[0.1] bg-[#101723] px-2 py-2.5 text-[11.5px] font-medium text-slate-200 transition-colors hover:border-[#38BDF8]/50 hover:text-white"
          >
            <LayoutGrid className="h-4 w-4 text-[#34D399]" />
            <span>Worlds</span>
          </button>
        )}
      </div>

      {/* Actionable Pathway Steps */}
      <div className="mt-4 space-y-2 border-t border-white/[0.08] pt-4">
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">
          Action Pathway
        </p>
        <ol className="space-y-2">
          {node.steps.map((step, i) => (
            <li
              key={step}
              className="flex items-start gap-2.5 rounded-xl border border-white/[0.06] bg-[#0F1521] px-3 py-2 text-[12.5px] leading-snug text-slate-200"
            >
              <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#10B6FF]/15 font-mono text-[10px] font-semibold text-[#38BDF8]">
                {i + 1}
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
      </div>

      {/* Signature Glowing Sky-Blue Primary CTA */}
      <button
        type="button"
        onClick={() => handleRunNodeWithGuide(node, true)}
        data-testid="explorer-node-launch-room-btn"
        className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#38C6FF] to-[#1AA7F5] px-5 py-3 text-[13.5px] font-semibold text-[#04111B] shadow-[0_12px_30px_rgba(26,167,245,0.4)] transition-transform hover:brightness-105 active:scale-[0.99]"
      >
        <span>{config.primaryCtaLabel}</span>
        <ArrowRight className="h-4 w-4" />
      </button>
    </div>
  );

  return (
    <motion.section
      key={`native-explorer-${domainId}`}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 8 }}
      transition={SPRINGS.sheet}
      data-testid="native-node-explorer"
      data-explorer-domain={domainId}
      className="fixed inset-0 z-40 flex flex-col overflow-hidden bg-[#06090F] text-slate-100"
    >
      {/* Subtle Top Cyan-Obsidian Atmospheric Glow */}
      <div className="pointer-events-none absolute -top-24 left-1/2 h-56 w-[620px] -translate-x-1/2 rounded-full bg-[#10B6FF]/10 blur-3xl" />

      {/* Top Header (Matched to aigameria.com) */}
      <header className="relative z-20 mx-auto w-full max-w-[1380px] px-4 pt-3.5 pb-2.5 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          {/* Left: Back to 3D Room + Bold Domain Title */}
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={onReturnToRoom}
              data-testid="explorer-back-room-btn"
              aria-label="Back to 3D Room"
              className="flex h-8.5 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-white/12 bg-[#0E141F] px-2.5 text-[12px] font-medium text-slate-200 transition-colors hover:border-[#38BDF8]/60 hover:text-white sm:h-9 sm:px-3"
            >
              <ArrowLeft className="h-3.5 w-3.5 text-[#38BDF8]" />
              <span className="hidden sm:inline">3D Room</span>
            </button>

            <h1 className="truncate text-[16px] font-bold tracking-[0.04em] text-white sm:text-[20px]">
              {config.brandTitle}
            </h1>
          </div>

          {/* Center Search Bar (Desktop inline; Mobile wraps cleanly to row 2) */}
          <div className="order-3 w-full md:order-2 md:max-w-[460px] md:flex-1">
            <div className="flex h-11 items-center gap-2.5 rounded-full border border-white/[0.12] bg-[#0C121C] px-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] focus-within:border-[#38BDF8]/70">
              <Search className="h-4 w-4 shrink-0 text-slate-400" />
              <input
                ref={searchInputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={config.searchPlaceholder}
                data-testid="explorer-search-input"
                className="h-full w-full min-w-0 bg-transparent text-[13.5px] text-white placeholder:text-slate-500 focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    searchInputRef.current?.focus();
                  }}
                  aria-label="Clear search query"
                  data-testid="explorer-search-clear-btn"
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/[0.08] text-slate-300 hover:bg-white/[0.15] hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Right: Version Pill + Context Badge + Language Selector */}
          <div className="order-2 flex shrink-0 items-center gap-1.5 sm:gap-2 md:order-3">
            <span className="rounded-full border border-[#38BDF8]/30 bg-[#0A1D2B] px-2 py-1 font-mono text-[10.5px] font-semibold text-[#5DD5FF] sm:px-2.5 sm:text-[11px]">
              {config.versionBadge}
            </span>

            <button
              type="button"
              onClick={onOpenWorlds}
              data-testid="explorer-context-badge-btn"
              title="Open Spatial Worlds menu"
              className="hidden h-9 items-center gap-1.5 rounded-full border border-white/14 bg-[#0E141F] px-2.5 text-[11px] font-semibold text-white transition-colors hover:border-white/30 sm:flex"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-full border border-white/15 bg-[#161F2F] font-mono text-[9px] tracking-tight text-slate-200">
                {config.contextBadge}
              </span>
              <span className="pr-1">Worlds</span>
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setLangMenuOpen((v) => !v)}
                data-testid="explorer-lang-btn"
                aria-expanded={langMenuOpen}
                aria-label={`Select Language: ${activeLanguage.label}`}
                className="flex h-8.5 items-center gap-1.5 rounded-full border border-white/14 bg-[#0E141F] px-2.5 text-[12px] font-medium text-slate-200 transition-colors hover:border-white/30 hover:text-white sm:h-9 sm:px-3"
              >
                <Globe className="h-3.5 w-3.5 text-[#22B8FF]" />
                <span className="hidden sm:inline">{activeLanguage.label}</span>
                <span className="font-mono text-[10.5px] uppercase text-slate-400">
                  {activeLanguage.code}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
              </button>

              {langMenuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-1.5 w-36 overflow-hidden rounded-2xl border border-white/14 bg-[#0E1420] p-1 shadow-[0_18px_40px_rgba(0,0,0,0.75)]"
                >
                  {EXPLORER_LANGUAGES.map((lang) => (
                    <button
                      key={lang.code}
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setLangCode(lang.code);
                        setLangMenuOpen(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-xl px-3 py-1.5 text-[12px] transition-colors ${
                        lang.code === langCode
                          ? 'bg-[#172336] font-semibold text-white'
                          : 'text-slate-300 hover:bg-white/[0.06] hover:text-white'
                      }`}
                    >
                      <span>{lang.label}</span>
                      {lang.code === langCode && <Check className="h-3.5 w-3.5 text-[#38BDF8]" />}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Two-Tier Horizontal Filter Pills */}
        <div className="mt-3 space-y-2.5">
          {/* Tier 1: Primary Category Pills (Electric Sky Active Pill) */}
          <div
            className="flex items-center gap-2 overflow-x-auto pb-0.5 no-scrollbar"
            data-testid="explorer-primary-pills"
          >
            {config.primaryCategories.map((cat) => {
              const active = primaryCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setPrimaryCategory(cat)}
                  data-testid={`explorer-primary-${cat.toLowerCase().replace(/\s+/g, '-')}`}
                  className={`shrink-0 rounded-full px-4 py-2 text-[12.5px] font-semibold tracking-[0.02em] transition-all ${
                    active
                      ? 'bg-[#10B6FF] text-[#04111B] shadow-[0_0_22px_rgba(16,182,255,0.45)]'
                      : 'text-slate-300 hover:bg-white/[0.05] hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          {/* Tier 2: Secondary Sub-Filter Track */}
          <div
            className="flex items-center gap-1 overflow-x-auto rounded-2xl border border-white/[0.09] bg-[#0B1018] p-1 no-scrollbar"
            data-testid="explorer-sub-pills"
          >
            {config.subFilters.map((sub) => {
              const active = subFilter === sub;
              return (
                <button
                  key={sub}
                  type="button"
                  onClick={() => setSubFilter(sub)}
                  data-testid={`explorer-sub-${sub.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}
                  className={`shrink-0 rounded-xl px-3.5 py-1.5 text-[12px] font-medium transition-colors ${
                    active
                      ? 'bg-[#1F2736] text-white shadow-sm'
                      : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  {sub}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Main Content Area: Blueprint Grid Card + Desktop Right Detail Panel */}
      <div className="relative z-10 flex-1 overflow-y-auto px-4 pt-2 pb-36 sm:px-6">
        <div className="mx-auto grid w-full max-w-[1380px] grid-cols-1 items-start gap-5 lg:grid-cols-12">
          {/* Left / Full Blueprint Grid Node Explorer Card */}
          <section
            className="relative overflow-hidden rounded-[28px] border border-white/[0.09] bg-[#090E16]/96 p-4 shadow-[0_24px_60px_rgba(0,0,0,0.55)] sm:p-6 lg:col-span-7 xl:col-span-8"
            style={{
              backgroundImage:
                'linear-gradient(rgba(56,189,248,0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(56,189,248,0.045) 1px, transparent 1px)',
              backgroundSize: '34px 34px',
            }}
          >
            {/* Card Header + Live Count */}
            <div className="mb-4 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-white sm:text-[18px]">
                  {primaryCategory === config.allPrimaryLabel
                    ? config.gridTitle
                    : `${primaryCategory} Nodes`}
                </h2>
                <p className="mt-0.5 truncate text-[12.5px] text-slate-400">
                  {config.gridSubtitle}
                </p>
              </div>
              <span
                data-testid="explorer-node-count"
                className="shrink-0 font-mono text-[13px] tabular-nums text-slate-300"
              >
                {filteredNodes.length} / {config.nodes.length}
              </span>
            </div>

            {scanNotice && (
              <div className="mb-3 flex items-center justify-between gap-2 rounded-xl border border-[#38BDF8]/30 bg-[#0B1E2E] px-3 py-2 text-[12px] text-[#BAE6FD]">
                <span>{scanNotice}</span>
                <button
                  type="button"
                  onClick={() => setScanNotice(null)}
                  className="text-slate-300 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {/* 2-Column Tactical / Knowledge Node Grid */}
            {filteredNodes.length > 0 ? (
              <div
                className="grid grid-cols-2 gap-3"
                data-testid="explorer-node-grid"
              >
                {filteredNodes.map((node) => {
                  const isSelected = activeNode?.id === node.id;
                  return (
                    <button
                      key={node.id}
                      type="button"
                      onClick={() => {
                        setSelectedNodeId(node.id);
                        setInlineResult(null);
                        setMobileDetailOpen(true);
                      }}
                      data-testid={`explorer-node-${node.id}`}
                      className={`group flex flex-col justify-between rounded-[20px] border p-3.5 text-left transition-all sm:p-4 ${
                        isSelected
                          ? 'border-[#38BDF8] bg-[#0D1A29]/96 shadow-[0_0_26px_rgba(56,189,248,0.28),inset_0_0_16px_rgba(56,189,248,0.12)]'
                          : 'border-white/[0.09] bg-[#0B1018]/92 hover:border-white/22 hover:bg-[#101826]'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <span className="truncate font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[#22B8FF]">
                          {node.category}
                        </span>
                        <span className="shrink-0 font-mono text-[11px] text-slate-400">
                          {node.code}
                        </span>
                      </div>
                      <p className="mt-2.5 break-words text-[13px] leading-snug font-semibold tracking-[-0.01em] text-white sm:text-[14.5px]">
                        {node.title}
                      </p>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-2xl border border-white/[0.08] bg-[#0B111B]/95 px-5 py-10 text-center">
                <p className="text-[14px] font-medium text-white">
                  No {config.brandTitle} nodes match &ldquo;{query}&rdquo;
                </p>
                <p className="mt-1 text-[12.5px] text-slate-400">
                  Ask {config.personaCode} directly or reset filters to browse all {config.nodes.length} nodes.
                </p>
                <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const exec = executeConsumerRequest(query || domain.starterSuggestions[0], domainId);
                      setInlineResult(exec);
                    }}
                    className="rounded-full bg-[#10B6FF] px-4 py-2 text-[12.5px] font-semibold text-[#04111B]"
                  >
                    Ask {config.personaCode} about &ldquo;{query.trim()}&rdquo;
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('');
                      setPrimaryCategory(config.allPrimaryLabel);
                      setSubFilter('All');
                    }}
                    className="rounded-full border border-white/14 bg-white/[0.05] px-4 py-2 text-[12.5px] font-medium text-slate-200 hover:text-white"
                  >
                    Reset Filters
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* Desktop Right-Side Detail Card + Live AI Response */}
          <aside className="hidden space-y-4 lg:col-span-5 lg:block xl:col-span-4">
            {activeNode && renderNodeDetailCard(activeNode, false)}

            <AnimatePresence>
              {inlineResult && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 8 }}
                  data-testid="explorer-inline-ai-result"
                  className="rounded-[24px] border border-[#38BDF8]/30 bg-[#0B1522]/96 p-4 shadow-[0_20px_50px_rgba(0,0,0,0.65)]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#38BDF8]">
                        {config.personaCode} · Live Brief
                      </p>
                      <h4 className="mt-0.5 text-[15px] font-semibold text-white">
                        {inlineResult.headline}
                      </h4>
                    </div>
                    <button
                      type="button"
                      onClick={() => setInlineResult(null)}
                      aria-label="Close AI result"
                      className="flex h-7 w-7 items-center justify-center rounded-full border border-white/10 text-slate-400 hover:text-white"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {inlineResult.disclaimer && (
                    <div className="mt-2 flex items-start gap-2 rounded-xl border border-teal-400/25 bg-[#0A2024] px-2.5 py-2 text-[11px] text-teal-100">
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-300" />
                      <span>{inlineResult.disclaimer}</span>
                    </div>
                  )}

                  <p className="mt-2 text-[12.5px] leading-relaxed text-slate-300">
                    {inlineResult.answer}
                  </p>

                  <div className="mt-3 space-y-1.5">
                    {inlineResult.items.slice(0, 2).map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.08] bg-[#101B2B] px-3 py-2 text-[12px]"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-white">{item.title}</p>
                          <p className="truncate text-[11px] text-slate-400">{item.meta}</p>
                        </div>
                        {item.mapsQuery && (
                          <a
                            href={buildGoogleMapsUrl(item.mapsQuery)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-[#38BDF8] hover:underline"
                          >
                            <Compass className="h-3 w-3" />
                            <span>Maps</span>
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </aside>
        </div>
      </div>

      {/* Mobile Slide-Up Node Detail Drawer */}
      <AnimatePresence>
        {mobileDetailOpen && activeNode && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setMobileDetailOpen(false)}
            className="fixed inset-0 z-50 flex items-end bg-black/70 p-3 lg:hidden"
          >
            <motion.div
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 30, opacity: 0 }}
              transition={SPRINGS.sheet}
              onClick={(e) => e.stopPropagation()}
              className="w-full"
            >
              {renderNodeDetailCard(activeNode, true)}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Hidden File Input for Scan / Upload */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*,.pdf,.txt"
        onChange={handleFileUpload}
        className="hidden"
        aria-hidden="true"
      />

      {/* Signature Bottom Floating Tactical Dock (Matched to aigameria.com) */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center bg-gradient-to-t from-[#06090F] via-[#06090F]/85 to-transparent px-3 pt-6 pb-4 safe-bottom">
        <div
          data-testid="explorer-bottom-dock"
          className="pointer-events-auto flex w-full max-w-[440px] items-center justify-between gap-2 rounded-[26px] border border-white/[0.12] bg-[#0B1018]/96 px-3 py-2 shadow-[0_22px_54px_rgba(0,0,0,0.78)]"
        >
          {/* Left: Domain Stage / Return to 3D Room */}
          <button
            type="button"
            onClick={onReturnToRoom}
            data-testid="explorer-dock-stage-btn"
            className="flex h-11 flex-1 items-center justify-center gap-2 rounded-2xl border border-white/[0.1] bg-[#111826] px-3 text-[12.5px] font-medium text-slate-100 transition-colors hover:border-[#38BDF8]/50 hover:text-white"
          >
            <Layers className="h-4 w-4 shrink-0 text-[#22B8FF]" />
            <span className="truncate">{config.stageButtonLabel}</span>
          </button>

          {/* Center: Raised Glowing Circular Voice Mic Button */}
          <button
            type="button"
            onClick={handleVoiceMic}
            data-testid="explorer-dock-mic-btn"
            aria-label={isListening ? 'Stop voice search' : `Voice search ${config.brandTitle}`}
            className="flex h-14 w-14 shrink-0 -my-3 items-center justify-center rounded-full text-[#04111B] shadow-[0_0_28px_rgba(26,167,245,0.55)] transition-transform hover:scale-105 active:scale-95"
            style={{
              background: isListening
                ? 'linear-gradient(180deg, #FB7185 0%, #E11D48 100%)'
                : 'linear-gradient(180deg, #56D8FF 0%, #1AA7F5 100%)',
              color: isListening ? '#ffffff' : '#04111B',
            }}
          >
            {isListening ? (
              <MicOff className="h-5 w-5" />
            ) : (
              <Mic className="h-5 w-5" />
            )}
          </button>

          {/* Right: Scan / Upload */}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            data-testid="explorer-dock-scan-btn"
            className="flex h-11 flex-1 items-center justify-center gap-2 rounded-2xl border border-white/[0.1] bg-[#111826] px-3 text-[12.5px] font-medium text-slate-100 transition-colors hover:border-[#38BDF8]/50 hover:text-white"
          >
            <Upload className="h-4 w-4 shrink-0 text-[#22B8FF]" />
            <span className="truncate">Scan / Upload</span>
          </button>
        </div>
      </div>

      {/* Subtle Voice Listening Indicator Pill */}
      {isListening && (
        <div className="pointer-events-none fixed inset-x-0 bottom-24 z-40 flex justify-center">
          <div className="flex items-center gap-2 rounded-full border border-[#38BDF8]/50 bg-[#0C1826]/95 px-4 py-1.5 text-[12px] font-medium text-white shadow-lg">
            <AudioWaveform className="h-3.5 w-3.5 text-[#38BDF8]" />
            <span>Listening for {config.personaCode}…</span>
          </div>
        </div>
      )}
    </motion.section>
  );
};

import { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeftRight,
  ArrowRight,
  Check,
  Copy,
  Eye,
  MapPin,
  Navigation,
  Plane,
  Plus,
  Train,
  Users,
} from 'lucide-react';
import { isRtlLanguageCode } from '../../data/worldLanguages';
import { resolveLocalizedText } from '../../types/api';
import { SPRINGS } from '../../motion/transitions';
import {
  applyItinerarySwaps,
  assembleHourlyItinerary,
  computeCustomItineraryTotals,
  computeInsiderAdjustedLocalUsd,
  computeReachableRoutes,
  type AutonomousVibe,
} from './utils/autonomousTravelEngine';
import { SlideToBookControl } from './components/SlideToBookControl';
import { createTravelLockedSignal, type NeuralSignal } from '../startups/utils/neuralCore';
import travelCoastalImg from '../../assets/images/travel_obsidian_coastal_1795813870838.jpg';

export interface TravelNeuralPreset {
  budgetUsd?: number;
  hours?: number;
  vibe?: string;
  nonce: number;
}

interface TravelHubScreenProps {
  language: string;
  onSetLanguage: (lang: string) => void;
  onOpenBuildRoom: () => void;
  onEmitNeuralSignal: (signal: NeuralSignal) => void;
  neuralPreset?: TravelNeuralPreset | null;
}

type TravelTab = 'radar' | 'itinerary' | 'ar-lens';
type BookingStage = 'idle' | 'verifying' | 'holding' | 'locked';
type InsiderPinId = 'hack' | 'food' | 'viewpoint';

interface EditableItineraryItem {
  id: string;
  phase?: 'departure' | 'food' | 'viewpoint' | 'stay' | 'return';
  timeStamp: string;
  title: string;
  detail: string;
  costUsd: number;
  enabled: boolean;
  optional: boolean;
}

const VALID_VIBES: AutonomousVibe[] = [
  'coastal-escape',
  'culture-food',
  'alpine-rail',
  'warm-bazaar',
];

export function TravelHubScreen({
  language,
  onEmitNeuralSignal,
  neuralPreset,
}: TravelHubScreenProps) {
  const isRtl = isRtlLanguageCode(language);
  const [activeTab, setActiveTab] = useState<TravelTab>('radar');
  const [budgetCapUsd, setBudgetCapUsd] = useState<number>(310);
  const [hoursWindow, setHoursWindow] = useState<number>(48);
  const [preferredVibe, setPreferredVibe] = useState<AutonomousVibe>('coastal-escape');
  const [selectedRouteId, setSelectedRouteId] = useState<string>('route-liguria');
  const [bookingStage, setBookingStage] = useState<BookingStage>('idle');
  const [bookingCode, setBookingCode] = useState<string | null>(null);

  // Interactive Itinerary Overrides & Swaps
  const [disabledBlockIds, setDisabledBlockIds] = useState<string[]>([]);
  const [activeSwapIds, setActiveSwapIds] = useState<string[]>([]);
  const [customStops, setCustomStops] = useState<EditableItineraryItem[]>([]);
  const [newStopTime, setNewStopTime] = useState('SAT · 11:00');
  const [newStopTitle, setNewStopTitle] = useState('');
  const [newStopCost, setNewStopCost] = useState('18');

  // Local Insider Spatial Pins & Quick Cost Toggles
  const [activeInsiderPin, setActiveInsiderPin] = useState<InsiderPinId>('hack');
  const [activeCostToggleIds, setActiveCostToggleIds] = useState<string[]>(() => [
    'tog-lig-rail',
    'tog-lig-bakery',
  ]);
  const [copiedPhrase, setCopiedPhrase] = useState(false);

  // Apply incoming Petros Neural Core preset
  useEffect(() => {
    if (!neuralPreset) return;
    if (typeof neuralPreset.budgetUsd === 'number') {
      setBudgetCapUsd(Math.max(160, Math.min(650, neuralPreset.budgetUsd)));
    }
    if (typeof neuralPreset.hours === 'number') {
      setHoursWindow(neuralPreset.hours);
    }
    if (
      neuralPreset.vibe &&
      VALID_VIBES.includes(neuralPreset.vibe as AutonomousVibe)
    ) {
      setPreferredVibe(neuralPreset.vibe as AutonomousVibe);
    }
    setActiveTab('radar');
    setBookingStage('idle');
  }, [neuralPreset]);

  const evaluatedRoutes = useMemo(
    () => computeReachableRoutes(budgetCapUsd, hoursWindow, preferredVibe),
    [budgetCapUsd, hoursWindow, preferredVibe],
  );

  const reachableCount = useMemo(
    () => evaluatedRoutes.filter((r) => r.reachable).length,
    [evaluatedRoutes],
  );

  const selectedRoute = useMemo(() => {
    const found = evaluatedRoutes.find((r) => r.deal.id === selectedRouteId);
    return found ?? evaluatedRoutes[0];
  }, [evaluatedRoutes, selectedRouteId]);

  const baseBlocks = useMemo(
    () => assembleHourlyItinerary(selectedRoute),
    [selectedRoute],
  );

  const swappedBlocks = useMemo(
    () => applyItinerarySwaps(baseBlocks, selectedRoute.deal.alternativeSwaps, activeSwapIds),
    [baseBlocks, selectedRoute.deal.alternativeSwaps, activeSwapIds],
  );

  const insiderAdjustedLocal = useMemo(() => {
    const baseLocal = Math.max(
      18,
      selectedRoute.totalUsd -
        selectedRoute.deal.ticketUsd -
        selectedRoute.deal.stayNightlyUsd * selectedRoute.nights,
    );
    return computeInsiderAdjustedLocalUsd(
      baseLocal,
      selectedRoute.deal.quickCostToggles,
      activeCostToggleIds,
    );
  }, [selectedRoute, activeCostToggleIds]);

  const handleSelectDestination = (routeId: string) => {
    setSelectedRouteId(routeId);
    setDisabledBlockIds([]);
    setActiveSwapIds([]);
    setCustomStops([]);
    setBookingStage('idle');
    const target = evaluatedRoutes.find((r) => r.deal.id === routeId);
    if (target) {
      setActiveCostToggleIds(
        target.deal.quickCostToggles.filter((t) => t.defaultActive).map((t) => t.id),
      );
    }
  };

  const combinedItinerary: EditableItineraryItem[] = useMemo(() => {
    const mappedBase: EditableItineraryItem[] = swappedBlocks.map((b) => ({
      id: b.id,
      phase: b.phase,
      timeStamp: b.timeStamp,
      title: resolveLocalizedText(b.title, language),
      detail: resolveLocalizedText(b.detail, language),
      costUsd: b.costUsd,
      enabled: !disabledBlockIds.includes(b.id),
      optional: b.phase === 'food' || b.phase === 'viewpoint',
    }));
    return [...mappedBase, ...customStops];
  }, [swappedBlocks, customStops, disabledBlockIds, language]);

  const itinerarySummary = useMemo(
    () => computeCustomItineraryTotals(combinedItinerary, budgetCapUsd),
    [combinedItinerary, budgetCapUsd],
  );

  const handleAddCustomStop = () => {
    if (!newStopTitle.trim()) return;
    const cost = Math.max(0, Math.min(250, Number(newStopCost) || 0));
    setCustomStops((prev) => [
      ...prev,
      {
        id: `custom-stop-${Date.now()}`,
        timeStamp: newStopTime.trim() || 'SAT · 14:00',
        title: newStopTitle.trim(),
        detail: isRtl ? 'ایستگاه سفارشی اضافه‌شده توسط شما' : 'Custom stop added to your itinerary.',
        costUsd: cost,
        enabled: true,
        optional: true,
      },
    ]);
    setNewStopTitle('');
    setNewStopCost('15');
  };

  const handleAutoBookBundle = () => {
    if (bookingStage === 'verifying' || bookingStage === 'holding') return;
    setBookingStage('verifying');
    window.setTimeout(() => {
      setBookingStage('holding');
      window.setTimeout(() => {
        const code = `PTR-${Math.floor(1000 + Math.random() * 9000)}`;
        setBookingCode(code);
        setBookingStage('locked');
        onEmitNeuralSignal(
          createTravelLockedSignal(
            resolveLocalizedText(selectedRoute.deal.city, 'en'),
            itinerarySummary.totalUsd || selectedRoute.totalUsd,
            hoursWindow,
          ),
        );
      }, 600);
    }, 500);
  };

  const vibeLabels: Record<AutonomousVibe, string> = {
    'coastal-escape': isRtl ? 'ساحلی' : 'Coastal Rail',
    'culture-food': isRtl ? 'فرهنگ و غذا' : 'Culture & Food',
    'alpine-rail': isRtl ? 'آلپ' : 'Alpine Rail',
    'warm-bazaar': isRtl ? 'بازار' : 'Warm Bazaar',
  };

  const tabs: Array<{ id: TravelTab; label: string }> = [
    { id: 'radar', label: isRtl ? 'بهینه‌ساز و رادار مسیر' : 'Micro-Trip Optimizer' },
    { id: 'itinerary', label: isRtl ? 'برنامه‌ریز ساعتی' : 'Hourly Itinerary Builder' },
    { id: 'ar-lens', label: isRtl ? 'راهنمای محلی و خیابانی' : 'Local Insider Guide' },
  ];

  const transportPct = Math.min(
    100,
    Math.round((selectedRoute.deal.ticketUsd / Math.max(1, budgetCapUsd)) * 100),
  );
  const stayPct = Math.min(
    100 - transportPct,
    Math.round(
      ((selectedRoute.deal.stayNightlyUsd * selectedRoute.nights) /
        Math.max(1, budgetCapUsd)) *
        100,
    ),
  );
  const localPct = Math.min(
    100 - transportPct - stayPct,
    Math.round(
      ((selectedRoute.totalUsd -
        selectedRoute.deal.ticketUsd -
        selectedRoute.deal.stayNightlyUsd * selectedRoute.nights) /
        Math.max(1, budgetCapUsd)) *
        100,
    ),
  );

  return (
    <div
      data-testid="travel-hub-screen"
      className="relative min-h-[calc(100vh-54px)] w-full overflow-x-clip bg-[#07090D] text-slate-100"
    >
      {/* Editorial Sub-Bar */}
      <div className="border-b border-white/[0.07] bg-[#07090D]">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-3 px-4 pt-5 sm:flex-row sm:items-end sm:justify-between sm:px-6">
          <div className="pb-3.5">
            <h1 className="font-display text-xl font-semibold tracking-tight text-white sm:text-2xl">
              {isRtl ? 'پتروس تراول' : 'AI Petros Travel'}
            </h1>
            <p className="mt-0.5 text-xs text-slate-400">
              {isRtl
                ? `سقف بودجه ${budgetCapUsd}$ · ${hoursWindow} ساعت · ${reachableCount} مسیر آماده اجرا`
                : `Hard Cap $${budgetCapUsd} · ${hoursWindow}h Window · ${reachableCount} reachable routes`}
            </p>
          </div>

          <nav className="no-scrollbar flex items-center gap-6 overflow-x-auto" aria-label="Travel sections">
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  data-testid={`travel-tab-${tab.id}`}
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative shrink-0 whitespace-nowrap pb-3.5 text-sm font-medium transition-colors ${
                    active ? 'text-white' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                  {active && (
                    <motion.span
                      layoutId="travel-section-underline"
                      transition={SPRINGS.snappy}
                      className="absolute inset-x-0 bottom-0 h-0.5 bg-sky-400"
                    />
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* TAB 1: FULL-BLEED MICRO-TRIP & BUDGET OPTIMIZER */}
      {activeTab === 'radar' && (
        <motion.section
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={SPRINGS.layout}
          className="mx-auto grid max-w-[1440px] grid-cols-1 lg:grid-cols-12"
        >
          {/* Dominant Full-Bleed Dark Route Radar Map */}
          <div
            data-testid="travel-radar-map"
            className="relative flex min-h-[500px] flex-col justify-between overflow-hidden border-b border-white/[0.07] bg-[radial-gradient(circle_at_35%_36%,rgba(56,189,248,0.16),rgba(6,10,18,0.98)_72%)] lg:col-span-8 lg:min-h-[640px] lg:border-b-0 lg:border-e"
          >
            {/* Floating Minimal Optimizer Control Ribbon inside top of map */}
            <div className="relative z-20 m-4 flex flex-col gap-3 rounded-2xl border border-white/[0.1] bg-[#070B13]/82 px-4 py-3 backdrop-blur-xl sm:m-5 xl:flex-row xl:items-center xl:justify-between">
              {/* Budget Hard Cap */}
              <div className="flex min-w-[210px] flex-1 items-center gap-3">
                <div className="shrink-0">
                  <span className="block text-[11px] text-slate-400">
                    {isRtl ? 'سقف بودجه' : 'Budget Cap'}
                  </span>
                  <span
                    data-testid="travel-budget-readout"
                    className="font-mono text-sm font-semibold tabular-nums text-amber-300"
                  >
                    ${budgetCapUsd}
                  </span>
                </div>
                <input
                  type="range"
                  data-testid="travel-budget-slider"
                  aria-label="Hard budget cap"
                  min={160}
                  max={650}
                  step={10}
                  value={budgetCapUsd}
                  onChange={(e) => {
                    setBudgetCapUsd(Number(e.target.value));
                    setBookingStage('idle');
                  }}
                  className="h-1.5 flex-1 cursor-pointer accent-amber-400"
                />
              </div>

              <span className="hidden h-6 w-px bg-white/10 xl:block" />

              {/* Duration */}
              <div className="inline-flex items-center gap-1">
                {[24, 36, 48, 72].map((hrs) => (
                  <button
                    key={hrs}
                    type="button"
                    data-testid={`travel-hours-${hrs}`}
                    onClick={() => {
                      setHoursWindow(hrs);
                      setBookingStage('idle');
                    }}
                    className={`rounded-lg px-2.5 py-1.5 font-mono text-xs font-medium transition ${
                      hoursWindow === hrs
                        ? 'bg-sky-400 text-slate-950 font-semibold'
                        : 'text-slate-400 hover:bg-white/[0.06] hover:text-white'
                    }`}
                  >
                    {hrs}h
                  </button>
                ))}
              </div>

              <span className="hidden h-6 w-px bg-white/10 xl:block" />

              {/* Vibe */}
              <div className="no-scrollbar flex items-center gap-1 overflow-x-auto">
                {VALID_VIBES.map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setPreferredVibe(v)}
                    className={`whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                      preferredVibe === v
                        ? 'bg-amber-400/20 text-amber-200'
                        : 'text-slate-400 hover:bg-white/[0.06] hover:text-white'
                    }`}
                  >
                    {vibeLabels[v]}
                  </button>
                ))}
              </div>
            </div>

            {/* Interactive SVG Geographic Arcs & Pins */}
            <div className="relative flex-1 min-h-[360px]">
              <svg
                viewBox="0 0 100 68"
                className="absolute inset-0 h-full w-full"
                preserveAspectRatio="none"
              >
                {[14, 28, 42, 56].map((y) => (
                  <line
                    key={`lat-${y}`}
                    x1="0"
                    y1={y}
                    x2="100"
                    y2={y}
                    stroke="rgba(148,163,184,0.07)"
                    strokeWidth="0.22"
                  />
                ))}
                {[20, 40, 60, 80].map((x) => (
                  <line
                    key={`lon-${x}`}
                    x1={x}
                    y1="0"
                    x2={x}
                    y2="68"
                    stroke="rgba(148,163,184,0.07)"
                    strokeWidth="0.22"
                  />
                ))}

                {evaluatedRoutes.map((route) => {
                  const ox = route.deal.originPos.x;
                  const oy = route.deal.originPos.y;
                  const dx = route.deal.mapPos.x;
                  const dy = route.deal.mapPos.y;
                  const mx = (ox + dx) / 2;
                  const my = Math.min(oy, dy) - 11;
                  const isSelected = route.deal.id === selectedRoute.deal.id;
                  return (
                    <path
                      key={`arc-${route.deal.id}`}
                      d={`M ${ox} ${oy} Q ${mx} ${my} ${dx} ${dy}`}
                      fill="none"
                      stroke={
                        route.reachable
                          ? isSelected
                            ? '#FBBF24'
                            : '#38BDF8'
                          : 'rgba(148,163,184,0.2)'
                      }
                      strokeWidth={isSelected ? '0.8' : '0.45'}
                      strokeDasharray={route.reachable ? '2 1.2' : '1 2'}
                    />
                  );
                })}

                <circle cx="34" cy="28" r="1.6" fill="#FFFFFF" />
                <circle
                  cx="34"
                  cy="28"
                  r="4"
                  fill="none"
                  stroke="rgba(56,189,248,0.5)"
                  strokeWidth="0.35"
                />
              </svg>

              <span
                style={{ left: '34%', top: '51%' }}
                className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 font-mono text-[10px] font-semibold tracking-wider text-slate-300 drop-shadow-[0_1px_6px_rgba(6,10,18,0.95)]"
              >
                ORIGIN
              </span>

              {evaluatedRoutes.map((route) => {
                const isSelected = route.deal.id === selectedRoute.deal.id;
                const topPct = (route.deal.mapPos.y / 68) * 100;
                return (
                  <button
                    key={route.deal.id}
                    type="button"
                    data-testid={`travel-route-pin-${route.deal.id}`}
                    onClick={() => handleSelectDestination(route.deal.id)}
                    style={{ left: `${route.deal.mapPos.x}%`, top: `${topPct}%` }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-xl border px-3 py-1.5 backdrop-blur-xl transition ${
                      route.reachable
                        ? isSelected
                          ? 'z-20 scale-105 border-amber-400 bg-amber-500/22 text-white shadow-[0_0_24px_rgba(251,191,36,0.35)]'
                          : 'z-10 border-sky-400/45 bg-[#0A1322]/85 text-sky-100 hover:border-amber-300'
                        : 'border-white/10 bg-black/60 text-slate-500 opacity-60 hover:opacity-90'
                    }`}
                  >
                    <span className="flex items-center gap-2 whitespace-nowrap text-xs font-medium">
                      <span>{resolveLocalizedText(route.deal.city, language).split(' ')[0]}</span>
                      <span
                        className={`font-mono font-semibold tabular-nums ${
                          route.reachable ? 'text-amber-300' : 'text-rose-300/80'
                        }`}
                      >
                        ${route.totalUsd}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Bottom Interactive Destination Selector Strip */}
            <div className="relative z-20 m-4 mt-0 grid grid-cols-2 gap-2 sm:m-5 sm:mt-0 sm:grid-cols-4">
              {evaluatedRoutes.map((route) => {
                const isSelected = route.deal.id === selectedRoute.deal.id;
                return (
                  <button
                    key={`strip-${route.deal.id}`}
                    type="button"
                    data-testid={`travel-dest-card-${route.deal.id}`}
                    onClick={() => handleSelectDestination(route.deal.id)}
                    className={`flex flex-col items-start rounded-xl border px-3 py-2 text-start backdrop-blur-xl transition ${
                      isSelected
                        ? 'border-amber-400/70 bg-amber-500/15 text-white'
                        : 'border-white/10 bg-[#070B13]/80 text-slate-300 hover:border-white/25 hover:text-white'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-1 text-xs font-semibold">
                      <span className="truncate">
                        {resolveLocalizedText(route.deal.city, language).split(' ')[0]}
                      </span>
                      <span className="font-mono tabular-nums text-amber-300">
                        ${route.totalUsd}
                      </span>
                    </div>
                    <div className="mt-0.5 flex w-full items-center justify-between font-mono text-[10px] text-slate-400">
                      <span>{route.deal.transitHours}h</span>
                      <span className={route.reachable ? 'text-emerald-300' : 'text-rose-300'}>
                        {route.reachable ? `${route.matchScore}%` : 'Over cap'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Hairline-Divided Transparent Cost & Route Inspector */}
          <aside className="flex flex-col justify-between bg-[#080B11] lg:col-span-4">
            <div className="divide-y divide-white/[0.07]">
              <div className="p-6">
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 font-mono text-sky-300">
                    {selectedRoute.deal.transportMode === 'flight' ? (
                      <Plane className="h-3.5 w-3.5" />
                    ) : (
                      <Train className="h-3.5 w-3.5" />
                    )}
                    {selectedRoute.deal.routeCode} · {selectedRoute.deal.transitHours}h
                  </span>
                  <span
                    className={`font-mono font-semibold ${
                      selectedRoute.reachable ? 'text-emerald-300' : 'text-rose-300'
                    }`}
                  >
                    {selectedRoute.reachable
                      ? `${selectedRoute.matchScore}% match`
                      : isRtl
                        ? 'بالاتر از سقف'
                        : 'Over cap'}
                  </span>
                </div>

                <h2 className="mt-2 font-display text-2xl font-semibold text-white">
                  {resolveLocalizedText(selectedRoute.deal.city, language)}
                </h2>
                <p className="mt-0.5 text-xs text-slate-400">
                  {resolveLocalizedText(selectedRoute.deal.country, language)} ·{' '}
                  {selectedRoute.deal.carrier} ·{' '}
                  {resolveLocalizedText(selectedRoute.deal.crowdLabel, language)}
                </p>
              </div>

              {/* Transparent Cost Breakdown + Visual Bar */}
              <div className="p-6">
                <div className="flex items-baseline justify-between">
                  <span className="text-xs text-slate-400">
                    {isRtl ? 'هزینه شفاف کل سفر' : 'Transparent Bundle Total'}
                  </span>
                  <div className="flex items-baseline gap-1.5">
                    <span className="font-mono text-3xl font-semibold tabular-nums text-amber-300">
                      ${selectedRoute.totalUsd}
                    </span>
                    <span className="font-mono text-xs text-slate-500">/ ${budgetCapUsd}</span>
                  </div>
                </div>

                {/* Segmented Budget Proportion Bar */}
                <div className="mt-3 flex h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div className="bg-sky-400" style={{ width: `${transportPct}%` }} />
                  <div className="bg-amber-400" style={{ width: `${stayPct}%` }} />
                  <div className="bg-emerald-400" style={{ width: `${localPct}%` }} />
                </div>

                <div className="mt-4 space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-400">
                      {isRtl ? 'رفت‌وآمد (بلیط)' : 'Transport'} ({selectedRoute.deal.carrier})
                    </span>
                    <span className="font-mono tabular-nums text-sky-200">
                      ${selectedRoute.deal.ticketUsd}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">
                      {selectedRoute.deal.stayName} ({selectedRoute.nights}n)
                    </span>
                    <span className="font-mono tabular-nums text-amber-200">
                      ${selectedRoute.deal.stayNightlyUsd * selectedRoute.nights}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">
                      {isRtl ? 'غذا و تردد محلی' : 'Local food & transit'}
                    </span>
                    <span className="font-mono tabular-nums text-emerald-200">
                      $
                      {selectedRoute.totalUsd -
                        selectedRoute.deal.ticketUsd -
                        selectedRoute.deal.stayNightlyUsd * selectedRoute.nights}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-white/[0.07] pt-2 font-medium">
                    <span className="text-slate-300">
                      {isRtl ? 'ذخیره باقی‌مانده زیر سقف' : 'Remaining buffer'}
                    </span>
                    <span className="font-mono tabular-nums text-emerald-300">
                      +${selectedRoute.bufferUsd}
                    </span>
                  </div>
                </div>
              </div>

              {/* Local Highlights */}
              <div className="space-y-3 p-6 text-xs">
                <div>
                  <span className="font-medium text-amber-300">
                    {isRtl ? 'پاتوق غذایی محلی' : 'Hidden Local Food'}
                  </span>
                  <p className="mt-0.5 text-sm text-slate-200">
                    {resolveLocalizedText(selectedRoute.deal.hiddenFoodSpot, language)}
                  </p>
                </div>
                <div>
                  <span className="font-medium text-sky-300">
                    {isRtl ? 'نقطه تماشای مخفی' : 'Secret Viewpoint'}
                  </span>
                  <p className="mt-0.5 text-sm text-slate-200">
                    {resolveLocalizedText(selectedRoute.deal.secretViewpoint, language)}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2.5 border-t border-white/[0.07] p-6">
              <button
                type="button"
                data-testid="travel-assemble-cta"
                onClick={() => setActiveTab('itinerary')}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-semibold text-slate-950 transition hover:bg-amber-300"
              >
                <span>{isRtl ? 'ساخت برنامه ساعتی' : 'Open Hourly Builder'}</span>
                <ArrowRight className={`h-3.5 w-3.5 ${isRtl ? 'rotate-180' : ''}`} />
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('ar-lens')}
                className="rounded-xl border border-white/15 px-3.5 py-2.5 text-xs font-medium text-slate-200 transition hover:border-white/30 hover:text-white"
              >
                {isRtl ? 'راهنمای محلی' : 'Insider'}
              </button>
            </div>
          </aside>
        </motion.section>
      )}

      {/* TAB 2: INTERACTIVE HOUR-BY-HOUR ITINERARY BUILDER */}
      {activeTab === 'itinerary' && (
        <motion.section
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={SPRINGS.layout}
          className="mx-auto grid max-w-[1440px] grid-cols-1 lg:grid-cols-12"
        >
          {/* Left: Editable Hourly Timeline */}
          <div className="border-b border-white/[0.07] p-6 sm:p-8 lg:col-span-7 lg:border-b-0 lg:border-e">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-semibold text-white">
                  {resolveLocalizedText(selectedRoute.deal.city, language)} · {hoursWindow}h
                </h2>
                <p className="mt-0.5 text-xs text-slate-400">
                  {isRtl
                    ? 'ایستگاه‌های اختیاری را خاموش/روشن کنید یا ایستگاه دلخواه اضافه کنید — بودجه زنده محاسبه می‌شود.'
                    : 'Toggle optional stops or add your own—totals & budget buffer recalculate live.'}
                </p>
              </div>
              <span className="font-mono text-sm font-semibold tabular-nums text-amber-300">
                ${itinerarySummary.totalUsd} / ${budgetCapUsd}
              </span>
            </div>

            <div
              data-testid="travel-hourly-timeline"
              className="mt-6 divide-y divide-white/[0.07] border-y border-white/[0.07]"
            >
              {combinedItinerary.map((blk) => {
                const altSwap = selectedRoute.deal.alternativeSwaps.find(
                  (s) => s.targetPhase === blk.phase,
                );
                const isSwapped = altSwap ? activeSwapIds.includes(altSwap.id) : false;
                return (
                  <div key={blk.id} className="flex items-start gap-4 py-4">
                    {blk.optional ? (
                      <button
                        type="button"
                        aria-label={`Toggle ${blk.title}`}
                        onClick={() =>
                          setDisabledBlockIds((prev) =>
                            prev.includes(blk.id)
                              ? prev.filter((id) => id !== blk.id)
                              : [...prev, blk.id],
                          )
                        }
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
                          blk.enabled
                            ? 'border-sky-400 bg-sky-400 text-slate-950'
                            : 'border-white/25'
                        }`}
                      >
                        {blk.enabled && <Check className="h-3.5 w-3.5" />}
                      </button>
                    ) : (
                      <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-amber-400" />
                    )}

                    <span className="w-24 shrink-0 font-mono text-xs font-semibold tabular-nums text-sky-300">
                      {blk.timeStamp}
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <h3
                          className={`text-sm font-medium ${
                            blk.enabled ? 'text-white' : 'text-slate-500 line-through'
                          }`}
                        >
                          {blk.title}
                        </h3>
                        <span className="font-mono text-xs tabular-nums text-amber-300">
                          {blk.costUsd > 0 ? `$${blk.costUsd}` : isRtl ? 'شامل بسته' : 'Included'}
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-slate-400">{blk.detail}</p>

                      {altSwap && blk.enabled && (
                        <button
                          type="button"
                          data-testid={`travel-swap-${altSwap.id}`}
                          onClick={() => {
                            setActiveSwapIds((prev) =>
                              prev.includes(altSwap.id)
                                ? prev.filter((id) => id !== altSwap.id)
                                : [...prev, altSwap.id],
                            );
                            setBookingStage('idle');
                          }}
                          className={`mt-2.5 inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                            isSwapped
                              ? 'border-amber-400/50 bg-amber-500/15 text-amber-200'
                              : 'border-white/10 text-slate-300 hover:border-sky-400/45 hover:text-white'
                          }`}
                        >
                          <ArrowLeftRight className="h-3 w-3 text-sky-300" />
                          <span>
                            {isSwapped
                              ? isRtl
                                ? 'بازگشت به انتخاب اصلی'
                                : 'Revert to original pick'
                              : `${isRtl ? 'جایگزین:' : 'Swap:'} ${resolveLocalizedText(altSwap.label, language)} (${altSwap.costDeltaUsd >= 0 ? `+$${altSwap.costDeltaUsd}` : `-$${Math.abs(altSwap.costDeltaUsd)}`})`}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Add Custom Stop Form */}
            <div className="mt-5 flex flex-wrap gap-2">
              <input
                type="text"
                aria-label="Stop timestamp"
                value={newStopTime}
                onChange={(e) => setNewStopTime(e.target.value)}
                className="w-28 rounded-xl border border-white/12 bg-white/[0.03] px-3 py-2 font-mono text-xs text-white focus:border-sky-400/50 focus:outline-none"
              />
              <input
                type="text"
                data-testid="travel-custom-stop-input"
                value={newStopTitle}
                onChange={(e) => setNewStopTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleAddCustomStop();
                }}
                placeholder={
                  isRtl ? 'ایستگاه یا کافه محلی اضافه کنید...' : 'Add a café, gallery, or ferry stop...'
                }
                className="min-w-[180px] flex-1 rounded-xl border border-white/12 bg-white/[0.03] px-3.5 py-2 text-xs text-white placeholder:text-slate-500 focus:border-sky-400/50 focus:outline-none"
              />
              <input
                type="number"
                aria-label="Estimated stop cost USD"
                min={0}
                max={250}
                value={newStopCost}
                onChange={(e) => setNewStopCost(e.target.value)}
                className="w-20 rounded-xl border border-white/12 bg-white/[0.03] px-3 py-2 font-mono text-xs text-white focus:border-sky-400/50 focus:outline-none"
              />
              <button
                type="button"
                data-testid="travel-custom-stop-add-btn"
                onClick={handleAddCustomStop}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 px-4 py-2 text-xs font-medium text-slate-200 transition hover:border-sky-400/50 hover:text-white"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{isRtl ? 'افزودن ایستگاه' : 'Add Stop'}</span>
              </button>
            </div>
          </div>

          {/* Right: Live Cost Ledger & 1-Click Bundle Lock */}
          <div className="flex flex-col justify-between bg-[#080B11] p-6 sm:p-8 lg:col-span-5">
            <div>
              <h3 className="font-display text-lg font-semibold text-white">
                {isRtl ? 'تایید و قفل یک‌کلیکی سفر' : '1-Click Bundle Summary'}
              </h3>
              <p className="mt-1 text-xs text-slate-400">
                {itinerarySummary.activeBlocksCount}{' '}
                {isRtl ? 'بخش فعال در برنامه ساعتی شما' : 'active blocks in your blueprint'}
              </p>

              <div className="mt-6 space-y-3 border-y border-white/[0.07] py-5 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-400">{isRtl ? 'جمع کل برنامه' : 'Itinerary Total'}</span>
                  <span
                    data-testid="travel-itinerary-total"
                    className="font-mono font-semibold tabular-nums text-amber-300"
                  >
                    ${itinerarySummary.totalUsd}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">{isRtl ? 'سقف بودجه' : 'Budget Cap'}</span>
                  <span className="font-mono tabular-nums text-white">${budgetCapUsd}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">{isRtl ? 'ذخیره امن' : 'Buffer Remaining'}</span>
                  <span
                    className={`font-mono tabular-nums ${
                      itinerarySummary.overBudget ? 'text-rose-300' : 'text-emerald-300'
                    }`}
                  >
                    {itinerarySummary.overBudget
                      ? `Over by $${itinerarySummary.totalUsd - budgetCapUsd}`
                      : `+$${itinerarySummary.remainingBufferUsd}`}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-6">
              <SlideToBookControl
                isRtl={isRtl}
                cityLabel={resolveLocalizedText(selectedRoute.deal.city, language)}
                routeCode={selectedRoute.deal.routeCode}
                carrier={selectedRoute.deal.carrier}
                stayName={selectedRoute.deal.stayName}
                hoursWindow={hoursWindow}
                totalUsd={itinerarySummary.totalUsd}
                budgetCapUsd={budgetCapUsd}
                bookingStage={bookingStage}
                bookingCode={bookingCode}
                onTriggerBook={handleAutoBookBundle}
                onResetBooking={() => {
                  setBookingStage('idle');
                  setBookingCode(null);
                }}
              />
            </div>
          </div>
        </motion.section>
      )}

      {/* TAB 3: LOCAL INSIDER & STREET GUIDE */}
      {activeTab === 'ar-lens' && (
        <motion.section
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={SPRINGS.layout}
          className="mx-auto grid max-w-[1440px] grid-cols-1 lg:grid-cols-12"
        >
          {/* Full-Bleed Spatial Street Viewfinder with Interactive Insider Hotspots */}
          <div className="relative min-h-[440px] overflow-hidden border-b border-white/[0.07] bg-[#06090F] lg:sticky lg:top-[118px] lg:col-span-8 lg:h-[580px] lg:self-start lg:border-b-0 lg:border-e">
            <img
              src={travelCoastalImg}
              alt="Local street insider guide backdrop"
              referrerPolicy="no-referrer"
              className="absolute inset-0 h-full w-full object-cover opacity-80"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#06090F] via-[#06090F]/20 to-[#06090F]/60" />

            {/* Top Spatial Overlay Info */}
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 px-6 pt-5">
              <span className="font-mono text-xs font-medium text-white">
                {resolveLocalizedText(selectedRoute.deal.city, language)} · Street Insider View
              </span>
              <span className="inline-flex items-center gap-1.5 font-mono text-xs text-emerald-300">
                <Users className="h-3.5 w-3.5" />
                {resolveLocalizedText(selectedRoute.deal.crowdLabel, language)}
              </span>
            </div>

            {/* Interactive Spatial Hotspot Pins */}
            {(
              [
                { id: 'hack', x: '28%', y: '44%', label: isRtl ? 'ترفند محلی' : 'Local Hack' },
                { id: 'food', x: '54%', y: '56%', label: isRtl ? 'غذای پنهان' : 'Hidden Food' },
                {
                  id: 'viewpoint',
                  x: '74%',
                  y: '36%',
                  label: isRtl ? 'نقطه غروب' : 'Golden View',
                },
              ] as Array<{ id: InsiderPinId; x: string; y: string; label: string }>
            ).map((pin) => {
              const active = activeInsiderPin === pin.id;
              return (
                <button
                  key={pin.id}
                  type="button"
                  data-testid={`travel-insider-pin-${pin.id}`}
                  onClick={() => setActiveInsiderPin(pin.id)}
                  style={{ left: pin.x, top: pin.y }}
                  className={`absolute z-10 inline-flex -translate-x-1/2 -translate-y-1/2 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium backdrop-blur-xl transition ${
                    active
                      ? 'scale-105 border-amber-400 bg-amber-500/25 text-white'
                      : 'border-white/20 bg-black/55 text-slate-200 hover:border-white/40'
                  }`}
                >
                  <MapPin className="h-3 w-3 text-amber-300" />
                  <span>{pin.label}</span>
                </button>
              );
            })}

            {/* Floating Spatial Insider Callout */}
            <div className="absolute bottom-6 left-6 right-6 z-10 max-w-xl rounded-2xl border border-white/15 bg-[#070C16]/85 p-5 backdrop-blur-2xl">
              <div className="flex items-center gap-2 text-xs font-medium text-amber-300">
                <Eye className="h-3.5 w-3.5" />
                <span>
                  {activeInsiderPin === 'hack'
                    ? isRtl
                      ? 'ترفند محلی (فرار از شلوغی)'
                      : 'Insider Crowd-Bypass Hack'
                    : activeInsiderPin === 'food'
                      ? isRtl
                        ? 'پاتوق غذایی بومی'
                        : 'Hidden Local Supper'
                      : isRtl
                        ? 'بهترین نقطه غروب'
                        : 'Secret Golden-Hour Viewpoint'}
                </span>
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-white">
                {activeInsiderPin === 'hack'
                  ? resolveLocalizedText(selectedRoute.deal.arHack, language)
                  : activeInsiderPin === 'food'
                    ? resolveLocalizedText(selectedRoute.deal.hiddenFoodSpot, language)
                    : resolveLocalizedText(selectedRoute.deal.secretViewpoint, language)}
              </p>
            </div>
          </div>

          {/* Hairline-Divided Arrival Transit, Quick Cost Toggles & Offline Survival Guide */}
          <aside className="flex flex-col justify-between bg-[#080B11] lg:col-span-4">
            <div className="divide-y divide-white/[0.07]">
              {/* Practical Arrival Transit Steps */}
              <div className="p-6">
                <div className="flex items-center gap-2 text-xs font-medium text-sky-300">
                  <Navigation className="h-3.5 w-3.5" />
                  <span>{isRtl ? 'مراحل عملی حمل‌ونقل ورود' : 'Arrival Transit Steps'}</span>
                </div>
                <div className="mt-4 space-y-3.5">
                  {selectedRoute.deal.transitSteps.map((step, idx) => (
                    <div key={idx} className="text-xs">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-mono font-semibold text-white">{step.step}</span>
                        <span className="font-mono text-[11px] text-amber-300">
                          {step.duration}
                        </span>
                      </div>
                      <p className="mt-0.5 leading-relaxed text-slate-400">
                        {resolveLocalizedText(step.detail, language)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Quick Local Cost Toggles */}
              <div className="p-6">
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="text-sm font-semibold text-white">
                    {isRtl ? 'کلیدهای سریع هزینه محلی' : 'Quick Local Cost Toggles'}
                  </h2>
                  <span
                    data-testid="travel-insider-local-spend"
                    className="font-mono text-sm font-semibold tabular-nums text-emerald-300"
                  >
                    ${insiderAdjustedLocal.adjustedUsd}{' '}
                    <span className="text-[11px] font-normal text-slate-400">
                      {isRtl ? 'محلی' : 'est.'}
                    </span>
                  </span>
                </div>

                <div className="mt-3.5 space-y-2">
                  {selectedRoute.deal.quickCostToggles.map((tog) => {
                    const active = activeCostToggleIds.includes(tog.id);
                    return (
                      <button
                        key={tog.id}
                        type="button"
                        data-testid={`travel-cost-toggle-${tog.id}`}
                        onClick={() =>
                          setActiveCostToggleIds((prev) =>
                            prev.includes(tog.id)
                              ? prev.filter((id) => id !== tog.id)
                              : [...prev, tog.id],
                          )
                        }
                        className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-start transition ${
                          active
                            ? 'border-emerald-400/45 bg-emerald-500/[0.1]'
                            : 'border-white/10 bg-white/[0.02] hover:border-white/25'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-white">
                            {resolveLocalizedText(tog.label, language)}
                          </p>
                          <p className="mt-0.5 text-[11px] text-slate-400">
                            {resolveLocalizedText(tog.savingNote, language)}
                          </p>
                        </div>
                        <span
                          className={`shrink-0 font-mono text-xs font-semibold tabular-nums ${
                            tog.costDeltaUsd < 0 ? 'text-emerald-300' : 'text-amber-300'
                          }`}
                        >
                          {tog.costDeltaUsd < 0
                            ? `-$${Math.abs(tog.costDeltaUsd)}`
                            : `+$${tog.costDeltaUsd}`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Offline Arrival Reference */}
              <div className="p-6">
                <h3 className="text-sm font-semibold text-white">
                  {isRtl ? 'کارت‌های آفلاین ورود' : 'Offline Arrival Essentials'}
                </h3>
                <div className="mt-3 divide-y divide-white/[0.07]">
                  {selectedRoute.deal.survivalCards.map((card, idx) => (
                    <div key={idx} className="py-2.5">
                      <p className="text-[11px] font-medium text-amber-300">
                        {resolveLocalizedText(card.label, language)}
                      </p>
                      <p className="mt-0.5 font-mono text-xs text-slate-200">{card.value}</p>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={async () => {
                    const phrase = selectedRoute.deal.survivalCards[1]?.value ?? '';
                    try {
                      await navigator.clipboard?.writeText(phrase);
                    } catch {
                      // Ignore clipboard restrictions
                    }
                    setCopiedPhrase(true);
                    window.setTimeout(() => setCopiedPhrase(false), 1800);
                  }}
                  className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 px-4 py-2 text-xs font-medium text-slate-200 transition hover:border-amber-400/50 hover:text-white"
                >
                  {copiedPhrase ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                      <span>{isRtl ? 'عبارت کپی شد' : 'Local Phrase Copied'}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>{isRtl ? 'کپی عبارت محلی' : 'Copy Local Phrase'}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </aside>
        </motion.section>
      )}
    </div>
  );
}

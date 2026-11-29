import { useCallback, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, ChevronDown, ChevronUp, RotateCcw } from 'lucide-react';
import {
  ATLAS_ORIGIN_COORDS,
  buildAtlasArcPath,
  clampCoordinate,
  computeTravelDealMetrics,
  type TimeWindowHours,
  type TravelDealPin,
  type VisorLanguage,
} from '../ecosystemDomains';
import { SPRINGS } from '../../../motion/transitions';

const RADAR_MAP_URL =
  '/src/assets/images/visor_mediterranean_wide_1795856072104.jpg';

const TIME_WINDOWS: TimeWindowHours[] = [24, 48, 72];

interface TravelRadarDomainProps {
  language: VisorLanguage;
  deals: TravelDealPin[];
  budgetUsd: number;
  windowHours: TimeWindowHours;
  bookedDealIds: string[];
  onMoveDealPin: (dealId: string, x: number, y: number) => void;
  onResetDeals: () => void;
  onBudgetChange: (budget: number) => void;
  onWindowChange: (hours: TimeWindowHours) => void;
  onBookDeal: (deal: TravelDealPin, costDurationText: string) => void;
}

/**
 * Domain #2: Travel — Micro-Trip Deal Radar.
 * Strictly travel-only interface: interactive live trip radar map, real-time budget
 * flight/train/stay deals, compact deal window/budget selector, and bottom deal card
 * with Cost & Duration ($320 · 48H), Itinerary toggle, and Book Now action.
 */
export function TravelRadarDomain({
  language,
  deals,
  budgetUsd,
  windowHours,
  bookedDealIds,
  onMoveDealPin,
  onResetDeals,
  onBudgetChange,
  onWindowChange,
  onBookDeal,
}: TravelRadarDomainProps) {
  const isFa = language === 'fa';
  const stageRef = useRef<HTMLElement | null>(null);
  const dragRef = useRef<{
    id: string;
    pointerId: number;
    startX: number;
    startY: number;
    moved: boolean;
  } | null>(null);

  const [selectedDealId, setSelectedDealId] = useState<string>(deals[0]?.id ?? 'liguria-rail');
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [itineraryOpen, setItineraryOpen] = useState<boolean>(false);
  const [mapBroken, setMapBroken] = useState<boolean>(false);

  const activeDeal = useMemo(
    () => deals.find((d) => d.id === selectedDealId) ?? deals[0],
    [deals, selectedDealId],
  );

  const activeMetrics = useMemo(
    () => computeTravelDealMetrics(activeDeal, budgetUsd, windowHours),
    [activeDeal, budgetUsd, windowHours],
  );

  const hasMovedAny = useMemo(
    () => deals.some((d) => Math.hypot(d.pos.x - d.basePos.x, d.pos.y - d.basePos.y) > 1),
    [deals],
  );

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLButtonElement>, deal: TravelDealPin) => {
      e.stopPropagation();
      e.currentTarget.setPointerCapture(e.pointerId);
      dragRef.current = {
        id: deal.id,
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        moved: false,
      };
      setSelectedDealId(deal.id);
    },
    [],
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLButtonElement>, deal: TravelDealPin) => {
      const current = dragRef.current;
      if (!current || current.id !== deal.id || current.pointerId !== e.pointerId) return;
      if (!current.moved && Math.hypot(e.clientX - current.startX, e.clientY - current.startY) >= 5) {
        current.moved = true;
        setDraggingId(deal.id);
      }
      if (!current.moved || !stageRef.current) return;
      const rect = stageRef.current.getBoundingClientRect();
      const nextX = clampCoordinate(((e.clientX - rect.left) / rect.width) * 100, 9, 91);
      const nextY = clampCoordinate(((e.clientY - rect.top) / rect.height) * 100, 22, 62);
      onMoveDealPin(deal.id, nextX, nextY);
    },
    [onMoveDealPin],
  );

  const handlePointerUp = useCallback(
    (e: React.PointerEvent<HTMLButtonElement>, deal: TravelDealPin) => {
      const current = dragRef.current;
      if (!current || current.id !== deal.id) return;
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
      dragRef.current = null;
      setDraggingId(null);
    },
    [],
  );

  const isBooked = bookedDealIds.includes(activeDeal.id);

  return (
    <section
      ref={stageRef}
      data-testid="domain-stage-travel"
      aria-label={isFa ? 'رادار زنده سفرهای کوتاه و آفرهای لحظه‌ای' : 'Live Micro-Trip Deal Radar'}
      className="relative h-full w-full overflow-hidden bg-[#04060B] select-none"
    >
      {/* 1. Interactive Live Trip Radar Map */}
      <div className="pointer-events-none absolute inset-0 scale-[1.09]">
        {!mapBroken ? (
          <img
            src={RADAR_MAP_URL}
            alt="Interactive dark Mediterranean travel deal radar map"
            referrerPolicy="no-referrer"
            onError={() => setMapBroken(true)}
            className="h-full w-full object-cover object-center opacity-92 saturate-110"
          />
        ) : (
          <div
            className="h-full w-full"
            style={{
              background:
                'radial-gradient(ellipse 80% 65% at 50% 42%, #0D1E38 0%, #060C18 55%, #04060B 100%)',
            }}
          />
        )}
        <div className="raw-silk-veil absolute inset-0" />
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 64% 48% at 48% 40%, rgba(45,212,191,0.12), transparent 64%), radial-gradient(ellipse 52% 40% at 78% 45%, rgba(229,193,108,0.11), transparent 64%), linear-gradient(180deg, rgba(4,6,11,0.48) 0%, rgba(4,6,11,0.1) 35%, rgba(4,6,11,0.84) 82%, rgba(4,6,11,0.98) 100%)',
          }}
        />
      </div>

      {/* Compact Travel-Only Filter Strip (Budget Cap + 24H/48H/72H Window) */}
      <div className="pointer-events-none absolute inset-x-0 top-[92px] z-20 flex justify-center px-4 sm:top-[104px]">
        <div className="visor-liquid-ribbon pointer-events-auto flex flex-wrap items-center justify-center gap-3 rounded-full px-4 py-1.5 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-slate-300/80">{isFa ? 'سقف:' : 'Cap'}</span>
            <input
              type="range"
              min={160}
              max={480}
              step={20}
              value={budgetUsd}
              data-testid="travel-budget-slider"
              aria-label={isFa ? 'سقف بودجه سفر' : 'Travel budget cap'}
              onChange={(e) => onBudgetChange(Number(e.target.value))}
              className="vision-slider h-1 w-20 rounded-full bg-white/15 sm:w-28"
            />
            <span className="font-mono-tabular font-medium text-teal-200">
              ${budgetUsd}
            </span>
          </div>

          <span aria-hidden="true" className="text-white/15">
            |
          </span>

          <div className="flex items-center gap-2" role="group" aria-label="Trip window">
            {TIME_WINDOWS.map((hrs) => {
              const active = hrs === windowHours;
              return (
                <button
                  key={hrs}
                  type="button"
                  data-testid={`travel-window-${hrs}`}
                  onClick={() => onWindowChange(hrs)}
                  className={`cursor-pointer font-mono-tabular transition-colors ${
                    active ? 'font-semibold text-amber-200' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {hrs}H
                </button>
              );
            })}
          </div>

          {hasMovedAny && (
            <button
              type="button"
              data-testid="travel-reset-pins"
              onClick={onResetDeals}
              aria-label={isFa ? 'بازنشانی نقشه' : 'Reset deal pins'}
              className="inline-flex cursor-pointer items-center gap-1 text-sky-200 transition hover:text-white"
            >
              <RotateCcw className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>

      {/* 2. Radar Route Arcs From Origin to Budget Deals */}
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 h-full w-full"
      >
        <defs>
          <linearGradient id="radar-gold" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#2DD4BF" stopOpacity="0.45" />
            <stop offset="50%" stopColor="#F5D384" stopOpacity="0.96" />
            <stop offset="100%" stopColor="#D4A33A" stopOpacity="0.88" />
          </linearGradient>
          <linearGradient id="radar-cobalt" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#E5C16C" stopOpacity="0.45" />
            <stop offset="50%" stopColor="#60A5FA" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#2DD4BF" stopOpacity="0.92" />
          </linearGradient>
        </defs>

        {deals.map((deal) => {
          const metrics = computeTravelDealMetrics(deal, budgetUsd, windowHours);
          const isSelected = deal.id === activeDeal.id;
          const pathD = buildAtlasArcPath(
            ATLAS_ORIGIN_COORDS,
            deal.pos,
            deal.pos.x < ATLAS_ORIGIN_COORDS.x ? 1.15 : 0.92,
          );
          const strokeUrl =
            deal.energyTone === 'gold' ? 'url(#radar-gold)' : 'url(#radar-cobalt)';
          return (
            <g key={`travel-arc-${deal.id}`}>
              <path
                d={pathD}
                fill="none"
                stroke={strokeUrl}
                strokeWidth={isSelected ? '0.4' : '0.22'}
                strokeOpacity={!metrics.reachable ? 0.2 : isSelected ? 0.96 : 0.56}
                strokeLinecap="round"
              />
              {metrics.reachable && isSelected && (
                <path
                  d={pathD}
                  fill="none"
                  stroke="#FFF2C6"
                  strokeWidth="0.34"
                  strokeDasharray="1.8 6.8"
                  strokeLinecap="round"
                  className="animate-route-shimmer"
                />
              )}
            </g>
          );
        })}
      </svg>

      {/* Central Origin Radar Beacon */}
      <div
        style={{ left: `${ATLAS_ORIGIN_COORDS.x}%`, top: `${ATLAS_ORIGIN_COORDS.y}%` }}
        className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-1/2"
      >
        <div className="relative flex items-center justify-center">
          <span
            aria-hidden="true"
            className="animate-organic-ripple absolute h-10 w-10 rounded-full border border-teal-300/45 bg-teal-400/10"
          />
          <span className="h-2.5 w-2.5 rounded-full bg-white shadow-[0_0_18px_rgba(45,212,191,0.95)]" />
          <span className="absolute top-4 whitespace-nowrap font-display text-[11px] italic tracking-[0.18em] text-teal-100/85">
            {isFa ? 'مبدأ' : 'Origin'}
          </span>
        </div>
      </div>

      {/* 3. Interactive Budget Flight/Train/Stay Deal Pins */}
      {deals.map((deal) => {
        const metrics = computeTravelDealMetrics(deal, budgetUsd, windowHours);
        const isSelected = deal.id === activeDeal.id;
        const isDragging = deal.id === draggingId;
        const glowColor =
          deal.energyTone === 'gold'
            ? 'rgba(229, 193, 108, 0.94)'
            : 'rgba(45, 212, 191, 0.94)';
        const label = isFa ? deal.shortPinLabel.fa : deal.shortPinLabel.en;

        return (
          <button
            key={deal.id}
            type="button"
            data-testid={`travel-deal-pin-${deal.id}`}
            data-pin-x={Math.round(deal.pos.x)}
            data-pin-y={Math.round(deal.pos.y)}
            aria-pressed={isSelected}
            aria-label={`${isFa ? deal.destination.fa : deal.destination.en} — ${metrics.costDurationText}`}
            onPointerDown={(e) => handlePointerDown(e, deal)}
            onPointerMove={(e) => handlePointerMove(e, deal)}
            onPointerUp={(e) => handlePointerUp(e, deal)}
            onPointerCancel={(e) => handlePointerUp(e, deal)}
            style={{ left: `${deal.pos.x}%`, top: `${deal.pos.y}%` }}
            className={`group absolute z-20 flex min-h-[46px] min-w-[46px] -translate-x-1/2 -translate-y-1/2 touch-none items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-teal-300 ${
              isDragging ? 'z-30 cursor-grabbing scale-110' : 'cursor-grab'
            } ${metrics.reachable ? 'opacity-100' : 'opacity-45'}`}
          >
            {isSelected && (
              <span
                aria-hidden="true"
                className="animate-organic-ripple pointer-events-none absolute h-11 w-11 rounded-full border"
                style={{ borderColor: glowColor }}
              />
            )}
            <span
              className="relative flex h-6 w-6 items-center justify-center rounded-full transition-transform group-hover:scale-110"
              style={{
                background:
                  deal.energyTone === 'gold'
                    ? 'radial-gradient(circle, rgba(255,244,210,0.98) 0%, rgba(229,193,108,0.8) 48%, rgba(229,193,108,0.08) 100%)'
                    : 'radial-gradient(circle, rgba(204,251,241,0.98) 0%, rgba(45,212,191,0.8) 48%, rgba(45,212,191,0.08) 100%)',
                boxShadow: isSelected
                  ? `0 0 24px ${glowColor}`
                  : `0 0 14px ${glowColor}`,
              }}
            >
              <span className="h-2 w-2 rounded-full bg-white" />
            </span>
            <span
              className={`pointer-events-none absolute top-9 whitespace-nowrap ${
                isFa
                  ? 'font-sans text-xs font-medium'
                  : 'font-display text-sm tracking-wide sm:text-base'
              } ${isSelected ? 'text-white' : 'text-slate-200/85 group-hover:text-white'}`}
              style={{ textShadow: '0 2px 12px rgba(0,0,0,0.96)' }}
            >
              {label}
            </span>
          </button>
        );
      })}

      {/* 4. Context-Pure Travel Deal Data Card (Strictly Travel Details Only) */}
      <div className="pointer-events-none absolute inset-x-0 bottom-[114px] z-30 flex justify-center px-4 sm:bottom-[120px] sm:px-6">
        <AnimatePresence mode="wait">
          <motion.article
            key={activeDeal.id}
            data-testid="travel-deal-card"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={SPRINGS.snappy}
            className="visor-liquid-ribbon pointer-events-auto relative w-full max-w-[440px] rounded-3xl p-4 sm:max-w-[520px] sm:p-5"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-8 top-0 h-px"
              style={{
                background:
                  'linear-gradient(90deg, transparent, rgba(45,212,191,0.85) 40%, rgba(229,193,108,0.85) 75%, transparent)',
              }}
            />

            <div className="flex items-baseline justify-between gap-3">
              <div className="min-w-0">
                <h2
                  data-testid="travel-destination-title"
                  className={`truncate text-white ${
                    isFa
                      ? 'font-sans text-base font-semibold'
                      : 'font-display text-2xl font-medium leading-tight tracking-wide'
                  }`}
                >
                  {isFa ? activeDeal.destination.fa : activeDeal.destination.en}
                </h2>
                <p className="mt-0.5 truncate text-xs text-slate-300/85">
                  {isFa ? activeDeal.routeSummary.fa : activeDeal.routeSummary.en} ·{' '}
                  {activeMetrics.transitHours}h
                </p>
              </div>

              <div className="shrink-0 text-right">
                <div
                  data-testid="travel-cost-duration"
                  className="font-mono-tabular text-base font-semibold text-amber-200 sm:text-lg"
                  style={{ textShadow: '0 0 18px rgba(229,193,108,0.5)' }}
                >
                  {activeMetrics.costDurationText}
                </div>
                {!activeMetrics.reachable && (
                  <div className="text-[10px] font-medium text-rose-300">
                    {isFa ? 'بیش از بودجه انتخابی' : 'Over budget cap'}
                  </div>
                )}
              </div>
            </div>

            <p className="mt-2 text-xs leading-relaxed text-slate-200/85">
              {isFa ? activeDeal.highlight.fa : activeDeal.highlight.en}
            </p>

            {/* Expandable Micro-Trip Itinerary */}
            <AnimatePresence>
              {itineraryOpen && (
                <motion.ol
                  data-testid="travel-itinerary-list"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="mt-3 space-y-2 overflow-hidden border-t border-white/[0.08] pt-3"
                >
                  {activeDeal.itinerary.map((stop) => (
                    <li
                      key={`${activeDeal.id}-${stop.time}`}
                      className="flex items-start gap-3 text-xs"
                    >
                      <span className="font-mono-tabular shrink-0 text-teal-200/90">
                        {stop.time}
                      </span>
                      <div className="min-w-0">
                        <div className="font-medium text-white">
                          {isFa ? stop.title.fa : stop.title.en}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {isFa ? stop.detail.fa : stop.detail.en}
                        </div>
                      </div>
                    </li>
                  ))}
                </motion.ol>
              )}
            </AnimatePresence>

            {/* Travel Actions: View Itinerary + Book Now */}
            <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-white/[0.08] pt-3">
              <button
                type="button"
                data-testid="travel-itinerary-btn"
                onClick={() => setItineraryOpen((prev) => !prev)}
                className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 text-xs font-medium text-slate-200 transition hover:text-white"
              >
                <span>
                  {itineraryOpen
                    ? isFa
                      ? 'بستن برنامه سفر'
                      : 'Hide Itinerary'
                    : isFa
                      ? 'مشاهده برنامه سفر'
                      : 'View Itinerary'}
                </span>
                {itineraryOpen ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
              </button>

              <button
                type="button"
                data-testid="travel-book-now-btn"
                onClick={() => onBookDeal(activeDeal, activeMetrics.costDurationText)}
                className={`inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full px-4 py-2 text-xs font-semibold transition ${
                  isBooked
                    ? 'bg-emerald-400/20 text-emerald-200'
                    : 'bg-gradient-to-r from-teal-300 to-amber-200 text-slate-950 hover:brightness-105'
                }`}
              >
                {isBooked && <Check className="h-3.5 w-3.5" />}
                <span>
                  {isBooked
                    ? isFa
                      ? 'رزرو و ذخیره شد'
                      : 'Booked · In Artifacts'
                    : isFa
                      ? 'رزرو فوری'
                      : 'Book Now'}
                </span>
              </button>
            </div>
          </motion.article>
        </AnimatePresence>
      </div>
    </section>
  );
}

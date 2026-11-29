import { useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronsRight,
  Copy,
  RotateCcw,
  Ticket,
} from 'lucide-react';

interface SlideToBookControlProps {
  isRtl: boolean;
  cityLabel: string;
  routeCode: string;
  carrier: string;
  stayName: string;
  hoursWindow: number;
  totalUsd: number;
  budgetCapUsd: number;
  bookingStage: 'idle' | 'verifying' | 'holding' | 'locked';
  bookingCode: string | null;
  onTriggerBook: () => void;
  onResetBooking: () => void;
}

export function SlideToBookControl({
  isRtl,
  cityLabel,
  routeCode,
  carrier,
  stayName,
  hoursWindow,
  totalUsd,
  budgetCapUsd,
  bookingStage,
  bookingCode,
  onTriggerBook,
  onResetBooking,
}: SlideToBookControlProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [dragPct, setDragPct] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [copiedVoucher, setCopiedVoucher] = useState(false);

  const isBusy = bookingStage === 'verifying' || bookingStage === 'holding';
  const savingsUsd = Math.max(0, budgetCapUsd - totalUsd);

  const updateFromClientX = (clientX: number) => {
    const track = trackRef.current;
    if (!track) return 0;
    const rect = track.getBoundingClientRect();
    const usable = Math.max(1, rect.width - 56);
    const raw = isRtl ? rect.right - 28 - clientX : clientX - rect.left - 28;
    const pct = Math.max(0, Math.min(100, (raw / usable) * 100));
    setDragPct(pct);
    return pct;
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (isBusy || bookingStage === 'locked') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    updateFromClientX(e.clientX);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragging || isBusy || bookingStage === 'locked') return;
    const pct = updateFromClientX(e.clientX);
    if (pct >= 84) {
      setDragging(false);
      setDragPct(100);
      onTriggerBook();
    }
  };

  const handlePointerUp = () => {
    if (!dragging) return;
    setDragging(false);
    if (dragPct >= 78) {
      setDragPct(100);
      onTriggerBook();
    } else {
      setDragPct(0);
    }
  };

  const handleInstantConfirm = () => {
    if (isBusy || bookingStage === 'locked') return;
    setDragPct(100);
    onTriggerBook();
  };

  const handleCopyVoucher = async () => {
    const text = [
      `AI PETROS TRAVEL — BOARDING & STAY VOUCHER`,
      `Pass Code: ${bookingCode ?? 'PTR-READY'}`,
      `Destination: ${cityLabel} (${routeCode})`,
      `Carrier: ${carrier}`,
      `Keyless Stay: ${stayName}`,
      `Duration: ${hoursWindow}h · Locked Total: $${totalUsd} (Cap $${budgetCapUsd})`,
    ].join('\n');
    try {
      await navigator.clipboard?.writeText(text);
    } catch {
      // Safe fallback in restricted clipboard contexts
    }
    setCopiedVoucher(true);
    window.setTimeout(() => setCopiedVoucher(false), 1800);
  };

  if (bookingStage === 'locked' && bookingCode) {
    return (
      <div
        data-testid="travel-booking-voucher"
        className="rounded-2xl border border-emerald-400/35 bg-gradient-to-b from-emerald-500/[0.12] to-[#0A111A] p-5"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
              <CheckCircle2 className="h-4 w-4" />
              <span>{isRtl ? 'بلیط و اقامت قفل و صادر شد' : 'Ticket & Stay Voucher Confirmed'}</span>
            </div>
            <p className="mt-1 font-display text-lg font-semibold text-white">{cityLabel}</p>
            <p className="font-mono text-xs text-slate-300">
              {routeCode} · {carrier}
            </p>
          </div>

          {/* Crisp Mini QR Pass Pattern */}
          <div
            aria-label="Digital boarding pass code"
            className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white p-1.5"
          >
            <svg viewBox="0 0 21 21" className="h-full w-full fill-slate-950">
              <rect x="0" y="0" width="6" height="6" />
              <rect x="1" y="1" width="4" height="4" fill="#fff" />
              <rect x="2" y="2" width="2" height="2" />
              <rect x="15" y="0" width="6" height="6" />
              <rect x="16" y="1" width="4" height="4" fill="#fff" />
              <rect x="17" y="2" width="2" height="2" />
              <rect x="0" y="15" width="6" height="6" />
              <rect x="1" y="16" width="4" height="4" fill="#fff" />
              <rect x="2" y="17" width="2" height="2" />
              <rect x="8" y="2" width="2" height="2" />
              <rect x="11" y="4" width="2" height="4" />
              <rect x="8" y="8" width="5" height="2" />
              <rect x="9" y="12" width="2" height="4" />
              <rect x="13" y="10" width="4" height="2" />
              <rect x="15" y="14" width="4" height="4" />
              <rect x="8" y="17" width="4" height="2" />
            </svg>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2 border-y border-white/10 py-3 text-xs">
          <div>
            <span className="block text-[10px] uppercase tracking-wider text-slate-400">
              {isRtl ? 'کد بلیط' : 'Pass ID'}
            </span>
            <span className="font-mono font-semibold text-amber-300">{bookingCode}</span>
          </div>
          <div>
            <span className="block text-[10px] uppercase tracking-wider text-slate-400">
              {isRtl ? 'مبلغ کل' : 'Locked Total'}
            </span>
            <span className="font-mono font-semibold text-white">${totalUsd}</span>
          </div>
          <div>
            <span className="block text-[10px] uppercase tracking-wider text-slate-400">
              {isRtl ? 'صرفه‌جویی' : 'Under Cap'}
            </span>
            <span className="font-mono font-semibold text-emerald-300">+${savingsUsd}</span>
          </div>
        </div>

        <p className="mt-3 text-xs leading-relaxed text-slate-300">
          {isRtl
            ? `اقامت بدون کلید در ${stayName} و بلیط ${hoursWindow} ساعته در هسته عصبی پتروس ذخیره شد.`
            : `Keyless check-in at ${stayName} (${hoursWindow}h micro-trip) synced with Petros Neural Core.`}
        </p>

        <div className="mt-4 flex items-center gap-2">
          <button
            type="button"
            onClick={() => void handleCopyVoucher()}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-semibold text-slate-950 transition hover:bg-slate-100"
          >
            {copiedVoucher ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                <span>{isRtl ? 'کپی شد' : 'Voucher Copied'}</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>{isRtl ? 'کپی خلاصه بلیط' : 'Copy Voucher'}</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              setDragPct(0);
              onResetBooking();
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-white/35 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>{isRtl ? 'ویرایش' : 'Modify'}</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      {/* Tactile Slide-to-Book Track */}
      <div
        ref={trackRef}
        data-testid="travel-slide-track"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="relative flex h-14 w-full select-none items-center overflow-hidden rounded-2xl border border-amber-400/35 bg-[#0C121D] p-1.5 touch-none cursor-grab active:cursor-grabbing"
      >
        {/* Dynamic Progress Fill */}
        <div
          className="pointer-events-none absolute inset-y-0 start-0 bg-gradient-to-r from-amber-400/30 to-amber-300/55 transition-[width] duration-75"
          style={{ width: isBusy ? '100%' : `${Math.max(12, dragPct)}%` }}
        />

        {/* Center Instruction Copy */}
        <div className="pointer-events-none relative z-10 flex w-full items-center justify-center gap-2 px-14 text-xs font-semibold tracking-wide text-amber-100">
          {bookingStage === 'verifying' ? (
            <span>{isRtl ? 'در حال تایید نرخ زنده...' : 'Verifying Live Carrier Fare...'}</span>
          ) : bookingStage === 'holding' ? (
            <span>{isRtl ? 'در حال قفل اقامت و صدور بلیط...' : 'Holding Keyless Stay & Issuing Pass...'}</span>
          ) : (
            <>
              <Ticket className="h-3.5 w-3.5 text-amber-300" />
              <span>
                {isRtl
                  ? `بکشید برای رزرو بلیط · $${totalUsd}`
                  : `Slide to Book Ticket · $${totalUsd}`}
              </span>
            </>
          )}
        </div>

        {/* Draggable Tactile Thumb */}
        <div
          style={{
            transform: isRtl
              ? `translateX(-${(isBusy ? 100 : dragPct) * 2.1}px)`
              : `translateX(${(isBusy ? 100 : dragPct) * 0.01 * Math.max(0, (trackRef.current?.clientWidth ?? 320) - 58)}px)`,
          }}
          className="relative z-20 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-400 text-slate-950 shadow-[0_0_20px_rgba(251,191,36,0.45)] transition-transform duration-75"
        >
          <ChevronsRight className={`h-5 w-5 ${isRtl ? 'rotate-180' : ''}`} />
        </div>
      </div>

      {/* Accessible 1-Tap / Keyboard Confirmation Trigger */}
      <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
        <span>
          {isRtl
            ? 'یا برای رزرو سریع روی دکمه تایید کلیک کنید'
            : 'Drag thumb right or tap quick-lock below'}
        </span>
        <button
          type="button"
          data-testid="travel-auto-book-btn"
          disabled={isBusy}
          onClick={handleInstantConfirm}
          className="font-semibold text-amber-300 underline decoration-amber-400/40 underline-offset-4 transition hover:text-amber-200 disabled:opacity-50"
        >
          {isRtl ? 'صدور فوری ووچر' : 'Instant Book Ticket'}
        </button>
      </div>
    </div>
  );
}

import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, X } from 'lucide-react';
import { resolveLocalizedText } from '../types/api';
import { isRtlLanguageCode } from '../data/worldLanguages';
import { SPRINGS } from '../motion/transitions';
import type { StartupId } from '../modules/startups/data/startupsRegistry';
import type { NeuralSignal } from '../modules/startups/utils/neuralCore';

interface PetrosNeuralCoreBarProps {
  signal: NeuralSignal | null;
  language: string;
  onAction: (
    targetStartup: StartupId,
    presetHint?: NeuralSignal['primaryAction']['presetHint'],
  ) => void;
  onDismiss: () => void;
}

const ACCENT_LINE: Record<NeuralSignal['source'], string> = {
  medical: 'border-emerald-400/25 bg-emerald-950/35',
  pet: 'border-amber-400/25 bg-amber-950/35',
  travel: 'border-sky-400/25 bg-sky-950/35',
  gaming: 'border-cyan-400/25 bg-cyan-950/35',
  cinema: 'border-amber-400/25 bg-amber-950/30',
  music: 'border-violet-400/25 bg-violet-950/35',
};

const LABEL_COLOR: Record<NeuralSignal['source'], string> = {
  medical: 'text-emerald-300',
  pet: 'text-amber-300',
  travel: 'text-sky-300',
  gaming: 'text-cyan-300',
  cinema: 'text-amber-300',
  music: 'text-violet-300',
};

export function PetrosNeuralCoreBar({
  signal,
  language,
  onAction,
  onDismiss,
}: PetrosNeuralCoreBarProps) {
  const isRtl = isRtlLanguageCode(language);

  return (
    <AnimatePresence>
      {signal && (
        <motion.div
          key={signal.id}
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={SPRINGS.snappy}
          data-testid="petros-neural-core-bar"
          className={`relative z-30 w-full border-b backdrop-blur-xl ${
            ACCENT_LINE[signal.source] ?? ACCENT_LINE.medical
          }`}
        >
          <div className="mx-auto flex max-w-[1440px] flex-col gap-2.5 px-4 py-2.5 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs">
                <span className={`font-semibold ${LABEL_COLOR[signal.source] ?? 'text-emerald-300'}`}>
                  {isRtl ? 'پیشنهاد هم‌افزایی پتروس' : 'Petros Neural Core'}
                </span>
                <span aria-hidden="true" className="text-slate-600">
                  ·
                </span>
                <span className="font-medium text-white">
                  {resolveLocalizedText(signal.headline, language)}
                </span>
                <span aria-hidden="true" className="text-slate-600">
                  ·
                </span>
                <span className="font-mono text-[11px] tabular-nums text-slate-300">
                  {signal.metricsLabel}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-slate-400">
                {resolveLocalizedText(signal.detail, language)}
              </p>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <button
                type="button"
                data-testid="neural-core-primary-action"
                onClick={() =>
                  onAction(
                    signal.primaryAction.targetStartup,
                    signal.primaryAction.presetHint,
                  )
                }
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-slate-100 active:scale-[0.98]"
              >
                <span>{resolveLocalizedText(signal.primaryAction.label, language)}</span>
                <ArrowRight className={`h-3.5 w-3.5 ${isRtl ? 'rotate-180' : ''}`} />
              </button>

              {signal.secondaryAction && (
                <button
                  type="button"
                  data-testid="neural-core-secondary-action"
                  onClick={() => onAction(signal.secondaryAction!.targetStartup)}
                  className="inline-flex items-center whitespace-nowrap rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-white/30 hover:text-white"
                >
                  {resolveLocalizedText(signal.secondaryAction.label, language)}
                </button>
              )}

              <button
                type="button"
                aria-label={isRtl ? 'بستن اعلان' : 'Dismiss recommendation'}
                onClick={onDismiss}
                className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition hover:bg-white/[0.08] hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

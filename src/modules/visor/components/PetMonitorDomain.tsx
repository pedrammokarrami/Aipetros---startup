import { useState } from 'react';
import {
  Activity,
  Bookmark,
  Check,
  Droplets,
  Heart,
  Utensils,
  Volume2,
} from 'lucide-react';
import {
  type PetCompanionProfile,
  type PetQuickAction,
  type VisorLanguage,
} from '../ecosystemDomains';

const PET_COMPANION_BG =
  '/src/assets/images/pet_obsidian_companion_1795813872218.jpg';

interface PetMonitorDomainProps {
  language: VisorLanguage;
  profiles: PetCompanionProfile[];
  onLogActivity: (petId: PetCompanionProfile['id'], action: PetQuickAction) => void;
  onSavePetSnapshot: (profile: PetCompanionProfile) => void;
}

/**
 * Domain #5: Pet — Live Companion Behavior & Acoustic Monitor.
 * Dedicated warm-amber dark glass monitor tracking companion calm resonance,
 * heart rhythm, meals, hydration, enrichment play, and live behavior feed.
 */
export function PetMonitorDomain({
  language,
  profiles,
  onLogActivity,
  onSavePetSnapshot,
}: PetMonitorDomainProps) {
  const isFa = language === 'fa';
  const [activePetId, setActivePetId] = useState<PetCompanionProfile['id']>('luna');
  const [savedNotice, setSavedNotice] = useState<boolean>(false);
  const [bgBroken, setBgBroken] = useState<boolean>(false);

  const activePet =
    profiles.find((p) => p.id === activePetId) ?? profiles[0];

  const ringCircumference = 2 * Math.PI * 44;
  const ringOffset =
    ringCircumference - (activePet.calmScore / 100) * ringCircumference;

  return (
    <section
      data-testid="domain-stage-pet"
      aria-label={isFa ? 'پایش زنده رفتار و آرامش حیوان خانگی' : 'Live Pet Behavior and Acoustic Monitor'}
      className="relative h-full w-full overflow-y-auto bg-[#04060B]"
    >
      {/* Warm Obsidian Companion Backdrop */}
      <div className="pointer-events-none fixed inset-0">
        {!bgBroken ? (
          <img
            src={PET_COMPANION_BG}
            alt="Obsidian companion calm lighting backdrop"
            referrerPolicy="no-referrer"
            onError={() => setBgBroken(true)}
            className="h-full w-full object-cover opacity-32 saturate-105"
          />
        ) : null}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 68% 50% at 50% 34%, rgba(251,146,60,0.16), transparent 64%), linear-gradient(180deg, rgba(4,6,11,0.82) 0%, rgba(4,6,11,0.68) 46%, rgba(4,6,11,0.97) 100%)',
          }}
        />
      </div>

      <div className="relative z-10 mx-auto max-w-4xl space-y-4 px-4 pb-[132px] pt-[98px] sm:px-8 sm:pt-[110px]">
        {/* Companion Selector */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2" role="group" aria-label="Select pet">
            {profiles.map((pet) => {
              const active = pet.id === activePet.id;
              return (
                <button
                  key={pet.id}
                  type="button"
                  data-testid={`pet-select-${pet.id}`}
                  aria-pressed={active}
                  onClick={() => {
                    setActivePetId(pet.id);
                    setSavedNotice(false);
                  }}
                  className={`min-h-[40px] cursor-pointer rounded-full px-4 text-xs font-medium transition ${
                    active
                      ? 'bg-orange-400/25 text-orange-100'
                      : 'bg-white/[0.05] text-slate-400 hover:text-white'
                  }`}
                >
                  {isFa ? pet.name.fa : pet.name.en}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            data-testid="pet-save-snapshot-btn"
            onClick={() => {
              onSavePetSnapshot(activePet);
              setSavedNotice(true);
            }}
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-full bg-white/[0.06] px-3.5 text-xs text-orange-200 transition hover:bg-white/[0.12]"
          >
            {savedNotice ? (
              <Check className="h-3.5 w-3.5 text-emerald-300" />
            ) : (
              <Bookmark className="h-3.5 w-3.5" />
            )}
            <span>
              {savedNotice
                ? isFa
                  ? 'ذخیره شد'
                  : 'Saved'
                : isFa
                  ? 'ثبت وضعیت'
                  : 'Save Snapshot'}
            </span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Calm Resonance Ring + Live Vitals */}
          <div className="visor-liquid-ribbon flex flex-col justify-between rounded-3xl p-5 lg:col-span-6">
            <div className="flex items-center gap-4">
              <div className="relative flex h-24 w-24 shrink-0 items-center justify-center">
                <svg className="h-24 w-24 -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
                  <circle
                    cx="50"
                    cy="50"
                    r="44"
                    fill="none"
                    stroke="rgba(255,255,255,0.1)"
                    strokeWidth="6"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r="44"
                    fill="none"
                    stroke="#FB923C"
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringOffset}
                    className="transition-all duration-500"
                  />
                </svg>
                <div className="absolute flex flex-col items-center">
                  <span
                    data-testid="pet-calm-score"
                    className="font-mono-tabular text-xl font-semibold text-orange-100"
                  >
                    {activePet.calmScore}%
                  </span>
                  <span className="text-[10px] text-slate-400">
                    {isFa ? 'آرامش' : 'Calm'}
                  </span>
                </div>
              </div>

              <div className="min-w-0">
                <h2 className="font-display text-3xl text-white">
                  {isFa ? activePet.name.fa : activePet.name.en}
                </h2>
                <p className="text-xs text-slate-400">
                  {isFa ? activePet.breed.fa : activePet.breed.en}
                </p>
                <p
                  data-testid="pet-behavior-state"
                  className="mt-1.5 text-xs font-medium text-orange-200"
                >
                  {isFa ? activePet.stateLabel.fa : activePet.stateLabel.en}
                </p>
              </div>
            </div>

            {/* Clean Unboxed Telemetry Strip */}
            <div className="mt-5 grid grid-cols-3 gap-2 border-t border-white/[0.08] pt-4 text-center">
              <div>
                <div className="font-mono-tabular text-base font-semibold text-white">
                  {activePet.heartRateBpm}
                </div>
                <div className="mt-0.5 flex items-center justify-center gap-1 text-[11px] text-slate-400">
                  <Heart className="h-3 w-3 text-orange-300" />
                  <span>BPM</span>
                </div>
              </div>
              <div>
                <div className="font-mono-tabular text-base font-semibold text-white">
                  {activePet.acousticHz} Hz
                </div>
                <div className="mt-0.5 text-[11px] text-slate-400">
                  {isFa ? 'باند صوتی' : 'Acoustic'}
                </div>
              </div>
              <div>
                <div
                  data-testid="pet-play-minutes"
                  className="font-mono-tabular text-base font-semibold text-white"
                >
                  {activePet.playMinutes}m
                </div>
                <div className="mt-0.5 text-[11px] text-slate-400">
                  {isFa ? 'بازی امروز' : 'Play Today'}
                </div>
              </div>
            </div>
          </div>

          {/* Quick Care Actions + Recent Behavior Log */}
          <div className="space-y-4 lg:col-span-6">
            <div className="visor-liquid-ribbon rounded-3xl p-4">
              <h3 className="text-xs font-medium tracking-[0.12em] text-slate-300">
                {isFa ? 'ثبت سریع فعالیت و آرامش صوتی' : 'Live Care & Acoustic Actions'}
              </h3>

              <div className="mt-3 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  data-testid="pet-action-meal"
                  onClick={() => onLogActivity(activePet.id, 'meal')}
                  className="flex min-h-[44px] cursor-pointer items-center justify-between rounded-2xl bg-white/[0.05] px-3.5 text-xs text-slate-100 transition hover:bg-white/[0.1]"
                >
                  <span className="inline-flex items-center gap-2">
                    <Utensils className="h-3.5 w-3.5 text-orange-300" />
                    <span>{isFa ? 'ثبت وعده' : 'Log Meal'}</span>
                  </span>
                  <span className="font-mono-tabular text-orange-200">
                    {activePet.mealsLogged}
                  </span>
                </button>

                <button
                  type="button"
                  data-testid="pet-action-water"
                  onClick={() => onLogActivity(activePet.id, 'water')}
                  className="flex min-h-[44px] cursor-pointer items-center justify-between rounded-2xl bg-white/[0.05] px-3.5 text-xs text-slate-100 transition hover:bg-white/[0.1]"
                >
                  <span className="inline-flex items-center gap-2">
                    <Droplets className="h-3.5 w-3.5 text-sky-300" />
                    <span>{isFa ? 'آب تازه' : 'Hydration'}</span>
                  </span>
                  <span className="font-mono-tabular text-sky-200">
                    {activePet.waterCups}
                  </span>
                </button>

                <button
                  type="button"
                  data-testid="pet-action-play"
                  onClick={() => onLogActivity(activePet.id, 'play')}
                  className="flex min-h-[44px] cursor-pointer items-center justify-between rounded-2xl bg-white/[0.05] px-3.5 text-xs text-slate-100 transition hover:bg-white/[0.1]"
                >
                  <span className="inline-flex items-center gap-2">
                    <Activity className="h-3.5 w-3.5 text-amber-300" />
                    <span>{isFa ? '+۱۵ دقیقه بازی' : '+15m Play'}</span>
                  </span>
                  <span className="font-mono-tabular text-amber-200">
                    {activePet.playMinutes}m
                  </span>
                </button>

                <button
                  type="button"
                  data-testid="pet-action-calm"
                  onClick={() => onLogActivity(activePet.id, 'calm-audio')}
                  className="flex min-h-[44px] cursor-pointer items-center justify-between rounded-2xl bg-orange-400/20 px-3.5 text-xs font-medium text-orange-100 transition hover:bg-orange-400/30"
                >
                  <span className="inline-flex items-center gap-2">
                    <Volume2 className="h-3.5 w-3.5 text-orange-200" />
                    <span>{isFa ? 'آرامش ۱۱۵Hz' : '115Hz Calm'}</span>
                  </span>
                </button>
              </div>
            </div>

            {/* Live Behavior Timeline */}
            <div className="visor-liquid-ribbon rounded-3xl p-4">
              <h3 className="text-xs font-medium tracking-[0.12em] text-slate-300">
                {isFa ? 'گزارش زنده رفتار' : 'Live Behavior Stream'}
              </h3>
              <ul className="mt-2.5 space-y-2">
                {activePet.recentLogs.map((entry, idx) => (
                  <li
                    key={`${activePet.id}-log-${idx}`}
                    className="border-b border-white/[0.06] pb-2 text-xs text-slate-200/90 last:border-b-0 last:pb-0"
                  >
                    {isFa ? entry.fa : entry.en}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

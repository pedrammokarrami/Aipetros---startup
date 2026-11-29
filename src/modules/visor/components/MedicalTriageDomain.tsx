import { useMemo, useState } from 'react';
import { AlertTriangle, Bookmark, Check, ShieldCheck, Stethoscope } from 'lucide-react';
import {
  MEDICAL_MEDICATIONS,
  MEDICAL_SYMPTOMS,
  evaluateMedicalTriage,
  type TriageEvaluation,
  type VisorLanguage,
} from '../ecosystemDomains';

const MEDICAL_LAB_BG =
  '/src/assets/images/medical_obsidian_lab_1795813872538.jpg';

interface MedicalTriageDomainProps {
  language: VisorLanguage;
  onSaveTriage: (evaluation: TriageEvaluation, symptomCount: number) => void;
}

/**
 * Domain #4: Medical — Symptom Triage & Medication Safety Check.
 * Dedicated emerald/cyan dark-glass clinical experience with interactive symptom
 * intake, severity/duration tuning, drug-interaction flagging, and clear disclaimer.
 */
export function MedicalTriageDomain({
  language,
  onSaveTriage,
}: MedicalTriageDomainProps) {
  const isFa = language === 'fa';
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>(['headache']);
  const [severity, setSeverity] = useState<number>(3);
  const [durationDays, setDurationDays] = useState<number>(1);
  const [selectedMeds, setSelectedMeds] = useState<string[]>([]);
  const [savedNotice, setSavedNotice] = useState<boolean>(false);
  const [bgBroken, setBgBroken] = useState<boolean>(false);

  const toggleSymptom = (id: string) => {
    setSelectedSymptoms((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
    setSavedNotice(false);
  };

  const toggleMed = (id: string) => {
    setSelectedMeds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
    setSavedNotice(false);
  };

  const evaluation = useMemo(
    () =>
      evaluateMedicalTriage(
        selectedSymptoms,
        severity,
        durationDays,
        selectedMeds,
      ),
    [selectedSymptoms, severity, durationDays, selectedMeds],
  );

  const urgencyStyles =
    evaluation.urgency === 'urgent'
      ? {
          text: 'text-rose-200',
          border: 'border-rose-400/35',
          bg: 'bg-rose-500/12',
          badgeLabel: isFa ? 'اولویت فوری' : 'Urgent Attention',
        }
      : evaluation.urgency === 'clinician'
        ? {
            text: 'text-amber-200',
            border: 'border-amber-400/30',
            bg: 'bg-amber-500/10',
            badgeLabel: isFa ? 'مشاوره پزشک' : 'Clinician Review',
          }
        : {
            text: 'text-emerald-200',
            border: 'border-emerald-400/25',
            bg: 'bg-emerald-500/10',
            badgeLabel: isFa ? 'مراقبت خانگی' : 'Self-Care & Monitor',
          };

  return (
    <section
      data-testid="domain-stage-medical"
      aria-label={isFa ? 'تریاژ هوشمند علائم و ایمنی دارو' : 'Clinical Symptom Triage and Medication Safety'}
      className="relative h-full w-full overflow-y-auto bg-[#04060B]"
    >
      {/* Clinical Emerald Obsidian Backdrop */}
      <div className="pointer-events-none fixed inset-0">
        {!bgBroken ? (
          <img
            src={MEDICAL_LAB_BG}
            alt="Dark clinical emerald diagnostic environment"
            referrerPolicy="no-referrer"
            onError={() => setBgBroken(true)}
            className="h-full w-full object-cover opacity-28 saturate-90"
          />
        ) : null}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 65% 48% at 50% 28%, rgba(52,211,153,0.14), transparent 64%), linear-gradient(180deg, rgba(4,6,11,0.84) 0%, rgba(4,6,11,0.72) 48%, rgba(4,6,11,0.97) 100%)',
          }}
        />
      </div>

      <div className="relative z-10 mx-auto max-w-4xl space-y-4 px-4 pb-[132px] pt-[98px] sm:px-8 sm:pt-[110px]">
        {/* Prominent Medical Disclaimer Banner */}
        <div
          role="note"
          className="flex items-center gap-2.5 rounded-2xl border border-emerald-300/20 bg-emerald-950/35 px-3.5 py-2.5 text-xs text-emerald-100/90"
        >
          <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-300" />
          <span>
            {isFa
              ? 'راهنمای پایش اولیه و غیردرمانی — در موارد اورژانسی با پزشک یا اورژانس تماس بگیرید.'
              : 'Informational symptom triage only — not a medical diagnosis. Seek emergency care for severe symptoms.'}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Left Column: Symptom Selection + Severity/Duration + Medications */}
          <div className="space-y-4 lg:col-span-7">
            <div className="visor-liquid-ribbon rounded-3xl p-4">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="font-display text-2xl text-white">
                  {isFa ? 'انتخاب علائم فعال' : 'Active Symptom Check'}
                </h2>
                <span className="font-mono-tabular text-xs text-emerald-200/90">
                  {selectedSymptoms.length} {isFa ? 'مورد' : 'selected'}
                </span>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2">
                {MEDICAL_SYMPTOMS.map((symptom) => {
                  const active = selectedSymptoms.includes(symptom.id);
                  return (
                    <button
                      key={symptom.id}
                      type="button"
                      data-testid={`medical-symptom-${symptom.id}`}
                      aria-pressed={active}
                      onClick={() => toggleSymptom(symptom.id)}
                      className={`min-h-[44px] cursor-pointer rounded-2xl border px-3 py-2 text-start text-xs transition ${
                        active
                          ? symptom.redFlag
                            ? 'border-rose-400/60 bg-rose-500/20 text-white'
                            : 'border-emerald-300/50 bg-emerald-400/18 text-white'
                          : 'border-white/[0.08] bg-white/[0.03] text-slate-300 hover:bg-white/[0.07]'
                      }`}
                    >
                      <div className="font-medium">
                        {isFa ? symptom.label.fa : symptom.label.en}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-400">
                        {isFa ? symptom.region.fa : symptom.region.en}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Severity & Duration Controls */}
              <div className="mt-4 grid grid-cols-1 gap-3 border-t border-white/[0.08] pt-3 sm:grid-cols-2">
                <div>
                  <div className="flex justify-between text-xs text-slate-300">
                    <span>{isFa ? 'شدت علائم' : 'Intensity'}</span>
                    <span className="font-mono-tabular font-medium text-emerald-200">
                      {severity}/10
                    </span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={10}
                    value={severity}
                    data-testid="medical-severity-slider"
                    aria-label={isFa ? 'شدت علائم' : 'Symptom intensity'}
                    onChange={(e) => setSeverity(Number(e.target.value))}
                    className="vision-slider mt-2 h-1 w-full rounded-full bg-white/15"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs text-slate-300">
                    <span>{isFa ? 'مدت زمان' : 'Duration'}</span>
                    <span className="font-mono-tabular font-medium text-emerald-200">
                      {durationDays === 1
                        ? isFa
                          ? '< ۲۴ ساعت'
                          : '< 24h'
                        : durationDays === 2
                          ? isFa
                            ? '۱ تا ۳ روز'
                            : '1–3 days'
                          : isFa
                            ? '۴+ روز'
                            : '4+ days'}
                    </span>
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    {[
                      { v: 1, en: '<24h', fa: 'امروز' },
                      { v: 2, en: '1–3d', fa: '۱–۳ روز' },
                      { v: 4, en: '4+d', fa: '۴+ روز' },
                    ].map((opt) => (
                      <button
                        key={opt.v}
                        type="button"
                        onClick={() => setDurationDays(opt.v)}
                        className={`min-h-[32px] flex-1 cursor-pointer rounded-xl text-xs transition ${
                          durationDays === opt.v
                            ? 'bg-emerald-400/25 font-medium text-emerald-100'
                            : 'bg-white/[0.04] text-slate-400 hover:text-white'
                        }`}
                      >
                        {isFa ? opt.fa : opt.en}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Medication Interaction Quick-Check */}
            <div className="visor-liquid-ribbon rounded-3xl p-4">
              <h3 className="text-xs font-medium tracking-[0.12em] text-slate-300">
                {isFa ? 'بررسی تداخل دارویی' : 'Current Medications Check'}
              </h3>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {MEDICAL_MEDICATIONS.map((med) => {
                  const active = selectedMeds.includes(med.id);
                  return (
                    <button
                      key={med.id}
                      type="button"
                      data-testid={`medical-med-${med.id}`}
                      aria-pressed={active}
                      onClick={() => toggleMed(med.id)}
                      className={`min-h-[38px] cursor-pointer rounded-full border px-3 text-xs transition ${
                        active
                          ? 'border-sky-300/60 bg-sky-400/20 text-white'
                          : 'border-white/[0.08] bg-white/[0.03] text-slate-300 hover:text-white'
                      }`}
                    >
                      {med.name}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Live Triage Assessment Result Card (First on mobile for instant feedback) */}
          <div className="order-first lg:order-last lg:col-span-5">
            <article
              data-testid="medical-triage-result"
              data-urgency={evaluation.urgency}
              className={`visor-liquid-ribbon flex h-full flex-col justify-between rounded-3xl border p-5 ${urgencyStyles.border}`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 text-xs font-semibold ${urgencyStyles.text}`}
                  >
                    {evaluation.urgency === 'urgent' ? (
                      <AlertTriangle className="h-4 w-4" />
                    ) : (
                      <Stethoscope className="h-4 w-4" />
                    )}
                    <span>{urgencyStyles.badgeLabel}</span>
                  </span>
                </div>

                <h3 className="font-display mt-3 text-2xl leading-snug text-white">
                  {isFa ? evaluation.headline.fa : evaluation.headline.en}
                </h3>

                <p className="mt-2 text-xs leading-relaxed text-slate-200/85">
                  {isFa ? evaluation.nextStep.fa : evaluation.nextStep.en}
                </p>

                {evaluation.interactionWarning && (
                  <div
                    data-testid="medical-interaction-warning"
                    className="mt-4 rounded-2xl border border-rose-400/35 bg-rose-500/15 p-3 text-xs leading-relaxed text-rose-100"
                  >
                    {isFa
                      ? evaluation.interactionWarning.fa
                      : evaluation.interactionWarning.en}
                  </div>
                )}
              </div>

              <div className="mt-5 border-t border-white/[0.08] pt-3.5">
                <button
                  type="button"
                  data-testid="medical-save-triage-btn"
                  onClick={() => {
                    onSaveTriage(evaluation, selectedSymptoms.length);
                    setSavedNotice(true);
                  }}
                  className="inline-flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-gradient-to-r from-emerald-300 to-cyan-200 px-4 text-xs font-semibold text-slate-950 transition hover:brightness-105"
                >
                  {savedNotice ? (
                    <>
                      <Check className="h-4 w-4" />
                      <span>
                        {isFa ? 'خلاصه تریاژ در آرشیو ذخیره شد' : 'Triage Summary Saved'}
                      </span>
                    </>
                  ) : (
                    <>
                      <Bookmark className="h-4 w-4" />
                      <span>
                        {isFa ? 'ذخیره گزارش تریاژ' : 'Save Triage Summary'}
                      </span>
                    </>
                  )}
                </button>
              </div>
            </article>
          </div>
        </div>
      </div>
    </section>
  );
}

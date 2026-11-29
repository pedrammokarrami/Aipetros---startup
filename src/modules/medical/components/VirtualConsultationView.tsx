import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookmarkPlus,
  Check,
  Copy,
  Download,
  FileText,
  ShieldAlert,
  Stethoscope,
  Trash2,
} from 'lucide-react';
import { resolveLocalizedText } from '../../../types/api';
import {
  PRE_RISK_FACTORS,
  SYMPTOM_OPTIONS,
  analyzeSymptomTriage,
  type DrugInteractionAlert,
  type MedicationItem,
  type SymptomId,
} from '../utils/medicalEngine';
import {
  buildDoctorVisitBrief,
  type BiometricVitals,
} from '../utils/biometricEngine';

interface VirtualConsultationViewProps {
  language: string;
  isRtl: boolean;
  vitals: BiometricVitals;
  activeCatalogMeds: MedicationItem[];
  customMeds: string[];
  interactions: DrugInteractionAlert[];
  onSaveSummaryToTimeline: (entry: {
    title: string;
    summary: string;
    metricOrDose: string;
  }) => void;
}

export function VirtualConsultationView({
  language,
  isRtl,
  vitals,
  activeCatalogMeds,
  customMeds,
  interactions,
  onSaveSummaryToTimeline,
}: VirtualConsultationViewProps) {
  const [selectedSymptoms, setSelectedSymptoms] = useState<SymptomId[]>([
    'headache',
    'fatigue',
  ]);
  const [durationDays, setDurationDays] = useState<number>(2);
  const [severity, setSeverity] = useState<number>(4);
  const [riskFactors, setRiskFactors] = useState<string[]>(['high-stress']);
  const [patientQuestion, setPatientQuestion] = useState(
    'Mild afternoon headache with elevated stress after two late work nights.',
  );
  const [doctorQuestions, setDoctorQuestions] = useState<string[]>([
    'Could my current medications interact or contribute to afternoon fatigue?',
    'Should I track morning resting heart rate and blood pressure for 14 days?',
  ]);
  const [newQuestionInput, setNewQuestionInput] = useState('');
  const [copiedBrief, setCopiedBrief] = useState(false);
  const [exportedBrief, setExportedBrief] = useState(false);
  const [savedToTimeline, setSavedToTimeline] = useState(false);

  const triage = useMemo(
    () =>
      analyzeSymptomTriage({
        symptoms: selectedSymptoms,
        durationDays,
        severity,
        preRiskFactors: riskFactors,
      }),
    [selectedSymptoms, durationDays, severity, riskFactors],
  );

  const toggleSymptom = (id: SymptomId) => {
    setSelectedSymptoms((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id],
    );
  };

  const toggleRiskFactor = (id: string) => {
    setRiskFactors((prev) =>
      prev.includes(id) ? prev.filter((r) => r !== id) : [...prev, id],
    );
  };

  const selectedSymptomLabels = useMemo(
    () =>
      SYMPTOM_OPTIONS.filter((opt) => selectedSymptoms.includes(opt.id)).map((opt) =>
        resolveLocalizedText(opt.label, 'en'),
      ),
    [selectedSymptoms],
  );

  const formattedSummary = useMemo(() => {
    const symptomHeader =
      selectedSymptomLabels.length > 0
        ? `Reported cues (${selectedSymptomLabels.join(', ')}, severity ${severity}/10, ${durationDays}d) — Triage guidance: ${resolveLocalizedText(triage.urgencyLabel, 'en')}. `
        : '';
    return buildDoctorVisitBrief({
      vitals,
      medications: [...activeCatalogMeds.map((m) => m.name), ...customMeds],
      interactionWarnings: interactions.map(
        (i) => `${resolveLocalizedText(i.title, 'en')} (${i.severity})`,
      ),
      symptomNote: `${symptomHeader}${patientQuestion}`,
      timelineWindow: `${durationDays} day(s) · Severity ${severity}/10`,
      questions: doctorQuestions,
    });
  }, [
    selectedSymptomLabels,
    severity,
    durationDays,
    triage.urgencyLabel,
    vitals,
    activeCatalogMeds,
    customMeds,
    interactions,
    patientQuestion,
    doctorQuestions,
  ]);

  const urgencyPalette =
    triage.urgency === 'emergency'
      ? {
          border: 'border-rose-400/50',
          bg: 'bg-rose-500/[0.12]',
          text: 'text-rose-200',
          bar: 'bg-rose-400',
        }
      : triage.urgency === 'urgent-care'
        ? {
            border: 'border-amber-400/45',
            bg: 'bg-amber-500/[0.11]',
            text: 'text-amber-200',
            bar: 'bg-amber-400',
          }
        : triage.urgency === 'schedule-clinic'
          ? {
              border: 'border-cyan-400/40',
              bg: 'bg-cyan-500/[0.09]',
              text: 'text-cyan-200',
              bar: 'bg-cyan-400',
            }
          : {
              border: 'border-emerald-400/40',
              bg: 'bg-emerald-500/[0.09]',
              text: 'text-emerald-200',
              bar: 'bg-emerald-400',
            };

  const handleAddQuestion = () => {
    const q = newQuestionInput.trim();
    if (!q) return;
    setDoctorQuestions((prev) => [...prev, q]);
    setNewQuestionInput('');
  };

  const handleCopySummary = async () => {
    try {
      await navigator.clipboard?.writeText(formattedSummary);
    } catch {
      // Safe fallback
    }
    setCopiedBrief(true);
    window.setTimeout(() => setCopiedBrief(false), 1800);
  };

  const handleDownloadSummary = () => {
    try {
      const blob = new Blob([formattedSummary], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `petros-consultation-summary-${new Date().toISOString().slice(0, 10)}.txt`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      // Safe fallback
    }
    setExportedBrief(true);
    window.setTimeout(() => setExportedBrief(false), 2000);
  };

  const handleSaveToTimeline = () => {
    onSaveSummaryToTimeline({
      title: isRtl
        ? `خلاصه مشاوره: ${resolveLocalizedText(triage.urgencyLabel, 'fa')}`
        : `Consultation Brief · ${resolveLocalizedText(triage.urgencyLabel, 'en')}`,
      summary: `${selectedSymptomLabels.join(', ') || 'General wellness check'} — ${patientQuestion.trim() || 'Prepared for clinician review.'}`,
      metricOrDose: `${vitals.heartRateBpm} BPM · Risk ${triage.riskScore}/100`,
    });
    setSavedToTimeline(true);
    window.setTimeout(() => setSavedToTimeline(false), 2200);
  };

  return (
    <section
      data-testid="medical-virtual-consult-view"
      className="mx-auto grid max-w-[1440px] grid-cols-1 lg:grid-cols-12"
    >
      {/* Left Column: Step 1 Interactive Symptom Intake & Context */}
      <div className="divide-y divide-white/[0.07] border-b border-white/[0.07] lg:col-span-6 lg:border-b-0 lg:border-e">
        <div className="p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-300">
                <Stethoscope className="h-3.5 w-3.5" />
                <span>{isRtl ? 'گام ۱ · ارزیابی علائم و پرسش‌ها' : 'Step 1 · Interactive Symptom & Question Intake'}</span>
              </span>
              <h2 className="mt-1 font-display text-lg font-semibold text-white">
                {isRtl ? 'اتاق مشاوره هوشمند' : 'Virtual Specialist Consultation Room'}
              </h2>
            </div>
            <span className="font-mono text-xs tabular-nums text-slate-400">
              {selectedSymptoms.length} {isRtl ? 'علامت انتخاب‌شده' : 'selected'}
            </span>
          </div>

          <p className="mt-2 text-xs leading-relaxed text-slate-400">
            {isRtl
              ? 'علائم فعلی خود را لمس کنید تا سطح فوریت، علائم هشدار اولیه و خلاصه استاندارد پزشک به‌صورت زنده تنظیم شود.'
              : 'Select active symptoms, set duration and intensity, or describe how you feel—triage clarity updates live.'}
          </p>

          {/* Clean Tactile Symptom Selector Grid */}
          <div className="mt-5 flex flex-wrap gap-2">
            {SYMPTOM_OPTIONS.map((opt) => {
              const active = selectedSymptoms.includes(opt.id);
              return (
                <button
                  key={opt.id}
                  type="button"
                  data-testid={`consult-symptom-${opt.id}`}
                  onClick={() => toggleSymptom(opt.id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition ${
                    active
                      ? opt.redFlag
                        ? 'border-rose-400/70 bg-rose-500/20 text-rose-100'
                        : 'border-emerald-400/60 bg-emerald-500/18 text-emerald-100'
                      : 'border-white/10 bg-white/[0.02] text-slate-300 hover:border-white/25 hover:text-white'
                  }`}
                >
                  {opt.redFlag && (
                    <AlertTriangle className="h-3 w-3 text-rose-300" />
                  )}
                  <span>{resolveLocalizedText(opt.label, language)}</span>
                </button>
              );
            })}
          </div>

          {/* Duration & Severity Sliders */}
          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="consult-duration-slider" className="text-slate-300">
                  {isRtl ? 'مدت زمان علائم' : 'Symptom Duration'}
                </label>
                <span className="font-mono font-semibold tabular-nums text-cyan-300">
                  {durationDays} {isRtl ? 'روز' : durationDays === 1 ? 'day' : 'days'}
                </span>
              </div>
              <input
                id="consult-duration-slider"
                data-testid="consult-duration-slider"
                type="range"
                min={1}
                max={14}
                value={durationDays}
                onChange={(e) => setDurationDays(Number(e.target.value))}
                className="mt-2 h-1.5 w-full cursor-pointer accent-cyan-400"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="consult-severity-slider" className="text-slate-300">
                  {isRtl ? 'شدت ناراحتی (۱ تا ۱۰)' : 'Intensity Scale (1–10)'}
                </label>
                <span className="font-mono font-semibold tabular-nums text-emerald-300">
                  {severity} / 10
                </span>
              </div>
              <input
                id="consult-severity-slider"
                data-testid="consult-severity-slider"
                type="range"
                min={1}
                max={10}
                value={severity}
                onChange={(e) => setSeverity(Number(e.target.value))}
                className="mt-2 h-1.5 w-full cursor-pointer accent-emerald-400"
              />
            </div>
          </div>

          {/* Context Risk Factors */}
          <div className="mt-6">
            <span className="text-xs font-medium text-slate-400">
              {isRtl ? 'عوامل زمینه‌ای اخیر' : 'Recent Context Factors'}
            </span>
            <div className="mt-2 flex flex-wrap gap-2">
              {PRE_RISK_FACTORS.map((rf) => {
                const active = riskFactors.includes(rf.id);
                return (
                  <button
                    key={rf.id}
                    type="button"
                    onClick={() => toggleRiskFactor(rf.id)}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs transition ${
                      active
                        ? 'border-cyan-400/50 bg-cyan-500/15 text-cyan-100'
                        : 'border-white/10 text-slate-400 hover:border-white/25 hover:text-slate-200'
                    }`}
                  >
                    {resolveLocalizedText(rf.label, language)}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Patient Notes */}
          <div className="mt-6">
            <label htmlFor="consult-patient-notes" className="text-xs font-medium text-slate-300">
              {isRtl ? 'توضیح وضعیت یا سوال اصلی شما' : 'Describe Your Symptoms or Main Question'}
            </label>
            <textarea
              id="consult-patient-notes"
              data-testid="consult-notes-textarea"
              rows={3}
              value={patientQuestion}
              onChange={(e) => setPatientQuestion(e.target.value)}
              className="mt-2 w-full rounded-xl border border-white/12 bg-white/[0.03] p-3 text-sm leading-relaxed text-white placeholder:text-slate-500 focus:border-emerald-400/50 focus:outline-none"
            />
          </div>
        </div>

        {/* Step 2: Live Triage Status & Urgency Clarity */}
        <div className="p-6 sm:p-8" data-testid="consult-triage-panel">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-400">
              {isRtl ? 'گام ۲ · وضعیت تریاژ و شفافیت فوریت' : 'Step 2 · Live Triage & Urgency Clarity'}
            </span>
            <span className="font-mono text-xs tabular-nums text-slate-300">
              {isRtl ? `شاخص توجه ${triage.riskScore}/100` : `Attention Index ${triage.riskScore}/100`}
            </span>
          </div>

          <div className={`mt-3 rounded-2xl border p-5 ${urgencyPalette.border} ${urgencyPalette.bg}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3
                data-testid="consult-urgency-label"
                className={`font-display text-lg font-semibold ${urgencyPalette.text}`}
              >
                {resolveLocalizedText(triage.urgencyLabel, language)}
              </h3>
              <span className="font-mono text-xs uppercase tracking-wider text-white/80">
                {triage.urgency}
              </span>
            </div>

            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className={`h-full transition-all duration-300 ${urgencyPalette.bar}`}
                style={{ width: `${triage.riskScore}%` }}
              />
            </div>

            <p className="mt-3 text-sm leading-relaxed text-slate-100">
              {resolveLocalizedText(triage.patternSummary, language)}
            </p>

            <div className="mt-4 space-y-2 border-t border-white/10 pt-3 text-xs text-slate-200">
              {triage.earlyWarningSigns.map((sign, i) => (
                <p key={i} className="flex items-start gap-2">
                  <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
                  <span>{resolveLocalizedText(sign, language)}</span>
                </p>
              ))}
              {triage.nextSteps.map((step, i) => (
                <p key={`step-${i}`} className="flex items-start gap-2 text-emerald-200/95">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-300" />
                  <span>{resolveLocalizedText(step, language)}</span>
                </p>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Right Column: Step 3 Structured Doctor Consultation Summary */}
      <div
        data-testid="doctor-brief-panel"
        className="flex flex-col justify-between bg-[#080B11] p-6 sm:p-8 lg:col-span-6"
      >
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-cyan-300">
                <FileText className="h-3.5 w-3.5" />
                <span>{isRtl ? 'گام ۳ · خلاصه ساختاریافته برای پزشک' : 'Step 3 · Structured Doctor Consultation Summary'}</span>
              </span>
              <h2 className="mt-1 font-display text-lg font-semibold text-white">
                {isRtl ? 'گزارش آماده جلسه ویزیت' : 'Clinician-Ready Consultation Brief'}
              </h2>
            </div>
            <span className="font-mono text-xs tabular-nums text-emerald-300">
              {vitals.heartRateBpm} BPM · {activeCatalogMeds.length + customMeds.length}{' '}
              {isRtl ? 'دارو' : 'meds'}
            </span>
          </div>

          <p className="mt-1.5 text-xs text-slate-400">
            {resolveLocalizedText(triage.disclaimer, language)}
          </p>

          {/* Editable Questions for Your Doctor */}
          <div className="mt-6">
            <label className="text-xs font-medium text-slate-300">
              {isRtl ? 'سوالاتی که می‌خواهید از پزشک بپرسید' : 'Questions to Ask Your Doctor'}
            </label>
            <ul className="mt-2 divide-y divide-white/[0.06] border-y border-white/[0.06]">
              {doctorQuestions.map((q, idx) => (
                <li
                  key={idx}
                  className="flex items-center justify-between gap-2 py-2.5 text-xs text-slate-200"
                >
                  <span>
                    {idx + 1}. {q}
                  </span>
                  <button
                    type="button"
                    aria-label={`Delete question ${idx + 1}`}
                    onClick={() =>
                      setDoctorQuestions((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="text-slate-500 hover:text-rose-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>

            <div className="mt-2.5 flex gap-2">
              <input
                type="text"
                data-testid="doctor-question-input"
                value={newQuestionInput}
                onChange={(e) => setNewQuestionInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleAddQuestion();
                }}
                placeholder={
                  isRtl ? 'سوال جدیدی برای پزشک بنویسید...' : 'Add a question for your doctor...'
                }
                className="min-w-0 flex-1 rounded-xl border border-white/12 bg-white/[0.03] px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-emerald-400/50 focus:outline-none"
              />
              <button
                type="button"
                data-testid="doctor-question-add-btn"
                onClick={handleAddQuestion}
                className="rounded-xl border border-white/15 px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:border-emerald-400/45 hover:text-white"
              >
                {isRtl ? 'افزودن' : 'Add'}
              </button>
            </div>
          </div>

          {/* Live Structured Summary Document */}
          <div className="mt-6">
            <span className="text-xs font-medium text-slate-400">
              {isRtl ? 'پیش‌نمایش زنده خلاصه ویزیت' : 'Live Structured Summary Preview'}
            </span>
            <pre
              data-testid="consult-summary-preview"
              className="studio-scroll mt-2 max-h-64 overflow-auto rounded-xl border border-white/[0.08] bg-black/50 p-4 font-mono text-[11px] leading-relaxed text-slate-300 whitespace-pre-wrap"
            >
              {formattedSummary}
            </pre>
          </div>
        </div>

        {/* Action Row: Save to Care Timeline, Export, Copy */}
        <div className="mt-6 flex flex-wrap items-center gap-2.5 border-t border-white/[0.07] pt-5">
          <button
            type="button"
            data-testid="consult-save-timeline-btn"
            onClick={handleSaveToTimeline}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-4 py-2.5 text-xs font-semibold text-slate-950 transition hover:bg-emerald-300"
          >
            {savedToTimeline ? (
              <>
                <Check className="h-3.5 w-3.5" />
                <span>{isRtl ? 'در تایم‌لاین ذخیره شد' : 'Saved to Care Timeline'}</span>
              </>
            ) : (
              <>
                <BookmarkPlus className="h-3.5 w-3.5" />
                <span>{isRtl ? 'ذخیره در تایم‌لاین سلامت' : 'Save to Care Timeline'}</span>
              </>
            )}
          </button>

          <button
            type="button"
            data-testid="doctor-brief-export-btn"
            onClick={handleDownloadSummary}
            className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-semibold text-slate-950 transition hover:bg-slate-100"
          >
            <Download className="h-3.5 w-3.5" />
            <span>
              {exportedBrief
                ? isRtl
                  ? 'ذخیره شد'
                  : 'Downloaded (.txt)'
                : isRtl
                  ? 'خروجی (.txt)'
                  : 'Export .txt'}
            </span>
          </button>

          <button
            type="button"
            data-testid="doctor-brief-copy-btn"
            onClick={() => void handleCopySummary()}
            className="inline-flex items-center gap-2 rounded-xl border border-white/15 px-4 py-2.5 text-xs font-medium text-slate-200 transition hover:border-white/30 hover:text-white"
          >
            {copiedBrief ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                <span>{isRtl ? 'کپی شد' : 'Copied to Clipboard'}</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>{isRtl ? 'کپی خلاصه' : 'Copy Summary'}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </section>
  );
}

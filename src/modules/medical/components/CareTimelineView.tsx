import { useMemo, useState } from 'react';
import {
  CalendarClock,
  Check,
  ClipboardList,
  FlaskConical,
  Pill,
  Plus,
  Sparkles,
} from 'lucide-react';
import { resolveLocalizedText } from '../../../types/api';
import {
  filterCareLogEntries,
  type BiometricVitals,
  type CareLogEntry,
  type CareLogKind,
  type HealthTwinNode,
} from '../utils/biometricEngine';

interface CareTimelineViewProps {
  language: string;
  isRtl: boolean;
  vitals: BiometricVitals;
  entries: CareLogEntry[];
  twinNodes: HealthTwinNode[];
  onAddEntry: (entry: {
    kind: CareLogKind;
    title: string;
    summary: string;
    metricOrDose: string;
  }) => void;
  onToggleComplete: (id: string) => void;
  onSendRecoverySignal: () => void;
}

export function CareTimelineView({
  language,
  isRtl,
  vitals,
  entries,
  twinNodes,
  onAddEntry,
  onToggleComplete,
  onSendRecoverySignal,
}: CareTimelineViewProps) {
  const [filter, setFilter] = useState<'all' | CareLogKind>('all');
  const [selectedTwinId, setSelectedTwinId] = useState<string>(twinNodes[0]?.id ?? 'autonomic');

  const [newKind, setNewKind] = useState<CareLogKind>('followup');
  const [newTitle, setNewTitle] = useState('');
  const [newMetric, setNewMetric] = useState('');
  const [newSummary, setNewSummary] = useState('');

  const filteredEntries = useMemo(
    () => filterCareLogEntries(entries, filter),
    [entries, filter],
  );

  const activeTwin = twinNodes.find((n) => n.id === selectedTwinId) ?? twinNodes[0];

  const handleCreateEntry = () => {
    if (!newTitle.trim()) return;
    onAddEntry({
      kind: newKind,
      title: newTitle.trim(),
      summary: newSummary.trim() || `Vitals at check-in: ${vitals.heartRateBpm} BPM, SpO2 ${vitals.spo2Pct}%.`,
      metricOrDose: newMetric.trim() || `${vitals.heartRateBpm} BPM · Logged`,
    });
    setNewTitle('');
    setNewMetric('');
    setNewSummary('');
  };

  const kindLabel = (kind: CareLogKind) => {
    switch (kind) {
      case 'lab':
        return isRtl ? 'آزمایش' : 'Lab';
      case 'prescription':
        return isRtl ? 'دارو' : 'Prescription';
      case 'followup':
        return isRtl ? 'پیگیری' : 'Follow-Up';
      case 'consult-prep':
        return isRtl ? 'یادداشت ویزیت' : 'Check-In / Prep';
    }
  };

  const KindIcon = ({ kind }: { kind: CareLogKind }) => {
    switch (kind) {
      case 'lab':
        return <FlaskConical className="h-3.5 w-3.5 text-cyan-300" />;
      case 'prescription':
        return <Pill className="h-3.5 w-3.5 text-emerald-300" />;
      case 'followup':
        return <CalendarClock className="h-3.5 w-3.5 text-amber-300" />;
      case 'consult-prep':
        return <ClipboardList className="h-3.5 w-3.5 text-sky-300" />;
    }
  };

  return (
    <section
      data-testid="medical-care-timeline-view"
      className="mx-auto grid max-w-[1440px] grid-cols-1 lg:grid-cols-12"
    >
      {/* Left: Interactive Care Timeline & Health Log */}
      <div className="border-b border-white/[0.07] p-6 sm:p-8 lg:col-span-7 lg:border-b-0 lg:border-e">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-white">
              {isRtl ? 'تایم‌لاین مراقبت و دفترچه سلامت' : 'Care Timeline & Health Log'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              {isRtl
                ? 'ثبت چک‌این‌های روزانه، نتایج آزمایش، نسخه‌ها و یادآوری پیگیری پزشک.'
                : 'Track daily check-ins, lab panels, prescriptions, and upcoming clinician follow-ups.'}
            </p>
          </div>

          {/* Filter Control */}
          <div className="inline-flex rounded-lg border border-white/10 p-0.5 text-xs">
            {(
              [
                ['all', isRtl ? 'همه' : 'All'],
                ['consult-prep', isRtl ? 'چک‌این' : 'Check-Ins'],
                ['followup', isRtl ? 'پیگیری' : 'Follow-Ups'],
                ['lab', isRtl ? 'آزمایش' : 'Labs'],
                ['prescription', isRtl ? 'دارو' : 'Rx'],
              ] as Array<['all' | CareLogKind, string]>
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setFilter(val)}
                className={`rounded-md px-2.5 py-1 font-medium transition ${
                  filter === val ? 'bg-white/15 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Quick Add Check-In / Follow-Up Form */}
        <div className="mt-5 rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4">
          <div className="flex flex-wrap gap-2">
            <select
              aria-label="Entry category"
              value={newKind}
              onChange={(e) => setNewKind(e.target.value as CareLogKind)}
              className="rounded-xl border border-white/12 bg-[#0B1018] px-3 py-2 text-xs text-slate-200 focus:outline-none"
            >
              <option value="consult-prep">{isRtl ? 'چک‌این روزانه' : 'Check-In Note'}</option>
              <option value="followup">{isRtl ? 'یادآوری پیگیری' : 'Follow-Up'}</option>
              <option value="lab">{isRtl ? 'نتیجه آزمایش' : 'Lab Result'}</option>
              <option value="prescription">{isRtl ? 'یادداشت دارو' : 'Rx Note'}</option>
            </select>
            <input
              type="text"
              data-testid="care-log-title-input"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleCreateEntry();
              }}
              placeholder={
                isRtl
                  ? 'عنوان چک‌این یا پیگیری (مثلاً فشار خون صبحگاهی)...'
                  : 'Log check-in, BP reading, or doctor follow-up...'
              }
              className="min-w-[180px] flex-1 rounded-xl border border-white/12 bg-white/[0.03] px-3.5 py-2 text-xs text-white placeholder:text-slate-500 focus:border-emerald-400/50 focus:outline-none"
            />
            <input
              type="text"
              aria-label="Metric or dose value"
              value={newMetric}
              onChange={(e) => setNewMetric(e.target.value)}
              placeholder={isRtl ? 'عدد / دوز' : 'e.g. 118/76 mmHg'}
              className="w-40 rounded-xl border border-white/12 bg-white/[0.03] px-3 py-2 font-mono text-xs text-white placeholder:text-slate-500 focus:border-emerald-400/50 focus:outline-none"
            />
          </div>
          <div className="mt-2.5 flex flex-wrap gap-2">
            <input
              type="text"
              aria-label="Optional care note"
              value={newSummary}
              onChange={(e) => setNewSummary(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleCreateEntry();
              }}
              placeholder={
                isRtl ? 'توضیح کوتاه اختیاری...' : 'Optional observation or follow-up note...'
              }
              className="min-w-[200px] flex-1 rounded-xl border border-white/10 bg-white/[0.02] px-3.5 py-2 text-xs text-slate-200 placeholder:text-slate-500 focus:border-emerald-400/50 focus:outline-none"
            />
            <button
              type="button"
              data-testid="care-log-add-btn"
              onClick={handleCreateEntry}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-400 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-emerald-300"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{isRtl ? 'ثبت در تایم‌لاین' : 'Add Entry'}</span>
            </button>
          </div>
        </div>

        {/* Hairline Chronological Care Log */}
        <div
          data-testid="care-timeline-list"
          className="mt-6 divide-y divide-white/[0.07] border-y border-white/[0.07]"
        >
          {filteredEntries.map((entry) => (
            <div key={entry.id} className="flex items-start gap-4 py-4">
              {entry.kind === 'followup' ? (
                <button
                  type="button"
                  data-testid={`care-log-toggle-${entry.id}`}
                  aria-label={`Mark ${resolveLocalizedText(entry.title, language)} complete`}
                  onClick={() => onToggleComplete(entry.id)}
                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
                    entry.completed
                      ? 'border-emerald-400 bg-emerald-400 text-slate-950'
                      : 'border-white/25 hover:border-emerald-400'
                  }`}
                >
                  {entry.completed && <Check className="h-3.5 w-3.5" />}
                </button>
              ) : (
                <span className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-white/[0.05]">
                  <KindIcon kind={entry.kind} />
                </span>
              )}

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3
                    className={`text-sm font-medium ${
                      entry.completed ? 'text-slate-500 line-through' : 'text-white'
                    }`}
                  >
                    {resolveLocalizedText(entry.title, language)}
                  </h3>
                  <span className="font-mono text-xs tabular-nums text-emerald-300">
                    {entry.metricOrDose}
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">
                  {resolveLocalizedText(entry.summary, language)}
                </p>
                <div className="mt-1.5 flex items-center gap-2 text-[11px] text-slate-500">
                  <span className="font-mono">{entry.date}</span>
                  <span>·</span>
                  <span>{kindLabel(entry.kind)}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Right: Predictive Health Twin Readiness Rail */}
      <div className="flex flex-col justify-between bg-[#080B11] lg:col-span-5">
        <div className="divide-y divide-white/[0.07]">
          <div className="p-6 sm:p-8">
            <h3 className="font-display text-lg font-semibold text-white">
              {isRtl ? 'دوقلوی پیش‌نگر سلامت' : 'Predictive Health Twin'}
            </h3>
            <p className="mt-0.5 text-xs text-slate-400">
              {isRtl
                ? 'آمادگی سیستم‌های حیاتی بر اساس آخرین اسکن نوری شما'
                : 'System readiness derived from your live biometric baseline.'}
            </p>
          </div>

          {twinNodes.map((node) => {
            const selected = node.id === activeTwin?.id;
            return (
              <button
                key={node.id}
                type="button"
                onClick={() => setSelectedTwinId(node.id)}
                className={`flex w-full items-center justify-between gap-4 px-6 py-4 text-start transition ${
                  selected ? 'bg-white/[0.04]' : 'hover:bg-white/[0.02]'
                }`}
              >
                <div>
                  <p className="text-sm font-semibold text-white">
                    {resolveLocalizedText(node.label, language)}
                  </p>
                  <p className="mt-0.5 font-mono text-xs tabular-nums text-slate-400">
                    {node.metricText}
                  </p>
                </div>
                <div className="text-end">
                  <span
                    className={`font-mono text-2xl font-semibold tabular-nums ${
                      node.status === 'elevated'
                        ? 'text-amber-300'
                        : node.status === 'watch'
                          ? 'text-cyan-300'
                          : 'text-emerald-300'
                    }`}
                  >
                    {node.score}
                  </span>
                  <span className="ms-1 text-xs text-slate-500">/100</span>
                </div>
              </button>
            );
          })}

          {activeTwin && (
            <div className="p-6 sm:p-8">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-emerald-300">
                  {resolveLocalizedText(activeTwin.label, language)}
                </span>
                <span className="font-mono text-xs uppercase text-slate-400">
                  {activeTwin.status}
                </span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                {resolveLocalizedText(activeTwin.preventiveAlert, language)}
              </p>
              <p className="mt-3 text-xs font-medium text-cyan-300">
                {isRtl ? 'گام بازیابی پیشنهادی' : 'Recommended Recovery Step'}
              </p>
              <p className="mt-1 text-sm leading-relaxed text-white">
                {resolveLocalizedText(activeTwin.recoveryAction, language)}
              </p>
              <button
                type="button"
                onClick={onSendRecoverySignal}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-semibold text-slate-950 transition hover:bg-slate-100"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>
                  {isRtl
                    ? 'ارسال به هسته عصبی پتروس'
                    : 'Sync Recovery to Petros Neural Core'}
                </span>
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

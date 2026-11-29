import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  CheckCircle2,
  Circle,
  Clock3,
  ExternalLink,
  Plus,
  Wrench,
} from 'lucide-react';
import { resolveLocalizedText, type Language } from '../../types/api';
import { WorldLanguagePicker } from '../../components/WorldLanguagePicker';
import {
  DEPARTMENT_META,
  computeDepartmentProgress,
  computeStartupOverallProgress,
  getStartupById,
  type DepartmentId,
  type DepartmentTask,
  type StartupId,
  type TaskStatus,
} from './data/startupsRegistry';
import { SPRINGS } from '../../motion/transitions';

interface BuildRoomWorkspaceProps {
  startupId: StartupId;
  tasks: DepartmentTask[];
  language: Language;
  onSetLanguage: (language: Language) => void;
  onCycleTaskStatus: (taskId: string) => void;
  onAddTask: (department: DepartmentId, title: string, owner: string, deliverable: string) => void;
  onOpenLive: () => void;
  onBackToHub: () => void;
}

/**
 * 5-Room Build Workspace (Planner, Dev, Design, Growth, QA) wired dynamically
 * to the active startup so every department shows authentic domain work.
 */
export function BuildRoomWorkspace({
  startupId,
  tasks,
  language,
  onSetLanguage,
  onCycleTaskStatus,
  onAddTask,
  onOpenLive,
  onBackToHub,
}: BuildRoomWorkspaceProps) {
  const isFa = String(language).toLowerCase().startsWith('fa');
  const startup = getStartupById(startupId);

  const [activeDepartment, setActiveDepartment] = useState<DepartmentId>('planner');
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskOwner, setNewTaskOwner] = useState('');
  const [newTaskDeliverable, setNewTaskDeliverable] = useState('');

  const overallPercent = useMemo(() => computeStartupOverallProgress(tasks), [tasks]);

  const deptTasks = useMemo(
    () => tasks.filter((t) => t.department === activeDepartment),
    [tasks, activeDepartment],
  );

  const activeDeptMeta =
    DEPARTMENT_META.find((d) => d.id === activeDepartment) ?? DEPARTMENT_META[0];

  const handleSubmitNewTask = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTaskTitle.trim();
    if (!trimmed) return;
    onAddTask(
      activeDepartment,
      trimmed,
      newTaskOwner.trim() || `${activeDeptMeta.en} Lead`,
      newTaskDeliverable.trim() || 'Sprint Deliverable',
    );
    setNewTaskTitle('');
    setNewTaskOwner('');
    setNewTaskDeliverable('');
  };

  const renderStatusMeta = (status: TaskStatus) => {
    if (status === 'done') {
      return {
        icon: CheckCircle2,
        label: isFa ? 'تکمیل‌شده' : 'Done',
        cls: 'text-emerald-300 border-emerald-400/35 bg-emerald-500/12',
      };
    }
    if (status === 'in-progress') {
      return {
        icon: Clock3,
        label: isFa ? 'در حال اجرا' : 'In Progress',
        cls: 'text-amber-300 border-amber-400/35 bg-amber-500/12',
      };
    }
    return {
      icon: Circle,
      label: isFa ? 'در صف' : 'Queued',
      cls: 'text-slate-300 border-white/14 bg-white/[0.03]',
    };
  };

  return (
    <div
      data-testid="build-room-workspace"
      data-build-startup={startupId}
      className="min-h-screen w-full bg-[#07090D] obsidian-grid pb-16 text-slate-100"
      style={{ backgroundImage: startup.glowGradient }}
    >
      {/* Header */}
      <header className="sticky top-0 z-20 border-b border-white/[0.08] bg-[#07090D]/88 backdrop-blur-2xl">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={onBackToHub}
              aria-label={isFa ? 'بازگشت به هاب استارتاپ‌ها' : 'Back to Startups Hub'}
              className="titanium-btn flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-white/12 text-slate-200 hover:border-white/28"
            >
              <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
            </button>
            <div className="min-w-0">
              <div className={`font-mono text-[10px] font-semibold uppercase tracking-wider ${startup.badgeClass}`}>
                {isFa ? 'اتاق ساخت ۵ دپارتمانه' : '5-Room Build Workspace'} · {overallPercent}%
              </div>
              <h1 className="truncate font-display text-base font-bold text-white sm:text-lg">
                {resolveLocalizedText(startup.name, language)}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              data-testid="build-room-open-live"
              onClick={onOpenLive}
              className={`flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold text-white transition-all ${startup.buttonGradientClass}`}
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>{isFa ? 'مشاهده نسخه زنده' : 'Live Site / Preview'}</span>
            </button>
            <WorldLanguagePicker language={language} onSelectLanguage={onSetLanguage} />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 pt-6 sm:px-6">
        {/* Startup Milestone Banner */}
        <section className="brushed-titanium overflow-hidden rounded-3xl border border-white/12 bg-[#0B0E15]/92 p-5 shadow-[0_20px_54px_rgba(0,0,0,0.55)]">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Wrench className={`h-3.5 w-3.5 ${startup.activeIconClass}`} />
                <span>{resolveLocalizedText(startup.category, language)}</span>
                <span>·</span>
                <span className={startup.badgeClass}>
                  {resolveLocalizedText(startup.statusLabel, language)}
                </span>
              </div>
              <p className="text-sm leading-relaxed text-slate-200">
                {resolveLocalizedText(startup.milestoneSummary, language)}
              </p>
            </div>
            <div className="shrink-0 sm:min-w-[180px]">
              <div className="flex items-baseline justify-between text-xs">
                <span className="text-slate-400">
                  {isFa ? 'پیشرفت کل اسپرینت' : 'Sprint Completion'}
                </span>
                <span className="font-mono text-sm font-bold tabular-nums text-white">
                  {overallPercent}%
                </span>
              </div>
              <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-white/[0.08]">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{ width: `${overallPercent}%`, backgroundColor: startup.accentHex }}
                />
              </div>
            </div>
          </div>
        </section>

        {/* 5-Department Selector Strip */}
        <div
          role="tablist"
          aria-label={isFa ? 'دپارتمان‌های اتاق ساخت' : 'Build Room departments'}
          className="grid grid-cols-2 gap-2.5 sm:grid-cols-5"
        >
          {DEPARTMENT_META.map((dept) => {
            const stats = computeDepartmentProgress(tasks, dept.id);
            const active = activeDepartment === dept.id;
            return (
              <button
                key={dept.id}
                type="button"
                role="tab"
                aria-selected={active}
                data-testid={`build-dept-${dept.id}`}
                onClick={() => setActiveDepartment(dept.id)}
                className={`relative flex cursor-pointer flex-col justify-between gap-2 rounded-2xl border p-3.5 text-start transition-all ${
                  active
                    ? 'border-white/28 bg-[#121723] text-white shadow-[0_12px_30px_rgba(0,0,0,0.45)]'
                    : 'border-white/10 bg-[#0B0E15]/88 text-slate-300 hover:border-white/20'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-sm font-semibold">
                    {isFa ? dept.fa : dept.en}
                  </span>
                  <span className="font-mono text-xs tabular-nums text-slate-400">
                    {stats.done}/{stats.total}
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${stats.percent}%`,
                      backgroundColor: active ? startup.accentHex : 'rgba(148,163,184,0.45)',
                    }}
                  />
                </div>
              </button>
            );
          })}
        </div>

        {/* Active Department Tasks & Quick Add */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.45fr_0.85fr]">
          <section className="brushed-titanium overflow-hidden rounded-3xl border border-white/12 bg-[#0B0E15]/92 shadow-[0_24px_64px_rgba(0,0,0,0.58)]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-5 py-4">
              <div>
                <h2 className="font-display text-base font-semibold text-white">
                  {isFa ? activeDeptMeta.fa : activeDeptMeta.en}{' '}
                  {isFa ? '— کارهای فعال' : 'Room — Active Work'}
                </h2>
                <p className="text-xs text-slate-400">
                  {isFa ? activeDeptMeta.focusFa : activeDeptMeta.focusEn}
                </p>
              </div>
              <span className="font-mono text-xs tabular-nums text-slate-400">
                {deptTasks.length} {isFa ? 'مورد' : 'items'}
              </span>
            </div>

            <div data-testid="build-room-task-list" className="divide-y divide-white/[0.07]">
              {deptTasks.map((task) => {
                const statusUi = renderStatusMeta(task.status);
                const StatusIcon = statusUi.icon;
                return (
                  <motion.div
                    key={task.id}
                    layout
                    transition={SPRINGS.layout}
                    className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium leading-snug text-white">
                        {resolveLocalizedText(task.title, language)}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-400">
                        <span>{task.owner}</span>
                        <span>·</span>
                        <span className="font-mono text-[11px] text-slate-300">
                          {task.deliverable}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      data-testid={`build-task-status-${task.id}`}
                      onClick={() => onCycleTaskStatus(task.id)}
                      className={`flex min-h-[36px] shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors ${statusUi.cls}`}
                    >
                      <StatusIcon className="h-3.5 w-3.5" />
                      <span>{statusUi.label}</span>
                    </button>
                  </motion.div>
                );
              })}
            </div>
          </section>

          {/* Add New Department Task */}
          <aside className="brushed-titanium h-fit rounded-3xl border border-white/12 bg-[#0B0E15]/92 p-5 shadow-[0_24px_64px_rgba(0,0,0,0.58)]">
            <h3 className="font-display text-sm font-semibold text-white">
              {isFa
                ? `افزودن تسک به دپارتمان ${activeDeptMeta.fa}`
                : `Add Task to ${activeDeptMeta.en}`}
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              {isFa
                ? 'کارهای جدید مستقیماً به اتاق ساخت همین استارتاپ اضافه می‌شوند.'
                : 'Log a domain-specific deliverable directly into this startup’s department queue.'}
            </p>

            <form onSubmit={handleSubmitNewTask} className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs text-slate-300">
                  {isFa ? 'عنوان تسک' : 'Task description'}
                </label>
                <input
                  type="text"
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  data-testid="build-add-task-input"
                  placeholder={
                    isFa
                      ? 'مثلاً: افزودن فیلتر جدید به صفحه...'
                      : `New ${activeDeptMeta.en.toLowerCase()} milestone...`
                  }
                  className="min-h-[42px] w-full rounded-xl border border-white/12 bg-white/[0.04] px-3.5 text-xs text-white placeholder:text-slate-500 focus:border-sky-400/60 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs text-slate-300">
                    {isFa ? 'مسئول' : 'Owner'}
                  </label>
                  <input
                    type="text"
                    value={newTaskOwner}
                    onChange={(e) => setNewTaskOwner(e.target.value)}
                    placeholder="e.g. Neda · Eng"
                    className="min-h-[40px] w-full rounded-xl border border-white/12 bg-white/[0.04] px-3 text-xs text-white placeholder:text-slate-500 focus:border-sky-400/60 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-300">
                    {isFa ? 'خروجی' : 'Deliverable'}
                  </label>
                  <input
                    type="text"
                    value={newTaskDeliverable}
                    onChange={(e) => setNewTaskDeliverable(e.target.value)}
                    placeholder="e.g. Spec v1.1"
                    className="min-h-[40px] w-full rounded-xl border border-white/12 bg-white/[0.04] px-3 text-xs text-white placeholder:text-slate-500 focus:border-sky-400/60 focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                data-testid="build-add-task-submit"
                className={`flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-2xl border px-4 text-xs font-semibold text-white transition-all ${startup.buttonGradientClass}`}
              >
                <Plus className="h-4 w-4" />
                <span>{isFa ? 'ثبت در اتاق ساخت' : 'Add to Build Room'}</span>
              </button>
            </form>
          </aside>
        </div>
      </main>
    </div>
  );
}

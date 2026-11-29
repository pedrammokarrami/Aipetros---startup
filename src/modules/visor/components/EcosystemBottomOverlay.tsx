import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  Copy,
  Eye,
  Layers,
  MessageSquare,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import {
  computeLiveSiteProgress,
  type BottomOverlayTab,
  type BuildDepartmentNode,
  type DepartmentId,
  type EcosystemArtifact,
  type EcosystemDomain,
  type VisorLanguage,
} from '../ecosystemDomains';
import { SPRINGS } from '../../../motion/transitions';

interface EcosystemBottomOverlayProps {
  activeDomain: EcosystemDomain;
  language: VisorLanguage;
  departments: BuildDepartmentNode[];
  artifacts: EcosystemArtifact[];
  activeTab: BottomOverlayTab;
  onSelectTab: (tab: BottomOverlayTab) => void;
  onCycleDepartment: (deptId: DepartmentId) => void;
}

interface WorkspaceNote {
  id: string;
  sender: 'user' | 'workspace';
  text: string;
}

/**
 * Persistent, minimal bottom ecosystem control overlay dissociated from every domain view.
 * Integrates:
 * 1) Always-visible 5 department light-dots + '79% LIVE SITE' overall ecosystem progress
 * 2) Clean iOS-style navigation bar (Chat, Preview, Artifacts)
 */
export function EcosystemBottomOverlay({
  activeDomain,
  language,
  departments,
  artifacts,
  activeTab,
  onSelectTab,
  onCycleDepartment,
}: EcosystemBottomOverlayProps) {
  const isFa = language === 'fa';
  const [selectedDeptId, setSelectedDeptId] = useState<DepartmentId | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [chatDraft, setChatDraft] = useState<string>('');
  const [notes, setNotes] = useState<WorkspaceNote[]>([
    {
      id: 'note-1',
      sender: 'workspace',
      text: 'All 5 AI Petros domains are isolated and synced at 79% Live Site readiness.',
    },
  ]);

  const livePercent = computeLiveSiteProgress(departments);
  const selectedDept =
    departments.find((d) => d.id === selectedDeptId) ?? null;

  const handleCopyArtifact = (art: EcosystemArtifact) => {
    const content = `${art.title.en} (${art.metric}) — ${art.subtitle.en}`;
    navigator.clipboard?.writeText(content).catch(() => {});
    setCopiedId(art.id);
    window.setTimeout(() => setCopiedId(null), 1500);
  };

  const handleSendNote = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = chatDraft.trim();
    if (!trimmed) return;
    const domainLabel = activeDomain.charAt(0).toUpperCase() + activeDomain.slice(1);
    setNotes((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, sender: 'user', text: trimmed },
      {
        id: `w-${Date.now() + 1}`,
        sender: 'workspace',
        text: `Logged to ${domainLabel} build notes (${livePercent}% Live Site).`,
      },
    ]);
    setChatDraft('');
  };

  return (
    <>
      {/* Interactive Department Pulse Popover (Triggered Only When Clicking a Light-Dot) */}
      <AnimatePresence>
        {selectedDept && activeTab === 'preview' && (
          <motion.div
            key={selectedDept.id}
            data-testid="ecosystem-dept-popover"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={SPRINGS.snappy}
            className="visor-liquid-ribbon fixed inset-x-4 bottom-[106px] z-40 mx-auto flex max-w-[420px] items-center justify-between gap-3 rounded-2xl px-4 py-2.5 sm:bottom-[110px]"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs">
                <span
                  className="font-semibold"
                  style={{ color: selectedDept.glowHex }}
                >
                  {isFa ? selectedDept.label.fa : selectedDept.label.en}
                </span>
                <span aria-hidden="true" className="text-slate-500">
                  ·
                </span>
                <span className="font-mono-tabular text-slate-200">
                  {selectedDept.progress}%
                </span>
              </div>
              <p className="mt-0.5 truncate text-[11px] text-slate-300/85">
                {isFa
                  ? selectedDept.activeMilestone.fa
                  : selectedDept.activeMilestone.en}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                data-testid={`ecosystem-dept-advance-${selectedDept.id}`}
                onClick={() => onCycleDepartment(selectedDept.id)}
                className="inline-flex min-h-[34px] cursor-pointer items-center gap-1 rounded-full bg-amber-200/15 px-3 text-xs font-medium text-amber-200 transition hover:bg-amber-200/25"
              >
                <Sparkles className="h-3 w-3" />
                <span>{isFa ? 'ارتقا' : 'Advance'}</span>
              </button>
              <button
                type="button"
                aria-label={isFa ? 'بستن' : 'Close department detail'}
                onClick={() => setSelectedDeptId(null)}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-slate-400 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Workspace Chat Sheet (When Bottom 'Chat' Tab is Selected) */}
      <AnimatePresence>
        {activeTab === 'chat' && (
          <motion.aside
            role="dialog"
            aria-label={isFa ? 'گفتگوی فضای کاری' : 'Ecosystem Workspace Chat'}
            data-testid="ecosystem-chat-sheet"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={SPRINGS.snappy}
            className="visor-liquid-ribbon fixed inset-x-4 bottom-[106px] z-40 mx-auto max-w-[460px] rounded-3xl p-4 sm:bottom-[110px]"
          >
            <div className="flex items-center justify-between pb-2.5">
              <h3 className="font-display text-xl text-white">
                {isFa ? 'یادداشت‌های ساخت اکوسیستم' : 'Ecosystem Build Notes'}
              </h3>
              <button
                type="button"
                onClick={() => onSelectTab('preview')}
                aria-label={isFa ? 'بستن گفتگو' : 'Close chat'}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-40 space-y-2 overflow-y-auto py-1">
              {notes.map((n) => (
                <div
                  key={n.id}
                  className={`rounded-2xl px-3 py-2 text-xs ${
                    n.sender === 'user'
                      ? 'ms-8 bg-teal-400/18 text-teal-50'
                      : 'me-8 bg-white/[0.06] text-slate-200'
                  }`}
                >
                  {n.text}
                </div>
              ))}
            </div>

            <form onSubmit={handleSendNote} className="mt-3 flex items-center gap-2">
              <input
                type="text"
                value={chatDraft}
                data-testid="ecosystem-chat-input"
                onChange={(e) => setChatDraft(e.target.value)}
                placeholder={
                  isFa ? 'یادداشتی برای اتاق ساخت بنویسید...' : 'Add a note for the active domain...'
                }
                className="min-h-[40px] flex-1 rounded-full border border-white/10 bg-black/40 px-3.5 text-xs text-white placeholder:text-slate-500 focus:border-teal-300/50 focus:outline-none"
              />
              <button
                type="submit"
                data-testid="ecosystem-chat-send"
                aria-label={isFa ? 'ارسال یادداشت' : 'Send note'}
                className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-teal-300/20 text-teal-200 transition hover:bg-teal-300/30"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Saved Artifacts Sheet (When Bottom 'Artifacts' Tab is Selected) */}
      <AnimatePresence>
        {activeTab === 'artifacts' && (
          <motion.aside
            role="dialog"
            aria-label={isFa ? 'آرشیو آیتم‌های ذخیره‌شده' : 'Saved Ecosystem Artifacts'}
            data-testid="ecosystem-artifacts-sheet"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={SPRINGS.snappy}
            className="visor-liquid-ribbon fixed inset-x-4 bottom-[106px] z-40 mx-auto max-w-[460px] rounded-3xl p-4 sm:bottom-[110px]"
          >
            <div className="flex items-center justify-between pb-2.5">
              <h3 className="font-display text-xl text-white">
                {isFa ? 'آرشیو اکوسیستم' : 'Artifacts'}
              </h3>
              <button
                type="button"
                onClick={() => onSelectTab('preview')}
                aria-label={isFa ? 'بستن آرشیو' : 'Close artifacts'}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-[38vh] divide-y divide-white/[0.08] overflow-y-auto">
              {artifacts.map((art) => (
                <div
                  key={art.id}
                  className="flex items-start justify-between gap-3 py-2.5"
                >
                  <div className="min-w-0">
                    <div className="flex items-baseline gap-2">
                      <span className="truncate text-xs font-medium text-white">
                        {isFa ? art.title.fa : art.title.en}
                      </span>
                      <span className="font-mono-tabular shrink-0 text-[11px] text-amber-200">
                        {art.metric}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-[11px] text-slate-400">
                      {isFa ? art.subtitle.fa : art.subtitle.en}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyArtifact(art)}
                    aria-label={`Copy ${art.title.en}`}
                    className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-slate-400 hover:text-white"
                  >
                    {copiedId === art.id ? (
                      <Check className="h-3.5 w-3.5 text-emerald-300" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
              ))}
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Persistent Minimal Bottom Control Overlay (Dissociated from Main Domain Views) */}
      <footer
        data-testid="ecosystem-bottom-overlay"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-white/[0.08] bg-[#050810]/90 backdrop-blur-xl safe-bottom"
      >
        <div className="mx-auto max-w-5xl px-4 pb-2 pt-1.5 sm:px-8">
          {/* Row 1: Persistent 5 Department Light-Dots + Luminous Thread + 79% LIVE SITE */}
          <div
            dir="ltr"
            className="flex items-center justify-between gap-3 pb-1.5"
          >
            <div
              className="flex items-center gap-1"
              aria-label="Build Room department indicators"
            >
              {departments.map((dept) => {
                const isSelected = dept.id === selectedDeptId;
                return (
                  <button
                    key={dept.id}
                    type="button"
                    data-testid={`ecosystem-dept-dot-${dept.id}`}
                    aria-label={`${dept.label.en} (${dept.progress}%)`}
                    aria-pressed={isSelected}
                    onClick={() => {
                      onSelectTab('preview');
                      setSelectedDeptId((prev) =>
                        prev === dept.id ? null : dept.id,
                      );
                    }}
                    className="group relative flex h-7 w-7 cursor-pointer items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-amber-200"
                  >
                    <span
                      className={`rounded-full transition-all duration-200 ${
                        isSelected
                          ? 'h-3 w-3 scale-110'
                          : 'h-2 w-2 opacity-80 group-hover:scale-125 group-hover:opacity-100'
                      }`}
                      style={{
                        backgroundColor: isSelected ? '#FFFFFF' : dept.glowHex,
                        boxShadow: `0 0 10px ${dept.glowHex}`,
                      }}
                    />
                  </button>
                );
              })}
            </div>

            {/* Subtle luminous pulse line linking dots to Live Site progress */}
            <div
              aria-hidden="true"
              className="h-px flex-1 bg-gradient-to-r from-blue-400/20 via-emerald-300/35 to-amber-200/45"
            />

            {/* Always-Visible Overall Ecosystem Progress ('79% LIVE SITE') */}
            <div className="flex items-baseline gap-2">
              <span
                data-testid="ecosystem-live-progress"
                className="font-visor-script font-mono-tabular text-lg font-medium leading-none text-amber-100"
                style={{ textShadow: '0 0 14px rgba(229,193,108,0.4)' }}
              >
                {livePercent}%
              </span>
              <span className="text-[10px] font-medium tracking-[0.18em] text-slate-300/80 uppercase">
                {isFa ? 'سایت زنده' : 'LIVE SITE'}
              </span>
            </div>
          </div>

          {/* Row 2: Clean iOS-Style Bottom Navigation Bar (Chat, Preview, Artifacts) */}
          <nav
            aria-label={isFa ? 'نوار ناوبری پایین' : 'Workspace bottom navigation'}
            className="grid grid-cols-3 items-center border-t border-white/[0.06] pt-1"
          >
            <button
              type="button"
              data-testid="bottom-nav-chat"
              aria-pressed={activeTab === 'chat'}
              onClick={() => {
                setSelectedDeptId(null);
                onSelectTab(activeTab === 'chat' ? 'preview' : 'chat');
              }}
              className={`flex min-h-[44px] cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl transition-colors ${
                activeTab === 'chat'
                  ? 'text-teal-200'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              <MessageSquare className="h-4 w-4" />
              <span className="text-[10px] font-medium">
                {isFa ? 'چت' : 'Chat'}
              </span>
            </button>

            <button
              type="button"
              data-testid="bottom-nav-preview"
              aria-pressed={activeTab === 'preview'}
              onClick={() => {
                setSelectedDeptId(null);
                onSelectTab('preview');
              }}
              className={`flex min-h-[44px] cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl transition-colors ${
                activeTab === 'preview'
                  ? 'text-white'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              <Eye className="h-4 w-4" />
              <span className="text-[10px] font-medium">
                {isFa ? 'پیش‌نمایش' : 'Preview'}
              </span>
            </button>

            <button
              type="button"
              data-testid="bottom-nav-artifacts"
              aria-pressed={activeTab === 'artifacts'}
              onClick={() => {
                setSelectedDeptId(null);
                onSelectTab(activeTab === 'artifacts' ? 'preview' : 'artifacts');
              }}
              className={`relative flex min-h-[44px] cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl transition-colors ${
                activeTab === 'artifacts'
                  ? 'text-amber-200'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              <span className="relative inline-flex">
                <Layers className="h-4 w-4" />
                {artifacts.length > 0 && (
                  <span
                    data-testid="bottom-artifacts-count"
                    className="font-mono-tabular absolute -right-3 -top-1 text-[10px] font-semibold text-amber-200"
                  >
                    {artifacts.length}
                  </span>
                )}
              </span>
              <span className="text-[10px] font-medium">
                {isFa ? 'آرشیو' : 'Artifacts'}
              </span>
            </button>
          </nav>
        </div>
      </footer>
    </>
  );
}

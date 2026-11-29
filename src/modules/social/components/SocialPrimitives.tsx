import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Bookmark,
  CheckCircle2,
  ExternalLink,
  Heart,
  MapPin,
  MessageCircle,
  MessageSquare,
  Plus,
  Search,
  Send,
  ShieldCheck,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { ENTER_FROM_BOTTOM, SPRINGS } from '../../../motion/transitions';
import { DEFAULT_SOCIAL_COPY, type SocialSpaceDescriptor } from '../socialData';
import { filterBuddyMatches, filterSocialPosts } from '../socialLogic';
import type {
  DirectMessageThread,
  NewSocialPostInput,
  SocialBuddyProfile,
  SocialGroup,
  SocialPost,
  SocialSortOption,
  SocialSubView,
} from '../types';
import { SocialMediaImage } from './SocialMediaImage';

export interface WorldThemeTokens {
  mode: 'dark' | 'light';
  glassSurface: string;
  glassSubtle: string;
  glassElevated: string;
  hairline: string;
  headingFont: string;
  titleText: string;
  bodyText: string;
  mutedText: string;
  accentText: string;
  accentIndicator: string;
  accentSolidBtn: string;
  accentSoftSurface: string;
  secondaryBtn: string;
  ghostBtn: string;
  input: string;
  avatarBg: string;
  bubbleMe: string;
  bubbleOther: string;
  modalOverlay: string;
  modalPanel: string;
}

/* ==================== MOBILE FLOATING SPATIAL BOTTOM DOCK ==================== */

export interface DockNavItem {
  id: SocialSubView;
  shortLabel: string;
  label: string;
  icon: React.FC<{ className?: string }>;
}

interface MobileSpatialBottomDockProps {
  items: DockNavItem[];
  activeView: SocialSubView;
  onChangeView: (view: SocialSubView) => void;
  dockClassName: string;
  activeIndicatorClassName: string;
  activeTextClassName: string;
  idleTextClassName: string;
  layoutNamespace: string;
}

export const MobileSpatialBottomDock: React.FC<MobileSpatialBottomDockProps> = ({
  items,
  activeView,
  onChangeView,
  dockClassName,
  activeIndicatorClassName,
  activeTextClassName,
  idleTextClassName,
  layoutNamespace,
}) => (
  <nav
    aria-label="Mobile navigation dock"
    className={`fixed inset-x-3 bottom-3 z-40 grid grid-cols-5 items-center rounded-2xl border p-1.5 backdrop-blur-xl lg:hidden ${dockClassName}`}
  >
    {items.map((item) => {
      const Icon = item.icon;
      const active = activeView === item.id;
      return (
        <button
          key={item.id}
          type="button"
          onClick={() => onChangeView(item.id)}
          data-testid={`mobile-dock-${item.id}`}
          className={`relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-2 text-[10px] font-semibold transition-colors ${
            active ? activeTextClassName : idleTextClassName
          }`}
        >
          {active && (
            <motion.span
              layoutId={`${layoutNamespace}-mobile-dock-active`}
              transition={SPRINGS.snappy}
              className={`absolute inset-0 rounded-xl ${activeIndicatorClassName}`}
            />
          )}
          <Icon className="relative z-10 h-4 w-4" />
          <span className="relative z-10 leading-none">{item.shortLabel}</span>
        </button>
      );
    })}
  </nav>
);

/* ==================== EDITORIAL FEED & DISCOVERY ==================== */

interface SocialFeedSectionProps {
  descriptor: SocialSpaceDescriptor;
  theme: WorldThemeTokens;
  posts: SocialPost[];
  onToggleLike: (postId: string) => void;
  onToggleBookmark: (postId: string) => void;
  onAddComment: (postId: string, body: string) => void;
  onOpenComposer: () => void;
  composerButtonLabel: string;
  renderPostMeta?: (post: SocialPost) => React.ReactNode;
}

export const SocialFeedSection: React.FC<SocialFeedSectionProps> = ({
  descriptor,
  theme,
  posts,
  onToggleLike,
  onToggleBookmark,
  onAddComment,
  onOpenComposer,
  composerButtonLabel,
  renderPostMeta,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<SocialSortOption>('recent');
  const [expandedComments, setExpandedComments] = useState<Record<string, boolean>>({});
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});

  const visiblePosts = useMemo(
    () =>
      filterSocialPosts(posts, descriptor.id, {
        category: selectedCategory,
        tag: selectedTag,
        searchQuery,
        sortBy,
      }),
    [posts, descriptor.id, selectedCategory, selectedTag, searchQuery, sortBy],
  );

  const categories = ['all', ...descriptor.categories];

  return (
    <div className="space-y-6">
      {/* Uncluttered Single-Row Command Bar + Hairline Category Rail */}
      <div className={`space-y-4 border-b pb-4 ${theme.hairline}`}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative max-w-md flex-1">
            <Search
              className={`pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 ${theme.mutedText}`}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Search ${descriptor.title.toLowerCase()}...`}
              aria-label={`Search ${descriptor.title}`}
              className={`w-full rounded-full border py-2.5 pl-10 pr-4 text-sm outline-none transition ${theme.input}`}
            />
          </div>

          <div className="flex items-center justify-between gap-3 sm:justify-end">
            <div className="flex items-center gap-1 text-xs">
              <button
                type="button"
                onClick={() => setSortBy('recent')}
                className={`rounded-full px-3 py-1.5 font-medium transition ${
                  sortBy === 'recent' ? theme.accentSoftSurface : theme.ghostBtn
                }`}
              >
                {DEFAULT_SOCIAL_COPY.sortRecentLabel}
              </button>
              <button
                type="button"
                onClick={() => setSortBy('popular')}
                className={`rounded-full px-3 py-1.5 font-medium transition ${
                  sortBy === 'popular' ? theme.accentSoftSurface : theme.ghostBtn
                }`}
              >
                {DEFAULT_SOCIAL_COPY.sortPopularLabel}
              </button>
            </div>

            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              transition={SPRINGS.tap}
              onClick={onOpenComposer}
              data-testid={`open-composer-${descriptor.id}`}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition ${theme.accentSolidBtn}`}
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{composerButtonLabel}</span>
            </motion.button>
          </div>
        </div>

        {/* Clean Underline Category Tabs (Zero Noisy Tag Cloud) */}
        <div className="flex items-center gap-5 overflow-x-auto pb-0.5 [scrollbar-width:none]">
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`relative shrink-0 pb-2 text-xs font-semibold transition ${
                  active ? theme.titleText : `${theme.mutedText} hover:opacity-100`
                }`}
              >
                <span>{cat === 'all' ? 'All Updates' : cat}</span>
                {active && (
                  <motion.span
                    layoutId={`feed-cat-${descriptor.id}`}
                    transition={SPRINGS.snappy}
                    className={`absolute inset-x-0 bottom-0 h-[2px] rounded-full ${theme.accentIndicator}`}
                  />
                )}
              </button>
            );
          })}
          {selectedTag && (
            <button
              type="button"
              onClick={() => setSelectedTag(null)}
              className={`ml-auto shrink-0 pb-2 text-xs font-medium ${theme.accentText}`}
            >
              #{selectedTag} ×
            </button>
          )}
        </div>
      </div>

      {/* Editorial Stream */}
      {visiblePosts.length === 0 ? (
        <div className={`rounded-3xl border p-12 text-center ${theme.glassSurface} ${theme.hairline}`}>
          <p className={`text-base font-semibold ${theme.titleText}`}>No matching dispatches yet.</p>
          <p className={`mt-1 text-sm ${theme.mutedText}`}>
            Reset your filter or publish the first story in this channel.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {visiblePosts.map((post, idx) => {
            const isCommentsOpen = Boolean(expandedComments[post.id]);
            const draft = commentDrafts[post.id] ?? '';
            return (
              <motion.article
                key={post.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...SPRINGS.layout, delay: Math.min(idx * 0.04, 0.16) }}
                data-testid={`social-post-${post.id}`}
                className={`rounded-3xl border p-5 sm:p-7 ${theme.glassSurface} ${theme.hairline}`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold ${theme.avatarBg}`}
                    >
                      {post.author.initials}
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className={`text-sm font-semibold ${theme.titleText}`}>
                          {post.author.name}
                        </span>
                        {post.author.verified && (
                          <CheckCircle2 className={`h-3.5 w-3.5 ${theme.accentText}`} />
                        )}
                      </div>
                      <p className={`text-xs ${theme.mutedText}`}>
                        {post.author.role} · {post.createdAtLabel}
                      </p>
                    </div>
                  </div>
                  <span className={`text-[11px] font-semibold uppercase tracking-wider ${theme.accentText}`}>
                    {post.category}
                  </span>
                </div>

                <h3
                  className={`mt-4 text-xl font-semibold leading-snug sm:text-2xl ${theme.headingFont} ${theme.titleText}`}
                >
                  {post.title}
                </h3>
                <p className={`mt-2.5 text-sm leading-relaxed sm:text-[15px] ${theme.bodyText}`}>
                  {post.body}
                </p>

                {post.mediaKey && (
                  <SocialMediaImage
                    mediaKey={post.mediaKey}
                    alt={post.mediaAlt ?? post.title}
                    surfaceMode={theme.mode}
                  />
                )}

                {renderPostMeta && <div className="mt-4">{renderPostMeta(post)}</div>}

                {/* Subtle Footer Bar */}
                <div
                  className={`mt-5 flex flex-wrap items-center justify-between gap-3 border-t pt-4 ${theme.hairline}`}
                >
                  <div className="flex items-center gap-4">
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.92 }}
                      transition={SPRINGS.tap}
                      onClick={() => onToggleLike(post.id)}
                      data-testid={`like-post-${post.id}`}
                      className={`inline-flex items-center gap-1.5 text-xs font-semibold transition ${
                        post.likedByMe ? theme.accentText : theme.mutedText
                      }`}
                    >
                      <Heart className={`h-4 w-4 ${post.likedByMe ? 'fill-current' : ''}`} />
                      <span>{post.likes}</span>
                    </motion.button>

                    <button
                      type="button"
                      onClick={() =>
                        setExpandedComments((prev) => ({ ...prev, [post.id]: !prev[post.id] }))
                      }
                      className={`inline-flex items-center gap-1.5 text-xs font-semibold transition ${theme.mutedText} hover:opacity-100`}
                    >
                      <MessageCircle className="h-4 w-4" />
                      <span>
                        {post.comments.length} {post.comments.length === 1 ? 'Reply' : 'Replies'}
                      </span>
                    </button>

                    <div className="hidden items-center gap-2 sm:flex">
                      {post.tags.slice(0, 2).map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setSelectedTag(selectedTag === t ? null : t)}
                          className={`text-xs transition ${theme.mutedText} hover:underline`}
                        >
                          #{t}
                        </button>
                      ))}
                    </div>
                  </div>

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.92 }}
                    transition={SPRINGS.tap}
                    onClick={() => onToggleBookmark(post.id)}
                    aria-label="Save post"
                    className={`inline-flex items-center gap-1.5 text-xs font-semibold transition ${
                      post.bookmarked ? theme.accentText : theme.mutedText
                    }`}
                  >
                    <Bookmark className={`h-4 w-4 ${post.bookmarked ? 'fill-current' : ''}`} />
                    <span>{post.bookmarked ? 'Saved' : 'Save'}</span>
                  </motion.button>
                </div>

                {/* Spring-Animated Inline Comments */}
                <AnimatePresence initial={false}>
                  {isCommentsOpen && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={SPRINGS.layout}
                      className="overflow-hidden"
                    >
                      <div
                        className={`mt-4 space-y-3 rounded-2xl border p-4 ${theme.glassSubtle} ${theme.hairline}`}
                      >
                        {post.comments.length === 0 ? (
                          <p className={`text-xs ${theme.mutedText}`}>
                            Start the conversation with a reply.
                          </p>
                        ) : (
                          post.comments.map((c) => (
                            <div key={c.id} className="text-xs leading-relaxed">
                              <span className={`font-semibold ${theme.titleText}`}>
                                {c.authorName}
                              </span>
                              <span className={`ml-2 ${theme.mutedText}`}>{c.createdAtLabel}</span>
                              <p className={`mt-0.5 ${theme.bodyText}`}>{c.body}</p>
                            </div>
                          ))
                        )}

                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            if (!draft.trim()) return;
                            onAddComment(post.id, draft);
                            setCommentDrafts((prev) => ({ ...prev, [post.id]: '' }));
                          }}
                          className="flex items-center gap-2 pt-1"
                        >
                          <input
                            type="text"
                            value={draft}
                            onChange={(e) =>
                              setCommentDrafts((prev) => ({ ...prev, [post.id]: e.target.value }))
                            }
                            placeholder="Write a reply..."
                            className={`flex-1 rounded-full border px-4 py-2 text-xs outline-none ${theme.input}`}
                          />
                          <button
                            type="submit"
                            className={`inline-flex items-center gap-1 rounded-full px-3.5 py-2 text-xs font-semibold ${theme.accentSolidBtn}`}
                          >
                            <Send className="h-3.5 w-3.5" />
                            <span>Reply</span>
                          </button>
                        </form>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.article>
            );
          })}
        </div>
      )}
    </div>
  );
};

/* ==================== SPATIAL CLUBS & ROOMS STUDIO ==================== */

interface SocialGroupsSectionProps {
  theme: WorldThemeTokens;
  groups: SocialGroup[];
  sectionTitle: string;
  sectionSubtitle: string;
  onToggleJoin: (groupId: string) => void;
  onAddThread: (groupId: string, title: string, excerpt: string) => void;
  onOpenGroupChat: (groupId: string) => void;
}

export const SocialGroupsSection: React.FC<SocialGroupsSectionProps> = ({
  theme,
  groups,
  sectionTitle,
  sectionSubtitle,
  onToggleJoin,
  onAddThread,
  onOpenGroupChat,
}) => {
  const [selectedGroupId, setSelectedGroupId] = useState<string>(groups[0]?.id ?? '');
  const [threadTitle, setThreadTitle] = useState('');
  const [threadExcerpt, setThreadExcerpt] = useState('');
  const [showNewThreadForm, setShowNewThreadForm] = useState(false);

  const activeGroup = groups.find((g) => g.id === selectedGroupId) ?? groups[0];

  return (
    <div className="space-y-6">
      <div>
        <h2 className={`text-2xl font-semibold sm:text-3xl ${theme.headingFont} ${theme.titleText}`}>
          {sectionTitle}
        </h2>
        <p className={`mt-1 text-sm ${theme.mutedText}`}>{sectionSubtitle}</p>
      </div>

      {/* Authentic Spatial Club Studio (Directory Rail + Active Room Salon) */}
      <div className="grid gap-5 lg:grid-cols-[310px_minmax(0,1fr)]">
        {/* Left Club Directory */}
        <div
          className={`divide-y overflow-hidden rounded-3xl border ${
            theme.mode === 'light' ? 'divide-[#E3EEF4]' : 'divide-white/[0.08]'
          } ${theme.glassSurface} ${theme.hairline}`}
        >
          {groups.map((grp) => {
            const active = activeGroup?.id === grp.id;
            return (
              <button
                key={grp.id}
                type="button"
                onClick={() => setSelectedGroupId(grp.id)}
                className={`w-full p-5 text-left transition ${
                  active ? theme.glassElevated : 'hover:bg-white/[0.03]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-[11px] font-semibold uppercase tracking-wider ${theme.accentText}`}>
                    #{grp.topicTag}
                  </span>
                  <span className={`text-[11px] ${theme.mutedText}`}>
                    {grp.memberCount.toLocaleString()}
                  </span>
                </div>
                <h3 className={`mt-1.5 text-base font-semibold ${theme.headingFont} ${theme.titleText}`}>
                  {grp.name}
                </h3>
                <p className={`mt-1 line-clamp-2 text-xs leading-relaxed ${theme.mutedText}`}>
                  {grp.tagline}
                </p>
                {grp.joined && (
                  <p className={`mt-2 inline-flex items-center gap-1 text-[11px] font-semibold ${theme.accentText}`}>
                    <CheckCircle2 className="h-3 w-3" />
                    <span>Member</span>
                  </p>
                )}
              </button>
            );
          })}
        </div>

        {/* Right Active Club Salon */}
        {activeGroup && (
          <motion.div
            key={activeGroup.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={SPRINGS.layout}
            className={`flex flex-col justify-between rounded-3xl border p-6 sm:p-7 ${theme.glassSurface} ${theme.hairline}`}
          >
            <div>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="max-w-xl">
                  <p className={`text-[11px] font-semibold uppercase tracking-widest ${theme.accentText}`}>
                    Club Salon · {activeGroup.memberCount.toLocaleString()} members
                  </p>
                  <h3 className={`mt-1 text-2xl font-semibold ${theme.headingFont} ${theme.titleText}`}>
                    {activeGroup.name}
                  </h3>
                  <p className={`mt-2 text-sm leading-relaxed ${theme.bodyText}`}>
                    {activeGroup.description}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onToggleJoin(activeGroup.id)}
                    data-testid={`toggle-group-${activeGroup.id}`}
                    className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                      activeGroup.joined ? theme.secondaryBtn : theme.accentSolidBtn
                    }`}
                  >
                    {activeGroup.joined ? 'Joined' : 'Join Club'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenGroupChat(activeGroup.id)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition ${theme.secondaryBtn}`}
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    <span>Live Room</span>
                  </button>
                </div>
              </div>

              {/* Weekly Prompt Strip */}
              <div className={`mt-5 rounded-2xl border px-4 py-3 text-xs ${theme.glassSubtle} ${theme.hairline}`}>
                <span className={`font-semibold uppercase tracking-wider ${theme.accentText}`}>
                  Weekly Focus ·{' '}
                </span>
                <span className={theme.bodyText}>{activeGroup.weeklyPrompt}</span>
              </div>

              {/* Discussion Threads List */}
              <div
                className={`mt-6 divide-y border-t ${
                  theme.mode === 'light' ? 'divide-[#E3EEF4]' : 'divide-white/[0.08]'
                } ${theme.hairline}`}
              >
                {activeGroup.threads.map((t) => (
                  <div key={t.id} className="py-4">
                    <div className="flex items-baseline justify-between gap-3">
                      <h4 className={`text-sm font-semibold ${theme.titleText}`}>{t.title}</h4>
                      <span className={`shrink-0 text-[11px] ${theme.mutedText}`}>
                        {t.replyCount} replies · {t.updatedAtLabel}
                      </span>
                    </div>
                    <p className={`mt-1 text-xs leading-relaxed ${theme.bodyText}`}>{t.excerpt}</p>
                    <p className={`mt-1.5 text-[11px] ${theme.mutedText}`}>By {t.authorName}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Clean Collapsible Thread Composer */}
            <div className={`mt-4 border-t pt-4 ${theme.hairline}`}>
              {!showNewThreadForm ? (
                <button
                  type="button"
                  onClick={() => setShowNewThreadForm(true)}
                  className={`inline-flex items-center gap-1.5 text-xs font-semibold transition ${theme.accentText} hover:opacity-80`}
                >
                  <Plus className="h-4 w-4" />
                  <span>Start a new discussion in {activeGroup.name}</span>
                </button>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!threadTitle.trim() || !threadExcerpt.trim()) return;
                    onAddThread(activeGroup.id, threadTitle, threadExcerpt);
                    setThreadTitle('');
                    setThreadExcerpt('');
                    setShowNewThreadForm(false);
                  }}
                  className="space-y-2.5"
                >
                  <input
                    type="text"
                    required
                    value={threadTitle}
                    onChange={(e) => setThreadTitle(e.target.value)}
                    placeholder="Topic headline..."
                    className={`w-full rounded-xl border px-3.5 py-2.5 text-xs outline-none ${theme.input}`}
                  />
                  <textarea
                    rows={2}
                    required
                    value={threadExcerpt}
                    onChange={(e) => setThreadExcerpt(e.target.value)}
                    placeholder="Share notes, questions, or tips..."
                    className={`w-full rounded-xl border px-3.5 py-2.5 text-xs outline-none ${theme.input}`}
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="submit"
                      className={`rounded-full px-4 py-2 text-xs font-semibold ${theme.accentSolidBtn}`}
                    >
                      Post Thread
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowNewThreadForm(false)}
                      className={`rounded-full px-3.5 py-2 text-xs font-medium ${theme.ghostBtn}`}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
};

/* ==================== LIVE CHAT & DIRECT MESSAGES ==================== */

export interface ChatSelectionTarget {
  kind: 'group' | 'dm';
  id: string;
}

interface SocialChatAndDmsSectionProps {
  theme: WorldThemeTokens;
  groups: SocialGroup[];
  dmThreads: DirectMessageThread[];
  selectedTarget: ChatSelectionTarget | null;
  onSelectTarget: (target: ChatSelectionTarget) => void;
  onSendGroupMessage: (groupId: string, body: string) => void;
  onSendDirectMessage: (threadId: string, body: string) => void;
}

export const SocialChatAndDmsSection: React.FC<SocialChatAndDmsSectionProps> = ({
  theme,
  groups,
  dmThreads,
  selectedTarget,
  onSelectTarget,
  onSendGroupMessage,
  onSendDirectMessage,
}) => {
  const [draft, setDraft] = useState('');
  const [mobilePane, setMobilePane] = useState<'list' | 'thread'>('thread');

  const resolvedTarget: ChatSelectionTarget | null = useMemo(() => {
    if (selectedTarget) {
      if (selectedTarget.kind === 'group' && groups.some((g) => g.id === selectedTarget.id)) {
        return selectedTarget;
      }
      if (selectedTarget.kind === 'dm' && dmThreads.some((d) => d.id === selectedTarget.id)) {
        return selectedTarget;
      }
    }
    if (dmThreads[0]) return { kind: 'dm', id: dmThreads[0].id };
    if (groups[0]) return { kind: 'group', id: groups[0].id };
    return null;
  }, [selectedTarget, groups, dmThreads]);

  const activeGroup =
    resolvedTarget?.kind === 'group'
      ? groups.find((g) => g.id === resolvedTarget.id) ?? null
      : null;
  const activeDm =
    resolvedTarget?.kind === 'dm'
      ? dmThreads.find((d) => d.id === resolvedTarget.id) ?? null
      : null;

  const messages = activeGroup ? activeGroup.chatMessages : activeDm ? activeDm.messages : [];

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim() || !resolvedTarget) return;
    if (resolvedTarget.kind === 'group') {
      onSendGroupMessage(resolvedTarget.id, draft);
    } else {
      onSendDirectMessage(resolvedTarget.id, draft);
    }
    setDraft('');
  };

  return (
    <div className="space-y-4">
      {/* Mobile Inbox / Conversation Switch */}
      <div className="flex items-center gap-2 lg:hidden">
        <button
          type="button"
          onClick={() => setMobilePane('list')}
          className={`flex-1 rounded-full py-2 text-xs font-semibold transition ${
            mobilePane === 'list' ? theme.accentSolidBtn : theme.secondaryBtn
          }`}
        >
          Conversations ({dmThreads.length + groups.length})
        </button>
        <button
          type="button"
          onClick={() => setMobilePane('thread')}
          className={`flex-1 rounded-full py-2 text-xs font-semibold transition ${
            mobilePane === 'thread' ? theme.accentSolidBtn : theme.secondaryBtn
          }`}
        >
          Active Chat
        </button>
      </div>

      <div className="grid gap-5 lg:grid-cols-[300px_minmax(0,1fr)]">
        {/* Left Inbox Rail */}
        <div
          className={`space-y-5 rounded-3xl border p-4 ${theme.glassSurface} ${theme.hairline} ${
            mobilePane === 'list' ? 'block' : 'hidden lg:block'
          }`}
        >
          <div>
            <p className={`px-2 text-[11px] font-semibold uppercase tracking-widest ${theme.accentText}`}>
              Direct Messages
            </p>
            <div className="mt-2 space-y-1">
              {dmThreads.map((dm) => {
                const active = resolvedTarget?.kind === 'dm' && resolvedTarget.id === dm.id;
                return (
                  <button
                    key={dm.id}
                    type="button"
                    onClick={() => {
                      onSelectTarget({ kind: 'dm', id: dm.id });
                      setMobilePane('thread');
                    }}
                    data-testid={`select-dm-${dm.id}`}
                    className={`flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition ${
                      active ? theme.glassElevated : 'hover:bg-white/[0.04]'
                    }`}
                  >
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold ${theme.avatarBg}`}
                    >
                      {dm.partnerInitials}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1">
                        <span className={`truncate text-xs font-semibold ${theme.titleText}`}>
                          {dm.partnerName}
                        </span>
                        {dm.partnerVerified && (
                          <CheckCircle2 className={`h-3 w-3 shrink-0 ${theme.accentText}`} />
                        )}
                      </div>
                      <p className={`truncate text-[11px] ${theme.mutedText}`}>
                        {dm.messages[dm.messages.length - 1]?.body ?? dm.partnerRole}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className={`border-t pt-4 ${theme.hairline}`}>
            <p className={`px-2 text-[11px] font-semibold uppercase tracking-widest ${theme.accentText}`}>
              Club Rooms
            </p>
            <div className="mt-2 space-y-1">
              {groups.map((grp) => {
                const active = resolvedTarget?.kind === 'group' && resolvedTarget.id === grp.id;
                return (
                  <button
                    key={grp.id}
                    type="button"
                    onClick={() => {
                      onSelectTarget({ kind: 'group', id: grp.id });
                      setMobilePane('thread');
                    }}
                    data-testid={`select-group-chat-${grp.id}`}
                    className={`flex w-full items-center justify-between gap-2 rounded-2xl px-3 py-2.5 text-left transition ${
                      active ? theme.glassElevated : 'hover:bg-white/[0.04]'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className={`truncate text-xs font-semibold ${theme.titleText}`}>
                        # {grp.name}
                      </p>
                      <p className={`truncate text-[11px] ${theme.mutedText}`}>
                        {grp.chatMessages.length} live messages
                      </p>
                    </div>
                    <Users className={`h-3.5 w-3.5 shrink-0 ${theme.mutedText}`} />
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Live Stream */}
        <div
          className={`flex min-h-[480px] flex-col rounded-3xl border ${theme.glassSurface} ${theme.hairline} ${
            mobilePane === 'thread' ? 'flex' : 'hidden lg:flex'
          }`}
        >
          <div className={`flex items-center justify-between gap-3 border-b px-6 py-4 ${theme.hairline}`}>
            <div>
              <h3 className={`text-lg font-semibold ${theme.headingFont} ${theme.titleText}`}>
                {activeDm ? activeDm.partnerName : activeGroup ? `# ${activeGroup.name}` : 'Chat'}
              </h3>
              <p className={`text-xs ${theme.mutedText}`}>
                {activeDm
                  ? `${activeDm.partnerHandle} · ${activeDm.partnerRole}`
                  : activeGroup
                    ? `${activeGroup.memberCount.toLocaleString()} members · ${activeGroup.tagline}`
                    : 'Select a room or direct message'}
              </p>
            </div>
            <span className={`text-[11px] font-semibold uppercase tracking-wider ${theme.accentText}`}>
              {activeDm ? 'Direct' : 'Live Room'}
            </span>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto p-6">
            {messages.map((msg) => (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={SPRINGS.snappy}
                className={`flex items-end gap-2.5 ${msg.isMe ? 'flex-row-reverse' : 'flex-row'}`}
              >
                <div
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${theme.avatarBg}`}
                >
                  {msg.senderInitials}
                </div>
                <div
                  className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                    msg.isMe ? theme.bubbleMe : theme.bubbleOther
                  }`}
                >
                  <div className="mb-0.5 flex items-center gap-2 text-[11px] opacity-70">
                    <span className="font-semibold">{msg.senderName}</span>
                    <span>{msg.timestampLabel}</span>
                  </div>
                  <p>{msg.body}</p>
                </div>
              </motion.div>
            ))}
          </div>

          <form
            onSubmit={handleSend}
            className={`flex items-center gap-2.5 border-t p-4 ${theme.hairline}`}
          >
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              data-testid="social-chat-input"
              placeholder={
                activeDm
                  ? `Message ${activeDm.partnerName}...`
                  : activeGroup
                    ? `Message #${activeGroup.name}...`
                    : 'Type a message...'
              }
              className={`flex-1 rounded-full border px-4 py-2.5 text-sm outline-none ${theme.input}`}
            />
            <motion.button
              type="submit"
              whileTap={{ scale: 0.94 }}
              transition={SPRINGS.tap}
              data-testid="social-chat-send"
              className={`inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-semibold transition ${theme.accentSolidBtn}`}
            >
              <Send className="h-3.5 w-3.5" />
              <span>{DEFAULT_SOCIAL_COPY.sendLabel}</span>
            </motion.button>
          </form>
        </div>
      </div>
    </div>
  );
};

/* ==================== EDITORIAL COMPANION / FRIEND MATCHER ==================== */

interface SocialBuddyMatcherSectionProps {
  descriptor: SocialSpaceDescriptor;
  theme: WorldThemeTokens;
  buddies: SocialBuddyProfile[];
  sectionTitle: string;
  sectionSubtitle: string;
  onToggleConnect: (buddyId: string) => void;
  onStartDirectMessage: (buddy: SocialBuddyProfile) => void;
}

export const SocialBuddyMatcherSection: React.FC<SocialBuddyMatcherSectionProps> = ({
  descriptor,
  theme,
  buddies,
  sectionTitle,
  sectionSubtitle,
  onToggleConnect,
  onStartDirectMessage,
}) => {
  const [selectedVibe, setSelectedVibe] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const filtered = useMemo(
    () =>
      filterBuddyMatches(buddies, descriptor.id, {
        vibe: selectedVibe,
        interest: null,
        searchQuery,
      }),
    [buddies, descriptor.id, selectedVibe, searchQuery],
  );

  const vibes = ['all', ...descriptor.vibes];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className={`text-2xl font-semibold sm:text-3xl ${theme.headingFont} ${theme.titleText}`}>
            {sectionTitle}
          </h2>
          <p className={`mt-1 text-sm ${theme.mutedText}`}>{sectionSubtitle}</p>
        </div>
        <div className="relative w-full sm:w-64">
          <Search
            className={`pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 ${theme.mutedText}`}
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter city or interest..."
            className={`w-full rounded-full border py-2 pl-10 pr-4 text-xs outline-none ${theme.input}`}
          />
        </div>
      </div>

      {/* Single-Row Underline Vibe Selector */}
      <div className={`flex items-center gap-5 overflow-x-auto border-b pb-0.5 [scrollbar-width:none] ${theme.hairline}`}>
        {vibes.map((vibe) => {
          const active = selectedVibe === vibe;
          return (
            <button
              key={vibe}
              type="button"
              onClick={() => setSelectedVibe(vibe)}
              className={`relative shrink-0 pb-2.5 text-xs font-semibold transition ${
                active ? theme.titleText : `${theme.mutedText} hover:opacity-100`
              }`}
            >
              <span>{vibe === 'all' ? 'All Styles' : vibe}</span>
              {active && (
                <motion.span
                  layoutId={`match-vibe-${descriptor.id}`}
                  transition={SPRINGS.snappy}
                  className={`absolute inset-x-0 bottom-0 h-[2px] rounded-full ${theme.accentIndicator}`}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Spacious Companion Grid */}
      <div className="grid gap-5 md:grid-cols-2">
        {filtered.map((buddy, idx) => (
          <motion.div
            key={buddy.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...SPRINGS.layout, delay: Math.min(idx * 0.04, 0.16) }}
            data-testid={`buddy-card-${buddy.id}`}
            className={`flex flex-col justify-between rounded-3xl border p-6 ${theme.glassSurface} ${theme.hairline}`}
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3.5">
                  <div
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-sm font-bold ${theme.avatarBg}`}
                  >
                    {buddy.initials}
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <h3 className={`text-base font-semibold ${theme.titleText}`}>{buddy.name}</h3>
                      {buddy.verified && <CheckCircle2 className={`h-4 w-4 ${theme.accentText}`} />}
                    </div>
                    <p className={`text-xs ${theme.mutedText}`}>
                      {buddy.role} · {buddy.locationLabel}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className={`text-base font-bold ${theme.accentText}`}>
                    {buddy.compatibilityPct}%
                  </p>
                  <p className={`text-[10px] uppercase tracking-wider ${theme.mutedText}`}>match</p>
                </div>
              </div>

              <p className={`mt-4 text-xs font-semibold uppercase tracking-wider ${theme.accentText}`}>
                {buddy.vibe} · <span className={theme.mutedText}>{buddy.focusLabel}</span>
              </p>

              <p className={`mt-2 text-sm leading-relaxed ${theme.bodyText}`}>{buddy.bio}</p>

              <p className={`mt-3 text-xs ${theme.mutedText}`}>
                {buddy.interests.map((tag) => `#${tag}`).join('  ·  ')}
              </p>
            </div>

            <div className={`mt-5 flex items-center gap-2.5 border-t pt-4 ${theme.hairline}`}>
              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                transition={SPRINGS.tap}
                onClick={() => onToggleConnect(buddy.id)}
                data-testid={`connect-buddy-${buddy.id}`}
                className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-semibold transition ${
                  buddy.connected ? theme.secondaryBtn : theme.accentSolidBtn
                }`}
              >
                {buddy.connected ? (
                  <>
                    <UserCheck className="h-3.5 w-3.5" />
                    <span>{DEFAULT_SOCIAL_COPY.connectedLabel}</span>
                  </>
                ) : (
                  <>
                    <UserPlus className="h-3.5 w-3.5" />
                    <span>{DEFAULT_SOCIAL_COPY.connectLabel}</span>
                  </>
                )}
              </motion.button>

              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                transition={SPRINGS.tap}
                onClick={() => onStartDirectMessage(buddy)}
                data-testid={`message-buddy-${buddy.id}`}
                className={`inline-flex items-center justify-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-semibold transition ${theme.secondaryBtn}`}
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span>{DEFAULT_SOCIAL_COPY.messageBuddyLabel}</span>
              </motion.button>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
};

/* ==================== MEMBER DOSSIER / PROFILE ==================== */

interface SocialProfileSectionProps {
  theme: WorldThemeTokens;
  profileHeadline: string;
  profileRole: string;
  stats: { label: string; value: string }[];
  savedPosts: SocialPost[];
  joinedGroups: SocialGroup[];
  connectedBuddies: SocialBuddyProfile[];
}

export const SocialProfileSection: React.FC<SocialProfileSectionProps> = ({
  theme,
  profileHeadline,
  profileRole,
  stats,
  savedPosts,
  joinedGroups,
  connectedBuddies,
}) => (
  <div className="space-y-6">
    <div className={`rounded-3xl border p-6 sm:p-8 ${theme.glassSurface} ${theme.hairline}`}>
      <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <div
            className={`flex h-16 w-16 items-center justify-center rounded-full text-xl font-bold ${theme.avatarBg}`}
          >
            AR
          </div>
          <div>
            <p className={`text-xs font-semibold uppercase tracking-widest ${theme.accentText}`}>
              {profileRole}
            </p>
            <h2 className={`mt-0.5 text-2xl font-semibold ${theme.headingFont} ${theme.titleText}`}>
              Alex Rivera
            </h2>
            <p className={`mt-1 max-w-lg text-sm ${theme.mutedText}`}>{profileHeadline}</p>
          </div>
        </div>

        <div className={`flex items-center divide-x ${theme.hairline}`}>
          {stats.map((st) => (
            <div key={st.label} className="px-4 first:pl-0 last:pr-0">
              <p className={`text-xl font-bold ${theme.titleText}`}>{st.value}</p>
              <p className={`text-[11px] ${theme.mutedText}`}>{st.label}</p>
            </div>
          ))}
        </div>
      </div>
    </div>

    <div className="grid gap-5 lg:grid-cols-2">
      <div className={`rounded-3xl border p-6 ${theme.glassSurface} ${theme.hairline}`}>
        <h3 className={`text-lg font-semibold ${theme.headingFont} ${theme.titleText}`}>
          Saved Dispatches ({savedPosts.length})
        </h3>
        <div className={`mt-3 divide-y ${theme.hairline}`}>
          {savedPosts.length === 0 ? (
            <p className={`py-4 text-xs ${theme.mutedText}`}>
              Bookmark updates in the feed to keep them here.
            </p>
          ) : (
            savedPosts.map((p) => (
              <div key={p.id} className="py-3.5">
                <p className={`text-sm font-medium ${theme.titleText}`}>{p.title}</p>
                <p className={`mt-0.5 text-xs ${theme.mutedText}`}>
                  {p.author.name} · {p.category}
                </p>
              </div>
            ))
          )}
        </div>
      </div>

      <div className={`space-y-6 rounded-3xl border p-6 ${theme.glassSurface} ${theme.hairline}`}>
        <div>
          <h3 className={`text-lg font-semibold ${theme.headingFont} ${theme.titleText}`}>
            Active Clubs ({joinedGroups.length})
          </h3>
          <div className={`mt-3 divide-y ${theme.hairline}`}>
            {joinedGroups.length === 0 ? (
              <p className={`py-3 text-xs ${theme.mutedText}`}>No clubs joined yet.</p>
            ) : (
              joinedGroups.map((g) => (
                <div key={g.id} className="flex items-center justify-between py-2.5 text-xs">
                  <span className={`font-semibold ${theme.titleText}`}>{g.name}</span>
                  <span className={theme.mutedText}>{g.memberCount.toLocaleString()} members</span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className={`border-t pt-5 ${theme.hairline}`}>
          <h3 className={`text-lg font-semibold ${theme.headingFont} ${theme.titleText}`}>
            Connected Companions ({connectedBuddies.length})
          </h3>
          <div className="mt-3 space-y-2">
            {connectedBuddies.length === 0 ? (
              <p className={`text-xs ${theme.mutedText}`}>
                Match with peers in the Companion Finder to grow your circle.
              </p>
            ) : (
              connectedBuddies.map((b) => (
                <div key={b.id} className="flex items-center justify-between text-xs">
                  <span className={`font-semibold ${theme.titleText}`}>{b.name}</span>
                  <span className={theme.accentText}>{b.vibe}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  </div>
);

/* ==================== FLUID COMPOSER SHEET ==================== */

interface SocialComposerModalProps {
  open: boolean;
  descriptor: SocialSpaceDescriptor;
  theme: WorldThemeTokens;
  onClose: () => void;
  onSubmitPost: (input: NewSocialPostInput) => void;
  modalTitle: string;
  disclaimerNote?: string;
}

export const SocialComposerModal: React.FC<SocialComposerModalProps> = ({
  open,
  descriptor,
  theme,
  onClose,
  onSubmitPost,
  modalTitle,
  disclaimerNote,
}) => {
  const [category, setCategory] = useState(descriptor.categories[0]);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [tagsText, setTagsText] = useState(descriptor.featuredTags.slice(0, 2).join(', '));
  const [extraA, setExtraA] = useState('');
  const [extraB, setExtraB] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    const tags = tagsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const meta: NewSocialPostInput['meta'] =
      descriptor.id === 'pet-social'
        ? {
            kind: 'pet',
            petName: extraA.trim() || 'Milo',
            breedOrSpecies: extraB.trim() || 'Mixed Breed',
            energyTier: 'Sprint',
            routineDuration: '30 min',
            ringsReward: 40,
          }
        : descriptor.id === 'travel-social'
          ? {
              kind: 'travel',
              routeLabel: extraA.trim() || 'Coastal Loop',
              durationLabel: extraB.trim() || '2 Days',
              budgetPerDay: '$65/day',
              transitMode: 'Regional Rail & Foot',
            }
          : {
              kind: 'medical',
              careTopic: extraA.trim() || 'Daily Wellness Check-In',
              checkInStatus: extraB.trim() || 'Steady progress',
              clinicianReviewed: false,
            };

    onSubmitPost({
      spaceId: descriptor.id,
      category,
      title,
      body,
      tags,
      meta,
    });
    setTitle('');
    setBody('');
    setExtraA('');
    setExtraB('');
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className={`fixed inset-0 z-50 flex items-end justify-center p-0 backdrop-blur-md sm:items-center sm:p-4 ${theme.modalOverlay}`}
          role="dialog"
          aria-modal="true"
        >
          <motion.div
            variants={ENTER_FROM_BOTTOM}
            initial="initial"
            animate="animate"
            exit="exit"
            className={`w-full max-w-lg rounded-t-3xl border p-6 shadow-2xl sm:rounded-3xl ${theme.modalPanel} ${theme.hairline}`}
          >
            <div className="flex items-center justify-between">
              <h3 className={`text-xl font-semibold ${theme.headingFont} ${theme.titleText}`}>
                {modalTitle}
              </h3>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close composer"
                className={`rounded-full p-2 transition ${theme.ghostBtn}`}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {disclaimerNote && (
              <div className="mt-3 flex items-center gap-2 rounded-2xl border border-[#B5E7E1] bg-[#E6F7F5] px-3.5 py-2.5 text-xs text-[#0B4F49]">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#0D9488]" />
                <span>{disclaimerNote}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
              <div className="flex flex-wrap gap-1.5">
                {descriptor.categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                      category === cat ? theme.accentSoftSurface : theme.ghostBtn
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                data-testid="composer-title-input"
                placeholder="Headline..."
                className={`w-full rounded-2xl border px-4 py-2.5 text-sm outline-none ${theme.input}`}
              />

              <textarea
                rows={3}
                required
                value={body}
                onChange={(e) => setBody(e.target.value)}
                data-testid="composer-body-input"
                placeholder="Share your update, trail report, or reflection..."
                className={`w-full rounded-2xl border px-4 py-2.5 text-sm outline-none ${theme.input}`}
              />

              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={extraA}
                  onChange={(e) => setExtraA(e.target.value)}
                  placeholder={
                    descriptor.id === 'pet-social'
                      ? 'Pet name'
                      : descriptor.id === 'travel-social'
                        ? 'Route / Region'
                        : 'Care focus'
                  }
                  className={`rounded-2xl border px-3.5 py-2 text-xs outline-none ${theme.input}`}
                />
                <input
                  type="text"
                  value={extraB}
                  onChange={(e) => setExtraB(e.target.value)}
                  placeholder={
                    descriptor.id === 'pet-social'
                      ? 'Breed or species'
                      : descriptor.id === 'travel-social'
                        ? 'Duration'
                        : 'Current status'
                  }
                  className={`rounded-2xl border px-3.5 py-2 text-xs outline-none ${theme.input}`}
                />
              </div>

              <input
                type="text"
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                placeholder="Tags (comma separated)"
                className={`w-full rounded-2xl border px-3.5 py-2 text-xs outline-none ${theme.input}`}
              />

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className={`rounded-full px-4 py-2 text-xs font-medium ${theme.ghostBtn}`}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  data-testid="composer-submit-btn"
                  className={`rounded-full px-5 py-2 text-xs font-semibold ${theme.accentSolidBtn}`}
                >
                  Publish
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

/* ==================== MAPS DEEP LINK ==================== */

export const MapsDeepLink: React.FC<{
  query: string;
  label?: string;
  className: string;
}> = ({ query, label = DEFAULT_SOCIAL_COPY.openOnMapsLabel, className }) => (
  <a
    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`}
    target="_blank"
    rel="noopener noreferrer"
    className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${className}`}
  >
    <MapPin className="h-3.5 w-3.5" />
    <span>{label}</span>
    <ExternalLink className="h-3 w-3 opacity-70" />
  </a>
);

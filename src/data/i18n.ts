import type { Language } from '../types/api';

export interface UiCopy {
  brand: string;
  searchPlaceholder: string;
  clearSearch: string;
  allGames: string;
  allCategories: string;
  gameBoardAria: string;
  boardHint: string;
  emptyBoardTitle: string;
  emptyBoardBody: string;
  resetFilters: string;
  collapsePreview: string;
  connectedSkills: string;
  enterCoachingRoom: string;
  backToBoard: string;
  coachingHeading: string;
  symbolSequenceLabel: string;
  voiceWalkthroughAction: string;
  coachThinking: string;
  promptPlaceholder: string;
  sendPrompt: string;
  weaponClickHint: string;
  play: string;
  pause: string;
  replay: string;
  uploadMedia: string;
  cacheTtlLabel: string;
  selectLanguage: string;
  searchLanguagesPlaceholder: string;
  noLanguagesFound: string;
  stageTabs: {
    tactical: string;
    video: string;
    controller: string;
  };
}

const EN_COPY: UiCopy = {
  brand: 'AIGAMERIA',
  searchPlaceholder: 'Search skills, maps, tactics…',
  clearSearch: 'Clear search',
  allGames: 'All Games',
  allCategories: 'All Categories',
  gameBoardAria: 'Tactical skill board',
  boardHint: 'Select any skill node to preview tactics or enter the full coaching room.',
  emptyBoardTitle: 'No matching nodes',
  emptyBoardBody: 'Try another game, category, or search term.',
  resetFilters: 'Reset filters',
  collapsePreview: 'Collapse preview',
  connectedSkills: 'Connected skills',
  enterCoachingRoom: 'Enter Coaching Room',
  backToBoard: 'Back to Board',
  coachingHeading: 'Tactical Coach',
  symbolSequenceLabel: 'Input Sequence',
  voiceWalkthroughAction: 'Play Voice Brief',
  coachThinking: 'Analyzing tactical telemetry…',
  promptPlaceholder: 'Ask the tactical coach about timing, positioning, or counters…',
  sendPrompt: 'Send prompt',
  weaponClickHint: 'Click attachment slots to inspect stat deltas',
  play: 'Play',
  pause: 'Pause',
  replay: 'Replay',
  uploadMedia: 'Upload Clip',
  cacheTtlLabel: '8h Cache TTL',
  selectLanguage: 'Select language',
  searchLanguagesPlaceholder: 'Search 100+ languages…',
  noLanguagesFound: 'No matching languages found',
  stageTabs: {
    tactical: 'Tactical',
    video: 'Video',
    controller: 'Controller',
  },
};

const FA_COPY: UiCopy = {
  brand: 'AIGAMERIA',
  searchPlaceholder: 'جستجوی مهارت، نقشه یا تاکتیک…',
  clearSearch: 'پاک کردن جستجو',
  allGames: 'همه بازی‌ها',
  allCategories: 'همه دسته‌ها',
  gameBoardAria: 'تخته مهارت‌های تاکتیکی',
  boardHint: 'هر گره را انتخاب کنید تا پیش‌نمایش تاکتیکی را ببینید یا وارد اتاق کوچینگ شوید.',
  emptyBoardTitle: 'موردی یافت نشد',
  emptyBoardBody: 'بازی، دسته یا عبارت جستجوی دیگری را امتحان کنید.',
  resetFilters: 'بازنشانی فیلترها',
  collapsePreview: 'بستن پیش‌نمایش',
  connectedSkills: 'مهارت‌های مرتبط',
  enterCoachingRoom: 'ورود به اتاق کوچینگ',
  backToBoard: 'بازگشت به تخته',
  coachingHeading: 'مربی تاکتیکی',
  symbolSequenceLabel: 'توالی دکمه‌ها',
  voiceWalkthroughAction: 'پخش توضیح صوتی',
  coachThinking: 'در حال تحلیل تاکتیک…',
  promptPlaceholder: 'درباره زمان‌بندی، جای‌گیری یا کانتر بپرسید…',
  sendPrompt: 'ارسال پیام',
  weaponClickHint: 'روی اسلات‌ها کلیک کنید تا تغییر آمار را ببینید',
  play: 'پخش',
  pause: 'توقف',
  replay: 'پخش مجدد',
  uploadMedia: 'آپلود ویدیو',
  cacheTtlLabel: 'کش ۸ ساعته',
  selectLanguage: 'انتخاب زبان',
  searchLanguagesPlaceholder: 'جستجوی زبان…',
  noLanguagesFound: 'زبانی یافت نشد',
  stageTabs: {
    tactical: 'تاکتیک',
    video: 'ویدیو',
    controller: 'کنترلر',
  },
};

export const UI_COPY: Record<'en' | 'fa', UiCopy> = {
  en: EN_COPY,
  fa: FA_COPY,
};

export function getUiCopy(language: Language): UiCopy {
  return language === 'fa' ? FA_COPY : EN_COPY;
}

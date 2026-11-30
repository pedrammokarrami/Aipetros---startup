export interface WorldLanguageOption {
  code: string;
  label: string;
  nativeLabel: string;
  nativeName: string;
  englishName: string;
  dir: 'ltr' | 'rtl';
  rtl?: boolean;
}

export const WORLD_LANGUAGES: WorldLanguageOption[] = [
  { code: 'en', label: 'English', nativeLabel: 'English', nativeName: 'English', englishName: 'English', dir: 'ltr' },
  { code: 'fa', label: 'Persian', nativeLabel: 'فارسی', nativeName: 'فارسی', englishName: 'Persian', dir: 'rtl', rtl: true },
  { code: 'ar', label: 'Arabic', nativeLabel: 'العربية', nativeName: 'العربية', englishName: 'Arabic', dir: 'rtl', rtl: true },
  { code: 'es', label: 'Spanish', nativeLabel: 'Español', nativeName: 'Español', englishName: 'Spanish', dir: 'ltr' },
  { code: 'fr', label: 'French', nativeLabel: 'Français', nativeName: 'Français', englishName: 'French', dir: 'ltr' },
  { code: 'de', label: 'German', nativeLabel: 'Deutsch', nativeName: 'Deutsch', englishName: 'German', dir: 'ltr' },
  { code: 'ja', label: 'Japanese', nativeLabel: '日本語', nativeName: '日本語', englishName: 'Japanese', dir: 'ltr' },
];

export function isRtlLanguageCode(code: string): boolean {
  const norm = code.trim().toLowerCase();
  return norm === 'fa' || norm === 'ar' || norm === 'he' || norm === 'ur';
}

export function getWorldLanguageByCode(code: string): WorldLanguageOption {
  const norm = code.trim().toLowerCase();
  return WORLD_LANGUAGES.find((l) => l.code === norm) ?? WORLD_LANGUAGES[0];
}

export function searchWorldLanguages(query: string): WorldLanguageOption[] {
  const q = query.trim().toLowerCase();
  if (!q) return WORLD_LANGUAGES;
  return WORLD_LANGUAGES.filter(
    (item) =>
      item.code.toLowerCase().includes(q) ||
      item.label.toLowerCase().includes(q) ||
      item.nativeLabel.toLowerCase().includes(q),
  );
}

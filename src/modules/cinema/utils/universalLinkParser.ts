import { extractVimeoId, extractYouTubeId, deriveTitleFromUrl } from '../../projector/utils/media';

export type UniversalStreamPlatform =
  | 'telegram'
  | 'youtube'
  | 'vimeo'
  | 'hls'
  | 'direct-video'
  | 'social-clip';

export interface ParsedCinemaLink {
  id: string;
  platform: UniversalStreamPlatform;
  platformLabel: string;
  originalUrl: string;
  playableKind: 'youtube' | 'vimeo' | 'native' | 'hls' | 'ambient-relay';
  embedUrl?: string;
  streamUrl?: string;
  title: string;
  channelOrHost: string;
  telegramChannel?: string;
  telegramPostId?: string;
}

export type ParseCinemaLinkOutcome =
  | { ok: true; link: ParsedCinemaLink }
  | { ok: false; error: string };

export function parseTelegramUrl(url: URL): { channel: string; postId?: string } | null {
  const host = url.hostname.replace(/^www\./, '').toLowerCase();
  if (url.protocol === 'tg:') {
    const domain = url.searchParams.get('domain');
    const post = url.searchParams.get('post') ?? undefined;
    return domain ? { channel: domain, postId: post } : null;
  }
  if (host !== 't.me' && host !== 'telegram.me' && host !== 'telegram.dog') {
    return null;
  }
  const parts = url.pathname.split('/').filter(Boolean);
  if (parts.length === 0) return null;
  if (parts[0] === 's' && parts[1]) {
    return { channel: parts[1], postId: parts[2] };
  }
  if (parts[0] === 'c' && parts[1]) {
    return { channel: `private-${parts[1]}`, postId: parts[2] };
  }
  return { channel: parts[0], postId: parts[1] };
}

/**
 * Universal video/stream link parser supporting Telegram links, YouTube, Vimeo,
 * HLS (.m3u8), direct MP4/WebM/MOV URLs, and social video links (Instagram/TikTok/X).
 */
export function parseUniversalCinemaLink(rawInput: string): ParseCinemaLinkOutcome {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return {
      ok: false,
      error: 'Paste a video, Telegram, YouTube, Vimeo, or direct stream URL to start a Watch Party.',
    };
  }

  const normalizedInput =
    /^t\.me\//i.test(trimmed) || /^telegram\.me\//i.test(trimmed)
      ? `https://${trimmed}`
      : trimmed;

  let parsed: URL;
  try {
    parsed = new URL(normalizedInput);
  } catch {
    return {
      ok: false,
      error: 'Enter a valid link starting with https:// (or t.me/channel/post).',
    };
  }

  if (
    parsed.protocol !== 'https:' &&
    parsed.protocol !== 'http:' &&
    parsed.protocol !== 'tg:'
  ) {
    return {
      ok: false,
      error: 'Only HTTP, HTTPS, and Telegram (tg:// or t.me) links are supported.',
    };
  }

  const tg = parseTelegramUrl(parsed);
  if (tg) {
    const labelSuffix = tg.postId ? ` #${tg.postId}` : '';
    return {
      ok: true,
      link: {
        id: `tg-${tg.channel}-${tg.postId ?? 'live'}`,
        platform: 'telegram',
        platformLabel: 'Telegram Relay',
        originalUrl: parsed.toString(),
        playableKind: 'ambient-relay',
        title: `@${tg.channel}${labelSuffix}`,
        channelOrHost: `t.me/${tg.channel}`,
        telegramChannel: tg.channel,
        telegramPostId: tg.postId,
      },
    };
  }

  const ytId = extractYouTubeId(parsed);
  if (ytId) {
    return {
      ok: true,
      link: {
        id: `yt-${ytId}`,
        platform: 'youtube',
        platformLabel: 'YouTube',
        originalUrl: parsed.toString(),
        playableKind: 'youtube',
        embedUrl: `https://www.youtube-nocookie.com/embed/${ytId}?autoplay=0&rel=0&modestbranding=1`,
        title: `YouTube Screening · ${ytId}`,
        channelOrHost: 'youtube.com',
      },
    };
  }

  const vimeoId = extractVimeoId(parsed);
  if (vimeoId) {
    return {
      ok: true,
      link: {
        id: `vimeo-${vimeoId}`,
        platform: 'vimeo',
        platformLabel: 'Vimeo',
        originalUrl: parsed.toString(),
        playableKind: 'vimeo',
        embedUrl: `https://player.vimeo.com/video/${vimeoId}?title=0&byline=0&portrait=0`,
        title: `Vimeo Screening · ${vimeoId}`,
        channelOrHost: 'vimeo.com',
      },
    };
  }

  const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
  if (/\.m3u8(\?.*)?$/i.test(parsed.pathname)) {
    return {
      ok: true,
      link: {
        id: `hls-${Date.now()}`,
        platform: 'hls',
        platformLabel: 'HLS Stream',
        originalUrl: parsed.toString(),
        playableKind: 'hls',
        streamUrl: parsed.toString(),
        title: deriveTitleFromUrl(parsed),
        channelOrHost: host,
      },
    };
  }

  if (/\.(mp4|webm|ogg|ogv|mov|m4v)(\?.*)?$/i.test(parsed.pathname)) {
    return {
      ok: true,
      link: {
        id: `mp4-${Date.now()}`,
        platform: 'direct-video',
        platformLabel: 'Direct Stream',
        originalUrl: parsed.toString(),
        playableKind: 'native',
        streamUrl: parsed.toString(),
        title: deriveTitleFromUrl(parsed),
        channelOrHost: host,
      },
    };
  }

  if (
    host.includes('instagram.com') ||
    host.includes('tiktok.com') ||
    host === 'x.com' ||
    host === 'twitter.com'
  ) {
    const label = host.includes('instagram')
      ? 'Instagram Reel'
      : host.includes('tiktok')
        ? 'TikTok Clip'
        : 'X Video';
    return {
      ok: true,
      link: {
        id: `social-${Date.now()}`,
        platform: 'social-clip',
        platformLabel: label,
        originalUrl: parsed.toString(),
        playableKind: 'ambient-relay',
        title: `${label} · ${deriveTitleFromUrl(parsed)}`,
        channelOrHost: host,
      },
    };
  }

  if (!host.includes('.')) {
    return {
      ok: false,
      error: 'Enter a complete link with a valid domain (e.g. t.me/..., youtube.com, or .mp4).',
    };
  }

  return {
    ok: true,
    link: {
      id: `stream-${Date.now()}`,
      platform: 'direct-video',
      platformLabel: 'Direct Link',
      originalUrl: parsed.toString(),
      playableKind: 'native',
      streamUrl: parsed.toString(),
      title: deriveTitleFromUrl(parsed),
      channelOrHost: host,
    },
  };
}

export interface WatchPartyMessage {
  id: string;
  sender: string;
  text: string;
  timecodeSec: number;
  timestamp: number;
  kind?: 'chat' | 'reaction' | 'system';
}

export interface WatchPartyState {
  roomCode: string;
  hostName: string;
  activeLink: ParsedCinemaLink;
  isPlaying: boolean;
  positionSec: number;
  durationSec: number;
  updatedAtMs: number;
  voiceLive: boolean;
  participants: string[];
  messages: WatchPartyMessage[];
}

export type WatchPartyAction =
  | { type: 'LOAD_LINK'; link: ParsedCinemaLink; durationSec?: number; nowMs: number }
  | { type: 'SET_PLAYING'; isPlaying: boolean; nowMs: number }
  | { type: 'SEEK'; positionSec: number; nowMs: number }
  | { type: 'TOGGLE_VOICE' }
  | { type: 'SEND_CHAT'; sender: string; text: string; nowMs: number }
  | { type: 'SEND_REACTION'; sender: string; label: string; nowMs: number }
  | { type: 'APPLY_REMOTE_SYNC'; isPlaying: boolean; positionSec: number; updatedAtMs: number; link?: ParsedCinemaLink }
  | { type: 'SET_ROOM_CODE'; roomCode: string };

export function generateRoomCode(seed?: number): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let value = seed ?? Date.now();
  let code = '';
  for (let i = 0; i < 6; i++) {
    value = (value * 1664525 + 1013904223) >>> 0;
    code += alphabet[value % alphabet.length];
  }
  return `PTR-${code.slice(0, 3)}${code.slice(3)}`;
}

export function computeSyncedPlaybackTime(
  positionSec: number,
  isPlaying: boolean,
  updatedAtMs: number,
  nowMs: number,
  durationSec: number,
): number {
  if (!isPlaying) {
    return Math.max(0, Math.min(durationSec, positionSec));
  }
  const elapsedSec = Math.max(0, (nowMs - updatedAtMs) / 1000);
  const projected = positionSec + elapsedSec;
  if (durationSec <= 0) return Math.max(0, projected);
  return projected >= durationSec ? projected % durationSec : projected;
}

export function watchPartyReducer(
  state: WatchPartyState,
  action: WatchPartyAction,
): WatchPartyState {
  switch (action.type) {
    case 'LOAD_LINK':
      return {
        ...state,
        activeLink: action.link,
        isPlaying: true,
        positionSec: 0,
        durationSec: action.durationSec ?? 168,
        updatedAtMs: action.nowMs,
        messages: [
          ...state.messages.slice(-24),
          {
            id: `sys-${action.nowMs}`,
            sender: 'Room Sync',
            text: `Loaded ${action.link.platformLabel}: ${action.link.title}`,
            timecodeSec: 0,
            timestamp: action.nowMs,
            kind: 'system',
          },
        ],
      };

    case 'SET_PLAYING': {
      const current = computeSyncedPlaybackTime(
        state.positionSec,
        state.isPlaying,
        state.updatedAtMs,
        action.nowMs,
        state.durationSec,
      );
      return {
        ...state,
        isPlaying: action.isPlaying,
        positionSec: current,
        updatedAtMs: action.nowMs,
      };
    }

    case 'SEEK': {
      const clamped = Math.max(0, Math.min(state.durationSec, action.positionSec));
      return {
        ...state,
        positionSec: clamped,
        updatedAtMs: action.nowMs,
      };
    }

    case 'TOGGLE_VOICE':
      return {
        ...state,
        voiceLive: !state.voiceLive,
      };

    case 'SEND_CHAT': {
      const trimmed = action.text.trim();
      if (!trimmed) return state;
      const current = computeSyncedPlaybackTime(
        state.positionSec,
        state.isPlaying,
        state.updatedAtMs,
        action.nowMs,
        state.durationSec,
      );
      return {
        ...state,
        messages: [
          ...state.messages.slice(-29),
          {
            id: `msg-${action.nowMs}-${state.messages.length}`,
            sender: action.sender,
            text: trimmed,
            timecodeSec: Math.floor(current),
            timestamp: action.nowMs,
            kind: 'chat',
          },
        ],
      };
    }

    case 'SEND_REACTION': {
      const current = computeSyncedPlaybackTime(
        state.positionSec,
        state.isPlaying,
        state.updatedAtMs,
        action.nowMs,
        state.durationSec,
      );
      return {
        ...state,
        messages: [
          ...state.messages.slice(-29),
          {
            id: `rx-${action.nowMs}-${state.messages.length}`,
            sender: action.sender,
            text: action.label,
            timecodeSec: Math.floor(current),
            timestamp: action.nowMs,
            kind: 'reaction',
          },
        ],
      };
    }

    case 'APPLY_REMOTE_SYNC':
      return {
        ...state,
        activeLink: action.link ?? state.activeLink,
        isPlaying: action.isPlaying,
        positionSec: action.positionSec,
        updatedAtMs: action.updatedAtMs,
      };

    case 'SET_ROOM_CODE':
      return {
        ...state,
        roomCode: action.roomCode.trim().toUpperCase() || state.roomCode,
      };

    default:
      return state;
  }
}

import { deriveTitleFromUrl, extractYouTubeId } from '../../projector/utils/media';
import { parseTelegramUrl } from '../../cinema/utils/universalLinkParser';

export type AudioSourcePlatform =
  | 'telegram'
  | 'direct-audio'
  | 'soundcloud'
  | 'spotify'
  | 'youtube-music'
  | 'apple-music';

export interface LoungeTrackItem {
  id: string;
  title: string;
  artist: string;
  platform: AudioSourcePlatform;
  platformLabel: string;
  originalUrl: string;
  streamUrl?: string;
  durationSec: number;
  bpm: number;
  musicalKey: string;
  votes: number;
  addedBy: string;
  synthRootHz: number;
  coverUrl: string;
}

export type ParseAudioLinkOutcome =
  | { ok: true; track: LoungeTrackItem }
  | { ok: false; error: string };

const DEFAULT_MUSIC_COVER = '/src/assets/images/music_vinyl_lounge_1795792227134.jpg';

/**
 * Universal audio/stream link parser supporting Telegram channel/audio links,
 * direct audio files (.mp3/.wav/.ogg/.flac/.m4a/.aac), SoundCloud, Spotify,
 * YouTube Music, and Apple Music URLs.
 */
export function parseUniversalAudioLink(
  rawInput: string,
  addedBy = 'You',
): ParseAudioLinkOutcome {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return {
      ok: false,
      error: 'Paste an audio link (Telegram t.me, MP3/WAV stream, SoundCloud, Spotify, or YouTube).',
    };
  }

  const normalized =
    /^t\.me\//i.test(trimmed) || /^telegram\.me\//i.test(trimmed)
      ? `https://${trimmed}`
      : trimmed;

  let parsed: URL;
  try {
    parsed = new URL(normalized);
  } catch {
    return {
      ok: false,
      error: 'Enter a valid URL starting with https:// (or t.me/channel/post).',
    };
  }

  if (
    parsed.protocol !== 'https:' &&
    parsed.protocol !== 'http:' &&
    parsed.protocol !== 'tg:'
  ) {
    return {
      ok: false,
      error: 'Only HTTP, HTTPS, and Telegram audio links are supported.',
    };
  }

  const tg = parseTelegramUrl(parsed);
  if (tg) {
    const suffix = tg.postId ? ` #${tg.postId}` : '';
    return {
      ok: true,
      track: {
        id: `tg-aud-${tg.channel}-${tg.postId ?? Date.now()}`,
        title: `Telegram Audio${suffix}`,
        artist: `@${tg.channel}`,
        platform: 'telegram',
        platformLabel: 'Telegram Audio',
        originalUrl: parsed.toString(),
        durationSec: 214,
        bpm: 118,
        musicalKey: 'F Minor',
        votes: 1,
        addedBy,
        synthRootHz: 174.61,
        coverUrl: DEFAULT_MUSIC_COVER,
      },
    };
  }

  const host = parsed.hostname.replace(/^www\./, '').toLowerCase();

  if (/\.(mp3|wav|ogg|flac|m4a|aac)(\?.*)?$/i.test(parsed.pathname)) {
    return {
      ok: true,
      track: {
        id: `direct-aud-${Date.now()}`,
        title: deriveTitleFromUrl(parsed),
        artist: host,
        platform: 'direct-audio',
        platformLabel: 'Direct Stream',
        originalUrl: parsed.toString(),
        streamUrl: parsed.toString(),
        durationSec: 196,
        bpm: 122,
        musicalKey: 'C Minor',
        votes: 1,
        addedBy,
        synthRootHz: 130.81,
        coverUrl: DEFAULT_MUSIC_COVER,
      },
    };
  }

  if (host.includes('soundcloud.com')) {
    return {
      ok: true,
      track: {
        id: `sc-${Date.now()}`,
        title: deriveTitleFromUrl(parsed),
        artist: parsed.pathname.split('/').filter(Boolean)[0] ?? 'SoundCloud',
        platform: 'soundcloud',
        platformLabel: 'SoundCloud',
        originalUrl: parsed.toString(),
        durationSec: 228,
        bpm: 124,
        musicalKey: 'D Minor',
        votes: 1,
        addedBy,
        synthRootHz: 146.83,
        coverUrl: DEFAULT_MUSIC_COVER,
      },
    };
  }

  if (host.includes('spotify.com')) {
    return {
      ok: true,
      track: {
        id: `sp-${Date.now()}`,
        title: `Spotify Session · ${deriveTitleFromUrl(parsed)}`,
        artist: 'Spotify Link',
        platform: 'spotify',
        platformLabel: 'Spotify',
        originalUrl: parsed.toString(),
        durationSec: 205,
        bpm: 112,
        musicalKey: 'A Minor',
        votes: 1,
        addedBy,
        synthRootHz: 220,
        coverUrl: DEFAULT_MUSIC_COVER,
      },
    };
  }

  const ytId = extractYouTubeId(parsed);
  if (ytId || host.includes('music.youtube.com')) {
    return {
      ok: true,
      track: {
        id: `ytm-${ytId ?? Date.now()}`,
        title: ytId ? `YouTube Audio · ${ytId}` : deriveTitleFromUrl(parsed),
        artist: 'YouTube Music',
        platform: 'youtube-music',
        platformLabel: 'YouTube Music',
        originalUrl: parsed.toString(),
        durationSec: 232,
        bpm: 116,
        musicalKey: 'G Minor',
        votes: 1,
        addedBy,
        synthRootHz: 196,
        coverUrl: DEFAULT_MUSIC_COVER,
      },
    };
  }

  if (host.includes('music.apple.com')) {
    return {
      ok: true,
      track: {
        id: `am-${Date.now()}`,
        title: deriveTitleFromUrl(parsed),
        artist: 'Apple Music',
        platform: 'apple-music',
        platformLabel: 'Apple Music',
        originalUrl: parsed.toString(),
        durationSec: 210,
        bpm: 110,
        musicalKey: 'E Minor',
        votes: 1,
        addedBy,
        synthRootHz: 164.81,
        coverUrl: DEFAULT_MUSIC_COVER,
      },
    };
  }

  if (!host.includes('.')) {
    return {
      ok: false,
      error: 'Enter a complete audio stream URL (e.g. t.me/..., soundcloud.com, or .mp3).',
    };
  }

  return {
    ok: true,
    track: {
      id: `stream-aud-${Date.now()}`,
      title: deriveTitleFromUrl(parsed),
      artist: host,
      platform: 'direct-audio',
      platformLabel: 'Audio Stream',
      originalUrl: parsed.toString(),
      streamUrl: parsed.toString(),
      durationSec: 200,
      bpm: 120,
      musicalKey: 'C Minor',
      votes: 1,
      addedBy,
      synthRootHz: 130.81,
      coverUrl: DEFAULT_MUSIC_COVER,
    },
  };
}

export interface LoungeState {
  roomCode: string;
  queue: LoungeTrackItem[];
  activeIndex: number;
  isPlaying: boolean;
  positionSec: number;
  updatedAtMs: number;
  listeners: string[];
  chat: Array<{ id: string; sender: string; text: string; timestamp: number }>;
}

export type LoungeAction =
  | { type: 'ENQUEUE_TRACK'; track: LoungeTrackItem; playNow?: boolean; nowMs: number }
  | { type: 'SELECT_INDEX'; index: number; nowMs: number }
  | { type: 'NEXT_TRACK'; nowMs: number }
  | { type: 'PREV_TRACK'; nowMs: number }
  | { type: 'TOGGLE_PLAY'; nowMs: number }
  | { type: 'SET_PLAYING'; isPlaying: boolean; nowMs: number }
  | { type: 'SEEK'; positionSec: number; nowMs: number }
  | { type: 'UPVOTE_TRACK'; trackId: string }
  | { type: 'REMOVE_TRACK'; trackId: string; nowMs: number }
  | { type: 'SEND_CHAT'; sender: string; text: string; nowMs: number }
  | { type: 'APPLY_REMOTE_SYNC'; activeIndex: number; isPlaying: boolean; positionSec: number; updatedAtMs: number };

export function loungeReducer(state: LoungeState, action: LoungeAction): LoungeState {
  switch (action.type) {
    case 'ENQUEUE_TRACK': {
      const existsIdx = state.queue.findIndex((t) => t.id === action.track.id);
      if (existsIdx >= 0) {
        return action.playNow
          ? {
              ...state,
              activeIndex: existsIdx,
              isPlaying: true,
              positionSec: 0,
              updatedAtMs: action.nowMs,
            }
          : state;
      }
      const nextQueue = [...state.queue, action.track];
      return {
        ...state,
        queue: nextQueue,
        activeIndex: action.playNow ? nextQueue.length - 1 : state.activeIndex,
        isPlaying: action.playNow ? true : state.isPlaying,
        positionSec: action.playNow ? 0 : state.positionSec,
        updatedAtMs: action.nowMs,
      };
    }

    case 'SELECT_INDEX': {
      if (action.index < 0 || action.index >= state.queue.length) return state;
      return {
        ...state,
        activeIndex: action.index,
        isPlaying: true,
        positionSec: 0,
        updatedAtMs: action.nowMs,
      };
    }

    case 'NEXT_TRACK': {
      if (state.queue.length === 0) return state;
      return {
        ...state,
        activeIndex: (state.activeIndex + 1) % state.queue.length,
        positionSec: 0,
        isPlaying: true,
        updatedAtMs: action.nowMs,
      };
    }

    case 'PREV_TRACK': {
      if (state.queue.length === 0) return state;
      return {
        ...state,
        activeIndex: (state.activeIndex - 1 + state.queue.length) % state.queue.length,
        positionSec: 0,
        isPlaying: true,
        updatedAtMs: action.nowMs,
      };
    }

    case 'TOGGLE_PLAY':
      return {
        ...state,
        isPlaying: !state.isPlaying,
        updatedAtMs: action.nowMs,
      };

    case 'SET_PLAYING':
      return {
        ...state,
        isPlaying: action.isPlaying,
        updatedAtMs: action.nowMs,
      };

    case 'SEEK': {
      const activeTrack = state.queue[state.activeIndex];
      const maxDur = activeTrack?.durationSec ?? 240;
      return {
        ...state,
        positionSec: Math.max(0, Math.min(maxDur, action.positionSec)),
        updatedAtMs: action.nowMs,
      };
    }

    case 'UPVOTE_TRACK':
      return {
        ...state,
        queue: state.queue.map((t) =>
          t.id === action.trackId ? { ...t, votes: t.votes + 1 } : t,
        ),
      };

    case 'REMOVE_TRACK': {
      if (state.queue.length <= 1) return state;
      const idx = state.queue.findIndex((t) => t.id === action.trackId);
      if (idx < 0) return state;
      const nextQueue = state.queue.filter((t) => t.id !== action.trackId);
      const nextIndex = Math.min(state.activeIndex, nextQueue.length - 1);
      return {
        ...state,
        queue: nextQueue,
        activeIndex: nextIndex,
        positionSec: idx === state.activeIndex ? 0 : state.positionSec,
        updatedAtMs: action.nowMs,
      };
    }

    case 'SEND_CHAT': {
      const trimmed = action.text.trim();
      if (!trimmed) return state;
      return {
        ...state,
        chat: [
          ...state.chat.slice(-24),
          {
            id: `lchat-${action.nowMs}-${state.chat.length}`,
            sender: action.sender,
            text: trimmed,
            timestamp: action.nowMs,
          },
        ],
      };
    }

    case 'APPLY_REMOTE_SYNC':
      return {
        ...state,
        activeIndex: Math.min(action.activeIndex, Math.max(0, state.queue.length - 1)),
        isPlaying: action.isPlaying,
        positionSec: action.positionSec,
        updatedAtMs: action.updatedAtMs,
      };

    default:
      return state;
  }
}

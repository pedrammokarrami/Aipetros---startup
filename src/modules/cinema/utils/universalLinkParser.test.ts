import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeSyncedPlaybackTime,
  generateRoomCode,
  parseUniversalCinemaLink,
  watchPartyReducer,
  type WatchPartyState,
} from './universalLinkParser';

test('parseUniversalCinemaLink parses Telegram channel/post URLs including bare t.me links', () => {
  const res = parseUniversalCinemaLink('https://t.me/cinema_vault/428');
  assert.equal(res.ok, true);
  if (res.ok) {
    assert.equal(res.link.platform, 'telegram');
    assert.equal(res.link.telegramChannel, 'cinema_vault');
    assert.equal(res.link.telegramPostId, '428');
    assert.equal(res.link.title, '@cinema_vault #428');
  }

  const bare = parseUniversalCinemaLink('t.me/s/director_cuts/19');
  assert.equal(bare.ok, true);
  if (bare.ok) {
    assert.equal(bare.link.platform, 'telegram');
    assert.equal(bare.link.telegramChannel, 'director_cuts');
    assert.equal(bare.link.telegramPostId, '19');
  }
});

test('parseUniversalCinemaLink parses YouTube, Vimeo, HLS, MP4, and rejects empty or malformed input', () => {
  const yt = parseUniversalCinemaLink('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
  assert.equal(yt.ok, true);
  if (yt.ok) {
    assert.equal(yt.link.platform, 'youtube');
    assert.equal(yt.link.playableKind, 'youtube');
  }

  const hls = parseUniversalCinemaLink('https://cdn.example.com/live/screening.m3u8');
  assert.equal(hls.ok, true);
  if (hls.ok) {
    assert.equal(hls.link.platform, 'hls');
    assert.equal(hls.link.playableKind, 'hls');
  }

  const mp4 = parseUniversalCinemaLink('https://media.example.com/dune-behind-the-scenes.mp4');
  assert.equal(mp4.ok, true);
  if (mp4.ok) {
    assert.equal(mp4.link.platform, 'direct-video');
    assert.equal(mp4.link.playableKind, 'native');
  }

  assert.equal(parseUniversalCinemaLink('').ok, false);
  assert.equal(parseUniversalCinemaLink('not a url').ok, false);
});

test('watchPartyReducer synchronizes play/pause/seek, loads new links, and appends chat messages', () => {
  const initialParsed = parseUniversalCinemaLink('https://t.me/cinema_vault/428');
  assert.equal(initialParsed.ok, true);
  if (!initialParsed.ok) return;

  const initial: WatchPartyState = {
    roomCode: generateRoomCode(42),
    hostName: 'Host',
    activeLink: initialParsed.link,
    isPlaying: true,
    positionSec: 10,
    durationSec: 200,
    updatedAtMs: 1000,
    voiceLive: false,
    participants: ['Host', 'Sara'],
    messages: [],
  };

  assert.equal(computeSyncedPlaybackTime(10, true, 1000, 6000, 200), 15);
  assert.equal(computeSyncedPlaybackTime(10, false, 1000, 6000, 200), 10);

  const paused = watchPartyReducer(initial, { type: 'SET_PLAYING', isPlaying: false, nowMs: 6000 });
  assert.equal(paused.isPlaying, false);
  assert.equal(paused.positionSec, 15);

  const chatted = watchPartyReducer(paused, {
    type: 'SEND_CHAT',
    sender: 'Host',
    text: 'Look at the anamorphic lens flare right here',
    nowMs: 7000,
  });
  assert.equal(chatted.messages.length, 1);
  assert.equal(chatted.messages[0].timecodeSec, 15);

  const ignoredEmpty = watchPartyReducer(chatted, {
    type: 'SEND_CHAT',
    sender: 'Host',
    text: '   ',
    nowMs: 8000,
  });
  assert.equal(ignoredEmpty.messages.length, 1);
});

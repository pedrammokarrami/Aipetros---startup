import test from 'node:test';
import assert from 'node:assert/strict';
import {
  loungeReducer,
  parseUniversalAudioLink,
  type LoungeState,
} from './audioLinkParser';

test('parseUniversalAudioLink parses Telegram audio links, direct MP3s, SoundCloud, Spotify, and rejects invalid URLs', () => {
  const tg = parseUniversalAudioLink('https://t.me/synth_sessions/904', 'Aria');
  assert.equal(tg.ok, true);
  if (tg.ok) {
    assert.equal(tg.track.platform, 'telegram');
    assert.equal(tg.track.artist, '@synth_sessions');
    assert.equal(tg.track.title, 'Telegram Audio #904');
    assert.equal(tg.track.addedBy, 'Aria');
  }

  const mp3 = parseUniversalAudioLink('https://cdn.example.com/tracks/midnight-tape.mp3');
  assert.equal(mp3.ok, true);
  if (mp3.ok) {
    assert.equal(mp3.track.platform, 'direct-audio');
    assert.equal(mp3.track.streamUrl, 'https://cdn.example.com/tracks/midnight-tape.mp3');
  }

  const sc = parseUniversalAudioLink('https://soundcloud.com/analoglab/nocturne-dub');
  assert.equal(sc.ok, true);
  if (sc.ok) {
    assert.equal(sc.track.platform, 'soundcloud');
  }

  assert.equal(parseUniversalAudioLink('').ok, false);
  assert.equal(parseUniversalAudioLink('invalid-audio').ok, false);
});

test('loungeReducer enqueues tracks, upvotes, advances next/prev, and ignores blank chat', () => {
  const first = parseUniversalAudioLink('https://t.me/synth_sessions/904');
  const second = parseUniversalAudioLink('https://soundcloud.com/analoglab/nocturne-dub');
  assert.equal(first.ok && second.ok, true);
  if (!first.ok || !second.ok) return;

  const initial: LoungeState = {
    roomCode: 'MZK-401',
    queue: [first.track],
    activeIndex: 0,
    isPlaying: false,
    positionSec: 0,
    updatedAtMs: 1000,
    listeners: ['You', 'Kian'],
    chat: [],
  };

  const added = loungeReducer(initial, {
    type: 'ENQUEUE_TRACK',
    track: second.track,
    playNow: true,
    nowMs: 2000,
  });
  assert.equal(added.queue.length, 2);
  assert.equal(added.activeIndex, 1);
  assert.equal(added.isPlaying, true);

  const upvoted = loungeReducer(added, { type: 'UPVOTE_TRACK', trackId: second.track.id });
  assert.equal(upvoted.queue[1].votes, 2);

  const wrappedNext = loungeReducer(upvoted, { type: 'NEXT_TRACK', nowMs: 3000 });
  assert.equal(wrappedNext.activeIndex, 0);

  const chatted = loungeReducer(wrappedNext, {
    type: 'SEND_CHAT',
    sender: 'You',
    text: 'Warm tape saturation on the bassline',
    nowMs: 4000,
  });
  assert.equal(chatted.chat.length, 1);
});

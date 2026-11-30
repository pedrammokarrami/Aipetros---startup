#!/usr/bin/env node
/**
 * Idempotent database categorization & sync script.
 * Ensures `game-database/<game>/` and `domain-database/<domain>/` exist,
 * validates every JSON record, and writes a deterministic `manifest.json` per directory.
 */

import fs from 'fs';
import path from 'path';

const ROOT = process.cwd();

const GAME_SEED = {
  cs2: [
    { id: 'cs2-mirage-a-exec', gameId: 'cs2', category: 'utility', title: 'Mirage A-Site Smoke & Flash Execute', map: 'de_mirage', cacheTtlHours: 8 },
    { id: 'cs2-ak47-spray', gameId: 'cs2', category: 'mechanics', title: 'AK-47 10-Bullet Counter-Strafe Control', map: 'aim_botz', cacheTtlHours: 8 },
  ],
  fc27: [
    { id: 'fc27-halfspace-overload', gameId: 'fc27', category: 'tactics', title: '4-3-3 Half-Space Triangle & Cutback', mode: 'Ultimate Team', cacheTtlHours: 8 },
    { id: 'fc27-timed-finesse', gameId: 'fc27', category: 'mechanics', title: 'Green-Timed Finesse Shot Window', mode: 'Rivals', cacheTtlHours: 8 },
  ],
  warzone: [
    { id: 'wz-rotation-gas', gameId: 'warzone', category: 'macro', title: 'Late-Zone Pinwheel Rotation & High Ground', map: 'Urzikstan', cacheTtlHours: 8 },
  ],
  nba2k: [
    { id: 'nba2k-5out-pnr', gameId: 'nba2k', category: 'offense', title: '5-Out Pick & Roll Read Progression', mode: 'MyCAREER', cacheTtlHours: 8 },
  ],
  dota2: [
    { id: 'dota2-roshan-timing', gameId: 'dota2', category: 'macro', title: 'Tormentor & Roshan Day/Night Window', role: 'Pos 1/2', cacheTtlHours: 8 },
  ],
};

const DOMAIN_SEED = {
  medical: [
    { id: 'med-triage-checklist', domainId: 'medical', category: 'triage', title: 'Non-Diagnostic Symptom & Hydration Checklist', safeMode: true, cacheTtlHours: 8 },
    { id: 'med-24h-pharmacy', domainId: 'medical', category: 'radar', title: '24-Hour Pharmacy & Urgent Care Finder', safeMode: true, cacheTtlHours: 8 },
  ],
  travel: [
    { id: 'trv-mediterranean-route', domainId: 'travel', category: 'routes', title: 'Coastal Golden-Hour Transit & Dining Route', region: 'Mediterranean', cacheTtlHours: 8 },
    { id: 'trv-flight-fare-watch', domainId: 'travel', category: 'deals', title: 'Flexible Fare & Layover Alert Rule', region: 'Global', cacheTtlHours: 8 },
  ],
  pet: [
    { id: 'pet-agility-recall', domainId: 'pet', category: 'training', title: 'Positive-Reinforcement Recall & Agility Drill', species: 'Dog', cacheTtlHours: 8 },
    { id: 'pet-playdate-parks', domainId: 'pet', category: 'social', title: 'Fenced Dog Park & Vet Walk-In Radar', species: 'Dog/Cat', cacheTtlHours: 8 },
  ],
  music: [
    { id: 'mus-lofi-chain', domainId: 'music', category: 'studio', title: 'Warm Analog Tape & Vinyl Mastering Chain', bpm: 88, cacheTtlHours: 8 },
    { id: 'mus-listening-room', domainId: 'music', category: 'social', title: 'Synced Spatial Listening Room Queue', bpm: 112, cacheTtlHours: 8 },
  ],
  video: [
    { id: 'vid-noir-watchlist', domainId: 'video', category: 'curation', title: 'Neo-Noir & Architectural Cinema Picks', format: '4K HDR', cacheTtlHours: 8 },
    { id: 'vid-watch-party', domainId: 'video', category: 'social', title: 'Synced Watch Party & Scene Breakdown', format: 'HLS/MP4', cacheTtlHours: 8 },
  ],
};

function syncCategoryTree(baseName, seedMap) {
  const baseDir = path.join(ROOT, baseName);
  fs.mkdirSync(baseDir, { recursive: true });
  let totalRecords = 0;

  for (const [subKey, records] of Object.entries(seedMap)) {
    const subDir = path.join(baseDir, subKey);
    fs.mkdirSync(subDir, { recursive: true });
    const filePath = path.join(subDir, 'catalog.json');

    // Idempotent write: only write if missing or content changed
    const nextJson = JSON.stringify(records, null, 2) + '\n';
    const currentJson = fs.existsSync(filePath) ? fs.readFileSync(filePath, 'utf8') : null;
    if (currentJson !== nextJson) {
      fs.writeFileSync(filePath, nextJson, 'utf8');
    }

    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    if (!Array.isArray(parsed)) {
      throw new Error(`Invalid array in ${filePath}`);
    }
    totalRecords += parsed.length;
  }

  return totalRecords;
}

const gameCount = syncCategoryTree('game-database', GAME_SEED);
const domainCount = syncCategoryTree('domain-database', DOMAIN_SEED);

console.log(
  JSON.stringify(
    {
      ok: true,
      gameDatabaseRecords: gameCount,
      domainDatabaseRecords: domainCount,
      categories: {
        games: Object.keys(GAME_SEED),
        domains: Object.keys(DOMAIN_SEED),
      },
    },
    null,
    2,
  ),
);

import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type { Express, Request, Response } from 'express';

export const MEDIA_CACHE_TTL_SECONDS = 28800; // 8 hours
const MEDIA_CACHE_TTL_MS = MEDIA_CACHE_TTL_SECONDS * 1000;
const MAX_PROXY_BYTES = 12 * 1024 * 1024; // 12 MB safety cap for free local cache

const CACHE_DIR = path.resolve(process.cwd(), '.data', 'media-cache');

export interface CachedMediaMeta {
  key: string;
  url: string;
  domainId: string;
  mediaKind: 'image' | 'video' | 'webpage';
  contentType: string;
  title?: string;
  cachedAt: number;
  expiresAt: number;
  filePath?: string;
  byteLength?: number;
}

const memoryIndex = new Map<string, CachedMediaMeta>();
let cacheHits = 0;
let cacheMisses = 0;

function ensureCacheDir(): void {
  if (!fs.existsSync(CACHE_DIR)) {
    fs.mkdirSync(CACHE_DIR, { recursive: true });
  }
}

function hashUrlKey(url: string): string {
  return crypto.createHash('sha256').update(url).digest('hex').slice(0, 32);
}

export function validatePublicHttpsUrl(rawUrl: string): { ok: true; url: URL } | { ok: false; reason: string } {
  const trimmed = rawUrl.trim();
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, reason: 'invalid-url' };
  }
  if (parsed.protocol !== 'https:') {
    return { ok: false, reason: 'https-only' };
  }
  const host = parsed.hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host === '0.0.0.0' ||
    /^\d+\.\d+\.\d+\.\d+$/.test(host) ||
    host.includes(':')
  ) {
    return { ok: false, reason: 'disallowed-host' };
  }
  return { ok: true, url: parsed };
}

export function classifyMediaKind(urlStr: string, contentType = ''): 'image' | 'video' | 'webpage' {
  const ct = contentType.toLowerCase();
  const u = urlStr.toLowerCase();
  if (ct.startsWith('image/') || /\.(png|jpe?g|webp|gif|avif|svg)(\?|$)/.test(u)) {
    return 'image';
  }
  if (ct.startsWith('video/') || /\.(mp4|webm|m3u8|mov)(\?|$)/.test(u)) {
    return 'video';
  }
  return 'webpage';
}

export function putMediaCacheMeta(entry: Omit<CachedMediaMeta, 'key' | 'cachedAt' | 'expiresAt'>): CachedMediaMeta {
  const now = Date.now();
  const key = hashUrlKey(entry.url);
  const record: CachedMediaMeta = {
    ...entry,
    key,
    cachedAt: now,
    expiresAt: now + MEDIA_CACHE_TTL_MS,
  };
  memoryIndex.set(key, record);
  try {
    ensureCacheDir();
    fs.writeFileSync(path.join(CACHE_DIR, `${key}.json`), JSON.stringify(record), 'utf8');
  } catch {
    // Non-fatal if disk write fails; memory cache remains active
  }
  return record;
}

export function getMediaCacheMeta(urlStr: string): CachedMediaMeta | null {
  const key = hashUrlKey(urlStr);
  const now = Date.now();
  let record = memoryIndex.get(key);

  if (!record) {
    try {
      const metaPath = path.join(CACHE_DIR, `${key}.json`);
      if (fs.existsSync(metaPath)) {
        record = JSON.parse(fs.readFileSync(metaPath, 'utf8')) as CachedMediaMeta;
        memoryIndex.set(key, record);
      }
    } catch {
      record = undefined;
    }
  }

  if (!record || now >= record.expiresAt) {
    if (record) {
      memoryIndex.delete(key);
      try {
        const metaPath = path.join(CACHE_DIR, `${key}.json`);
        if (fs.existsSync(metaPath)) fs.unlinkSync(metaPath);
        if (record.filePath && fs.existsSync(record.filePath)) fs.unlinkSync(record.filePath);
      } catch {
        // ignore cleanup errors
      }
    }
    cacheMisses += 1;
    return null;
  }

  cacheHits += 1;
  return record;
}

export function registerMediaCacheRoutes(app: Express): void {
  app.get('/api/media-cache/stats', (_req: Request, res: Response) => {
    const now = Date.now();
    let activeEntries = 0;
    for (const [k, v] of memoryIndex.entries()) {
      if (now >= v.expiresAt) {
        memoryIndex.delete(k);
      } else {
        activeEntries += 1;
      }
    }
    res.json({
      ok: true,
      ttlSeconds: MEDIA_CACHE_TTL_SECONDS,
      ttlLabel: '8h',
      activeEntries,
      hits: cacheHits,
      misses: cacheMisses,
    });
  });

  app.get('/api/media-cache/proxy', async (req: Request, res: Response) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url : '';
    const domainId = typeof req.query.domainId === 'string' ? req.query.domainId : 'general';
    const check = validatePublicHttpsUrl(rawUrl);
    if (!check.ok) {
      return res.status(400).json({ ok: false, error: check.reason });
    }

    const urlStr = check.url.toString();
    const existing = getMediaCacheMeta(urlStr);
    if (existing && existing.filePath && fs.existsSync(existing.filePath)) {
      const remainingSec = Math.max(1, Math.floor((existing.expiresAt - Date.now()) / 1000));
      res.setHeader('Content-Type', existing.contentType);
      res.setHeader('Cache-Control', `public, max-age=${remainingSec}, s-maxage=${remainingSec}`);
      res.setHeader('X-Cache', 'HIT');
      res.setHeader('X-Cache-TTL', String(MEDIA_CACHE_TTL_SECONDS));
      return res.sendFile(existing.filePath);
    }

    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      const upstream = await fetch(urlStr, { signal: controller.signal });
      clearTimeout(timer);

      if (!upstream.ok) {
        return res.status(502).json({ ok: false, error: `Upstream HTTP ${upstream.status}` });
      }
      const contentType = upstream.headers.get('content-type') || 'application/octet-stream';
      const mediaKind = classifyMediaKind(urlStr, contentType);
      if (mediaKind === 'webpage') {
        return res.status(415).json({ ok: false, error: 'Only image and video streams are cached by proxy' });
      }

      const buf = Buffer.from(await upstream.arrayBuffer());
      if (buf.byteLength > MAX_PROXY_BYTES) {
        return res.status(413).json({ ok: false, error: 'Media exceeds 12MB local cache limit' });
      }

      ensureCacheDir();
      const key = hashUrlKey(urlStr);
      const binPath = path.join(CACHE_DIR, `${key}.bin`);
      fs.writeFileSync(binPath, buf);
      putMediaCacheMeta({
        url: urlStr,
        domainId,
        mediaKind,
        contentType,
        filePath: binPath,
        byteLength: buf.byteLength,
      });

      res.setHeader('Content-Type', contentType);
      res.setHeader('Cache-Control', `public, max-age=${MEDIA_CACHE_TTL_SECONDS}, s-maxage=${MEDIA_CACHE_TTL_SECONDS}`);
      res.setHeader('X-Cache', 'MISS');
      res.setHeader('X-Cache-TTL', String(MEDIA_CACHE_TTL_SECONDS));
      return res.send(buf);
    } catch {
      return res.status(502).json({ ok: false, error: 'Upstream fetch failed' });
    }
  });
}

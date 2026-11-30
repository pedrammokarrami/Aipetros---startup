import fs from 'fs';
import path from 'path';
import type { Express, Request, Response } from 'express';
import {
  MEDIA_CACHE_TTL_SECONDS,
  classifyMediaKind,
  getMediaCacheMeta,
  putMediaCacheMeta,
  validatePublicHttpsUrl,
} from './mediaCache';

export const VALID_DOMAINS = new Set(['gameria', 'medical', 'travel', 'pet', 'music', 'video']);

interface DomainLinkRecord {
  id: string;
  domainId: string;
  url: string;
  title: string;
  mediaKind: 'image' | 'video' | 'webpage';
  contentType: string;
  validatedAt: number;
  expiresAt: number;
}

const domainLinksStore = new Map<string, DomainLinkRecord[]>();

function loadDomainDbItems(domainId: string): unknown[] {
  const baseDir =
    domainId === 'gameria'
      ? path.resolve(process.cwd(), 'game-database')
      : path.resolve(process.cwd(), 'domain-database', domainId);

  if (!fs.existsSync(baseDir)) return [];
  const items: unknown[] = [];

  const walk = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (entry.isFile() && entry.name.endsWith('.json')) {
        try {
          const parsed = JSON.parse(fs.readFileSync(full, 'utf8'));
          if (Array.isArray(parsed)) items.push(...parsed);
          else items.push(parsed);
        } catch {
          // skip malformed JSON
        }
      }
    }
  };
  walk(baseDir);
  return items;
}

export function registerDomainRouters(app: Express): void {
  app.get('/api/domains/:domainId/summary', (req: Request, res: Response) => {
    const domainId = String(req.params.domainId).toLowerCase();
    if (!VALID_DOMAINS.has(domainId)) {
      return res.status(404).json({ ok: false, error: `Unknown domain: ${domainId}` });
    }
    const dbItems = loadDomainDbItems(domainId);
    const links = (domainLinksStore.get(domainId) ?? []).filter((l) => Date.now() < l.expiresAt);
    return res.json({
      ok: true,
      domainId,
      cacheTtlSeconds: MEDIA_CACHE_TTL_SECONDS,
      databaseItemCount: dbItems.length,
      databaseItems: dbItems,
      activeUserLinks: links,
    });
  });

  app.get('/api/domains/:domainId/links', (req: Request, res: Response) => {
    const domainId = String(req.params.domainId).toLowerCase();
    if (!VALID_DOMAINS.has(domainId)) {
      return res.status(404).json({ ok: false, error: `Unknown domain: ${domainId}` });
    }
    const now = Date.now();
    const active = (domainLinksStore.get(domainId) ?? []).filter((l) => now < l.expiresAt);
    domainLinksStore.set(domainId, active);
    res.setHeader('Cache-Control', `public, max-age=${MEDIA_CACHE_TTL_SECONDS}`);
    return res.json({ ok: true, domainId, ttlSeconds: MEDIA_CACHE_TTL_SECONDS, links: active });
  });

  app.post('/api/domains/:domainId/links/validate', async (req: Request, res: Response) => {
    const domainId = String(req.params.domainId).toLowerCase();
    if (!VALID_DOMAINS.has(domainId)) {
      return res.status(404).json({ ok: false, error: `Unknown domain: ${domainId}` });
    }

    const rawUrl = typeof req.body?.url === 'string' ? req.body.url : '';
    const title = typeof req.body?.title === 'string' && req.body.title.trim() ? req.body.title.trim() : 'User Link';
    const check = validatePublicHttpsUrl(rawUrl);
    if (!check.ok) {
      return res.status(400).json({ ok: false, error: check.reason });
    }

    const urlStr = check.url.toString();
    const cached = getMediaCacheMeta(urlStr);
    let contentType = cached?.contentType ?? '';

    if (!contentType) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 3500);
        const headRes = await fetch(urlStr, { method: 'HEAD', redirect: 'follow', signal: controller.signal });
        clearTimeout(timer);
        contentType = headRes.headers.get('content-type') || 'text/html';
      } catch {
        contentType = 'application/octet-stream';
      }
    }

    const mediaKind = classifyMediaKind(urlStr, contentType);
    const meta = putMediaCacheMeta({
      url: urlStr,
      domainId,
      mediaKind,
      contentType,
      title,
    });

    const record: DomainLinkRecord = {
      id: meta.key,
      domainId,
      url: urlStr,
      title,
      mediaKind,
      contentType,
      validatedAt: meta.cachedAt,
      expiresAt: meta.expiresAt,
    };

    const existing = (domainLinksStore.get(domainId) ?? []).filter((l) => l.url !== urlStr && Date.now() < l.expiresAt);
    existing.unshift(record);
    domainLinksStore.set(domainId, existing.slice(0, 50));

    res.setHeader('Cache-Control', `public, max-age=${MEDIA_CACHE_TTL_SECONDS}`);
    return res.json({
      ok: true,
      ttlSeconds: MEDIA_CACHE_TTL_SECONDS,
      proxyUrl:
        mediaKind === 'image' || mediaKind === 'video'
          ? `/api/media-cache/proxy?domainId=${encodeURIComponent(domainId)}&url=${encodeURIComponent(urlStr)}`
          : null,
      record,
    });
  });
}

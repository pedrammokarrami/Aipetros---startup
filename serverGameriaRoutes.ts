import fs from 'node:fs';
import path from 'node:path';
import type { Express, Request, Response } from 'express';

export type GameriaRole = 'Player' | 'Manager/Coach' | 'Sponsor' | 'Analyst' | 'Trader';
export type EscrowStatus = 'listed' | 'funded' | 'delivered' | 'released' | 'disputed';

interface GameriaState {
  profile: {
    id: string;
    handle: string;
    displayName: string;
    role: GameriaRole;
    avatarUrl: string;
    walletAddress: string;
    badges: string[];
    repBalance: number;
    stakedRep: number;
    usdcBalance: number;
    stats: { matches: number; winRate: number; rank: string };
  };
  clubs: Array<{
    id: string;
    name: string;
    gameId: string;
    gameTitle: string;
    backdropUrl: string;
    members: string[];
    rolesOpen: GameriaRole[];
    sponsorDeals: string[];
  }>;
  chats: Array<{
    id: string;
    title: string;
    kind: 'dm' | 'supergroup';
    members: string[];
    unreadCount: number;
    readBy: string[];
    messages: Array<{ id: string; sender: string; text: string; createdAt: string }>;
  }>;
  notifications: Array<{ id: string; title: string; body: string; read: boolean; createdAt: string }>;
  storefront: Array<{ id: string; title: string; priceRep: number; mediaUrl: string; owner: string }>;
  escrowItems: Array<{
    id: string;
    title: string;
    gameId: string;
    priceUsdc: number;
    mediaUrl: string;
    seller: string;
    buyer: string | null;
    status: EscrowStatus;
  }>;
}

const DEFAULT_STATE: GameriaState = {
  profile: {
    id: 'usr_kristi_01',
    handle: '@kristi.gg',
    displayName: 'Kristi Vanguard',
    role: 'Player',
    avatarUrl: 'https://cdn.aigameria.com/avatars/kristi-thumb.webp',
    walletAddress: '0x71C9...4F2A',
    badges: ['Mirage IGL', 'Verified Trader', 'Season 4 Elite'],
    repBalance: 2450,
    stakedRep: 800,
    usdcBalance: 420.5,
    stats: { matches: 312, winRate: 64.2, rank: 'Faceit Lvl 10' },
  },
  clubs: [
    {
      id: 'club_obsidian_cs2',
      name: 'Obsidian Apex',
      gameId: 'cs2',
      gameTitle: 'Counter-Strike 2',
      backdropUrl: 'https://cdn.aigameria.com/backdrops/cs2-mirage.webp',
      members: ['@kristi.gg', '@niko_ops', '@vex_awp'],
      rolesOpen: ['Analyst', 'Sponsor'],
      sponsorDeals: ['HyperPulse Gear (Active)'],
    },
    {
      id: 'club_neon_val',
      name: 'Neon Phantoms',
      gameId: 'valorant',
      gameTitle: 'Valorant',
      backdropUrl: 'https://cdn.aigameria.com/backdrops/val-ascent.webp',
      members: ['@kristi.gg', '@sora_jett'],
      rolesOpen: ['Manager/Coach', 'Player'],
      sponsorDeals: [],
    },
  ],
  chats: [
    {
      id: 'chat_obsidian_hq',
      title: 'Obsidian Apex Supergroup',
      kind: 'supergroup',
      members: ['@kristi.gg', '@niko_ops', '@vex_awp'],
      unreadCount: 1,
      readBy: ['@niko_ops'],
      messages: [
        {
          id: 'm_1',
          sender: '@niko_ops',
          text: 'Scrim on Mirage at 21:00 — mid smoke timing updated.',
          createdAt: new Date().toISOString(),
        },
      ],
    },
  ],
  notifications: [
    {
      id: 'n_1',
      title: 'Escrow Ready',
      body: 'Smart Escrow #esc_01 is live and ready for verified trade.',
      read: false,
      createdAt: new Date().toISOString(),
    },
  ],
  storefront: [
    {
      id: 'sf_1',
      title: 'Mirage Mid-Control Playbook Pack',
      priceRep: 150,
      mediaUrl: 'https://cdn.aigameria.com/store/mirage-pack.webp',
      owner: '@kristi.gg',
    },
  ],
  escrowItems: [
    {
      id: 'esc_01',
      title: 'AWP | Neon Noir (Factory New)',
      gameId: 'cs2',
      priceUsdc: 85,
      mediaUrl: 'https://cdn.aigameria.com/market/awp-neon.webp',
      seller: '@vex_awp',
      buyer: null,
      status: 'listed',
    },
  ],
};

function hasInlineBinaryMedia(value: unknown): boolean {
  if (typeof value === 'string') {
    const lower = value.trim().toLowerCase();
    return (
      lower.startsWith('data:image/') ||
      lower.startsWith('data:video/') ||
      lower.startsWith('data:application/octet-stream')
    );
  }
  if (Array.isArray(value)) return value.some(hasInlineBinaryMedia);
  if (value && typeof value === 'object') {
    return Object.values(value).some(hasInlineBinaryMedia);
  }
  return false;
}

function rejectInlineMedia(req: Request, res: Response): boolean {
  if (hasInlineBinaryMedia(req.body)) {
    res.status(400).json({
      ok: false,
      error: 'Zero-media-storage policy: binary/data-URI media uploads are forbidden. Use external HTTPS/CDN URLs.',
    });
    return true;
  }
  return false;
}

export function registerGameriaRoutes(app: Express): void {
  const dataDir = process.env.AIPETROS_DATA_DIR || path.resolve(process.cwd(), '.data');
  const statePath = path.join(dataDir, 'gameria-state.json');

  const loadState = (): GameriaState => {
    try {
      if (fs.existsSync(statePath)) {
        const raw = fs.readFileSync(statePath, 'utf-8');
        return { ...DEFAULT_STATE, ...JSON.parse(raw) };
      }
    } catch {
      // Fall back to default state
    }
    return structuredClone(DEFAULT_STATE);
  };

  const saveState = (state: GameriaState): void => {
    fs.mkdirSync(dataDir, { recursive: true });
    fs.writeFileSync(statePath, JSON.stringify(state, null, 2), 'utf-8');
  };

  let state = loadState();

  app.get('/api/gameria/profile', (_req, res) => {
    res.json({ ok: true, profile: state.profile });
  });

  app.put('/api/gameria/profile', (req, res) => {
    if (rejectInlineMedia(req, res)) return;
    const { displayName, role, avatarUrl, walletAddress, badges } = req.body ?? {};
    const validRoles: GameriaRole[] = ['Player', 'Manager/Coach', 'Sponsor', 'Analyst', 'Trader'];
    if (typeof displayName === 'string' && displayName.trim()) {
      state.profile.displayName = displayName.trim().slice(0, 48);
    }
    if (validRoles.includes(role)) state.profile.role = role;
    if (typeof avatarUrl === 'string' && avatarUrl.startsWith('https://')) {
      state.profile.avatarUrl = avatarUrl.trim();
    }
    if (typeof walletAddress === 'string' && walletAddress.trim()) {
      state.profile.walletAddress = walletAddress.trim().slice(0, 64);
    }
    if (Array.isArray(badges)) {
      state.profile.badges = badges.filter((b) => typeof b === 'string').slice(0, 8);
    }
    saveState(state);
    res.json({ ok: true, profile: state.profile });
  });

  app.get('/api/gameria/clubs', (_req, res) => {
    res.json({ ok: true, clubs: state.clubs });
  });

  app.post('/api/gameria/clubs', (req, res) => {
    if (rejectInlineMedia(req, res)) return;
    const { name, gameId, gameTitle, backdropUrl } = req.body ?? {};
    if (typeof name !== 'string' || !name.trim() || typeof gameId !== 'string' || !gameId.trim()) {
      return res.status(400).json({ ok: false, error: 'Club name and gameId are required.' });
    }
    const club = {
      id: `club_${Date.now()}`,
      name: name.trim().slice(0, 48),
      gameId: gameId.trim().toLowerCase(),
      gameTitle: typeof gameTitle === 'string' && gameTitle.trim() ? gameTitle.trim() : gameId.toUpperCase(),
      backdropUrl:
        typeof backdropUrl === 'string' && backdropUrl.startsWith('https://')
          ? backdropUrl.trim()
          : `https://cdn.aigameria.com/backdrops/${gameId.trim().toLowerCase()}.webp`,
      members: [state.profile.handle],
      rolesOpen: ['Player', 'Analyst'] as GameriaRole[],
      sponsorDeals: [],
    };
    state.clubs.unshift(club);
    saveState(state);
    res.status(201).json({ ok: true, club });
  });

  app.post('/api/gameria/clubs/:id/action', (req, res) => {
    if (rejectInlineMedia(req, res)) return;
    const club = state.clubs.find((c) => c.id === req.params.id);
    if (!club) return res.status(404).json({ ok: false, error: 'Club not found.' });
    const { action, target } = req.body ?? {};
    if (action === 'hire_member' && typeof target === 'string' && target.trim()) {
      if (!club.members.includes(target.trim())) club.members.push(target.trim());
    } else if (action === 'sponsor_offer' && typeof target === 'string' && target.trim()) {
      club.sponsorDeals.push(target.trim());
    }
    saveState(state);
    res.json({ ok: true, club });
  });

  app.get('/api/gameria/chats', (_req, res) => {
    res.json({ ok: true, chats: state.chats });
  });

  app.post('/api/gameria/chats', (req, res) => {
    if (rejectInlineMedia(req, res)) return;
    const { title, kind, members } = req.body ?? {};
    if (typeof title !== 'string' || !title.trim()) {
      return res.status(400).json({ ok: false, error: 'Group title is required.' });
    }
    const chat = {
      id: `chat_${Date.now()}`,
      title: title.trim().slice(0, 60),
      kind: kind === 'dm' ? ('dm' as const) : ('supergroup' as const),
      members: Array.isArray(members) && members.length > 0 ? members.map(String) : [state.profile.handle],
      unreadCount: 0,
      readBy: [state.profile.handle],
      messages: [],
    };
    state.chats.unshift(chat);
    saveState(state);
    res.status(201).json({ ok: true, chat });
  });

  app.post('/api/gameria/chats/:id/members', (req, res) => {
    const chat = state.chats.find((c) => c.id === req.params.id);
    if (!chat) return res.status(404).json({ ok: false, error: 'Chat not found.' });
    const handle = typeof req.body?.handle === 'string' ? req.body.handle.trim() : '';
    if (!handle) return res.status(400).json({ ok: false, error: 'Member handle is required.' });
    if (!chat.members.includes(handle)) chat.members.push(handle);
    saveState(state);
    res.json({ ok: true, chat });
  });

  app.post('/api/gameria/chats/:id/messages', (req, res) => {
    if (rejectInlineMedia(req, res)) return;
    const chat = state.chats.find((c) => c.id === req.params.id);
    if (!chat) return res.status(404).json({ ok: false, error: 'Chat not found.' });
    const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    if (!text) return res.status(400).json({ ok: false, error: 'Message text is required.' });
    const msg = {
      id: `msg_${Date.now()}`,
      sender: state.profile.handle,
      text: text.slice(0, 1000),
      createdAt: new Date().toISOString(),
    };
    chat.messages.push(msg);
    chat.readBy = [state.profile.handle];
    saveState(state);
    res.status(201).json({ ok: true, message: msg, chat });
  });

  app.post('/api/gameria/chats/:id/read', (req, res) => {
    const chat = state.chats.find((c) => c.id === req.params.id);
    if (!chat) return res.status(404).json({ ok: false, error: 'Chat not found.' });
    chat.unreadCount = 0;
    if (!chat.readBy.includes(state.profile.handle)) chat.readBy.push(state.profile.handle);
    saveState(state);
    res.json({ ok: true, chat });
  });

  app.get('/api/gameria/notifications', (_req, res) => {
    res.json({ ok: true, notifications: state.notifications });
  });

  app.post('/api/gameria/notifications/read', (_req, res) => {
    state.notifications = state.notifications.map((n) => ({ ...n, read: true }));
    saveState(state);
    res.json({ ok: true, notifications: state.notifications });
  });

  app.get('/api/gameria/radar', (_req, res) => {
    res.json({
      ok: true,
      nodes: [
        { region: 'EU-Frankfurt', pingMs: 28, lossPct: 0.0, status: 'optimal' },
        { region: 'EU-Stockholm', pingMs: 39, lossPct: 0.0, status: 'optimal' },
        { region: 'ME-Dubai', pingMs: 44, lossPct: 0.1, status: 'good' },
        { region: 'US-East', pingMs: 112, lossPct: 0.3, status: 'fair' },
      ],
    });
  });

  app.get('/api/gameria/wallet', (_req, res) => {
    res.json({
      ok: true,
      walletAddress: state.profile.walletAddress,
      repBalance: state.profile.repBalance,
      stakedRep: state.profile.stakedRep,
      usdcBalance: state.profile.usdcBalance,
    });
  });

  app.post('/api/gameria/wallet/stake', (req, res) => {
    const amount = Number(req.body?.amount ?? 0);
    if (!Number.isFinite(amount) || amount <= 0 || amount > state.profile.repBalance) {
      return res.status(400).json({ ok: false, error: 'Invalid REP stake amount.' });
    }
    state.profile.repBalance -= amount;
    state.profile.stakedRep += amount;
    saveState(state);
    res.json({ ok: true, repBalance: state.profile.repBalance, stakedRep: state.profile.stakedRep });
  });

  app.post('/api/gameria/wallet/claim', (_req, res) => {
    const reward = 50;
    state.profile.repBalance += reward;
    saveState(state);
    res.json({ ok: true, claimedRep: reward, repBalance: state.profile.repBalance });
  });

  app.get('/api/gameria/storefront', (_req, res) => {
    res.json({ ok: true, items: state.storefront });
  });

  app.post('/api/gameria/storefront', (req, res) => {
    if (rejectInlineMedia(req, res)) return;
    const { title, priceRep, mediaUrl } = req.body ?? {};
    if (typeof title !== 'string' || !title.trim()) {
      return res.status(400).json({ ok: false, error: 'Listing title is required.' });
    }
    const item = {
      id: `sf_${Date.now()}`,
      title: title.trim().slice(0, 80),
      priceRep: Math.max(1, Number(priceRep) || 100),
      mediaUrl:
        typeof mediaUrl === 'string' && mediaUrl.startsWith('https://')
          ? mediaUrl.trim()
          : 'https://cdn.aigameria.com/store/default.webp',
      owner: state.profile.handle,
    };
    state.storefront.unshift(item);
    saveState(state);
    res.status(201).json({ ok: true, item });
  });

  app.get('/api/gameria/market', (_req, res) => {
    res.json({ ok: true, items: state.escrowItems });
  });

  app.post('/api/gameria/market/escrow', (req, res) => {
    if (rejectInlineMedia(req, res)) return;
    const { itemId, nextStatus } = req.body ?? {};
    const item = state.escrowItems.find((i) => i.id === itemId);
    if (!item) return res.status(404).json({ ok: false, error: 'Escrow item not found.' });
    const allowed: Record<EscrowStatus, EscrowStatus[]> = {
      listed: ['funded'],
      funded: ['delivered', 'disputed'],
      delivered: ['released', 'disputed'],
      released: [],
      disputed: ['released'],
    };
    if (!allowed[item.status].includes(nextStatus)) {
      return res.status(400).json({
        ok: false,
        error: `Invalid escrow transition from "${item.status}" to "${String(nextStatus)}".`,
      });
    }
    if (nextStatus === 'funded') item.buyer = state.profile.handle;
    item.status = nextStatus;
    saveState(state);
    res.json({ ok: true, item });
  });
}

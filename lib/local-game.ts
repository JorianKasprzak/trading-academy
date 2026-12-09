import { levelOf, normalizePlayer } from '../domain/career';
import { market, tickAt } from '../domain/market';
import { completeLesson } from '../domain/progression';
import { playerMarket, scenarioName, syncMarket } from '../domain/scenarios';
import { riskQuantity, walletQuantity } from '../domain/sizing';
import {
  account,
  buy,
  close,
  initialPlayer,
  needsSettlement,
  settle,
  updateProtection,
  type Player,
} from '../domain/trading';
import { z } from 'zod';

/**
 * Same /api/game contract as commit 6bbd5c5, without Cloudflare or D1.
 * GitHub Pages has no server, so the player row lives in this browser and
 * the market clock is the same tick formula using the local clock.
 * Request bodies still cannot set price, XP, or level.
 */

export const STORAGE_KEY = 'project-alpha.player';

const pointSchema = z
  .object({
    time: z.number().int().min(0).max(9999999999),
    price: z.number().positive().max(10000000),
  })
  .strict();
const drawingSchema = z
  .object({
    id: z.uuid(),
    kind: z.enum(['horizontal', 'trend', 'zone']),
    a: pointSchema,
    b: pointSchema.optional(),
  })
  .strict()
  .refine((d) => d.kind === 'horizontal' || !!d.b);
const protectionPrice = z.number().int().positive().max(1000000000);
const schema = z.discriminatedUnion('action', [
  z
    .object({
      action: z.literal('protection'),
      stopLoss: protectionPrice.optional(),
      takeProfit: protectionPrice.optional(),
      id: z.uuid(),
    })
    .strict(),
  z
    .object({
      action: z.literal('drawings'),
      drawings: z.array(drawingSchema).max(40),
      id: z.uuid(),
    })
    .strict(),
  z
    .object({
      action: z.literal('lesson'),
      lesson: z.string().min(1).max(32),
      answer: z.array(z.number()).max(3),
      id: z.uuid(),
    })
    .strict(),
  z
    .object({
      action: z.literal('create'),
      username: z
        .string()
        .trim()
        .min(2)
        .max(20)
        .regex(/^[a-zA-Z0-9_ -]+$/),
      experience: z.enum([
        'Never traded',
        'Beginner',
        'Intermediate',
        'Experienced',
      ]),
    })
    .strict(),
  z
    .object({
      action: z.literal('buy'),
      quantity: z.number().int().min(10000).max(100000000),
      walletPercent: z.number().min(0.01).max(100).optional(),
      riskPercent: z.number().min(0.1).max(5).optional(),
      stopLoss: protectionPrice.optional(),
      takeProfit: protectionPrice.optional(),
      side: z.enum(['long', 'short']).optional(),
      plan: z.string().max(280).optional(),
      leverage: z.union([z.literal(1), z.literal(2), z.literal(5)]).optional(),
      id: z.uuid(),
    })
    .strict()
    .refine(
      (input) =>
        input.riskPercent === undefined ||
        (input.stopLoss !== undefined && input.walletPercent === undefined),
    ),
  z.object({ action: z.literal('close'), id: z.uuid() }).strict(),
]);

export type PlayerRow = { state: string; version: number };

export type PlayerStore = {
  read(id: string): Promise<PlayerRow | null> | PlayerRow | null;
  create(id: string, player: Player): Promise<void> | void;
  update(
    id: string,
    player: Player,
    version: number,
  ): Promise<boolean> | boolean;
};

type SavedBlob = {
  session: string | null;
  rows: Record<string, PlayerRow>;
};

export type KeyValueStorage = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
};

const token = (r: Request) =>
  /(?:^|; )alpha_session=([a-f0-9-]{72})/.exec(
    r.headers.get('cookie') || '',
  )?.[1];

const json = (
  body: unknown,
  status = 200,
  extra: Record<string, string> = {},
) =>
  Response.json(body, {
    status,
    headers: { 'Cache-Control': 'no-store', ...extra },
  });

function snapshot(p: Player | null, now: number) {
  if (p) p = normalizePlayer(p);
  const wall = p ? tickAt(p.started, now) : 720;
  const tick =
    p?.position && needsSettlement(p.position)
      ? Math.min(wall, p.position.checkedTick ?? wall)
      : wall;
  const feed = p ? playerMarket(p) : market;
  const price = feed.getLatestPrice(tick);
  return {
    player: p ? { ...p, processed: undefined, lastAction: undefined } : null,
    tick,
    scenario: scenarioName(p?.marketStages?.at(-1)?.level || 1),
    scenarioPending:
      !!p &&
      (p.marketStages?.at(-1)?.level !== levelOf(p) ||
        p.marketStages?.at(-1)?.version !== 3),
    price,
    candles: feed.getCandles(tick),
    candles5: feed.getCandles(tick, 5),
    account: p ? account(p, price) : null,
  };
}

export function memoryStore(): PlayerStore {
  const rows = new Map<string, PlayerRow>();
  return {
    read(id) {
      return rows.get(id) ?? null;
    },
    create(id, player) {
      rows.set(id, { state: JSON.stringify(player), version: 0 });
    },
    update(id, player, version) {
      const row = rows.get(id);
      if (!row || row.version !== version) return false;
      rows.set(id, { state: JSON.stringify(player), version: version + 1 });
      return true;
    },
  };
}

function readBlob(storage: KeyValueStorage): SavedBlob {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return { session: null, rows: {} };
    const parsed = JSON.parse(raw) as Partial<SavedBlob>;
    if (!parsed || typeof parsed !== 'object' || !parsed.rows)
      return { session: null, rows: {} };
    return {
      session: typeof parsed.session === 'string' ? parsed.session : null,
      rows: parsed.rows,
    };
  } catch {
    return { session: null, rows: {} };
  }
}

function writeBlob(storage: KeyValueStorage, blob: SavedBlob) {
  storage.setItem(STORAGE_KEY, JSON.stringify(blob));
}

export function localStorageStore(storage: KeyValueStorage): PlayerStore {
  return {
    read(id) {
      return readBlob(storage).rows[id] ?? null;
    },
    create(id, player) {
      const blob = readBlob(storage);
      blob.rows[id] = { state: JSON.stringify(player), version: 0 };
      blob.session = id;
      writeBlob(storage, blob);
    },
    update(id, player, version) {
      const blob = readBlob(storage);
      const row = blob.rows[id];
      if (!row || row.version !== version) return false;
      blob.rows[id] = { state: JSON.stringify(player), version: version + 1 };
      writeBlob(storage, blob);
      return true;
    },
  };
}

type Caller = { sessionId?: string | null; inPage?: boolean };

const playerId = (req: Request, caller?: Caller) =>
  caller?.sessionId || token(req);

export async function handleGame(
  req: Request,
  store: PlayerStore,
  now = Date.now(),
  caller: Caller = {},
) {
  const id = playerId(req, caller);
  if (req.method === 'GET') {
    const row = id ? await store.read(id) : null;
    if (!row || !id) return json(snapshot(null, now));
    const original = JSON.parse(row.state) as Player;
    const p = syncMarket(
      settle(normalizePlayer(original), tickAt(original.started, now), (t) =>
        playerMarket(original).getLatestPrice(t),
      ),
      tickAt(original.started, now),
    );
    if (
      JSON.stringify(p) !== JSON.stringify(original) &&
      !(await store.update(id, p, row.version))
    )
      return json({ error: 'Account updating. Retry shortly.' }, 409);
    return json(snapshot(p, now));
  }
  // Page scripts cannot set Origin. An in-page call is this page, not another site.
  if (
    !caller.inPage &&
    req.headers.get('origin') !== new URL(req.url).origin
  )
    return json({ error: 'Request origin is not allowed.' }, 403);
  if (Number(req.headers.get('content-length') || 0) > 16000)
    return json({ error: 'Request too large.' }, 413);
  let payload: unknown = null;
  try {
    const raw = await req.text();
    if (raw.length > 16000)
      return json({ error: 'Request too large.' }, 413);
    payload = raw ? JSON.parse(raw) : null;
  } catch {
    payload = null;
  }
  const parsed = schema.safeParse(payload);
  if (!parsed.success)
    return json(
      { error: 'Check your username or order size and try again.' },
      400,
    );
  const input = parsed.data;
  const row = id ? await store.read(id) : null;
  if (input.action === 'create') {
    if (row && id) return json(snapshot(JSON.parse(row.state) as Player, now));
    const key = crypto.randomUUID() + crypto.randomUUID();
    const p = syncMarket(
      initialPlayer(input.username, input.experience, now),
      720,
    );
    await store.create(key, p);
    return json(snapshot(p, now), 200, {
      'Set-Cookie': `alpha_session=${key}; Path=/; HttpOnly; SameSite=Strict; Max-Age=31536000${new URL(req.url).protocol === 'https:' ? '; Secure' : ''}`,
    });
  }
  if (!row || !id)
    return json({ error: 'Create your player to start trading.' }, 401);
  let p = normalizePlayer(JSON.parse(row.state) as Player);
  const settled = syncMarket(
    settle(p, tickAt(p.started, now), (t) =>
      playerMarket(p).getLatestPrice(t),
    ),
    tickAt(p.started, now),
  );
  if (JSON.stringify(settled) !== JSON.stringify(p)) {
    if (!(await store.update(id, settled, row.version)))
      return json({ error: 'Account changed. Try again.' }, 409);
    row.version++;
    p = settled;
  }
  if (
    p.position &&
    needsSettlement(p.position) &&
    (p.position.checkedTick ?? 0) < tickAt(p.started, now)
  )
    return json(
      { error: 'Catching up the market. Try again in a moment.' },
      409,
    );
  if (p.processed.includes(input.id)) return json(snapshot(p, now));
  if (input.action !== 'drawings' && now - p.lastAction < 700)
    return json({ error: 'Order settling. Try again in a moment.' }, 429);
  try {
    const tick = tickAt(p.started, now);
    const price = playerMarket(p).getLatestPrice(tick);
    let next =
      input.action === 'protection'
        ? updateProtection(p, price, tick, input.stopLoss, input.takeProfit)
        : input.action === 'drawings'
          ? { ...p, drawings: input.drawings }
          : input.action === 'lesson'
            ? completeLesson(p, input.lesson, input.answer)
            : input.action === 'buy'
              ? buy(
                  p,
                  input.riskPercent !== undefined
                    ? riskQuantity(
                        p.cash,
                        price,
                        input.side || 'long',
                        input.leverage || 1,
                        input.stopLoss || 0,
                        input.riskPercent,
                      )
                    : input.walletPercent === undefined
                      ? input.quantity
                      : walletQuantity(
                          p.cash,
                          price,
                          input.side || 'long',
                          input.leverage || 1,
                          input.walletPercent,
                        ),
                  price,
                  tick,
                  input.id,
                  input.side,
                  input.leverage,
                  input.plan,
                  input.stopLoss,
                  input.takeProfit,
                )
              : close(p, price, tick);
    next = syncMarket(next, tick);
    next.processed = [...p.processed.slice(-63), input.id];
    next.lastAction = input.action === 'drawings' ? p.lastAction : now;
    if (!(await store.update(id, next, row.version)))
      return json(
        { error: 'Account changed in another tab. Refresh and try again.' },
        409,
      );
    return json(snapshot(next, now));
  } catch (e) {
    return json(
      { error: e instanceof Error ? e.message : 'Order failed.' },
      400,
    );
  }
}

let memoryFallback: SavedBlob | null = null;

function browserStorage(): KeyValueStorage {
  try {
    const probe = `${STORAGE_KEY}.probe`;
    localStorage.setItem(probe, '1');
    localStorage.removeItem(probe);
    return localStorage;
  } catch {
    memoryFallback ??= { session: null, rows: {} };
    return {
      getItem() {
        return JSON.stringify(memoryFallback);
      },
      setItem(_key, value) {
        memoryFallback = JSON.parse(value) as SavedBlob;
      },
    };
  }
}

export async function gameRequest(
  _input: RequestInfo | URL,
  init?: RequestInit,
) {
  const method = (init?.method ?? 'GET').toUpperCase();
  const origin = window.location.origin;
  const storage = browserStorage();
  const saved = readBlob(storage);
  const headers = new Headers(init?.headers);
  const req = new Request(new URL('/api/game', origin), {
    method,
    headers,
    body: method === 'GET' ? undefined : init?.body,
  });
  const res = await handleGame(
    req,
    localStorageStore(storage),
    Date.now(),
    { sessionId: saved.session, inPage: true },
  );
  rememberSession(storage, res);
  return res;
}

export function rememberSession(storage: KeyValueStorage, response: Response) {
  const session = response.headers
    .get('set-cookie')
    ?.match(/alpha_session=([a-f0-9-]{72})/)?.[1];
  if (!session) return;
  const blob = readBlob(storage);
  blob.session = session;
  writeBlob(storage, blob);
}

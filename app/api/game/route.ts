import { walletQuantity, riskQuantity } from '../../../domain/sizing';
import {
  playerMarket,
  syncMarket,
  scenarioName,
} from '../../../domain/scenarios';
import { levelOf } from '../../../domain/career';
import { normalizePlayer } from '../../../domain/career';
import { z } from 'zod';
import { market, tickAt } from '../../../domain/market';
import {
  initialPlayer,
  needsSettlement,
  updateProtection,
  settle,
  account,
  buy,
  close,
  type Player,
} from '../../../domain/trading';
import { readPlayer, createPlayer, updatePlayer } from '../../../db/store';
import { completeLesson } from '../../../domain/progression';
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
function snapshot(p: Player | null) {
  if (p) p = normalizePlayer(p);
  const wall = p ? tickAt(p.started) : 720;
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
export async function GET(req: Request) {
  const id = token(req);
  const row = id ? await readPlayer(id) : null;
  if (!row || !id) return json(snapshot(null));
  const original = JSON.parse(row.state) as Player;
  const p = syncMarket(
    settle(normalizePlayer(original), tickAt(original.started), (t) =>
      playerMarket(original).getLatestPrice(t),
    ),
    tickAt(original.started),
  );
  if (
    JSON.stringify(p) !== JSON.stringify(original) &&
    !(await updatePlayer(id, p, row.version))
  )
    return json({ error: 'Account updating. Retry shortly.' }, 409);
  return json(snapshot(p));
}
export async function POST(req: Request) {
  if (req.headers.get('origin') !== new URL(req.url).origin)
    return json({ error: 'Request origin is not allowed.' }, 403);
  if (Number(req.headers.get('content-length') || 0) > 16000)
    return json({ error: 'Request too large.' }, 413);
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success)
    return json(
      { error: 'Check your username or order size and try again.' },
      400,
    );
  const input = parsed.data,
    id = token(req),
    row = id ? await readPlayer(id) : null;
  if (input.action === 'create') {
    if (row) return json(snapshot(JSON.parse(row.state) as Player));
    const key = crypto.randomUUID() + crypto.randomUUID(),
      p = syncMarket(initialPlayer(input.username, input.experience), 720);
    await createPlayer(key, p);
    return json(snapshot(p), 200, {
      'Set-Cookie': `alpha_session=${key}; Path=/; HttpOnly; SameSite=Strict; Max-Age=31536000${new URL(req.url).protocol === 'https:' ? '; Secure' : ''}`,
    });
  }
  if (!row || !id)
    return json({ error: 'Create your player to start trading.' }, 401);
  let p = normalizePlayer(JSON.parse(row.state) as Player);
  const settled = syncMarket(
    settle(p, tickAt(p.started), (t) => playerMarket(p).getLatestPrice(t)),
    tickAt(p.started),
  );
  if (JSON.stringify(settled) !== JSON.stringify(p)) {
    if (!(await updatePlayer(id, settled, row.version)))
      return json({ error: 'Account changed. Try again.' }, 409);
    row.version++;
    p = settled;
  }
  if (
    p.position &&
    needsSettlement(p.position) &&
    (p.position.checkedTick ?? 0) < tickAt(p.started)
  )
    return json(
      { error: 'Catching up the market. Try again in a moment.' },
      409,
    );
  if (p.processed.includes(input.id)) return json(snapshot(p));
  if (input.action !== 'drawings' && Date.now() - p.lastAction < 700)
    return json({ error: 'Order settling. Try again in a moment.' }, 429);
  try {
    const tick = tickAt(p.started),
      price = playerMarket(p).getLatestPrice(tick);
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
    next.lastAction = input.action === 'drawings' ? p.lastAction : Date.now();
    if (!(await updatePlayer(id, next, row.version)))
      return json(
        { error: 'Account changed in another tab. Refresh and try again.' },
        409,
      );
    return json(snapshot(next));
  } catch (e) {
    return json(
      { error: e instanceof Error ? e.message : 'Order failed.' },
      400,
    );
  }
}

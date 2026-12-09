import { describe, expect, it } from 'vitest';
import {
  handleGame,
  localStorageStore,
  memoryStore,
  rememberSession,
  STORAGE_KEY,
  type KeyValueStorage,
  type PlayerStore,
} from './local-game';

const origin = 'http://localhost:3000';

function session(store: PlayerStore) {
  let cookie = '';
  let now = 1_700_000_000_000;
  return {
    advance(ms: number) {
      now += ms;
    },
    async call(body?: unknown, requestOrigin = origin) {
      const headers = new Headers({
        Origin: requestOrigin,
        'Content-Type': 'application/json',
      });
      if (cookie) headers.set('cookie', cookie);
      const res = await handleGame(
        new Request(origin + '/api/game', {
          method: body ? 'POST' : 'GET',
          headers,
          body: body ? JSON.stringify(body) : undefined,
        }),
        store,
        now,
      );
      const setCookie = res.headers.get('set-cookie');
      if (setCookie) cookie = setCookie.split(';')[0];
      const text = await res.text();
      let data: Record<string, never> = { error: text } as never;
      try {
        data = JSON.parse(text) as Record<string, never>;
      } catch {
        /* keep the raw error */
      }
      return { status: res.status, data };
    },
  };
}

function mapStorage(): KeyValueStorage & { raw: Map<string, string> } {
  const raw = new Map<string, string>();
  return {
    raw,
    getItem: (key) => raw.get(key) ?? null,
    setItem: (key, value) => {
      raw.set(key, value);
    },
  };
}

describe('local game api', () => {
  it('keeps onboarding, validation, idempotency and a single close', async () => {
    const api = session(memoryStore());
    const created = await api.call({
      action: 'create',
      username: 'IntegrationTester',
      experience: 'Beginner',
    });
    expect(created.status).toBe(200);
    expect(created.data.player.cash).toBe(1000000);
    expect(
      (
        await api.call({
          action: 'buy',
          quantity: 1000000,
          id: crypto.randomUUID(),
          price: 1,
        })
      ).status,
    ).toBe(400);
    expect(
      (
        await api.call(
          { action: 'buy', quantity: 1000000, id: crypto.randomUUID() },
          'https://attacker.example',
        )
      ).status,
    ).toBe(403);
    expect(
      (
        await api.call({
          action: 'buy',
          quantity: 100000000,
          id: crypto.randomUUID(),
        })
      ).status,
    ).toBe(400);
    const id = crypto.randomUUID();
    const opened = await api.call({ action: 'buy', quantity: 1000000, id });
    expect(opened.status).toBe(200);
    expect(opened.data.player.position).toBeTruthy();
    const duplicate = await api.call({
      action: 'buy',
      quantity: 1000000,
      id,
    });
    expect(duplicate.data.player.cash).toBe(opened.data.player.cash);
    expect((await api.call()).data.player.position.id).toBe(id);
    api.advance(1100);
    const results = await Promise.all([
      api.call({ action: 'close', id: crypto.randomUUID() }),
      api.call({ action: 'close', id: crypto.randomUUID() }),
    ]);
    expect(results.filter((r) => r.status === 200)).toHaveLength(1);
    const after = await api.call();
    expect(after.data.player.xp).toBe(0);
    expect(after.data.player.position).toBeNull();
    expect(after.data.player.trades).toHaveLength(1);
    expect(after.data.account.equity).toBe(after.data.player.cash);
  });

  it('keeps career locks, the 12-second clock and zero lesson XP', async () => {
    const api = session(memoryStore());
    let r = await api.call({
      action: 'create',
      username: 'PracticeTest',
      experience: 'Beginner',
    });
    expect(r.status).toBe(200);
    r = await api.call({
      action: 'buy',
      quantity: 1000000,
      side: 'short',
      id: crypto.randomUUID(),
    });
    expect(r.status).toBe(400);
    r = await api.call({
      action: 'buy',
      quantity: 1000000,
      leverage: 2,
      id: crypto.randomUUID(),
    });
    expect(r.status).toBe(400);
    r = await api.call({
      action: 'buy',
      quantity: 1000000,
      id: crypto.randomUUID(),
    });
    expect(r.status).toBe(200);
    api.advance(19000);
    const closeId = crypto.randomUUID();
    r = await api.call({ action: 'close', id: closeId });
    expect(r.status).toBe(200);
    expect(r.data.player.xp).toBe(50);
    expect(r.data.player.careerLevel).toBe(2);
    r = await api.call({ action: 'close', id: closeId });
    expect(r.data.player.xp).toBe(50);
    api.advance(800);
    r = await api.call({
      action: 'lesson',
      lesson: 'zones',
      answer: [100, 110],
      id: crypto.randomUUID(),
    });
    expect(r.status).toBe(200);
    expect(r.data.player.xp).toBe(50);
    expect(r.data.player.careerLevel).toBe(2);
    api.advance(800);
    r = await api.call({
      action: 'lesson',
      lesson: 'volume',
      answer: [6],
      id: crypto.randomUUID(),
    });
    expect(r.status).toBe(400);
    r = await api.call();
    expect(r.data.player.careerLevel).toBe(2);
    expect(r.data.player.completedLessons).toContain('zones');
  });

  it('sizes a full wallet on the server price and keeps the lesson market', async () => {
    const api = session(memoryStore());
    let r = await api.call({
      action: 'create',
      username: 'SliderTest',
      experience: 'Beginner',
    });
    expect(r.status).toBe(200);
    expect(r.data.scenario).toBe('Support & resistance range');
    r = await api.call({
      action: 'buy',
      quantity: 100000000,
      walletPercent: 100,
      id: crypto.randomUUID(),
    });
    expect(r.status).toBe(200);
    expect(r.data.player.cash).toBeGreaterThanOrEqual(0);
    expect(r.data.player.cash).toBeLessThan(10);
    expect(r.data.player.position.quantity).toBeLessThan(100000000);
    const saved = r.data.player.marketStages;
    r = await api.call();
    expect(r.data.player.marketStages).toEqual(saved);
    expect(r.data.candles.at(-1).close).toBe(r.data.price / 100);
  });

  it('persists drawings, rejects a bad zone and awards no XP', async () => {
    const api = session(memoryStore());
    let r = await api.call({
      action: 'create',
      username: 'DrawingTest',
      experience: 'Beginner',
    });
    expect(r.status).toBe(200);
    const drawings = ['horizontal', 'trend', 'zone'].map((kind) => ({
      id: crypto.randomUUID(),
      kind,
      a: { time: 1788832800, price: 64000 },
      ...(kind === 'horizontal'
        ? {}
        : { b: { time: 1788833100, price: 64100 } }),
    }));
    r = await api.call({
      action: 'drawings',
      drawings,
      id: crypto.randomUUID(),
    });
    expect(r.status).toBe(200);
    expect(r.data.player.xp).toBe(0);
    r = await api.call();
    expect(r.data.player.drawings).toEqual(drawings);
    r = await api.call({
      action: 'drawings',
      drawings: [{ ...drawings[0], kind: 'zone' }],
      id: crypto.randomUUID(),
    });
    expect(r.status).toBe(400);
    r = await api.call({
      action: 'drawings',
      drawings: Array.from({ length: 41 }, () => drawings[0]),
      id: crypto.randomUUID(),
    });
    expect(r.status).toBe(400);
    r = await api.call({
      action: 'drawings',
      drawings: [],
      id: crypto.randomUUID(),
    });
    expect(r.status).toBe(200);
    expect(r.data.player.drawings).toEqual([]);
  });

  it('sizes risk, saves protection and settles a stop or target on the clock', async () => {
    const api = session(memoryStore());
    let r = await api.call({
      action: 'create',
      username: 'StopIntegration',
      experience: 'Beginner',
    });
    expect(r.status).toBe(200);
    const startCash = r.data.player.cash as number;
    const stop = Math.floor((r.data.price as number) * 0.98);
    r = await api.call({
      action: 'buy',
      quantity: 1000000,
      riskPercent: 1,
      stopLoss: stop,
      id: crypto.randomUUID(),
    });
    expect(r.status).toBe(200);
    const pos = r.data.player.position;
    expect(pos.stopLoss).toBe(stop);
    expect(pos.quantity).toBeGreaterThan(1000000);
    api.advance(800);
    r = await api.call({ action: 'protection', id: crypto.randomUUID() });
    expect(r.status).toBe(200);
    expect(r.data.player.position.stopLoss).toBeUndefined();
    api.advance(800);
    r = await api.call();
    r = await api.call({
      action: 'protection',
      takeProfit: (r.data.price as number) + 1,
      stopLoss: (r.data.price as number) - 1,
      id: crypto.randomUUID(),
    });
    if (r.status === 400) {
      api.advance(800);
      r = await api.call();
      r = await api.call({
        action: 'protection',
        takeProfit: (r.data.price as number) + 3000,
        stopLoss: (r.data.price as number) - 3000,
        id: crypto.randomUUID(),
      });
    }
    expect(r.status).toBe(200);
    for (let i = 0; i < 25 && r.data.player.position; i++) {
      api.advance(1000);
      r = await api.call();
    }
    expect(r.data.player.position).toBeNull();
    expect(['stop_loss', 'take_profit']).toContain(
      r.data.player.trades[0].exitReason,
    );
    expect(r.data.player.cash).toBe(startCash + r.data.player.trades[0].pnl);
    const count = r.data.player.trades.length;
    r = await api.call();
    expect(r.data.player.trades).toHaveLength(count);
    api.advance(800);
    r = await api.call({
      action: 'buy',
      quantity: 1000000,
      riskPercent: 1,
      id: crypto.randomUUID(),
    });
    expect(r.status).toBe(400);
  });

  it('keeps an in-page player without Origin or Cookie headers', async () => {
    const storage = mapStorage();
    const now = 1_700_000_000_000;
    const created = await handleGame(
      new Request(origin + '/api/game', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          action: 'create',
          username: 'InPage',
          experience: 'Beginner',
        }),
      }),
      localStorageStore(storage),
      now,
      { inPage: true },
    );
    expect(created.status).toBe(200);
    const saved = JSON.parse(storage.raw.get(STORAGE_KEY) || '') as {
      session: string;
    };
    expect(saved.session).toMatch(/^[a-f0-9-]{72}$/);
    const again = await handleGame(
      new Request(origin + '/api/game'),
      localStorageStore(storage),
      now,
      { inPage: true, sessionId: saved.session },
    );
    const data = (await again.json()) as { player: { username: string } };
    expect(data.player.username).toBe('InPage');
    const blocked = await handleGame(
      new Request(origin + '/api/game', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          action: 'create',
          username: 'Nope',
          experience: 'Beginner',
        }),
      }),
      memoryStore(),
      now,
    );
    expect(blocked.status).toBe(403);
  });

  it('reloads the same player from browser storage', async () => {
    const storage = mapStorage();
    const now = 1_700_000_000_000;
    const created = await handleGame(
      new Request(origin + '/api/game', {
        method: 'POST',
        headers: { origin, 'content-type': 'application/json' },
        body: JSON.stringify({
          action: 'create',
          username: 'ReloadTest',
          experience: 'Never traded',
        }),
      }),
      localStorageStore(storage),
      now,
    );
    expect(created.status).toBe(200);
    rememberSession(storage, created);
    const saved = JSON.parse(storage.raw.get(STORAGE_KEY) || '') as {
      session: string;
    };
    const again = await handleGame(
      new Request(origin + '/api/game', {
        headers: { cookie: `alpha_session=${saved.session}` },
      }),
      localStorageStore(storage),
      now,
    );
    const data = (await again.json()) as { player: { username: string } };
    expect(data.player.username).toBe('ReloadTest');
  });
});

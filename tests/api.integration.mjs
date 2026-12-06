import assert from 'node:assert/strict';
const base = 'http://localhost:3000';
let cookie = '';
async function call(body, origin = base) {
  const response = await fetch(base + '/api/game', {
    method: body ? 'POST' : 'GET',
    headers: {
      'Content-Type': 'application/json',
      Origin: origin,
      Cookie: cookie,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (response.headers.get('set-cookie'))
    cookie = response.headers.get('set-cookie').split(';')[0];
  return {
    status: response.status,
    data: await response.text().then((t) => {
      try {
        return JSON.parse(t);
      } catch {
        return { error: t };
      }
    }),
  };
}
const created = await call({
  action: 'create',
  username: 'IntegrationTester',
  experience: 'Beginner',
});
assert.equal(created.status, 200);
assert.equal(created.data.player.cash, 1000000);
assert.equal(
  (
    await call({
      action: 'buy',
      quantity: 1000000,
      id: crypto.randomUUID(),
      price: 1,
    })
  ).status,
  400,
);
assert.equal(
  (
    await call(
      { action: 'buy', quantity: 1000000, id: crypto.randomUUID() },
      'https://attacker.example',
    )
  ).status,
  403,
);
assert.equal(
  (await call({ action: 'buy', quantity: 100000000, id: crypto.randomUUID() }))
    .status,
  400,
);
const id = crypto.randomUUID();
const opened = await call({ action: 'buy', quantity: 1000000, id });
assert.equal(opened.status, 200);
assert.ok(opened.data.player.position);
const duplicate = await call({ action: 'buy', quantity: 1000000, id });
assert.equal(duplicate.data.player.cash, opened.data.player.cash);
assert.equal((await call()).data.player.position.id, id);
await new Promise((r) => setTimeout(r, 1100));
const results = await Promise.all([
  call({ action: 'close', id: crypto.randomUUID() }),
  call({ action: 'close', id: crypto.randomUUID() }),
]);
assert.equal(results.filter((r) => r.status === 200).length, 1);
const after = await call();
assert.equal(after.data.player.xp, 0);
assert.equal(after.data.player.position, null);
assert.equal(after.data.player.trades.length, 1);
assert.equal(after.data.account.equity, after.data.player.cash);
console.log(
  'PASS: onboarding, persistent state, strict validation, forged-price rejection, same-origin guard, insufficient funds, buy, idempotency, concurrent close, single XP reward.',
);

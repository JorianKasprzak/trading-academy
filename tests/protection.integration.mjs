import assert from 'node:assert/strict';
const origin = 'http://localhost:3000';
let cookie = '';
async function call(body) {
  const r = await fetch(origin + '/api/game', {
    method: body ? 'POST' : 'GET',
    headers: {
      Origin: origin,
      Cookie: cookie,
      'Content-Type': 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (r.headers.get('set-cookie'))
    cookie = r.headers.get('set-cookie').split(';')[0];
  return { status: r.status, data: await r.json() };
}
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
let r = await call({
  action: 'create',
  username: 'StopIntegration',
  experience: 'Beginner',
});
assert.equal(r.status, 200);
const startCash = r.data.player.cash,
  stop = Math.floor(r.data.price * 0.98);
r = await call({
  action: 'buy',
  quantity: 1000000,
  riskPercent: 1,
  stopLoss: stop,
  id: crypto.randomUUID(),
});
assert.equal(r.status, 200, JSON.stringify(r));
const pos = r.data.player.position;
assert.equal(pos.stopLoss, stop);
assert.ok(pos.quantity > 1000000);
await pause(800);
r = await call({ action: 'protection', id: crypto.randomUUID() });
assert.equal(r.status, 200);
assert.equal(r.data.player.position.stopLoss, undefined);
await pause(800);
r = await call();
const target = r.data.price + 1,
  exitId = crypto.randomUUID();
r = await call({
  action: 'protection',
  takeProfit: target,
  stopLoss: r.data.price - 1,
  id: exitId,
});
if (r.status === 400) {
  await pause(800);
  r = await call();
  r = await call({
    action: 'protection',
    takeProfit: r.data.price + 3000,
    stopLoss: r.data.price - 3000,
    id: crypto.randomUUID(),
  });
}
assert.equal(r.status, 200, JSON.stringify(r));
for (let i = 0; i < 25 && r.data.player.position; i++) {
  await pause(1000);
  r = await call();
}
assert.equal(r.data.player.position, null, 'protective exit must execute');
assert.ok(
  ['stop_loss', 'take_profit'].includes(r.data.player.trades[0].exitReason),
);
assert.equal(r.data.player.cash, startCash + r.data.player.trades[0].pnl);
const count = r.data.player.trades.length;
r = await call();
assert.equal(r.data.player.trades.length, count);
await pause(800);
r = await call({
  action: 'buy',
  quantity: 1000000,
  riskPercent: 1,
  id: crypto.randomUUID(),
});
assert.equal(r.status, 400);
console.log(
  'PASS: server risk sizing, add/remove protection, automatic price-crossing exit, persistent reason, accounting, duplicate prevention, missing-stop rejection.',
);

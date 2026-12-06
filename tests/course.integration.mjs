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
  username: 'PracticeTest',
  experience: 'Beginner',
});
assert.equal(r.status, 200);
r = await call({
  action: 'buy',
  quantity: 1000000,
  side: 'short',
  id: crypto.randomUUID(),
});
assert.equal(r.status, 400);
r = await call({
  action: 'buy',
  quantity: 1000000,
  leverage: 2,
  id: crypto.randomUUID(),
});
assert.equal(r.status, 400);
r = await call({ action: 'buy', quantity: 1000000, id: crypto.randomUUID() });
assert.equal(r.status, 200);
await pause(19000);
const closeId = crypto.randomUUID();
r = await call({ action: 'close', id: closeId });
assert.equal(r.status, 200);
assert.equal(r.data.player.xp, 50);
assert.equal(r.data.player.careerLevel, 2);
r = await call({ action: 'close', id: closeId });
assert.equal(r.data.player.xp, 50);
await pause(800);
r = await call({
  action: 'lesson',
  lesson: 'zones',
  answer: [100, 110],
  id: crypto.randomUUID(),
});
assert.equal(r.status, 200);
assert.equal(r.data.player.xp, 50);
assert.equal(r.data.player.careerLevel, 2);
await pause(800);
r = await call({
  action: 'lesson',
  lesson: 'volume',
  answer: [6],
  id: crypto.randomUUID(),
});
assert.equal(r.status, 400);
r = await call();
assert.equal(r.data.player.careerLevel, 2);
assert.ok(r.data.player.completedLessons.includes('zones'));
console.log(
  'PASS: spot locks, leverage locks, real-time practice XP, idempotency, lesson has zero XP, next lesson locked, persistence.',
);

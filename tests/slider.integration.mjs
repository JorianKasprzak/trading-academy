import assert from 'node:assert/strict';
const origin='http://localhost:3000';let cookie='';
async function call(body){const r=await fetch(origin+'/api/game',{method:body?'POST':'GET',headers:{Origin:origin,Cookie:cookie,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});cookie=r.headers.get('set-cookie')?.split(';')[0]||cookie;return {status:r.status,data:await r.json()};}
let r=await call({action:'create',username:'SliderTest',experience:'Beginner'});assert.equal(r.status,200);assert.equal(r.data.scenario,'Support & resistance range');
r=await call({action:'buy',quantity:100000000,walletPercent:100,id:crypto.randomUUID()});assert.equal(r.status,200);assert.ok(r.data.player.cash>=0);assert.ok(r.data.player.cash<10);assert.ok(r.data.player.position.quantity<100000000);
const saved=r.data.player.marketStages;r=await call();assert.deepEqual(r.data.player.marketStages,saved);assert.ok(r.data.candles.at(-1).close===r.data.price/100);
console.log('PASS: server 100% sizing with fees, initial lesson market, persistent stage, matching chart/price.');

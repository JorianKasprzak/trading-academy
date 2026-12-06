import assert from 'node:assert/strict';
const origin='http://localhost:3000';let cookie='';async function call(body){const r=await fetch(origin+'/api/game',{method:body?'POST':'GET',headers:{Origin:origin,Cookie:cookie,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});cookie=r.headers.get('set-cookie')?.split(';')[0]||cookie;return {status:r.status,data:await r.json()};}
let r=await call({action:'create',username:'DrawingTest',experience:'Beginner'});assert.equal(r.status,200);
const drawings=['horizontal','trend','zone'].map(kind=>({id:crypto.randomUUID(),kind,a:{time:1788832800,price:64000},...(kind==='horizontal'?{}:{b:{time:1788833100,price:64100}})}));
r=await call({action:'drawings',drawings,id:crypto.randomUUID()});assert.equal(r.status,200);assert.equal(r.data.player.xp,0);r=await call();assert.deepEqual(r.data.player.drawings,drawings);
r=await call({action:'drawings',drawings:[{...drawings[0],kind:'zone'}],id:crypto.randomUUID()});assert.equal(r.status,400);
r=await call({action:'drawings',drawings:Array.from({length:41},()=>drawings[0]),id:crypto.randomUUID()});assert.equal(r.status,400);
r=await call({action:'drawings',drawings:[],id:crypto.randomUUID()});assert.equal(r.status,200);assert.deepEqual(r.data.player.drawings,[]);
console.log('PASS: drawings persist, clear, validate endpoints/limit and award no XP.');

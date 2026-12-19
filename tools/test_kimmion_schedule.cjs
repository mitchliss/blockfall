// Run with node tools/test_kimmion_schedule.cjs (also useful with TZ=America/Chicago).
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const html=fs.readFileSync(path.join(__dirname,'../kimmion.html'),'utf8');
const bank=JSON.parse(html.match(/window\.KIMMION_BANK=(.*?);\s*\/\*BANK-END\*\//s)[1])
  .map(([text,tiers,tag])=>({text,tiers,tag}));
const code=html.slice(html.indexOf('const EPOCH='),html.indexOf('/* ================= saved things'));
let now=new Date(2027,0,5,12).getTime();
class TestDate extends Date {
  constructor(...args){super(...(args.length?args:[now]));}
  static now(){return now;}
}
const data=new Map();
const store={get:(k,d)=>data.has(k)?data.get(k):d,set:(k,v)=>data.set(k,v)};
const ctx=vm.createContext({BANK:bank,Date:TestDate,store,LOG:[],Math});
vm.runInContext(code,ctx);
const run=s=>vm.runInContext(s,ctx);
assert.equal(new Set(bank.map(b=>b.text)).size,bank.length,'prompt text must be unique');
assert.ok(bank.length>=223);
const all=new Map();
for(let di=0;di<3653;di++){
  const month=run('dayKey(dateOf('+di+')).slice(0,7)');
  const prompts=Array.from(run('dailyPrompts('+di+')'));
  assert.equal(prompts.length,7,month+' has seven prompts');
  if(di>=2){
    const reserve=Array.from(run('monthlyPlan(dateOf('+di+')).free')).map(i=>bank[i].text);
    for(const p of prompts)assert.ok(!reserve.includes(p),'daily/free overlap: '+p);
    assert.equal(new Set(reserve).size,84,'seven free prompts per theme');
  }
  const seen=all.get(month)||new Set();
  for(const p of prompts){assert.ok(!seen.has(p),'repeat in '+month+': '+p);seen.add(p);}
  all.set(month,seen);
}
// Compare pre-cutover days with the original v7.15 algorithm.
for(let di=0;di<2;di++){
  const expected=run(`(()=>{const out=[];for(let p=${di}*7;out.length<7;p++){
    const i=legacyPerm(Math.floor(p/169))[p%169];if(!out.includes(i))out.push(i);
  }return out.map(i=>BANK[i].text)})()`);
  assert.deepEqual(Array.from(run('dailyPrompts('+di+')')),Array.from(expected));
}
const seen=new Set();
for(let i=0;i<50;i++){
  const prompts=run("freePrompts('jewish')");
  if(!prompts)break;
  for(const p of prompts){assert.ok(!seen.has(p),'free repeat: '+p);seen.add(p);}
}
assert.ok(seen.size>=7);
assert.equal(run("freePrompts('jewish')"),null,'exhaustion is explicit');
now=new Date(2027,1,5,12).getTime();
assert.ok(run("freePrompts('jewish')"),'free pool resets next month');
console.log('Monthly schedule, legacy days, free exhaustion and rollover passed.');
// Reproduce launch-week free play colliding with Dive #2.
data.clear();now=new Date(2026,11,18,12).getTime();
const original=Array.from(run('dailyPrompts(1)'));
const shoes='Name a type of footwear';
assert.ok(original.includes(shoes));
data.set('kmn.seen',[shoes]);
const adjusted=Array.from(run('freshDaily(1)'));
assert.equal(new Set(adjusted).size,7);
assert.ok(!adjusted.includes(shoes));
assert.equal(adjusted.filter(p=>original.includes(p)).length,6);
for(let day=2;day<15;day++){
 const future=Array.from(run('dailyPrompts('+day+')'));
 assert.ok(!future.some(t=>adjusted.includes(t)));
}
data.clear();
run('rememberPrompt("Name a type of footwear")');
assert.ok(!run('freshDaily(1)').includes(shoes));
now=new Date(2027,0,1,12).getTime();
assert.equal(run('playedThisMonth().size'),0);
console.log('History across upgrades and abandoned dives passed.');
// More collisions than the six spare prompts in a 31-day month.
data.clear();
const firstDay=Array.from(run('dailyPrompts(dayIndex())'));
data.set('kmn.freeMonth',{month:'2027-01',prompts:firstDay});
const replacement=Array.from(run('freshDaily(dayIndex())'));
assert.equal(new Set(replacement).size,7);
assert.ok(replacement.every(t=>!firstDay.includes(t)));
data.set('kmn.freeMonth',{month:'2027-01',prompts:bank.map(p=>p.text)});
assert.equal(run('freshDaily(dayIndex())'),null);
assert.equal(run('freePrompts()'),null);
// Actual daily deals, with saved history and an archive visit before each month.
for(let month=0;month<24;month++){
  data.clear();
  const used=new Set();
  for(let d=1;d<=new Date(2027,month+1,0).getDate();d++){
    now=new Date(2027,month,d,12).getTime();
    if(d===1){
      const archive=run('dailyPrompts(dayIndex()+1)[0]');
      ctx.visit=archive;run('rememberPrompt(visit)');used.add(archive);
    }
    const list=run('freshDaily(dayIndex())');
    assert.equal(list.length,7);
    for(const t of list){
      ctx.visit=t;const key=run('questionKey(visit)');
      assert.ok(!used.has(key),t);used.add(key);run('rememberPrompt(visit)');
    }
  }
}
console.log('Actual daily deals, duplicate topics and exhausted reserves passed.');
// A stale tab resumes after another dive has used one of its pending questions.
data.clear();
const list=Array.from(run('dailyPrompts(dayIndex())'));
ctx.game={mode:'daily',list:list.slice(),res:[{p:list[0],t:2}]};
data.set('kmn.daily',ctx.game);
data.set('kmn.log',[{day:'2026-12-18',playedOn:run('dayKey()'),res:[{p:list[0]},{p:list[1]}]}]);
assert.deepEqual(Array.from(run('refreshPending(game)')),[1]);
assert.equal(ctx.game.list[0],list[0]);
assert.ok(!list.includes(ctx.game.list[1]));
assert.equal(new Set(ctx.game.list).size,7);
assert.deepEqual(Array.from(run('refreshPending(game)')),[]);
assert.ok(!ctx.game.list.includes(run('replacementFor(game)')));
ctx.game.mode='archive';ctx.game.list=list;
assert.deepEqual(Array.from(run('refreshPending(game)')),[]);
console.log('Saved progress, updated history and archive replay passed.');

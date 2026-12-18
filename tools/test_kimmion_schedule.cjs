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

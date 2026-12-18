const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(__dirname+'/../kimmion.html','utf8');
const bank=JSON.parse(html.match(/window\.KIMMION_BANK=(.*?);\s*\/\*BANK-END\*\//s)[1])
  .map(([text,tiers,tag])=>({text,tiers,tag}));
const ctx=vm.createContext({BANK:bank,CFG:{online:true},navigator:{onLine:true}});
vm.runInContext(html.slice(html.indexOf('function norm(s)'),html.indexOf('/* ================= days')),ctx);
const find=s=>bank.find(p=>p.text.includes(s));
for(const [prompt,answer,cases] of [
 ['Chicago-area deli',"Max & Benny's",['Max and Benny','Max & Bennys','max n benny','maks and bennee','Max and Bennie’s']],
 ['footwear','Keds',['keds','kedds','KEDDS']],
 ['footwear','APL',['apl','APLs','a.p.l.','Athletic Propulsion Labs']],
 ['Chicago-area deli','Upper Crust Bagels',['upper crust','upper krust']],
 ['Yiddish word','schlep',['shlep','schlep']],
 ['Chicago suburb','deerfield',['Deerfield','deerfeeld']]
]){
 const p=find(prompt);
 assert.ok(p.tiers.join(';').split(';').length>=100);
 for(const v of cases)assert.equal(ctx.match(v,p)?.a,answer,v);
}
assert.equal(ctx.match('apple',find('footwear'))?.a==='APL',false);
assert.equal(ctx.match('Max and Benny',find('footwear')),null);
assert.equal(ctx.match('test',{tiers:['tent;best']}),null);
assert.equal(ctx.match('phonebook',{tiers:['fonebuk']})?.near,true);
for(const p of bank){
 ctx.chart(p);
 for(const f of p.forms)assert.equal(ctx.match(f.k,p)?.a,f.v.a,f.k);
}
(async()=>{
 const p=find('type of cheese');let calls=0;
 ctx.getJSON=async url=>{calls++;assert.match(url,/srlimit=150/);return {query:{search:Array.from({length:150},(_,i)=>({title:'Example '+i}))}}};
 await ctx.warmAnswers(p);await ctx.warmAnswers(p);
 assert.equal(calls,1);assert.equal(vm.runInContext("leads.get(BANK[2]).size",ctx),150);
 assert.equal(ctx.match('Example 99',p),null);
 ctx.CFG.online=false;await ctx.warmAnswers(find('fruit'));assert.equal(calls,1);
 console.log('Offline matching, aliases, phonetics, ambiguity, prefetch and privacy passed.');
})();

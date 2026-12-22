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
assert.equal(ctx.match('phonebook',{tiers:['fonebuk']}),null);
for(const p of bank){
 ctx.chart(p);
 for(const f of p.forms)assert.equal(ctx.match(f.k,p)?.a,f.v.a,f.k);
}
for(const [part,guesses] of [
 ['famous author',['Blume','Judy Blume','Patterson','Wiesel']],
 ["that's purple",['purple grapes','eggplant']],
 ['in a garage',['Porsche','a red Porsche 911','my Porsche','Porsche 911 turbo']],
 ['historical document',['the Bible','Holy Bible','Torah','Torah scroll','Tanakh','Sefer Torah']],
 ["find in a kitchen",['spork','a plastic spork','a silver fork','matzah ball soup']],
 ['farm animal',['baby goat','cow']],
 ['animal found in Africa',['African lion','giraffe']],
 ['musical instrument',['violin','oboe']],
 ['in a refrigerator',['lox','hummus']],
 ['in a bakery',['babka','challah']],
 ["grandmother's kitchen",['spork','kugel']],
 ['food served at a Jewish celebration',['kugel','brisket']]
]){
 const p=find(part);
 assert.ok(p.answerCount>=200,p.text+' '+p.answerCount);
 for(const guess of guesses)assert.ok(ctx.match(guess,p)?.exact,p.text+': '+guess);
}
assert.equal(ctx.match('a red Porsche and a giraffe',find('in a garage')),null);
assert.equal(ctx.match('Torah',find('in a garage')),null);
assert.equal(ctx.match('Porsche',find('historical document')),null);
(async()=>{
 const p=ctx.shortChart={text:'Name a type of cheese',tag:'food',tiers:['cheddar','','','','','']};let calls=0; // only short charts look online
 ctx.getJSON=async url=>{calls++;assert.match(url,/srlimit=200/);return {query:{search:Array.from({length:200},(_,i)=>({title:'Example '+i}))}}};
 await ctx.warmAnswers(p);await ctx.warmAnswers(p);
 assert.equal(calls,1);assert.equal(vm.runInContext("leads.get(shortChart).size",ctx),200);
 assert.equal(ctx.match('Example 99',p),null);
 ctx.getJSON=async()=>({query:{pages:{1:{ns:0,title:'Oboe',extract:'The oboe is a woodwind instrument.',categories:[{title:'Category:Woodwind instruments'}]}}}});
 assert.equal((await ctx.onlineCheck('oboe',strings)).ok,false);
 assert.equal((await ctx.onlineCheck('oboe',find('woodwind instrument'))).ok,true);
 assert.equal((await ctx.onlineCheck('oboe',find('word that means happy'))).ok,false);
 for(const [topic,title,category] of [
  ['animal found in Africa','Boomslang','Snakes of Africa'],
  ['find in a kitchen','Mezzaluna','Kitchen utensils'],
  ['in a garage','Torque wrench','Hand tools']
 ]){
  ctx.getJSON=async url=>{
    assert.ok(decodeURIComponent(url).includes('Category:'+category));
    return {query:{pages:{1:{ns:0,title,categories:[{title:'Category:'+category}]}}}};
  };
  assert.equal((await ctx.onlineCheck(title,find(topic))).ok,true,topic);
  assert.equal((await ctx.onlineCheck('unrelated',find(topic))).ok,false);
 }
 ctx.CFG.online=false;await ctx.warmAnswers(find('fruit'));assert.equal(calls,1);
 console.log('Offline matching, aliases, phonetics, ambiguity, prefetch and privacy passed.');
})();
const strings=find('string instrument');
assert.ok(strings.answerCount>=100);
for(const wrong of ['oboe','oboes','bassoon','flute','clarinet','trumpet','a guitar with oboe','random garbage']){
  assert.equal(ctx.match(wrong,strings),null,wrong);
}
assert.equal(ctx.match('oboe',find('woodwind instrument')).a,'oboe');
assert.equal(ctx.match('violn',strings).a,'violin');
assert.equal(ctx.match('violn',strings).near,true);
assert.equal(ctx.match('violin',strings).t,0);
// Spelling help covers the whole chart, not only the first 100 answers.
assert.ok(ctx.match('mangostene',{text:'x',tiers:[Array.from({length:100},(_,i)=>'choice'+i).concat('mangosteen').join(';')]})?.a==='mangosteen');
assert.doesNotMatch(html,/It counts|honorOrRetry|G\.honor/);
for(const [topic,guess] of [['type of cheese','cheddar cheese'],['kind of cookie','chocolate chip cookie'],['type of whale','humpback'],['synagogue service','Torah scroll'],['associated with Hanukkah','Chanukah candles'],['food served at a Passover seder','matzah']]){
 assert.ok(ctx.match(guess,find(topic))?.exact,guess);
}

// Audit every declared relationship, including terms added in future bank edits.
const links=vm.runInContext('RELATED',ctx);
const byName=new Map(bank.map(p=>[p.text.replace(/^Name /,''),p]));
let inherited=0,expanded=0;
for(const [parent,children] of Object.entries(links)){
 const p=byName.get(parent);
 assert.ok(p,parent);
 const extra=new Set();
 for(const key of children){
   const child=byName.get(key);
   assert.ok(child,key);
   for(const {k} of child.forms){
     if(k.length<3)continue;
     const result=ctx.match(k,p);
     assert.ok(result?.exact,parent+' should recognize '+k+' from '+key);
     if(result.how==='related')extra.add(k);
   }
 }
 if(extra.size)expanded++;
 inherited+=extra.size;
}
console.log(expanded+' charts gain '+inherited+' exact related forms (including aliases).');
for(const [key,guesses] of [
 ['find in a kitchen',['an egg beater','eggbeaters','egg-beaters','eggbeater']],
 ['animal found in Africa',['snake','snakes','African snake','black mamba']],
 ['a breakfast food',['Cheerios','Frosted Flakes']],
 ['a part of the human body',['femur','clavicle']],
 ['a word with a double letter',['mozzarella']],
 ['a word that starts with B',['broccoli']]
]){
 for(const q of guesses)assert.ok(ctx.match(q,find(key))?.exact,key+' / '+q);
}
for(const [key,q] of [['a breakfast cereal','waffles'],['a word that starts with B','mozzarella'],['animal found in Africa','egg beater'],['a string instrument','oboe'],['a string instrument','electric oboe'],['a breakfast food','Cheerios and cement']]){
 assert.equal(ctx.match(q,find(key)),null,q);
}

// December 21 and the offline supplement. Keep category boundaries even for
// dictionary terms, and never turn a dictionary entry into a fuzzy suggestion.
for(const [topic,values] of [
 ['sculpture material',['paper mache','papier-mâché','paper-mâché','papier mache','papiermache','Play-Doh','chicken wire','aluminum foil','ice','snow','cardboard','wire','acrylic','acetate rayon']],
 ['Chicago food',['Chicago hot dog','Italian beef sandwich','pizza']],
 ['associated with Sukkot',['etrog','sukkah','four species','eating outside']],
 ['in the cat family',['housecat','panther','Maine coon','bay lynx']],
 ['Disney animated movie',['Ratatouille','Toy Story 3']],
 ['associated with Hanukkah',['gifts','oil','Chanukah candles','Hanukkah presents']],
 ['type of bread',['challah bread','Jewish rye','baking powder biscuit']],
 ['in a toolbox',['adjustable spanner']]
])for(const guess of values)assert.ok(ctx.match(guess,find(topic))?.exact,topic+' / '+guess);
const dict=vm.runInContext('dictionary.categories',ctx);
let extra=0;
for(const [title,words] of Object.entries(dict)){
 const p=bank.find(x=>x.text===title);
 assert.ok(p,title);
 for(const word of words.split(';')){
   const m=ctx.match(word,p);
   assert.ok(m?.exact,title+' / '+word);
   if(m.how==='dictionary')extra++;
 }
}
assert.ok(extra>20000);
console.log(extra+' additional offline prompt/term matches beyond direct charts.');
for(const [topic,word] of [['sculpture material','ace of hearts'],['sculpture material','oboe'],['in the cat family','labrador'],['string instrument','oboe'],['type of bread','chicken wire']])assert.equal(ctx.match(word,find(topic)),null,word);

// Real misses reported by players, December 22. None of these may ever be rejected again.
for(const [topic,guesses] of [
 ['a fruit juice',['lime','lime juice','grape','Grape juice','guava','guava juice','orange','kiwi','a glass of orange juice','lemonade']],
 ['an ancient writing material',['hieroglyphics','hyrogliphics','hyroglyphics','heiroglyphics','higheroglyphics','hieroglyphs']],
 ['a form of historical writing',['hieroglyphics','hyrogliphics']],
 ['a kind of salad',['Cobb','cobb salad','chicken salad','tuna','egg salad','garden salad','cesar salad','cole slaw']]
])for(const q of guesses)assert.ok(ctx.match(q,byName.get(topic)),topic+' / '+q);
assert.ok(ctx.match('hyrogliphics',byName.get('an ancient writing material')).a.startsWith('hieroglyph'));
// Every question needs 100 answers. The only exceptions are questions that truly have fewer, listed in SMALL.
const SMALL=JSON.parse(fs.readFileSync(__dirname+'/../kimmion-bank/small-sets.json','utf8'));
const short=bank.filter(p=>p.answerCount<(SMALL[p.text]??100)).map(p=>p.answerCount+' '+p.text);
assert.deepEqual(short,[],'questions short of answers');
console.log('Player reports pass. '+bank.filter(p=>p.answerCount>=100).length+' of '+bank.length+' questions have 100 or more answers.');

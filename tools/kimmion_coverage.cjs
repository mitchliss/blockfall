// node tools/kimmion_coverage.cjs [more-file.txt]   lists prompts with fewer than 100 answers
const fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../kimmion.html'),'utf8');
const bank=JSON.parse(html.match(/window\.KIMMION_BANK=(.*?);\s*\/\*BANK-END\*\//s)[1]);
const n=new Map(bank.map(([t,ts])=>[t,ts.map(x=>x.split(';').filter(Boolean).length)]));
const only=process.argv[2]&&new Set([...fs.readFileSync(process.argv[2],'utf8').matchAll(/^# (.*?)(?: @[a-z]+)?$/gm)].map(m=>m[1]));
const low=[...n].map(([t,a])=>[a.reduce((x,y)=>x+y,0),t,a]).filter(x=>x[0]<100&&(!only||only.has(x[1]))).sort((a,b)=>a[0]-b[0]);
for(const [c,t,a] of low)console.log(c+'\t'+t+'\t['+a.join(' ')+']');
console.log(low.length+' prompts under 100 answers.');

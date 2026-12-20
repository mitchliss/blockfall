const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const code=fs.readFileSync(__dirname+'/../poker.html','utf8').split('<script id="poker">')[1].split('</script>')[0];
vm.runInNewContext(code.slice(0,code.indexOf('const $='))+ `
const parse=s=>s.split(' ').map(x=>ranks.indexOf(x[0])*4+'cdhs'.indexOf(x[1]));
for(const [i,s] of ['Ac 8s 7h 4c 3d','Ac As 7h 4c 3d','Ac As 7h 7c 3d','Ac As Ah 7c 3d','Ac 2d 3s 4d 5h','Ac 8c 7c 4c 3c','Ac As Ah 7c 7d','Ac As Ah Ad 7d','Tc Jc Qc Kc Ac'].entries())assert.equal(score(parse(s))[0],i);
assert(compare(score(parse('Ac 2d 3s 4d 5h')),score(parse('6c 2d 3s 4d 5h')))<0);
assert.equal(best(parse('Ah 3s 2c 4c'),parse('Kh Qh Th 8h 7s'),3).high[0],0);
assert.equal(best(parse('Ah 3s 2c 4c'),parse('Kh Qh Th 8h 7s'),4).low,undefined);
assert.equal(best(parse('Ah 2s 9c 9d'),parse('3h 4h 5h 9h 7s'),4).low.join(),'5,4,3,2,1');
assert.equal(discard(parse('Ac As 7h 7c 3d')).length,1);
assert.equal(discard(parse('Ac As Ah Ad 3d')).length,0);
for(let m=0;m<5;m++){
 for(let n=0;n<120;n++){
  button=n%4;deal(m);
  let count=0;
  while(phase!=='done'){
   assert(++count<40);
   if(phase==='draw'){picks=n%2?players[0].hand.slice():[];redraw()}
   else{
    assert.equal(turn,0);assert(waiting.has(0));
    action(players[0],n%4===0&&price<3*unit()?'raise':n%4===1&&price>players[0].in?'fold':'call');
   }
   advance();
  }
  assert.equal(players.reduce((v,p)=>v+p.total,0),pot);
  assert.equal(players.reduce((v,p)=>v+p.won,0),pot);
  const dealt=deck.concat(board,...players.map(p=>p.hand));
  assert.equal(new Set(dealt).size,dealt.length);
 }
}
deal(1);board=parse('Tc Jc Qc Kc Ac');players.forEach(p=>p.fold=false);pot=20;finish();assert(players.every(p=>p.won===5));
deal(4);board=parse('3h 4h 5h 9s Qs');
players.forEach((p,i)=>p.fold=i>1);
players[0].hand=parse('Ah 2s Kc Td');players[1].hand=parse('Jh Th 9d 9c');
pot=21;finish();assert.equal(players[0].won,10);assert.equal(players[1].won,11);
`,{assert});
console.log('Poker rankings, exact Omaha selection, low qualifier, split pots and 600 hands passed');

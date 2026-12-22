'use strict';
(()=>{
const $=s=>document.querySelector(s),canvas=$('canvas'),ctx=canvas.getContext('2d');
const W=900,H=1125,rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.floor(Math.random()*a.length)];
const cars={d:'Land Rover Defender',f:'Ferrari Purosangue',g:'Mercedes-Benz G 550',h:'Hummer H1',j:'Jeep'};
const files=['bar','car'];
const steps=['Shave the top','Uncover the front','Peel the side','Brush the details',''];
const bars=steps.map(()=>{const i=document.createElement('i'),b=document.createElement('b');i.append(b);$('#bars').append(i);return b});
const sheet=document.createElement('canvas'); sheet.width=W;sheet.height=H;
const film=sheet.getContext('2d'),cache=new Map();
function load(id){
 if(!cache.has(id)) cache.set(id,Promise.all(files.map(name=>new Promise((ok,no)=>{
  const im=new Image();im.onload=()=>ok(im);im.onerror=no;im.src='soap/studio-'+(name==='car'?id:name)+'.jpg';
 }))).catch(e=>{cache.delete(id);throw e}));
 return cache.get(id);
}
let car,deck=[],round=0,images,token=0,ready=false,auto=true,paused=false;
let level,age,waiting,stroke,tip,holding,parts,dust,flakes,total,cleared,ending,quad,lanes,oldFrame=null;
let sound=false,ac,music,noise,output,lastAudio=-2,clock=0;
const prev=document.createElement('canvas');prev.width=W;prev.height=H;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
function audio(){
 if(!ac){
  ac=new (window.AudioContext||window.webkitAudioContext)();
  output=ac.createGain();output.connect(ac.destination);
  noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);
  const data=noise.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=rnd(-1,1);
  fetch('soap/pad.wav').then(r=>r.arrayBuffer()).then(b=>ac.decodeAudioData(b)).then(b=>{
   music=ac.createBufferSource();music.loop=true;music.buffer=b;
   const g=ac.createGain();g.gain.value=.135;music.connect(g).connect(output);music.start();
  }).catch(()=>{});
 }
 if(sound&&!paused&&!document.hidden) ac.resume().catch(()=>{});
 output.gain.setTargetAtTime(sound&&!paused&&!document.hidden?1:0,ac.currentTime,.035);
}
function rub(x,brush){
 if(!sound||!ac||clock-lastAudio<.044)return;
 lastAudio=clock;
 const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain(),t=ac.currentTime;
 s.buffer=noise;f.type='bandpass';f.frequency.value=brush?rnd(900,1700):rnd(1200,2700);f.Q.value=.56;
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(brush?.014:.031,t+.023);
 g.gain.exponentialRampToValueAtTime(.0001,t+(brush?.27:.165));
 const pan=ac.createStereoPanner();pan.pan.value=(x/W-.5)*.93;
 s.connect(f).connect(g).connect(pan).connect(output);s.start(t,rnd(0,.56),.3);
}
function ui(){
 $('#mode').textContent=auto?'Take over':'Auto play';
 $('#pause').setAttribute('aria-label',paused?'Resume':'Pause');
 $('#pause path').setAttribute('d',paused?'M7 4l12 8-12 8z':'M8 5v14M16 5v14');
 $('#sound span').textContent=sound?'Sound on':'Sound off';
 $('#sound').setAttribute('aria-pressed',String(sound));
 $('#step').disabled=!ready||level===4;
 $('#count').textContent='Bar '+String(round).padStart(2,'0');
 $('#label').textContent=!ready?'Preparing the soap…':level===4?cars[car]:steps[level];
 $('#hint').textContent=!ready?'':paused?'Paused · press play to resume':level===4?'For Mara ♥   ·   Another bar in a moment':auto?'Playing itself · swipe to take over':level===3?'Sweep the last flecks off the car':'Swipe the soap or tap for a pass';
}
function shuffle(a){for(let i=a.length-1;i;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
async function start(retry=false){
 const id=++token;
 if(!retry){
  if(!deck.length){deck=shuffle(Object.keys(cars));if(deck.at(-1)===car)deck.unshift(deck.pop())}
  car=deck.pop();round++;
 }
 $('#retry').hidden=true;ready=false;holding=null;stroke=null;ui();
 try{
  const ims=await load(car);if(id!==token)return;
  images=ims;ready=true;level=-1;enter();
  for(const key of cache.keys())if(key!==car&&key!==deck.at(-1))cache.delete(key);
 }catch(e){if(id===token){$('#label').textContent='Couldn’t load this bar';$('#retry').hidden=false}}
}
function point(u,v){
 return [0,1].map(i=>((1-u)*((1-v)*quad[0][i]+v*quad[3][i])+u*((1-v)*quad[1][i]+v*quad[2][i]))*3);
}
function cuts(n){
 const a=[0];for(let i=1;i<n;i++)a.push((i+rnd(-.35,.35))/n);a.push(1);return a;
}
const colors=['#f9e2c9','#e9ae80','#eeb79b','#ffe5bd','#d89568','#f9cfa3'];
// All coordinates refer to the uncropped 1122-wide portrait plates.
// The three cut regions meet at the same front-right seam.
const seam=723;
const faces=[
 [[23,330],[1082,333],[seam,551],[26,514]],
 [[26,514],[seam,551],[712,1077],[31,1028]],
 [[seam,551],[1082,338],[1076,837],[712,1077]]
];
const silhouette=[[33,466],[36,455],[56,446],[511,340],[1064,343],[1072,351],[1069,826],[1063,835],[711,1062],[691,1069],[45,1020],[39,1014]];
function cover(){
 film.clearRect(0,0,W,H);
 film.save();
 film.scale(W/1122,H/1402);
 film.beginPath();
 for(const [x,y] of silhouette)film.lineTo(x,y);
 film.closePath();film.clip();
 if(level){
  film.beginPath();
  for(const [x,y] of (level===1?[[26,514],[seam,551],[1082,338],[1076,837],[712,1077],[31,1028]]:faces[2]))film.lineTo(x,y);
  film.closePath();film.clip();
 }
 film.drawImage(images[0],0,0,1122,1402);
 film.restore();
}
function enter(){
 oldFrame=null;if(level<0&&round>1){prev.getContext('2d').drawImage(canvas,0,0);oldFrame=prev}
 level++;age=0;waiting=.75;stroke=tip=holding=null;cleared=0;parts=[];if(!level){flakes=[];dust=[]}ending=0;
 if(level===0){
  const anchors=locations[car];
  for(const [cx,cy,r] of anchors){
   const n=Math.floor(rnd(32,50)),start=rnd(-3,3);
   for(let i=0;i<n;i++){
    const theta=start+rnd(0,5.8),rad=r*rnd(.49,1.08);
    const x=W/1122*(cx+Math.cos(theta)*rad*(r>40?.57:1)+rnd(-7,7));
    const y=H/1402*(cy+Math.sin(theta)*rad*(r>40?1:.27)+rnd(-6,6));
    dust.push({x,y,size:rnd(3,12),a:theta,c:pick(colors),ratio:rnd(.3,.85)});
   }
  }
 }
 if(level<3){
  quad=faces[level].map(p=>p.map(x=>x*300/1122));
  const rows=cuts(Math.floor(level===0?rnd(5,9):rnd(14,21)));
  const cols=Math.floor(level===2?rnd(9,13):rnd(12,18));
  for(let j=1;j<rows.length;j++){
   const xs=cuts(cols+Math.floor(rnd(-2,3)));
   for(let i=1;i<xs.length;i++){
    const u=(xs[i-1]+xs[i])/2,v=(rows[j-1]+rows[j])/2;
    const [x,y]=point(u,v);
    if(level===0&&y*1122/W<Math.max(339,456-.24*(x*1122/W))-11)continue;
    const shape=[point(xs[i-1],rows[j-1]),point(xs[i],rows[j-1]),point(xs[i],rows[j]),point(xs[i-1],rows[j])];
    parts.push({x,y,u,v,shape,size:Math.hypot(shape[1][0]-shape[0][0],shape[1][1]-shape[0][1])});
   }
  }
  const count=Math.floor(level===2?rnd(4,6):rnd(5,8));
  // Start over the cabin. Work outward in a different order each time
  // so the remaining soap stays attached along the sides.
  const strip=Array.from({length:count},(_,i)=>(i+.5)/count);
  const first=level===0?Math.floor(count*.62):Math.floor(rnd(0,count));
  let left=first-1,right=first+1;
  lanes=[strip[first]];
  while(left>=0||right<count){
   if(left>=0&&(right===count||Math.random()<.5))lanes.push(strip[left--]);
   else lanes.push(strip[right++]);
  }
  lanes.reverse();
  cover();total=parts.length;
 }else if(level===3){
  total=dust.length;
 }else{
  total=1;cleared=1;
  if(deck.length)load(deck.at(-1)).catch(()=>{});
 }
 ui();progress();
}
function progress(){bars.forEach((b,i)=>b.style.width=(i<level?100:i===level?cleared/total*100:0)+'%')}
function fly(x,y,size,brush,c){
 const dir=x<W/2?-1:1;
 flakes.push({x,y,size:Math.min(49,size),ratio:rnd(.21,.91),c:c||pick(colors),a:rnd(-3,3),
 vx:rnd(-148,148)+dir*rnd(10,110),vy:rnd(-230,40),spin:rnd(-8,8),floor:rnd(827,1020),bounced:false,life:brush?rnd(.38,.78):rnd(.98,2.55)});
}
function erase(x,y,radius){
 const brush=level===3,arr=brush?dust:parts;
 if(ending||level>=4)return;
 let hit=0;
 if(!brush){film.save();film.beginPath()}
 for(let i=arr.length-1;i>=0;i--){
  const p=arr[i];if((p.x-x)**2+(p.y-y)**2>radius**2)continue;
  arr.splice(i,1);hit++;
  if(brush)fly(p.x,p.y,p.size,true,p.c);
  else{
   const a=p.shape;
   film.moveTo(...a[0]);for(let k=1;k<4;k++)film.lineTo(...a[k]);film.closePath();
   const amount=Math.floor(rnd(1,5));
   for(let k=0;k<amount;k++)fly(p.x+rnd(-11,11),p.y,p.size*rnd(.2,.91),false);
  }
 }
 if(!brush){
  if(hit){
   film.globalCompositeOperation='destination-out';film.lineWidth=2;film.stroke();film.fill();
  }
  film.restore();
 }
 if(hit){
  rub(x,brush);cleared+=hit;progress();
  if(!brush&&arr.length<=3){for(const p of arr)fly(p.x,p.y,p.size*.52,false);arr.length=0;cleared=total;progress()}
  if(!arr.length){ending=.85;holding=null;stroke=null}
 }
}
function choose(userPoint){
 if(level>=4||!ready||ending)return;
 const brush=level===3,arr=brush?dust:parts;
 function nearest(x,y){return arr.reduce((a,b)=>Math.hypot(a.x-x,a.y-y)<Math.hypot(b.x-x,b.y-y)?a:b)}
 let p=userPoint?nearest(...userPoint):pick(arr);
 let a,b,r;
 if(brush){
  const angle=rnd(-1.18,1.18),dx=Math.cos(angle)*172,dy=Math.sin(angle)*172;
  a=[p.x-dx,p.y-dy];b=[p.x+dx,p.y+dy];r=rnd(66,89);
 }else{
  const u=!userPoint&&lanes.length?lanes.pop():p.u;
  const line=arr.filter(k=>Math.abs(k.u-u)<.078);
  if(!line.length)return choose([p.x,p.y]);
  const low=Math.min(...line.map(k=>k.v)),high=Math.max(...line.map(k=>k.v));
  a=point(u,low-.06);b=point(u,high+.06);r=level===2?rnd(49,66):rnd(60,79);
 }
 stroke={a,b,r,t:0,d:rnd(.69,1.18),curve:rnd(-15,15),brush};
}
function trace(a,b,r){
 const n=Math.max(1,Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/24));
 for(let i=1;i<=n;i++)erase(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n,r);
}
function speck(o){
 ctx.save();ctx.translate(o.x,o.y);ctx.rotate(o.a);ctx.scale(o.size,o.size*o.ratio);
 ctx.fillStyle='#75391d63';ctx.beginPath();ctx.moveTo(-.55,-.22);ctx.lineTo(.48,-.36);ctx.lineTo(.43,.65);ctx.lineTo(-.38,.54);ctx.fill();
 ctx.fillStyle=o.c;ctx.beginPath();ctx.moveTo(-.55,-.36);ctx.lineTo(.23,-.56);ctx.lineTo(.55,-.26);ctx.lineTo(.4,.52);ctx.lineTo(-.47,.39);ctx.fill();
 ctx.fillStyle='#fff7dc85';ctx.fillRect(-.4,-.36,.77,.15);
 ctx.fillStyle='#94391e4d';ctx.fillRect(-.4,.3,.82,.15);ctx.restore();
}
function tool(p){
 ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.angle);ctx.scale(p.r/78,1);
 const gradient=(w,colors)=>{
  const g=ctx.createLinearGradient(-w,0,w,0);colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));return g;
 };
 function slab(w,y,h,r,col){
  ctx.fillStyle=gradient(w,col);ctx.beginPath();ctx.roundRect(-w,y,w*2,h,r);ctx.fill();
 }
 const wood=['#351c11','#724125','#aa7148','#774529','#432618','#27150f'];
 const gold=['#593516','#d39f50','#ffdf94','#ad732e','#69431a'];
 ctx.shadowColor='#24140fad';ctx.shadowBlur=19;ctx.shadowOffsetX=9;ctx.shadowOffsetY=8;
 slab(36,-576,395,31,wood);ctx.shadowBlur=0;ctx.shadowColor='transparent';
 if(p.brush){
  slab(63,-221,101,28,wood);
  for(let i=0;i<220;i++){
   const x=((i*41)%221)/220-.5;
   ctx.strokeStyle=['#633c24','#d5a571','#a26b3b','#80512b','#e1be8d','#70452c'][i%6];
   ctx.lineWidth=2.4;ctx.beginPath();ctx.moveTo(x*112,-126);
   ctx.quadraticCurveTo(x*119,-40,x*151+Math.sin(p.y*.046)*10,15-Math.sin(i*31)*9);ctx.stroke();
  }
  slab(65,-176,70,6,gold);
 }else{
  slab(15,-233,142,5,['#584840','#f2dec9','#897066']);
  slab(38,-240,59,9,gold);
  ctx.beginPath();ctx.moveTo(-77,0);ctx.lineTo(-52,-136);ctx.lineTo(52,-136);ctx.lineTo(77,0);ctx.closePath();
  ctx.fillStyle=gradient(77,['#a39488','#eee6d9','#a89a8d','#847971','#e1d6c8']);ctx.fill();
  ctx.fillStyle='#fff8e3b0';ctx.fillRect(-76,-8,152,8);
  ctx.fillStyle='#40393744';ctx.fillRect(-75,-12,150,3);
 }
 ctx.restore();
}
function tick(dt){
 if(!ready||paused)return;
 age+=dt;clock+=dt;
 if(level===4){
  if(age>4.4){start();return}
 }else if(ending){
  ending-=dt;if(ending<=0){enter();return}
 }else if(stroke){
  const s=stroke;s.t+=dt;
  const u=Math.min(1,s.t/s.d),q=u*u*(3-2*u);
  const x=s.a[0]+(s.b[0]-s.a[0])*q+Math.sin(q*Math.PI)*s.curve,y=s.a[1]+(s.b[1]-s.a[1])*q;
  trace(s.last||s.a,[x,y],s.r);s.last=[x,y];
  tip={x,y,angle:s.brush?.56+Math.sin(q*3)*.22:Math.atan2(s.a[0]-s.b[0],s.b[1]-s.a[1]),r:s.r,brush:s.brush};
  if(u===1){stroke=null;waiting=rnd(.23,.54)}
 }else if(auto&&!holding&&(waiting-=dt)<=0)choose();
 if(tip&&!holding&&!stroke){tip.y-=dt*190;tip.fade=(tip.fade??1)-dt*4;if(tip.fade<=0)tip=null}
 for(const o of flakes){
  o.life-=dt;
  if(o.still)continue;
  o.x+=o.vx*dt;o.vy+=1350*dt;o.y+=o.vy*dt;o.a+=o.spin*dt;
  if(o.y>=o.floor&&o.vy>0){
   o.y=o.floor;
   if(o.bounced)o.still=true;
   else{o.vy*=-.21;o.vx*=.31;o.spin*=.35;o.bounced=true}
  }
 }
 flakes=flakes.filter(o=>o.life>0);
 draw();
}
function draw(){
 ctx.drawImage(images[1],0,0,W,H);
 for(const o of dust)speck(o);
 if(level<3&&(parts.length||level<2)){
  ctx.save();
  ctx.shadowColor='rgba(42,18,9,.5)';ctx.shadowOffsetX=4;ctx.shadowOffsetY=8;ctx.shadowBlur=6;
  ctx.drawImage(sheet,0,0);ctx.restore();
 }

 for(const o of flakes){ctx.globalAlpha=Math.min(1,o.life*4);speck(o)}
 ctx.globalAlpha=1;
 if(tip){ctx.globalAlpha=tip.fade??1;tool(tip);ctx.globalAlpha=1}
 if(oldFrame&&age<.35&&!reduced){
  if(age<.175)ctx.drawImage(oldFrame,0,0);
  ctx.globalAlpha=Math.sin(Math.PI*age/.35);ctx.fillStyle='#34221e';ctx.fillRect(0,0,W,H);ctx.globalAlpha=1;
 }
}
let last=0;
function loop(t){
 const dt=Math.min(.055,(t-last)*.001);last=t;
 if(!document.hidden)tick(dt);
 requestAnimationFrame(loop);
}
function action(){
 paused=false;if(ac)audio();ui();
}
function at(e){
 const b=canvas.getBoundingClientRect();return [(e.clientX-b.left)*W/b.width,(e.clientY-b.top)*H/b.height];
}
canvas.onpointerdown=e=>{
 if(!ready||level>=4||ending||!e.isPrimary)return;
 canvas.setPointerCapture(e.pointerId);auto=false;stroke=null;action();
 const p=at(e);holding={p,start:p,moved:false,id:e.pointerId};
 tip={x:p[0],y:p[1],angle:level===3?.55:0,r:85,brush:level===3};
};
canvas.onpointermove=e=>{
 if(!holding||e.pointerId!==holding.id)return;
 const p=at(e),q=holding.p;
 if(!holding.moved&&Math.hypot(p[0]-q[0],p[1]-q[1])<8)return;
 holding.moved=true;holding.p=p;
 trace(q,p,87);
 tip={x:p[0],y:p[1],angle:level===3?.48:Math.max(-.65,Math.min(.65,(q[0]-p[0])*.009)),r:87,brush:level===3};
};
canvas.onpointerup=e=>{
 if(!holding||e.pointerId!==holding.id)return;
 if(!holding.moved)choose(holding.start);
 holding=null;
};
canvas.onlostpointercapture=canvas.onpointercancel=()=>{holding=null};
$('#mode').onclick=()=>{auto=!auto;stroke=holding=null;waiting=.1;action()};
$('#pause').onclick=()=>{paused=!paused;holding=null;if(ac)audio();ui()};
$('#next').onclick=()=>{action();start()};
$('#retry').onclick=()=>start(true);
$('#sound').onclick=()=>{sound=!sound;audio();ui()};
$('#step').onclick=()=>{auto=false;action();if(!stroke)choose()};
canvas.onkeydown=e=>{if(e.code==='Space'||e.key==='Enter'){e.preventDefault();$('#step').click()}};
document.addEventListener('visibilitychange',()=>{if(ac)audio();holding=null});
const locations={
 d:[[663,900,102],[995,751,77],[856,617,26],[955,587,26],[483,746,31],[373,575,37]],
 h:[[646,880,117],[960,731,74],[815,629,23],[904,607,22],[416,746,33],[385,595,37]],
 j:[[623,881,105],[962,745,84],[816,597,29],[906,571,25],[447,704,33],[420,553,40]],
 g:[[662,899,107],[964,759,72],[827,650,23],[910,623,20],[471,772,31],[418,588,30]],
 f:[[613,873,99],[968,727,77],[847,649,20],[742,621,36],[442,802,38],[545,613,41]]
};
start();requestAnimationFrame(loop);
})();

'use strict';
(()=>{
const macro=!['curls','squares'].includes(new URLSearchParams(location.search).get('cut'));
const $=s=>document.querySelector(s),canvas=$('canvas'),ctx=canvas.getContext('2d');
const W=900,H=1125,rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.floor(Math.random()*a.length)];
const cars={d:'Land Rover Defender',f:'Ferrari Purosangue',g:'Mercedes-Benz G 550',h:'Hummer H1',j:'2018 Jeep Grand Cherokee'};
const files=['bar','car','palm','grip','lacquer'];
const steps=['Shave the top','Uncover the front','Shave the base','Brush the details',''];
const bars=steps.map(()=>{const i=document.createElement('i'),b=document.createElement('b');i.append(b);$('#bars').append(i);return b});
const sheet=document.createElement('canvas'); sheet.width=W;sheet.height=H;
const film=sheet.getContext('2d'),cache=new Map();
function load(id){
 if(!cache.has(id)) cache.set(id,Promise.all(files.map(name=>new Promise((ok,no)=>{
  const im=new Image();im.onload=()=>ok(im);im.onerror=no;im.src=name==='lacquer'?'soap/lacquer.jpg':name==='palm'?'soap/palm-couture.jpg':name==='grip'?'soap/grip-couture.png':'soap/studio-'+(name==='car'?(id==='j'?'wk2-black':id):name)+'.jpg';
 }))).catch(e=>{cache.delete(id);throw e}));
 return cache.get(id);
}
let car,deck=[],round=0,images,token=0,ready=false,auto=true,paused=false;
let level,age,waiting,stroke,tip,holding,dust,flakes,total,cleared,ending,oldFrame=null;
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
   const g=ac.createGain();g.gain.value=.067;music.connect(g).connect(output);music.start();
  }).catch(()=>{});
 }
 if(sound&&!paused&&!document.hidden) ac.resume().catch(()=>{});
 output.gain.setTargetAtTime(sound&&!paused&&!document.hidden?1:0,ac.currentTime,.035);
}
// Dry drag, grain fractures and short, damped ticks. Each grain has its
// own attack and filter state. Nothing loops while the tool is in the air.
const voices={};
function sample(kind){
 const rate=ac.sampleRate,d={shave:.163,brush:.203,break:.044,land:.068}[kind];
 const b=ac.createBuffer(1,Math.floor(rate*d),rate),a=b.getChannelData(0);
 const pitch=rnd(370,820),rasp=kind==='shave',touch=kind==='land',soft=kind==='brush';
 let low=0,body=0,silk=0,burst=0,cycle=0,filter=0;
 const hz=rnd(86,154),soften=1-Math.exp(-2*Math.PI*(soft?1900:rasp?1360:2900)/rate);
 for(let i=0;i<a.length;i++){
  const t=i/rate,u=t/d,w=rnd(-1,1);
  low+=(680/rate)*(w-low);body+=(4600/rate)*(w-body);silk+=.37*(w-silk);
  cycle-=1/rate;
  if(cycle<=0){cycle=rnd(.83,1.24)/hz;burst=rnd(.41,1.4)}
  const edge=silk-body,mid=body-low;
  let v;
  if(soft||rasp){
   const gate=Math.sin(Math.PI*u)**1.8;
   // The blade catches on dry ridges, then slips and rings briefly.
   const phase=1-clamp(cycle*hz),ring=Math.sin(phase*12)*Math.exp(-phase*4);
   v=gate*(soft?(.45+.48*burst)*(.62*mid+.12*edge):burst*(.51*mid+.06*edge+.52*low+.41*ring));
  }else{
   const wave=2*Math.PI*pitch*t;
   const tone=Math.sin(wave)+.44*Math.sin(1.67*wave)+.21*Math.sin(3.2*wave);
   v=(1-Math.exp(-t*1950))*Math.exp(-u*7.2)*(touch?.14*tone+.5*mid+.2*low:1.6*mid+.46*edge+.19*tone);
  }
  filter+=soften*(v-filter);a[i]=filter;
 }
 return b;
}
function grain(kind,x,gain,rate,delay=0){
 if(!sound||!ac||ac.state!=='running')return;
 const buffers=voices[kind]??=Array.from({length:9},()=>sample(kind));
 const s=ac.createBufferSource(),g=ac.createGain(),pan=ac.createStereoPanner();
 s.buffer=pick(buffers);s.playbackRate.value=rate;g.gain.value=gain;
 pan.pan.value=(x/W-.5)*.95;s.connect(g).connect(pan).connect(output);s.start(ac.currentTime+delay);
}
let lastWind=-1;
function rub(x,brush,pressure=.65){
 if(!sound||!ac||clock-lastAudio<.032)return;
 lastAudio=clock;
 if(brush&&implement==='Leaf blower'){
  if(clock-lastWind>.082){grain('brush',x,.084,rnd(.32,.42));lastWind=clock}
  return;
 }
 if(brush){grain('brush',x,.043,rnd(.76,1.13));return}
 const phase=stroke?clamp(stroke.t/stroke.d):.5;
 const force=(.26+.74*Math.sin(Math.PI*phase)**.65)*(.59+pressure*.41);
 const speed=rnd(.76,.95)*(.74+.4*force);
 grain('shave',x,(squares?.062:.07)*force,speed*(implement==='Rasp'?1.35:implement==='Chisel'?.74:1));
 const n=Math.ceil(force*(squares?2.6:1.45)*rnd(.6,1.3));
 for(let i=0;i<n;i++)grain('break',x,rnd(.014,.044)*(squares?1:.65)*force,rnd(.53,1.08),rnd(0,.039));
}
function ui(){
 tools();
 $('#mode').textContent=auto?'Take over':'Auto play';
 $('#pause').setAttribute('aria-label',paused?'Resume':'Pause');
 $('#pause path').setAttribute('d',paused?'M7 4l12 8-12 8z':'M8 5v14M16 5v14');
 $('#sound span').textContent=sound?'Sound on':'Sound off';
 $('#sound').setAttribute('aria-pressed',String(sound));
 $('#step').disabled=!ready||level===4;
 $('#count').textContent='Bar '+String(round).padStart(2,'0');
 $('#label').textContent=!ready?'Preparing the soap…':level===4?cars[car]:!auto&&cleaning()&&level<3?'Clear loose soap':scoring?'Score the bar':squares&&level<3?['Slice the squares','Uncover the front','Shave the base'][level]:steps[level];
 $('#hint').textContent=!ready?'':view==='Move'?'Drag to frame · Lock view to carve':paused?'Paused · press play to resume':level===4?'For Mara ♥   ·   Another bar in a moment':!auto&&cleaning()&&level<3?(implement==='Leaf blower'?'Hold above loose chips to blow them away':'Sweep loose chips · select a tool to resume'):scoring?(auto?'Vertical cuts first · tap to take over':'Tap a strip to score it') :auto?'Playing itself · swipe to take over':level===3?(implement==='Leaf blower'?'Aim above the crumbs · hold to blow':'Sweep around the wheels and trim'):'Swipe the soap or tap for a pass';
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
  images=ims;nextSoap(ims[0]);ready=true;level=-1;enter();
  for(const key of cache.keys())if(key!==car&&key!==deck.at(-1))cache.delete(key);
 }catch(e){if(id===token){$('#label').textContent='Couldn’t load this bar';$('#retry').hidden=false}}
}
// Each upright slice is made up of columns from the back of the bar
// to the camera. Only the top can be cut. Every surviving column is
// continuous all the way down to its base on the palm.
const depth=24,pitch=3;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const lerp=(a,b,t)=>a+(b-a)*t;
// Pigment for the lighter wax and darker swirls, with a matching hue for chips.
const soaps={
 peach:[29,68],
 lavender:[262,36,[.90,.79,.99],[.48,.29,.78]],
 mint:[158,35,[.73,.96,.85],[.16,.62,.49]],
 rose:[345,51,[1,.77,.81],[.81,.22,.38]],
 ocean:[202,49,[.70,.92,1],[.12,.47,.76]],
 honey:[43,78,[1,.94,.69],[.98,.55,.08]]
};
let bag=[],soap,colors,texture;
const wax=document.createElement('canvas');
function tint(light,alpha=1,offset=0){
 const [h,s]=soaps[soap];
 return 'hsl('+(h+offset)+' '+s+'% '+light+'% / '+alpha+')';
}
// Each shuffled bar has a distinct lacquer. The two hands share the same
// swatch. Tile order is left to right, then top to bottom in lacquer.jpg.
const designs={peach:0,mint:1,lavender:2,rose:3,ocean:4,honey:5};
const hands=[document.createElement('canvas'),document.createElement('canvas')];
const swatch=document.createElement('canvas');
swatch.width=240;swatch.height=160;
function manicure(){
 const tile=designs[soap],atlas=images[4];
 const paint=swatch.getContext('2d',{willReadFrequently:true});
 const w=atlas.width/2,h=atlas.height/3;
 paint.drawImage(atlas,tile%2*w+3,Math.floor(tile/2)*h+3,w-6,h-6,0,0,240,160);
 const art=paint.getImageData(0,0,240,160).data;
 // Only sample the red lacquer within these nail beds. The pads and
 // folded fingers are bare. Preserve the original specular reflection.
 function surface(i,areas){
  const photo=images[i+2],layer=hands[i];
  layer.width=photo.naturalWidth;layer.height=photo.naturalHeight;
  const g=layer.getContext('2d',{willReadFrequently:true});
  g.drawImage(photo,0,0);
  for(const [x,y,width,height,slope,edge] of areas){
   // The underside of a tip shows only the dark base coat.
   const pigment=width<40?[[114,9,27],[4,76,67],[71,21,109],[137,7,74],[19,36,102],[103,65,16]][tile]:null;
   const boundary=new Path2D(edge);
   const pixels=g.getImageData(x,y,width,height),d=pixels.data;
   for(let j=0;j<height;j++)for(let k=0;k<width;k++){
    const inside=g.isPointInPath(boundary,x+k+.5,y+j+.5);
    const n=4*(j*width+k),red=d[n],green=d[n+1],blue=d[n+2];
    // Pick up the narrow antialiased ruby rim without coloring warm skin.
    const mask=inside?clamp((red-green-5)/26):clamp((red-2.35*green-15)/20);
    if(!mask||!d[n+3])continue;
    const u=k/width,v=j/height+slope*(u-.5);
    const ix=Math.floor(239*(.08+.84*u)),iy=Math.floor(159*clamp(.5+(v-.5)*1.06));
    const index=4*(iy*240+ix);
    const gloss=clamp(green/210),shade=clamp(.15+red/176,.32,1.08);
    for(let c=0;c<3;c++){
     const tone=pigment?pigment[c]:art[index+c];
     d[n+c]=lerp(d[n+c],lerp(tone*shade,255,gloss),mask);
    }
   }
   g.putImageData(pixels,x,y);
  }
 }
 surface(0,[
  [168,166,109,176,1,'M175 340 Q181 296 220 235 Q258 174 270 173 L245 234 Q234 232 229 241 Z'],
  [997,508,34,40,0,'M1001 516 Q1036 522 1021 542 L1012 545 Q1012 528 1001 516Z'],
  [1090,550,31,43,0,'M1093 554 Q1132 565 1103 590 Q1104 566 1093 554Z'],
  [1090,624,31,45,0,'M1094 630 Q1129 637 1103 662 Q1104 643 1094 630Z'],
  [1030,725,33,44,0,'M1035 731 Q1068 738 1044 759 Q1045 743 1035 731Z']
 ]);
 surface(1,[
  [95,249,199,98,.83,'M99 343 Q199 276 270 256 C308 246 286 302 195 327 Q144 343 99 343Z'],
  [118,372,219,102,-.05,'M124 418 C171 397 229 374 281 381 Q330 382 330 420 Q331 460 315 464 Q266 471 125 422Z']
 ]);
}
function glint(x,y,phase){
 if(reduced)return;
 const light=Math.max(0,Math.sin(clock*2.8+phase))**14;
 if(light<.03)return;
 ctx.save();ctx.translate(x,y);ctx.rotate(.32);
 ctx.globalAlpha=light*.86;ctx.fillStyle='#fffef2';
 ctx.beginPath();ctx.moveTo(0,-9);ctx.quadraticCurveTo(.7,-1,7,0);
 ctx.quadraticCurveTo(.7,.7,0,9);ctx.quadraticCurveTo(-.7,.7,-7,0);
 ctx.quadraticCurveTo(-.7,-1,0,-9);ctx.fill();ctx.restore();
}
function nextSoap(source){
 if(!bag.length){
  bag=shuffle(Object.keys(soaps));
  if(bag.at(-1)===soap)bag.unshift(bag.pop());
  const first=new URLSearchParams(location.search).get('soap');
  if(round===1&&bag.includes(first)){bag.splice(bag.indexOf(first),1);bag.push(first)}
 }
 soap=bag.pop();manicure();
 colors=[92,75,86,82,66,79].map((l,i)=>tint(l,1,i-3));
 castWax(source);
}
// Roofline and hood heights in the same view as each car, in canvas pixels.
const profiles={
 d:[281,450,245,340], j:[306,446,251,367], h:[361,490,232,292],
 g:[301,472,246,322], f:[367,492,286,426]
};
let ribs,plan,chipDebt,impactTime;
// A moulded edge rolls into the shallow dome at the front of the bar.
// The depth cells and the lighting use the same curved profile.
const roundCorner=(d,r)=>r-Math.sqrt(Math.max(0,r*r-clamp(r-d,0,r)**2));
const rearAt=x=>Math.max(273,371-.237*x)+roundCorner(x-29,58)+roundCorner(858-x,62);
const faceAt=x=>Math.min(388+.038*x,409-.31*(x-556))+roundCorner(x-29,53)+roundCorner(858-x,58);
const sole=x=>x<563?817+.068*(x-30):853-.65*(x-563);
const baseAt=x=>sole(x)-roundCorner(x-29,52)-roundCorner(858-x,47)-17*Math.exp(-(((x-563)/58)**2));
const facets=document.createElement('canvas');
function castWax(source){
 wax.width=facets.width=W;wax.height=facets.height=H;
 const g=wax.getContext('2d',{willReadFrequently:true}),f=facets.getContext('2d');
 g.drawImage(source,0,0,W,H);
 const pixels=g.getImageData(0,0,W,H),d=pixels.data,inside=f.createImageData(W,H),a=inside.data;
 // The interior is more opaque and has less of the cured skin's colour.
 const pigment={peach:[239,162,119],mint:[129,196,167],lavender:[180,153,211],
  rose:[227,132,162],ocean:[124,180,214],honey:[230,181,104]}[soap];
 const band=rnd(.10,.205),phase=rnd(0,6);
 for(let x=24;x<864;x++){
  const rear=rearAt(x),rim=faceAt(x),bottom=baseAt(x);
  const right=clamp((x-508)/114),edge=Math.min(x-29,858-x);
  const grain=rnd(-1.5,1.5);
  for(let y=252;y<868;y++){
   const i=(y*W+x)*4;
   const border=Math.max(0,Math.min(edge,y-rear,bottom-y));
   const top=clamp((rim-y+34)/74);
   const mottling=(d[i]+d[i+1]+d[i+2])/3-155;
   const speck=(Math.random()-.5)*10+(Math.random()<.005?rnd(-36,16):0);
   const cloud=Math.sin(x*.015+y*.009+phase+Math.sin(.024*y))*.017;
   const shade=.98+.095*top-.135*right-.1*clamp((y-480)/350)+cloud;
   const ridge=13*Math.exp(-(((x-515)/49)**2))+22*Math.exp(-(((y-rim+12)/29)**2));
   const edgeLight=23*Math.exp(-border/24)-35*Math.exp(-border/5)-12*Math.exp(-((bottom-y)/35));
   for(let k=0;k<3;k++){
    const colour=pigment[k];
    d[i+k]=colour*shade+ridge+speck+edgeLight+mottling*band+top*(255-colour)*.17;
    a[i+k]=lerp(colour,252,.32)+speck+grain+mottling*.06+cloud*265-right*15;
   }
   d[i+3]=a[i+3]=255;
  }
 }
 g.putImageData(pixels,0,0);f.putImageData(inside,0,0);texture=wax;
 // Small air pockets left by the pour and the recessed maker's mark
 // belong to the skin, so both disappear under the first fresh facet.
 for(let i=0;i<1040;i++){
  const x=rnd(30,856),y=rnd(274,850),r=rnd(.38,2.15);
  g.fillStyle=tint(96,.30);g.beginPath();g.ellipse(x,y+1,r,r*.73,0,0,7);g.fill();
  g.fillStyle=tint(32,.19);g.beginPath();g.ellipse(x,y,r,r*.7,0,0,7);g.fill();
 }
 g.save();g.translate(292,602);g.transform(1,.053,0,1,0,0);
 g.font='italic 106px Georgia, serif';g.textAlign='center';
 for(const [dy,colour] of [[4,tint(98,.52)],[-3,tint(24,.28)],[0,tint(57,.63)]]){
  g.fillStyle=g.strokeStyle=colour;g.lineWidth=3.6;
  g.fillText('Mara',0,31+dy);
  g.beginPath();g.ellipse(0,dy,176,89,0,0,7);g.stroke();
 }
 g.restore();
}
function makeBar(){
 attached=[];falling=[];contact=null;lastBite=-1;
 ribs=[];chipDebt=0;impactTime=-1;

 const [roof,hood,lip,post]=profiles[car];
 for(let x=29;x<858;x+=pitch){
  const rear=rearAt(x);
  const front=faceAt(x);
  const foot=baseAt(x);
  const cabin=clamp((x-lip)/(post-lip));
  const outline=lerp(hood+Math.max(0,lip-x)*.34,roof+27*clamp((690-x)/310),cabin);
  const stop=Math.max(rear+23,outline+27);
  const low=stop+(.54+.16*Math.sin(x*.007))*(foot-stop);
  const rise=Math.max(1,front-rear);
  const cells=[];
  for(let k=0;k<depth;k++){
   const z=k/(depth-1),start=rear+z*rise,base=foot-(1-z)*rise;
   const cap=Math.min(base,Math.max(start,stop+z*rise*.53));
   cells.push({start,base,y:start,cap,low:Math.min(base,Math.max(cap,low+z*rise*.49))});
  }
  ribs.push({x,foot,cells,top:rear,rim:front,finish:0,cut:0,rough:rnd(-1.4,1.4)});
 }
}
function measure(r){
 let top=r.foot,rim=r.foot,empty=true;
 for(const c of r.cells){
  if(c.y>=c.base-.0001)continue;
  top=Math.min(top,c.y);rim=c.y;empty=false;
 }
 r.top=top;r.rim=Math.max(top,rim);r.empty=empty;
}
function goal(c){return level===0?c.cap:level===1?c.low:c.base}
function prepare(){
 total=0;plan=[];
 for(const r of ribs){
  r.left=0;
  for(const c of r.cells)r.left+=Math.max(0,goal(c)-c.y);
  total+=r.left;
 }
 if(level===0){
  // Shave across the highest part first. The deep stock forward of
  // the windshield requires several more passes than the roof skin.
  const [roof,,lip,post]=profiles[car];
  plan.push([29,859,29],[post-15,859,43],[lip-30,859,48]);
  for(let n=0;n<6;n++)plan.push([29,post+35,rnd(32,47)]);
 }else{
  const widths=level===1?rnd(145,177):rnd(126,161);
  const strips=[];
  for(let x=29;x<858;){
   const to=Math.min(858,x+rnd(.83,1.14)*widths);
   strips.push([x,to,Infinity]);x=to;
  }
  if(level===2)strips.reverse();
  plan=strips;
  if(!squares){
   const passes=level===1?3:2;
   for(let i=0;i<passes;i++)plan.unshift([29,859,rnd(32,52)]);
  }
 }
 progress();
}
function rangeFor(r){return level===0?r.cells[0].cap:level===1?Math.max(...r.cells.map(c=>c.low)):r.foot}
function paint(){
 film.clearRect(0,0,W,H);
 const body=new Path2D(),cap=new Path2D();
 let i=0;
 while(i<ribs.length){
  if(ribs[i].empty){i++;continue}
  const a=i;
  while(i<ribs.length&&!ribs[i].empty)i++;
  const b=i-1;
  body.moveTo(ribs[a].x,ribs[a].foot);
  cap.moveTo(ribs[a].x,ribs[a].rim);
  for(let j=a;j<=b;j++){
   const r=ribs[j],rough=r.cut?r.rough:0;
   const y=r.top+rough;
   for(const path of [body,cap]){
    path.lineTo(r.x,y);path.lineTo(r.x+pitch,y);
   }
  }
  body.lineTo(ribs[b].x+pitch,ribs[b].foot);
  for(let j=b;j>=a;j--){
   const r=ribs[j];body.lineTo(r.x,r.foot);
   cap.lineTo(r.x+pitch,r.rim);cap.lineTo(r.x,r.rim);
  }
  body.closePath();cap.closePath();
 }
 film.save();film.clip(body);
 film.drawImage(texture,0,0,W,H);
 // Fresh facets catch window light. The vertical face retains its own
 // grain below the bevel, even as the exposed ledge descends.
 if(cleared||level){
  film.save();film.clip(cap);
  // Leave the original uncut surface undisturbed beyond the tool.
  film.beginPath();
  for(const r of ribs)if(r.cut&&!r.empty)film.rect(r.x,0,pitch,H);
  film.clip();
  // Faint shaving striations on the newly exposed top.
  film.drawImage(facets,0,0);
  // Fine parallel scrape marks follow the stroke and fade at the edges.
  for(const r of ribs){
   if(!r.cut||r.empty)continue;
   const h=r.rim-r.top;
   film.fillStyle=tint(96,.06+r.rough*.024);film.fillRect(r.x,r.top,pitch,h);
   const slope=(r.top-r.lastTop)/Math.max(1,h);
   film.fillStyle=tint(39,clamp(.055*slope,0,.15));film.fillRect(r.x,r.top,pitch,h);
   for(const z of [.075,.21,.24,.39,.61,.85]){
    film.fillStyle=z===.24?tint(43,.17):tint(99,.28);
    film.fillRect(r.x,r.top+z*h+r.rough*.45,pitch,1.4);
   }
  }
  film.restore();
  for(let j=0;j<ribs.length;j++){
   const r=ribs[j];if(!r.cut||r.empty)continue;
   const hi=Math.min(r.foot,r.rim)+r.rough*1.2;
   film.fillStyle=tint(93,.62);film.fillRect(r.x,hi-2,pitch,2);
   film.fillStyle=tint(94,.22);film.fillRect(r.x,hi,pitch,5);
   film.fillStyle=tint(38,.13);film.fillRect(r.x,hi+2,pitch,2);
   const other=ribs[j-1];
   if(other&&Math.abs(other.top-r.top)>12){
    const x=r.x,drop=other.top-r.top;
    film.fillStyle=tint(33,.3);
    film.fillRect(drop>0?x:x-8,Math.min(other.top,r.top),8,Math.abs(drop));
   }
  }
 }
 if(squares)marks();
 film.restore();
}
// Two scored bars in each shuffled group of five. A linked preview sets only the first.
let diamond=false,styles=[],squares=false,scoring=false,spacing,grooves,rows,scorer,lastSnap=-1;
function setupGrid(){
 if(!styles.length)styles=shuffle([true,true,false,false,false]);
 const first=new URLSearchParams(location.search).get('cut')||'curls';
 if(round===1&&(first==='squares'||first==='curls')){
  const scored=first==='squares';
  styles.splice(styles.indexOf(scored),1);styles.push(scored);
 }
 squares=styles.pop();scoring=squares;scorer=null;
 if(!squares)return;
 diamond=Math.random()<.55;spacing=pick([20,23,26]);
 grooves=[];
 for(let x=29+spacing;x<855;x+=spacing){
  const rib=ribs[Math.round((x-29)/pitch)];
  grooves.push({x,top:rib.top,end:rib.top,foot:rib.foot,mass:0});
 }
 rows=0;
}
function scorePass(point){
 const left=grooves.filter(g=>g.end<g.foot);
 if(!left.length){
  stroke={score:true,cross:true,t:0,d:1.63};return;
 }
 const target=point?left.reduce((a,b)=>Math.abs(a.x-point[0])<Math.abs(b.x-point[0])?a:b):left[0];
 const start=Math.floor(grooves.indexOf(target)/7)*7;
 const teeth=grooves.slice(start,start+7);
 stroke={score:true,teeth,t:0,d:rnd(.72,.91),from:Math.min(...teeth.map(g=>g.top)),to:Math.max(...teeth.map(g=>g.foot))};
}
function scoreTick(s,dt){
 s.t+=dt;
 const t=clamp(s.t/s.d),q=t*t*(3-2*t);
 if(s.cross){
  rows=Math.max(rows,q);
  const r=ribs[Math.round(q*(ribs.length-1))];
  scorer={x:r.x,y:(r.rim+r.top)/2,angle:Math.PI/2,n:6,step:(r.rim-r.top)/7};
 }else{
  const y=lerp(s.from,s.to,q),a=s.teeth;
  for(const g of a)g.end=t===1?g.foot:clamp(y,g.end,g.foot);
  scorer={x:(a[0].x+a.at(-1).x)/2,y,angle:0,n:a.length,step:spacing};
 }
 if(t>.05&&t<.95)rub(scorer.x,false,.26);
 const scored=grooves.reduce((sum,g)=>sum+(g.end-g.top)/(g.foot-g.top),0);
 bars[0].style.width=(20*(scored+rows*7)/(grooves.length+7))+'%';
 paint();
 if(t===1){
  stroke=null;waiting=.045;
  if(s.cross){scorer=null;scoring=false;implement="Blade";waiting=.45;ui()}
 }
}
function marks(){
 const path=new Path2D();
 for(const g of grooves){
  if(g.end<=g.top)continue;
  const r=ribs[Math.round((g.x-29)/pitch)];
  if(r.empty)continue;
  const lean=.95*Math.sin(g.x*.17);
  path.moveTo(g.x,r.top);path.lineTo(g.x+lean,Math.min(g.end,r.rim));
  path.lineTo(g.x-lean,g.end);
 }
 for(let k=1;k<7;k++){
  let gap=true,last=0;
  for(let i=0;i<rows*(ribs.length-1);i+=2){
   const r=ribs[i],y=lerp(r.top,r.rim,k/7);
   if(r.empty||r.rim-r.top<8){gap=true;continue}
   if(gap||Math.abs(last-y)>9)path.moveTo(r.x,y);else path.lineTo(r.x,y);
   gap=false;last=y;
  }
 }
 // The scoring pass leaves crossing incisions on the upright face.
 if(rows){

  film.save();
  film.beginPath();
  for(const r of ribs)if(!r.empty)film.rect(r.x,r.rim,pitch,Math.max(0,r.foot-r.rim));
  film.clip();film.beginPath();film.rect(29,0,rows*829,H);film.clip();
  const cross=new Path2D();
  for(let y=40;y<1280;y+=spacing*1.23){
   cross.moveTo(0,y);cross.lineTo(900,y+(diamond?-.44:.055)*900);
  }
  film.strokeStyle=tint(26,.41);film.lineWidth=1.8;film.stroke(cross);
  film.translate(0,1.8);film.strokeStyle=tint(93,.42);film.stroke(cross);film.restore();
 }
 film.save();film.translate(1.7,.9);film.lineWidth=2.1;film.strokeStyle='#fff8d99c';film.stroke(path);
 film.translate(-1.7,-.9);film.lineWidth=2.15;film.strokeStyle=tint(22,.47);film.stroke(path);
 film.restore();
}
function comb(p){
 ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.angle);
 const w=p.step*p.n/2+5;
 const steel=ctx.createLinearGradient(-w,0,w,0);
 ['#766353','#ddd3bf','#9d887a','#fff7e6','#786d63'].forEach((c,i)=>steel.addColorStop(i/4,c));
 const part=(x,y,b,h,r,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.roundRect(x,y,b,h,r);ctx.fill()};
 part(-27,-145,54,51,12,'#64371f');
 part(-29,-148,58,37,5,'#bc8849');
 for(let i=0;i<p.n;i++){
  const x=(i-(p.n-1)/2)*p.step;
  part(x-3,-92,6,93,2,'#584c43');part(x-3,-91,3,90,1,'#fcf1df');
 }
 part(-w,-117,w*2,52,9,steel);part(-w,-71,w*2,4,2,'#fff1da');
 ctx.restore();
}
// Accumulate each scored column independently so a partial swipe cannot create extra soap.
function dice(r,amount,face,dir){
 const g=grooves[clamp(Math.floor((r.x-29)/spacing),0,grooves.length-1)];
 g.mass+=amount*pitch/depth;
 const portion=spacing*spacing*.38;
 while(g.mass>=portion){
  g.mass-=portion;
  const chip=Math.random()<.33;
  const crumbs=portion*rnd(.06,.16);
  fly(g.x-spacing/2+rnd(-8,8),face,rnd(2,9),false,null,crumbs);
  fly(g.x-spacing/2+rnd(-3,3),face+rnd(-17,17),spacing*rnd(.64,1.24),false,null,portion-crumbs);
  const o=flakes.at(-1);
  o.cube=!chip;o.a=(diamond?-.44:0)+rnd(-.22,.22);o.ratio=chip?.47:Math.random()<.13?1.29:rnd(.81,1.04);
  o.delay=rnd(.14,.39);
  o.lane=rnd(-.98,.98);o.lift=rnd(3,60);o.duration=o.delay;
  o.vx=rnd(-90,90)-dir*rnd(20,83);o.vy=rnd(-117,3);
  o.spin=rnd(-7,7);
  if(clock-lastSnap>.064){grain('break',r.x,.024,rnd(.76,1.24));lastSnap=clock}
 }
}
function cubeFace(g,o){
 if(diamond)g.transform(1,0,.28,1,0,0);
 const d=.16+.11*Math.cos(o.tilt+o.a);
 g.fillStyle=tint(43);g.beginPath();g.moveTo(-.46,.36);g.lineTo(.42,.36);g.lineTo(.55,.36+d);g.lineTo(-.32,.36+d);g.fill();
 g.fillStyle=tint(56);g.beginPath();g.moveTo(.42,-.47);g.lineTo(.55,d-.47);g.lineTo(.55,d+.36);g.lineTo(.42,.36);g.fill();
 g.fillStyle=o.c;g.beginPath();g.roundRect(-.46,-.47,.88,.84,.066);g.fill();
 g.fillStyle='#fff5dcaa';g.fillRect(-.42,-.45,.78,.064);g.fillRect(-.44,-.39,.048,.67);
}
function enter(){
 oldFrame=null;if(level<0&&round>1){prev.getContext('2d').drawImage(canvas,0,0);oldFrame=prev}
 level++;age=0;waiting=.75;stroke=tip=holding=null;cleared=0;if(!level){flakes=[];dust=[]}ending=0;
 if(level===0){
  outline=new Path2D(models[car][0]);releasedCount=releasedCubes=removedMass=landedMass=0;
 }
 implement=level===3?'Fan brush':'Blade';
 if(level<3){
  if(!level){
   makeBar();setupGrid();findPockets();
   barVolume=ribs.reduce((v,r)=>v+r.cells.reduce((a,c)=>a+c.base-c.start,0),0)*pitch/depth;
  }
  if(!level){prepareHand();if(scoring)implement='Scoring comb'}
  sweepAt=rnd(.36,.7);
  prepare();paint();
 }else if(level===3){
  total=Math.max(1,dust.length);
  if(!dust.length)endCut();
 }else{
  total=1;cleared=1;
  if(deck.length)load(deck.at(-1)).catch(()=>{});
 }
 ui();progress();
}
function progress(){bars.forEach((b,i)=>b.style.width=(i<level?100:i===level?(squares&&!level&&!scoring?20+80*cleared/total:cleared/total*100):0)+'%')}
// Each ribbon is a strip rolled around an axis parallel to the edge.
// The leading end winds inward while new material feeds in at the heel.
let attached=[],falling=[],lastBite=-1,contact=null,crackle=-1;
function startRoll(lane,width){
 const radius=implement==='Rasp'?rnd(8,13):rnd(30,47);
 const limit=implement==='Rasp'?rnd(2.2,4.8):(Math.random()<.43?rnd(2.65,4.9):rnd(5.8,9.8));
 return {lane,width,mass:0,radius,limit,arc:0,tint:rnd(-15,15),bias:rnd(-.68,-.42),
  pitch:rnd(.48,.88),seed:rnd(0,20),speed:rnd(2.35,3.07),thick:rnd(1.8,3.1)};
}
function seat(r,p){
 const offset=r.lane*p.r;
 r.angle=p.angle;r.x=p.x+offset*Math.cos(p.angle);r.y=p.y+offset*Math.sin(p.angle);
}
function feed(p,volume){
 if(contact&&Math.hypot(p.x-contact.x,p.y-contact.y)>128)release();
 if(!attached.length){
  const n=implement==='Rasp'?3:p.r<48||Math.random()<.82?1:2;
  for(let k=0;k<n;k++)attached.push(startRoll((2*k+1)/n-1,2*p.r/n*rnd(.39,.76)));
 }
 contact=p;lastBite=clock;
 // Convert excavated cross section to strip travel, independent of fps.
 const travel=volume*pitch/(depth*Math.max(32,p.r*1.03));
 for(let i=0;i<attached.length;i++){
  let r=attached[i];seat(r,p);r.mass+=volume*pitch/depth/attached.length;
  r.arc+=travel*r.speed/(r.radius*(1-.043*r.arc));
  if(r.arc>=r.limit){
   r.arc=r.limit;detach(r);
   attached[i]=startRoll(r.lane,r.width);
   seat(attached[i],p);
  }
 }
}
function detach(r){
 if(!r.mass)return;
 if(r.arc<.51){fly(r.x,r.y,Math.min(22,Math.sqrt(r.mass)),false,null,r.mass);return}
 const s=Math.sin(r.angle),c=Math.cos(r.angle);
 const kick=rnd(22,77);
 const intact=r.arc>4.7&&Math.random()<(implement==='Blade'?.49:.24);
 falling.push({...r,from:0,to:r.arc,spin:rnd(-4.3,4.3),tilt:0,tumble:rnd(-3,3),
  vx:-s*kick+rnd(-64,64),vy:c*kick-rnd(28,79),time:0,
  floor:Math.random(),intact,split:rnd(.22,.42),life:rnd(.49,.76),broken:false});
 if(clock-crackle>.08){
  grain('break',r.x,rnd(.014,.026),rnd(.65,.99));crackle=clock;
 }
}
function release(){
 for(const r of attached)detach(r);
 attached=[];contact=null;
}
// Cross sections follow a tapering spiral, with two independent rough edges.
function section(r,t){
 const radius=r.radius*(1-.063*t)*(1+.018*Math.sin(3*t+r.seed));
 const u=Math.sin(t),v=Math.cos(t),a=t+r.seed;
 const z=r.radius-radius*v;
 const x=z*r.bias+1.2*Math.sin(a*3);
 const y=-radius*u+z*r.pitch-9*clamp(t/1.45);
 const w=r.width*(1-.28*t/r.limit)*(.94+.06*Math.sin(3*t+r.seed))*(1-.32*clamp((t-r.arc+.83)/.83));
 const l=x-.49*r.width+2.5*Math.sin(a*5.2)+1.37*Math.sin(13*a),h=l+w+2.4*Math.sin(a*6.5);
 const skew=.062*Math.sin(a*.67)+.022*Math.sin(a*4.3);
 return [l,y-skew*w,h,y+skew*w,z];
}
function ribbon(r){
 if(r.arc<.04)return;
 ctx.save();ctx.translate(r.x,r.y);ctx.rotate(r.angle);
 if(r.tilt)ctx.scale(.72+.28*Math.cos(r.tilt*2),1);
 const start=r.from||0,end=r.to||r.arc;
 const strips=[],n=Math.ceil((end-start)*5.6);
 let a=section(r,start);
 for(let j=1;j<=n;j++){
  const t=lerp(start,end,j/n),b=section(r,t);
  strips.push({a,b,t,z:a[4]+b[4]});a=b;
 }
 // Draw the near wall last so the inside stays shaded.
 strips.sort((p,q)=>p.z-q.z);
 for(const {a,b,t} of strips){
  const lit=clamp(.6-.46*Math.cos(t)+.36*Math.sin(t-r.angle)-.038*t);
  const shift=r.tint*.15;
  const light=60+lit*28+r.tint*.22+Math.min(4,t)+1.7*Math.sin(t*24+r.seed);
  ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(a[2],a[3]);ctx.lineTo(b[2],b[3]);ctx.lineTo(b[0],b[1]);ctx.closePath();
  const shade=ctx.createLinearGradient(a[0],a[1],a[2],a[3]);
  shade.addColorStop(0,tint(light-4,1,shift));
  shade.addColorStop(.62,tint(light+3,1,shift));
  shade.addColorStop(1,tint(light-6,1,shift));
  ctx.fillStyle=ctx.strokeStyle=shade;
  ctx.lineWidth=1.1;ctx.stroke();ctx.fill();
  ctx.beginPath();ctx.moveTo(a[2],a[3]);ctx.lineTo(b[2],b[3]);
  ctx.strokeStyle=tint(light+5);ctx.lineWidth=r.thick;ctx.stroke();
  ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);
  ctx.strokeStyle=tint(light-14,1,-5);ctx.lineWidth=1.8;ctx.stroke();
 }
 // The exposed spiral lip and a hairline of transmitted light.
 ctx.beginPath();
 for(let i=0;i<=n;i++){
  const [x,y]=section(r,lerp(start,end,i/n));
  ctx.lineTo(x,y);
 }
 if(start===0&&end>4.1){
  const core=ctx.createRadialGradient(-r.width*.5+r.radius*r.bias,-9+r.radius*r.pitch,1,-r.width*.5+r.radius*r.bias,-9+r.radius*r.pitch,r.radius);
  core.addColorStop(0,tint(26));core.addColorStop(.69,tint(48));core.addColorStop(1,tint(70));
  ctx.fillStyle=core;ctx.fill('evenodd');
 }
 ctx.lineWidth=r.thick+1.5;ctx.strokeStyle=tint(36);ctx.stroke();
 ctx.lineWidth=r.thick;ctx.strokeStyle=tint(86);ctx.stroke();
 ctx.lineWidth=.8;ctx.strokeStyle='#fff6e7bb';ctx.stroke();
 ctx.restore();
}
function crumble(r,impact){
 const a=Math.cos(r.angle),b=Math.sin(r.angle);
 const weight=r.mass;
 const count=clamp(Math.ceil(weight/94),1,32);
 for(let i=0;i<count;i++){
  const [l,u,h,v]=section(r,rnd(r.from,r.to)),q=Math.random();
  const x=lerp(l,h,q),y=lerp(u,v,q);
  const size=clamp(Math.sqrt(weight/count)*rnd(.8,1.86),3,29);
  fly(r.x+x*a-y*b,r.y+x*b+y*a,size,false,pick(colors),weight/count);
  const o=flakes.at(-1);
  o.delay=0;o.vx+=r.vx*.65;o.vy=(impact?-rnd(48,150):r.vy*.87+rnd(-80,40));
  o.ratio=rnd(.37,.92);o.spin+=r.spin;
 }
 if(clock-crackle>.052){grain('break',r.x,.018,rnd(.9,1.35));crackle=clock}
}
// Front edge of the open hand in carving coordinates. The support band
// lies between the foot of the bar and the curved edge of the palm.
function palmEdge(x){
 // The little finger lifts the outside edge that catches falling chips.
 const lift=clamp((x-650)/350)*bend[3]*120;
 return 1112-.00031*(x+55)**2-.04*x-lift;
}
function palmSurface(x,lane){
 if(x< -122||x>1020)return Infinity;
 const top=x<22?565:x>863?513:baseAt(x)+12;
 const edge=palmEdge(x);
 return lerp(top,edge,.19+lane*.61);
}
function catchPalm(o,before,roll){
 if(o.passed||o.brush||o.vy<=0||level>2)return false;
 const reach=roll?o.radius*.78:o.size*.23;
 const y=palmSurface(o.x,o.floor)-reach;
 if(o.y<y||before>y+9)return false;
 o.passed=true;
 if(Math.random()>(roll?.78:.18))return false;
 o.y=y;o.rest=rnd(roll?1.15:.4,roll?3.9:2.3);
 o.touch=clock;o.glide=clamp(o.vx*.35,-65,65);o.vy=0;
 if(clock-impactTime>.082){
  grain('land',o.x,roll?.011:.006,rnd(.51,.84));impactTime=clock;
 }
 return true;
}
function onSkin(o,dt,roll){
 if(!o.rest)return false;
 const age=clock-o.touch,weight=Math.exp(-age*10);
 o.rest-=dt;
 if(level===3)o.rest=Math.min(o.rest,Math.max(0,o.floor*1.8+.42-age*.12));
 // Lose static friction, then slide down the palm before dropping.
 const slip=clamp(1-o.rest/.38);
 const spin=(o.glide*weight-60*slip)*dt;
 o.x+=spin;
 if(roll)o.angle+=(spin-100*slip*dt)/o.radius;
 else o.a+=spin/o.size;
 const y=palmSurface(o.x,o.floor)-(roll?o.radius*.78:o.size*.23);
 if(o.rest>0&&Number.isFinite(y)){
  o.y=lerp(o.y,y,Math.min(1,dt*10))-Math.sin(clamp(age/.13)*Math.PI)*dt*95;
  o.y=lerp(o.y,palmEdge(o.x),slip*slip*Math.min(1,dt*23));
  return true;
 }
 o.rest=0;o.vx=rnd(-85,-36);o.vy=rnd(120,230);o.spin*=.62;
 return false;
}
function sweepPalm(x,y,radius,air){
 for(const o of [...falling,...flakes]){
  if((!o.rest&&!o.shelf)||Math.hypot(o.x-x,o.y-y)>radius*(air?1.6:1))continue;
  o.shelf=null;o.rest=0;o.vx=(o.x<x?-1:1)*rnd(90,air?380:185);o.vy=rnd(-120,-28);
 }
}
function advanceRolls(dt){
 if(contact&&(!tip||clock-lastBite>(holding?.16:.074)||(!stroke&&!holding)))release();
 const next=[];
 for(const r of falling){
  if(onSkin(r,dt,true)){next.push(r);continue}
  const before=r.y;
  r.time+=dt;r.angle+=dt*r.spin;r.tilt+=dt*r.tumble;
  r.vy+=1510*dt;r.y+=r.vy*dt;r.x+=r.vx*dt;
  if(r.intact){
   if(catchPalm(r,before,true)){next.push(r);continue}
   if(r.y>(H-originY)/scaleBar+120){landedMass+=r.mass;releasedCount++;continue}
   next.push(r);continue;
  }
  const impact=r.y>=palmSurface(r.x,r.floor)&&r.vy>0;
  if(impact||r.time>=r.life){crumble(r,impact);continue}
  if(!r.broken&&r.time>=r.split){
   const middle=r.arc*rnd(.38,.62);
   // Both fragments inherit the parent's exact pose at fracture.
   for(const dir of [-1,1]){
    const f={...r,mass:r.mass*(dir<0?middle/r.arc:1-middle/r.arc),broken:true,from:dir<0?0:middle,to:dir<0?middle:r.arc,
     vx:r.vx+dir*rnd(54,98),vy:r.vy+rnd(-55,48),spin:r.spin+dir*rnd(2,6)};
    if(dir<0)crumble(f,false);
    else next.push(f);
   }
  }else{
   if(r.broken&&r.to-r.from>1.6&&Math.random()<dt*15){
    // Erode from the cracked end before the remaining strip fails.
    const crack=Math.min(r.to,r.from+rnd(.31,.84));
    const mass=r.mass*(crack-r.from)/(r.to-r.from);
    crumble({...r,to:crack,mass},false);r.mass-=mass;
    r.from=crack;
   }
   next.push(r);
  }
 }
 falling=next;
}

function fly(x,y,size,brush,c,mass=0){
 const dir=x<W/2?-1:1;
 // Keep each chip's fracture lines fixed through the tumble and landing.
 const shape=size<4?null:[rnd(-.19,.22),rnd(.17,.51),rnd(-.4,.13),rnd(.19,.56),rnd(.02,.43)];
 flakes.push({x,y,mass,size,ratio:rnd(.28,.84),c:c||pick(colors),a:rnd(-3,3),shape,
 vx:rnd(-100,100)+dir*rnd(16,110),vy:rnd(-148,5),spin:rnd(-9,9),bounce:0,
 delay:brush?0:rnd(.025,.132),brush,jitter:rnd(-17,36),floor:rnd(0,1),tilt:rnd(0,6.28)});
}
// The counter is below the frame. Count released soap only after it
// has passed the palm and left the visible field, including the wide view.
function landing(o){
 if(o.y<(H-originY)/scaleBar+34)return false;
 if(clock-impactTime>.054&&o.size>6){
  grain('land',o.x,.005,rnd(.78,1.17));impactTime=clock;
 }
 landedMass+=o.mass;releasedCount++;if(o.cube)releasedCubes++;return true;
}
function brushAt(x,y,radius){
 if(ending)return;
 const air=implement==='Leaf blower',fine=implement==='Detail brush',dir=x<450?-1:1;

 sweepPalm(x,y,radius,air);
 // A puff carries free chips as well as the debris resting on the hand.
 if(air)for(const o of [...flakes,...falling]){
  const dx=o.x-x,dy=o.y-y;
  if(o.delay>0||o.rest||dy< -36||dy>320||Math.abs(dx)>70+dy*.5)continue;
  o.vx=lerp(o.vx,clamp(dx*4+dir*165,-530,530),.32);
  o.vy=Math.max(o.vy,210);o.passed=true;
 }
 for(let i=dust.length-1;i>=0;i--){
  const p=dust[i],dx=p.x-x,dy=p.y-y;
  if(air?(dy< -40||dy>radius*1.25||Math.abs(dx)>55+dy*.58):dx*dx+dy*dy>radius*radius)continue;
  p.grip-=fine?1.5:air?.17:.48;
  if(p.grip>0)continue;
  dust.splice(i,1);fly(p.x,p.y,p.size,true,p.c,p.mass);
  const o=flakes.at(-1);
  Object.assign(o,{cube:p.cube,shape:p.shape,ratio:p.ratio,a:p.a,tilt:p.tilt});
  if(air){o.vx=dx*3+dir*rnd(75,190);o.vy=rnd(110,260);o.spin*=2}
  else if(fine){o.vx*=.52;o.vy*=.48}
  if(level===3){cleared++;progress()}
 }
 rub(x,true);
 if(level===3&&!dust.length)endCut();
}
function endCut(){
 if(squares&&level<3)for(const g of grooves){
  if(g.mass>0)fly(g.x,ribs[Math.round((g.x-29)/pitch)].top,Math.min(12,Math.sqrt(g.mass)),false,null,g.mass);
  g.mass=0;
 }
 if(chipDebt>0){fly(tip?.x??450,tip?.y??720,Math.sqrt(chipDebt),false,null,chipDebt);chipDebt=0}
 release();ending=1.1;holding=null;stroke=null;cleared=total;progress();
}
const chipShare=()=>implement==='Rasp'?.91:implement==='Chisel'?.52:.28;
function cut(x,y,r,sweep){
 if(ending||level>=4)return;
 if(cleaning()){brushAt(x,y,r);return}
 if(scoring)return;
 let removed=0,cx=0,cy=0,free=0;
 for(const rib of ribs){
  if(rib.left<.00001)continue;
  if(sweep&& (rib.x<sweep.x0||rib.x>=sweep.x1))continue;
  if(!sweep&&(Math.abs(x-rib.x)>r||y<rib.top-22||y>rib.foot+25))continue;
  const old=rib.top;
  let amount=0;
  for(let k=0;k<depth;k++){
   const c=rib.cells[k],z=k/(depth-1);
   const target=goal(c);
   if(target<=c.y)continue;
   let limit;
   if(sweep&&sweep.dir){
    const dist=(x-rib.x)*sweep.dir;
    const run=clamp((dist+32-z*25)/44);
    const advance=run*run*(3-2*run);
    const taper=squares?1-.08*z:1+(z-.5)*sweep.skew+.115*Math.sin(rib.x*.014+sweep.phase);
    const feather=squares?1:clamp(Math.min(sweep.x0<=29?90:rib.x-sweep.x0+6,
     sweep.x1>=857?90:sweep.x1-rib.x+6)/65);
    limit=c.before+sweep.bite*advance*taper*(.18+.82*feather);
   }else if(sweep){
    limit=y-38*(1-z)+rib.rough+3*Math.sin(rib.x*.095);
    if(implement==='Rasp')limit=Math.min(c.before+128,limit);
   }else{
    // A drag can only remove one chip depth per point per gesture.
    const bite=implement==='Rasp'?23:implement==='Chisel'?79:level===0?43:74;
    const bevel=clamp((r-Math.abs(x-rib.x))/Math.min(21,r*.48));
    limit=Math.min(c.before+bite*bevel,y+18-z*12);
   }
   const delta=clamp(limit-c.y,0,target-c.y);
   amount+=delta;c.y+=delta;
  }
  if(!amount)continue;
  removed+=amount;rib.left=Math.max(0,rib.left-amount);
  rib.lastTop=old;rib.cut++;measure(rib);
  cx+=amount*rib.x;
  cy+=amount*Math.min(rib.foot,(rib.top+rib.rim)*.5);
  const loose=amount-retain(rib,amount,old);free+=loose;
  if(squares){
   dice(rib,loose,(old+rib.rim)*.5,sweep?.dir||0);continue;
  }
  const fraction=chipShare();
  chipDebt+=loose*pitch/depth*fraction;
  const face=Math.min(rib.foot,lerp(old,rib.top,.7)+rnd(0,14));
  const portion=implement==='Rasp'?37:76;
  while(chipDebt>=portion){
   chipDebt-=portion;
   const size=Math.sqrt(portion)*rnd(.62,1.91);
   fly(rib.x+rnd(-6,6),face,size,false,null,portion);
  }
 }
 if(removed){
  // Snap narrow remnants between completed strips. Charge the fragments
  // to those same cells so the blade cannot remove the same soap twice.
  if(level&&!squares){
   for(let i=0;i<ribs.length;){
    if(ribs[i].left<=.00001){i++;continue}
    const first=i;
    while(i<ribs.length&&ribs[i].left>.00001)i++;
    if(i-first>7||i===ribs.length&&first===0)continue;
    for(let k=first;k<i;k++){
     const r=ribs[k],old=r.top,amount=r.left;
     for(const cell of r.cells)cell.y=goal(cell);
     r.lastTop=old;r.cut++;r.left=0;measure(r);
     const volume=(amount-retain(r,amount,old))*pitch/depth;
     const n=Math.ceil(volume/197);
     for(let j=0;j<n;j++)fly(r.x,lerp(old,r.top,(j+.5)/n),Math.sqrt(volume/n)*rnd(1.1,2.1),false,null,volume/n);
     cleared+=amount;removedMass+=amount*pitch/depth;
    }
   }
  }
  const horizontal=sweep&&sweep.dir;
  const p={x:cx/removed,y:cy/removed,
   angle:horizontal?1.27:.72,r};
  // Use the actual advancing cut surface, including on finger drags.
  if(!sweep){
   p.x=clamp(p.x,r*.48,W-r*.48);
   if(holding?.direction)p.angle=1.27;
  }
  removedMass+=removed*pitch/depth;
  if(squares){contact=p;lastBite=clock}
  else feed(p,free*(1-chipShare()));
  rub(x,false,clamp(removed/(depth*700),.28,1));
  cleared+=removed;progress();paint();
  if(total-cleared<.001)endCut();
 }
}
function capture(){
 release();
 for(const r of ribs)for(const c of r.cells)c.before=c.y;
}
function choose(userPoint){
 if(level>=4||!ready||ending)return;
 if(scoring&&(auto||!cleaning())){implement='Scoring comb';tools();scorePass(userPoint);return}
 const early=level<3&&auto&&cleared>total*sweepAt&&dust.length>=5;
 if(early)sweepAt=Infinity;
 if(auto){
  const next=early?(level===1?'Leaf blower':pick(cleaners)):level===3?(dust.length>total*.65?'Leaf blower':dust.length>total*.24?'Fan brush':'Detail brush'):level===0||squares?'Blade':(plan.length?pick(['Chisel','Blade','Blade','Rasp']):'Blade');
  if(implement!==next){implement=next;tools()}
 }
 if(cleaning()){
  const targets=dust.length?dust:[...flakes,...falling].filter(o=>o.rest||o.shelf);
  let p=pick(targets)||{x:450,y:520};
  if(userPoint&&targets.length)p=targets.reduce((a,b)=>Math.hypot(a.x-userPoint[0],a.y-userPoint[1])<Math.hypot(b.x-userPoint[0],b.y-userPoint[1])?a:b);
  const air=implement==='Leaf blower',angle=air?0:rnd(-1.18,1.18),length=reach()+76,dx=Math.cos(angle)*length,dy=Math.sin(angle)*length;
  if(air)p={x:clamp(p.x,95,805),y:p.y-87};
  stroke={a:[p.x-dx,p.y-dy],b:[p.x+dx,p.y+dy],r:reach(),t:0,d:rnd(.68,.92),curve:rnd(-15,15),brush:true};
  return;
 }
 const open=ribs.filter(r=>r.left>.00001);
 if(!open.length){endCut();return}
 if(squares){
  const focus=userPoint?open.reduce((a,b)=>Math.abs(a.x-userPoint[0])<Math.abs(b.x-userPoint[0])?a:b):null;
  const group=focus?open.filter(o=>Math.abs(o.x-focus.x)<reach()*2):open;
  const x0=group[0].x,x1=group.at(-1).x+pitch,dir=-1;
  const a=x1+32,b=x0-44;
  capture();
  stroke={a:[a,0],b:[b,0],x0,x1,dir,bite:implement==='Rasp'?24:spacing*rnd(1.72,2.12),t:0,d:.44+(x1-x0)/590,r:reach()*.74,curve:0};
  return;
 }
 let band,group;
 if(!userPoint)while(plan.length){
  band=plan.shift();group=open.filter(r=>r.x>=band[0]&&r.x<band[1]);
  if(group.length)break;
 }
 if(!group?.length){
  const center=userPoint?open.reduce((a,b)=>Math.abs(userPoint[0]-a.x)<Math.abs(userPoint[0]-b.x)?a:b):open[0];
  const width=level===0?reach()*2:reach();
  band=[center.x-width,center.x+width,level===0?68:Infinity];
  group=open.filter(r=>r.x>=band[0]&&r.x<band[1]);
 }
 let [x0,x1,bite]=band;
 if(level&&!Number.isFinite(bite)&&x1-x0>reach()*2+17){
  plan.unshift([x0+reach()*2,x1,bite]);x1=x0+reach()*2;group=group.filter(r=>r.x<x1);
  if(!group.length){waiting=0;return}
 }
 const skim=Number.isFinite(bite);
 if(implement==='Rasp')bite=24;
 const left=group[0].x,right=group.at(-1).x;
 capture();
 const dir=-1;
 if(level===0||skim){
  const a=right+48,b=left-58;
  stroke={a:[a,0],b:[b,0],x0,x1,dir,bite,t:0,d:.58+(right-left)/rnd(395,478),r:reach()*1.09,curve:rnd(-9,9),skew:rnd(.14,.31),phase:rnd(0,6)};
 }else{
  const center=(left+right)/2;
  stroke={a:[center,Math.min(...group.map(r=>r.top))-9],b:[center,Math.max(...group.map(rangeFor))+46],x0,x1,t:0,d:rnd(.71,.96),r:Math.max(27,(right-left)/2+4),curve:0};
 }
}
function trace(a,b,r){
 const n=Math.max(1,Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/Math.min(42,r*.74)));
 for(let i=1;i<=n;i++)cut(lerp(a[0],b[0],i/n),lerp(a[1],b[1],i/n),r);
}
function speck(o,g=ctx){
 g.save();g.translate(o.x,o.y);g.rotate(o.a);
 const thick=o.tilt?Math.abs(Math.sin(o.tilt+o.a)):.8;
 g.scale(o.size,o.size*o.ratio*(.58+thick*.54));
 if(o.cube){cubeFace(g,o);g.restore();return}
 const [peak,heel,notch,base,split]=o.shape||[.09,.35,-.19,.45,.21];
 g.beginPath();g.moveTo(-.5,-.3);g.lineTo(peak,-.56);g.lineTo(.51,notch);
 g.lineTo(heel,base);g.lineTo(-.42,split);g.closePath();
 g.fillStyle=tint(44);g.fill();
 g.translate(0,-.18);g.fillStyle=o.c;
 g.beginPath();g.moveTo(-.5,-.3);g.lineTo(peak,-.56);g.lineTo(.51,notch);
 g.lineTo(heel,base);g.lineTo(-.42,split);g.closePath();g.fill();
 g.beginPath();g.moveTo(-.5,-.3);g.lineTo(peak,-.56);g.lineTo(.51,notch);
 g.lineTo(peak*.5,-.24);g.fillStyle='#fff9df94';g.fill();
 g.restore();
}
const grit=Array.from({length:150},()=>[rnd(-75,75),Math.pow(Math.random(),3)*67,rnd(.38,2.5)]);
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
 if(p.brush&&implement==='Leaf blower'){
  ctx.scale(.5,1);
  ctx.save();ctx.shadowColor='transparent';
  for(let j=-3;j<=3;j++){
   const t=(clock*2.4+j*.23+2)%1;
   const h=24+137*t,l=j*9*(1+2*t);
   ctx.strokeStyle='rgba(255,247,225,'+(.46*Math.sin(t*Math.PI))+')';
   ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(l,h);
   ctx.quadraticCurveTo(l+j*2,h+14,l+j*6+Math.sin(j*2+clock*12)*5,h+32);ctx.stroke();
  }
  ctx.restore();
  slab(87,-480,248,60,['#2c2520','#a67345','#ddaa72','#593e31','#241c19']);
  ctx.shadowColor='transparent';
  slab(76,-418,117,30,['#171615','#625d58','#302c29','#151413']);
  for(let i=0;i<6;i++)slab(49,-404+15*i,7,3,['#171516','#090808','#40372f']);
  slab(42,-270,260,15,['#161312','#595451','#383330','#141314']);
  slab(55,-38,40,9,['#1d1b1a','#716960','#282422','#14110e']);
  ctx.restore();return;
 }
 slab(29,-216,43,7,wood);ctx.shadowBlur=0;ctx.shadowColor='transparent';
 if(p.brush){
  const fine=implement==='Detail brush';
  slab(63,-221,101,28,wood);
  for(let i=0;i<220;i++){
   const x=((i*41)%221)/220-.5;
   ctx.strokeStyle=['#633c24','#d5a571','#a26b3b','#80512b','#e1be8d','#70452c'][i%6];
   ctx.lineWidth=2.4;ctx.beginPath();ctx.moveTo(x*112,-126);
   ctx.quadraticCurveTo(x*119,-40,x*(fine?91:151)+Math.sin(p.y*.046)*10,15-Math.sin(i*31)*9-(fine?Math.abs(x)*69:0));ctx.stroke();
  }
  slab(65,-176,70,6,gold);
 }else{
  slab(15,-193,102,5,['#584840','#f2dec9','#897066']);
  slab(38,-191,38,9,gold);
  // The last millimetres are a honed bevel, with a contact shadow
  // confined to the steel edge and warm reflections above it.
  if(contact){
   ctx.fillStyle='rgba(75,32,11,.42)';ctx.shadowColor='#632f1699';ctx.shadowBlur=6;
   ctx.fillRect(-77,0,154,4);ctx.shadowColor='transparent';
  }
  ctx.beginPath();ctx.moveTo(-78,0);ctx.lineTo(implement==='Chisel'?-77:-55,-133);ctx.lineTo(implement==='Chisel'?77:55,-133);ctx.lineTo(78,0);ctx.closePath();
  ctx.fillStyle=gradient(78,['#665b52','#c2b7aa','#f5eee3','#b2a99f','#948475','#746557','#ddccbb']);ctx.fill();
  ctx.save();ctx.clip();
  const reflection=ctx.createLinearGradient(0,-64,10,0);
  reflection.addColorStop(0,'#fff5ea00');reflection.addColorStop(1,tint(66,.44));
  ctx.fillStyle=reflection;ctx.fillRect(-78,-65,156,66);
  for(let i=1;i<47;i++){
   ctx.fillStyle=i%3?'#5c483912':'#fff8e927';
   ctx.fillRect(-78,-i*2.81,156,.66);
  }
  ctx.fillStyle=gradient(78,['#fffdf6','#b29c83','#79614e','#f9d5b4','#faf1df']);
  ctx.fillRect(-78,-11,156,11);ctx.fillStyle='#fff9df';ctx.fillRect(-78,-2,156,2);
  if(clock-lastBite<1.6&&lastBite>=0){
   ctx.globalAlpha=clamp(1-(clock-lastBite)/1.6);
   for(const [x,y,d] of grit){
    ctx.fillStyle=tint(36,.41);ctx.fillRect(x+1,-y-1,d*1.8,d);
    ctx.fillStyle=tint(94,.94);ctx.fillRect(x,-y-2,d*1.8,d);
   }
   ctx.globalAlpha=1;
  }
  if(implement==='Rasp'){
   for(let j=0;j<7;j++)for(let k=-4;k<5;k++){
    const x=k*16+j%2*8,y=-21-j*16;
    ctx.fillStyle='#403832';ctx.beginPath();ctx.ellipse(x,y,5,3,0,0,7);ctx.fill();
    ctx.fillStyle='#fff7dd';ctx.fillRect(x-4,y+3,9,2);
   }
  }
  ctx.restore();
 }
 ctx.restore();
}
// Travel above the work before the edge contacts the next strip. The
// approach is separate from cutting time so it never removes extra soap.
function approach(s,dt){
 if(s.inPlace)return false;
 if(!s.arrival){
  let to;
  if(s.score){
   const r=ribs[0];
   to=s.cross?{x:r.x,y:(r.rim+r.top)/2,n:6,step:(r.rim-r.top)/7,angle:Math.PI/2}:
    {x:(s.teeth[0].x+s.teeth.at(-1).x)/2,y:s.from,n:s.teeth.length,step:spacing,angle:0};
  }else{
   const x=s.a[0],r=ribs[clamp(Math.round((x-29)/pitch),0,ribs.length-1)];
   to={x,y:s.dir?(r.top+r.rim)/2+9:s.a[1],angle:s.dir?1.27:.72,r:s.r,brush:s.brush};
  }
  const from=(s.score?scorer:tip)||{x:to.x+302,y:-440,angle:to.angle,r:to.r};
  s.arrival={from,to,time:0,duration:clamp(Math.hypot(to.x-from.x,to.y-from.y)/1900,.24,.51)};
 }
 const m=s.arrival,a=m.from,b=m.to;
 const u=clamp((m.time+=dt)/m.duration),t=u*u*(3-2*u),lift=Math.sin(Math.PI*u);
 const p={...b,x:lerp(a.x,b.x,t)+47*lift,y:lerp(a.y,b.y,t)-120*lift,
  angle:lerp(a.angle,b.angle,t)};
 if(s.score)scorer=p;
 else{p.r=lerp(a.r,b.r,t);tip=p}
 s.inPlace=u===1;
 return true;
}
function tick(dt){
 if(!ready||paused)return;
 age+=dt;clock+=dt;
 if(holding&&implement==='Leaf blower'){
  const [x,y]=holding.p;holding.blew=true;brushAt(x,y,reach());
 }
 if(level===4){
  if(age>4.4){start();return}
 }else if(ending){
  ending-=dt;if(ending<=0){
   if(level===3&&(flakes.length||falling.length||tip))ending=.05;
   else{enter();return}
  }
 }else if(stroke&&approach(stroke,dt)){
  // The blade is still clear of the surface.
 }else if(stroke?.score){
  scoreTick(stroke,dt);
 }else if(stroke){
  const s=stroke;s.t+=dt;
  const u=Math.min(1,s.t/s.d),q=u*u*(3-2*u);
  const x=s.a[0]+(s.b[0]-s.a[0])*q+Math.sin(q*Math.PI)*s.curve,y=s.a[1]+(s.b[1]-s.a[1])*q;
  if(s.brush)trace(s.last||s.a,[x,y],s.r);
  else cut(x,y,s.r,s);
  s.last=[x,y];
  const near=ribs[clamp(Math.round((x-29)/pitch),0,ribs.length-1)];
  const contact=(near.top+near.rim)*.5+9;
  if(s.dir&&!s.brush)s.height=s.height===undefined?contact:lerp(s.height,contact,Math.min(1,dt*19));
  tip={x,y:s.height!==undefined?s.height:s.brush?y:Math.min(y,near.foot+5),angle:s.brush?.56+Math.sin(q*3)*.22:s.dir?-s.dir*1.26:.72,r:s.r,brush:s.brush};
  if(u===1){stroke=null;release();waiting=rnd(.045,.096)}
 }else if(auto&&!holding&&(waiting-=dt)<=0)choose();
 if(squares&&contact&&clock-lastBite>.055)contact=null;
 if(contact&&tip)Object.assign(tip,contact);
 if(tip&&implement==='Leaf blower')tip.angle=.74;
 if(scorer&&!stroke&&!auto){scorer.y-=dt*720;if(scorer.y< -390)scorer=null}
 if(tip&&!holding&&!stroke){
  tip.lift=(tip.lift||0)+dt;
  tip.x+=dt*(140+tip.lift*9500);tip.y-=dt*790;
  if(tip.lift>.56)tip=null;
 }
 flexHand(dt);
 advanceRolls(dt);
 flakes=flakes.filter(o=>{
  if((o.delay-=dt)>0){
   if(o.cube&&contact){
    const {x,y,r,angle}=contact;
    const along=r*o.lane,lift=o.lift*(1-o.delay/o.duration);
    o.x=x+along*Math.cos(angle)+lift*Math.sin(angle);
    o.y=y+along*Math.sin(angle)-lift*Math.cos(angle);
    o.a+=o.spin*dt*.43;
   }else if(tip&&!o.brush){
    o.x+=clamp(tip.x-o.x,-48,48)*dt*4;
    o.y+=clamp(tip.y-o.y,-36,36)*dt*5;
   }
   return true;
  }
  if(o.shelf){
   const rib=o.shelf;
   if(!rib.empty&&rib.top<o.y+6&&rib.rim>=o.y-6&&(o.stay-=dt)>0)return true;
   o.shelf=null;o.vx=rnd(-78,78);o.vy=rnd(18,73);
  }
  if(onSkin(o,dt,false))return true;
  const lastY=o.y;o.vy+=1730*dt;o.x+=o.vx*dt;o.y+=o.vy*dt;o.a+=o.spin*dt;

  if(level<3&&!o.brush&&!o.skipped&&o.vy>0&&o.x>29&&o.x<855){
   const r=ribs[Math.round((o.x-29)/pitch)];
   const ledge=r.top+(r.rim-r.top)*o.floor;
   if(!r.empty&&r.cut&&lastY<=ledge&&o.y>=ledge){
    o.skipped=true;
    if(Math.random()<.37){
     o.y=ledge;o.shelf=r;o.stay=rnd(.45,3.4);o.vx=o.vy=0;return true;
    }
   }
  }
  if(catchPalm(o,lastY,false))return true;
  return !lodge(o,lastY)&&!landing(o);
 });
 draw();
}
// Silhouettes in the 440 by 550 reference view, with three tire contact patches.
const models={
 d:['M18 319 Q19 295 30 281 Q30 255 46 249 Q65 237 119 227 L127 216 Q115 219 120 199 Q122 195 135 198 L158 168 Q165 161 195 154 Q200 146 278 138 L325 140 L329 137 L382 145 L391 153 L400 201 L405 211 L407 246 L404 251 Q414 287 400 322 Q393 347 359 335 L352 313 L284 350 Q275 425 223 405 Q213 401 210 384 L84 374 Q71 393 39 378 Q26 372 23 343 Z',[[55,381],[244,408],[377,337]]],
 f:['M33 313 Q34 286 53 265 Q67 250 148 235 Q136 233 143 224 L158 219 Q190 188 213 185 Q252 176 318 184 Q356 185 366 207 L388 223 Q399 230 396 254 Q399 302 385 317 Q364 330 349 311 L266 351 Q254 403 211 389 L201 377 L54 363 Q30 360 33 313Z',[[75,367],[229,390],[371,321]]],
 h:['M26 294 L27 272 L31 267 L55 266 L97 244 L115 244 L115 232 L112 230 L112 211 Q113 207 128 211 L129 235 L135 200 Q137 190 148 191 L227 180 L347 181 L357 187 L362 216 L397 216 L400 220 L398 251 L401 255 L397 262 L392 263 Q400 337 355 324 L344 295 L280 321 Q276 403 233 399 Q203 397 198 359 L162 342 L100 342 Q98 381 50 366 Q25 356 33 302Z',[[68,369],[234,398],[369,326]]],
 g:['M31 319 L39 311 L42 267 L49 262 L51 255 L64 253 L123 231 Q115 216 133 211 L151 171 Q154 160 190 159 Q289 142 369 155 L378 158 L384 181 Q413 204 394 232 L389 235 L395 263 L394 281 L391 282 Q388 348 353 333 L346 319 L285 348 Q275 422 225 402 L212 374 L101 365 Q87 399 46 375 L35 354Z',[[69,383],[245,406],[367,335]]],
 j:['M31 316 L39 279 L45 259 Q63 240 129 218 Q115 213 125 199 L140 196 Q166 165 183 164 L210 157 Q214 151 233 152 L309 152 Q318 145 365 153 Q377 156 385 172 L401 206 L407 262 L405 295 Q404 347 365 335 L355 310 L289 345 Q281 414 231 399 L222 377 L107 367 Q94 396 50 377 L39 355Z',[[74,383],[254,401],[382,336]]]
};
const scaleBar=.61,originX=110,originY=186;
let outline,barVolume;
function shade(x,y,w,h,alpha){
 ctx.save();ctx.translate(x,y);ctx.scale(w,h);
 const g=ctx.createRadialGradient(0,0,0,0,0,1);
 g.addColorStop(0,'rgba(41,14,6,'+alpha+')');g.addColorStop(1,'rgba(47,16,7,0)');
 ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();
}
// The palm stays planted. Joint locations and skin boundaries are in the
// 900 x 1125 reference view, before the independent camera and bar transforms.
const digits=[
 [472,514,585,683,772,'M430 474 Q450 475 483 465 Q533 450 578 443 Q615 430 676 419 C720 404 778 392 804 414 Q830 417 819 436 L742 467 Q685 480 628 508 Q570 527 512 549 L481 552Z'],
 [502,574,648,751,837,'M480 548 Q516 554 537 537 Q584 517 627 507 Q685 481 743 467 C778 453 849 407 877 445 Q908 453 883 474 Q879 489 866 496 Q836 488 751 532 Q701 555 648 574 L549 610Z'],
 [531,640,662,762,839,'M505 606 Q538 614 567 596 Q612 579 649 572 Q707 545 751 531 C786 510 851 475 877 506 Q908 510 884 532 Q882 561 827 585 Q799 561 705 623 L640 652 L552 681Z'],
 [549,716,654,721,802,'M514 683 Q548 685 574 671 Q609 657 641 650 Q682 631 705 621 C741 598 793 558 830 585 Q861 590 837 610 C829 647 753 690 660 734 Q592 770 520 795Z']
];
const thumbMask='M0 504 Q6 455 37 424 Q67 385 104 325 L141 271 Q161 197 214 139 Q218 137 216 143 L198 189 C238 197 254 296 194 364 Q163 425 160 442 L164 473 L164 527 L0 548Z';
const skinLayer=document.createElement('canvas'),backing=document.createElement('canvas');
const bend=new Float32Array(5);
let fingerSkins;
const drawnBend=new Float32Array(5);
function skinPatch(path,x,y,w,h){
 const c=document.createElement('canvas');c.width=w;c.height=h;
 const g=c.getContext('2d');g.translate(-x,-y);g.clip(new Path2D(path));g.drawImage(hands[0],0,0,W,H);
 return {c,x,y};
}
function prepareHand(){
 fingerSkins=digits.map((d,i)=>skinPatch(d[5],420,380+57*i,480,270));
 fingerSkins.push(skinPatch(thumbMask,0,130,250,420));
 // Continue the same stone behind the lifted fingertips.
 for(const c of [backing,skinLayer]){c.width=W;c.height=H}
 const g=backing.getContext('2d');
 g.drawImage(hands[0],0,0,W,H);
 // Feather the edges of each background patch into the counter.
 const temp=skinLayer.getContext('2d');
 function stone(edge,dx,dy,scale){
  temp.clearRect(0,0,W,H);temp.save();
  temp.fillStyle='#000';temp.shadowColor='#000';temp.shadowBlur=21;
  const path=new Path2D(edge);temp.fill(path);temp.fill(path);temp.fill(path);
  temp.globalCompositeOperation='source-in';temp.shadowBlur=0;
  temp.translate(dx,dy);temp.scale(1,scale);
  temp.drawImage(hands[0],0,0,W,H);temp.restore();
  g.drawImage(skinLayer,0,0);
 }
 stone('M480 432L690 368L941 368V660L611 788L572 682L540 511Z',0,810,-1.32);
 stone('M27 408L108 249L176 109H251L266 309L160 442L81 405Z',-264,0,1);
 bend.fill(reduced?0:1);drawnBend.fill(-1);
}
function flexHand(dt){
 // Per-digit response to loss of support. The little finger lets go first.
 const gone=clamp(removedMass/barVolume);
 for(let i=0;i<5;i++){
  const start=i===4?.22:.23-.01*i,finish=i===4?.98:.99-.01*i;
  const t=clamp((gone-start)/(finish-start));
  const grip=(1-t*t*(3-2*t))*(1+.12*clamp(gone/start));
  const load=contact&&level<3?clamp(1-Math.abs(contact.x-(i===4?50:810-i*59))/400):0;
  const target=reduced||level>=3?0:grip*(1+.054*load);
  bend[i]=lerp(bend[i],target,1-Math.exp(-dt*(8+i)));
  if(bend[i]<.001)bend[i]=0;
 }
}
function supportingHand(){
 if(!bend.some(Boolean)){ctx.drawImage(hands[0],0,0,W,H);return}
 if(bend.every((v,i)=>v===drawnBend[i])){ctx.drawImage(skinLayer,0,0);return}
 drawnBend.set(bend);
 const g=skinLayer.getContext('2d');
 if(macro)g.clearRect(0,0,W,H);
 g.drawImage(backing,0,0);
 for(let i=0;i<5;i++){
  const {c,x,y}=fingerSkins[i],amount=bend[i];
  const [root,base,pip,dip,pad]=i===4?[0,100,108,202,265]:digits[i];
  // Rotate the thumb's frame so its long axis is measured toward the nail.
  g.save();
  if(i===4){
   g.translate(100,442);g.rotate(-Math.PI/2);g.translate(0,-100);
   g.save();g.beginPath();g.rect(-120,0,121,280);g.clip();
   g.translate(442,0);g.rotate(Math.PI/2);g.drawImage(c,x,y);g.restore();
  }
  let px=root,py=0;
  const joints=[root,pip,dip,pad,i===4?312:900];
  for(let j=0;j<4;j++){
   const a=joints[j],b=joints[j+1],len=b-a;
   const angle=amount*(i===4?[.39,.61,.48,.34]:[.34,.71,.72,.35])[j];
   const rise=len*Math.sin(angle);
   const dx=len*Math.cos(angle),dy=-rise*(i===4?.66:.525+i*.024)+(len-dx)*(i===4?-.17:.30);
   g.save();
   g.transform(dx/len,dy/len,0,1,px-a*dx/len,py-a*dy/len);
   const left=j===0?(i===4?0:x):a-.85;
   g.beginPath();g.rect(left,0,b-left+1,900);g.clip();
   if(i===4){g.translate(442,0);g.rotate(Math.PI/2)}
   if(i!==4){
    // Keep volume across the pad as the phalanges point toward the viewer.
    const expand=amount*.107;
    const slope=[.27,.36,.37,.465][i];
    g.transform(1,slope*expand,0,1+expand,0,-(base+root*slope)*expand);
   }
   g.drawImage(c,x,y);g.restore();
   px+=dx;py+=dy;
  }
  g.restore();
 }
 const curl=Math.max(...bend);
 if(!macro&&curl<.06){
  g.globalAlpha=1-curl/.06;g.drawImage(hands[0],0,0,W,H);g.globalAlpha=1;
 }
 ctx.drawImage(skinLayer,0,0);
}

function miniature(){
 ctx.save();ctx.scale(W/440,H/550);
 const remaining=level<3?clamp(1-removedMass/barVolume):0;
 shade(194,349,205,75,.78);
 shade(180,372,152,36,.42);
 shade(311,309,112,50,.51);
 if(remaining)shade(157,398,183,39,remaining*.6);
 for(const [x,y] of models[car][1])shade(x,y-1,47,13,.97);
 ctx.save();ctx.clip(outline);ctx.drawImage(images[1],0,0,440,550);ctx.restore();
 ctx.restore();
}
// The fingers and ferrule pivot together about the tool's working end.
function grip(p,neck){
 ctx.save();ctx.translate(p.x,p.y);
 ctx.rotate(p.angle-Math.PI/2);
 const size=2.36;
 ctx.translate(neck,0);
 ctx.rotate(reduced?0:.033*Math.sin(clock*3.2));
 ctx.scale(size,size);
 const hand=hands[1];
 // Continue the wrist beyond the frame for strokes at the far edge.
 ctx.drawImage(hand,hand.width-20,0,20,hand.height,529,-189,240,550*2/3);
 ctx.drawImage(hand,-20,-189,550,550*2/3);
 glint(103,4,0);glint(68,-45,2.2);
 ctx.restore();
}
function draw(){
 supportingHand();
 ctx.save();ctx.translate(originX,originY);ctx.scale(scaleBar,scaleBar);
 miniature();
 for(const o of dust){
  if(o.packed&&o.size>10)shade(o.x+1,o.y+3,o.size*.88,o.size*.56,.55);
  ctx.fillStyle='#23100899';ctx.beginPath();ctx.ellipse(o.x+1,o.y+3,o.size*.56,o.size*.29,o.a,0,7);ctx.fill();speck(o);
 }
 if(level<3){
  ctx.save();ctx.shadowColor='#42190077';ctx.shadowOffsetX=5;ctx.shadowOffsetY=9;ctx.shadowBlur=9;
  ctx.drawImage(sheet,0,0);ctx.restore();
 }

 for(const o of flakes){
  if(o.rest||o.shelf)shade(o.x+2,o.y+3,o.size*.82,o.size*.47,.53);
  if(!o.cube||o.delay<=0)speck(o);
 }
 for(const r of falling)if(r.rest){
  shade(r.x+4,r.y+r.radius*.68,r.width*.69,r.radius*.58,.5);ribbon(r);
 }
 if(scorer){
  comb(scorer);
  const a=scorer.angle;
  grip({x:scorer.x+108*Math.sin(a),y:scorer.y-108*Math.cos(a),angle:Math.max(.77,a)},12);
 }
 if(tip){
  const p=contact||tip;
  const pose={...p,angle:clamp(p.angle,.72,1.31)};
  shade(pose.x+265*Math.sin(pose.angle),pose.y-245*Math.cos(pose.angle)+80,260,128,.16);
  tool(pose);
  grip(pose,!pose.brush?167:implement==='Leaf blower'?437:194);
 }
 for(const o of flakes)if(o.cube&&o.delay>0)speck(o);
 for(const r of attached){
  if(r.arc>1)shade(r.x-12,r.y+16,r.width*.62,r.radius*.81,.38);
  ribbon(r);
 }
 for(const r of falling)if(!r.rest)ribbon(r);
 ctx.restore();
 if(oldFrame&&age<.35&&!reduced){
  if(age<.175)ctx.drawImage(oldFrame,0,0);
  ctx.globalAlpha=Math.sin(Math.PI*age/.35);ctx.fillStyle='#34221e';ctx.fillRect(0,0,W,H);ctx.globalAlpha=1;
 }
}
let last=0;
function loop(t){
 const dt=Math.min(.055,(t-last)*.001);last=t;
 if(!document.hidden){tick(dt);if(!paused||view==='Move'||view==='Lock')camera(dt)}
 requestAnimationFrame(loop);
}
function action(){
 paused=false;if(ac)audio();ui();
}
let implement='Blade',view=reduced?'Wide':'Follow',zoom=1,panX=0,panY=0,drag=null;
const cleaners=['Fan brush','Detail brush','Leaf blower'];
const cleaning=()=>cleaners.includes(implement);
const kit=()=>level===3?cleaners:[...(scoring?['Scoring comb']:['Blade','Chisel','Rasp']),...cleaners];
const reach=()=>({'Fan brush':83,'Detail brush':34,'Leaf blower':157,Blade:109,Chisel:37,Rasp:63})[implement];
function tools(){
 const row=$('#kit');row.replaceChildren();
 if(level===4)return;
 for(const name of kit()){
  const b=document.createElement('button');
  b.textContent=name;b.setAttribute('aria-pressed',String(name===implement));
  b.disabled=!!ending||!ready;
  b.onclick=()=>{
   auto=false;holding=stroke=tip=scorer=null;release();implement=name;
   if(view==='Move')setView('Lock');
   action();
  };
  row.append(b);
 }
}
// Map the work surface with a perspective divide. Invert the same map for carving.
let tx=0,ty=0,kx=0,ky=0;
function camera(dt){
 if(view==='Follow'&&holding)return;
 const follow=view==='Follow'&&!reduced&&level<4;
 const z=follow?(level===3?1.32:1.39):(view==='Move'||view==='Lock')?1.55:1;
 const f=1-Math.exp(-dt*3);
 zoom=lerp(zoom,z,f);
 const range=zoom-1;
 if(view!=='Move'&&view!=='Lock'){
  const target=follow&&(scorer||contact||(tip&&!tip.lift?tip:null));
  panX=lerp(panX,target?clamp((450-originX-scaleBar*target.x)/300,-1,1):0,f*.7);
  panY=lerp(panY,target?clamp((562-originY-scaleBar*target.y)/300,-1,1):0,f*.7);
 }
 tx=panX*range*321;ty=panY*range*410;
 kx=panX*range*.00022;ky=panY*range*.00019;
 const scale=canvas.clientWidth/W;
 if(scale)canvas.style.transform='matrix3d('+[zoom,0,0,kx/scale,0,zoom,0,ky/scale,0,0,1,0,tx*scale,ty*scale,0,1].join(',')+')';
}
function setView(v){
 view=v;drag=null;$('#view').value=v;
 canvas.style.cursor=v==='Move'?'grab':'crosshair';
 if(v==='Wide'){zoom=1;panX=panY=0;camera(0)}
}
$('#view').onchange=e=>{setView(e.target.value);ui()};
setView(view);
function at(e){
 const b=$('figure').getBoundingClientRect();
 const x=(e.clientX-b.left)*W/b.width-450,y=(e.clientY-b.top)*H/b.height-H/2;
 const w=(zoom-kx*tx-ky*ty)/(zoom-kx*x-ky*y);
 return [(450+(x*w-tx)/zoom-originX)/scaleBar,(H/2+(y*w-ty)/zoom-originY)/scaleBar];
}
canvas.onpointerdown=e=>{
 if(view==='Move'&&e.isPrimary){
  canvas.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY,a:panX,b:panY};return;
 }
 if(!ready||level>=4||ending||!e.isPrimary)return;
 const point=at(e);
 if(scoring&&!cleaning()&&(point[0]<0||point[0]>900||point[1]<238||point[1]>890))return;
 if(scoring&&!cleaning()){
  auto=false;action();if(!stroke)choose(at(e));return;
 }
 canvas.setPointerCapture(e.pointerId);auto=false;stroke=null;action();
 capture();const p=point;holding={p,start:p,moved:false,id:e.pointerId};
 tip={x:p[0],y:p[1],angle:cleaning()&&implement!=='Leaf blower'?.55:0,r:reach(),brush:cleaning()};
};
canvas.onpointermove=e=>{
 if(drag&&drag.id===e.pointerId){
  panX=clamp(drag.a+(e.clientX-drag.x)*5/canvas.clientWidth,-1,1);
  panY=clamp(drag.b+(e.clientY-drag.y)*5/canvas.clientHeight,-1,1);return;
 }
 if(!holding||e.pointerId!==holding.id)return;
 const p=at(e),q=holding.p;
 if(!holding.moved&&Math.hypot(p[0]-q[0],p[1]-q[1])<8)return;
 holding.moved=true;holding.p=p;holding.direction=Math.abs(p[0]-q[0])>Math.abs(p[1]-q[1])?Math.sign(p[0]-q[0]):0;
 trace(q,p,reach());
 if(!holding)return;
 tip={x:p[0],y:p[1],angle:cleaning()?.48:Math.max(-.65,Math.min(.65,(q[0]-p[0])*.009)),r:reach(),brush:cleaning()};
};
canvas.onpointerup=e=>{
 if(drag){drag=null;return}
 if(!holding||e.pointerId!==holding.id)return;
 const [x,y]=holding.start;
 if(!holding.moved&&!holding.blew){
  if(cleaning()){
   if(dust.some(o=>Math.hypot(x-o.x,y-o.y)<reach()+45))choose(holding.start);
   else brushAt(x,y,reach());
  }else if(ribs.some(o=>o.left>.00001&&Math.abs(o.x-x)<reach()&&y>=o.top-32&&y<=o.foot+18))choose(holding.start);
 }else release();
 holding=null;
};
canvas.onlostpointercapture=canvas.onpointercancel=()=>{drag=null;if(holding)release();holding=null};
$('#mode').onclick=()=>{auto=!auto;if(!scoring||cleaning()){stroke=tip=null;release()}holding=null;waiting=.1;action()};
$('#pause').onclick=()=>{paused=!paused;holding=null;if(ac)audio();ui()};
$('#next').onclick=()=>{action();start()};
$('#retry').onclick=()=>start(true);
$('#sound').onclick=()=>{sound=!sound;audio();ui()};
$('#step').onclick=()=>{auto=false;action();if(!stroke)choose()};
canvas.onkeydown=e=>{if(e.code==='Space'||e.key==='Enter'){e.preventDefault();$('#step').click()}};
document.addEventListener('visibilitychange',()=>{if(ac)audio();holding=null});
// Search the actual photo for recessed edges. Coordinates bound broad regions
// in the 344 x 430 reference view, including the grille, wipers and rocker panels.
const seams={
 d:[[30,213,157,269],[95,161,223,181],[228,171,301,197],[185,242,213,304],[298,207,314,251],[223,230,286,260]],
 j:[[34,208,176,259],[99,164,216,176],[245,165,300,185],[191,241,219,301],[298,209,313,252],[237,212,282,237]],
 h:[[27,210,170,262],[100,177,222,194],[225,175,303,214],[177,240,206,296],[284,203,302,247],[222,216,277,244]],
 g:[[35,212,157,275],[99,163,219,182],[231,182,289,208],[185,246,217,303],[286,211,303,251],[224,230,281,261]],
 f:[[32,239,155,284],[111,173,226,191],[207,183,264,222],[173,237,201,294],[288,201,307,241],[211,230,273,258]]
};
let sweepAt,pockets,removedMass,landedMass,releasedCount,releasedCubes;
function findPockets(){
 const g=document.createElement('canvas');g.width=W;g.height=H;
 const c=g.getContext('2d');c.drawImage(images[1],0,0,W,H);
 const data=c.getImageData(0,0,W,H).data;
 const grey=(x,y)=>data[(y*W+x)*4+1];
 pockets=[];
 for(const r of ribs)r.traps=[];
 // Include the roof, wheel rims and the perimeter of the body, using a
 // different subset of recessed edges on each bar.
 const regions=shuffle(seams[car].slice()).slice(0,pick([4,5,6]));
 regions.push([35,115,312,306],[50,161,314,307]);
 for(const [l,t,r,b] of regions){
  for(let n=0,count=rnd(4,8);n<count;n++){
   let best=-1,spot;
   for(let i=0;i<48;i++){
    const x=Math.round(rnd(l,r)*W/344),y=Math.round(rnd(t,b)*H/430);
    if(!c.isPointInPath(outline,x*440/W,y*550/H))continue;
    const score=(Math.max(grey(x+5,y),grey(x-5,y),grey(x,y-5),grey(x,y+5))-grey(x,y))*rnd(.5,1.5);
    if(score>best){best=score;spot={x,y,grip:rnd(.3,1)}}
   }
   if(!spot||!pockets.every(p=>Math.hypot(p.x-spot.x,p.y-spot.y)>23))continue;
   const rib=ribs[clamp(Math.round((spot.x-29)/pitch),0,ribs.length-1)];
   if(spot.y<rib.top||spot.y>rib.foot)continue;
   spot.slots=Math.floor(rnd(1,6));spot.axis=rnd(-.7,.3);
   pockets.push(spot);rib.traps.push(spot);
  }
 }
}
function retain(rib,amount,old){
 let held=0;
 for(const p of rib.traps){
  if(p.y<old||(!rib.empty&&rib.top<=p.y))continue;
  const budget=Math.min((amount-held)*.54,rnd(90,440)*depth/pitch);
  if(budget<1)continue;
  held+=budget;
  const count=Math.floor(rnd(3,10)),spread=rnd(11,29);
  let left=budget*pitch/depth;
  for(let i=0;i<count;i++){
   const mass=i===count-1?left:left*rnd(.26,.6);left-=mass;
   const along=rnd(-spread,spread);
   let x=p.x+along*Math.cos(p.axis),y=p.y+along*Math.sin(p.axis)+rnd(-6,6);
   if(!film.isPointInPath(outline,x*440/W,y*550/H)){x=p.x;y=p.y}
   const size=clamp(Math.sqrt(mass)*rnd(3.1,5.1),3,41);
   dust.push({x,y,size,mass,c:pick(colors),ratio:rnd(.32,.91),a:p.axis+rnd(-.39,.39),
    shape:[rnd(-.25,.2),rnd(.1,.52),rnd(-.38,.15),rnd(.18,.54),rnd(.12,.45)],
    tilt:rnd(0,6),grip:p.grip*rnd(.58,1.49),packed:true});
  }
 }
 return held;
}
function lodge(o,lastY){
 if(o.brush||o.size>19||o.vy<0||level>=3)return false;
 for(const p of pockets){
  if(!p.slots||p.y<lastY||p.y>o.y||Math.abs(o.x-p.x)>25)continue;
  const rib=ribs[clamp(Math.round((p.x-29)/pitch),0,ribs.length-1)];
  if(!rib.empty&&rib.top<p.y||Math.random()>.64)continue;
  p.slots--;o.x=p.x+rnd(-10,10);o.y=p.y+rnd(-6,6);
  if(!film.isPointInPath(outline,o.x*440/W,o.y*550/H)){o.x=p.x;o.y=p.y}
  o.grip=p.grip*rnd(.55,1.1);dust.push(o);return true;
 }
 return false;
}
// Macro cut. The camera looks down onto a scored bar. Its long axis is X.
// Each little column stops at the depth of the vehicle underneath it.
function crystalStudio(){
 const height=1440,centre=686,mid=565;
 canvas.height=height;
 document.body.classList.add('macro');
 $('#hide').hidden=false;$('h1').textContent='For Mara';$('#style').href='soap-play.html?cut=curls';$('#style').textContent='Whittle';
 const make=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
 const bed=make(W,height),bg=bed.getContext('2d'),surface=make(1200,1000),top=surface.getContext('2d');
 const tones={mint:94,peach:24,lavender:267,rose:338,ocean:189,honey:47};
 const ink=(h,l,s=73,a=1)=>'hsla('+h+','+s+'%,'+clamp(l,2,98)+'%,'+a+')';
 let hue,grid,blocks,flight,stuck,sprites,pass,cutId,knife,model,remaining,initial,clearTime,rotation,scale,ox,oy;
 let time=0,wait=0,pan=null,lastClick=-1,cleanAt,settled=0;
 const fit=()=>Math.min(1,innerWidth/innerHeight*1.89);
 const coating=make(1100,840),powder=coating.getContext('2d');
 const palm=new Path2D('M0 503 Q20 448 55 418 L149 446 Q163 487 264 479 L461 473 Q502 507 523 543 L548 603 L581 676 L585 755 L524 794 Q361 864 236 889 C163 895 93 982 34 1125 L0 1125Z');
 function mountPalm(){
  prepareHand();
  const g=backing.getContext('2d');g.clearRect(0,0,W,H);g.save();g.clip(palm);g.drawImage(hands[0],0,0,W,H);g.restore();
 }
 // Orthographically project six faces of a broken cuboid. Bake a range of
 // attitudes into a sprite sheet so hundreds can tumble on a phone.
 function chips(h){
  const atlas=make(768,768),g=atlas.getContext('2d');
  for(let style=0;style<16;style++){
   const size=[rnd(8,14),rnd(7,13),rnd(3,12)],light=rnd(25,63),sat=rnd(42,84),tone=h+rnd(-7,8);
   const vertices=Array.from({length:8},(_,i)=>size.map((v,k)=>v*(i&(1<<k)?1:-1)*rnd(.64,1.24)));
   for(let frame=0;frame<16;frame++){
    g.save();g.translate(24+48*frame,24+48*style);
    const a=frame*Math.PI/8,b=style*1.56+a;
    const verts=vertices.map(([x,y,z])=>{
     const u=x*Math.cos(a)+z*Math.sin(a),v=z*Math.cos(a)-x*Math.sin(a);
     return [u,y*Math.cos(b)-v*Math.sin(b),v*Math.cos(b)+y*Math.sin(b)];
    });
    const faces=[[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]]
     .map(f=>f.map(k=>verts[k])).sort((a,b)=>a.reduce((n,p)=>n+p[2],0)-b.reduce((n,p)=>n+p[2],0));
    for(const f of faces.slice(3)){
     const [p,q,r]=f,dx=q[0]-p[0],dy=q[1]-p[1],dz=q[2]-p[2];
     const nx=dy*(r[2]-p[2])-dz*(r[1]-p[1]),ny=dz*(r[0]-p[0])-dx*(r[2]-p[2]);
     const l=light+clamp((nx+ny)*.038,-29,25);
     const grad=g.createLinearGradient(p[0],p[1],r[0],r[1]);
     grad.addColorStop(0,ink(tone,l-10,sat));grad.addColorStop(.7,ink(tone,l+4,sat));grad.addColorStop(1,ink(tone,l+18,sat));
     g.fillStyle=grad;g.beginPath();for(const [x,y] of f)g.lineTo(x,y);g.closePath();g.fill();
     g.strokeStyle=ink(tone,l+28,62,.44);g.lineWidth=.96;g.stroke();
     g.fillStyle=ink(tone,91,59,.25);g.beginPath();g.moveTo(...p.slice(0,2));g.lineTo(...q.slice(0,2));g.lineTo(p[0]*.68,p[1]*.75);g.fill();
    }
    g.restore();
   }
  }
  return atlas;
 }
 function chip(g,atlas,x,y,size,style,spin,angle){
  g.save();g.translate(x,y);g.rotate(angle);const r=size*.88;
  g.drawImage(atlas,(Math.floor(spin)&15)*48,style*48,48,48,-r,-r,r*2,r*2);g.restore();
 }
 function scatter(){
  bg.fillStyle='#5f4734';bg.fillRect(0,0,W,height);
  const palette=[54,333,193,83,281,28].map(chips);
  for(let i=0;i<14000;i++){
   const x=rnd(0,W),y=rnd(0,height),size=i<3400?rnd(26,57):rnd(4,29);
   const u=Math.sin(x/230+y/137)+.66*Math.cos(x/63-y/372);
   const k=Math.random()<.22?Math.floor(rnd(0,6)):u>.5?0:u<-.68?1:u<0?2:3;
   bg.fillStyle='#28171c62';bg.fillRect(x-size*.47,y-size*.24,size*.93,size*.95);
   chip(bg,palette[k],x,y,size,Math.floor(rnd(0,16)),rnd(0,16),rnd(0,6.29));
  }
  const copy=make(W,height);copy.getContext('2d').drawImage(bed,0,0);
  bg.filter='blur(4px)';bg.drawImage(copy,0,0);bg.filter='none';
  bg.fillStyle='#291f2630';bg.fillRect(0,0,W,height);
 }
 // A fresh grid is cut into each layer. Density controls transmitted
 // light, while the polished rim and the scoring grooves catch the light.
 function layer(z){
  const c=make(1100,840),g=c.getContext('2d'),pixels=g.createImageData(1100,840),d=pixels.data;
  const ph=rnd(0,7),v=hue/60;
  const rgb=[0,4,2].map(k=>clamp(Math.abs((v+k)%6-3)-1));
  for(let y=0;y<840;y++){
   const t=(y-420)/379;
   for(let x=0;x<1100;x++){
    const u=(x-550)/519,rad=Math.abs(u)**2.48+Math.abs(t)**2.48;
    if(rad>1.03)continue;
    const rim=clamp(rad),gleam=Math.exp(-((rim-.85)**2)/.009);
    const sweep=Math.sin(.018*x+.014*y+ph)*.025+Math.sin(.005*x-.027*y)*.019;
    const lum=.202+.46*rim+.069*u-.082*t+sweep+.041*z/9+rnd(-.077,.077)
     +.028*Math.sin(x*.048+t*12)+.06*Math.exp(-(((u+.42*t+.03)/.21)**2));
    const white=.016+.18*gleam*clamp(.38+.6*u-.27*t)+.085*rim**6
     +.085*Math.exp(-(((u+.53*t-.3)/.12)**2))+.22*Math.exp(-(((u+.77*t-.32)/.043)**2))*Math.max(0,-t)*Math.random();
    const n=4*(y*1100+x);
    for(let k=0;k<3;k++)d[n+k]=255*(white+lum*(.14+.86*rgb[k]));
    d[n+3]=255*clamp((1.03-rad)*58);
   }
  }
  g.putImageData(pixels,0,0);g.globalCompositeOperation='source-atop';
  g.translate(100,-145);
  for(const b of blocks){
   const {x,y,w,h}=b;
   g.fillStyle=ink(hue,Math.random()<.48?4:87,72,rnd(.005,.049));
   g.fillRect(x,y,w,h);
   g.lineWidth=rnd(.7,1.6);g.strokeStyle='rgba(10,22,5,.39)';
   g.beginPath();g.moveTo(x,y+h);g.lineTo(x,y);g.lineTo(x+w,y);g.stroke();
   g.strokeStyle=ink(hue,86,77,rnd(.04,.29));g.lineWidth=rnd(.6,1.65);
   g.beginPath();g.moveTo(x+1.4,y+h);g.lineTo(x+1.4,y+1.6);g.lineTo(x+w,y+1.6);g.stroke();
   if(Math.random()<.28){
    g.fillStyle=ink(hue,94,40,rnd(.3,.92));
    g.fillRect(x+rnd(0,w),y+1,rnd(.8,6),rnd(.6,2.6));
   }
  }
  // Fine broken flecks sit in the score lines, with more on lower layers.
  for(let i=0;i<670+82*(8-z);i++){
   const b=pick(blocks),x=b.x+rnd(-3,4),y=b.y+rnd(0,b.h);
   const size=rnd(.7,4.9);
   g.fillStyle=ink(hue,88,50,rnd(.27,.95));
   g.beginPath();g.moveTo(x,y);g.lineTo(x+size,y-size);g.lineTo(x+size*2,y+size);g.fill();
  }
  return c;
 }
 function bar(){
  grid=round===1?19:pick([18,20,22,24]);blocks=[];initial=0;remaining=0;
  const g=top;
  const cols=[-85],rows=[163];
  while(cols.at(-1)<982)cols.push(cols.at(-1)+Math.round(grid*rnd(.86,1.13)));
  while(rows.at(-1)<963)rows.push(rows.at(-1)+Math.round(grid*rnd(.88,1.12)));
  for(let i=1;i<cols.length;i++)for(let j=1;j<rows.length;j++){
   const x=cols[i-1],y=rows[j-1],w=cols[i]-x,h=rows[j]-y,a=x+w/2,b=y+h/2;
   const u=(a-450)/519,v=(b-mid)/379,r=Math.abs(u)**2.48+Math.abs(v)**2.48;
   if(r>1.105)continue;
   const onCar=g.isPointInPath(outline,a*440/W,b*550/H);
   const depth=onCar?clamp(Math.round(2.6+(b-295)/125+Math.max(0,350-a)/151+rnd(-.67,.58)),2,8):Math.round(8.7-r*1.5+rnd(-.52,.49));
   blocks.push({i,j,x,y,w,h,a,b,r,onCar,depth,left:depth,last:-1});
   initial+=depth;
  }
  const columns=new Map(blocks.map(b=>[b.i*100+b.j,b]));
  for(const b of blocks)b.near=[-100,100,-1,1].map(k=>columns.get(b.i*100+b.j+k)).filter(Boolean);
  remaining=initial;model=[];for(let i=0;i<9;i++)model.push(layer(i));
  powder.clearRect(0,0,1100,840);
  top.setTransform(1,0,0,1,150,-65);
  rebuild();
 }
 let dirty=false;
 function rebuild(){
  dirty=false;
  top.clearRect(-150,65,1200,1000);
  // Project stacked slices along the viewing axis. Clipped, offset
  // cross sections form a continuous translucent sidewall at the rim.
  const solid=blocks.filter(b=>b.left);
  for(const b of solid){
   const {x,y,w,h,left,depth}=b,z=9-depth+left-1;
   const n=Math.min(z,Math.max(0,left-1));
   for(let d=n;d>0;d-=2){
    top.drawImage(model[0],x+100,y-145,w,h,x+3*(z-d),y-2*(z-d),w+1,h+1);
   }
  }
  top.globalCompositeOperation='source-atop';
  top.fillStyle=ink(hue,12,68,.33);top.fillRect(-150,65,1200,1000);
  top.globalCompositeOperation='source-over';
  for(const b of solid){
   const {x,y,w,h,left,depth}=b,z=9-depth+left-1;
   top.drawImage(model[z],x+100,y-145,w,h,x+3*z,y-2*z,w+.55,h+.55);
  }
  top.globalCompositeOperation='source-atop';top.drawImage(coating,-100,145);top.globalCompositeOperation='source-over';
 }
 function updateUI(){
  ui();
  $('#label').textContent=!ready?'Preparing…':level===4?cars[car]:level===3?'Brush the details':cleaning()?'Clear loose cubes':auto?'':'Slice the soap';
  $('#hint').textContent=paused?'Paused':level===4?'For Mara ♥':view==='Move'?'Drag to frame · Lock to carve':auto?'':cleaning()?'Sweep across the loose pieces':'Swipe down or tap for a pass';
  $('#mode').textContent=auto?'Take over':'Auto play';
  $('#step').disabled=!ready||level===4;
  $('#kit').hidden=auto||level===4;
  document.body.classList.toggle('manual',!auto&&level!==4);
  $('#bars').hidden=true;
 }
 function status(){
  const done=1-remaining/initial;
  $('#line').style.transform='scaleX('+(level>=3?1:done)+')';
 }
 async function fresh(retry=false){
  const serial=++token;
  if(!retry){
   if(!deck.length){deck=shuffle(Object.keys(cars));if(deck.at(-1)===car)deck.unshift(deck.pop())}
   car=deck.pop();round++;
  }
  ready=false;level=0;ending=0;holding=drag=pass=knife=pan=null;wait=.48;
  implement='Blade';scoring=false;squares=true;$('#retry').hidden=true;updateUI();
  try{
   const ims=await load(car);if(serial!==token)return;images=ims;
   if(!bag.length){bag=shuffle(Object.keys(soaps));if(round===1){bag.splice(bag.indexOf('mint'),1);bag.push('mint')}
    else if(bag.at(-1)===soap)bag.unshift(bag.pop())}
   soap=bag.pop();hue=tones[soap];manicure();mountPalm();
   outline=new Path2D(models[car][0]);
   if(round===1||retry&&!sprites)scatter();
   sprites=chips(hue);bar();
   flight=[];stuck=[];clearTime=0;cleanAt=.48;cutId=0;settled=0;
   rotation=-1.27;scale=.904*fit();ox=443;oy=centre;
   ready=true;status();updateUI();render();
   for(const key of cache.keys())if(key!==car&&key!==deck.at(-1))cache.delete(key);
  }catch(err){ready=false;$('#label').textContent='Couldn’t load the bar';$('#retry').hidden=false;console.error(err)}
 }
 function fragment(x,y,size){
  return {x,y,size,style:Math.floor(rnd(0,16)),spin:rnd(0,16),angle:rnd(0,6.28),twist:rnd(-7,7),roll:rnd(-22,22),age:0,z:0};
 }
 function launch(o,burst=false){
  const sign=o.y<mid?-1:1;
  Object.assign(o,{vx:rnd(-180,105),vy:sign*rnd(80,burst?650:380),vz:rnd(65,burst?380:235),
   delay:burst?0:rnd(.03,.22),life:rnd(.6,1.45),rest:0,age:0});
  flight.push(o);
 }
 function sweep(p){
  const air=implement==='Leaf blower',range=air?229:implement==='Detail brush'?75:141;
  for(let i=stuck.length-1;i>=0;i--){
   const o=stuck[i];
   if(Math.hypot(o.x-p.x,o.y-p.y)>range)continue;
   stuck.splice(i,1);launch(o,air);
  }
  for(const o of flight)if(Math.hypot(o.x-p.x,o.y-p.y)<range){
   o.rest=0;o.delay=0;o.life=.2;o.vx=air?-540:-235;o.vy=(o.y<p.y?-1:1)*(air?680:220);
  }
  rub(p.x,true);
 }
 function releaseCell(b,p){
  b.left--;remaining--;b.last=cutId;
  const z=9-b.depth+b.left;
  const x=b.a+3*z,y=b.b-2*z;
  powder.clearRect(x+100-b.w/2,y-145-b.h/2,b.w,b.h);
  if(b.left&&Math.random()<.19){
   const n=Math.floor(rnd(2,14));
   for(let i=0;i<n;i++){
    const s=rnd(.7,4.3),a=x+100+rnd(-16,16),v=y-145+rnd(-15,15);
    powder.fillStyle=ink(hue,91,53,rnd(.35,.9));powder.beginPath();
    powder.moveTo(a,v);powder.lineTo(a+s*2,v-s);powder.lineTo(a+s,v+s);powder.fill();
   }
  }
  const split=implement==='Rasp'||Math.random()<.22;
  const n=split?Math.floor(rnd(3,6)):1;
  for(let i=0;i<n;i++){
   const o=fragment(x+rnd(-5,5),y+rnd(-7,7),b.w*rnd(.78,1.53)/Math.sqrt(n));
   launch(o);o.z=rnd(3,28);o.vx-=rnd(20,95);
   o.delay=p?rnd(.04,.295):0;o.lane=p?y-p.y:null;o.rise=rnd(-29,51);
   o.slope=rnd(-.4,.4);
  }
  if(!b.left&&b.onCar){
   const recessed=seams[car].some(([l,t,r,d])=>b.a>=l*W/344&&b.a<=r*W/344&&b.b>=t*H/430&&b.b<=d*H/430);
   if(Math.random()<(recessed?.29:.035)){
    const pile=rnd(1,5);
    for(let i=0;i<pile;i++)stuck.push(fragment(b.a+rnd(-11,11),b.b+rnd(-8,8),rnd(6,21)));
   }
  }
 }
 function edge(b,p){return (b.a-p.x)*Math.cos(p.t)+(b.b-p.y)*Math.sin(p.t)}
 function slice(p,q){
  if(cleaning()){sweep(p);return}
  let count=0;
  for(const b of blocks){
   if(!b.left||b.last===cutId)continue;
   const d=edge(b,p),before=edge(b,q);
   if(Math.abs(d)>14&&Math.abs(before)>14&&Math.sign(d)===Math.sign(before))continue;
   const along=(b.b-p.y)*Math.cos(p.t)-(b.a-p.x)*Math.sin(p.t);
   if(Math.abs(along)>p.w)continue;
   releaseCell(b,p);count++;
  }
  if(!count)return;
  // At the bottom a thin isolated island can no longer support itself.
  // Break it into free pieces instead of leaving lone square pillars.
  if(remaining<initial*.31){
   for(const b of blocks){
    if(!b.left||b.left>2||b.near.filter(o=>o.left).length>1)continue;
    while(b.left)releaseCell(b,null);
   }
  }
  dirty=true;status();
  if(time-lastClick>.054){
   rub(p.x,false,Math.min(1,count/16));
   for(let i=0;i<Math.min(count,4);i++)grain('break',p.x,rnd(.008,.02),rnd(.67,1.34),rnd(0,.041));
   lastClick=time;
  }
  if(!remaining){pass=holding=knife=null;wait=.85;level=3;implement='Fan brush';updateUI()}
 }
 function begin(point){
  if(level===4||!ready)return;
  if(auto){
   const tidy=level===3||remaining<initial*cleanAt&&stuck.length>8;
   if(tidy&&level!==3)cleanAt=0;
   implement=tidy?(level!==3?'Leaf blower':stuck.length>12?'Fan brush':'Detail brush'):'Blade';
   updateUI();
  }
  cutId++;
  if(cleaning()){
   const o=point||pick(stuck)||pick(flight)||{x:450,y:mid};
   if(!stuck.length&&level===3){knife=null;wait=.1;return}
   pass={x:o.x,y:o.y,clean:true,d:.68,u:0};return;
  }
  const left=blocks.filter(b=>b.left);
  if(!left.length)return;
  const t=rnd(.19,.38);
  const w=implement==='Blade'?427:implement==='Rasp'?144:94;
  const focus=point||pick(left);
  const cy=w===427?mid:focus.y;
  const xs=left.filter(b=>Math.abs(b.b-cy)<w).map(b=>b.a+(b.b-cy)*Math.tan(t));
  if(!xs.length)return;
  const a=Math.max(...xs)+66,b=Math.min(...xs)-58;
  pass={u:0,d:rnd(2.64,3.53)*clamp((a-b)/900,.45,1.25),a,b,t,w,y:cy,clean:false};
 }
 function move(dt){
  if(!pass)return;
  const s=pass;s.u+=dt/s.d;
  const u=clamp(s.u),v=u*u*(3-2*u);
  if(s.clean){
   knife={x:s.x+120-240*v,y:s.y+62*Math.sin((v-.5)*3),brush:true};
   sweep(knife);
  }else{
   const p={x:lerp(s.a,s.b,v)+1.5*Math.sin(v*54),y:s.y,t:s.t+.026*Math.sin(v*6),w:s.w};
   const before=s.last||p;s.last=p;knife=p;slice(p,before);
  }
  if(u>=1&&pass){pass=null;wait=rnd(.48,.87)}
 }
 function physics(dt){
  const next=[];
  for(const o of flight){
   o.age+=dt;
   if(o.rest>0){o.rest-=dt;next.push(o);continue}
   if(o.age<o.delay&&knife&&!knife.brush&&o.lane!=null){
    const f=o.age/o.delay,t=knife.t;
    o.z+=dt*135;o.y=knife.y+o.lane+o.slope*f*67;
    o.x=knife.x-(o.y-knife.y)*Math.tan(t)+f*o.rise;
    o.angle+=dt*o.twist*.44;o.spin+=dt*o.roll*.52;next.push(o);continue;
   }
   o.delay=0;o.angle+=dt*o.twist;o.spin+=dt*o.roll;
   o.vz-=1710*dt;o.z+=o.vz*dt;o.vx+=dt*680*Math.sin(rotation);o.vy+=dt*680*Math.cos(rotation);
   o.x+=o.vx*dt;o.y+=o.vy*dt;
   if(o.z<0){
    o.z=0;
    if(!o.bounced){
     o.bounced=true;o.vz*=-.32;o.vy*=.67;o.vx*=.69;
     if(o.x>25&&o.x<887&&o.y>221&&o.y<910&&Math.random()<.28)o.rest=rnd(.28,1.57);
     if(time-lastClick>.068){grain('land',o.x,.006,rnd(.82,1.22));lastClick=time}
    }else o.vz=0;
   }
   if((o.age>o.life&&o.z===0&&((o.x-450)**2/281000+(o.y-mid)**2/151000>1.03||o.age>3))||o.x< -440||o.y>1350||o.y< -220){
    const [x,y]=screen(o.x,o.y);
    if(x>0&&x<W&&y>0&&y<height){
     bg.globalAlpha=.49;chip(bg,sprites,x,y,o.size*.77,o.style,o.spin,o.angle+rotation);bg.globalAlpha=1;
    }
    settled++;continue;
   }
   next.push(o);
  }
  flight=next;
 }
 function screen(x,y){
  const a=(x-450)*scale,b=(y-mid)*scale;
  return [ox+a*Math.cos(rotation)-b*Math.sin(rotation),oy+a*Math.sin(rotation)+b*Math.cos(rotation)];
 }
 function blade(p){
  ctx.save();ctx.translate(p.x,p.y);ctx.rotate(Math.PI/2+p.t);
  const w=p.w;
  ctx.shadowColor='#120c09ad';ctx.shadowOffsetY=10;ctx.shadowBlur=17;
  ctx.beginPath();ctx.moveTo(-w,0);ctx.lineTo(-w+61,-136);ctx.lineTo(w+150,-136);ctx.lineTo(w+150,0);ctx.closePath();
  const g=ctx.createLinearGradient(-w,-45,w,22);
  ['#16181e','#343844','#1a1c25','#30333a','#121317'].forEach((c,i)=>g.addColorStop(i/4,c));
  ctx.fillStyle=g;ctx.fill();ctx.shadowColor='transparent';ctx.save();ctx.clip();
  for(let x=-w+118;x<w+130;x+=116){
   ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+62,-136);
   ctx.lineWidth=3.5;ctx.strokeStyle='#090b11';ctx.stroke();
   ctx.translate(2,0);ctx.strokeStyle='#b0b4ba9c';ctx.lineWidth=1.25;ctx.stroke();ctx.translate(-2,0);
  }
  ctx.fillStyle='#a6a7ac';ctx.fillRect(-w,-10,2*w+170,10);
  ctx.fillStyle='#fffefa';ctx.fillRect(-w,-4,2*w+170,3);
  for(const [x,y,r] of grit){
   ctx.fillStyle=ink(hue,89,44,.76);
   ctx.fillRect(x*w/76,-y*1.9-3,r*1.62,r);
  }
  ctx.restore();
  const shaft=ctx.createLinearGradient(0,-165,0,13);
  ['#12141c','#49494d','#25262f','#0c0e14','#11171e'].forEach((c,i)=>shaft.addColorStop(i/4,c));
  ctx.fillStyle=shaft;ctx.beginPath();ctx.roundRect(w-10,-144,247,153,16);ctx.fill();
  ctx.fillStyle='#19181b';ctx.fillRect(w+15,-135,191,27);
  if(implement==='Rasp'){
   ctx.fillStyle='#9b9fa6';for(let j=0;j<5;j++)for(let k=-4;k<=4;k++)ctx.fillRect(k*24,-32-j*20,12,7);
  }
  grip({x:w-32,y:-69,angle:Math.PI/2+.05},0);ctx.restore();
 }
 function render(){
  if(dirty)rebuild();
  ctx.drawImage(bed,0,0);
  ctx.save();ctx.translate(ox,oy);ctx.rotate(rotation);ctx.scale(scale,scale);ctx.translate(-450,-mid);
  ctx.save();ctx.translate(-originX/scaleBar,-originY/scaleBar);ctx.scale(1/scaleBar,1/scaleBar);
  supportingHand();ctx.restore();
  miniature();
  for(const o of stuck){shade(o.x-2,o.y+2,o.size*.84,o.size*.64,.65);chip(ctx,sprites,o.x,o.y,o.size,o.style,o.spin,o.angle)}
  if(remaining){
   ctx.save();ctx.shadowColor='#1c0d07ac';ctx.shadowBlur=29;ctx.shadowOffsetX=-13;ctx.shadowOffsetY=20;
   ctx.drawImage(surface,-150,65);ctx.restore();
  }
  if(knife){
   if(knife.brush){
    const p={...knife,r:reach(),angle:1.95};
    tool(p);grip(p,implement==='Leaf blower'?437:194);
   }else blade(knife);
  }
  for(const o of flight){
   const lift=o.z;
   if(lift<48){ctx.fillStyle='#1c130936';ctx.fillRect(o.x-o.size*.4-6,o.y-o.size*.36,o.size*.88,o.size*.9)}
   chip(ctx,sprites,o.x+lift*.45,o.y-lift*.19,o.size*(1+lift*.0014),o.style,o.spin,o.angle);
  }
  ctx.restore();
 }
 const manualOffset=()=>!auto&&level<4&&innerWidth<innerHeight?82:0;
 function advance(dt){
  if(!ready||paused)return;
  time+=dt;clock+=dt;wait-=dt;
  if(holding&&cleaning())sweep(holding);
  if(level===4){
   clearTime+=dt;
   if(clearTime>4.8){fresh();return}
  }else if(level===3&&!stuck.length&&!flight.length&&!holding){
   knife=pass=null;level=4;clearTime=0;updateUI();
  }else if(pass)move(dt);
  else if(!holding){
   if(knife){
    if(knife.brush)knife.y+=dt*1020;
    else{knife.x-=dt*950;knife.y+=dt*510}
    if(knife.y>1240||knife.x< -410)knife=null;
   }
   if(auto&&wait<=0)begin();
  }
  physics(dt);
  removedMass=initial-remaining;barVolume=initial;
  const fraction=1-remaining/initial;
  const release=clamp((fraction-.77)/.23);
  const opened=release*release*(3-2*release);
  if(!holding&&!pan){
   const k=1-Math.exp(-dt*4.8),wide=view==='Wide',lock=view==='Lock'||view==='Move';
   const bob=reduced||wide||lock?0:1-opened;
   rotation=lerp(rotation,(-1.27+.024*bob*Math.sin(time*2))*(1-opened),k);
   scale=lerp(scale,(wide?.74:lock?1.12:.905)*fit()*(1-.22*opened),k);
   if(!lock){ox=lerp(ox,450+8*bob*Math.sin(time*1.6),k);oy=lerp(oy,centre+16*bob*Math.cos(time*2.25)-(manualOffset()),k)}
  }
  for(let i=0;i<5;i++)bend[i]=reduced?.001:Math.max(.001,(1-opened)*(.92+.06*Math.sin(time*1.9+i*.28)));
  render();
 }
 function point(e){
  const b=canvas.getBoundingClientRect(),x=(e.clientX-b.left)*W/b.width-ox,y=(e.clientY-b.top)*height/b.height-oy;
  return {x:450+(x*Math.cos(rotation)+y*Math.sin(rotation))/scale,y:mid+(y*Math.cos(rotation)-x*Math.sin(rotation))/scale};
 }
 function stop(){holding=knife=pass=null;auto=false;paused=false;if(ac)audio()}
 function selected(name){
  stop();implement=name;if(view==='Move')view=$('#view').value='Lock';updateUI();
 }
 // Reuse the accessible tool buttons and keep the layout fixed during a drag.
 $('#kit').onclick=e=>{const b=e.target.closest('button');if(b&&!b.disabled)selected(b.textContent)};
 canvas.onpointerdown=e=>{
  if(!ready||!e.isPrimary||level===4)return;
  if(document.body.classList.contains('cinema')){document.body.classList.remove('cinema');return}
  canvas.setPointerCapture(e.pointerId);
  if(view==='Move'){pan={x:e.clientX,y:e.clientY,ox,oy};return}
  const p=point(e);stop();cutId++;
  holding={...p,t:.16,w:implement==='Blade'?219:reach(),id:e.pointerId,moved:false};
  knife=cleaning()?{...p,brush:true}:holding;updateUI();
 };
 canvas.onpointermove=e=>{
  if(pan){const ratio=W/canvas.clientWidth;ox=clamp(pan.ox+(e.clientX-pan.x)*ratio,50,850);oy=clamp(pan.oy+(e.clientY-pan.y)*ratio,190,1240);render();return}
  if(!holding||e.pointerId!==holding.id)return;
  const p=point(e);
  if(Math.hypot(p.x-holding.x,p.y-holding.y)<4)return;
  const next={...holding,...p,moved:true};
  const n=Math.ceil(Math.hypot(p.x-holding.x,p.y-holding.y)/22);
  const from=holding;
  for(let i=1;i<=n&&holding;i++){
   const q={...next,x:lerp(from.x,p.x,i/n),y:lerp(from.y,p.y,i/n)};
   slice(q,holding);if(holding)holding=q;
  }
  if(holding)knife=cleaning()?{...p,brush:true}:next;
 };
 canvas.onpointerup=()=>{
  pan=null;
  if(!holding)return;
  const p=holding;holding=null;knife=null;
  if(!p.moved){
   if(cleaning())sweep(p);
   else if(blocks.some(b=>b.left&&Math.hypot(b.a-p.x,b.b-p.y)<39))begin(p);
  }
 };
 canvas.onpointercancel=canvas.onlostpointercapture=()=>{pan=null;if(holding){knife=holding=null}};
 $('#mode').onclick=()=>{const run=!auto;stop();auto=run;wait=.06;updateUI()};
 $('#view').onchange=e=>{view=e.target.value;pan=null;updateUI()};
 $('#pause').onclick=()=>{paused=!paused;holding=null;if(ac)audio();updateUI()};
 $('#sound').onclick=()=>{sound=!sound;audio();updateUI()};
 $('#step').onclick=()=>{auto=false;paused=false;if(ac)audio();if(!pass){stop();begin()}updateUI()};
 $('#next').onclick=()=>{paused=false;if(ac)audio();fresh()};
 $('#retry').onclick=()=>fresh(true);
 $('#hide').onclick=()=>document.body.classList.toggle('cinema');

 document.addEventListener('visibilitychange',()=>{pan=null;holding=null;knife=null});
 const frame=t=>{
  const dt=Math.min(.05,(t-last)*.001);last=t;
  if(!document.hidden)advance(dt);
  requestAnimationFrame(frame);
 };
 fresh();requestAnimationFrame(frame);
}

if(macro)crystalStudio();
else{start();requestAnimationFrame(loop);}
})();

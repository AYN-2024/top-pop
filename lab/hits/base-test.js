// Checks for the aimed jump, the light steering after it, and the second jump. Run: node tools/test.js [number of courses]
const E=require('./engine.js'),T=E.T,dt=1/120;let bad=0;
const ok=(name,v,more='')=>{if(!v)bad++;console.log((v?'  ok   ':'  FAIL ')+name,more)};
const flat=()=>{const g=E.make(()=>.5);g.rows=[];g.segs=[{a:-999,b:99999,y:0}];g.nextX=1e9;g.n=5;E.press(g);for(let i=0;i<60;i++)E.step(g,dt);g.events=[];return g};
// one flight: thumb(g,t) is called every step
function fly(g,thumb){const x=g.x;E.press(g);let t=0,h=0,min=1e9,jumps=0,back=false;do{const px=g.x;thumb(g,t);E.step(g,dt);if(g.x<px)back=true;t+=dt;h=Math.max(h,g.y);min=Math.min(min,g.hv);for(const e of g.events.splice(0))if(e.k==='jump'&&e.air)jumps++}while(!g.ground&&t<6);return{far:g.x-x,h,t,min,jumps,back}}
const show=r=>`${r.far.toFixed(0)} px far, ${r.h.toFixed(0)} px high, ${r.t.toFixed(2)} s`;
const again=(at,s)=>{let d=false;return(g,t)=>{if(!d&&t>=at){E.release(g);E.press(g);d=true}if(!d)E.slide(g,s*60*Math.min(1,t/.09),0)}};
// The launch: a slide over 90 ms, then a lift. It has to match version 3 exactly.
const V3=require('../../versions/v3-slide/engine.js'),DIR={back:[-60,0],'back-up':[-42,-42],up:[0,-60],'up-fwd':[42,-42],fwd:[60,0],tap:null};
function launch(E,dir){const g=E.make(()=>.5);g.rows=[];g.segs=[{a:-999,b:99999,y:0}];g.nextX=1e9;g.n=5;E.press(g);for(let i=0;i<60;i++)E.step(g,dt);const x=g.x;E.press(g);let t=0,h=0;do{if(!dir){if(t>=.3&&g.held)E.release(g)}else if(g.held){const k=Math.min(1,t/.09);E.slide(g,dir[0]*k,dir[1]*k);if(t>.12)E.release(g)}E.step(g,dt);t+=dt;h=Math.max(h,g.y)}while(!g.ground);return{far:g.x-x,h,t}}
console.log('the launch, from flat ground');
for(const[n,d]of Object.entries(DIR)){const a=launch(E,d),b=launch(V3,d);ok(n.padEnd(8),Math.abs(a.far-b.far)<1&&Math.abs(a.h-b.h)<.5,show(a)+' (same as version 3)')}
console.log('steering after it');
// the thumb rests during the launch, then slides
const st=(dx,from=.27)=>(g,t)=>{if(t>=from)E.slide(g,dx*Math.min(1,(t-from)/.09),0)};
const mid=fly(flat(),()=>{}),fwd=fly(flat(),st(60)),bk=fly(flat(),st(-60)),tap=fly(flat(),(g,t)=>{if(t>.05)E.release(g)});
for(const[n,r]of Object.entries({'held, middle':mid,forward:fwd,back:bk,'quick tap':tap}))console.log('      ',n.padEnd(13),show(r));
ok('back < middle < forward',bk.far<mid.far&&mid.far<fwd.far);ok('a quick tap is lower than a hold',tap.h<mid.h-20);
let last=0,smooth=true;for(let s=-34;s<=34;s+=2){const f=fly(flat(),st(s)).far;if(s>-34&&(f<last-.01||f-last>20))smooth=false;last=f}ok('everything between is smooth',smooth);
const late=fly(flat(),(g,t)=>E.slide(g,t<.27?0:t<.55?60:-60,0)),late2=fly(flat(),(g,t)=>E.slide(g,t<.27?0:t<.55?-60:60,0));
ok('he can change his mind half way',late.far<fwd.far-10&&late2.far>bk.far+10,`forward then back ${late.far.toFixed(0)} px, back then forward ${late2.far.toFixed(0)} px`);
ok('never backwards',![mid,fwd,bk,tap,late,late2].some(r=>r.back||r.min<=0),'slowest '+bk.min.toFixed(0)+' px/s');
console.log('the second jump');
const two=fly(flat(),again(.55,0)),twoF=fly(flat(),again(.55,1));console.log('       held, middle ',show(two));console.log('       forward      ',show(twoF));
ok('goes further and higher',two.far>mid.far+60&&two.h>mid.h+30);
let n=0;const spam=fly(flat(),(g,t)=>{if(t>.2+n*.09&&t<.7){E.release(g);E.press(g);n++}});ok('only one in a flight',spam.jumps===1,n+' taps');
{const g=flat();E.press(g);for(let i=0;i<20;i++)E.step(g,dt);E.release(g);E.press(g);const u=g.air;while(!g.ground)E.step(g,dt);ok('the ground gives it back',u===0&&g.air===1)}
const row=(g,x,n)=>{g.rows=[{x0:x,n,y:0,wake:999,on:true,dir:-1,col:0,id:9,w:Array.from({length:n},(_,i)=>({x:x+i*T.gap,k:'f',ph:0}))}]};
console.log('the wind');
{const inWind=(d,s)=>{const g=flat();g.level=2;g.v=g.hv=g.base=E.LEVELS[1].v;g.calm=99;if(d){g.gust=d;g.gustT=T.wind.warn+T.wind.ramp}return fly(g,st(s))},mid=inWind(0,0),a=inWind(1,0),b=inWind(-1,0);ok('a full gust moves a jump by less than one head',a.far>mid.far&&b.far<mid.far&&a.far-mid.far<T.gap&&mid.far-b.far<T.gap,`${(a.far-mid.far).toFixed(0)} px on, ${(mid.far-b.far).toFixed(0)} px back`);ok('light steering beats it',inWind(1,-60).far<mid.far&&inWind(-1,60).far>mid.far);
const g=flat();g.level=2;g.calm=.01;let warn=0;while(g.wind===0&&warn<5){E.step(g,dt);if(g.gust)warn+=dt}ok('it shows before it pushes',warn>1,warn.toFixed(2)+' s')}
console.log('on the row');
for(const[name,s]of[['middle',0],['forward',60],['back',-60]]){let best=[];for(let gap=30;gap<330;gap+=4){const g=flat();row(g,g.x+gap,8);E.press(g);let t=0,p=[];while(t<3.5&&g.mode==='run'&&!(p.length&&g.ground)){E.slide(g,s*Math.min(1,t/.09),0);E.step(g,dt);t+=dt;for(const e of g.events.splice(0))if(e.k==='pop')p.push(t)}if(p.length>best.length)best=p}const d=best.slice(1).map((v,i)=>(v-best[i])*1000);ok('landing with '+name+' keeps the rhythm',best.length===8&&Math.max(...d)-Math.min(...d)<9,best.length+' pops, '+Math.min(...d).toFixed(0)+' to '+Math.max(...d).toFixed(0)+' ms')}
{let use=0,tot=0,leap=0;for(let gap=130;gap<=150;gap+=4)for(let early=.01;early<=.07;early+=.01){const g=flat();row(g,g.x+gap,8);E.press(g);let at=0,t=0;const c=flat();row(c,c.x+gap,8);E.press(c);while(t<3&&!at&&c.mode==='run'){E.step(c,dt);t+=dt;if(c.events.splice(0).some(e=>e.k==='pop'))at=t}if(!at)continue;tot++;t=0;let p=false;while(t<at+.1){if(!p&&t>=at-early){E.release(g);E.press(g);p=true}E.step(g,dt);t+=dt;for(const e of g.events.splice(0))if(e.k==='jump'){if(e.air)use++;if(e.off)leap++}}}ok('a tap just before a head leaps from the head and keeps the spare',use===0&&leap===tot,leap+'/'+tot)}
{const g=flat();g.y=14;g.ground=false;g.vy=200;g.offT=1;g.chain=5;E.press(g);const a=g.events.some(e=>e.air);const q=flat();q.y=14;q.ground=false;q.vy=200;q.offT=1;q.chain=0;E.press(q);ok('just above the ground it saves a chain, but is not wasted without one',a&&!q.events.some(e=>e.air))}
// Every row must be reachable from the one before. Skim to the last head, leap, and try steering and second-jump times.
function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const copy=g=>({...g,events:[],segs:[...g.segs],rows:g.rows.map(r=>({...r,w:r.w.map(w=>({...w}))}))});
// plan: aim = launch slide, s = steering, at = second jump time (0 = none), s2 = steering after it, delay = thumb is late by this much
function run(q,id,N,{aim,s,at,s2,delay}){let t=-delay,a=false,b=false;for(let j=0;j<460&&q.mode==='run';j++){if(!a&&t>=0){E.press(q);a=true}if(a){if(aim&&!b&&q.shape>0)E.slide(q,...aim);if(at&&!b&&t>=at){E.release(q);E.press(q);b=true}if(q.popT>.16&&q.shape<=0)q.s=b?s2:s}E.step(q,dt);t+=dt;if(a&&t>.1&&(q.ground||q.popT<.1))break}
 for(let j=0;j<140&&q.mode==='run'&&!q.ground;j++)E.step(q,dt);const r=q.rows.find(z=>z.id===id);return q.mode==='run'?N-(r?r.w.length:0):0}
const AIM=[null,[60,0],[52,-30],[30,-52],[0,-60],[-42,-42],[-60,0]],one=[],dbl=[];for(const aim of AIM)for(const s of[-1,0,1]){one.push({aim,s,at:0,s2:s,delay:0});for(const at of[.35,.6,.85,1.05])for(const s2 of[-1,0,1])dbl.push({aim,s,at,s2,delay:0})}
const K={};let gateBad=0,plain=0,wr=0,wo=0;
for(let c=1;c<=(+process.argv[2]||18);c++){const lv=1+(c-1)%9,L=E.make(rng(c*7919));L.from=lv;E.reset(L);L.mode='run';while(L.rows.length<24){const m=L.rows.length;L.nextX=0;L.x=0;L.rows[0].x0=1e9;E.step(L,1e-6);L.rows[0].x0=409;if(L.rows.length===m)break}

 // and the gate at the end of it: nothing that is already on the screen may change
 if(lv<9){L.x=L.rows[18].x0;const X0=L.x;L.view=240;L.nextX=1e9;L.rows[0].x0=409;L.rows=L.rows.filter(r=>r.x0>X0-100||r===L.rows[0]);const seen=()=>JSON.stringify([L.rows.filter(r=>r.x0>X0-100&&r.x0<X0+240).map(r=>[r.id,r.x0]),L.segs.filter(s=>s.b>X0-100&&s.a<X0+240).map(s=>[s.a,Math.min(s.b,X0+240),s.y])]),was=seen();L.score=E.GATES[lv-1];L.wait=null;E.step(L,1e-9);if(seen()!==was||!L.wait||L.wait.x<X0+240)gateBad++}
 for(let i=1;i<L.rows.length-1;i++){const a=L.rows[i],b=L.rows[i+1],N=b.w.length,g={...L,x:a.x0-60,y:a.y+T.head+1,vy:0,ground:false,mode:'run',lives:0,n:i+2,chain:3,safe:0,nextX:1e9,wait:{x:1e9},calm:1e9,events:[],popT:9,s:0,air:1,segs:L.segs.filter(q=>q.b>a.x0-400&&q.a<b.x0+500),rows:[a,b].map(r=>({...r,on:false,w:r.w.map(w=>({...w}))}))};g.hv=g.v=E.LEVELS[lv-1].v;
  let z=0;while(g.rows[0].w.length>1&&z++<600&&g.mode==='run'&&!g.ground){if(g.rows[0].w.length===a.w.length&&g.rows[0].w[0].x-g.x>14){g.y=a.y+T.head+1;g.vy=0}E.step(g,dt)}
  if(g.rows[0].w.length!==1||g.mode!=='run')continue;while(g.rows[0].w[0].x-g.x>9&&g.rows[0].w.length&&z++<700)E.step(g,dt);
  const k=K[b.kind]=K[b.kind]||{rows:0,one:0,any:0,share1:0,share2:0};k.rows++;let h1=0,h2=0;for(const p of one)if(run(copy(g),b.id,N,p)>=2)h1++;for(const p of dbl)if(run(copy(g),b.id,N,p)>=2)h2++;if(b.kind==='gate'&&one.filter(p=>!p.aim).some(p=>run(copy(g),b.id,N,p)>=6))plain++;
  if(lv>1)for(const d of[1,-1]){wr++;const w=()=>Object.assign(copy(g),{gust:d,gustT:T.wind.warn+.3,level:lv});if(one.some(p=>run(w(),b.id,N,p)>=2)||dbl.some(p=>run(w(),b.id,N,p)>=2))wo++}
  if(h1)k.one++;if(h1||h2)k.any++;k.share1+=h1/one.length;k.share2+=h2/dbl.length}}
console.log('can the chain go on? (landing on at least two of the next row)');let R=0,A=0;for(const n in K){const k=K[n];R+=k.rows;A+=k.any;console.log('      ',n.padEnd(5),`${k.any}/${k.rows} possible, ${k.one} with one jump | share of tries that work: one jump ${(k.share1/k.rows*100).toFixed(0)}%, two ${(k.share2/k.rows*100).toFixed(0)}%`)}
ok('nearly every row can be reached',A/R>.97,A+'/'+R);
ok('and in a full gust, from behind or in the face',wo/wr>.97,wo+'/'+wr);
ok('a gate is laid out of sight',gateBad===0);ok('a plain tap carries the chain through every gate',plain===K.gate.rows,plain+'/'+K.gate.rows);
console.log(bad?bad+' FAILED':'all passed');process.exit(bad?1:0);

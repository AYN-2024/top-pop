// Checks for the aimed jump. Run: node tools/test.js
const E=require('../engine.js'),T=E.T,dt=1/120;
const DIR={back:[-60,0],'back-up':[-42,-42],up:[0,-60],'up-fwd':[42,-42],fwd:[60,0],tap:null};
// a thumb: slides over 90 ms, then lifts
function thumb(g,dir,t){if(!dir){if(t>=.3&&g.held)E.release(g);return}const k=Math.min(1,t/.09);if(g.held){E.slide(g,dir[0]*k,dir[1]*k);if(t>.12)E.release(g)}}
function flat(){const g=E.make(()=>.5);g.rows=[];g.segs=[{a:-999,b:9999,y:0}];g.nextX=1e9;g.n=9;E.press(g);E.step(g,dt);return g}
console.log('one jump from flat ground: far, high, time');let far={};
for(const[k,d]of Object.entries(DIR)){const g=flat();for(let i=0;i<60;i++)E.step(g,dt);const x=g.x;E.press(g);let t=0,h=0,minv=9e9;do{thumb(g,d,t);E.step(g,dt);t+=dt;h=Math.max(h,g.y);minv=Math.min(minv,g.hv)}while(!g.ground&&t<3);far[k]=g.x-x;console.log(' ',k.padEnd(8),(g.x-x).toFixed(0).padStart(4)+' px',h.toFixed(0).padStart(4)+' px',t.toFixed(2)+' s','slowest',minv.toFixed(0))}
console.log('  order back < back-up < up < up-fwd < fwd:',far.back<far['back-up']&&far['back-up']<far.up&&far.up<far['up-fwd']&&far['up-fwd']<far.fwd);
let sm=true,last=1e9;for(let a=0;a<=180;a+=3){const g=flat();for(let i=0;i<60;i++)E.step(g,dt);const x=g.x;E.press(g);let t=0;const d=[60*Math.cos(a*Math.PI/180),-60*Math.sin(a*Math.PI/180)];do{thumb(g,d,t);E.step(g,dt);t+=dt}while(!g.ground);const f=g.x-x;if(f>last+3||last-f>30&&last<1e8)sm=false;last=f}console.log('  every 3 degrees in between is smooth:',sm);
console.log('land on the row with each slide: pops, ms between pops');
for(const[k,d]of Object.entries(DIR)){const g=flat();for(let i=0;i<60;i++)E.step(g,dt);let best=null;for(let gap=10;gap<330;gap+=6){const q=JSON.parse(JSON.stringify({...g,rnd:0}));q.rnd=()=>.5;q.rows=[{x0:q.x+gap,n:8,y:0,wake:999,on:true,dir:-1,col:0,id:1,w:Array.from({length:8},(_,i)=>({x:q.x+gap+i*T.gap,k:'f',ph:0}))}];q.events=[];E.press(q);let t=0,p=[];for(let i=0;i<400&&q.mode==='run';i++){thumb(q,d,t);E.step(q,dt);t+=dt;for(const e of q.events.splice(0))if(e.k==='pop')p.push(t)}if(!best||p.length>best.length)best=p}const df=best.slice(1).map((v,i)=>(v-best[i])*1000);console.log(' ',k.padEnd(8),best.length,'pops',df.length?Math.min(...df).toFixed(0)+'-'+Math.max(...df).toFixed(0)+' ms':'')}
// Can the chain always go on? Skim each row to its last head, then try taps and slides and count what the next row gives.
function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const tries=[];for(const h of[.05,.12,.2,.3,.45])tries.push(['tap',null,h]);for(const a of[0,30,60,90,120,150,180])tries.push([a<45?'fwd':a<=135?'up':'back',[60*Math.cos(a*Math.PI/180),-60*Math.sin(a*Math.PI/180)],0]);
const copy=g=>({...g,sl:[...g.sl],events:[],segs:[...g.segs],rows:g.rows.map(r=>({...r,w:r.w.map(w=>({...w}))}))});
const K={};let tot=0,ok=0;
for(let s=1;s<=(+process.argv[2]||10);s++){const L=E.make(rng(s*7919));L.mode='run';while(L.rows.length<26){L.nextX=0;L.x=0;const n=L.rows.length;L.rows[0].x0=1e9;E.step(L,1e-6);L.rows[0].x0=135+172+45+33;if(L.rows.length===n)break}
 for(let i=1;i<L.rows.length-1;i++){const a=L.rows[i],b=L.rows[i+1];const g={...L,x:a.x0-60,y:a.y+T.head+1,vy:0,ground:false,mode:'run',lives:0,n:i+2,chain:3,safe:0,nextX:1e9,sl:[0,0],events:[],segs:L.segs.filter(q=>q.b>a.x0-400&&q.a<b.x0+500),rows:[a,b].map(r=>({...r,on:false,w:r.w.map(w=>({...w}))})),v:Math.min(T.runMax,T.run+Math.max(0,i-3)*2.2)};g.hv=g.v;
  let guard=0;while(g.rows[0].w.length>1&&guard++<600&&g.mode==='run'&&!g.ground){if(g.rows[0].w[0].x-g.x>14&&g.rows[0].w.length===a.w.length){g.y=a.y+T.head+1;g.vy=0}E.step(g,dt)}
  if(process.env.D&&i<4)console.log(s,i,g.mode,g.ground,g.rows[0]&&g.rows[0].w.length,g.x.toFixed(0),g.y.toFixed(0),a.x0.toFixed(0),a.y,guard);
  if(g.rows[0].w.length!==1||g.mode!=='run')continue;while(g.rows[0].w[0].x-g.x>13&&guard++<700)E.step(g,dt);
  tot++;const k=K[b.kind]=K[b.kind]||{rows:0,linked:0,tap:0,fwd:0,up:0,back:0,bestLeft:0};k.rows++;const w={};let best=99;
  for(const dl of[0,.06,.12])for(const[nm,d,h]of tries){const q=copy(g),id=b.id,N=b.w.length;let t=-dl,p=false;for(let j=0;j<330&&q.mode==='run';j++){if(!p&&t>=0){E.press(q);p=true}if(p){if(d)thumb(q,d,t);else if(t>=h&&q.held)E.release(q)}E.step(q,dt);t+=dt;if(p&&q.ground)break}const r=q.rows.find(z=>z.id===id),left=r?r.w.length:0;if(q.top>=0&&left<N&&q.chain>=0){const got=N-left;if(got>=2){w[nm]=1;best=Math.min(best,left)}}}
  if(best<99){ok++;k.linked++;k.bestLeft+=best}for(const n in w)k[n]++}}
console.log('the chain can go on from',ok+'/'+tot,'rows');for(const n in K){const k=K[n];console.log(' ',n.padEnd(5),k.linked+'/'+k.rows,'| works with: tap',k.tap,'forward',k.fwd,'up',k.up,'back',k.back,'| heads missed at best',(k.bestLeft/k.linked).toFixed(1))}

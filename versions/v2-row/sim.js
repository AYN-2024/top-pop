// Stand-in players. "aim" plans the hold that lands on the first head of the next row; noise is how badly the thumb does it. Not people.
const E=require('./engine.js'),T=E.T;
function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const ga=r=>Math.sqrt(-2*Math.log(r()+1e-9))*Math.cos(6.283*r());
function fly(h,hold,h2,v0){let y=h,vy=-v0,t=0;const d=1/240;while(t<2){vy=Math.min(T.fall,vy+((vy<-T.skim-5&&t>hold)?T.gCut:T.g)*d);y-=vy*d;t+=d;if(vy>0&&y<=h2)return t}return 2}
function run(seed,j){const r=rng(seed),g=E.make(rng(seed*31+7));E.press(g);E.release(g);let rel=0,plan=null,log=[],why='',t=0;
 for(let i=0;i<120*180&&g.mode==='run';i++){const dt=1/120;t+=dt;
  if(rel>0){rel-=dt;if(rel<=0)E.release(g)}
  const next=g.rows.find(q=>q.w.length&&q.w[q.w.length-1].x>g.x+2);
  const cur=g.rows.find(q=>q.w.length&&q.w[0].x<g.x+30&&q.w[q.w.length-1].x>g.x-6&&g.y>=q.y+15);
  const go=(tr,off)=>{const c=(tr.w[0].x-g.x)/(g.v+T.walk*(tr.on?-tr.dir:0.6));let best=.02,bd=9;for(let h=.02;h<.6;h+=.02){const a=fly(g.y,h,tr.y+T.head,off?T.leap:T.jump);const d=Math.abs(a-(c+.03));if(d<bd){bd=d;best=h}}E.press(g);rel=Math.max(.02,best+ga(r)*j)};
  if(rel<=0){
   if(cur&&!g.ground){const lastw=cur.w[cur.w.length-1];if(cur.w.length===1&&!plan){plan={t:(lastw.x-g.x)/(g.v+T.walk)-.04+ga(r)*j*.8,row:cur}}}
   if(plan){plan.t-=dt;if(plan.t<=0){const tr=g.rows.find(q=>q!==plan.row&&q.x0>plan.row.x0&&q.w.length);plan=null;if(tr)go(tr,1)}}
   else if(g.ground&&next){const sg=E.segAt(g,g.x+22+ga(r)*j*60);const c=(next.w[0].x-g.x)/(g.v+T.walk),f=E.full(next.y+T.head-g.y,T.jump);if(!sg||sg.y>g.y+5){E.press(g);rel=.4}else if(f&&c<f*.93+ga(r)*j&&c>.2&&next.y<=g.y+5)go(next)}}
  E.step(g,dt);for(const e of g.events.splice(0)){if(e.k==='chain')log.push(e.n);if(e.k==='end')why=e.why}}
 return{s:g.score,top:g.top,t,rows:g.n,popped:g.popped,why}}
for(const[k,j]of Object.entries({perfect:0,good:.025,ok:.05,shaky:.09})){const a=[];for(let s=1;s<=300;s++)a.push(run(s*7919,j));const q=(f,x)=>a.map(f).sort((m,n)=>m-n)[Math.floor(a.length*x)];
console.log(k.padEnd(8),'secs p10/50/90',q(a=>a.t,.1).toFixed(0),q(a=>a.t,.5).toFixed(0),q(a=>a.t,.9).toFixed(0),'| top chain p50/p90',q(a=>a.top,.5),q(a=>a.top,.9),'| score p50',q(a=>a.s,.5),'| first row 8:',(a.filter(x=>x.top>=8).length/3).toFixed(0)+'%','| bump/sea',a.filter(x=>x.why==='bump').length,a.filter(x=>x.why==='sea').length)}

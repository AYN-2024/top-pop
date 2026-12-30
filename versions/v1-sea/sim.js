// A stand-in player, to see how long runs last. Reaction delay + shaky aim. Not a person.
const E=require('./engine.js');
function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const ga=r=>Math.sqrt(-2*Math.log(r()+1e-9))*Math.cos(6.283*r());
function run(seed,{react,shake,think}){const r=rng(seed),g=E.make(740,r);E.press(g);let tgt=null,wait=react,err=0,pops=0,t=0,held=0,cause='';
 for(let i=0;i<120*240&&(g.mode==='air');i++){const dt=1/120;t+=dt;
  if(g.freeze===0&&!g.drop){ if(!g.hold){wait-=dt;if(wait<=0)E.press(g);}
   else{ held+=dt; const cand=g.cols.filter(c=>!c.fall&&c.rise>.8&&E.topY(c)>g.y+14);
    if(!tgt||!cand.includes(tgt)){tgt=cand.sort((a,b)=>(Math.abs(a.x-g.x)-a.members.length*25+(a.members[0].k==='u'?140:0))-(Math.abs(b.x-g.x)-b.members.length*25+(b.members[0].k==='u'?140:0)))[0];err=ga(r)*shake;held=0;}
    if(tgt){const d=tgt.x+err-g.tx;E.move(g,Math.sign(d)*Math.min(Math.abs(d),520*dt));if(held>think&&Math.abs(tgt.x+err-g.x)<6)E.release(g);}}}
  E.step(g,dt);for(const e of g.events.splice(0)){if(e.k==='pop')pops++;if((e.k==='pop'&&(e.last||e.soft))||e.k==='clang'){tgt=null;wait=react;held=0}if(e.k==='splash')cause='sea'}}
 return{score:g.score,t,pops}}
const P={new:{react:.35,shake:26,think:.35},ok:{react:.25,shake:17,think:.22},good:{react:.17,shake:10,think:.12}};
for(const[k,p]of Object.entries(P)){const a=[];for(let s=1;s<=400;s++)a.push(run(s*7919,p));const q=(f,x)=>a.map(f).sort((m,n)=>m-n)[Math.floor(a.length*x)];
console.log(k.padEnd(5),'score p10/50/90',q(a=>a.score,.1),q(a=>a.score,.5),q(a=>a.score,.9),'| secs p50/p90',q(a=>a.t,.5).toFixed(1),q(a=>a.t,.9).toFixed(1),'| zero',(a.filter(x=>!x.score).length/4).toFixed(0)+'%','pops/s',(a.reduce((s,x)=>s+x.pops,0)/a.reduce((s,x)=>s+x.t,0)).toFixed(2))}

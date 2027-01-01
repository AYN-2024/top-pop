// Where does he slow down? A perfect thumb for 150 s on six roads: real forward speed in each part of the run, and every drop of the clock. node lab/sky/slow.cjs [folder of another build]
const D=process.argv[2]||__dirname,E=require(D+'/engine.js'),A=require(D+'/accept.cjs'),dt=1/120;
const B={},ev=[];let tl=[];
for(let s=1;s<=6;s++){const g=A.mk(s,true);g.on.sky=true;E.reset(g);g.restT=9;E.press(g);E.release(g);let t=0,id=null,was=null,flag='',px=g.x,pr=g.rate,pt=g.times;while(t<150&&g.mode==='run'){const r=g.popT<.1&&g.rows.find(r=>r.id===g.met);if(r&&!r.w.some(w=>w.x>g.x+1&&w.x-g.x<34)&&id!==r.id){id=r.id;E.press(g);E.release(g);}else if(g.edge&&g.popT<.1&&id!==g.met&&g.birds.some(b=>b.id===g.met)){id=g.met;E.press(g);E.release(g);}g.lives=2;if(g.ground||g.wall){const w=g.rows.flatMap(r=>r.w).find(w=>w.x>g.x),q=g.segs.find(q=>q.a>g.x&&q.y>g.y+5);if(g.wall||Math.min(w?w.x:1e9,q?q.a:1e9)-g.x<66){E.press(g);E.release(g);}}
const x0=g.x;E.step(g,dt);const R=dt/g.rate;t+=R;
const fl=g.boss&&g.boss.st==='wait'&&g.boss.hits>0?'fight':g.boss&&g.boss.st==='wait'&&g.boss.x-g.x<900?'near boss':g.ground?'ground':g.birds.some(b=>b.st==='wait'&&b.x>g.x-5&&b.x<g.x+300)||(typeof g.met==='string'&&g.met[0]==='b')?'birds':g.y<75?'rows':'leap';
const k=fl;const b=B[k]=B[k]||{t:0,d:0,v:0,n:0,tm:0,hist:[]};b.t+=R;b.d+=g.x-x0;b.tm+=g.times*R;b.hist.push((g.x-x0)/dt/g.v);
if(g.times<pt-.04)ev.push([s,t.toFixed(0)+'s','x'+pt.toFixed(2)+'->'+g.times.toFixed(2),'L'+g.level,'v'+g.v.toFixed(0),'tide'+g.tide,fl,'chain'+g.chain].join(' '));pt=g.times;
if(s===1&&Math.floor(t*2)!==Math.floor((t-R)*2)&&t<150)tl.push(t.toFixed(0)+':'+g.times.toFixed(2)+'/'+g.rate.toFixed(2)+'/L'+g.level+'/v'+g.v.toFixed(0)+'/'+((g.x-px)/.5|0)+(fl==='leap'?'':'('+fl+')'));if(Math.floor(t*2)!==Math.floor((t-R)*2))px=g.x;
g.events.length=0;}}
for(const k in B){const b=B[k];b.hist.sort((x,y)=>x-y);console.log(k.padEnd(10),'share of time',b.t.toFixed(0),'px/s',(b.d/b.t).toFixed(0),'mean x'+(b.tm/b.t).toFixed(2),'px/s per x',(b.d/b.tm).toFixed(0),'run speed share p10/50/90',[.1,.5,.9].map(p=>b.hist[b.hist.length*p|0].toFixed(2)).join(' '));}
console.log(ev.slice(0,14).join('\n'));console.log(tl.filter((_,i)=>i%2).join('  '));

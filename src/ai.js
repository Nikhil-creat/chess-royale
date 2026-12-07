'use strict';
(async()=>{
const $=q=>document.querySelector(q),NAME={p:'pawn',n:'knight',b:'bishop',r:'rook',q:'queen',k:'king'};
let KB=[],hint=null,heat=false;const df={};
try{KB=await(await fetch('/data/openings.json')).json()}catch{}
const tok=t=>t.toLowerCase().match(/[a-z0-9]+/g)||[];
KB.forEach(k=>{k.t=tok(k.name+' '+k.text);new Set(k.t).forEach(w=>df[w]=(df[w]||0)+1)});
const idf=w=>Math.log(1+KB.length/(df[w]||.5)),vec=ts=>{const v={};ts.forEach(w=>v[w]=(v[w]||0)+idf(w));return v};
function cos(a,b){let d=0,x=0,y=0;for(const k in a){x+=a[k]**2;if(b[k])d+=a[k]*b[k]}for(const k in b)y+=b[k]**2;return x&&y?d/Math.sqrt(x*y):0}
const mv=()=>hist.map(h=>h.san.replace(/[+#]/g,'')).join(' ');
function retrieve(q,useMoves=true){const m=useMoves?mv():'',qv=vec(tok(q));
 return KB.map(k=>({k,sc:(m&&(m+' ').startsWith(k.moves+' ')||m===k.moves?.5+.05*k.moves.split(' ').length:0)+(m&&k.moves.startsWith(m)?.2:0)+cos(qv,vec(k.t))}))
  .filter(r=>r.sc>.05).sort((a,b)=>b.sc-a.sc).slice(0,3).map(r=>r.k)}
function cnn(st){const W=Array(64).fill(0),Bk=Array(64).fill(0);
 st.b.forEach((p,i)=>{if(p)(col(p)=='w'?W:Bk)[i]=V[p.toLowerCase()]/100||1});
 const K=[[1,2,1],[2,4,2],[1,2,1]],conv=P=>P.map((_,i)=>{let a=0;const r=i>>3,c=i&7;for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++)if(on(r+y,c+x))a+=P[(r+y)*8+c+x]*K[y+1][x+1];return Math.max(0,a/16)});
 const cw=conv(W),cb=conv(Bk),h=cw.map((v,i)=>Math.tanh(v-cb[i]));return{h,score:h.reduce((a,b)=>a+b,0)}}
function threats(){const me=s.t,o=me=='w'?'b':'w',out=[];
 s.b.forEach((p,i)=>{if(!p||p.toLowerCase()=='k')return;const mine=col(p)==me,n=NAME[p.toLowerCase()];
  if(mine&&att(s.b,i,o)&&!att(s.b,i,me))out.push(`your ${n} on ${sq(i)} is attacked and undefended`);
  if(!mine&&att(s.b,i,me)&&!att(s.b,i,o))out.push(`the ${n} on ${sq(i)} can be won`)});return out}
const analyze=()=>legal(s).map(m=>({m,v:-srch(mk(s,m),1,-1e9,1e9)})).sort((a,b)=>b.v-a.v).slice(0,3);
const mname=m=>san(s,m,mk(s,m));
function paint(){[...document.querySelector('#board').children].forEach(e=>{const i=+e.dataset.i;e.style.backgroundImage='';e.style.outline='';
 if(heat){const v=cnn(s).h[i],a=Math.min(.6,Math.abs(v)*.7);if(a>.04){const c=v>0?`rgba(201,164,92,${a})`:`rgba(40,120,210,${a})`;e.style.backgroundImage=`linear-gradient(${c},${c})`}}
 if(hint&&(hint.f==i||hint.t==i))e.style.outline='3px dashed #fff'})}
function opening(){const r=KB.filter(k=>(mv()+' ').startsWith(k.moves+' ')||mv()===k.moves).sort((a,b)=>b.moves.length-a.moves.length)[0];
 $('#opn').textContent=hist.length?(r?`${r.name} (${r.eco}): ${r.text}`:'No named opening yet.'):'Play a move to detect the opening.'}
const _r=render;render=function(){_r();hint=null;paint();opening();tips();badges()};
function show(tr){$('#trace').innerHTML=tr.map(([k,t])=>`<li><b>${k}</b> ${t.replace(/</g,'&lt;')}</li>`).join('')}
async function coach(){if(over||busy)return;const tr=[],log=(k,t)=>{tr.push([k,t]);show(tr)},me=s.t=='w'?'White':'Black';
 log('Observe',`${me} to move (ply ${hist.length+1})${chk(s)?', king in check':''}.`);
 const th=threats();log('Tool: threats',th.length?th.join('; ')+'.':'No hanging pieces.');
 const op=retrieve(mv()||'opening principles')[0];log('Tool: RAG',op?`${op.name} (${op.eco}) - ${op.text}`:'No opening match; middlegame principles apply.');
 const c=cnn(s);log('Tool: CNN',`Convolutional influence map says ${c.score>.5?'White':c.score<-.5?'Black':'neither side'} controls more space (${c.score.toFixed(1)}).`);
 const cand=analyze();log('Tool: search',cand.map(x=>`${mname(x.m)} (${(x.v/100).toFixed(2)})`).join(', '));
 const plan=chk(s)?'resolve the check first':th.some(t=>t.startsWith('your'))?'rescue the attacked piece':hist.length<12?'develop pieces, fight for the centre, castle':'play the highest-scoring move';
 log('Plan',plan+'.');log('Advice',`Try ${mname(cand[0].m)}. It scores best after a 2-ply search.`);
 hint=cand[0].m;paint();
 let done=false;try{const r=await fetch('/api/coach',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({trace:tr.map(x=>x.join(': ')).join('\n')})});if(r.ok){const j=await r.json();if(j.text){log('AI ('+(j.provider||'cloud')+')',j.text);done=true}}}catch{}
 const key=sessionStorage.getItem('gk');if(key&&!done){try{const r=await fetch('https://api.groq.com/openai/v1/chat/completions',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+key},body:JSON.stringify({model:'llama-3.3-70b-versatile',max_tokens:160,messages:[{role:'system',content:'You are a concise chess coach. Explain the plan in 2 sentences.'},{role:'user',content:tr.map(x=>x.join(': ')).join('\n')}]})});const j=await r.json();log('LLM',j.choices[0].message.content)}catch{log('LLM','Request failed. Check your key.')}}}
$('#coachbtn').onclick=coach;
$('#heatbtn').onclick=()=>{heat=!heat;$('#heatbtn').setAttribute('aria-pressed',heat);paint()};
$('#gk').value=sessionStorage.getItem('gk')||'';$('#gk').onchange=e=>sessionStorage.setItem('gk',e.target.value.trim());
async function search(){const q=$('#q').value.trim();if(!q)return;let r;
 try{const x=await fetch('/api/openings/search?q='+encodeURIComponent(q));if(!x.ok)throw 0;r=(await x.json()).results}catch{r=retrieve(q,false)}
 $('#res').innerHTML=r.length?r.map(k=>`<li><b>${k.name}</b> (${k.eco}) <code>${k.moves}</code><br>${k.text}</li>`).join(''):'<li>No match. Try "solid defence" or "attack on f7".</li>'}
$('#qbtn').onclick=search;$('#q').onkeydown=e=>{if(e.key=='Enter')search()};
function ping(){const b=$('#api');b.classList.remove('ok');if(!navigator.onLine){b.textContent='Offline mode';return}
 fetch('/api/health').then(r=>r.ok?r.json():Promise.reject()).then(()=>{b.textContent='API online';b.classList.add('ok')}).catch(()=>{b.textContent='Browser mode'})}
addEventListener('online',ping);addEventListener('offline',ping);ping();

const esc=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* ---- Offline Arena: round-robin for 2-8 players on one device ---- */
let T;try{T=JSON.parse(localStorage.getItem('cra'))}catch{}T=T||{p:[],g:[],cur:null};
const saveT=()=>{try{localStorage.setItem('cra',JSON.stringify(T))}catch{}};
function arena(){
 $('#matches').innerHTML=T.g.map((g,i)=>`<div class="match"><span>${esc(T.p[g.w])} vs ${esc(T.p[g.b])}</span>${g.r==null?`<button class="b" data-i="${i}">Play</button>`:`<b>${g.r==1?'1-0':g.r==0?'0-1':'½-½'}</b>`}</div>`).join('');
 const pts=T.p.map(()=>({pt:0,n:0}));T.g.forEach(g=>{if(g.r==null)return;pts[g.w].pt+=g.r;pts[g.b].pt+=1-g.r;pts[g.w].n++;pts[g.b].n++});
 $('#tbl').innerHTML=T.p.length?'<tr><th>Player</th><th>Played</th><th>Points</th></tr>'+T.p.map((n,i)=>[n,pts[i]]).sort((x,y)=>y[1].pt-x[1].pt).map(([n,p])=>`<tr><td>${esc(n)}</td><td>${p.n}</td><td>${p.pt}</td></tr>`).join(''):'';
 if(T.cur!=null&&T.g[T.cur])$('#vs').textContent=`${T.p[T.g[T.cur].w]} (White) vs ${T.p[T.g[T.cur].b]} (Black)`;else $('#vs').textContent=''}
$('#arenaMake').onclick=()=>{const p=[...new Set($('#names').value.split(',').map(x=>x.trim().slice(0,20)).filter(Boolean))].slice(0,8);
 if(p.length<2){toast('Add at least 2 different names, separated by commas.');return}
 T={p,g:[],cur:null};for(let i=0;i<p.length;i++)for(let j=i+1;j<p.length;j++)T.g.push((i+j)%2?{w:i,b:j,r:null}:{w:j,b:i,r:null});saveT();arena();toast(`${T.g.length} matches created`)};
$('#arenaReset').onclick=()=>{T={p:[],g:[],cur:null};saveT();arena()};
$('#matches').onclick=e=>{const b=e.target.closest('button[data-i]');if(!b)return;T.cur=+b.dataset.i;saveT();$('#mode').value='2p';$('#rot').checked=true;fresh();arena();document.getElementById('play').scrollIntoView({behavior:'smooth'})};
window.onGameEnd=w=>{const g=T.cur!=null&&T.g[T.cur];if(!g)return;g.r=w=='w'?1:w=='b'?0:.5;T.cur=null;saveT();arena()};
arena();
/* ---- Training: mate-in-1 puzzles ---- */
const PZ=['6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1','r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5Q2/PPPP1PPP/RNB1K1NR w KQkq - 0 1','6rk/6pp/8/6N1/8/8/8/6K1 w - - 0 1','7k/5Q2/6K1/8/8/8/8/8 w - - 0 1','rnbqkbnr/pppp1ppp/8/4p3/6P1/5P2/PPPPP2P/RNBQKBNR b KQkq - 0 2','k7/8/1K6/8/8/8/8/7R w - - 0 1'];
function fromFen(f){const[p,t,c,ep,h]=f.split(' ');const b=[];for(const ch of p){if(ch=='/')continue;if(+ch)for(let i=0;i<+ch;i++)b.push('');else b.push(ch)}return{b,t,c:c=='-'?'':c,ep:ep=='-'?-1:'abcdefgh'.indexOf(ep[0])+(8-ep[1])*8,h:+h||0}}
let pi=0;try{pi=+localStorage.getItem('pzi')||0}catch{}
$('#puzBtn').onclick=()=>{const f=PZ[pi%PZ.length];pi++;try{localStorage.setItem('pzi',pi)}catch{}
 $('#mode').value='2p';$('#rot').checked=false;T.cur=null;fresh();puz=true;s=fromFen(f);flip=false;render();toast(`Puzzle ${(pi-1)%PZ.length+1}/${PZ.length}: find checkmate in 1`);document.getElementById('play').scrollIntoView({behavior:'smooth'})};
/* ---- Recommendations ---- */
let recOn=false,tipList=[];
function tips(){const el=$('#recs');if(!recOn||over||busy||puz||($('#mode').value=='ai'&&s.t=='b')){el.innerHTML='';return}
 tipList=analyze();el.innerHTML=tipList.map((x,i)=>`<button class="b" data-i="${i}">${esc(mname(x.m))}<small>${(x.v/100).toFixed(1)}</small></button>`).join('')}
$('#tipBtn').onclick=()=>{recOn=!recOn;$('#tipBtn').setAttribute('aria-pressed',recOn);tips()};
$('#recs').onclick=e=>{const b=e.target.closest('button[data-i]');if(b){hint=tipList[+b.dataset.i].m;paint()}};
function recs(){const st=$('#style').value;
 $('#orec').innerHTML=KB.filter(k=>k.style==st).slice(0,3).map(k=>`<li><b>${esc(k.name)}</b> (${esc(k.eco)}) <code>${esc(k.moves)}</code><br>${esc(k.text)}</li>`).join('');
 const t=getSt(),n=t.w+t.l+t.d,r=(t.w+t.d/2)/(n||1),lv=+$('#lvl').value;
 $('#lrec').textContent=n<3?'Play 3 games against the engine to get a level recommendation.':r>.7?(lv<3?'You win most games. Try the next engine level.':'You are beating Master level. Try two-player games against a stronger human.'):r<.3?(lv>1?'Games are tough right now. Try a lower level and use Live move tips.':'Use Live move tips and the puzzles to sharpen tactics.'):'Your current level looks like a good match.'}
$('#style').onchange=recs;$('#lvl').addEventListener('change',recs);recs();
const BADGES=[['First win',()=>getSt().w>=1],['Regular',()=>{const t=getSt();return t.w+t.l+t.d>=5}],['Puzzle starter',()=>(+localStorage.getItem('crp')||0)>=1],['Puzzle master',()=>(+localStorage.getItem('crp')||0)>=6],['Arena host',()=>T.g.length>0]];
let seen=null;
function badges(){const got=BADGES.map(([n,f])=>{try{return[n,!!f()]}catch{return[n,false]}});
 $('#badges').innerHTML=got.map(([n,ok])=>`<span class="bdg${ok?' ok':''}">${ok?'★ ':'☆ '}${esc(n)}</span>`).join('');
 const now=got.filter(x=>x[1]).map(x=>x[0]);if(seen){const nw=now.filter(n=>!seen.includes(n));if(nw.length)toast('Achievement unlocked: '+nw[0])}seen=now}
badges();
if(T.cur!=null)arena();
render();
})();

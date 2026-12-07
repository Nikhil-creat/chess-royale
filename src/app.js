'use strict';
const $=s=>document.querySelector(s),col=p=>p<'a'?'w':'b',on=(r,c)=>r>=0&&r<8&&c>=0&&c<8;
const GL={p:'♟\uFE0E',n:'♞',b:'♝',r:'♜',q:'♛',k:'♚'},V={p:100,n:320,b:330,r:500,q:900,k:0};
const N8=[[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]],K8=[[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]],D=[[-1,0],[1,0],[0,-1],[0,1]],X=[[-1,-1],[-1,1],[1,-1],[1,1]];
const START='rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR';
function init(){const b=[];for(const ch of START){if(ch=='/')continue;if(+ch)for(let i=0;i<+ch;i++)b.push('');else b.push(ch)}return{b,t:'w',c:'KQkq',ep:-1,h:0}}
function att(b,sq,by){const r=sq>>3,c=sq&7,u=by=='w',pr=r+(u?1:-1);
 for(const dc of[-1,1])if(on(pr,c+dc)&&b[pr*8+c+dc]==(u?'P':'p'))return true;
 for(const[d,e]of N8)if(on(r+d,c+e)&&b[(r+d)*8+c+e]==(u?'N':'n'))return true;
 for(const[d,e]of K8)if(on(r+d,c+e)&&b[(r+d)*8+c+e]==(u?'K':'k'))return true;
 for(const[ds,pp]of[[D,'R'],[X,'B']])for(const[d,e]of ds){let y=r+d,x=c+e;while(on(y,x)){const q=b[y*8+x];if(q){if(col(q)==by&&(q.toUpperCase()==pp||q.toUpperCase()=='Q'))return true;break}y+=d;x+=e}}
 return false}
function gen(s){const m=[],b=s.b,w=s.t=='w',me=s.t;
 for(let i=0;i<64;i++){const p=b[i];if(!p||col(p)!=me)continue;const r=i>>3,c=i&7,T=p.toUpperCase(),add=(t,x={})=>m.push({f:i,t,p,...x});
  if(T=='P'){const dir=w?-1:1,t1=i+dir*8;
   if(on(r+dir,c)&&!b[t1]){add(t1);if(r==(w?6:1)&&!b[t1+dir*8])add(t1+dir*8,{dbl:1})}
   for(const dc of[-1,1])if(on(r+dir,c+dc)){const t=t1+dc;if(b[t]&&col(b[t])!=me)add(t);else if(t==s.ep)add(t,{ep:1})}}
  else if(T=='N'||T=='K'){for(const[d,e]of(T=='N'?N8:K8))if(on(r+d,c+e)){const t=(r+d)*8+c+e;if(!b[t]||col(b[t])!=me)add(t)}
   if(T=='K'){const o=w?'b':'w',z=w?56:0;
    if(s.c.includes(w?'K':'k')&&!b[z+5]&&!b[z+6]&&!att(b,z+4,o)&&!att(b,z+5,o)&&!att(b,z+6,o))add(z+6,{cs:1});
    if(s.c.includes(w?'Q':'q')&&!b[z+1]&&!b[z+2]&&!b[z+3]&&!att(b,z+4,o)&&!att(b,z+3,o)&&!att(b,z+2,o))add(z+2,{cs:1})}}
  else for(const[d,e]of(T=='R'?D:T=='B'?X:D.concat(X))){let y=r+d,x=c+e;while(on(y,x)){const t=y*8+x;if(b[t]){if(col(b[t])!=me)add(t);break}add(t);y+=d;x+=e}}}
 return m}
function mk(s,m){const b=s.b.slice(),w=s.t=='w',cap=s.b[m.t]||m.ep;let c=s.c;b[m.t]=m.p;b[m.f]='';
 if(m.ep)b[m.t+(w?8:-8)]='';
 if(m.cs){const[a,z]=({62:[63,61],58:[56,59],6:[7,5],2:[0,3]})[m.t];b[z]=b[a];b[a]=''}
 if(m.p.toUpperCase()=='P'&&(m.t<8||m.t>55)){const q=m.pr||'q';b[m.t]=w?q.toUpperCase():q}
 if(m.p=='K')c=c.replace(/[KQ]/g,'');if(m.p=='k')c=c.replace(/[kq]/g,'');
 for(const q of[m.f,m.t]){if(q==63)c=c.replace('K','');if(q==56)c=c.replace('Q','');if(q==7)c=c.replace('k','');if(q==0)c=c.replace('q','')}
 return{b,t:w?'b':'w',c,ep:m.dbl?(m.f+m.t)/2:-1,h:(cap||m.p.toUpperCase()=='P')?0:s.h+1}}
const chk=(s,t=s.t)=>att(s.b,s.b.indexOf(t=='w'?'K':'k'),t=='w'?'b':'w'),legal=s=>gen(s).filter(m=>!chk(mk(s,m),s.t));
function ev(s){let v=0;for(let i=0;i<64;i++){const p=s.b[i];if(!p)continue;const r=i>>3,c=i&7,l=p.toLowerCase(),w=col(p)=='w';
 let x=V[l]+(l=='k'?0:(7-Math.abs(c-3.5)-Math.abs(r-3.5))*(l=='p'?4:6));if(l=='p')x+=(w?6-r:r-1)*8;v+=w?x:-x}return v}
const cv=(s,m)=>s.b[m.t]?V[s.b[m.t].toLowerCase()]:0;
function srch(s,d,a,b){const ms=legal(s);if(!ms.length)return chk(s)?-99000-d:0;if(!d)return(s.t=='w'?1:-1)*ev(s);
 ms.sort((x,y)=>cv(s,y)-cv(s,x));for(const m of ms){const v=-srch(mk(s,m),d-1,-b,-a);if(v>=b)return b;if(v>a)a=v}return a}
function best(s,d){const ms=legal(s).sort(()=>Math.random()-.5);let bm=null,a=-1e9;for(const m of ms){const v=-srch(mk(s,m),d-1,-1e9,-a);if(v>a){a=v;bm=m}}return bm}
const sq=i=>'abcdefgh'[i&7]+(8-(i>>3));
function san(s,m,ns){const t=m.p.toUpperCase(),cap=s.b[m.t]||m.ep;let x=m.cs?((m.t&7)==6?'O-O':'O-O-O'):(t=='P'?(cap?sq(m.f)[0]+'x':''):t+(cap?'x':''))+sq(m.t);
 if(t=='P'&&(m.t<8||m.t>55))x+='='+(m.pr||'q').toUpperCase();return x+(chk(ns)?(legal(ns).length?'+':'#'):'')}

let puz=false,flag=null,ended=true,pend=null,clk={w:0,b:0,inc:0,on:false},s=init(),hist=[],sel=null,lg=[],flip=false,busy=false,over=false;
const B=$('#board');let ac;
function beep(f){if(!$('#snd').checked)return;try{ac=ac||new AudioContext();const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime;o.type='triangle';o.frequency.value=f;g.gain.setValueAtTime(.15,t);g.gain.exponentialRampToValueAtTime(.001,t+.09);o.connect(g).connect(ac.destination);o.start();o.stop(t+.1)}catch{}}
for(let k=0;k<64;k++){const e=document.createElement('button');e.className='sq';e.type='button';e.onclick=()=>click(+e.dataset.i);B.append(e)}
function render(){if($('#mode').value=='2p'&&$('#rot').checked)flip=s.t=='b';
 const last=hist.length?hist[hist.length-1].m:null,ck=chk(s)?s.b.indexOf(s.t=='w'?'K':'k'):-1;
 [...B.children].forEach((e,k)=>{const i=flip?63-k:k,r=i>>3,c=i&7,p=s.b[i];e.dataset.i=i;
  e.className='sq'+((r+c)%2?' d':'')+(last&&(last.f==i||last.t==i)?' last':'')+(sel==i?' sel':'')+(ck==i?' chk':'')+(lg.some(m=>m.t==i)?' mv'+(p?' cp':''):'');
  e.innerHTML=p?`<span class="${col(p)=='w'?'pw':'pb'}">${GL[p.toLowerCase()]}</span>`:'';
  if(k%8==0)e.insertAdjacentHTML('beforeend',`<i class="co" style="left:3px;top:2px">${8-r}</i>`);
  if(k>55)e.insertAdjacentHTML('beforeend',`<i class="co" style="right:3px;bottom:1px">${'abcdefgh'[c]}</i>`);
  e.setAttribute('aria-label',(p?(col(p)=='w'?'White ':'Black ')+p.toLowerCase()+' on ':'')+sq(i))});
 const n=legal(s).length,w=s.t=='w'?'White':'Black';
 over=!n||s.h>=100||!!flag;
 $('#status').textContent=flag?`${flag=='w'?'White':'Black'} flagged. ${flag=='w'?'Black':'White'} wins`:busy?'Engine is thinking…':!n?(chk(s)?`Checkmate — ${s.t=='w'?'Black':'White'} wins`:'Stalemate — draw'):s.h>=100?'Draw — 50-move rule':w+' to move'+(chk(s)?' (check)':'');
 $('#evalfill').style.height=(50+50*Math.tanh(ev(s)/600))+'%';
 const cw=[],cb=[];hist.forEach(h=>{if(h.cap)(col(h.cap)=='b'?cw:cb).push(GL[h.cap.toLowerCase()])});
 $('#capw').textContent=cw.join('');$('#capb').textContent=cb.join('');
 $('#moves').innerHTML=hist.map((h,i)=>i%2?`<span>${h.san}</span>`:`<b>${i/2+1}.</b><span>${h.san}</span>`).join('');
 $('#moves').scrollTop=1e5;showClock();if(over&&!ended){ended=true;if(!puz)result()}if(!over)ended=false;
 if(!puz)try{localStorage.setItem('cr',JSON.stringify({mode:$('#mode').value,lvl:$('#lvl').value,mv:hist.map(h=>[h.m.f,h.m.t,h.m.pr||''])}))}catch{}
}
function play(m){const ns=mk(s,m),cap=s.b[m.t]||(m.ep?(s.t=='w'?'p':'P'):'');
 hist.push({m,s,san:san(s,m,ns),cap});clk[s.t]+=clk.inc;try{navigator.vibrate&&navigator.vibrate(12)}catch{}s=ns;sel=null;lg=[];beep(cap?330:520);render();if(puz)puzCheck()}
function aiMove(){if($('#mode').value!='ai'||s.t!='b'||over)return;busy=true;render();
 setTimeout(()=>{const m=best(s,+$('#lvl').value);busy=false;if(m)play(m);else render()},80)}
function click(i){if(over||busy||($('#mode').value=='ai'&&s.t=='b'))return;
 const mv=sel!=null&&lg.find(m=>m.t==i);
 if(mv){if(mv.p.toUpperCase()=='P'&&(mv.t<8||mv.t>55)){promo(mv);return}play(mv);aiMove();return}
 const p=s.b[i];if(p&&col(p)==s.t){sel=i;lg=legal(s).filter(m=>m.f==i)}else{sel=null;lg=[]}render()}
function fresh(){flag=null;puz=false;s=init();hist=[];sel=null;lg=[];busy=false;setClock();render()}
$('#new').onclick=fresh;$('#flip').onclick=()=>{flip=!flip;render()};
$('#undo').onclick=()=>{if(busy||!hist.length)return;let n=$('#mode').value=='ai'&&hist.length>1&&s.t=='w'?2:1;while(n--){s=hist.pop().s}sel=null;lg=[];render()};
$('#mode').onchange=$('#lvl').onchange=$('#tc').onchange=()=>{if($('#mode').value=='2p')flip=false;fresh()};
try{const d=JSON.parse(localStorage.getItem('cr'));if(d){$('#mode').value=d.mode;$('#lvl').value=d.lvl;for(const[f,t,pr]of d.mv){const m=legal(s).find(x=>x.f==f&&x.t==t);if(!m)break;if(pr)m.pr=pr;play(m)}if(!legal(s).length||s.h>=100){s=init();hist=[]}}}catch{}
function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('show');clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.remove('show'),2600)}
function setClock(){const[m,i]=$('#tc').value.split('+').map(Number);clk={w:m*60,b:m*60,inc:i||0,on:!!m};showClock()}
function showClock(){const f=x=>Math.floor(Math.max(0,x)/60)+':'+String(Math.max(0,x)%60).padStart(2,'0');$('#cw').textContent='White '+f(clk.w);$('#cb').textContent='Black '+f(clk.b);$('#clocks').hidden=!clk.on;$('#cw').classList.toggle('act',s.t=='w');$('#cb').classList.toggle('act',s.t=='b')}
setInterval(()=>{if(!clk.on||!hist.length||over)return;clk[s.t]--;if(clk[s.t]<=0){flag=s.t;render()}showClock()},1000);
const getSt=()=>{try{return JSON.parse(localStorage.getItem('crs'))||{w:0,l:0,d:0}}catch{return{w:0,l:0,d:0}}};
function stats(){const t=getSt();$('#stats').textContent=`Record vs engine: ${t.w}W ${t.l}L ${t.d}D`}
function result(){const n=legal(s).length;let msg,w=null;
 if(flag){w=flag=='w'?'b':'w';msg=(w=='w'?'White':'Black')+' wins on time'}
 else if(!n&&chk(s)){w=s.t=='w'?'b':'w';msg='Checkmate. '+(w=='w'?'White':'Black')+' wins'}
 else msg=!n?'Stalemate. Draw':'Draw by the 50-move rule';
 if($('#mode').value=='ai'){const t=getSt();w=='w'?t.w++:w=='b'?t.l++:t.d++;try{localStorage.setItem('crs',JSON.stringify(t))}catch{}}
 toast(msg);beep(w?880:440);stats();try{window.onGameEnd&&window.onGameEnd(w)}catch{}}
function fen(){const r=[];for(let y=0;y<8;y++){let e=0,l='';for(let x=0;x<8;x++){const p=s.b[y*8+x];if(p){if(e)l+=e;e=0;l+=p}else e++}if(e)l+=e;r.push(l)}return r.join('/')+` ${s.t} ${s.c||'-'} ${s.ep<0?'-':sq(s.ep)} ${s.h} ${Math.floor(hist.length/2)+1}`}
function pgn(){const ai=$('#mode').value=='ai',res=flag?(flag=='w'?'0-1':'1-0'):!legal(s).length&&chk(s)?(s.t=='w'?'0-1':'1-0'):over?'1/2-1/2':'*';let t='';hist.forEach((h,i)=>t+=(i%2?'':(i/2+1)+'. ')+h.san+' ');
 return `[Event "Chess Royale"]\n[Site "chess-royale"]\n[Date "${new Date().toISOString().slice(0,10).replace(/-/g,'.')}"]\n[White "${ai?'Player':'White'}"]\n[Black "${ai?'Engine':'Black'}"]\n[Result "${res}"]\n\n${t}${res}`}
async function copy(t,l){try{await navigator.clipboard.writeText(t)}catch{const a=document.createElement('textarea');a.value=t;document.body.append(a);a.select();document.execCommand('copy');a.remove()}toast(l+' copied')}
$('#pgn').onclick=()=>copy(pgn(),'PGN');$('#fen').onclick=()=>copy(fen(),'FEN');
function promo(m){pend=m;$('#promo').showModal()}
document.querySelectorAll('#promo [data-p]').forEach(b=>b.onclick=()=>{$('#promo').close();const m={...pend,pr:b.dataset.p};pend=null;play(m);aiMove()});
function theme(v){document.documentElement.dataset.theme=v;$('#theme').value=v;try{localStorage.setItem('crt',v)}catch{}}
$('#theme').onchange=e=>theme(e.target.value);try{theme(localStorage.getItem('crt')||'emerald')}catch{theme('emerald')}
addEventListener('keydown',e=>{if(/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)||e.metaKey||e.ctrlKey||$('#promo').open)return;const k=e.key.toLowerCase();if(k=='u')$('#undo').click();else if(k=='f')$('#flip').click();else if(k=='n')$('#new').click();else if(k=='c'&&$('#coachbtn'))$('#coachbtn').click()});
function puzCheck(){if(!legal(s).length&&chk(s)){toast('Checkmate! Puzzle solved.');puz=false;try{localStorage.setItem('crp',(+localStorage.getItem('crp')||0)+1)}catch{}}else{toast('Not checkmate. Try again.');s=hist.pop().s;sel=null;lg=[];render()}}
addEventListener('error',()=>toast('Something went wrong. Tap New game to reset.'));
stats();setClock();render();aiMove();
let dp;addEventListener('beforeinstallprompt',e=>{e.preventDefault();dp=e;$('#inst').hidden=false});
$('#inst').onclick=async()=>{if(dp){dp.prompt();dp=null;$('#inst').hidden=true}};
if('serviceWorker'in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('/sw.js').catch(()=>{});

// Spielt Partien ohne Oberfläche und prüft nach jedem Zug die Regeln des Spielstands (Karten, Lager, Siegpunkte, Vorrat, Banner).
// LOGIK=datei node partien.js grund|hard|zufall|misch STARTZAHL SEKUNDEN einzeln|paare|gross|breit [ausgabe.jsonl]
const fs=require('fs');const [,,brain,s0,sec,mode,out]=process.argv;
const G=require('./env.js').load(),ev=G.ev;
const X=['rh','pi','bh','hw','wf','kw','zd'];
const combos=[];if(mode!=='paare'&&mode!=='gross')combos.push([]),X.forEach(x=>combos.push([x]));if(mode==='paare'||mode==='breit')for(let i=0;i<7;i++)for(let j=i+1;j<7;j++)combos.push([X[i],X[j]]);
if(mode==='gross'||mode==='breit'){combos.push(X);X.forEach(x=>combos.push(X.filter(y=>y!==x)))}
const CH=ev(`(function(){
 const all=()=>{const l=[];const add=(c,w)=>l.push([c.uid,c.key,w]);S.players.forEach((p,i)=>{p.hand.forEach(c=>add(c,'hand'+i));p.cols.forEach(c=>{if(c.citadel)add(c.citadel,'cit');if(c.metro)add(c.metro,'metro');for(const s in (c.sites||{})){const x=c.sites[s];if(x){add(x,'board'+i);if(x.dogma)add(x.dogma.card,'dogma');if(x.hex)add(x.hex.card,'hex')}}})});
  S.stacks.forEach((s,i)=>s.forEach(c=>add(c,'st'+i)));S.open.forEach(c=>add(c,'open'));S.discard.forEach(c=>add(c,'dis'));for(const k in (S.bans||{}))add(S.bans[k].card,'ban');
  for(const pr of S.prompts){if(pr.kind==='banPick')add({uid:pr.uid,key:'a_bann'},'pr');if(pr.kind==='dogma')add({uid:pr.uid,key:'a_dogma'},'pr');if(pr.kind==='zpick'&&pr.purpose==='hex')add(pr.card,'pr')}return l};
 const regs=p=>p.cols.filter(c=>c.k==='R').flatMap(c=>[c.top,c.bot]);
 let base=null,regBase=null;
 const count=()=>{const m={};all().forEach(([u,k])=>m[u+':'+k]=(m[u+':'+k]||0)+1);return m};
 const regKey=()=>[...S.regionStack.map(r=>r[0]+r[1]),...S.players.flatMap(p=>regs(p).map(r=>r.res+r.num)),...S.prompts.filter(p=>p.kind==='regionOrder').flatMap(p=>p.regs.map(r=>r[0]+r[1]))].sort().join();
 return {init(){base=count();regBase=regKey();for(const u in base)if(base[u]!==1)throw Error('start')},
 check(){const e=[],bad=(t,x)=>e.push([t,x]);
  const m=count();for(const u in m)if(m[u]>1)bad('Karte doppelt',u);for(const u in base)if(!m[u])bad('Karte verschwunden',u);for(const u in m)if(!base[u])bad('Karte neu',u);
  if(regKey()!==regBase)bad('Landschaften veraendert','');
  for(const p of S.players){for(const r of regionsOf(p))if(!Number.isInteger(r.amt)||r.amt<0||r.amt>3)bad('Lager',r.res+r.amt);
   if(stars(p)<0||stars(p)>3)bad('Sterne',stars(p));
   for(const x of boardCards(p)){const c=x.card,d=CARDS[c.key];if(c.mana!==undefined&&(c.mana<0||c.mana>3||!Number.isInteger(c.mana)))bad('Zauberkraft',c.mana);if(c.lvl>3||c.goods>3||c.hpStore>3||c.hpStore<0)bad('Zaehler',c.key);if(c.stash&&(c.stash.n<1||c.stash.n>2))bad('Speicher',c.stash.n);
    const col=p.cols[x.col];if(d.color==='red'&&!(col.k==='S'&&col.level===2)&&!isMetroCol(p,x.col))bad('Rot nicht in Stadt',c.key);if(d.color==='purple'&&col.k==='S'&&!col.citadel)bad('Lila nicht auf Zitadelle',c.key);
    if(x.site==='t2'&&!col.sites.t1||x.site==='b2'&&!col.sites.b1){}}
   let v=0;p.cols.forEach((c,i)=>{if(c.k!=='S')return;v+=c.level===2?2:1;if(c.metro)v+=2;if(c.citadel&&[i-1,i+1].some(j=>{const q=p.cols[j];return q&&q.sites&&['mt','mb'].some(s=>q.sites[s]&&CARDS[q.sites[s].key].wizard&&q.sites[s].guest===undefined)}))v++});
   for(const x of boardCards(p)){const c=x.card;if(c.guest!==undefined||c.dogma||c.hex||c.pawn)continue;v+=(CARDS[c.key].vp||0)+(c.lvl||0)}
   const sN=[0,1].map(i=>strength(P(i))),tN=[0,1].map(i=>tradePts(P(i)));const kn=sN[0]===sN[1]?null:sN[0]>sN[1]?0:1,mi=tN[0]===tN[1]?null:tN[0]>tN[1]?0:1;
   if(kn!==S.knight&&S.winner===null)bad('Ritterbanner',S.knight+'/'+sN);if(mi!==S.mill&&S.winner===null)bad('Handelsmacht',S.mill+'/'+tN);
   if(S.knight===p.idx)v++;if(S.mill===p.idx)v++;if(v!==vp(p))bad('Siegpunkte',v+'!='+vp(p));
   if(S.winner===null&&vp(p)>=winVP())bad('Ziel erreicht, Spiel laeuft weiter',vp(p));if(tN[p.idx]&&!hasCity(p))bad('Handel ohne Stadt','')}
  if(S.winner!==null&&vp(P(S.winner))<winVP())bad('Sieger ohne Ziel',vp(P(S.winner)));
  const cs=S.players.flatMap(p=>p.cols);const nS=cs.filter(c=>c.k==='S').length,nC=cs.filter(c=>c.k==='S'&&c.level===2).length,nR=cs.filter(c=>c.k==='R'&&c.road).length;
  const pend=S.prompts.filter(p=>['regionOrder','scout','useScout'].includes(p.kind)).length;
  if(nS-4+pend!==5-S.supply.settlement)bad('Vorrat Siedlung',nS+'/'+S.supply.settlement+'/'+pend);if(nC!==7-S.supply.city)bad('Vorrat Stadt',nC+'/'+S.supply.city);if(nR-2!==7-S.supply.road)bad('Vorrat Strasse',nR+'/'+S.supply.road);
  if(S.supply.settlement<0||S.supply.city<0||S.supply.road<0)bad('Vorrat negativ','');
  return e},
 moves(pi){const l=legalMoves(pi);return l.multi?[{type:'answer',value:null,multi:l.multi,opts:l.moves.map(m=>m.v)}]:l.moves.map(m=>m.a)},
 tryAll(pi,l){const bad=[];const keep=S,km={...botMem};SIM++;for(const a of l){S=msCopyS(keep);let e;try{e=act(pi,JSON.parse(JSON.stringify(a)))}catch(x){e='ABSTURZ '+x.message}if(e!==null){S=keep;SIM--;let t=e;if(!String(e).startsWith('ABSTURZ')){const c=msCopyS(keep);const o=S;S=c;try{t=act(pi,JSON.parse(JSON.stringify(a)))}catch(x){t=x.message}S=o}SIM++;bad.push([a.type==='answer'?'answer:'+(keep.prompts[0]||{}).kind:a.type,t])}}S=keep;SIM--;Object.assign(botMem,km);return bad}
}})()`);
const ACT=ev('(p,a)=>act(p,a)'),botM=ev('(b,s)=>{S.difficulty=b==="grund"?"master":b;if(b==="grund"){SIM++;try{return botMove(s)}finally{SIM--}}return botMove(s)}');
const vps=ev('()=>[vp(P(0)),vp(P(1))]'),info=ev('()=>{const h=hasFx;return S.players.map(p=>({st:p.cols.filter(c=>c.k==="S").length,ci:p.cols.filter(c=>c.level===2).length,metro:p.cols.some(c=>c.metro)?1:0,cit:p.cols.filter(c=>c.citadel).length}))}');
const costs=ev('(pi,a)=>{const p=P(pi);if(a.type==="build")return a.star?null:COST[a.what];return null}'),tot=ev('i=>{const o={};for(const r of RK)o[r]=have(P(i),r);return o}');
const end=Date.now()+sec*1000,E={},cnt={g:0,acts:0,tried:0};const rec=(t,x,s)=>{const k=t;(E[k]=E[k]||{n:0,ex:[]}).n++;if(E[k].ex.length<4)E[k].ex.push([String(x).slice(0,120),s])};
let i=0;const rows=[];
for(;Date.now()<end;i++){const seed=+s0+i,sets=combos[i%combos.length],win=+(process.env.WIN||0)||[12,13][Math.min(1,sets.length)]||13;
 G.newGame(['A','B'],seed,sets);G.S.winVP=sets.length>1&&!process.env.WIN?15:win;G.S.mode='bot';let r=(seed*7919)>>>0;const old=Math.random;Math.random=()=>{r=(r+0x6D2B79F5)>>>0;let t=Math.imul(r^(r>>>15),r|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296};
 G.runTasks();CH.init();const mem=[{turn:-1,trades:0,asked:[]},{turn:-1,trades:0,asked:[]}];let k=0,hist=[],lt=0,first=null,lead10=null,played=[{},{}],fs1=null;
 const tag=()=>'seed '+seed+' '+(sets.join('+')||'Grund')+' Zug '+G.S.turn;
 try{while(G.S.winner===null&&k++<9000&&G.S.turn<=(+process.env.CAP||160)&&Date.now()<end+15000){const S=G.S,pi=S.prompts.length?S.prompts[0].player:S.active;if(first===null&&S.phase!=='setup')first=S.active;
  let a;const rnd=brain==='zufall'||(brain==='misch'&&Math.random()<.25);
  if(rnd){const l=CH.moves(pi);if(!l.length){rec('keine Zuege',S.phase+(S.prompts[0]||{}).kind,tag());break}a=l[Math.floor(Math.random()*l.length)];if(a.type==='endActions'&&Math.random()<.5)a=l[Math.floor(Math.random()*l.length)];if(a.type==='offer'&&Math.random()<.9)a=l[l.length-1];if(a.multi){const o=[...a.opts];for(let z=o.length-1;z>0;z--){const j=Math.floor(Math.random()*(z+1));[o[z],o[j]]=[o[j],o[z]]}a={type:'answer',value:o.slice(0,a.multi)}}}
  else{for(const q of Object.keys(G.botMem))delete G.botMem[q];Object.assign(G.botMem,mem[pi]);a=botM(brain==='misch'?'grund':brain,pi);mem[pi]={...G.botMem}}
  if(!a){rec('kein Zug vom Computer',S.phase,tag());break}
  if(Math.random()<(+process.env.T||.03)&&!rnd||rnd&&Math.random()<.03){const l=CH.moves(pi);if(!l[0]||!l[0].multi){cnt.tried+=l.length;CH.tryAll(pi,l).forEach(([t,e])=>rec('legalMoves abgelehnt: '+t,e,tag()))}
   if(!rnd&&a.type!=='answer'&&a.type!=='offer'&&l.length&&!l.some(m=>{const q={...a};delete q.waive;delete q.scout;const w={...m};return JSON.stringify(Object.entries(q).sort())===JSON.stringify(Object.entries(w).sort())}))rec('Computerzug nicht in legalMoves: '+a.type,JSON.stringify(a),tag())}
  const c=costs(pi,a),b=c&&tot(pi);if(a.type==='play'){const cc=S.players[pi].hand.find(q=>q.uid===a.uid);if(cc)played[pi][cc.key]=(played[pi][cc.key]||0)+1}
  if(a.type==='place'){const cc=[...S.players[pi].hand,...S.open].find(q=>q.uid===a.uid);if(cc)played[pi][cc.key]=(played[pi][cc.key]||0)+1}
  const phase=S.phase+':'+(S.prompts[0]||{}).kind;
  const e=ACT(pi,a);cnt.acts++;if(e!==null){rec('Zug abgelehnt '+a.type,e+JSON.stringify(a),tag());break}
  if(c){const n=tot(pi);if(G.S.winner===null)for(const q in b)if(b[q]-n[q]!==(c[q]||0))rec('Baukosten '+a.what,q+(b[q]-n[q]),tag())}
  if(a.type==='build'&&a.what==='settlement'&&fs1===null)fs1=pi;
  const bad=CH.check();if(bad.length){bad.forEach(([t,x])=>rec(t,x+' nach '+a.type+' '+phase,tag()));break}
  if(G.S.turn!==lt){lt=G.S.turn;hist.push(vps())}
 }}catch(x){rec('ABSTURZ',x.stack.split('\n').slice(0,3).join('|'),tag())}finally{Math.random=old}
 cnt.g++;rows.push({seed,sets,win:G.S.winVP,w:G.S.winner,turns:G.S.turn,first,fs1,vp:vps(),h:hist,played,info:info()});}
if(out)fs.writeFileSync(out,rows.map(JSON.stringify).join('\n'));console.log(brain,mode,JSON.stringify(cnt),'Sieger',rows.filter(r=>r.w!==null).length);for(const k in E)console.log(E[k].n,k,JSON.stringify(E[k].ex));
process.exitCode=Object.keys(E).length?1:0;

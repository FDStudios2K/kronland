// Lädt die Spiellogik (logik.js) in Node. opt.netz: JS-Datei mit MSNET, opt.lern: JS-Datei, die danach ausgeführt wird
const fs=require('fs');
exports.load=function(opt={}){let src=fs.readFileSync(opt.logik||process.env.LOGIK||__dirname+'/logik.js','utf8');
 if(src.split(/const MASTER = \{ ms: 1200,.*?\};/).length!==2)throw Error('MASTER');
 src=src.replace(/const MASTER = \{ ms: 1200,.*?\};/,"const MASTER = { ms: 0, k1: 1, k2: 6, kp: 8, kr: 24, evals: 120, top: 5, depth: 4, h: 1, ko: 6, win: 600, offerGain: 0.01, askGain: 0.02 };");
 const module={exports:{}};
 new Function('module','localStorage','document','window','navigator',src+'\n;module.exports.ev=c=>eval(c);module.exports.botMem=botMem;')(module,{getItem(){return null},setItem(){}},{getElementById(){return null},querySelector(){return null},documentElement:{style:{setProperty(){}}}},{}, {language:'de'});
 const G=module.exports,ACT=G.ev('(p,a)=>act(p,a)');
 G.play=function({seed=1,sets=[],win=12,brains,hook,maxActs=8000,cap=200}){
  G.newGame(['A','B'],seed,sets);G.S.winVP=win;G.S.mode='bot';G.S.gid='g'+seed;G.runTasks();
  let r=(seed*7919)>>>0;const old=Math.random;Math.random=()=>{r=(r+0x6D2B79F5)>>>0;let t=Math.imul(r^(r>>>15),r|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296};
  const mem=[{turn:-1,trades:0,asked:[]},{turn:-1,trades:0,asked:[]}];let k=0,err=null;
  try{while(G.S.winner===null&&k++<maxActs&&G.S.turn<=cap){const S=G.S,pi=S.prompts.length?S.prompts[0].player:S.active;
   for(const q of Object.keys(G.botMem))delete G.botMem[q];Object.assign(G.botMem,mem[pi]);
   const a=brains[pi](G,pi);mem[pi]={...G.botMem};if(hook)hook(G,pi,a);
   const e=a?ACT(pi,a):'kein Zug';if(e){err={e,a,pi,turn:G.S.turn,phase:G.S.phase,prompt:G.S.prompts[0]};break}}}finally{Math.random=old}
  return{winner:G.S.winner,turns:G.S.turn,acts:k,err}};
 return G};

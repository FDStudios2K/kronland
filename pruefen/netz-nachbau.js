// Nachbau von claude.use mit mehreren Dokumenten, Partieräumen und Rollen: open(rolle 'owner'|'edit'|'view', opts, konto)
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
exports.start=async(file)=>{ // file: Pfad einer Probeseite (probeseite.js), Bilder daneben in img/
 const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0];if(u.startsWith('/b/')||u.startsWith('/_blob/')){const o=path.resolve(__dirname,'../bilder'),f=path.join(o,fs.readdirSync(o).find(x=>x.endsWith('.webp')));if(fs.existsSync(f))r.end(fs.readFileSync(f));else{r.statusCode=404;r.end()}return}r.setHeader('content-type','text/html');r.end(fs.readFileSync(file))}).listen(0);const port=srv.address().port;
 const b=await chromium.launch();const net={docs:{},pages:[],down:false,writes:0,denied:0,lat:40,said:[]};
 const cast=(fn,arg)=>net.pages.forEach(p=>p.pg.evaluate(([f,a])=>window[f]&&window[f](a),[fn,arg]).catch(()=>{}));
 const pres=room=>net.pages.filter(p=>p.rooms[room]!==undefined).forEach(p=>p.pg.evaluate(([r,l])=>window.__pres&&window.__pres(r,l),[room,net.pages.filter(x=>x.rooms[room]!==undefined).map(x=>({peer:x.id,presence:x.rooms[room]}))]).catch(()=>{}));
 let n=0;
 net.open=async(rolle,opt={},konto)=>{const ctx=await b.newContext(opt),pg=await ctx.newPage();const me={id:'p'+(++n),pg,ctx,rolle,errs:[],rooms:{}};me.konto=konto||'u'+n;net.pages.push(me);
  pg.on('pageerror',e=>me.errs.push(String(e.stack||e)));pg.on('console',m=>{if(['error','warning'].includes(m.type())&&!/Failed to load|net::/.test(m.text()))me.errs.push(m.text())});
  pg.on('framenavigated',()=>{const r=Object.keys(me.rooms);me.rooms={};r.forEach(pres)});
  await pg.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
  await pg.exposeFunction('__set',async(p,d)=>{await new Promise(r=>setTimeout(r,net.lat));if(net.down)throw new Error('down');if(rolle==='view'||rolle!=='owner'&&!/^(partie|lobby)\//.test(p)){net.denied++;throw new Error('denied')}if(d)net.docs[p]=JSON.parse(JSON.stringify(d));else delete net.docs[p];net.writes++;setTimeout(()=>cast('__doc',p),net.lat)});
  await pg.exposeFunction('__get',async p=>{if(rolle!=='owner'&&p.startsWith('lernen/'))throw new Error('denied');return net.docs[p]||null});
  await pg.exposeFunction('__list',async c=>Object.keys(net.docs).filter(k=>k.startsWith(c+'/')).map(k=>({id:k.split('/')[1],d:net.docs[k]})));
  await pg.exposeFunction('__say',(r,k)=>{if(JSON.stringify(k||{}).length>4096)me.errs.push('PRESENCE ZU GROSS');if(k===null)delete me.rooms[r];else me.rooms[r]=k;net.said.push([me.id,r,JSON.stringify(k)]);setTimeout(()=>pres(r),net.lat)});
  await pg.addInitScript(([rolle,id,konto])=>{
   const meta={fromCache:false,hasPendingWrites:false},snap=d=>({exists:!!d,data:()=>d||undefined,metadata:meta}),L=new Set();
   window.__doc=p=>L.forEach(x=>x.p===p&&x.go()||p.startsWith(x.c+'/')&&x.go());
   const on=(x)=>{L.add(x);x.go();return()=>L.delete(x)};
   const doc=p=>({set:d=>__set(p,d),delete:()=>__set(p,null),get:async()=>snap(await __get(p)),onSnapshot(f){return on({p,go(){__get(p).then(d=>f(snap(d)))}})}});
   const all=async c=>({docs:(await __list(c)).map(x=>({id:x.id,...snap(x.d)})),metadata:meta});
   const collection=c=>({doc:i=>doc(c+'/'+i),limit(){return this},get:()=>all(c),onSnapshot(f){return on({c,go(){all(c).then(f)}})}});
   const R={};window.__pres=(r,l)=>{if(R[r]){R[r].l=l.map(x=>({...x,sameTab:x.peer===id}));R[r].f.forEach(f=>f({peers:R[r].l}))}};
   const room=r=>{R[r]={l:[],f:[],m:{}};__say(r,{});return{name:r,presence:async p=>{R[r].m={...R[r].m,...p};__say(r,R[r].m)},connected:()=>true,peers:()=>R[r]?R[r].l:[],onPeers(f){R[r].f.push(f);return()=>{}},leave:async()=>{delete R[r];__say(r,null)}}};
   let lobby,up=0;
   window.claude={use:async n=>n==='user'?{isOwner:async()=>rolle==='owner',canEdit:async()=>rolle!=='view',id:async()=>konto}:n==='db'?{doc,collection}:n==='room'?(lobby=lobby||{...room(''),join:async r=>room(r)}):n==='assets'&&rolle!=='view'?{upload:async()=>({id:'neu'+(++up)})}:null};
  },[rolle,me.id,me.konto]);
  await pg.goto(`http://localhost:${port}/`);await pg.waitForTimeout(400);return me};
 net.close=async p=>{net.pages=net.pages.filter(x=>x!==p);await p.pg.close();Object.keys(p.rooms).forEach(pres)};
 net.end=async()=>{await b.close();srv.close()};return net};

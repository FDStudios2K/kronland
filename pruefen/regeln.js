// Regeltests zu behobenen Fehlern. LOGIK=datei node regeln.js
const G = require('./env.js').load({}); let schlecht = 0;
function lage(sets, f) { // Partie nach dem Aufbau, alle Siedlungen als Städte, leere Hände; f(put, all) läuft in der Spiellogik
  G.newGame(['A', 'B'], 5, sets);
  return G.ev(`(f=>{S.prompts=[];S.tasks=[];S.turn=9;S.active=0;S.phase='action';S.players.forEach(p=>{p.hand=[];p.cols.filter(c=>c.k==='S').forEach(c=>c.level=2)});
    const put=(i,k,col,s,x)=>{const c=Object.assign({uid:S.uid++,key:k},x||{});P(i).cols[col].sites[s]=c;return c};
    const all=(i,n)=>regionsOf(P(i)).forEach(r=>r.amt=n);return eval('('+f+')')(put,all)})`)(f.toString());
}
function soll(name, ist, erwartet) { const a = JSON.stringify(ist), b = JSON.stringify(erwartet); if (a !== b) { schlecht++; console.log('FALSCH', name, '\n  ist ', a, '\n  soll', b); } }

// Stern im Bürgerkrieg schützt nicht vor einem späteren Räuberüberfall
soll('Räuberschutz verfällt', lage(['kw'], (put, all) => { put(0, 'k_heinz', 1, 't1'); P(0).stars = 1; P(1).stars = 0; TASKS.event({ key: 'e_fehde' }); runTasks(); act(0, { type: 'answer', value: 'yes' });
  S.turn = 14; all(0, 3); all(1, 3); S.tasks = [{ type: 'face', face: 'raeuber' }]; afterChange(); return [have(P(0), 'erz'), have(P(0), 'wolle'), have(P(1), 'erz')]; }), [0, 0, 0]);

// Pfandleiher und Hexe schalten Gebäude ganz ab
const aus = { hexe: "{hex:{owner:1,card:{uid:9999,key:'a_hexe'}}}", pfand: '{pawn:true}', normal: '{}' };
const T = [
  ['Verdoppler', ['zd', 'hw'], "all(0,0);all(1,0);const res=siteRegions(P(0),1,'t1')[0];put(0,Object.keys(CARDS).find(q=>CARDS[q].boost===res.res),1,'t1',X);S.dice.prod=res.num;TASKS.production();return res.amt", 1, 2],
  ['Befestigtes Lager', ['zd', 'hw'], "all(0,2);put(0,'g_wehr',1,'t1',X);return [protectedIds(P(0)).size,tradePts(P(0))]", [0, 0], [2, 1]],
  ['Badhaus gegen Seuche', ['zd', 'hw'], "all(0,2);P(0).cols[3].level=1;put(0,'r_bad',1,'t1',X);const v=totalRes(P(0));TASKS.pestApply();return v-totalRes(P(0))", 4, 0],
  ['Kirche gegen Bürgerkrieg', ['zd', 'hw'], "put(0,'r_muenster',1,'t1',X);put(0,'k_heinz',1,'b1');S.prompts=[];TASKS.fehdeApply();return S.prompts.length", 1, 0],
  ['Zollstation im Erfolgreichen Jahr', ['zd', 'hw', 'rh'], "all(0,0);put(0,'g_zoll',1,'t1',X);TASKS.face({face:'jahr'});return have(P(0),'gold')", 0, 2],
  ['Feuerwache', ['zd', 'hw', 'wf'], "put(0,'r_feuerw',1,'t1',X);put(0,'g_schmiede',1,'b1');return brandTargets(P(1),P(0)).length", 2, 0],
  ['Haus der Republik', ['zd', 'hw', 'pi'], "all(0,0);put(0,'r_republik',1,'t1',X);const r=siteRegions(P(0),1,'t1')[0];S.dice.prod=r.num;TASKS.production();return r.amt", 1, 3],
  ['Brauerei, Stärke', ['zd', 'hw', 'pi'], "put(0,'r_brau',1,'t1',Object.assign({rot:true},X));return strength(P(0))", 0, 3],
  ['Metropole auf Kirche', ['zd', 'hw', 'pi'], "put(0,'r_muenster',1,'t1',X);return legalSites(P(0),'x_metro').length", 0, 1],
  ['Große Mauer, Stärke', ['zd', 'hw', 'wf'], "put(0,'g_mauer',1,'t1',X);return strength(P(0))", 0, 1],
];
for (const [n, sets, code, ab, an] of T) for (const k in aus) soll(`${n} (${k})`, lage(sets, new Function('put', 'all', code.replace('X', aus[k]))), k === 'normal' ? an : ab);

// Kaperflotte: der Bauende wählt, und der Text sagt es so
soll('Kaperflotte', lage(['rh'], (put, all) => { all(0, 3); all(1, 3); put(1, 'f_holz', 1, 't1'); put(1, 'f_erz', 1, 'b1'); P(0).hand = [{ uid: 5000, key: 'u_kaper' }]; const e = act(0, { type: 'place', uid: 5000, col: 1, site: 't1' }); return [e, S.prompts[0].player, /deiner Wahl/.test(CARDS.u_kaper.text)]; }), [null, 0, true]);
// Bruderschaft kauft nur, wenn Platz ist
soll('Bruderschaft ohne Platz', lage(['bh'], (put, all) => { all(0, 3); put(0, 'r_bruder', 1, 't1'); P(0).hand = [{ uid: 5000, key: 'a_kanzler' }]; return legalMoves(0).moves.some(m => m.a.type === 'sell'); }), false);
console.log(schlecht ? schlecht + ' Regeltests falsch' : 'Regeltests in Ordnung'); process.exitCode = schlecht ? 1 : 0;

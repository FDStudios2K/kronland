// ---------- Einstellungen: Grafik ----------
const SET = { anim: true, gfx: 'full' };
try { Object.assign(SET, JSON.parse(localStorage.getItem('kronland-settings') || '{}')); } catch (e) {}
// Grafik kennt nur zwei Stufen: „Hoch“ (Animationen und volle Effekte) und „Niedrig“ (beides aus). Ältere Mischstände zählen als „Niedrig“.
const setGfxLevel = high => { SET.anim = high; SET.gfx = high ? 'full' : 'simple'; };
setGfxLevel(SET.anim && SET.gfx !== 'simple');
const saveSet = () => { try { localStorage.setItem('kronland-settings', JSON.stringify(SET)); } catch (e) {} };
// Festes Spieltempo in Millisekunden: Pause vor jedem Schritt des Computers, Würfelanimation, Anzeigedauer einer Ereigniskarte
const BOT_STEP = 850, DICE_MS = 500, EVENT_MS = 5000;
// Ereigniskarte: so lange liegt sie verdeckt mit Fragezeichen da, danach so lange dreht sie sich um
const EVENT_BACK_MS = 1000, EVENT_TURN_MS = 700;
// Gelegte Karte: so lange steht die große Version, davor und danach kurzes Ein- und Ausblenden
const SHOW_MS = 3000, SHOW_FADE_MS = 250;
// Karte wandert: eine einzelne steht kürzer als mehrere zugleich, dann fliegt sie an ihr Ziel
const MOVE_MS = 1500, MOVE_ALL_MS = 2000, MOVE_FLY_MS = 450;
const diceMs = () => SET.anim ? DICE_MS : 120;
function applyGfx() { document.body.classList.toggle('noanim', !SET.anim); document.body.classList.toggle('lowfx', SET.gfx === 'simple'); }

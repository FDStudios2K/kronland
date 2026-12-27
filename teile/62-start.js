// ---------- Start ----------
document.addEventListener('input', e => { if (e.target && e.target.id === 'slotName') ui.slotName = e.target.value; });
document.addEventListener('mousedown', e => { if (ui.rules && e.target.classList && e.target.classList.contains('rulesov')) { ui.rules = false; render(); } });
window.__kl = { ui, render, SFX };
try { const l = localStorage.getItem('kronland-lang'); if (l === 'en' || l === 'de') LANG = l; } catch (e) {}
buildCubes();
applyGfx();
setTimeout(wsConnect, 0); setTimeout(netOwner, 0);
const hot = window.claude && window.claude.hot;
try { hot && hot.snapshot && hot.snapshot(() => isNet() && !ui.setup ? { net: { role: NET.role, id: NET.id } } : isNet() ? {} : { S, setup: ui.setup }); } catch (e) {}
lernLoad(); lernConnect();
function boot(d) { if (d && d.S && d.S.v === 2) { S = d.S; ui.setup = !!d.setup; } else if (d && d.net) { ui.newMode = 'net'; NET.auto = d.net; netConnect(); } render(); }
if (hot && hot.ready) hot.ready(boot); else boot(hot && hot.data || {});
}
</script>
</body>
</html>

#!/usr/bin/env python3
"""Página «cómo juegan» de FonoDash: cifras y mapa de calor. Genera calor/index.html.

Lee el contador anónimo (solo cantidades) desde el navegador de quien abre la página.
No cuenta visitas ni envía nada. Uso:  python3 scripts/calor.py
"""
import json
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
SALE = RAIZ / 'calor'
SALE.mkdir(exist_ok=True)

# Las claves son las de contador.js (todas con el prefijo fonodash_ en el espacio foniafonia-juegos).
PANTALLAS = [
    ['portada', 'Portada (JUGAR, personaje, tienda, pase)'],
    ['juego', 'Partida (joystick, saltar, poderes, botones de arriba)'],
    ['final', 'Cartel final (Jugar otra vez, tienda, pase)'],
    ['tienda', 'Tienda de skins'],
    ['personaje', 'Elegir personaje'],
    ['pase', 'Pase de batalla'],
    ['ayuda', 'Cómo se juega'],
]
GRUPOS = {
    'pasos': [
        ['Abren el juego (base de todo)', 'gente'], ['Pulsan JUGAR', 'empiezan'],
        ['Llegan a la oleada 2', 'ola_2'], ['Llegan a la oleada 3', 'ola_3'], ['Llegan a la oleada 5', 'ola_5'],
        ['Llegan a la oleada 8', 'ola_8'], ['Llegan a la oleada 10', 'ola_10'], ['Llegan a la oleada 15', 'ola_15'],
        ['Llegan a la oleada 20', 'ola_20'], ['Llegan a la oleada 30', 'ola_30'],
        ['Terminan una partida: eliminados', 'terminan_eliminado'], ['Terminan una partida: ganan', 'terminan_ganan'],
        ['Pulsan «Jugar otra vez»', 'otra_vez'],
    ],
    'para': [['Eliminados en la oleada 1', 'para_ola_1'], ['Eliminados en la oleada 2', 'para_ola_2'],
             ['Eliminados en las oleadas 3 y 4', 'para_ola_3'], ['Eliminados en las oleadas 5 a 7', 'para_ola_5'],
             ['Eliminados en las oleadas 8 y 9', 'para_ola_8'], ['Eliminados en las oleadas 10 a 14', 'para_ola_10'],
             ['Eliminados en las oleadas 15 a 19', 'para_ola_15'], ['Eliminados en las oleadas 20 a 29', 'para_ola_20'],
             ['Eliminados en la oleada 30 o más', 'para_ola_30']],
    'sonido': [[n, 'son_' + c] for n, c in [['Sonido R', 'r'], ['Sonido S', 's'], ['Sonido L', 'l'], ['Sonido K', 'k'], ['Sonido CH', 'ch']]],
    'rato': [['1 minuto o más', 't1'], ['3 minutos o más', 't3'], ['10 minutos o más', 't10'], ['20 minutos o más', 't20']],
    'vuelven': [['Han vuelto otro día', 'vuelve']],
    'aparato': [['Móvil', 'ap_movil'], ['Tableta', 'ap_tableta'], ['Ordenador', 'ap_ordenador']],
    'pais': [[n, 'pais_' + c] for n, c in [
        ['España', 'es'], ['Israel', 'il'], ['Argentina', 'ar'], ['México', 'mx'], ['Estados Unidos', 'us'], ['Reino Unido', 'uk'],
        ['Venezuela', 've'], ['Colombia', 'co'], ['Chile', 'cl'], ['Perú', 'pe'], ['Uruguay', 'uy'], ['Panamá', 'pa'],
        ['Brasil', 'br'], ['Canadá', 'ca'], ['Francia', 'fr'], ['Otro de Europa', 'europa'], ['Otro sitio', 'otro']]],
    'canal': [[n, 'de_' + c] for n, c in [
        ['Sin marca', 'sin'], ['WhatsApp', 'whatsapp'], ['Skool', 'skool'], ['Telegram', 'telegram'], ['Facebook', 'facebook'],
        ['Instagram', 'instagram'], ['Threads', 'threads'], ['LinkedIn', 'linkedin'], ['Correo', 'correo'],
        ['Colegios', 'colegios'], ['Discord', 'discord'], ['Grupo', 'grupo'], ['Otra marca', 'otro']]],
}

HTML = r"""<!doctype html>
<html lang="es">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>FonoDash · cómo juegan</title>
<style>
body{margin:0;background:#12082f;color:#f3ecff;font:17px/1.45 system-ui,sans-serif}
main{max-width:720px;margin:0 auto;padding:16px}
h1{font-size:1.5rem;margin:.2em 0}
h2{font-size:1.15rem;color:#ffd24a;margin:1.6em 0 .5em;border-bottom:1px solid #ffd24a44;padding-bottom:4px}
p{margin:.4em 0}.flojo{opacity:.7;font-size:.9rem}
.fila{display:grid;grid-template-columns:1fr auto;gap:2px 10px;margin:7px 0}
.barra{grid-column:1/-1;height:9px;background:#ffffff14;border-radius:5px;overflow:hidden}
.barra i{display:block;height:100%;width:0;background:#ffd24a;transition:width .3s}
select{width:100%;font:inherit;padding:9px;border-radius:8px;background:#241250;color:inherit;border:1px solid #ffd24a66}
.lienzo{position:relative;aspect-ratio:16/9;margin-top:10px;background:linear-gradient(#2a1a5e,#0c0620);border:1px solid #ffffff22}
.celda{position:absolute;width:12.5%;height:20%;display:flex;align-items:center;justify-content:center;font-weight:700;text-shadow:0 1px 4px #000,0 0 3px #000;box-shadow:inset 0 0 0 1px #ffffff12}
</style>
<main>
<h1>FonoDash · cómo juegan</h1>
<p>Cada número es <b>cuántos aparatos</b>. Sin nombres, sin lo que se juega ni se escribe.</p>
<p class="flojo">Cuenta desde que se publique la medición (espacio del contador: foniafonia-juegos, claves fonodash_*). <span id="estado">Cargando…</span></p>
<h2>Dónde se paran (pasos y oleadas)</h2><div id="pasos"></div>
<h2>Oleada en la que los eliminan</h2><div id="para"></div>
<h2>Con qué sonido juegan</h2><div id="sonido"></div>
<h2>Cuánto rato juegan</h2><div id="rato"></div>
<h2>Gente que vuelve</h2><div id="vuelven"></div>
<h2>Con qué juegan</h2><div id="aparato"></div>
<h2>De dónde son</h2><div id="pais"></div><p class="flojo">Aproximado, por la hora del aparato.</p>
<h2>Por qué enlace llegan</h2><div id="canal"></div>
<h2>Mapa de calor: dónde tocan</h2>
<select id="cual"><option value="">Elige una pantalla…</option></select>
<p class="flojo" id="cargando"></p>
<div id="calor"></div>
<p class="flojo">La cuadrícula es de 8 × 5 sobre la pantalla del juego; cada número es cuántos aparatos tocaron en esa casilla.</p>
<h2>Tipo de persona</h2>
<p>El juego no distingue niño, familia o logopeda: no se mide.</p>
</main>
<script>
const PANTALLAS = __PANTALLAS__;
const GRUPOS = __GRUPOS__;
const BASE = 'https://abacus.jasoncameron.dev/get/foniafonia-juegos/fonodash_';
const espera = ms => new Promise(r => setTimeout(r, ms));
const guardado = new Map();
let turno = Promise.resolve();
// Una petición cada 0,4 s: el contador admite 30 cada 10 s.
function lee(k) {
  if (guardado.has(k)) return Promise.resolve(guardado.get(k));
  const mia = turno.then(async () => {
    for (let intento = 0; intento < 5; intento++) {
      try {
        const r = await fetch(BASE + k);
        const j = await r.json().catch(() => ({}));
        if (typeof j.value === 'number') { guardado.set(k, j.value); await espera(400); return j.value; }
        if (r.status === 404 || /not found/i.test(j.error || '')) { guardado.set(k, 0); await espera(400); return 0; }
      } catch (e) {}
      await espera(5000);
    }
    return null;
  });
  turno = mia;
  return mia;
}
function fila(donde, texto, clave) {
  const d = document.createElement('div');
  d.className = 'fila';
  d.innerHTML = '<span></span><b>…</b><div class="barra"><i></i></div>';
  d.firstChild.textContent = texto;
  document.getElementById(donde).appendChild(d);
  return { clave, pon(v, base) {
    d.querySelector('b').textContent = v === null ? '¿?' : v;
    d.querySelector('i').style.width = (v && base ? Math.min(100, 100 * v / base) : 0) + '%';
  } };
}
(async () => {
  const filas = [];
  for (const [donde, lista] of Object.entries(GRUPOS)) for (const [n, k] of lista) filas.push(fila(donde, n, k));
  const base = await lee('gente');
  for (const f of filas) f.pon(await lee(f.clave), base);
  document.getElementById('estado').textContent = 'Cargado. Recarga la página para actualizar.';
})();
const cual = document.getElementById('cual'), calor = document.getElementById('calor'), cargando = document.getElementById('cargando');
for (const [id, n] of PANTALLAS) cual.add(new Option(n, id));
let vez = 0;
function pinta(celda, v, max) {
  celda.textContent = v || '';
  celda.style.background = v ? `rgba(255,${Math.round(200 - 170 * v / max)},40,${0.28 + 0.5 * v / max})` : 'transparent';
}
cual.onchange = async () => {
  const id = cual.value, mi = ++vez;
  calor.innerHTML = ''; cargando.textContent = '';
  if (!id) return;
  cargando.textContent = 'Cargando (unos 20 segundos)…';
  const l = document.createElement('div');
  l.className = 'lienzo';
  calor.appendChild(l);
  const celdas = [];
  for (let y = 0; y < 5; y++) for (let x = 0; x < 8; x++) {
    const d = document.createElement('div');
    d.className = 'celda';
    d.style.left = x * 12.5 + '%'; d.style.top = y * 20 + '%';
    l.appendChild(d);
    celdas.push({ d, k: `h_${id}_${x}${y}`, v: 0 });
  }
  for (const c of celdas) {
    c.v = (await lee(c.k)) || 0;
    if (mi !== vez) return;
    const max = Math.max(1, ...celdas.map(o => o.v));
    celdas.forEach(o => pinta(o.d, o.v, max));
  }
  cargando.textContent = celdas.some(c => c.v) ? '' : 'Aún no ha tocado nadie en esta pantalla desde que se mide.';
};
</script>
</html>
"""
(SALE / 'index.html').write_text(HTML.replace('__PANTALLAS__', json.dumps(PANTALLAS, ensure_ascii=False))
    .replace('__GRUPOS__', json.dumps(GRUPOS, ensure_ascii=False)), encoding='utf-8')
print(SALE / 'index.html', len(PANTALLAS), 'pantallas')

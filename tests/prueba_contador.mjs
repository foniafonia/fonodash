// Prueba sencilla, sin navegador: carga contador.js con un entorno falso y comprueba
// 1) que sin ?yo=1 pide a abacus (espacio foniafonia-juegos, claves fonodash_*) y no repite en la segunda carga,
// 2) que con ?yo=1 no pide nada,
// 3) que index.html enlaza contador.js y el script tiene sintaxis válida.
import fs from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert'

const codigo = fs.readFileSync(new URL('../contador.js', import.meta.url), 'utf8')
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8')
assert(html.includes('<script src="contador.js"></script>'), 'index.html no enlaza contador.js')

function corre(busqueda, almacen = {}) {
  const pedidos = []
  const ls = {
    getItem: k => (k in almacen ? almacen[k] : null),
    setItem: (k, v) => { almacen[k] = String(v) },
    removeItem: k => { delete almacen[k] },
  }
  const doc = { hidden: false, getElementById: () => null, addEventListener() {} }
  const ctx = {
    location: { search: busqueda }, URLSearchParams, localStorage: ls, document: doc, Date, Math, Intl,
    matchMedia: () => ({ matches: false }), screen: { width: 1000, height: 800 },
    Image: function () { Object.defineProperty(this, 'src', { set: v => pedidos.push(v) }) },
    setTimeout: () => 0, window: {},
  }
  ctx.window = ctx
  vm.runInNewContext(codigo, ctx)
  return pedidos
}

const alm = {}
const a = corre('?c=whatsapp&fonema=s', alm)
assert(a.length > 3, 'debería contar al abrir')
assert(a.every(u => u.startsWith('https://abacus.jasoncameron.dev/hit/foniafonia-juegos/fonodash_')), 'claves fuera del espacio')
assert(a.some(u => u.includes('fonodash_de_whatsapp')) && a.some(u => u.includes('fonodash_son_s')))
assert.equal(corre('?c=whatsapp&fonema=s', alm).length, 0, 'repite en el mismo aparato')
assert.equal(corre('?yo=1').length, 0, 'con ?yo=1 no debe llamar a abacus')
const alm2 = {}
corre('?yo=1', alm2)
assert.equal(corre('', alm2).length, 0, '?yo=1 debe recordarse en el aparato')
assert.equal(corre('?yo=0', alm2).length > 0, true, '?yo=0 vuelve a contar')
console.log('OK: contador.js (' + a.length + ' claves al abrir)')

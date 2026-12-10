// Medición anónima de FonoDash: solo cantidades por pantalla y zona, en el espacio «foniafonia-juegos» del contador
// (abacus), con claves que empiezan por «fonodash_». No envía nombres, ni el caso, ni la logopeda, ni nada de lo que se
// juega o escribe. No lee el juego: solo mira qué pantalla se ve (por el DOM) y dónde se toca.
// Con ?yo=1 este aparato deja de contar (?yo=0 vuelve a contar). Cada aparato cuenta una vez por evento (marcas en localStorage).
;(function () {
  var BASE = 'https://abacus.jasoncameron.dev/hit/foniafonia-juegos/'
  var P = 'fonodash_'
  var QS
  try {
    QS = new URLSearchParams(location.search)
  } catch (e) {
    QS = { get: function () { return null } }
  }
  try {
    if (QS.get('yo') === '1') localStorage.setItem('fonodash-no-contar', '1')
    if (QS.get('yo') === '0') localStorage.removeItem('fonodash-no-contar')
    if (localStorage.getItem('fonodash-no-contar') === '1') return
  } catch (e) {}
  var enviados = []
  var cola = []
  var pendientes = {}
  var espera = 0
  function pide(k) {
    try {
      new Image().src = BASE + P + k + '?t=' + Date.now().toString(36)
    } catch (e) {}
  }
  // El contador admite 30 peticiones cada 10 s por conexión: nunca más de 22; lo que sobra espera su turno.
  function vacia() {
    var ahora = Date.now()
    while (enviados.length && ahora - enviados[0] > 10000) enviados.shift()
    while (cola.length && enviados.length < 22) {
      var x = cola.shift()
      enviados.push(ahora)
      if (x[1]) {
        try { localStorage.setItem(x[1], '1') } catch (e) {}
      }
      pide(x[0])
    }
    if (cola.length && !espera)
      espera = setTimeout(function () {
        espera = 0
        vacia()
      }, 1000)
  }
  function unaVez(k) {
    var marca = 'fonodash-contado-' + k
    try {
      if (pendientes[k] || localStorage.getItem(marca)) return
    } catch (e) {
      return // sin almacenamiento no se cuenta, para no repetir
    }
    pendientes[k] = true
    cola.push([k, marca])
    vacia()
  }
  function $(id) { return document.getElementById(id) }

  // ---- Al abrir ----
  var d = new Date()
  var hoy = d.getFullYear() + ('0' + (d.getMonth() + 1)).slice(-2) + ('0' + d.getDate()).slice(-2)
  var yaVino = false
  try {
    var primero = localStorage.getItem('fonodash-primer-dia')
    yaVino = !!primero && primero !== hoy
    if (!primero) localStorage.setItem('fonodash-primer-dia', hoy)
  } catch (e) {}
  unaVez('gente') // aparatos medidos: la base de todo lo demás
  if (yaVino) unaVez('vuelve')
  // Canal del enlace (?c=whatsapp, ?c=skool…): solo letras/cifras cortas de una lista; lo demás es «otro».
  var CANALES = ['whatsapp', 'skool', 'telegram', 'facebook', 'instagram', 'threads', 'linkedin', 'correo', 'colegios', 'discord', 'grupo']
  var c = (QS.get('c') || '').toLowerCase()
  unaVez('de_' + (!c ? 'sin' : CANALES.indexOf(c) >= 0 ? c : 'otro'))
  // Sonido elegido (?fonema=), el mismo que ya usa el juego
  var f = (QS.get('fonema') || 'r').toLowerCase()
  unaVez('son_' + (/^(r|s|l|k|ch)$/.test(f) ? f : 'r'))
  // Móvil, tableta u ordenador
  try {
    var tactil = matchMedia('(pointer: coarse)').matches
    unaVez('ap_' + (!tactil ? 'ordenador' : Math.min(screen.width, screen.height) < 600 ? 'movil' : 'tableta'))
  } catch (e) {}
  // País aproximado por la zona horaria del aparato (sin IP)
  try {
    var zona = Intl.DateTimeFormat().resolvedOptions().timeZone || ''
    var paises = [
      ['es', /^(Europe\/Madrid|Atlantic\/Canary|Africa\/Ceuta)$/],
      ['il', /^Asia\/(Jerusalem|Tel_Aviv)$/],
      ['ar', /^America\/(Argentina\/|Buenos_Aires|Cordoba)/],
      ['mx', /^America\/(Mexico_City|Monterrey|Tijuana|Cancun|Merida|Chihuahua|Hermosillo|Matamoros|Mazatlan|Ojinaga|Bahia_Banderas|Ciudad_Juarez)$/],
      ['ve', /^America\/Caracas$/],
      ['co', /^America\/Bogota$/],
      ['cl', /^(America\/(Santiago|Punta_Arenas)|Pacific\/Easter)$/],
      ['pe', /^America\/Lima$/],
      ['uy', /^America\/Montevideo$/],
      ['pa', /^America\/Panama$/],
      ['br', /^America\/(Sao_Paulo|Bahia|Fortaleza|Recife|Manaus|Belem)$/],
      ['ca', /^America\/(Toronto|Vancouver|Montreal|Edmonton|Winnipeg|Halifax|Regina)$/],
      ['us', /^(America\/(New_York|Chicago|Denver|Los_Angeles|Phoenix|Detroit|Anchorage|Indiana\/|Kentucky\/|Boise)|Pacific\/Honolulu|US\/)/],
      ['uk', /^Europe\/London$/],
      ['fr', /^Europe\/Paris$/],
      ['europa', /^Europe\//],
    ]
    var pais = 'otro'
    for (var p = 0; p < paises.length; p++)
      if (paises[p][1].test(zona)) {
        pais = paises[p][0]
        break
      }
    unaVez('pais_' + pais)
  } catch (e) {}

  // ---- Qué pantalla se ve (por el DOM; no se toca el juego) ----
  function pantalla() {
    var o = ['pass', 'shop', 'chars', 'help']
    for (var i = 0; i < o.length; i++) {
      var el = $(o[i])
      if (el && !el.hidden) return o[i] === 'pass' ? 'pase' : o[i] === 'shop' ? 'tienda' : o[i] === 'chars' ? 'personaje' : 'ayuda'
    }
    var ban = $('ban')
    if (ban && !ban.hidden) return 'final'
    var st = $('start')
    if (st && !st.hidden) return 'portada'
    return 'juego'
  }

  // ---- Mapa de calor: rejilla de 8 × 5 sobre la pantalla del juego; cada número es cuántos aparatos tocaron ahí ----
  var ultimoToque = Date.now()
  var segundos = 0
  var guardado = 0
  try { segundos = Number(localStorage.getItem('fonodash-segundos')) || 0 } catch (e) {}
  function tiempo() {
    if (segundos >= 60) unaVez('t1')
    if (segundos >= 180) unaVez('t3')
    if (segundos >= 600) unaVez('t10')
    if (segundos >= 1200) unaVez('t20')
  }
  document.addEventListener(
    'pointerdown',
    function (e) {
      try {
        // Tiempo de juego: segundos entre toques seguidos (hasta 90 s sin tocar), con la página a la vista
        var ahora = Date.now()
        var gap = ahora - ultimoToque
        ultimoToque = ahora
        if (!document.hidden && gap < 90000) {
          segundos += gap / 1000
          if (ahora - guardado > 5000) {
            guardado = ahora
            localStorage.setItem('fonodash-segundos', String(Math.round(segundos)))
            tiempo()
          }
        }
        var st = $('stage')
        if (!st) return
        var r = st.getBoundingClientRect()
        if (!r.width || !r.height) return
        var x = Math.floor(((e.clientX - r.left) / r.width) * 8)
        var y = Math.floor(((e.clientY - r.top) / r.height) * 5)
        if (x >= 0 && x < 8 && y >= 0 && y < 5) unaVez('h_' + pantalla() + '_' + x + y)
      } catch (err) {}
    },
    true,
  )
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      try { localStorage.setItem('fonodash-segundos', String(Math.round(segundos))) } catch (e) {}
      tiempo()
    }
  })

  // ---- Qué hacen: empiezan, oleadas, terminan, dónde se paran ----
  var TRAMOS = [1, 2, 3, 5, 8, 10, 15, 20, 30]
  function observa(id, opciones, fn) {
    var el = $(id)
    if (!el || !window.MutationObserver) return
    new MutationObserver(fn).observe(el, opciones)
  }
  function tramo(n) {
    var t = 0
    for (var i = 0; i < TRAMOS.length; i++) if (n >= TRAMOS[i]) t = TRAMOS[i]
    return t
  }
  // Empiezan: la portada se oculta al pulsar JUGAR
  observa('start', { attributes: true, attributeFilter: ['hidden'] }, function () {
    var st = $('start')
    if (st && st.hidden) unaVez('empiezan')
  })
  // Oleada a la que llegan (una vez por aparato y tramo)
  observa('waveN', { childList: true, characterData: true, subtree: true }, function () {
    var n = parseInt(($('waveN') || {}).textContent, 10)
    if (!(n > 0)) return
    for (var i = 0; i < TRAMOS.length; i++) if (n >= TRAMOS[i]) unaVez('ola_' + TRAMOS[i])
  })
  // Terminan: sale el cartel final. «Se paran»: en qué oleada los eliminan.
  observa('ban', { attributes: true, attributeFilter: ['hidden'] }, function () {
    var ban = $('ban')
    if (!ban || ban.hidden) return
    var gana = /GANASTE/i.test((($('bandT') || {}).textContent) || '')
    unaVez(gana ? 'terminan_ganan' : 'terminan_eliminado')
    if (!gana) {
      var n = parseInt(($('waveN') || {}).textContent, 10)
      if (n > 0) unaVez('para_ola_' + tramo(n))
    }
  })
  var otra = $('again')
  if (otra) otra.addEventListener('click', function () { unaVez('otra_vez') }, true)
})()

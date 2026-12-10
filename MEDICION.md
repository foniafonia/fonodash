# Medición de FonoDash

Anónima y propia: solo cantidades por pantalla y zona. Sin nombres, sin lo que se juega, sin grabar sesiones, sin cookies de terceros.

## Claves de abacus
Espacio `foniafonia-juegos` (el de FonoKart). Todas empiezan por `fonodash_`.
Se cuenta una vez por aparato y evento (marcas `fonodash-contado-*` en localStorage). Con `?yo=1` ese aparato no cuenta nada (`?yo=0` lo revierte).

| Clave | Qué es |
|---|---|
| `gente`, `vuelve` | aparatos medidos; los que vuelven otro día |
| `de_<canal>` | canal del enlace `?c=`: sin, whatsapp, skool, telegram, facebook, instagram, threads, linkedin, correo, colegios, discord, grupo, otro |
| `pais_<xx>` | país por zona horaria del aparato |
| `ap_movil/tableta/ordenador` | tipo de aparato |
| `t1`, `t3`, `t10`, `t20` | tiempo de juego (minutos, medido por toques) |
| `son_<r/s/l/k/ch>` | sonido elegido con `?fonema=` |
| `empiezan`, `ola_N`, `terminan_eliminado`, `terminan_ganan`, `otra_vez` | qué hacen |
| `para_ola_N` | oleada (por tramos) en que los eliminan |
| `h_<pantalla>_<xy>` | mapa de calor, rejilla 8×5 (x 0-7, y 0-4); pantallas: portada, juego, final, tienda, personaje, pase, ayuda |

## Regenerar `calor/`
`python3 scripts/calor.py` → escribe `calor/index.html`. La página lee abacus desde el navegador de quien la abre (tarda ~20 s por pantalla; abacus admite 30 peticiones cada 10 s).
Prueba: `node tests/prueba_contador.mjs` (comprueba que cuenta, no repite y que con `?yo=1` no llama a abacus).

## Dónde se publica
GitHub Pages: repo `foniafonia/fonodash`, https://foniafonia.github.io/fonodash/ (archivo `.nojekyll`, rama `main`). `calor/` queda en https://foniafonia.github.io/fonodash/calor/ (lleva `noindex`, pero es pública: quien tenga el enlace ve cantidades).

Orden para publicar cuando José diga sí (desde la rama de trabajo, tras revisar):
```
git checkout main && git merge delegada/1210-114624 && git push origin main
```
(Tiene que hacerlo José o quien él autorice: la delegada no hace push.)

## Los 9 puntos
1. ✅ Visitas y vuelven (`gente`, `vuelve`)
2. ✅ De dónde vienen (`?c=`)
3. ✅ País por zona horaria
4. ✅ Móvil, tableta u ordenador
5. ✅ Tiempo de juego
6. ✅ Qué hacen: empiezan, oleadas, terminan
7. ✅ Dónde se paran (oleada de eliminación y embudo de oleadas)
8. ✅ Mapa de calor por pantalla, rejilla 8×5
9. ❌ Tipo de perfil: el juego no distingue niño, familia o logopeda (solo hay un código de caso opcional, que no se mide a propósito).

No se envía nunca el `caso`, la logopeda (`t=`) ni los resultados de Fönia; esa parte del juego no se ha tocado.

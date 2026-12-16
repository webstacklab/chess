# Estado del proyecto

Última actualización: 2026-12-16.

## Dónde está cada cosa

| Qué | Dónde |
|---|---|
| Código | `~/MyProjects/chess` en el servidor |
| Repositorio | https://github.com/webstacklab/chess (público, rama `main`) |
| Página publicada | https://webstacklab.github.io/chess/ (GitHub Pages) |
| Nombre anterior | `ajedrez-clasico` (renombrado el 2026-12-09; la dirección vieja ya no funciona) |

Hay también un artefacto de claude.ai de la primera versión. No se abre fuera de la sesión de Claude y ya no se usa.

## Archivos

- **`engine.js`**: el motor, sin dependencias.
  - Tablero 0x88 (`Int8Array(128)`). Pieza = tipo (1 peón … 6 rey) | color (0 blancas, 8 negras).
  - Generación de jugadas pseudolegales y filtro de legalidad (hacer, mirar si el rey queda atacado, deshacer).
  - Búsqueda: profundización iterativa + minimax alfa-beta (negamax), orden de jugadas MVV-LVA y búsqueda de capturas (quiescencia) opcional.
  - En la raíz busca con ventana `(mejor-1, +inf)` para saber exactamente qué jugadas empatan con la mejor, y elige al azar entre ellas. Por eso los niveles de solo material no juegan siempre igual.
  - Evaluación: material puro o material + tablas sencillas de posición (centro para caballos y alfiles, avance de peones, rey enrocado en el medio juego y centralizado en el final).
  - No detecta repeticiones dentro de la búsqueda (como los programas viejos); sí en la partida.
  - Notación de salida en inglés (N, B, R, Q, K).
  - El mismo archivo sirve de **Web Worker** (`new Worker('engine.js')`) y de módulo de Node para pruebas.
- **`index.html`**: interfaz, estilos y lógica de partida. Las piezas vienen de `pieces.css` (local); si no cargara, se usan caracteres Unicode.
- **`puzzles.html`, `puzzles.js`**: entrenador táctico. Elige al azar dando más peso a los puzzles cercanos al nivel elegido. Cualquier jaque mate cuenta como solución, como en Lichess.
- **`puzzle-data.js`**: 4.510 puzzles de Lichess (CC0). La primera jugada de `line` es la del rival.
- **`board-drag.js`**: arrastrar piezas en los dos tableros. **`sound.js`**: sonidos generados en el navegador (golpes de madera y campanas), uno por situación: jugada, captura, enroque, coronación, jaque, victoria, derrota, tablas, acierto y error.
- **`maia.js`**: prepara la posición para Maia-3, interpreta su respuesta y elige la jugada. **`maia/worker.js`** descarga los dos archivos grandes (modelo y ONNX Runtime), los guarda con la Cache API (`maia3-v1`) y ejecuta el modelo con un solo hilo, porque GitHub Pages no permite más.
  - Elige al azar según las probabilidades del modelo y descarta las jugadas de menos del 2 %. Usa el mismo nivel para los dos jugadores.
  - El modelo solo ve las piezas: no conoce enroques, capturas al paso ni repeticiones. La legalidad la pone `engine.js`.
  - Si se cambia un archivo de `maia/`, hay que subir el número de `CACHE` en el worker y el `?v=` en `maia.js`.
- **`tests/perft.js`**: pruebas del motor. **`tests/maia.js`**: codificación de posiciones y jugadas para Maia. **`tests/puzzles.js`**: legalidad de todos los puzzles y triple repetición.

## Probar

```bash
node tests/puzzles.js               # puzzles legales y triple repetición
node tests/perft.js                 # generador de jugadas (5 posiciones perft estándar) y un mate en 1
python3 -m http.server 8765         # luego abrir http://localhost:8765/
```

Para ver la página hace falta servirla por HTTP (no abrir el archivo directamente), porque el Web Worker no carga desde `file://`.

Tiempos medidos en el servidor con el nivel 5: entre 0,5 y 2,5 s por jugada en el medio juego. En el teléfono puede tardar algo más; el corte a 7 s lo limita.

## Publicar

Un `git push` a `main` publica solo en GitHub Pages en uno o dos minutos. Estado de la publicación:

```bash
gh api repos/webstacklab/chess/pages/builds/latest --jq .status
```

## Historial

- **2026-12-08**: primera versión: motor, 5 niveles + a medida, pantalla LCD, deshacer, guardado en el navegador. Publicada en GitHub Pages.
- **2026-12-09**: notación inglesa y «Copiar PGN»; flechas y círculos (clic derecho / botón Marcar); repaso con « ‹ › » y teclas; renombrado a `chess`.
- **2026-12-14**: puzzles tácticos con filtros, sonidos y arrastrar piezas.
- **2026-12-16**: triple repetición correcta tras un avance doble de peón; mates alternativos aceptados en los puzzles; piezas sin depender de jsDelivr; nombres de piezas en español; sonidos nuevos.
- **2026-12-16**: Maia-3 como segundo rival, con nivel de 600 a 2600.

## Pendiente e ideas

- **APK para Android**: empaquetar la misma página con Capacitor y compilar con GitHub Actions. No requiere reescribir nada.
- Probar a fondo en el Xiaomi 13 (tacto, velocidad del nivel 5).
- Posibles mejoras: reloj, pista («¿qué jugaría la máquina?»), libro de aperturas para que la máquina no abra siempre al azar.
- **Análisis de partidas** con Stockfish en el navegador: clasificar jugadas, precisión y gráfica. Conversado el 2026-12-16; sería el siguiente paso.
- **Proyecto aparte en conversación**: entrenador de aperturas (gambitos) con repetición espaciada, reutilizando el tablero, las flechas y este motor. Falta que Fernando elija las aperturas y diga su rating aproximado.

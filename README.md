# Ajedrez clásico

Ajedrez en el navegador contra una máquina como las de antes: búsqueda minimax con poda alfa-beta y una evaluación sencilla (material y, en los niveles altos, posición básica). Sin redes neuronales ni Stockfish.

**Jugar:** https://webstacklab.github.io/ajedrez-clasico/

- `engine.js`: el motor (tablero 0x88, generación de jugadas, búsqueda). Corre en un Web Worker.
- `index.html`: tablero, niveles y la pantalla que muestra lo que calculó la máquina.

La profundidad se cuenta en movimientos de un solo bando: profundidad 4 = 2 rondas completas.

Piezas: cburnett (CC BY-SA 3.0), vía Lichess/chessground.

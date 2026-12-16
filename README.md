# Ajedrez clásico

Ajedrez en el navegador contra una máquina como las de antes: búsqueda minimax con poda alfa-beta y una evaluación sencilla (material y, en los niveles altos, posición básica). Sin Stockfish. También se puede jugar contra Maia, un rival que imita a las personas.

**Jugar:** https://webstacklab.github.io/chess/

## Qué tiene

- **Dos rivales**: la máquina clásica o **Maia-3**, una red neuronal que juega como una persona de 600 a 2600 de rating. Maia corre en el navegador y se descarga solo si la eliges (57 MB, una vez por aparato).
- **Puzzles tácticos**: 4.510 posiciones de partidas reales seleccionadas para tus aperturas con filtros de nivel, apertura, motivo y color, pistas y progreso local. Puzzles de la [base de Lichess](https://database.lichess.org/#puzzles) (CC0).
- **Sonidos** para jugadas, capturas, jaques y resultados, con opción de silenciarlos.

- **5 niveles y uno a medida** (ver la tabla abajo).
- **Pantalla LCD** que muestra lo que calculó la máquina: profundidad, posiciones revisadas, tiempo, evaluación y la línea que prevé. Si eligió al azar entre jugadas empatadas, lo dice.
- **Copiar PGN** en notación inglesa, listo para pegar en Chess.com → Análisis o Lichess → Importar.
- **Flechas y círculos**: clic derecho (y arrastrar) en el ordenador; botón **Marcar** en el teléfono.
- **Repaso**: botones « ‹ › » bajo el tablero, teclas ← → Inicio Fin, o tocar una jugada de la lista.
- Deshacer, girar tablero, elegir color, todas las reglas (enroque, al paso, coronación, tablas por ahogado, 50 jugadas, triple repetición y material insuficiente).
- La partida y los ajustes se guardan en el navegador (`localStorage`, clave `ajedrez-clasico-v1`).

## Niveles de la máquina clásica

La profundidad se cuenta en movimientos de un solo bando: **profundidad 4 = 2 rondas completas** (suya, tuya, suya, tuya).

| Nivel | Profundidad | Evalúa | Sigue capturas al final |
|---|---|---|---|
| 1 · Novato | 1 | Material | No |
| 2 · Aficionado | 2 | Material | No |
| 3 · Club | 4 | Material | Sí |
| 4 · Años 90 | 4 | Material + posición | Sí |
| 5 · Años 2000 | 5 (máx. 7 s) | Material + posición | Sí |
| A tu medida | 1 a 6 (máx. 15 s) | A elegir | A elegir |

Material: peón 1, caballo 3, alfil 3, torre 5, dama 9.

## Documentación

- [`docs/ESTADO.md`](docs/ESTADO.md): cómo está hecho por dentro, cómo probarlo y publicarlo, y qué queda pendiente.

Maia-3: CSSLab, Universidad de Toronto (AGPL-3.0); detalles en [`maia/README.md`](maia/README.md).

Piezas: cburnett (CC BY-SA 3.0), vía Lichess/chessground.

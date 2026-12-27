# Park Road benchmark

[Project](../README.md) · [Method implementations](ALGORITHMS.md) · [Runner](benchmark.py) · [All samples and generations](assets/benchmarks/results.json)

**Question.** How much work do five algorithms perform when asked to reach the same incident on an unchanged network?

## Fixed inputs

- Apple Silicon, macOS 27.2.1, arm64, CPython 3.12.16. Application revision `a7b1f8a`. The JSON includes the SHA-256 of the [Islamabad extract](../data/geography/islamabad.json).
- The default Park Road graph has 1,254 vertices and 2,697 directed edges. Start at `rescue_02` (5136463866) and finish at `accident_01` (6644698087). Use estimated time, default speeds, no traffic changes, closures, penalties or vehicle restrictions.
- Warm each search once. Rotate the first algorithm across ten rounds and take the median of each solver's `compute_ms`. Pass `record=False` and `max_depth=16`. These are in-process timings, excluding graph loading, HTTP, dispatch, playback and the subsequent validity check. No dedicated machine or load isolation was used.
- Validate every found route against the directed graph and require identical non-timing metrics on all repetitions. IDS has a 12,000-expansion cap. This direct experiment does not impose the dispatch service's per-search deadline.

After [setup](../README.md#quick-start), run from the repository root. Redirect output to a new file to compare with the recorded JSON.

```bash
# macOS
.venv/bin/python -m docs.benchmark
```

```powershell
# Windows
.\.venv\Scripts\python.exe -m docs.benchmark
```

## Results

| Algorithm | Status | Edges | Metres | ETA (s) | Cost (s) | Expanded | Visited | Peak frontier | Median (ms) |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| BFS | found | 15 | 2075.85 | 194.40 | 194.402654 | 201 | 201 | 33 | 0.389 |
| DFS | found | 59 | 8364.24 | 951.28 | 951.280402 | 396 | 396 | 69 | 1.084 |
| IDS | found | 15 | 2075.85 | 194.40 | 194.402654 | 1210 | 201 | 16 | 5.109 |
| UCS | found | 15 | 2075.85 | 194.40 | 194.402654 | 125 | 125 | 40 | 0.294 |
| A* | found | 15 | 2075.85 | 194.40 | 194.402654 | 60 | 60 | 24 | 0.219 |

Visited counts distinct expanded vertices. Expansions count repeated work, especially across IDS depth passes. Peak frontier measures entries in the algorithm's own working structure, including the current path for IDS. It does not measure bytes. Travel time is the simulated drive duration, rounded to hundredths. Cost retains six decimal places.

![Expansions by algorithm](assets/benchmarks/expanded.svg)

BFS and IDS reach a minimum-hop path. On these roads it also has optimal time. DFS follows the first successful branch and incurs a long detour. A* and UCS agree on cost, with 65 fewer expansions for A* on this pair. Changing endpoints, heuristic strength or traffic can change the ranking. Sub-millisecond differences are sensitive to system load.

| Driving estimate | Python search time |
| --- | --- |
| ![Estimated seconds](assets/benchmarks/travel_seconds.svg) | ![Median computation in milliseconds](assets/benchmarks/median_ms.svg) |

## Visit order

The Optimization lab uses the first unit as depot and the original three incidents in input order. This experiment scores visit order alone, independently of vehicle eligibility. The seeded genetic run uses 14 chromosomes, 18 generations, 0.8 crossover probability, 0.2 mutation probability and seed 42.

The original sequence cost **450.738026 s**. The best sampled order was `medical_02 → accident_01 → fire_03` at **378.364857 s**, a 16.06% decrease. Generation zero already includes random orders. The best cost remains steady from generation two onward, while the population mean varies. This is one small instance.

![Population mean and best visit costs across generations](assets/benchmarks/ga.svg)

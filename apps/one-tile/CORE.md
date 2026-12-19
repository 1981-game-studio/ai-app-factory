# One Tile city simulation (schema 1)

Run `node tools/validate-levels.mjs` from this directory for the ten city fixtures, or pass explicit JSON paths. P3 bundles C01–C10 for playtesting. See [QA](docs/QA.md) for the solver report and input checks. After editing the fixtures run `node tools/bundle-preview.mjs` to regenerate the answer-free module. Each file must pass validateLevel before simulation. Unknown fields are errors. The CLI requires unique level IDs, failure without input, a three-star solution and the declared replay result. It reports inclusive tick ranges by move and stars.

## Time and positions

- createState(level) borrows immutable level data. step(state, commands) updates that run in place by one 50 ms tick. Supply commands in input order. Only the first valid command for the current tick can commit. During pause the caller stops stepping. simulate(level, commands) replays a complete run.
- Ticks start at 1. A vehicle occupies its spawn cell immediately and first enters a neighbor at spawnTick + travelTicks. Occupancy stays at the origin until the arrival tick. At that tick reserve the intended neighbor before accepting input, even for a missing bridge.
- Roads may span land or water. Void cells cannot host structures. The heading starts at dir. At any junction the level must provide each car’s priority as a permutation of straight, right and left. With two ports only, default to straight, right, left. Never reverse. A chosen port without a reciprocal entrance fails. Arrival at another car's exit does not remove the car.
- Resolve simultaneous cell entries, stationary occupancy and opposite edge swaps before permanent block hazards and exits. Only the matching exit awards a rescue. Count each safe vehicle once. A chain counts rescued vehicles that traversed the moved tile. Keep simulating optional actors for higher stars until none remain or time expires.
- goals.required requires a visit to that exit. entities.required requires that specific car to arrive. A run cannot recover from a required loss or insufficient remaining vehicles.

## Replays

Store levelId, revision, seed and the accepted command (tick, from, to), or null for no move. Bump revision whenever content changes. The solution belongs to its enclosing revision. The 8-digit FNV-1a checksum covers canonical JSON with sorted keys, row-major tiles, sorted ports, ID-ordered actors and hazards, and chronological events with ID tie breaks. It detects replay drift and provides no authenticity guarantee. IDs and enums are ASCII. No randomness is used by the city rules.

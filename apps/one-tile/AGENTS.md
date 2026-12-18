# One Tile

Follow root AGENTS.md and the One Tile work order and GDD. Keep changes scoped to one-tile.
Use Java 17 and bundled ES modules only. Keep core deterministic and independent of rendering and platform APIs.
Preserve one valid atomic move, a vacated source, real-time ticks and unlimited free retries.
Keep network access, bridges, analytics, ads and release signing disabled.
From the repository root run node scripts/validate-apps.mjs, node scripts/test-app.mjs one-tile
and node scripts/build-app.mjs one-tile. Report device testing separately.

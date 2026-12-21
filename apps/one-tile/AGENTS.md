# One Tile

Follow root AGENTS.md and the One Tile work order and GDD. Keep changes scoped to one-tile.
Use Java 17 and bundled ES modules only. Keep core deterministic and independent of rendering and platform APIs.
Preserve the existing city mode and its one valid atomic move, vacated source, real-time ticks and unlimited free retries. For the isolated reboot engine, follow docs/gdd/REBOOT-SPEC.md: one atomic transaction may move multiple tiles; per-level budget and modes replace the city single-tile rule. Do not change the existing city entry point or content before R2 approval.
Keep network access, bridges, analytics, ads and release signing disabled.
From the repository root run node scripts/validate-apps.mjs, node scripts/test-app.mjs one-tile
and node scripts/build-app.mjs one-tile. Report device testing separately.

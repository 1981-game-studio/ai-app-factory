import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// R8 can keep the only manifest entry point of a very small app. Do not
// demand that every bundle have a renamed class; require an actual mapping
// from R8, and keep the release configuration guard in registry.mjs.
export function verifyReleaseMapping(directory) {
  const path = join(directory, 'app/build/outputs/mapping/release/mapping.txt');
  let mapping;
  try {
    mapping = readFileSync(path, 'utf8');
  } catch {
    throw new Error('Release R8 mapping missing: ' + path);
  }
  if (!/^# compiler: R8\s*$/m.test(mapping) || !/^\S+ -> \S+:$/m.test(mapping)) {
    throw new Error('Release R8 mapping is empty or invalid: ' + path);
  }
}

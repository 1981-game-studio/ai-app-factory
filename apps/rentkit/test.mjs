import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';
const dir = mkdtempSync(join(tmpdir(), 'rentkit-'));
try {
  execFileSync('javac', ['--release', '17', '-encoding', 'UTF-8', '-d', dir, 'app/src/main/java/com/factory/rentkit/RentValidation.java', 'test/RentValidationTest.java'], {stdio:'inherit'});
  execFileSync('java', ['-cp', dir, 'com.factory.rentkit.RentValidationTest'], {stdio:'inherit'});
  const manifest = readFileSync('app/src/main/AndroidManifest.xml','utf8');
  assert.ok(!manifest.includes('uses-permission'), 'No Android permissions expected');
  assert.match(manifest, /android:allowBackup="false"/);
  assert.match(manifest, /android:fullBackupContent="false"/);
  const backup = readFileSync('app/src/main/res/xml/backup_rules.xml','utf8');
  for (const mode of ['cloud-backup','device-transfer']) {
    const section = backup.split('<'+mode+'>')[1].split('</'+mode+'>')[0];
    for (const domain of ['root','file','database','sharedpref','external','device_root','device_file','device_database','device_sharedpref']) assert.ok(section.includes('domain="'+domain+'"'));
  }
  console.log('Manifest and backup rules verified');
} finally { rmSync(dir, {recursive:true, force:true}); }

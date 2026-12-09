import {execFileSync} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const dir=mkdtempSync(join(tmpdir(),'factory-backup-'));
try {
 execFileSync('javac',['--release','17','-encoding','UTF-8','-d',dir,'packages/core/android/java/factory/core/BackupStreams.java','packages/core/test/BackupStreamsTest.java'],{cwd:root,stdio:'inherit'});
 execFileSync('java',['-cp',dir,'BackupStreamsTest'],{stdio:'inherit'});
} finally {rmSync(dir,{recursive:true,force:true});}

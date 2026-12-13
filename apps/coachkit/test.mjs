import {execFileSync} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const dir=mkdtempSync(join(tmpdir(),'coachkit-'));
try{
 execFileSync('javac',['--release','17','-encoding','UTF-8','-d',dir,'app/src/main/java/com/factory/coachkit/Board.java','test/BoardTest.java'],{stdio:'inherit'});
 execFileSync('java',['-cp',dir,'BoardTest'],{stdio:'inherit'});
}finally{rmSync(dir,{recursive:true,force:true});}

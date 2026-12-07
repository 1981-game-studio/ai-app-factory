import {execFileSync} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const dir=mkdtempSync(join(tmpdir(),'shiftkit-'));
try{
 execFileSync('javac',['-encoding','UTF-8','-d',dir,'app/src/main/java/com/factory/shiftkit/ShiftMath.java','test/ShiftMathTest.java'],{stdio:'inherit'});
 execFileSync('java',['-cp',dir,'ShiftMathTest'],{stdio:'inherit'});
}finally{rmSync(dir,{recursive:true,force:true});}

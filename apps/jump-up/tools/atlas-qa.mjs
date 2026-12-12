import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {inflateSync,deflateSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';

const W=1536,H=1152,CELL=192;
function paeth(a,b,c){const p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c);return pa<=pb&&pa<=pc?a:pb<=pc?b:c}
export function inspectAtlas(png,name='atlas'){
 assert.equal(png.toString('hex',0,8),'89504e470d0a1a0a',name+' PNG signature');
 assert(png.length>=33,name+' truncated PNG');
 assert.equal(png.readUInt32BE(16),W);assert.equal(png.readUInt32BE(20),H);
 assert.equal(png[24],8,name+' requires 8-bit channels');
 const type=png[25],bpp=type===6?4:type===3?1:0;
 assert(bpp,name+' requires RGBA or indexed PNG');
 assert.equal(png[26],0);assert.equal(png[27],0);assert.equal(png[28],0,name+' non-interlaced PNG required');
 let palette,alpha,ended=false;const chunks=[];
 for(let off=8;off+12<=png.length;){const n=png.readUInt32BE(off),tag=png.toString('ascii',off+4,off+8);assert(n<=png.length-off-12,name+' truncated chunk');const data=png.subarray(off+8,off+8+n);if(tag==='PLTE')palette=data;if(tag==='tRNS')alpha=data;if(tag==='IDAT')chunks.push(data);off+=12+n;if(tag==='IEND'){ended=true;break}}
 assert(ended&&chunks.length,name+' incomplete PNG');
 if(type===3){assert(palette&&palette.length%3===0&&palette.length<=768,name+' palette');assert(alpha&&alpha.includes(0),name+' indexed transparency required')}
 const stride=W*bpp,raw=inflateSync(Buffer.concat(chunks),{maxOutputLength:(stride+1)*H});assert.equal(raw.length,(stride+1)*H);
 const decoded=Buffer.alloc(stride*H);
 for(let y=0;y<H;y++){const mode=raw[y*(stride+1)];assert(mode<=4,name+' PNG filter');for(let x=0;x<stride;x++){const i=y*stride+x,a=x>=bpp?decoded[i-bpp]:0,b=y?decoded[i-stride]:0,c=y&&x>=bpp?decoded[i-stride-bpp]:0;decoded[i]=(raw[y*(stride+1)+1+x]+[0,a,b,(a+b)>>>1,paeth(a,b,c)][mode])&255}}
 const rgba=new Uint32Array(W*H);let transparent=0;
 for(let i=0;i<rgba.length;i++){let r,g,b,a;if(type===3){const p=decoded[i];assert(p<palette.length/3,name+' palette index');r=palette[p*3];g=palette[p*3+1];b=palette[p*3+2];a=alpha[p]??255}else{r=decoded[i*4];g=decoded[i*4+1];b=decoded[i*4+2];a=decoded[i*4+3]}if(!a){transparent++;continue}rgba[i]=((r<<24)|(g<<16)|(b<<8)|a)>>>0}
 assert(transparent>0,name+' transparent background required');
 const hashes=new Set(),frames=[];
 for(let f=0;f<48;f++){const x0=f%8*CELL,y0=Math.floor(f/8)*CELL,cell=Buffer.alloc(CELL*CELL*4);let visible=0,nonUniformBlocks=0,minX=CELL,minY=CELL,maxX=-1,maxY=-1;
 for(let y=0;y<CELL;y++)for(let x=0;x<CELL;x++){const v=rgba[(y0+y)*W+x0+x];cell.writeUInt32BE(v,(y*CELL+x)*4);if(v&255){visible++;minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y)}}
 assert(visible>2000&&visible<CELL*CELL,name+' empty or opaque frame '+f);hashes.add(createHash('sha256').update(cell).digest('hex'));
 for(let y=0;y<CELL;y+=3)for(let x=0;x<CELL;x+=3){const i=(y0+y)*W+x0+x,v=rgba[i];let same=true;for(let dy=0;dy<3;dy++)for(let dx=0;dx<3;dx++)if(rgba[i+dy*W+dx]!==v)same=false;if(!same)nonUniformBlocks++}
 frames.push({frame:f,visible,bounds:[minX,minY,maxX,maxY],nonUniformBlocks});}
 assert.equal(hashes.size,48,name+' duplicate visible frames');
 return {name,format:type===6?'RGBA':'indexed',frames,nearest3x:frames.every(f=>f.nonUniformBlocks===0)};
}
export function requireDetailed(report){assert(!report.nearest3x,report.name+' is still a 3x nearest-neighbor atlas; visual approval also required');return report}
// Synthetic fixture: distinct alpha silhouettes, five PNG filters, optional 3x pixel grid.
function fixture(type,nearest){const bpp=type===6?4:1,stride=W*bpp,raw=Buffer.alloc((stride+1)*H),pixels=Buffer.alloc(stride*H);for(let f=0;f<48;f++){const x0=f%8*CELL,y0=Math.floor(f/8)*CELL;for(let y=30;y<150;y++)for(let x=30;x<120+3*(f%8);x++){const i=((y0+y)*W+x0+x)*bpp,v=1+Math.floor(f/8);if(type===3)pixels[i]=v;else{pixels[i]=v*30;pixels[i+1]=50;pixels[i+2]=100;pixels[i+3]=255}}if(!nearest){const i=((y0+31)*W+x0+31)*bpp;pixels[i]=type===3?7:222}}
 for(let y=0;y<H;y++){const mode=y%5;raw[y*(stride+1)]=mode;for(let x=0;x<stride;x++){const i=y*stride+x,a=x>=bpp?pixels[i-bpp]:0,b=y?pixels[i-stride]:0,c=y&&x>=bpp?pixels[i-stride-bpp]:0;raw[y*(stride+1)+1+x]=(pixels[i]-[0,a,b,(a+b)>>>1,paeth(a,b,c)][mode])&255}}
 // The inspector validates decoded image data; CRC integrity is handled by the PNG loader.
 const chunk=(tag,d)=>{const b=Buffer.alloc(d.length+12);b.writeUInt32BE(d.length);b.write(tag,4);d.copy(b,8);return b};const hdr=Buffer.alloc(13);hdr.writeUInt32BE(W);hdr.writeUInt32BE(H,4);hdr[8]=8;hdr[9]=type;const pal=Buffer.from(Array.from({length:24},(_,i)=>i*9));return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',hdr),...(type===3?[chunk('PLTE',pal),chunk('tRNS',Buffer.from([0]))]:[]),chunk('IDAT',deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]);}
export function selfTest(){for(const type of [3,6]){const low=inspectAtlas(fixture(type,true));assert(low.nearest3x);assert.throws(()=>requireDetailed(low));const detailed=inspectAtlas(fixture(type,false));assert(!detailed.nearest3x);requireDetailed(detailed);assert.equal(detailed.frames.length,48)}assert.throws(()=>inspectAtlas(Buffer.alloc(10)));}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){const args=process.argv.slice(2);if(args.includes('--self-test')){selfTest();console.log('PASS atlas QA fixtures')}else{const paths=args.filter(a=>a!=='--require-detail');assert(paths.length,'Usage: node tools/atlas-qa.mjs [--require-detail] <PNG> ...');for(const path of paths){const report=inspectAtlas(readFileSync(path),path);if(args.includes('--require-detail'))requireDetailed(report);console.log(JSON.stringify(report,null,2))}}}

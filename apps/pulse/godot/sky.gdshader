shader_type sky;
float hash(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float noise3(vec3 p){
 vec3 i=floor(p), f=fract(p);
 f=f*f*(3.0-2.0*f);
 return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);
}
void sky(){
 vec3 d=normalize(EYEDIR);
 float band=exp(-pow(abs(dot(d,normalize(vec3(0.65,0.3,0.7))))*5.0,2.0));
 float cloud=noise3(d*9.0)*0.55+noise3(d*23.0)*0.3+noise3(d*57.0)*0.15;
 cloud=pow(cloud,1.8);
 vec3 cell=floor(d*220.0);
 float star=step(0.996,hash(cell))*pow(max(0.0,1.0-length(fract(d*220.0)-0.5)*1.7),3.0);
 float dust=smoothstep(0.32,0.72,noise3(d*18.0+vec3(4.0,1.0,7.0)));
 float lane=band*cloud*(1.0-dust*0.72);
 vec3 fine_cell=floor(d*390.0);
 float fine=step(0.993,hash(fine_cell+vec3(17.0)))*pow(max(0.0,1.0-length(fract(d*390.0)-0.5)*1.9),4.0);
 float nebula=pow(noise3(d*4.0+vec3(8.0)),3.0);
 COLOR=vec3(0.006,0.009,0.025)+nebula*vec3(0.012,0.009,0.025)+lane*vec3(0.075,0.065,0.13)+fine*vec3(0.20,0.25,0.38)+star*vec3(0.65,0.8,1.0);
}
